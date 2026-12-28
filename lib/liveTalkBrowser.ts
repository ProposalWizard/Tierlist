/**
 * lib/liveTalkBrowser.ts — the browser side of "Talk back" on a live share
 * (the idea: lib/liveTalk.ts; when to ask and when to be quiet:
 * lib/liveTurn.ts). It sends the question with a few pictures to
 * /api/admin/live-share/talk and reads the answer out as it arrives. It also
 * says what the build chat sends back.
 */
import { TALK, askIn, pickPictures, saysLive, splitJob, takeSentences, windowFor } from "./liveTalk";
import { Turn, type TurnAct } from "./liveTurn";
import { PASS_HEADER, type FrameNote, type LiveJob, type LiveLine } from "./liveShare";
import { wantsChange } from "./teamRoom/claudeBot";
import { blip, canSpeak, utterance, voiceWaitMs, wakeVoice } from "./liveVoice";
import type { Eye, SteadyClock, Strip } from "./liveEye";

export interface RingPicture extends FrameNote { blob: Blob }
export type TalkState = "off" | "ready" | "hearing" | "thinking" | "speaking";
export interface TalkStatus {
  state: TalkState;
  /** The answer being written or just given, or what the build chat just said. */
  reply: string;
  /** Who said it. */
  by: "claude" | "chat";
  /** The question it answers. */
  question: string;
  error: string | null;
  /** From the last word heard to its first spoken word, for the last answer. */
  firstWordMs: number | null;
  /** The last sentence made no sound: show the words and a "Tap to hear me" button. */
  mute: boolean;
}

export interface Talker {
  /** From a tap: lets the voice through on an iPhone, and says the last answer again. */
  hearMe: () => void;
  /** Live words or a finished line, as the browser hears them, and when that stretch of speech started. */
  hear: (text: string, final: boolean, from: number) => void;
  typed: (text: string) => void;
  setOn: (on: boolean) => void;
  /** Something from the build chat: said when nobody is talking. */
  news: (text: string) => void;
  /** Its own voice in what the microphone hears, not you. */
  isMine: () => boolean;
  close: () => void;
}

interface Shots { now: Blob | null; strip: Strip | null; at: number }

