/**
 * THE SPEED TEST — the pure half (Harry, 28 Nov 2026: "I don't like how our speed tester works - like it
 * forces you to play each page - I want to just play the game for say 10 mins and u save all findings
 * needed - maybe have a guided/non guided test").
 *
 * The old Lag test (lib/star/lagTest.ts) walks you page by page: "I'm there", 20–40 s, next page. This
 * one records ONE session while you just play:
 *   - FREE PLAY (the default): tap Start, play for about 10 minutes, tap the dot to stop (it stops by
 *     itself at 15 minutes);
 *   - GUIDED: the same recording, plus a short checklist ("Go to the garden", "Play a match chance" …)
 *     that ticks itself off when you get there, in any order. Nothing forces a page; any goal can be skipped.
 * What one session keeps (the browser half, lib/star/speedTestRun.ts, fills it):
 *   - per screen/place: time there, every frame gap in a 1 ms histogram (fps, 1-in-20 and worst frame),
 *     the 3D draws, triangles and pixel ratio seen;
 *   - every hitch (one frame gap over 100 ms) with the screen, the place, what was tapped just before,
 *     and the loading screen if one was up;
 *   - every loading screen and how long the place took;
 *   - every jump between screens: the tap → the new screen drawing smoothly again (ms);
 *   - quality rung changes, errors (page errors, unhandled rejections, console errors), the JS heap;
 *   - the device, the reloads mid-test, and what the test itself cost (its own time, measured).
 * Then: a summary (top 5 slowest moments, slowest loads, a grade A–E for the phone), as a card on the
 * phone and as text for a Claude chat (scripts/perf-report.mts --session <id> / --latest).
 *
 * Everything here is pure (no window, no clock, no "@/" imports) so the terminal script and
 * tests/star/speedTest.mts read the same numbers.
 */

export const SPEED_AIM_MS = 10 * 60_000;
/** It stops by itself here (Harry: "auto-stops at 15 min"). */
export const SPEED_MAX_MS = 15 * 60_000;
/** A frame gap over this is a hitch (Harry: "every hitch over ~100 ms"). */
export const HITCH_MS = 100;
/** Hitches this close together on the same screen are one "moment". */
export const MOMENT_GAP_S = 1.5;
/** A jump is done when this many frames in a row come under JUMP_SMOOTH_MS with no loading screen up. */
export const JUMP_SMOOTH_FRAMES = 3;
export const JUMP_SMOOTH_MS = 50;
/** A jump that never settles is cut here. */
export const JUMP_MAX_MS = 30_000;
/** A tap this long before a screen change started that change. */
export const TAP_LEAD_MS = 1500;
/** Caps, so a session never grows without end. */
export const MAX_EVENTS = 900;
export const MAX_SCREENS = 60;
/** At most this many events in one events row (the migration's check allows 60). */
export const EVENTS_PER_ROW = 40;
export const SPEED_ID_PREFIX = "st-";

export type SpeedMode = "free" | "guided";

// ── per screen ─────────────────────────────────────────────────────────────────

/** Frame gaps in 1 ms buckets: index i = gaps of i..i+1 ms; the last bucket is everything over 150 ms. */
export const HIST_LEN = 151;

export interface ScreenAcc {
  screen: string;
  place: string | null;
  /** Visible time measured here (ms). */
  ms: number;
  frames: number;
  hist: number[];
  worst: number;
  hitches: number;
  /** 3D counters seen here, one per 5 s at most (kept to 60). */
  draws: number[];
  tris: number[];
  px: number[];
}

export const screenKey = (screen: string, place: string | null) => `${screen}|${place ?? ""}`;

export function newScreen(screen: string, place: string | null): ScreenAcc {
  return { screen: screen.slice(0, 40), place: place ? place.slice(0, 20) : null, ms: 0, frames: 0, hist: new Array(HIST_LEN).fill(0), worst: 0, hitches: 0, draws: [], tris: [], px: [] };
}

/** One frame gap, filed under its screen. */
export function addGap(a: ScreenAcc, gapMs: number): void {
  if (!(gapMs > 0) || !Number.isFinite(gapMs)) return;
  a.frames++;
  a.ms += gapMs;
  a.hist[Math.min(HIST_LEN - 1, Math.floor(gapMs))]++;
  if (gapMs > a.worst) a.worst = gapMs;
  if (gapMs > HITCH_MS) a.hitches++;
}

