/**
 * lib/liveShare.ts — "Live share (test)" on the admin Videos page (Harry,
 * 20 Oct 2026: "what if it was a live share screen? That gives some sort of
 * link, where then Claude can be given that link, see what you're seeing in
 * real time, and hear what you're saying").
 *
 * A Claude chat cannot watch a video stream. It can read pictures and text it
 * fetches. So a live share is near-real-time: once a second the browser
 * sends a small picture of the screen (only when it changed) and the lines of
 * what the person said, into public storage under live/<code>/. A Claude chat
 * runs scripts/live-watch.mts, which stays quiet and wakes the chat once: for
 * a change, for "plan", or at the end.
 *
 * Since 25 Dec 2026 it also goes the other way ("does it then act in the
 * Claude chat and make changes as quickly as possible and push them live?"):
 * a change asked for out loud is written down as a JOB on Claude's line. The
 * watcher wakes the chat with it, the chat makes the change and sends a
 * sentence and a picture back (say.json), and the browser says it out loud.
 *
 * Pure parts only here (tested in tests/star/liveShare.mts): the code, the
 * file names, what to prune, the transcript, "did the picture change". The
 * browser side is lib/liveShareBrowser.ts; the server side is
 * app/api/admin/live-share and lib/liveShareStore.ts.
 */

/** Same letters as legend share codes: no I, O, 0 or 1 to misread. */
export const LIVE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const LIVE_CODE = /^[A-HJ-NP-Z2-9]{6}$/;

/**
 * A picture every this many ms, when the screen changed. Harry, 20 Oct 2026:
 * "if it could do one picture a second … worth having as a test".
 */
export const FRAME_EVERY_MS = 1000;
/** Pictures are this wide (or the screen's own width, if smaller). */
export const FRAME_WIDTH = 720;
/**
 * The newest pictures kept in storage (about 5 minutes at one a second). Older
 * ones go, except the keepers: the picture that goes with something said, and
 * the ones where the screen changed a lot. So a chat that joins late still
 * gets the pictures that matter.
 */
export const KEEP_FRAMES = 300;
/** Old pictures are deleted this many at a time, not one every second. */
export const DROP_BATCH = 25;
/** A share ends by itself after an hour. */
export const MAX_LIVE_MS = 60 * 60 * 1000;
/** Without a new picture, the page still says "still here" this often. */
export const HEARTBEAT_MS = 15000;
/** Sent with each picture and question by an admin's browser (lib/livePass.ts), so they need no look-ups. */
export const PASS_HEADER = "x-live-pass";
/** Transcript lines kept. */
export const KEEP_LINES = 600;
/** Storage folder (bucket tierlist-images). */
export const LIVE_FOLDER = "live";

export function newLiveCode(rand: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += LIVE_ALPHABET[Math.floor(rand() * LIVE_ALPHABET.length) % LIVE_ALPHABET.length];
  return s;
}

/**
 * A code from whatever was pasted: "K7Q2XM", "k7q2xm", "K7Q 2XM" or the
 * whole link ".../admin/videos/live/K7Q2XM". Null when there is none.
 */
