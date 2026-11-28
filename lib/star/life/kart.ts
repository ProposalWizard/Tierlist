/**
 * KARTING — "Ten laps" (the-karting, mode "karting"; story world plan 5a, D8).
 *
 * A top-down kart race on a small indoor track, one thumb: hold to go, let go to brake. The kart
 * follows the racing line on its own; the skill is lifting before each bend. Into a bend too fast and
 * you spin (a second lost). Him: the same track and the same kart, driven by his rating with the odd
 * mistake, rolled from the seed. Not football: no ball, no engine (components/star/life/StoryModes2.tsx
 * draws it as plain SVG moved each frame).
 *
 * Numbers [reasoned]: a hire kart tops out about 60 km/h (16.5 m/s) and corners at about 1.3 g; the
 * track is 86 m a lap of tight bends, so a clean lap is about ten seconds and ten laps under two
 * minutes (measured with the bot: 101.5 s on the limit, 110.8 s lifting early).
 */
import { mulberry32 } from "../season";

export const KART = {
  /** Top speed (m/s) and how fast it gets there. */
  vmax: 16.5, accel: 6.5, brake: 11, coast: 2.5,
  /** Grip in a bend (m/s²): the fastest you can take a bend of radius r is sqrt(grip × r). */
  grip: 13,
  /** A little over the limit is a slide you hold; past this you spin. */
  spinOver: 1.07,
  spinSecs: 1.1,
  /** The race. */
  laps: 10,
};

/** The track's middle line, in metres (portrait: 34 wide, 54 tall), a closed loop through these. */
const CONTROL: [number, number][] = [[6, 6], [24, 5], [29, 13], [20, 21], [28, 30], [27, 46], [9, 48], [5, 30], [12, 20], [5, 13]];

export interface TrackPoint { x: number; y: number; heading: number; vSafe: number }
export interface Track { pts: TrackPoint[]; step: number; length: number; path: string }

/** The track sampled every `step` metres, each point with its heading and its safe speed. */
export function buildTrack(scale = 0.62, step = 0.4): Track {
  const P = CONTROL.map(([x, y]) => [x * scale, y * scale] as [number, number]);
  // closed Catmull-Rom
  const dense: [number, number][] = [];
  for (let i = 0; i < P.length; i++) {
    const p0 = P[(i - 1 + P.length) % P.length], p1 = P[i], p2 = P[(i + 1) % P.length], p3 = P[(i + 2) % P.length];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  // resample by arc length
  const seg: number[] = [0];
  for (let i = 1; i <= dense.length; i++) { const a = dense[i - 1], b = dense[i % dense.length]; seg.push(seg[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const length = seg[seg.length - 1];
  const n = Math.round(length / step);
  const pts: TrackPoint[] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const s = (k / n) * length;
    while (seg[j + 1] < s) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length];
    const u = (s - seg[j]) / Math.max(1e-9, seg[j + 1] - seg[j]);
    pts.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, heading: 0, vSafe: KART.vmax });
  }
  const stepM = length / n;
  for (let k = 0; k < n; k++) {
    const a = pts[(k - 1 + n) % n], b = pts[(k + 1) % n];
    pts[k].heading = Math.atan2(b.y - a.y, b.x - a.x);
  }
  // curvature over ±3 m, then the safe speed; looked ahead so the lift comes before the bend
  const w = Math.max(1, Math.round(3 / stepM));
  const raw = pts.map((_, k) => {
    let d = pts[(k + w) % n].heading - pts[(k - w + n) % n].heading;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const kappa = Math.abs(d) / (2 * w * stepM);
    return Math.min(KART.vmax, Math.sqrt(KART.grip / Math.max(kappa, 1e-4)));
  });
  for (let k = 0; k < n; k++) pts[k].vSafe = raw[k];
  const path = `M${pts.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" L")} Z`;
  return { pts, step: stepM, length, path };
}

export interface Kart { s: number; v: number; lap: number; spin: number; spins: number; time: number | null }
export interface KartState {
  t: number;
  /** 3, 2, 1 before the lights go out. */
  count: number;
  you: Kart;
  him: Kart;
  done: boolean;
  flash: { text: string; at: number } | null;
}
export interface KartSetup { seed: number; laps: number; /** His driving (a rating, 40-90). */ his: number }

