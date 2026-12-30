/**
 * lib/liveShareBrowser.ts — the browser side of a live share (the idea and the
 * pure parts: lib/liveShare.ts). Asks for a screen, writes down what is said,
 * and once a second sends a small picture of the screen when it changed, plus
 * the lines, to /api/admin/live-share. Reads what the build chat sends back.
 * Loaded only when a share starts (components/admin/live).
 *
 * Its parts: liveEye (looks at the screen), liveEar (hears), liveTalkBrowser
 * (answers out loud), liveVoice (the voice and the sounds).
 */
import type { AwayNote } from "@/lib/liveShare";
import {
  FRAME_EVERY_MS, HEARTBEAT_MS, JOB_WORDS, KEEP_FRAMES, KEEP_NOTES, MAX_LIVE_MS, PASS_HEADER, SAY_FILE,
  addLine, cleanSays, framesToDrop, jobViews, livePath, newLiveCode,
  type FrameNote, type JobView, type LiveJob, type LiveLine, type LiveState, type SayNote,
} from "@/lib/liveShare";
import { tidyNames } from "@/lib/liveTalk";
import { makeTalker, type RingPicture, type TalkStatus } from "@/lib/liveTalkBrowser";
import { makeEye, steadyClock } from "@/lib/liveEye";
import { makeEar, speechCtor, type Voice } from "@/lib/liveEar";
import { canSpeak, onPhone, wakeSound } from "@/lib/liveVoice";

/** Pictures kept in this browser for Talk back: about the last 5 minutes. */
const RING_MS = 5 * 60_000;
/** A new pass well before the old one runs out (lib/livePass.ts). It also keeps the answering part of the site awake. */
const PASS_EVERY_MS = 60_000;
/** A big change on screen is kept past the first five minutes, at most one every this long. */
const KEEP_BIG_EVERY_MS = 10_000;

export interface LiveStatus {
  code: string;
  /** This share's key for the build chat (goes in the pasted line). */
  key: string | null;
  who: string;
  startedAt: number;
  endsAt: number;
  /** Pictures sent so far. */
  frames: number;
  lines: LiveLine[];
  hearing: string;
  voice: Voice;
  /** The last problem, if any. It carries on. */
  error: string | null;
  over: boolean;
  /** Where the files can be read (from the server). */
  base: string | null;
  talk: TalkStatus;
  /** Can it answer here at all: this browser can speak and the site has the AI switched on. */
  canTalk: boolean;
  /** A Claude chat is watching: when it last said something (its clock), else null. */
  chatAt: number | null;
  jobs: JobView[];
  /** No picture is coming from the screen right now. */
  blind: boolean;
}

export interface LiveShareHandle {
  stop: () => Promise<void>;
  type: (text: string) => void;
  setTalk: (on: boolean) => void;
  /** From a tap: let the voice through, and say the last answer again. */
  hearMe: () => void;
}

export function canLiveShare(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;
}

/** What the quick AI is told about the changes, so it can answer "is it done yet?" and doesn't promise what nobody is making. */
const jobsText = (jobs: readonly JobView[], chat: boolean) => [
  ...(chat ? [] : ["(No build chat is connected yet, so nothing is being made. When they ask for a change, still write the JOB line, and say out loud that they need to paste the line from the Admin home into a Claude chat.)"]),
  ...jobs.slice(-8).map((j) => `${j.n}. ${j.text.slice(0, 160)}: ${j.state === "sent" && !chat ? "waiting for a build chat" : JOB_WORDS[j.state]}${j.note ? ` ("${j.note.slice(0, 120)}")` : ""}`),
].join("\n");

