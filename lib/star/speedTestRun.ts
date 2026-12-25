/**
 * THE SPEED TEST — the browser half (Harry, 28 Nov 2026: "I want to just play the game for say 10 mins
 * and u save all findings needed"). The maths, the grade and the words are lib/star/speedTest.ts; the
 * dot, the checklist and the summary card are components/star/SpeedTest.tsx. Loaded only when a test
 * starts (or carries on after a reload), so a normal player never downloads it.
 *
 * While a test runs:
 *   - its own frame clock (reads the time only, draws nothing) files every frame gap under the screen and
 *     place you are on, notes every hitch over 100 ms with what you tapped just before, and times every
 *     jump between screens (the tap → three smooth frames with no loading screen up);
 *   - a 1 s timer: where you are, the quality rung, the 3D counters (every 5 s), the JS heap (every
 *     30 s), the guided checklist, the 15-minute stop;
 *   - it hears every loading screen (LoadingCurtain's "kib-perf-load"), every shot in a match, every
 *     page error, unhandled rejection and console error;
 *   - the speed recorder (lib/star/perfRecorder.ts) records too, under the test's id, every 5 s;
 *   - every 30 s the new events go to star_perf_samples as one small row (kind "events"), every 2 min
 *     and at the stop the summary (kind "summary"). Those two kinds need star_perf_sessions.sql; until
 *     it runs they are kept on the phone, the card says so, and "Copy for Claude" still has everything.
 *   - every 10 s, and when the page hides, the session is kept in this tab (sessionStorage), so a reload
 *     mid-test (a phone short of memory) carries on and is counted.
 * What all of that costs is timed by the test itself (overheadMs) and printed with the findings.
 */
import {
  addCounters, addEvent, addGap, eventChunks, goalsReached, newSession, newSpeedId, rowSummary, screenAcc, screenWords, safeMessage,
  sessionMs, summarise, summaryText,
  HITCH_MS, JUMP_MAX_MS, JUMP_SMOOTH_FRAMES, JUMP_SMOOTH_MS, SPEED_GOALS, SPEED_MAX_MS, SPEED_TOUR, TAP_LEAD_MS, tourOver, tourPage,
  type ScreenAcc, type SpeedDevice, type SpeedEvent, type SpeedMode, type SpeedSession, type SpeedSummary,
} from "./speedTest";
import { gpuNow, perfHook, perfIsTeam, perfPost, perfSpeedTest, perfWhere, startPerfRecorder } from "./perfRecorder";
import { parseAgent, placeOf, screenOf } from "./perfSample";
import { curtainShowing, placeStillLoading } from "./loading/state";
import { currentGovernor } from "./three3d/governor";
import { startFrameStats } from "./three3d/frameStats";
import { gpuClass, quality3dSetting } from "./three3d/quality";
import { SPEED_TEST_STORE } from "./speedTestKick";

export type SendState = { status: "idle" | "sending" | "sent" | "kept"; message: string };

export interface SpeedView {
  stage: "off" | "running" | "done";
  mode: SpeedMode;
  id: string | null;
  /** Seconds since the start. */
  elapsed: number;
  goals: Record<string, "done" | "skipped">;
  /** A goal just ticked: its words, for 2.5 s. */
  toast: string | null;
  summary: SpeedSummary | null;
  send: SendState;
  dock: "top" | "bottom";
  /** The tour's stop, from 1; absent: not a tour. */
  tour?: number;
}

const STORE = SPEED_TEST_STORE;
const OFF: SpeedView = { stage: "off", mode: "free", id: null, elapsed: 0, goals: {}, toast: null, summary: null, send: { status: "idle", message: "" }, dock: "top" };

let view: SpeedView = OFF;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
const setView = (p: Partial<SpeedView>) => { view = { ...view, ...p }; emit(); };
export const speedSubscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const speedView = () => view;

type Win = Window & { __speedTest?: { session: SpeedSession | null; summary: SpeedSummary | null; text: () => string; sent: object[]; extras: string } };