export function parseLiveCode(text: string | null | undefined): string | null {
  if (!text) return null;
  const fromLink = text.match(/\/live\/([A-Za-z0-9]{6})(?:[/?#\s]|$)/);
  const raw = (fromLink ? fromLink[1] : text).replace(/[\s-]/g, "").toUpperCase();
  return LIVE_CODE.test(raw) ? raw : null;
}

export const liveLink = (code: string, origin = "https://knowitball.co.uk") => `${origin.replace(/\/$/, "")}/admin/videos/live/${code}`;

/**
 * What is pasted into the chat: the code and this share's own key
 * ("K7Q2XM.3f9a1c2b4d5e"). The key is what lets that chat talk back into this
 * one share (lib/livePass.ts makes it). Reading needs only the code.
 */
export const liveRef = (code: string, key?: string | null) => (key ? `${code}.${key}` : code);
export function parseLiveRef(text: string | null | undefined): { code: string; key: string | null } | null {
  const m = (text ?? "").trim().match(/^([A-Za-z0-9]{6})\.([a-f0-9]{12})$/);
  if (m && LIVE_CODE.test(m[1].toUpperCase())) return { code: m[1].toUpperCase(), key: m[2] };
  const code = parseLiveCode(text);
  return code ? { code, key: null } : null;
}

/**
 * The one line to paste into a NEW Claude chat. Short on purpose: the script
 * prints what to do at the moment it is needed.
 */
export const claudeLineFor = (code: string, key?: string | null) =>
  `Live share ${code}: run \`npx tsx scripts/live-watch.mts ${liveRef(code, key)} --wait\` in the background (timeout 2 hours) and end your turn. (No such file? Merge origin/main into your branch first.) Don't poll it or read its output while it runs. It stays quiet while I play and talk. It finishes when I ask for a change out loud, say "plan" or stop the share, and prints what I said and what to do next. Do what it prints. Put something on the live site only when it says I said so.`;

/** Frame 7 → "f000007.jpg" (sorts in order). */
export function frameName(n: number): string {
  return `f${String(Math.max(0, Math.floor(n))).padStart(6, "0")}.jpg`;
}
export function frameNumber(name: string): number | null {
  const m = name.match(/^f(\d{6})\.jpg$/);
  return m ? Number(m[1]) : null;
}

/**
 * Old pictures that can go now: not in the newest `keep`, not a keeper, not
 * looked at before (`from` = the first number not looked at yet). Empty until
 * there is a batch, so it is one small delete every half minute or so.
 */
export function framesToDrop(from: number, last: number, keepers: ReadonlySet<number>, keep = KEEP_FRAMES, batch = DROP_BATCH): number[] {
  const upTo = last - keep;
  if (upTo - from + 1 < batch) return [];
  const out: number[] = [];
  for (let i = Math.max(1, from); i <= upTo; i++) if (!keepers.has(i)) out.push(i);
  return out;
}
/** The delete list as the server takes it: only old pictures of this share, at most 200. */
export function cleanDrop(raw: unknown, last: number, keep = KEEP_FRAMES): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 200).map((x) => Math.floor(num(x))).filter((n) => n >= 1 && n <= last - keep).map(frameName);
}

/** Folder paths inside the bucket. */
export const livePath = (code: string, file: string) => `${LIVE_FOLDER}/${code}/${file}`;

/** "claude" = what Talk back answered out loud (lib/liveTalk.ts). */
export type LineBy = "voice" | "typed" | "claude";
export interface LiveLine {
  /** 1, 2, 3 … never reused, so a watcher knows which lines are new. */
  n: number;
  /** ms since the share started. */
  at: number;
  text: string;
  by: LineBy;
  /** The picture on screen when it was said (0 or missing = none yet). */
  frame?: number;
  /** On Claude's answer: a change was asked for. */
  job?: LiveJob;
  /** On Claude's answer: from your last word to its first spoken word, in ms. */
  ms?: number;
}

/** A change asked for out loud, for the build chat to make. */
export interface LiveJob {
  /** 1, 2, 3 … in this share. */
  n: number;
  /** Written out in full by the quick AI, which could see the screen. A help, not an order. */
  text: string;
  /** The person's own words. These decide. */
  ask: string;
  /** They said to put it on the live site, read from their own words by code (lib/liveTalk.ts saysLive), never by the AI. */
  live: boolean;
  /** The page of our site they were on, when it was on this computer ("/star-dev"). */
  page: string;
}

/**
 * Adds one line. Empty text, or the same words said again within 4 s (speech
 * recognition sometimes repeats a phrase), is ignored. Keeps the last `max`.
 */
export function addLine(lines: LiveLine[], text: string, at: number, by: LineBy, max = KEEP_LINES, frame = 0, extra: Pick<LiveLine, "job" | "ms"> = {}): LiveLine[] {
  const t = text.replace(/\s+/g, " ").trim().slice(0, 500);
  if (!t) return lines;
  const last = lines[lines.length - 1];
  if (last && !extra.job && last.text.toLowerCase() === t.toLowerCase() && at - last.at < 4000) return lines;
  const next = [...lines, { n: (last?.n ?? 0) + 1, at: Math.max(0, Math.round(at)), text: t, by, ...(frame ? { frame } : {}), ...(extra.job ? { job: extra.job } : {}), ...(extra.ms ? { ms: Math.round(extra.ms) } : {}) }];
  return next.length > max ? next.slice(next.length - max) : next;
}

/** Lines the watcher hasn't printed yet. */
export function linesAfter(lines: LiveLine[], seen: number): LiveLine[] {
  return lines.filter((l) => l.n > seen);
}

/** "0:07", "12:40". */
export function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The thumbnail compared each second: 64 × 36, red/green/blue (3 bytes a pixel). */
export const THUMB_W = 64, THUMB_H = 36, THUMB_CHANNELS = 3;

/**
 * Did the picture change? `a` and `b` are the same tiny thumbnail. Changed
 * when any value moved more than `step` (0–255), or there is no earlier
 * picture. Each thumbnail pixel is about 20 × 20 real pixels, so a number
 * ticking over or a button lighting up counts; a fade of a few levels does not.
 */
export function pictureChanged(a: ArrayLike<number> | null, b: ArrayLike<number>, step = 10): boolean {
  if (!a || a.length !== b.length || b.length === 0) return true;
  for (let i = 0; i < b.length; i++) if (Math.abs(a[i] - b[i]) > step) return true;
  return false;
}

/**
 * How much of the screen changed between two thumbnails: the share of pixels
 * where any colour moved by more than `step` (0–255). 0 = identical, 1 =
 * every pixel. No earlier picture counts as all of it. Colour, not grey: a
 * green screen and a blue one can be the same grey.
 */
export function changeShare(a: ArrayLike<number> | null, b: ArrayLike<number>, step = 24, channels = THUMB_CHANNELS): number {
  if (!a || a.length !== b.length || b.length === 0) return 1;
  const px = Math.floor(b.length / channels);
  let moved = 0;
  for (let p = 0; p < px; p++) {
    for (let c = 0; c < channels; c++) {
      const i = p * channels + c;
      if (Math.abs(a[i] - b[i]) > step) { moved++; break; }
    }
  }
  return px ? moved / px : 0;
}

export type ChangeKind = "new screen" | "part changed" | "small change";
export function changeKind(share: number): ChangeKind {
  return share >= 0.5 ? "new screen" : share >= 0.12 ? "part changed" : "small change";
}

/** One picture in state.json's short list: its number, when, and how much changed. */
export interface FrameNote { n: number; at: number; change: number }
/** Notes kept in state.json (a watcher polling every 2–3 s sees each one). */
export const KEEP_NOTES = 12;

/**
 * "plan" said as an order: the last word of a line ("okay plan", "so yeah
 * plan"), not "finish this plan". Ends a --wait watch, share still running.
 */
export function saysPlan(text: string): boolean {
  const m = text.toLowerCase().replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ").trim().match(/^(?:(.*) )?plan$/);
  if (!m) return false;
  return !/(?:^| )(?:the|this|that|a|my|our|your|new|one|full|whole|good|bad|no|of|to|what|which|same|old|next)$/.test(m[1] ?? "");
}

/** What state.json holds. Times are ms since 1970. */
/** Our page was left for another app or tab: what still worked while it was out of sight. */
export interface AwayNote {
  /** Milliseconds into the share. `to` null = still away. */
  from: number; to: number | null;
  /** Seconds the page was awake, pictures taken, lines heard, answers spoken. */
  beats: number; pictures: number; words: number; spoke: number;
}
export interface LiveState {
  code: string;
  who: string;
  startedAt: number;
  /** When it ends by itself. */
  endsAt: number;
  /** Set when Stop was pressed (or sharing ended). */
  stoppedAt: number | null;
  /** The newest picture number (0 = none yet). */
  lastFrame: number;
  /** When that picture was on the screen (the sharer's clock). */
  lastFrameAt: number;
  /** Lowest frame number still kept. */
  firstFrame: number;
  /** The newest few pictures and how much each changed (oldest first). */
  recent: FrameNote[];
  /** "on" = speech is being written down; "none" = this browser can't; "blocked" = mic said no; "off" = turned off. */
  voice: "on" | "none" | "blocked" | "off";
  /** Words being heard right now, not yet a full line. */
  hearing: string;
  /** Lines in transcript.json. */
  lines: number;
  /** The page of our site they are on ("" = not known, or not our site). */
  page: string;
  /** Times our page was left for another app or tab. */
  away: AwayNote[];
  /** The server's clock when this was saved. */
  savedAt: number;
}

const num = (v: unknown, d = 0) => (typeof v === "number" && isFinite(v) ? v : d);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** An address on our own site ("/star-dev?tab=shop"), or "". */
export const cleanPage = (v: unknown) => { const p = str(v, 120); return /^\/[A-Za-z0-9\-._~/?=&%[\]]*$/.test(p) ? p : ""; };

function cleanJob(raw: unknown): LiveJob | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>, text = str(o.text, 600).replace(/\s+/g, " ").trim();
  if (!text) return null;
  return { n: Math.max(1, Math.floor(num(o.n, 1))), text, ask: str(o.ask, 600).replace(/\s+/g, " ").trim(), live: o.live === true, page: cleanPage(o.page) };
}