const newKart = (): Kart => ({ s: 0, v: 0, lap: 0, spin: 0, spins: 0, time: null });
export function kartStart(): KartState { return { t: 0, count: 3, you: newKart(), him: { ...newKart(), s: -2.5 }, done: false, flash: null }; }

export const trackAt = (tr: Track, s: number): TrackPoint => tr.pts[Math.floor((((s % tr.length) + tr.length) % tr.length) / tr.step) % tr.pts.length];

/** One kart, one step: `go` is the throttle. */
function stepKart(k: Kart, tr: Track, dt: number, go: boolean, laps: number, t: number, spinOver = KART.spinOver): { k: Kart; spun: boolean } {
  if (k.time !== null) return { k, spun: false };
  const n = { ...k };
  let spun = false;
  if (n.spin > 0) { n.spin = Math.max(0, n.spin - dt); n.v = Math.max(0, n.v - KART.brake * dt); }
  else {
    if (go) n.v = Math.min(KART.vmax, n.v + KART.accel * (1 - (n.v / KART.vmax) ** 2 * 0.6) * dt);
    else n.v = Math.max(0, n.v - KART.brake * dt);
    const safe = trackAt(tr, n.s).vSafe;
    if (n.v > safe * spinOver) { n.spin = KART.spinSecs; n.spins++; n.v = safe * 0.35; spun = true; }
  }
  n.s += n.v * dt;
  const lap = Math.floor(Math.max(0, n.s) / tr.length);
  if (lap > n.lap) n.lap = lap;
  if (n.lap >= laps && n.time === null) n.time = t;
  return { k: n, spun };
}

/** His throttle: the racing line at his pace, with a seeded mistake now and then (one lap in eight, a late lift). */
export function hisThrottle(k: Kart, tr: Track, setup: KartSetup): boolean {
  const lapRng = mulberry32(setup.seed * 41 + k.lap * 7);
  const sloppy = lapRng() < 0.12 + (65 - setup.his) / 300;
  const pace = 0.9 + (setup.his - 60) / 500;
  return wantsThrottle(k, tr, sloppy ? pace + 0.12 : pace);
}

/** The bot's throttle (the tests, his kart): go unless a bend ahead needs less speed than we have.
 *  `pace` is how close to the limit it drives (1 = on it). */
export function wantsThrottle(k: Kart, tr: Track, pace = 0.97): boolean {
  for (let d = 0; d < 26; d += 1) {
    const safe = trackAt(tr, k.s + d).vSafe * pace;
    // can we brake from v to `safe` in d metres?
    if (k.v * k.v - safe * safe > 2 * KART.brake * Math.max(0, d - k.v * 0.06)) return false;
  }
  return true;
}

export function kartStep(st: KartState, tr: Track, dt: number, go: boolean, setup: KartSetup): KartState {
  if (st.done) return st;
  if (st.count > 0) return { ...st, count: Math.max(0, st.count - dt) };
  const t = st.t + dt;
  const y = stepKart(st.you, tr, dt, go, setup.laps, t);
  const h = stepKart(st.him, tr, dt, hisThrottle(st.him, tr, setup), setup.laps, t);
  let flash = st.flash;
  if (y.spun) flash = { text: "SPUN", at: t };
  else if (y.k.lap > st.you.lap && y.k.time === null) flash = { text: y.k.lap === setup.laps - 1 ? "LAST LAP" : `LAP ${y.k.lap + 1}`, at: t };
  // a race that runs past any real one ends there (a thumb that never pressed)
  const done = (y.k.time !== null && h.k.time !== null) || (y.k.time !== null && t > (y.k.time ?? 0) + 4) || t > setup.laps * 40;
  return { t, count: 0, you: y.k, him: h.k, done, flash };
}

export function kartResult(st: KartState): { won: boolean; yourTime: number | null; hisTime: number | null; spins: number } {
  const y = st.you.time, h = st.him.time;
  return { won: y !== null && (h === null || y < h), yourTime: y, hisTime: h, spins: st.you.spins };
}

/** Who is in front, in metres (+ you are ahead). */
export const kartGap = (st: KartState) => st.you.s - st.him.s;