export async function startLiveShare(opts: {
  who: string;
  voice: boolean;
  /** Talk back (lib/liveTalk.ts): say "Claude, …" and it answers out loud. */
  talkOn: boolean;
  /** The page of our site they are looking at ("" = not known). */
  page: () => string;
  onStatus: (s: LiveStatus) => void;
  endpoint?: string;
}): Promise<LiveShareHandle> {
  const endpoint = opts.endpoint ?? "/api/admin/live-share";
  wakeSound(); // from the Start click, or browsers keep the sounds off
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 8, width: { max: 1920 }, height: { max: 1200 } }, audio: false,
      // Chrome: offer this tab too (the game may be in it), and a button to switch tabs while sharing.
      selfBrowserSurface: "include", surfaceSwitching: "include",
    } as DisplayMediaStreamOptions);
  } catch {
    throw new Error("No screen was chosen, so nothing is being shared.");
  }
  const track = stream.getVideoTracks()[0], clock = steadyClock(), eye = await makeEye(stream);

  const code = newLiveCode(), startedAt = Date.now(), endsAt = startedAt + MAX_LIVE_MS;
  let pass: string | null = null, says: SayNote[] = [], saidUpTo = 0;
  const s: LiveStatus = {
    code, key: null, who: opts.who, startedAt, endsAt, frames: 0, lines: [], hearing: "", voice: "off", error: null, over: false, base: null,
    talk: { state: opts.talkOn && canSpeak() ? "ready" : "off", reply: "", by: "claude", question: "", error: null, firstWordMs: null, mute: false },
    canTalk: canSpeak(), chatAt: null, jobs: [], blind: false,
  };
  const emit = () => opts.onStatus({ ...s, lines: [...s.lines] });

  let lastFrame = 0, lastFrameAt = 0, lastPost = 0, lookedUpTo = 1, lastBig = 0;
  let recent: FrameNote[] = [], ring: RingPicture[] = [];
  let linesDirty = false, hearingSent = "", busy = false, again = false;
  const keepers = new Set<number>();
  /** Every time our page was left for another app or tab, and what still worked meanwhile. */
  const away: AwayNote[] = [];
  let gone: AwayNote | null = null;
  const onLeave = () => {
    const at = Date.now() - startedAt;
    if (document.hidden && !gone) { gone = { from: at, to: null, beats: 0, pictures: 0, words: 0, spoke: 0 }; away.push(gone); if (away.length > 20) away.shift(); }
    else if (!document.hidden && gone) { gone.to = at; gone = null; void tick(true); }
  };
  document.addEventListener("visibilitychange", onLeave);
  track.addEventListener("mute", () => { s.blind = true; emit(); });
  track.addEventListener("unmute", () => { s.blind = false; emit(); });
  /** The sharp picture that goes with a job: sent as the next picture, and the line points at it. */
  let jobPicture: { line: LiveLine; blob: Blob } | null = null;

  /** Writes a line down. Null when it was a repeat. */
  const write = (text: string, by: LiveLine["by"], extra: { job?: LiveJob; ms?: number } = {}): LiveLine | null => {
    const next = addLine(s.lines, text, Date.now() - startedAt, by, undefined, lastFrame, extra);
    if (next === s.lines) return null;
    s.lines = next; linesDirty = true;
    if (lastFrame) keepers.add(lastFrame);
    return next[next.length - 1];
  };

  const talker = makeTalker({
    code, name: opts.who, startedAt, on: opts.talkOn && canSpeak(), free: onPhone(), eye, clock, endpoint,
    ring: () => ring, lines: () => s.lines, pass: () => pass, page: opts.page, jobs: () => jobsText(s.jobs, s.chatAt != null),
    write: (text, by) => { if (write(text, by)) emit(); },
    answered: (text, job, ms, picture) => {
      const line = write(text, "claude", { ms: ms ?? undefined, job: job ? { ...job, n: (s.jobs[s.jobs.length - 1]?.n ?? 0) + 1 } : undefined });
      if (line && job) {
        s.jobs = jobViews(s.lines, says);
        if (picture) jobPicture = { line, blob: picture };
        void tick(true); // the chat should have it now, not at the next second
      }
      emit();
    },
    onStatus: (t) => { if (gone && t.state === "speaking" && s.talk.state !== "speaking") gone.spoke++; s.talk = t; emit(); },
  });

  // ── Hearing ──
  const ear = opts.voice ? makeEar({
    after: clock.after,
    onState: (v, problem) => { s.voice = v; s.error = problem; emit(); },
    onWords: (text, final, from) => {
      if (gone && final) gone.words++;
      talker.hear(text, final, from);
      s.hearing = final || talker.isMine() ? "" : tidyNames(text);
      emit();
    },
  }) : null;
  s.voice = ear ? "on" : opts.voice ? "none" : "off";

  // ── Sending ──
  async function getPass() {
    try {
      const r = await fetch(`${endpoint}/talk`, { cache: "no-store" });
      if (!r.ok) return;
      const j = (await r.json()) as { on?: boolean; pass?: string | null };
      pass = j.pass ?? null;
      const can = !!j.on && canSpeak();
      if (can !== s.canTalk) { s.canTalk = can; if (!can) talker.setOn(false); emit(); }
    } catch { /* the full check still works */ }
  }

  async function post(form: FormData): Promise<boolean> {
    try {
      const r = await fetch(endpoint, { method: "POST", body: form, headers: pass ? { [PASS_HEADER]: pass } : {} });
      const j = (await r.json().catch(() => ({}))) as { error?: string; base?: string; key?: string };
      if (!r.ok) { s.error = j.error ?? `The site answered ${r.status}.`; return false; }
      s.base = j.base ?? s.base; s.key = j.key ?? s.key; s.error = null;
      return true;
    } catch {
      s.error = "Couldn't reach the site. Still trying.";
      return false;
    }
  }

  const stateFor = (stoppedAt: number | null, n = lastFrame, at = lastFrameAt): Partial<LiveState> => ({
    who: opts.who, startedAt, endsAt, stoppedAt, lastFrame: n, lastFrameAt: at,
    firstFrame: n ? Math.max(1, n - KEEP_FRAMES + 1) : 0, recent,
    voice: s.voice, hearing: s.hearing, lines: s.lines.length, page: opts.page(), away,
  });

  /** Once a second, and at once (`now`) when a job was asked for. */
  async function tick(now = false) {
    if (s.over) return;
    if (busy) { again ||= now; return; }
    if (Date.now() > endsAt) { void stop(); return; }
    busy = true;
    try {
      const job = jobPicture;
      const seen = job ? { at: Date.now(), change: 0, blob: job.blob } : now ? null : await eye.look();
      if (!seen && !linesDirty && s.hearing === hearingSent && Date.now() - lastPost < HEARTBEAT_MS) return;

      const n = seen ? lastFrame + 1 : lastFrame, before = recent, hearing = s.hearing, sendLines = linesDirty;
      if (seen && !job) recent = [...recent, { n, at: seen.at, change: Math.round(seen.change * 1000) / 1000 }].slice(-KEEP_NOTES);
      if (job) job.line.frame = n;
      const drop = framesToDrop(lookedUpTo, lastFrame, keepers);
      const form = new FormData();
      form.set("code", code);
      form.set("state", JSON.stringify(stateFor(null, n, seen ? seen.at : lastFrameAt)));
      if (seen) form.set("frame", seen.blob, "frame.jpg");
      if (sendLines || job) form.set("lines", JSON.stringify(s.lines));
      if (drop.length) form.set("drop", JSON.stringify(drop));
      linesDirty = false;
      const ok = await post(form);
      lastPost = Date.now();
      if (!ok) { recent = before; linesDirty ||= sendLines || !!job; emit(); return; }
      hearingSent = hearing;
      if (drop.length) lookedUpTo = lastFrame - KEEP_FRAMES + 1;
      if (seen) {
        lastFrame = n; lastFrameAt = seen.at; s.frames = n;
        if (gone) gone.pictures++;
        if (job) { keepers.add(n); if (jobPicture === job) jobPicture = null; }
        else {
          eye.kept();
          if (seen.change >= 0.5 && seen.at - lastBig > KEEP_BIG_EVERY_MS) { lastBig = seen.at; keepers.add(n); }
          ring = [...ring.filter((f) => f.at > seen.at - RING_MS), { n, at: seen.at, change: seen.change, blob: seen.blob }];
        }
      }
      emit();
    } finally {
      busy = false;
      if (again) { again = false; void tick(true); }
    }
  }

  // ── What the build chat says back ──
  let saysAt = 0, reading = false;
  async function readSays() {
    const open = s.chatAt != null || s.jobs.some((j) => j.state === "sent" || j.state === "doing" || j.live);
    if (!s.base || reading || s.over || Date.now() - saysAt < (open ? 1900 : 7900)) return;
    saysAt = Date.now(); reading = true;
    try {
      const r = await fetch(`${s.base}/${livePath(code, SAY_FILE)}?t=${saysAt}`, { cache: "no-store" });
      if (!r.ok) return; // nothing said yet
      says = cleanSays(await r.json());
      const fresh = says.filter((x) => x.n > saidUpTo);
      if (!fresh.length) return;
      saidUpTo = fresh[fresh.length - 1].n;
      s.chatAt = fresh[fresh.length - 1].at;
      s.jobs = jobViews(s.lines, says);
      fresh.forEach((x) => { if (x.text) talker.news(x.text); });
      emit();
    } catch { /* next time */ } finally { reading = false; }
  }

  async function stop() {
    if (s.over) return;
    s.over = true;
    talker.close(); ear?.stop(); ring = [];
    // Wait for a send in flight, then say it has ended.
    for (let i = 0; i < 40 && busy; i++) await new Promise((r) => setTimeout(r, 100));
    document.removeEventListener("visibilitychange", onLeave);
    clock.close(); eye.close();
    stream.getTracks().forEach((t) => t.stop());
    const form = new FormData();
    form.set("code", code);
    form.set("state", JSON.stringify(stateFor(Date.now())));
    form.set("lines", JSON.stringify(s.lines));
    if (!(await post(form))) await post(form);
    emit();
  }

  // The browser's own "Stop sharing" bar ends it too.
  track.addEventListener("ended", () => { void stop(); });
  clock.every(FRAME_EVERY_MS, () => { if (gone) gone.beats++; void tick(); void readSays(); });
  clock.every(PASS_EVERY_MS, () => { void getPass(); });
  emit();
  await getPass();
  void tick();
  return {
    stop,
    type: (text) => { if (!s.over && text.trim()) { talker.typed(text.trim()); void tick(true); } },
    setTalk: (on) => talker.setOn(on && s.canTalk),
    hearMe: () => talker.hearMe(),
  };
}

export { speechCtor };