/** Cleans a state the page sent, so the file always has the right shape. */
export function cleanState(raw: unknown, code: string, savedAt: number): LiveState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const voice = r.voice === "on" || r.voice === "none" || r.voice === "blocked" || r.voice === "off" ? r.voice : "none";
  const startedAt = num(r.startedAt, savedAt);
  return {
    code,
    who: str(r.who, 20),
    startedAt,
    endsAt: Math.min(num(r.endsAt, startedAt + MAX_LIVE_MS), startedAt + MAX_LIVE_MS),
    stoppedAt: r.stoppedAt == null ? null : num(r.stoppedAt, savedAt),
    lastFrame: Math.max(0, Math.floor(num(r.lastFrame))),
    lastFrameAt: num(r.lastFrameAt),
    firstFrame: Math.max(0, Math.floor(num(r.firstFrame))),
    recent: Array.isArray(r.recent)
      ? r.recent.slice(-KEEP_NOTES).filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
        .map((x) => ({ n: Math.max(0, Math.floor(num(x.n))), at: num(x.at), change: Math.min(1, Math.max(0, num(x.change))) }))
      : [],
    voice,
    hearing: str(r.hearing, 300),
    lines: Math.max(0, Math.floor(num(r.lines))),
    page: cleanPage(r.page),
    away: (Array.isArray(r.away) ? r.away : []).slice(-20).filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
      .map((x) => ({ from: num(x.from), to: x.to == null ? null : num(x.to), beats: num(x.beats), pictures: num(x.pictures), words: num(x.words), spoke: num(x.spoke) })),
    savedAt,
  };
}

