/**
 * lib/liveTalkBrowser.ts — the browser side of "Talk back" on a live share
 * (the idea and the pure parts: lib/liveTalk.ts). Sends the question with a
 * few pictures to /api/admin/live-share/talk and reads the answer out as it
 * arrives, with the computer's own voice (free, nothing sent anywhere).
 */
import type { FrameNote, LiveLine } from "./liveShare";
import { TALK, askIn, isEcho, isHush, pickPictures, takeSentences, windowFor } from "./liveTalk";

export interface RingPicture extends FrameNote { blob: Blob }
export type TalkState = "off" | "ready" | "thinking" | "speaking";
export interface TalkStatus {
  state: TalkState;
  /** The answer being written or just given. */
  reply: string;
  error: string | null;
  /** From the end of your sentence to its first spoken word, for the last answer. */
  firstWordMs: number | null;
}

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** The most natural British voice this computer has. */
function pickVoice(): SpeechSynthesisVoice | null {
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").startsWith("en"));
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.replace("_", "-") === "en-GB" ? 4 : 0) + (/natural|premium|enhanced|siri/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/daniel|male|ryan|george/i.test(v.name) && !/female/i.test(v.name) ? 1 : 0);
  return [...all].sort((a, b) => score(b) - score(a))[0] ?? null;
}

export interface Talker {
  /** Every finished line goes through here first. False = it was Claude's own voice, don't write it down. */
  hear: (text: string) => boolean;
  /** A line that was written down: answers it when it was meant for Claude. */
  line: (l: LiveLine) => void;
  setOn: (on: boolean) => void;
  /** Speaks a word at once. Browsers only allow talking after a click, so call it from one. */
  unlock: () => void;
  close: () => void;
}

export function makeTalker(o: {
  code: string; name: string; startedAt: number; on: boolean;
  ring: () => readonly RingPicture[];
  now: () => Promise<Blob | null>;
  lines: () => readonly LiveLine[];
  /** Writes Claude's answer into the transcript, so the build chat sees it too. */
  answered: (text: string) => void;
  onStatus: (s: TalkStatus) => void;
  endpoint?: string;
}): Talker {
  const synth = window.speechSynthesis;
  synth.getVoices(); // the first call only starts loading them
  let on = o.on, closed = false, turn = 0, namedAt = 0, spokenText = "", quietAt = 0, waiting = 0;
  let ctl: AbortController | null = null;
  // Chrome drops a sentence that nothing points at any more, so hold them.
  let held: SpeechSynthesisUtterance[] = [];
  let st: TalkStatus = { state: on ? "ready" : "off", reply: "", error: null, firstWordMs: null };
  const set = (p: Partial<TalkStatus>) => { st = { ...st, ...p }; if (!closed) o.onStatus(st); };

  const hush = () => {
    turn++; ctl?.abort(); ctl = null; synth.cancel(); held = []; waiting = 0;
    if (spokenText) quietAt = Date.now();
    set({ state: on ? "ready" : "off" });
  };

  const say = (text: string, mine: number, onStart?: () => void) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-GB";
    u.rate = 1.08;
    u.onstart = () => { if (mine === turn) { set({ state: "speaking" }); onStart?.(); } };
    const done = () => { if (mine !== turn) return; waiting--; quietAt = Date.now(); if (waiting <= 0 && !ctl) set({ state: on ? "ready" : "off" }); };
    u.onend = done; u.onerror = done;
    held.push(u); waiting++;
    synth.speak(u);
  };

  async function ask(question: string) {
    hush();
    const mine = turn, asked = Date.now(), windowMs = windowFor(question);
    spokenText = "";
    const c = new AbortController(); ctl = c;
    set({ state: "thinking", reply: "", error: null });
    let full = "", problem: string | null = null;
    try {
      const fresh = await o.now();
      const past = pickPictures(o.ring(), asked, windowMs);
      const form = new FormData();
      form.set("code", o.code); form.set("name", o.name); form.set("question", question);
      form.set("at", String(asked - o.startedAt)); form.set("windowMs", String(windowMs));
      form.set("lines", JSON.stringify(o.lines().slice(-80)));
      const times: number[] = [];
      for (const p of past) { form.append("picture", p.blob, "p.jpg"); times.push(p.at - o.startedAt); }
      if (fresh) { form.append("picture", fresh, "now.jpg"); times.push(asked - o.startedAt); }
      form.set("times", JSON.stringify(times));
      const r = await fetch(o.endpoint ?? "/api/admin/live-share/talk", { method: "POST", body: form, signal: c.signal });
      if (!r.ok || !r.body) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? `The site answered ${r.status}.`);
      const reader = r.body.getReader(), dec = new TextDecoder();
      let buf = "";
      const first = () => { if (st.firstWordMs == null) set({ firstWordMs: Date.now() - asked }); };
      set({ firstWordMs: null });
      const speak = (t: string) => { if (t) { spokenText += ` ${t}`; say(t, mine, first); } };
      for (;;) {
        const { done, value } = await reader.read();
        if (mine !== turn) return;
        if (value) { const t = dec.decode(value, { stream: true }); full += t; buf += t; set({ reply: full }); }
        const { ready, rest } = takeSentences(buf);
        buf = rest; ready.forEach(speak);
        if (done) { speak(buf.trim()); break; }
      }
      if (!full.trim()) problem = "No answer came back. Ask again.";
    } catch (e) {
      if (mine !== turn) return;
      problem = (e as Error).message;
    }
    ctl = null;
    if (full.trim()) o.answered(full.trim());
    set({ error: problem, ...(waiting <= 0 ? { state: on ? "ready" as const : "off" as const } : {}) });
  }

  return {
    hear: (text) => {
      const talking = st.state === "speaking" || Date.now() - quietAt < 1500;
      if (talking && isHush(text)) { hush(); return false; }
      return !(talking && isEcho(text, spokenText));
    },
    line: (l) => {
      if (!on || closed || l.by === "claude") return;
      const q = askIn(l.text);
      // Typed while talk back is on: always meant for Claude.
      if (l.by === "typed") { void ask(q || l.text); return; }
      if (q === "") { namedAt = Date.now(); return; }
      if (q != null) { namedAt = 0; void ask(q); return; }
      if (namedAt && Date.now() - namedAt < TALK.nameThenAskMs) { namedAt = 0; void ask(l.text); }
    },
    setOn: (v) => { on = v; if (!v) hush(); else set({ state: "ready", error: null }); },
    unlock: () => { const u = new SpeechSynthesisUtterance("Ready."); const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; } spokenText = "Ready."; quietAt = Date.now(); u.onend = () => { quietAt = Date.now(); }; held = [u]; synth.speak(u); },
    close: () => { hush(); closed = true; },
  };
}