/** A percentile (0–100) of the gaps in a histogram (the bucket's upper edge, ms). */
export function histPercentile(hist: readonly number[], p: number): number {
  const n = hist.reduce((s, x) => s + x, 0);
  if (!n) return 0;
  const rank = Math.ceil((Math.min(100, Math.max(0, p)) / 100) * n);
  let seen = 0;
  for (let i = 0; i < hist.length; i++) { seen += hist[i]; if (seen >= rank) return i + 1; }
  return hist.length;
}

const pushCapped = (a: number[], x: number, cap = 60) => { if (Number.isFinite(x)) { a.push(x); if (a.length > cap) a.shift(); } };
export function addCounters(a: ScreenAcc, c: { draws?: number | null; tris?: number | null; px?: number | null }): void {
  if (typeof c.draws === "number") pushCapped(a.draws, c.draws);
  if (typeof c.tris === "number") pushCapped(a.tris, c.tris);
  if (typeof c.px === "number") pushCapped(a.px, c.px);
}

const median = (a: readonly number[]) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const r1 = (x: number) => Math.round(x * 10) / 10;

export interface ScreenLine { screen: string; place: string | null; seconds: number; fps: number | null; p95: number | null; worst: number; hitches: number; draws: number | null; tris: number | null; px: number | null }

export function screenLine(a: ScreenAcc): ScreenLine {
  return {
    screen: a.screen, place: a.place, seconds: r1(a.ms / 1000),
    fps: a.frames >= 2 && a.ms > 0 ? r1((a.frames * 1000) / a.ms) : null,
    p95: a.frames >= 20 ? histPercentile(a.hist, 95) : null,
    worst: Math.round(a.worst), hitches: a.hitches,
    draws: median(a.draws), tris: median(a.tris) === null ? null : Math.round(median(a.tris)!), px: median(a.px),
  };
}

// ── events ─────────────────────────────────────────────────────────────────────

/** t = seconds since the test started. Short keys: these go to the table in batches. */
export type SpeedEvent =
  | { k: "hitch"; t: number; ms: number; screen: string; place: string | null; act?: string; loading?: string }
  | { k: "load"; t: number; section: string; ms: number; shown: boolean; screen: string }
  | { k: "jump"; t: number; from: string; to: string; ms: number; via?: string; settled: boolean }
  | { k: "rung"; t: number; from: number | null; to: number | null; tier: string | null; screen: string }
  | { k: "err"; t: number; what: "error" | "rejection" | "console"; msg: string; screen: string }
  | { k: "mem"; t: number; heapMB: number; screen: string }
  | { k: "reload"; t: number }
  | { k: "goal"; t: number; id: string; skipped?: boolean };