/** Cleans transcript lines the page sent. */
export function cleanLines(raw: unknown): LiveLine[] {
  if (!Array.isArray(raw)) return [];
  const out: LiveLine[] = [];
  for (const l of raw.slice(-KEEP_LINES)) {
    if (!l || typeof l !== "object") continue;
    const o = l as Record<string, unknown>;
    const text = str(o.text, 500).trim();
    if (!text) continue;
    const by = o.by === "typed" || o.by === "claude" ? o.by : "voice", job = by === "claude" ? cleanJob(o.job) : null;
    out.push({
      n: Math.max(1, Math.floor(num(o.n, 1))), at: Math.max(0, num(o.at)), text, by,
      ...(num(o.frame) >= 1 ? { frame: Math.floor(num(o.frame)) } : {}), ...(job ? { job } : {}), ...(num(o.ms) > 0 ? { ms: Math.round(num(o.ms)) } : {}),
    });
  }
  return out;
}

/* ── What the build chat says back (say.json) ────────────────────────── */

/**
 * "here" = a chat is watching · "doing" / "done" / "live" / "problem" = where
 * a job is · "note" = just something to say.
 */
export const SAY_STATES = ["here", "doing", "done", "live", "problem", "note"] as const;
export type SayState = (typeof SAY_STATES)[number];
export interface SayNote {
  n: number;
  /** The server's clock, ms since 1970. */
  at: number;
  /** Read out loud. "" = nothing to say, only a state. */
  text: string;
  job: number | null;
  state: SayState;
  /** A picture of the change, a file in the share's folder. */
  picture: string | null;
}
export const KEEP_SAYS = 100;
export const MAX_SAY = 300;
export const SAY_FILE = "say.json";