// ── the running test ───────────────────────────────────────────────────────────
let s: SpeedSession | null = null;
let running = false;
let raf = 0;
let tick: ReturnType<typeof setInterval> | null = null;
let acc: ScreenAcc | null = null;
let where = { screen: "/", place: null as string | null, phase: null as string | null, nav: null as string | null };
let lastAct: { at: number; words: string } | null = null;
let lastTap: { at: number; label: string } | null = null;
let jump: { from: string; to: string; start: number; via?: string; good: number; firstGood: number } | null = null;
let lastFrame = -1;
let lastRung: number | null | undefined;
let shots = 0, matchMs = 0, storyMs = 0, storyMatchMs = 0, talkMs = 0, ticks = 0, errCount = 0;
let outbox: SpeedEvent[] = [];
let retry: object[] = [];
/** "off": the table has no speed-test columns yet (star_perf_sessions.sql not run): keep it on the phone. */
let extras: "ready" | "ok" | "off" | "failed" = "ready";
const sent: object[] = [];
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let undo: (() => void)[] = [];

const now = () => Date.now();
const t = () => (s ? (now() - s.startedAt) / 1000 : 0);
const round1 = (x: number) => Math.round(x * 10) / 10;

function timed<T>(f: () => T): T {
  const a = performance.now();
  try { return f(); } finally { if (s) s.overheadMs += performance.now() - a; }
}

