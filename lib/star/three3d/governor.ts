/**
 * THE 3D QUALITY GOVERNOR (Harry, 9 Oct 2026, on his iPhone: "the 3D and even
 * the Style Testing areas are struggling on phone to even play at times,
 * needs serious fixing").
 *
 * One shared rule for every 3D scene: watch the real time between drawn
 * frames, and
 *   - if the middle frame (the median) is slower than the budget (about
 *     22 ms at 60 a second, under ~45 fps) for 2.5 s, step DOWN one rung;
 *   - if frames hold the full rate for 12 s (FAST_SECONDS), step back UP one rung — never
 *     above where the scene started; after a bounce (dropped within 20 s of
 *     a step up) it may try again a minute later.
 *
 * STALLS ARE NOT SLOWNESS (Harry's iPhone, 9 Oct 2026: rung 4 at 60 fps).
 * One-off long frames (a chance starting, a camera cut, new men) are left
 * out: a single frame over 3× the running median, and every frame within
 * HUSH_MS of `hush()` (the scene calls it on a chance start or a cut). The
 * emergency rungs (3–4: no post, no shadows) need a SUSTAINED median under
 * 30 fps for 5 s; the ordinary slow rule stops at rung 2.
 *
 * Harry, 9 Oct 2026: "I don't want our solution to bad lag to just be make
 * the game look worse." So a phone opens on Medium exactly as built (rung 1)
 * and stays there while it keeps up. Only a phone that cannot is stepped
 * down: first the MOVING picture's pixels (never under 1.5; a still frame
 * stays full), and only then, as an emergency, one light post pass and blob
 * shadows for the people, then no live shadows or post at all.
 *
 * Pure, no three.js: the scenes read `rung` and change their own renderer
 * (pixel ratio, shadow map, post) in `onChange`. Tested in
 * tests/star/perf3d.mts (the stepping).
 *
 * REMEMBERED FOR THE SESSION (Mikey's video, 12 Oct 2026: every door opened
 * the next place back on its top rung, too heavy for the first seconds, then
 * stepped down again). The rung a phone settles on is kept for the session
 * (`settledRung`, also in sessionStorage), and the next scene OPENS there —
 * never above its own tier, and it may still climb back to its tier when the
 * frames say so. Climbing is the slow direction on purpose: 12 s of
 * full-rate frames to go up one rung, 2.5 s of slow ones to go down.
 *
 * The scene also asks `shouldDraw(now, still)` each rAF tick: false while the
 * tab is hidden, the scene is paused (a menu over it), or — on a still screen
 * — more often than 20 times a second.
 */
import type { Quality3d } from "./quality";
import { currentDeviceCaps, gpuClass, savedGpuName } from "./quality";
import { shippedStartRung } from "./startRungs";
import { resScale, resScaleState } from "./resScale";

export type GovShadows = "full" | "lite" | "off";
export type GovPost = "full" | "lite" | "off";

export interface GovRung {
  /** The tier this rung belongs to (what the frame meter shows). */
  tier: Quality3d;
  /** The most pixels per screen point the MOVING picture may draw at this rung (still frames keep the scene's own). */
  pixelRatio: number;
  /** full: the scene's own; lite: one smaller map, players near the camera only; off: no live shadow map. */
  shadows: GovShadows;
  /** full: the scene's own pass; lite: one combined pass; off: none. */
  post: GovPost;
}

export const GOV_LADDER: readonly GovRung[] = [
  // High, as built
  { tier: "high", pixelRatio: 2, shadows: "full", post: "full" },
  // Medium, as built: a phone opens here and, if it keeps up, never moves
  { tier: "medium", pixelRatio: 2, shadows: "full", post: "full" },
  // the moving picture may drop to 1.5 px (never lower; a still frame stays full)
  { tier: "medium", pixelRatio: 1.5, shadows: "full", post: "full" },
  // emergency only (a phone still under ~45 fps): one light pass, a smaller sun map, people on blob shadows
  { tier: "low", pixelRatio: 1.5, shadows: "lite", post: "lite" },
  { tier: "low", pixelRatio: 1.5, shadows: "off", post: "off" },
];

/** The rung a scene opens at for a tier. */
export function rungForTier(t: Quality3d): number {
  return t === "high" ? 0 : t === "medium" ? 1 : 3;
}