/** Adds what the chat sent to the list. Null when there is nothing in it. */
export function addSay(list: readonly SayNote[], raw: { text?: unknown; job?: unknown; state?: unknown }, at: number, picture: string | null): SayNote[] | null {
  const text = str(raw.text, MAX_SAY).replace(/\s+/g, " ").trim();
  const state = SAY_STATES.find((s) => s === raw.state) ?? "note";
  const job = Math.floor(Number(raw.job)) || 0;
  if (!text && !picture && state === "note") return null;
  return [...list, { n: (list[list.length - 1]?.n ?? 0) + 1, at, text, job: job >= 1 && job < 10_000 ? job : null, state, picture }].slice(-KEEP_SAYS);
}
export function cleanSays(raw: unknown): SayNote[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-KEEP_SAYS).filter((x): x is Record<string, unknown> => !!x && typeof x === "object").map((x) => ({
    n: Math.max(1, Math.floor(num(x.n, 1))), at: num(x.at), text: str(x.text, MAX_SAY), job: num(x.job) >= 1 ? Math.floor(num(x.job)) : null,
    state: SAY_STATES.find((s) => s === x.state) ?? "note", picture: typeof x.picture === "string" && /^say\d{6}\.(jpg|png)$/.test(x.picture) ? x.picture : null,
  }));
}

export type JobState = "sent" | "doing" | "done" | "live" | "problem";
/** A job and where it is, from the lines and what the build chat sent back. */
export interface JobView extends LiveJob {
  state: JobState;
  /** The last thing the chat said about it. */
  note: string;
  /** Its last picture, a file in the share's folder. */
  picture: string | null;
  /** When it was asked for, ms since the share started, and on which line. */
  at: number;
  line: number;
}
export function jobViews(lines: readonly LiveLine[], says: readonly SayNote[]): JobView[] {
  const out: JobView[] = [];
  for (const l of lines) if (l.job) out.push({ ...l.job, state: "sent", note: "", picture: null, at: l.at, line: l.n });
  for (const s of says) {
    const j = out.find((x) => x.n === s.job);
    if (!j) continue;
    if (s.state !== "here" && s.state !== "note") j.state = s.state;
    if (s.text) j.note = s.text;
    if (s.picture) j.picture = s.picture;
  }
  return out;
}
/** Where a job is, in words a person would use. */
export const JOB_WORDS: Record<JobState, string> = {
  sent: "passed on", doing: "being made", done: "made, not live yet", live: "live on the site", problem: "stuck",
};

/** Over: Stop was pressed, its hour is up, or nothing came for 60 s past its end. */
export function isOver(s: LiveState, now: number): boolean {
  return s.stoppedAt != null || now > s.endsAt + 60_000;
}