function deviceNow(): SpeedDevice {
  const n = navigator as Navigator & { deviceMemory?: number };
  const a = parseAgent(navigator.userAgent, null);
  const gpu = gpuNow();
  let quality: string | null = null;
  try { quality = quality3dSetting(); } catch { quality = null; }
  return {
    device: a.device, os: a.os, browser: a.browser, gpu: gpu ? gpu.slice(0, 80) : null, gpuClass: gpu ? gpuClass(gpu) : null,
    screen: `${screen.width}x${screen.height}`, dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100,
    memGB: typeof n.deviceMemory === "number" ? n.deviceMemory : null, cores: typeof n.hardwareConcurrency === "number" ? n.hardwareConcurrency : null,
    quality, build: (process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || null,
  };
}

function note(e: SpeedEvent) {
  if (!s) return;
  addEvent(s, e);
  outbox.push(e);
  if (outbox.length > 300) outbox.shift();
}

/** Where the player is: the screen (the career's phase, else the page) and the 3D place. */
function locate() {
  const w = perfWhere();
  const st = startFrameStats().summary();
  const drawing3d = !!st && performance.now() - st.t < 2500 && st.frames >= 2;
  const place = placeOf({ path: w.path, search: w.search, phase: w.phase, phoneUp: w.phoneUp, drawing3d, scene: w.scene });
  const screen = screenOf(w.path, w.phase, w.scene);
  // (a story or a talk is its own screen, whatever page is under it)
  where = { screen, place, phase: w.scene ? null : w.phase, nav: w.scene ? null : w.nav };
  if (s) acc = screenAcc(s, screenKeyOf(where), place);
  return st;
}

/** Home's tabs are one screen each ("dashboard:skills" is Stats); Home itself is "dashboard:home". */
const screenKeyOf = (w: { screen: string; phase: string | null; nav: string | null }) => (w.phase === "dashboard" ? `dashboard:${w.nav ?? "home"}` : w.screen);

const actWords = (k: string, v: string) => (k === "tap" ? `tapping "${v}"` : k === "phase" ? `going to ${screenWords(v)}` : k === "nav" ? `going to ${screenWords(`dashboard:${v}`)}` : `a ${v}`);

function onAction(k: "tap" | "phase" | "match" | "nav", v: string) {
  if (!running || !s) return;
  timed(() => {
    const at = performance.now();
    lastAct = { at, words: actWords(k, v) };
    if (k === "tap") { lastTap = { at, label: v }; return; }
    if (k === "phase" || k === "nav") {
      const from = jump ? jump.from : screenKeyOf(where);
      const start = jump ? jump.start : lastTap && at - lastTap.at < TAP_LEAD_MS ? lastTap.at : at;
      const via = jump ? jump.via : lastTap && at - lastTap.at < TAP_LEAD_MS ? lastTap.label : undefined;
      locate();
      const to = screenKeyOf(where);
      jump = from === to ? null : { from, to, start, via, good: 0, firstGood: 0 };
    }
  });
}

function endJump(at: number, settled: boolean) {
  if (!jump) return;
  const ms = Math.round(Math.max(0, (settled ? jump.firstGood : at) - jump.start));
  if (ms >= 100 || !settled) note({ k: "jump", t: round1(t()), from: jump.from, to: jump.to, ms: Math.min(ms, JUMP_MAX_MS), via: jump.via, settled });
  jump = null;
}

function frame(ts: number) {
  if (!running) return;
  const a = performance.now();
  if (lastFrame >= 0 && document.visibilityState !== "hidden" && acc && s) {
    const gap = ts - lastFrame;
    addGap(acc, gap);
    if (gap > HITCH_MS) {
      const ld = curtainShowing() ? document.querySelector("[data-loading-section]")?.getAttribute("data-loading-section") ?? "a" : undefined;
      const act = lastAct && a - lastAct.at < 3000 + gap ? lastAct.words : undefined;
      note({ k: "hitch", t: round1(t()), ms: Math.round(gap), screen: acc.screen, place: acc.place, act, loading: ld });
    }
    if (jump) {
      if (gap < JUMP_SMOOTH_MS && !curtainShowing() && !placeStillLoading()) {
        if (jump.good === 0) jump.firstGood = lastFrame;
        if (++jump.good >= JUMP_SMOOTH_FRAMES) endJump(a, true);
      } else jump.good = 0;
      if (jump && a - jump.start > JUMP_MAX_MS) endJump(a, false);
    }
  }
  lastFrame = document.visibilityState === "hidden" ? -1 : ts;
  raf = requestAnimationFrame(frame);
  if (s) s.overheadMs += performance.now() - a;
}

function heapMB(): number | null {
  const m = (performance as Performance & { memory?: { usedJSHeapSize?: number } }).memory;
  return m && typeof m.usedJSHeapSize === "number" ? Math.round(m.usedJSHeapSize / 1048576) : null;
}

function toast(words: string, ms = 2500) {
  setView({ toast: words });
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => setView({ toast: null }), ms);
}

function second() {
  if (!running || !s) return;
  timed(() => {
    ticks++;
    const st = locate();
    if (document.visibilityState !== "hidden") {
      if (where.phase === "match" || where.place === "match" || where.place === "match3d") matchMs += 1000;
      if (where.place === "story") storyMs += 1000;
      if (where.screen.startsWith("story-match")) storyMatchMs += 1000;
      if (where.place === "talk") talkMs += 1000;
    }
    // the quality rung
    const g = currentGovernor();
    const rung = g ? g.index : null;
    if (typeof lastRung === "number" && rung !== lastRung && rung !== null) note({ k: "rung", t: round1(t()), from: lastRung, to: rung, tier: g?.tier ?? null, screen: where.screen });
    lastRung = rung;
    if (ticks % 5 === 0 && st && acc && performance.now() - st.t < 2500) addCounters(acc, { draws: st.draws, tris: st.tris, px: Math.round(st.pixelRatio * 100) / 100 });
    if (ticks % 30 === 1) { const h = heapMB(); if (h !== null) note({ k: "mem", t: round1(t()), heapMB: h, screen: where.screen }); }
    // the checklist
    const cur = s;
    if (cur && cur.mode === "guided") {
      for (const id of goalsReached(cur.goals, { ...where }, { shots, matchMs, storyMs, storyMatchMs, talkMs })) {
        cur.goals[id] = "done";
        note({ k: "goal", t: round1(t()), id });
        const gl = SPEED_GOALS.find((x) => x.id === id);
        if (gl) toast(`✓ ${gl.label}`);
      }
    }
    if (cur && cur.tour !== undefined && document.visibilityState !== "hidden") tourStep(cur, !!where.place && !curtainShowing());
    if (ticks % 30 === 0) void flush(false);
    else if (ticks % 10 === 0) persist();
  });
  const el = Math.floor(sessionMs(s, now()) / 1000);
  setView({ elapsed: el, goals: { ...s.goals } });
  if (sessionMs(s, now()) >= SPEED_MAX_MS) stopSpeedTest("time");
}