/** An error message, safe to keep: one line, no addresses, no long numbers, at most 100 characters. */
export function safeMessage(raw: unknown): string {
  let s = typeof raw === "string" ? raw : raw instanceof Error ? `${raw.name}: ${raw.message}` : (() => { try { return JSON.stringify(raw) ?? String(raw); } catch { return String(raw); } })();
  s = s.replace(/\s+/g, " ").trim()
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>")
    .replace(/(https?:\/\/[^\s?#]+)[?#][^\s]*/g, "$1")
    .replace(/eyJ[\w-]{10,}\.[\w-]+\.[\w-]+/g, "<token>")
    .replace(/\d{7,}/g, "#");
  return (s || "(empty)").slice(0, 100);
}

// ── the guided checklist ───────────────────────────────────────────────────────

export interface Where { phase: string | null; nav: string | null; place: string | null; screen: string }

/** What has happened so far: shots struck, and milliseconds spent in a match, in the story, in its match, in a talk. */
export interface SpeedDone { shots: number; matchMs: number; storyMs?: number; storyMatchMs?: number; talkMs?: number }

export interface SpeedGoal {
  id: string; label: string; hint: string;
  /** Straight there, on a test page with a made-up player (no career or save needed): the test carries on across pages. */
  go?: string;
  /** Not one of the first seven (about three minutes): only if you have time. */
  more?: boolean;
  reached: (w: Where, e: SpeedDone) => boolean;
}

/** Any order, each skippable. Nothing here changes the career: a goal you can't reach, you skip. The first seven take about three minutes. */
export const SPEED_GOALS: readonly SpeedGoal[] = [
  { id: "story", label: "Story mode, 20 seconds", hint: "Watch the first scene and tap through a few lines", go: "/star-story-mode-dev?ch=1&bare=1", reached: (_w, e) => (e.storyMs ?? 0) >= 20_000 },
  { id: "storymatch", label: "The story's match: shoot", hint: "The first scene has a match in it: take the shot", go: "/star-story-mode-dev?ch=1&bare=1", reached: (_w, e) => (e.storyMatchMs ?? 0) >= 8_000 },
  { id: "talk", label: "A talk, close up", hint: "Pick an answer or two", go: "/star-talk3d-dev?play=0&shot=1", reached: (_w, e) => (e.talkMs ?? 0) >= 10_000 },
  { id: "chance", label: "Play a match chance", hint: "Aim, shoot, and watch the replay camera", go: "/star-live-chances-dev?go=1", reached: (_w, e) => e.shots > 0 || e.matchMs - (e.storyMatchMs ?? 0) >= 20_000 },
  { id: "garden", label: "Walk round the garden", hint: "Phone → Garden", go: "/star-garden3d-dev?bare=1", reached: (w) => w.place === "garden" },
  { id: "house", label: "Go in your house", hint: "Garden → the house", go: "/star-home3d-dev?bare=1", reached: (w) => w.place === "house" },
  { id: "shop3d", label: "Walk the 3D shop", hint: "Shop → Walk the 3D shop, or the shop door in the garden", go: "/star-shop3d-dev?bare=1", reached: (w) => w.place === "shop" },
  { id: "shop", label: "Open the shop", hint: "In a career: Home → Shop", more: true, reached: (w) => !!w.phase && ((w.phase.startsWith("shop-") && w.phase !== "shop-3d") || w.phase === "store") },
  { id: "drive", label: "Drive to training", hint: "Garden gate → the car (if it's switched on)", more: true, reached: (w) => w.place === "drive" || w.place === "compound" },
  { id: "train3d", label: "Train in 3D", hint: "Training → a 3D drill or the gym", more: true, reached: (w) => w.place === "training" || w.place === "gym" },
  { id: "phone", label: "Open your phone", hint: "In a career: Phone, then any app", more: true, reached: (w) => w.phase === "media" || w.nav === "media" || w.place === "phone" },
];

/**
 * THE TOUR (25 Dec 2026: "one tap and about three minutes"): the guided test that walks itself. Each stop's page opens
 * by itself, stays `stay` seconds once its 3D is up (never more than TOUR_WAIT_S for a page that will not come), then
 * the next; after the last one the test ends and sends. He only plays what he sees.
 */
export const SPEED_TOUR: readonly { ids: readonly string[]; stay: number }[] = [
  { ids: ["story", "storymatch"], stay: 45 }, { ids: ["talk"], stay: 20 }, { ids: ["chance"], stay: 30 },
  { ids: ["garden"], stay: 25 }, { ids: ["house"], stay: 20 }, { ids: ["shop3d"], stay: 20 },
];
export const TOUR_WAIT_S = 40;
/** Time to move on? up: seconds with the place on screen; here: seconds on this page at all. */
export const tourOver = (stop: number, up: number, here: number) => up >= (SPEED_TOUR[stop]?.stay ?? 0) || here - up >= TOUR_WAIT_S;
/** The page of a stop, or null after the last. */
export const tourPage = (stop: number) => SPEED_GOALS.find((g) => g.id === SPEED_TOUR[stop]?.ids[0])?.go ?? null;

export type GoalState = "done" | "skipped";

/** The goals newly reached at this moment (ids). */
export function goalsReached(done: Readonly<Record<string, GoalState>>, w: Where, e: SpeedDone): string[] {
  return SPEED_GOALS.filter((g) => !done[g.id] && g.reached(w, e)).map((g) => g.id);
}

// ── the session ────────────────────────────────────────────────────────────────

export interface SpeedDevice {
  device: string | null; os: string | null; browser: string | null; gpu: string | null; gpuClass: string | null;
  screen: string | null; dpr: number | null; memGB: number | null; cores: number | null; quality: string | null; build: string | null;
}

export interface SpeedSession {
  v: 1;
  id: string;
  mode: SpeedMode;
  startedAt: number;
  endedAt: number | null;
  /** Why it ended: tapped stop, 15 minutes, or not yet. */
  ended: "stop" | "time" | null;
  screens: Record<string, ScreenAcc>;
  events: SpeedEvent[];
  /** Events past MAX_EVENTS (the least useful kinds go first). */
  droppedEvents: number;
  goals: Record<string, GoalState>;
  device: SpeedDevice | null;
  /** The test's own time (its frame clock, its 1 s timer, its sends), ms. */
  overheadMs: number;
  reloads: number;
  /** The stop of the tour it is at; absent: not a tour. */
  tour?: number;
}

export function newSpeedId(now: number, rand: number): string {
  return `${SPEED_ID_PREFIX}${now.toString(36)}-${Math.floor(rand * 36 ** 6).toString(36).padStart(6, "0")}`;
}

export function newSession(id: string, mode: SpeedMode, now: number): SpeedSession {
  return { v: 1, id, mode, startedAt: now, endedAt: null, ended: null, screens: {}, events: [], droppedEvents: 0, goals: {}, device: null, overheadMs: 0, reloads: 0 };
}

export function screenAcc(s: SpeedSession, screen: string, place: string | null): ScreenAcc {
  const k = screenKey(screen, place);
  let a = s.screens[k];
  if (!a) {
    if (Object.keys(s.screens).length >= MAX_SCREENS) { const other = screenKey("other", null); a = s.screens[other] ??= newScreen("other", null); return a; }
    a = s.screens[k] = newScreen(screen, place);
  }
  return a;
}

/** Keep an event. Past the cap, memory readings go first, then the smallest hitches. */
export function addEvent(s: SpeedSession, e: SpeedEvent): void {
  s.events.push(e);
  if (s.events.length <= MAX_EVENTS) return;
  let i = s.events.findIndex((x) => x.k === "mem");
  if (i < 0) {
    let small = Infinity;
    s.events.forEach((x, j) => { if (x.k === "hitch" && x.ms < small) { small = x.ms; i = j; } });
  }
  s.events.splice(i < 0 ? 0 : i, 1);
  s.droppedEvents++;
}

/** Session length in ms (to the end, or to `now`). */
export const sessionMs = (s: SpeedSession, now: number) => Math.max(0, (s.endedAt ?? now) - s.startedAt);

// ── the findings ───────────────────────────────────────────────────────────────

export interface Moment { t: number; screen: string; place: string | null; worstMs: number; totalMs: number; n: number; act?: string; loading?: string }

/** Hitches grouped into moments (same screen, under 1.5 s from one's end to the next one's start), slowest first. */
export function moments(events: readonly SpeedEvent[]): Moment[] {
  const hs = events.filter((e): e is Extract<SpeedEvent, { k: "hitch" }> => e.k === "hitch").slice().sort((a, b) => a.t - b.t);
  const out: Moment[] = [];
  let cur: (Moment & { last: number }) | null = null;
  for (const h of hs) {
    if (cur && cur.screen === h.screen && h.t - h.ms / 1000 - cur.last <= MOMENT_GAP_S) { // its start, from the last one's end
      cur.n++; cur.totalMs += h.ms; cur.last = h.t;
      if (h.ms > cur.worstMs) cur.worstMs = h.ms;
      cur.act ??= h.act; cur.loading ??= h.loading;
      continue;
    }
    if (cur) { const { last: _l, ...m } = cur; void _l; out.push(m); }
    cur = { t: h.t, screen: h.screen, place: h.place, worstMs: h.ms, totalMs: h.ms, n: 1, act: h.act, loading: h.loading, last: h.t };
  }
  if (cur) { const { last: _l, ...m } = cur; void _l; out.push(m); }
  return out.sort((a, b) => b.worstMs - a.worstMs || b.totalMs - a.totalMs);
}

export type Letter = "A" | "B" | "C" | "D" | "E";
const LETTERS: Letter[] = ["E", "D", "C", "B", "A"];
export const GRADE_WORD: Record<Letter, string> = { A: "Smooth", B: "Good", C: "OK, some lag", D: "Laggy", E: "Very laggy" };

/** Higher is better: the first edge the value clears. */
const letterUp = (x: number, edges: [number, number, number, number]): Letter => (x >= edges[0] ? "A" : x >= edges[1] ? "B" : x >= edges[2] ? "C" : x >= edges[3] ? "D" : "E");
/** Lower is better. */
const letterDown = (x: number, edges: [number, number, number, number]): Letter => (x <= edges[0] ? "A" : x <= edges[1] ? "B" : x <= edges[2] ? "C" : x <= edges[3] ? "D" : "E");

export interface GradePart { name: string; value: string; letter: Letter; why: string }
export interface Grade { letter: Letter; word: string; parts: GradePart[] }

/**
 * The phone's grade: three plain parts, each A–E, then their average, never more than one letter
 * above the worst part (one very bad part pulls the grade down, one good part can't hide it).
 *   frames: the time-weighted frames a second (A 55+, B 45+, C 30+, D 20+);
 *   hitches: moments over 100 ms a minute (A ≤ 0.5, B ≤ 2, C ≤ 5, D ≤ 10);
 *   loading: the slowest loading screen (A ≤ 1.5 s, B ≤ 3, C ≤ 5, D ≤ 8).
 */
export function grade(i: { fps: number | null; momentsPerMin: number; slowestLoadMs: number | null }): Grade {
  const parts: GradePart[] = [];
  if (i.fps !== null) parts.push({ name: "Frames", value: `${Math.round(i.fps)} a second`, letter: letterUp(i.fps, [55, 45, 30, 20]), why: "A is 55+, B 45+, C 30+, D 20+" });
  parts.push({ name: "Hitches", value: `${r1(i.momentsPerMin)} a minute`, letter: letterDown(i.momentsPerMin, [0.5, 2, 5, 10]), why: "freezes over 0.1 s; A is under 1 every 2 minutes" });
  if (i.slowestLoadMs !== null) parts.push({ name: "Loading", value: `slowest ${r1(i.slowestLoadMs / 1000)} s`, letter: letterDown(i.slowestLoadMs, [1500, 3000, 5000, 8000]), why: "A is 1.5 s or less, B 3, C 5, D 8" });
  const sc = parts.map((p) => LETTERS.indexOf(p.letter));
  const worst = Math.min(...sc);
  const avg = Math.floor(sc.reduce((s, x) => s + x, 0) / sc.length);
  const letter = LETTERS[Math.min(avg, worst + 1)];
  return { letter, word: GRADE_WORD[letter], parts };
}

export interface SpeedSummary {
  v: 1;
  id: string;
  mode: SpeedMode;
  startedAt: number;
  minutes: number;
  final: boolean;
  ended: "stop" | "time" | null;
  device: SpeedDevice | null;
  grade: Grade;
  fps: number | null;
  screens: ScreenLine[];
  moments: Moment[];
  loads: Extract<SpeedEvent, { k: "load" }>[];
  jumps: Extract<SpeedEvent, { k: "jump" }>[];
  rungs: Extract<SpeedEvent, { k: "rung" }>[];
  errors: { what: string; msg: string; screen: string; n: number; t: number }[];
  heap: { start: number; end: number; peak: number } | null;
  goals: { id: string; label: string; state: GoalState | "open" }[] | null;
  counts: { hitches: number; moments: number; loads: number; jumps: number; errors: number; rungChanges: number; events: number; droppedEvents: number };
  /** The test's own cost: ms of its own work per minute, and as a share of the time. */
  overhead: { msPerMin: number; pct: number };
  reloads: number;
}

/** The findings of a session, from its screens and events. `top` caps each list. */
export function summarise(s: SpeedSession, now: number, top = 10): SpeedSummary {
  const ms = sessionMs(s, now);
  const mins = ms / 60_000;
  const screens = Object.values(s.screens).map(screenLine).filter((l) => l.seconds >= 1).sort((a, b) => (a.fps ?? 999) - (b.fps ?? 999) || b.seconds - a.seconds);
  const all = Object.values(s.screens);
  const frames = all.reduce((n, a) => n + a.frames, 0), fms = all.reduce((n, a) => n + a.ms, 0);
  const fps = frames >= 2 && fms > 0 ? r1((frames * 1000) / fms) : null;
  const ms_ = moments(s.events);
  const loads = s.events.filter((e): e is Extract<SpeedEvent, { k: "load" }> => e.k === "load").sort((a, b) => b.ms - a.ms);
  const jumps = s.events.filter((e): e is Extract<SpeedEvent, { k: "jump" }> => e.k === "jump").sort((a, b) => b.ms - a.ms);
  const rungs = s.events.filter((e): e is Extract<SpeedEvent, { k: "rung" }> => e.k === "rung");
  const errMap = new Map<string, { what: string; msg: string; screen: string; n: number; t: number }>();
  for (const e of s.events) {
    if (e.k !== "err") continue;
    const k = `${e.what}|${e.msg}`;
    const x = errMap.get(k);
    if (x) x.n++; else errMap.set(k, { what: e.what, msg: e.msg, screen: e.screen, n: 1, t: e.t });
  }
  const errors = Array.from(errMap.values()).sort((a, b) => b.n - a.n);
  const mem = s.events.filter((e): e is Extract<SpeedEvent, { k: "mem" }> => e.k === "mem");
  const heap = mem.length ? { start: mem[0].heapMB, end: mem[mem.length - 1].heapMB, peak: Math.max(...mem.map((m) => m.heapMB)) } : null;
  const slowestLoad = loads.length ? loads[0].ms : null;
  const g = grade({ fps, momentsPerMin: mins > 0.05 ? ms_.length / mins : 0, slowestLoadMs: slowestLoad });
  const goals = s.mode === "guided" ? SPEED_GOALS.map((x) => ({ id: x.id, label: x.label, state: s.goals[x.id] ?? ("open" as const) })) : null;
  return {
    v: 1, id: s.id, mode: s.mode, startedAt: s.startedAt, minutes: r1(mins), final: s.endedAt !== null, ended: s.ended,
    device: s.device, grade: g, fps,
    screens: screens.slice(0, 30), moments: ms_.slice(0, top), loads: loads.slice(0, top), jumps: jumps.slice(0, top), rungs: rungs.slice(0, top), errors: errors.slice(0, top),
    heap, goals,
    counts: {
      hitches: s.events.filter((e) => e.k === "hitch").length, moments: ms_.length, loads: loads.length, jumps: jumps.length,
      errors: s.events.filter((e) => e.k === "err").length, rungChanges: rungs.length, events: s.events.length, droppedEvents: s.droppedEvents,
    },
    overhead: { msPerMin: mins > 0 ? r1(s.overheadMs / mins) : 0, pct: ms > 0 ? Math.round((s.overheadMs / ms) * 10000) / 100 : 0 },
    reloads: s.reloads,
  };
}

// ── words ──────────────────────────────────────────────────────────────────────

/** Screen names as a person says them ("dashboard" is Home). */
const SCREEN_WORDS: Record<string, string> = {
  dashboard: "Home", "home-3d": "the house", garden: "the garden", "shop-3d": "the 3D shop", match: "a match", "pre-match": "before the match",
  "post-match": "after the match", media: "the phone", settings: "Settings", training: "Training", "training-3d": "3D training", "gym-3d": "the gym",
  "drive-3d": "the drive", "street-3d": "the high street", "casino-3d": "the casino", "shop-kib": "the shop", "shop-boots": "the boot shop",
  "shop-lifestyle": "the lifestyle shop", store: "the store", talk: "a talk, close up", "/star-live-chances-dev": "a match chance", league: "the league", skills: "Stats", life: "Life", "barber-3d": "the barber",
};
/** The Home screen's bottom-bar tabs (the screen is filed as "dashboard:<tab>"). */
const TAB_WORDS: Record<string, string> = { home: "Home", league: "the League tab", skills: "Stats", media: "the phone", play: "the Play tab", life: "the Life tab" };
export function screenWords(screen: string, place?: string | null): string {
  const tab = screen.startsWith("dashboard:") ? TAB_WORDS[screen.slice(10)] : undefined;
  const [kind, id] = screen.split(":");
  const scene = kind === "story" ? `story mode${id ? ` (${id})` : ""}` : kind === "story-match" ? `the story's match${id ? ` (${id})` : ""}` : undefined;
  const w = tab ?? scene ?? SCREEN_WORDS[screen] ?? screen;
  return place === "phone" ? `${w} (3D phone up)` : place === "match3d" ? `${w} (3D view)` : w;
}

const sec = (ms: number) => (ms >= 10_000 ? `${Math.round(ms / 1000)} s` : `${r1(ms / 1000)} s`);
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** One moment in plain English: "0.42 s freeze in the garden, after tapping "Garden" (3 hitches)". */
export function momentWords(m: Moment): string {
  const where = screenWords(m.screen, m.place);
  const after = m.act ? `, after ${m.act}` : "";
  const ld = m.loading ? ` (during the ${m.loading} loading screen)` : "";
  const many = m.n > 1 ? ` (${m.n} hitches, ${sec(m.totalMs)} in all)` : "";
  return `${sec(m.worstMs)} freeze in ${where}${after}${ld}${many}`;
}

/**
 * The whole session as text, ranked: the grade, what to look at first, then every list. The phone's
 * "Copy for Claude" and scripts/perf-report.mts --session print exactly this.
 */
export function summaryText(x: SpeedSummary, o: { extra?: string[] } = {}): string {
  const L: string[] = [];
  const d = x.device;
  const when = new Date(x.startedAt).toISOString().slice(0, 16).replace("T", " ");
  L.push(`SPEED TEST ${x.id} · ${x.mode === "guided" ? "guided" : "free play"} · ${x.minutes} min · started ${when} UTC${x.final ? "" : " · NOT FINISHED (no stop seen)"}`);
  if (d) L.push(`Device: ${[d.device, d.os, d.browser].filter(Boolean).join(" · ")} · GPU ${d.gpu ?? "?"}${d.gpuClass ? ` (${d.gpuClass})` : ""} · ${d.screen ?? "?"} @${d.dpr ?? "?"}x · ${d.cores ?? "?"} cores${d.memGB ? ` · ${d.memGB} GB` : ""} · 3D quality ${d.quality ?? "?"}${d.build ? ` · build ${d.build}` : ""}`);
  L.push(`GRADE ${x.grade.letter} (${x.grade.word}): ${x.grade.parts.map((p) => `${p.name} ${p.value} = ${p.letter}`).join(" · ")}`);
  L.push("");
  // what to look at first: the worst moments, the worst load, the slowest screen, errors
  const first: string[] = [];
  x.moments.slice(0, 3).forEach((m) => first.push(momentWords(m)));
  if (x.loads[0] && x.loads[0].ms > 1500) first.push(`${sec(x.loads[0].ms)} loading ${x.loads[0].section}`);
  const slowScreen = x.screens.find((s) => s.fps !== null && s.seconds >= 5 && s.fps < 45);
  if (slowScreen) first.push(`${screenWords(slowScreen.screen, slowScreen.place)} runs at ${slowScreen.fps} fps (1 frame in 20 slower than ${slowScreen.p95 ?? "?"} ms)`);
  if (x.errors[0]) first.push(`${x.counts.errors} errors, most often: ${x.errors[0].msg}`);
  L.push("FIX FIRST (ranked):");
  if (first.length) first.forEach((f, i) => L.push(`  ${i + 1}. ${f}`)); else L.push("  nothing stood out");
  L.push("");
  L.push(`SLOWEST MOMENTS (${x.counts.moments} moments from ${x.counts.hitches} hitches over ${HITCH_MS} ms):`);
  if (!x.moments.length) L.push("  none");
  x.moments.forEach((m, i) => L.push(`  ${i + 1}. at ${clock(m.t)} · ${momentWords(m)}`));
  L.push("");
  L.push(`LOADING SCREENS (${x.counts.loads}), slowest first:`);
  if (!x.loads.length) L.push("  none");
  x.loads.forEach((l) => L.push(`  ${sec(l.ms).padStart(6)}  ${l.section}${l.shown ? "" : " (too quick to show a screen)"} · at ${clock(l.t)}`));
  L.push("");
  L.push(`JUMPS BETWEEN SCREENS (${x.counts.jumps}), tap → smooth again, slowest first:`);
  if (!x.jumps.length) L.push("  none");
  x.jumps.forEach((j) => L.push(`  ${sec(j.ms).padStart(6)}  ${screenWords(j.from)} → ${screenWords(j.to)}${j.via ? ` (tapped "${j.via}")` : ""}${j.settled ? "" : " (never settled)"} · at ${clock(j.t)}`));
  L.push("");
  L.push("SCREENS, slowest first:");
  L.push(`  ${"screen".padEnd(26)} ${"place".padEnd(9)} ${"secs".padStart(5)} ${"fps".padStart(5)} ${"p95ms".padStart(6)} ${"worst".padStart(6)} ${"hitch".padStart(5)} ${"draws".padStart(6)} ${"tris".padStart(8)} ${"px".padStart(4)}`);
  for (const s of x.screens) {
    L.push(`  ${screenWords(s.screen).slice(0, 26).padEnd(26)} ${(s.place ?? "-").padEnd(9)} ${String(Math.round(s.seconds)).padStart(5)} ${String(s.fps ?? "-").padStart(5)} ${String(s.p95 ?? "-").padStart(6)} ${String(s.worst).padStart(6)} ${String(s.hitches).padStart(5)} ${String(s.draws ?? "-").padStart(6)} ${String(s.tris ?? "-").padStart(8)} ${String(s.px ?? "-").padStart(4)}`);
  }
  L.push("");
  L.push(`QUALITY RUNG CHANGES (${x.counts.rungChanges}): ${x.rungs.length ? x.rungs.map((r) => `${clock(r.t)} ${r.from ?? "-"}→${r.to ?? "-"}${r.tier ? ` ${r.tier}` : ""} in ${screenWords(r.screen)}`).join(" · ") : "none"}`);
  L.push(`ERRORS (${x.counts.errors}): ${x.errors.length ? "" : "none"}`);
  x.errors.forEach((e) => L.push(`  ${e.n}× ${e.what} in ${screenWords(e.screen)}: ${e.msg}`));
  L.push(`MEMORY (JS heap, Chrome only): ${x.heap ? `${x.heap.start} → ${x.heap.end} MB, peak ${x.heap.peak} MB` : "not reported by this browser"}`);
  if (x.goals) L.push(`CHECKLIST: ${x.goals.map((g) => `${g.state === "done" ? "✓" : g.state === "skipped" ? "skipped" : "✗"} ${g.label}`).join(" · ")}`);
  L.push(`Reloads mid-test: ${x.reloads} · the test's own cost: ${x.overhead.msPerMin} ms a minute (${x.overhead.pct}% of the time)${x.counts.droppedEvents ? ` · ${x.counts.droppedEvents} small events dropped past the cap` : ""}`);
  if (o.extra?.length) { L.push(""); L.push(...o.extra); }
  return L.join("\n");
}

// ── rows for the table (supabase/migrations/star_perf_sessions.sql) ─────────────

/** The extra columns a speed-test row adds to star_perf_samples. */
export interface SpeedRowExtra { kind: "events" | "summary"; test_mode: SpeedMode; events: SpeedEvent[] | null; summary: SpeedSummary | null }

/** Split events into rows of EVENTS_PER_ROW. */
export function eventChunks(events: readonly SpeedEvent[]): SpeedEvent[][] {
  const out: SpeedEvent[][] = [];
  for (let i = 0; i < events.length; i += EVENTS_PER_ROW) out.push(events.slice(i, i + EVENTS_PER_ROW));
  return out;
}

/** The summary made small enough for one row (about 8 KB at most): fewer screens and lists. */
export function rowSummary(x: SpeedSummary): SpeedSummary {
  const small: SpeedSummary = { ...x, screens: x.screens.slice(0, 20), moments: x.moments.slice(0, 10), loads: x.loads.slice(0, 8), jumps: x.jumps.slice(0, 8), rungs: x.rungs.slice(0, 8), errors: x.errors.slice(0, 5) };
  if (JSON.stringify(small).length > 12_000) { small.screens = small.screens.slice(0, 10); small.errors = small.errors.slice(0, 2); }
  return small;
}

/** Read back: the session's events (every events row, in order, a resent row once) and its newest summary. */
export function readSessionRows(rows: readonly { kind?: string | null; events?: unknown; summary?: unknown; sampled_at?: string; created_at?: string }[]): { events: SpeedEvent[]; summary: SpeedSummary | null } {
  const events: SpeedEvent[] = [];
  const seen = new Set<string>(), had = new Set<string>();
  let summary: SpeedSummary | null = null;
  const sorted = rows.slice().sort((a, b) => String(a.sampled_at ?? a.created_at ?? "").localeCompare(String(b.sampled_at ?? b.created_at ?? "")));
  for (const r of sorted) {
    if (r.kind === "events" && Array.isArray(r.events)) {
      // a row sent twice (a retry) counts once; two errors alike in one batch both count
      const k = `${r.sampled_at ?? r.created_at ?? ""}|${JSON.stringify(r.events)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      // an event an earlier row already brought (the page closed on the first send, the next page sent it again) counts once
      const fresh = (r.events as SpeedEvent[]).filter((e) => !had.has(JSON.stringify(e)));
      for (const e of fresh) had.add(JSON.stringify(e));
      events.push(...fresh);
    }
    if (r.kind === "summary" && r.summary && typeof r.summary === "object") {
      const s = r.summary as SpeedSummary;
      if (!summary || s.final || (!summary.final && s.minutes >= summary.minutes)) summary = s;
    }
  }
  return { events, summary };
}

/**
 * The summary again from the full event list (the row's summary keeps only the top few of each list;
 * the events rows keep all of them). Screens, device, grade inputs and counts come from the stored summary.
 */
export function mergeSummary(stored: SpeedSummary, events: readonly SpeedEvent[], top = 10): SpeedSummary {
  if (!events.length) return stored;
  const fake = newSession(stored.id, stored.mode, stored.startedAt);
  fake.endedAt = stored.startedAt + stored.minutes * 60_000;
  fake.ended = stored.ended;
  fake.device = stored.device;
  fake.reloads = stored.reloads;
  fake.overheadMs = stored.overhead.msPerMin * stored.minutes;
  fake.droppedEvents = stored.counts.droppedEvents;
  for (const e of events) fake.events.push(e);
  for (const g of stored.goals ?? []) if (g.state !== "open") fake.goals[g.id] = g.state;
  const again = summarise(fake, fake.endedAt, top);
  const grade_ = grade({ fps: stored.fps, momentsPerMin: stored.minutes > 0.05 ? again.counts.moments / stored.minutes : 0, slowestLoadMs: again.loads[0]?.ms ?? null });
  return { ...again, final: stored.final, screens: stored.screens, fps: stored.fps, grade: grade_ };
}