export interface GovernorOptions {
  /** The tier the scene opens at (Settings, else Auto). */
  start: Quality3d;
  /** The highest tier it may climb back to (default: start). A scene built lower by sessionStartTier passes its own tier here. */
  ceiling?: Quality3d;
  /** A name for the frame meter ("garden", "real game"). */
  name?: string;
  /** Called after the rung changes (also once from apply()). */
  onChange?: (rung: GovRung, index: number, why: "down" | "up" | "start") => void;
  /** Never step (the harness, ?gov=0). */
  frozen?: boolean;
  /** Seconds of slow frames before a step down (default 2.5). */
  slowSeconds?: number;
  /** Seconds of full-rate frames before a step up (default FAST_SECONDS). */
  fastSeconds?: number;
  /** Open at the rung this session settled on (default: in a browser, yes). */
  remember?: boolean;
  /** How deep the ordinary slow rule may step (default: the device's, three3d/quality.ts deviceCaps: 2 on Apple and desktop, 4 on Android). */
  slowFloor?: number;
  /** A clock for tests. */
  now?: () => number;
}

/** A drawn frame: when, and its gap over the slow budget / the full-rate mark at the cap it aimed for. */
interface Sample { t: number; slow: number; fast: number; ms: number }

/** Full-rate seconds before one step up: climbing is slower than falling (2.5 s). */
export const FAST_SECONDS = 12;

// ── the rung this session settled on (every scene opens there) ──
const RUNG_KEY = "kib-gov-rung";
let settled: number | null = null;
/** The rung the last scene ended on this session (null: none yet). */
export function settledRung(): number | null {
  if (settled !== null) return settled;
  try {
    const v = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(RUNG_KEY) : null;
    const n = v === null ? NaN : Number(v);
    if (Number.isInteger(n) && n >= 0 && n < GOV_LADDER.length) settled = n;
  } catch { /* no storage: this page only */ }
  return settled;
}
/** Remember a settled rung (null forgets it; the Test Area, tests). */
export function noteSettledRung(i: number | null) {
  settled = i;
  try { if (typeof sessionStorage !== "undefined") { if (i === null) sessionStorage.removeItem(RUNG_KEY); else sessionStorage.setItem(RUNG_KEY, String(i)); } } catch { /* fine */ }
}
// ── the rung each PLACE last ended on, on this phone, across sessions (lag plan item G, 28 Nov 2026) ──
// Before: the settled rung lived for the tab session only, so every new day each place opened on its
// top rung again and spent its first seconds stepping down. Now each place (the governor's name) keeps
// the rung it last ended on in localStorage, and the next visit OPENS there. It can only start lower,
// it still climbs back after FAST_SECONDS of full-rate frames, and it is forgotten after PLACE_RUNG_DAYS
// or when the phone reports a different graphics chip. A phone with no memory of a place uses the
// shipped table for its GPU family (startRungs.ts, made from the speed recorder's real samples).
export const PLACE_RUNG_KEY = "kib-gov-place-v1";
export const PLACE_RUNG_DAYS = 21;
interface PlaceMemo { r: number; at: number; gpu: string }
function readPlaceMemos(): Record<string, PlaceMemo> {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(PLACE_RUNG_KEY) : null;
    const o = raw ? JSON.parse(raw) : null;
    return o && typeof o === "object" ? o : {};
  } catch { return {}; }
}
/** The rung this place last ended on, on this phone (null: none, stale, or another chip). */
export function placeRung(place: string | undefined, now = Date.now()): number | null {
  if (!place) return null;
  const m = readPlaceMemos()[place];
  if (!m || !Number.isInteger(m.r) || m.r < 0 || m.r >= GOV_LADDER.length) return null;
  if (!(now - m.at <= PLACE_RUNG_DAYS * 86_400_000)) return null;
  if ((m.gpu || "") !== (savedGpuName() ?? "")) return null;
  return m.r;
}
/** Remember the rung a place is on now (null forgets the place; no place: nothing). */
export function notePlaceRung(place: string | undefined, i: number | null, now = Date.now()) {
  if (!place) return;
  try {
    if (typeof localStorage === "undefined") return;
    const all = readPlaceMemos();
    if (i === null) delete all[place];
    else all[place] = { r: i, at: now, gpu: savedGpuName() ?? "" };
    localStorage.setItem(PLACE_RUNG_KEY, JSON.stringify(all));
  } catch { /* no storage: this session only */ }
}
/** The rung a place should open at from what is remembered: this session, this place on this phone, real phones of this GPU family. */
export function rememberedStartRung(place?: string): number | null {
  const all = [settledRung(), placeRung(place), place ? shippedStartRung(gpuClass(savedGpuName() ?? ""), place) : null].filter((v): v is number => v !== null);
  return all.length ? Math.max(...all) : null;
}