/** The tour (speedTest.ts SPEED_TOUR): counts this stop, then opens the next one by itself, or ends the test. */
let tourUp = 0, tourHere = 0, leaving = false;
function tourStep(cur: SpeedSession, up: boolean) {
  if (leaving) return;
  tourHere++; if (up) tourUp++;
  if (!tourOver(cur.tour!, tourUp, tourHere)) return;
  leaving = true;
  for (const id of SPEED_TOUR[cur.tour!]?.ids ?? []) skipGoal(id); // (one already ticked stays ticked)
  const next = tourPage(++cur.tour!);
  setTimeout(() => { leaving = false; if (!running || s !== cur) return; if (next) window.location.href = next; else stopSpeedTest(); }, 0);
}

// ── sending and keeping ────────────────────────────────────────────────────────

function baseRow(): Record<string, unknown> {
  return {
    session_id: s!.id, account_id: null, reason: perfIsTeam() ? "team" : "fps", sampled_at: new Date().toISOString(),
    page: location.pathname.slice(0, 60), screen: where.screen.slice(0, 60), source: "page", place: where.place, test_mode: s!.mode,
  };
}

async function post(rows: object[]): Promise<boolean> {
  sent.push(...rows);
  if (sent.length > 200) sent.splice(0, sent.length - 200);
  if (extras === "off") return false;
  const r = await perfPost([...retry.splice(0), ...rows]);
  if (r === "ok") { extras = "ok"; return true; }
  if (r === "off") { extras = "off"; return false; }
  extras = "failed";
  retry = [...retry, ...rows].slice(-10);
  return false;
}

async function flush(withSummary: boolean, final = false): Promise<boolean> {
  if (!s) return false;
  const rows: object[] = [];
  const evs = outbox.splice(0);
  for (const chunk of eventChunks(evs)) rows.push({ ...baseRow(), kind: "events", events: chunk });
  if (withSummary || ticks % 120 === 0) rows.push({ ...baseRow(), kind: "summary", summary: rowSummary(summarise(s, now())) });
  persist();
  if (!rows.length) return extras === "ok";
  void final;
  return post(rows);
}

/** unsent: what no answer has confirmed yet, sent again by the next page (a send made while a page closes often never leaves). */
function persist(unsent: SpeedEvent[] = outbox) {
  try { sessionStorage.setItem(STORE, JSON.stringify({ unsent, stage: view.stage, session: s, dock: view.dock, summary: view.summary, send: view.send })); } catch { /* full, or private mode */ }
}

// ── start, stop, carry on ──────────────────────────────────────────────────────