export function makeTalker(o: {
  code: string; name: string; startedAt: number; on: boolean;
  /** A phone: a plain question needs no name. */
  free?: boolean;
  eye: Eye; clock: SteadyClock;
  ring: () => readonly RingPicture[];
  lines: () => readonly LiveLine[];
  pass: () => string | null;
  /** The page of our site they are on ("" = not known). */
  page: () => string;
  /** Changes asked for so far, one a line, for the quick AI. */
  jobs: () => string;
  /** Write a line of theirs down. */
  write: (text: string, by: "voice" | "typed") => void;
  /** Write Claude's answer down, with the change it passes on and the sharp picture that goes with it. */
  answered: (text: string, job: Omit<LiveJob, "n"> | null, ms: number | null, picture: Blob | null) => void;
  onStatus: (s: TalkStatus) => void;
  endpoint: string;
}): Talker {
  const synth = canSpeak() ? window.speechSynthesis : null, turn = new Turn();
  turn.free = !!o.free;
  synth?.getVoices(); // the first call only starts loading them
  let on = o.on, closed = false, run = 0, left = 0, writing = false;
  let ctl: AbortController | null = null, stopTick: (() => void) | null = null;
  // Chrome drops a sentence that nothing points at any more, so hold them.
  let held: SpeechSynthesisUtterance[] = [];
  /** The last answer whose voice really started. */
  let heardRun = -1;
  /** Sentences that wait until you have been quiet for a moment. */
  let line: { text: string; run: number; onStart?: () => void }[] = [];
  let newsLine: string[] = [];
  let shots: Promise<Shots> | null = null, shotsAt = 0, talkFrom = 0;
  let st: TalkStatus = { state: on ? "ready" : "off", reply: "", by: "claude", question: "", error: null, firstWordMs: null, mute: false };
  const set = (p: Partial<TalkStatus>) => { st = { ...st, ...p }; if (!closed) o.onStatus(st); };
  const rest = (): TalkState => (on ? "ready" : "off");
  turn.setOn(on);

  const cut = () => { run++; ctl?.abort(); ctl = null; writing = false; line = []; synth?.cancel(); held = []; left = 0; };

  /* ── Looking ── */
  const look = (): Promise<Shots> => {
    const at = Date.now();
    if (shots && at - shotsAt < 700) return shots;
    shotsAt = at;
    const start = Math.max(talkFrom - TALK.stripBeforeMs, at - 13_000), end = Math.min(at, talkFrom + TALK.stripAfterMs);
    shots = Promise.all([o.eye.now().catch(() => null), o.eye.strip(start, end, TALK.stripCount).catch(() => null)]).then(([now, strip]) => ({ now, strip, at }));
    return shots;
  };

  /* ── Talking ── */
  const speakNow = (text: string, mine: number, onStart?: () => void) => {
    const u = utterance(text);
    u.onstart = () => { heardRun = mine; if (mine !== run) return; turn.talkStarts(Date.now()); set({ state: "speaking", mute: false }); onStart?.(); };
    const done = () => { if (mine !== run) return; left--; if (left <= 0 && !writing) { turn.talkEnds(Date.now()); set({ state: rest() }); } };
    // Nothing was heard: the words are on the screen, so carry on listening instead of waiting for a voice that never comes.
    const lost = () => {
      if (mine !== run || heardRun === mine) return;
      left = 0; line = []; held = []; synth?.cancel();
      turn.talkLost(Date.now()); set({ mute: true, ...(writing ? {} : { state: rest() }) });
    };
    u.onend = done; u.onerror = (e) => { if (e?.error === "not-allowed" || e?.error === "audio-busy" || e?.error === "synthesis-failed") lost(); else done(); };
    held.push(u);
    synth?.speak(u);
    o.clock.after(voiceWaitMs(u), lost);
  };
  const say = (text: string, onStart?: () => void) => { left++; line.push({ text, run, onStart }); pump(); };

  /** Runs while something waits: a question for its silence, a sentence for its moment, news for a gap. */
  const pump = () => {
    const now = Date.now();
    act(turn.tick(now));
    if (line.length && turn.mayTalk(now)) { const go = line; line = []; go.forEach((l) => { if (l.run === run) speakNow(l.text, l.run, l.onStart); }); }
    if (newsLine.length && !turn.busy && !turn.talking && left <= 0 && turn.mayTalk(now, 1300)) {
      const text = newsLine.shift()!;
      cut(); turn.says(text, true); blip("news");
      set({ reply: text, by: "chat", question: "", error: null });
      say(text);
    }
    const waiting = turn.due != null || line.length > 0 || newsLine.length > 0;
    if (waiting && !stopTick) stopTick = o.clock.every(40, pump);
    if (!waiting && stopTick) { stopTick(); stopTick = null; }
  };

  /* ── Asking ── */
  async function ask(question: string) {
    cut();
    const mine = run, asked = Date.now(), wordsAt = turn.wordsAt || asked, windowMs = windowFor(question);
    const c = new AbortController(); ctl = c; writing = true;
    set({ state: "thinking", reply: "", by: "claude", question, error: null, firstWordMs: null });
    let full = "", problem: string | null = null, fresh = true, screen: Blob | null = null;
    try {
      const { now, strip, at } = await look();
      screen = now;
      if (mine !== run) return;
      const first = strip ? strip.from : at - 1500;
      const past = pickPictures(o.ring(), at, windowMs, TALK.maxPictures - 1 - (strip ? 1 : 0), Math.max(1500, at - first));
      const form = new FormData(), times: number[] = [];
      const add = (b: Blob, t: number) => { form.append("picture", b, "p"); times.push(Math.max(0, t - o.startedAt)); };
      past.forEach((p) => add(p.blob, p.at));
      if (strip) { form.set("strip", JSON.stringify({ index: times.length, from: strip.from - o.startedAt, to: strip.to - o.startedAt, count: strip.count })); add(strip.blob, strip.from); }
      if (now) add(now, at);
      form.set("code", o.code); form.set("name", o.name); form.set("question", question);
      form.set("at", String(asked - o.startedAt)); form.set("windowMs", String(windowMs));
      form.set("lines", JSON.stringify(o.lines().slice(-80).map(({ n, at: when, text, by }) => ({ n, at: when, text, by }))));
      form.set("times", JSON.stringify(times)); form.set("page", o.page()); form.set("jobs", o.jobs());
      const pass = o.pass();
      const timer = o.clock.after(TALK.timeoutMs, () => { if (mine === run) { problem = "The answer took too long. Ask again."; c.abort(); } });
      try {
        const r = await fetch(`${o.endpoint}/talk`, { method: "POST", body: form, signal: c.signal, headers: pass ? { [PASS_HEADER]: pass } : {} });
        if (!r.ok || !r.body) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? `The site answered ${r.status}.`);
        const reader = r.body.getReader(), dec = new TextDecoder();
        let given = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (mine !== run) return;
          if (value) full += dec.decode(value, { stream: true });
          const { spoken } = splitJob(full, done);
          const { ready, rest: tail } = takeSentences(spoken.slice(given));
          given = spoken.length - tail.length;
          if (done && tail.trim()) { ready.push(tail.trim()); given = spoken.length; }
          for (const t of ready) {
            turn.says(t, fresh); fresh = false;
            say(t, st.firstWordMs == null ? () => { if (st.firstWordMs == null) set({ firstWordMs: Date.now() - wordsAt }); } : undefined);
          }
          set({ reply: spoken.trim() });
          if (done) break;
        }
      } finally { timer(); }
      if (!full.trim()) problem = "No answer came back. Ask again.";
    } catch (e) {
      if (mine !== run) return;
      problem ??= (e as Error).message;
    }
    ctl = null; writing = false;
    // Their finished words, which may have come after the question went off.
    const { spoken, job } = splitJob(full), words = turn.words || question;
    // The AI writes the job. If it couldn't answer, or forgot one for "push it live", their own words are the job.
    const pass = job ?? ((problem && wantsChange(words)) || saysLive(words) ? words : null);
    if (pass && !spoken.trim()) { turn.says("Passing that on.", true); say("Passing that on."); }
    else if (problem) turn.answerLost();
    const send = () => { if (spoken.trim() || pass) o.answered(spoken.trim() || "Passing that on.", pass ? { text: pass, ask: words, live: saysLive(words), page: o.page() } : null, st.firstWordMs, pass ? screen : null); };
    // Written down after its first spoken word, so the time it took goes with it. A job doesn't wait long.
    if (st.firstWordMs == null && left > 0) o.clock.after(pass ? 350 : 2000, send); else send();
    set({ error: pass ? null : problem, ...(left <= 0 ? { state: rest() } : {}) });
    if (left <= 0) turn.talkEnds(Date.now());
    pump();
  }

  /** Talk back is off, or there is no voice or AI here: a change asked for by name still goes to the build chat. */
  const passOn = (text: string, typed: boolean) => {
    const q = askIn(text) || (typed ? text : null);
    if (!q || !(wantsChange(q) || saysLive(q))) return;
    const job = { text: q, ask: q, live: saysLive(q), page: o.page() };
    void look().then((s) => o.answered("Passed on to the build chat.", job, null, s.now));
  };

  function act(acts: TurnAct[]) {
    for (const a of acts) {
      if (a.do === "chime") { blip("heard"); set({ state: turn.talking ? st.state : "hearing" }); }
      if (a.do === "hush" || a.do === "drop") { cut(); set({ state: rest() }); }
      if (a.do === "line") { o.write(a.text, "voice"); if (!on) passOn(a.text, false); }
      if (a.do === "ask") void ask(a.q);
    }
  }

  return {
    hear: (text, final, from) => {
      talkFrom = from;
      const acts = turn.hear(text, final, from, Date.now());
      act(acts);
      // A question may be coming: have the pictures ready before it goes off.
      if (on && turn.due != null) void look();
      const idle = () => { if (st.state === "hearing" && !turn.busy && !turn.named(Date.now())) set({ state: rest() }); };
      idle();
      if (final && turn.named(Date.now())) o.clock.after(TALK.nameThenAskMs + 50, idle);
      pump();
    },
    typed: (text) => { talkFrom = Date.now(); o.write(text, "typed"); if (on) act(turn.typed(text, Date.now())); else passOn(text, true); pump(); },
    setOn: (v) => { on = v; turn.setOn(v); if (!v) cut(); set({ state: rest(), error: null }); },
    news: (text) => { if (on && text) { newsLine.push(text); pump(); } else if (text) set({ reply: text, by: "chat", question: "" }); },
    hearMe: () => {
      wakeVoice();
      const text = st.reply || "I can hear you.";
      if (writing) { set({ mute: false }); return; }
      cut(); set({ mute: false }); turn.says(text, true); left++; speakNow(text, run);
    },
    isMine: () => turn.talking,
    close: () => { cut(); newsLine = []; stopTick?.(); stopTick = null; closed = true; },
  };
}