/**
 * The tier a scene should BUILD at: its own (Settings / Auto), or lower if
 * this session already settled on a lower rung, or (with `place`) this place
 * last ended lower on this phone. Scenes that pick their textures, shadows
 * and pixel caps from the tier call this before building.
 */
export function sessionStartTier(t: Quality3d, place?: string): Quality3d {
  if (governorFrozenByUrl()) return t;
  const r = rememberedStartRung(place);
  return r !== null && r > rungForTier(t) ? GOV_LADDER[r].tier : t;
}

/** Frames this long after `hush()` (a chance start, a camera cut) are not judged. */
export const HUSH_MS = 1000;
/** The deepest rung the ordinary slow rule reaches; deeper needs DEEP_FPS sustained for DEEP_SECONDS. */
export const SLOW_FLOOR = 2;
export const DEEP_FPS = 30;
export const DEEP_SECONDS = 5;
/** After a bounce, the next climb waits this long (ms). */
export const RECLIMB_MS = 60000;
/** A frame over this many times the running median is a one-off stall, not slowness. */
export const SPIKE_X = 3;

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

export class Governor {
  readonly name: string;
  readonly startIndex: number;
  index: number;
  private samples: Sample[] = [];
  private lastFrame = -1;
  private lastDraw = -1e9;
  private cooldownUntil = -1e9;
  private lastUpAt = -1e9;
  private bouncedAt = -1e9;
  private hushUntil = -1e9;
  private paused = new Set<string>();
  private frozen: boolean;
  private remember: boolean;
  private slowFloor: number;
  /** Steps taken, for the meter and tests. */
  downs = 0;
  ups = 0;
  /** The last median gap over the slow budget (over 1 = slow). */
  lastMedian = 0;
  /** Anything the scene wants the frame meter to show (casters, skinned, passes). */
  stats: Record<string, number | string> = {};

  constructor(private o: GovernorOptions) {
    this.name = o.name ?? "3d";
    this.frozen = !!o.frozen || governorFrozenByUrl();
    this.slowFloor = o.slowFloor ?? (typeof window === "undefined" ? SLOW_FLOOR : currentDeviceCaps().slowFloor);
    this.remember = !this.frozen && (o.remember ?? typeof window !== "undefined");
    // the ceiling: the scene's own tier (it may climb back up to it, never past)
    this.startIndex = rungForTier(o.ceiling ?? o.start);
    const own = Math.max(this.startIndex, rungForTier(o.start));
    const was = this.remember ? rememberedStartRung(o.name) : null;
    this.index = was !== null && was > own ? was : own;
    register(this);
  }

  get rung(): GovRung { return GOV_LADDER[this.index]; }
  get tier(): Quality3d { return this.rung.tier; }

  /** Tell the scene the starting rung (call once after building). */
  apply() { this.o.onChange?.(this.rung, this.index, "start"); }

  /** A chance started or the camera cut: the next HUSH_MS of frames are not judged (they stall on new men, not on the phone). */
  hush(now: number, ms = HUSH_MS) { this.hushUntil = Math.max(this.hushUntil, now + ms); }

  /** Pause drawing for a reason (a menu over the scene); `false` lifts it. */
  setPaused(reason: string, on: boolean) {
    if (on) this.paused.add(reason); else this.paused.delete(reason);
    this.lastFrame = -1; // the gap across a pause is not a slow frame
  }
  get isPaused() { return this.paused.size > 0 || (typeof document !== "undefined" && document.hidden); }

  /**
   * Should this rAF tick draw? False while paused or hidden; on a still
   * screen (nothing moving but idle sway) at most `stillFps` a second.
   */
  shouldDraw(now: number, still = false, stillFps = 20): boolean {
    if (this.isPaused) return false;
    if (still && now - this.lastDraw < 1000 / stillFps - 2) return false;
    this.lastDraw = now;
    return true;
  }