function arm() {
  running = true;
  startPerfRecorder();
  perfSpeedTest(s!.id);
  startFrameStats();
  perfHook(onAction);
  lastFrame = -1;
  locate();
  raf = requestAnimationFrame(frame);
  tick = setInterval(second, 1000);
  const onErr = (e: ErrorEvent) => { if (errCount++ < 60) note({ k: "err", t: round1(t()), what: "error", msg: safeMessage(e.message || e.error), screen: where.screen }); };
  const onRej = (e: PromiseRejectionEvent) => { if (errCount++ < 60) note({ k: "err", t: round1(t()), what: "rejection", msg: safeMessage(e.reason), screen: where.screen }); };
  const onLoad = (e: Event) => {
    const d = (e as CustomEvent<{ section?: string; ms?: number; shown?: boolean }>).detail ?? {};
    if (typeof d.ms === "number" && d.section) note({ k: "load", t: round1(t()), section: String(d.section).slice(0, 20), ms: Math.round(d.ms), shown: !!d.shown, screen: where.screen });
  };
  const onSwing = () => { shots++; };
  const onVis = () => { lastFrame = -1; if (document.visibilityState === "hidden") persist(); };
  const onHide = () => { const unsent = [...retry.flatMap((r) => (r as { events?: SpeedEvent[] }).events ?? []), ...outbox]; void flush(false); persist(unsent); };
  window.addEventListener("error", onErr);
  window.addEventListener("unhandledrejection", onRej);
  window.addEventListener("kib-perf-load", onLoad);
  window.addEventListener("kib-live-swing", onSwing);
  document.addEventListener("visibilitychange", onVis);
  window.addEventListener("pagehide", onHide);
  const ce = console.error;
  console.error = function (...args: unknown[]) {
    try { if (running && errCount++ < 60) note({ k: "err", t: round1(t()), what: "console", msg: safeMessage(args.map((x) => (typeof x === "string" ? x : x instanceof Error ? x.message : "")).join(" ")), screen: where.screen }); } catch { /* never break the console */ }
    return ce.apply(console, args as []);
  };
  undo = [
    () => window.removeEventListener("error", onErr), () => window.removeEventListener("unhandledrejection", onRej),
    () => window.removeEventListener("kib-perf-load", onLoad), () => window.removeEventListener("kib-live-swing", onSwing),
    () => document.removeEventListener("visibilitychange", onVis), () => window.removeEventListener("pagehide", onHide),
    () => { console.error = ce; },
  ];
  const w = window as Win;
  w.__speedTest = { session: s, summary: null, text: () => (view.summary ? summaryText(view.summary) : s ? summaryText(summarise(s, now())) : ""), sent, get extras() { return extras; } } as Win["__speedTest"];
}

function disarm() {
  running = false;
  cancelAnimationFrame(raf);
  if (tick) clearInterval(tick);
  tick = null;
  undo.forEach((f) => { try { f(); } catch { /* gone */ } });
  undo = [];
  perfHook(null);
  perfSpeedTest(null);
}

/** Start a test (Settings → 🛠 Dev, the admin tab, or ?speedtest=free|guided). One tap, nothing to fill in. */
export function startSpeedTest(mode: SpeedMode = "free", tour = false): void {
  if (running) return;
  s = newSession(newSpeedId(now(), Math.random()), mode, now());
  if (tour) { s.tour = 0; for (const g of SPEED_GOALS) if (g.more) s.goals[g.id] = "skipped"; }
  tourUp = tourHere = 0;
  s.device = deviceNow();
  shots = 0; matchMs = 0; storyMs = 0; storyMatchMs = 0; talkMs = 0; ticks = 0; errCount = 0; outbox = []; retry = []; extras = "ready"; lastRung = undefined; jump = null; lastAct = null; lastTap = null;
  arm();
  setView({ ...OFF, stage: "running", mode, id: s.id, dock: view.dock, goals: { ...s.goals }, tour: tour ? 1 : undefined });
  if (tour) toast("Just play what you see. It moves on by itself.", 7000);
  persist();
}

/** Stop: the summary card, and the last rows sent. */
export function stopSpeedTest(why: "stop" | "time" = "stop"): void {
  if (!running || !s) return;
  endJump(performance.now(), false);
  s.endedAt = now();
  s.ended = why;
  disarm();
  const summary = summarise(s, s.endedAt);
  const w = window as Win;
  if (w.__speedTest) { w.__speedTest.session = s; w.__speedTest.summary = summary; }
  setView({ stage: "done", summary, toast: null, send: { status: "sending", message: "Sending to the team…" } });
  void flush(true, true).then((ok) => {
    const send: SendState = ok
      ? { status: "sent", message: "Sent to the team. Claude can read it from the terminal." }
      : extras === "off"
        ? { status: "kept", message: "Kept on this phone: the database needs its update first (star_perf_sessions.sql). Copy for Claude has everything." }
        : { status: "kept", message: "Couldn't send (no connection?). Copy for Claude has everything." };
    setView({ send });
    persist();
  });
  try { localStorage.setItem("kib-speedtest-last", JSON.stringify({ at: now(), text: summaryText(summary) }).slice(0, 60_000)); } catch { /* full */ }
}

/** Tick or untick a goal by hand ("Skip"). */
export function skipGoal(id: string): void {
  if (!s || !running) return;
  if (s.goals[id]) return;
  s.goals[id] = "skipped";
  note({ k: "goal", t: round1(t()), id, skipped: true });
  setView({ goals: { ...s.goals } });
}


/** Close the card: the test is over on this tab. */
export function closeSpeedTest(): void {
  if (running) disarm();
  s = null;
  setView({ ...OFF, dock: view.dock });
  try { sessionStorage.removeItem(STORE); } catch { /* fine */ }
}

/** The dot's own work (finding a free spot), counted in the test's cost. */
export function speedCost(ms: number): void { if (s && running) s.overheadMs += ms; }

/** Where the player is (the dot reads it to keep off a match's pitch). */
export const speedWhere = () => where;

export function speedText(): string { return view.summary ? summaryText(view.summary) : s ? summaryText(summarise(s, now())) : ""; }

/** After a reload: carry on a running test (counted as a reload), or show the card again. */
export function resumeSpeedTest(): boolean {
  if (running || view.stage !== "off") return view.stage !== "off";
  let k: { unsent?: SpeedEvent[]; stage?: string; session?: SpeedSession; dock?: "top" | "bottom"; summary?: SpeedSummary | null; send?: SendState } | null = null;
  try { k = JSON.parse(sessionStorage.getItem(STORE) ?? "null"); } catch { k = null; }
  if (!k || !k.session || k.session.v !== 1) return false;
  s = k.session;
  if (k.stage === "running" && !s.endedAt && now() - s.startedAt < SPEED_MAX_MS) {
    s.reloads++;
    shots = 0; matchMs = 0; storyMs = 0; storyMatchMs = 0; talkMs = 0; ticks = 0; errCount = 0; outbox = Array.isArray(k.unsent) ? k.unsent.slice(-300) : []; retry = []; extras = "ready"; lastRung = undefined; jump = null;
    arm();
    note({ k: "reload", t: round1(t()) });
    // the reload itself: from the page starting again to the test running
    note({ k: "load", t: round1(t()), section: "page reload", ms: Math.round(performance.now()), shown: true, screen: where.screen });
    setView({ ...OFF, stage: "running", mode: s.mode, id: s.id, dock: k.dock ?? "top", goals: { ...s.goals }, tour: s.tour === undefined ? undefined : s.tour + 1 });
    if (s.tour !== undefined) toast(`${s.tour + 1} of ${SPEED_TOUR.length}: ${SPEED_GOALS.find((g) => g.id === SPEED_TOUR[s!.tour!]?.ids[0])?.label ?? ""}`, 5000);
    return true;
  }
  if (k.stage === "done" && k.summary) {
    setView({ ...OFF, stage: "done", mode: s.mode, id: s.id, summary: k.summary, send: k.send ?? OFF.send, dock: k.dock ?? "top" });
    return true;
  }
  if (k.stage === "running") { // ran past 15 minutes while the tab was away: end it at the 15
    s.endedAt = s.startedAt + SPEED_MAX_MS; s.ended = "time";
    setView({ ...OFF, stage: "done", mode: s.mode, id: s.id, summary: summarise(s, s.endedAt), send: { status: "kept", message: "Ended while the page was away. Copy for Claude has everything." } });
    return true;
  }
  return false;
}