  /**
   * Once per drawn frame. `cap` is the rate the scene is aiming for this
   * frame (60, or 30/20 while it throttles itself), so a capped scene never
   * reads as slow. Returns true when the rung changed this frame.
   */
  frame(now: number, cap = 60): boolean {
    const prev = this.lastFrame;
    this.lastFrame = now;
    if (prev < 0) return false;
    const ms = now - prev;
    if (ms <= 0) return false;
    if (ms > 250) { this.samples.length = 0; return false; } // a pause, a hidden tab, a load, a stall: never judged; the window starts again
    if (now < this.hushUntil) return false; // a chance start / a camera cut
    // Android: the page's automatic resolution moves first, on the same frames (three3d/resScale.ts);
    // while it still has pixels to give, the rungs below (shadows, post) wait.
    let scaling = false;
    if (resScaleState.active && !this.frozen) {
      resScale.frame(now, ms, cap);
      scaling = resScale.scale > resScale.floor + 1e-3;
    }
    // a single frame far over the running median is a one-off stall
    if (this.samples.length >= 8) {
      const m = median(this.samples.slice(-30).map((s) => s.ms));
      if (ms > m * SPIKE_X) return false;
    }
    // judged against the rate the scene aimed for at that frame (a capped scene is not slow)
    this.samples.push({ t: now, ms, slow: ms / Math.max(22, (1000 / cap) * 1.35), fast: ms / ((1000 / cap) * 1.12) });
    const keep = Math.max(this.o.fastSeconds ?? FAST_SECONDS, this.o.slowSeconds ?? 2.5, DEEP_SECONDS) * 1000;
    while (this.samples.length && now - this.samples[0].t > keep) this.samples.shift();
    if (this.frozen || now < this.cooldownUntil) return false;
    const slowWin = (this.o.slowSeconds ?? 2.5) * 1000;
    const recent = this.samples.filter((s) => now - s.t <= slowWin);
    if (recent.length >= 4 && now - recent[0].t >= slowWin * 0.9) {
      const m = median(recent.map((s) => s.slow));
      this.lastMedian = m;
      // pixels first: on a scaled device the ordinary rule waits until the resolution is at its floor
      if (m > 1 && this.index < this.slowFloor && !(scaling && this.index >= SLOW_FLOOR)) return this.step(+1, now);
    }
    // the emergency rungs: only a sustained median under DEEP_FPS for DEEP_SECONDS
    if (this.index >= Math.max(SLOW_FLOOR, this.slowFloor) && this.index < GOV_LADDER.length - 1) {
      const win = DEEP_SECONDS * 1000;
      const deep = this.samples.filter((s) => now - s.t <= win);
      if (deep.length >= 8 && now - deep[0].t >= win * 0.9 && median(deep.map((s) => s.ms)) > 1000 / DEEP_FPS) return this.step(+1, now);
    }
    const fastWin = (this.o.fastSeconds ?? FAST_SECONDS) * 1000;
    if (now - this.bouncedAt >= RECLIMB_MS && this.index > this.startIndex && this.samples.length >= 8 && now - this.samples[0].t >= fastWin * 0.95) {
      const m = median(this.samples.map((s) => s.fast));
      if (m <= 1) return this.step(-1, now);
    }
    return false;
  }

  /** Force a rung (the Test Area; tests). */
  set(index: number) {
    const i = Math.max(0, Math.min(GOV_LADDER.length - 1, index));
    if (i === this.index) return;
    const why = i > this.index ? "down" : "up";
    this.index = i;
    if (this.remember) noteSettledRung(i);
    this.o.onChange?.(this.rung, this.index, why);
  }

  private step(dir: 1 | -1, now: number): boolean {
    if (dir > 0) {
      if (now - this.lastUpAt < 20000) this.bouncedAt = now;
      this.downs++;
    } else {
      this.ups++;
      this.lastUpAt = now;
    }
    this.index += dir;
    if (this.remember) { noteSettledRung(this.index); notePlaceRung(this.o.name, this.index); }
    this.samples.length = 0;
    this.cooldownUntil = now + 3000; // judge the new rung on its own frames
    this.o.onChange?.(this.rung, this.index, dir > 0 ? "down" : "up");
    return true;
  }

  dispose() { unregister(this); }
}

/** ?gov=0 on any page: the governor never steps (measuring a fixed tier). */
export function governorFrozenByUrl(): boolean {
  if (typeof window === "undefined") return false;
  try { return new URLSearchParams(window.location.search).get("gov") === "0"; } catch { return false; }
}

// ── the live governors, for the frame meter ──
const live: Governor[] = [];
function register(g: Governor) { live.push(g); }
function unregister(g: Governor) { const i = live.indexOf(g); if (i >= 0) live.splice(i, 1); }
/** The newest live governor (the scene on screen). */
export function currentGovernor(): Governor | null { return live.length ? live[live.length - 1] : null; }

/** A pixel ratio a scene wants, capped by the rung (never above the screen's own). */
export function governedPixelRatio(want: number, rung: GovRung, dpr: number): number {
  return Math.min(want, dpr, Math.max(1.5, rung.pixelRatio));
}
