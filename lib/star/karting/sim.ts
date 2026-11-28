/**
 * KARTING — the race (job N, 28 Nov 2026). The-karting story's team day ("Ten laps. Winner gets the plastic
 * trophy, loser washes my car. I've never lost."), and your own kart track once you have bought it
 * (lib/star/life/builds.ts). No ball, so not the match engine: a small game of its own (the 3D exception's
 * rule for games with no football in them, RUL-3D-001). Pure maths, no three.js: ./scene3d.ts draws it,
 * tests/star/karting.mts plays it.
 *
 * A kart lives on the track's own lines: how far round (s), how far off the middle (lat), its heading against
 * the track (ang) and its speed (v). You steer (left / right held); the throttle is always on. Grip is the
 * game: the faster you go, the less you can turn (|turn| ≤ grip / speed), so a tight bend makes you steer
 * hard and scrub speed, and a lazy line runs wide onto the grass (slow) and into the tyres (slower).
 * The squad drive the same karts with the same grip, on the racing line, each a little better or worse.
 */

export type XZ = [number, number];

/** The track: a closed loop through these points (metres), smoothed (Catmull-Rom). About 330 m round. */
export const TRACK_POINTS: XZ[] = [
  [0, 30], [26, 30], [44, 22], [48, 4], [38, -10], [22, -12], [14, -24], [20, -38], [8, -50], [-14, -50],
  [-30, -40], [-34, -22], [-24, -8], [-36, 6], [-34, 22], [-20, 30],
];
export const TRACK_W2 = 4.2;
/** Grass this far past the edge, then the tyres. */
export const GRASS = 2.6;

export interface Track {
  n: number; len: number;
  x: Float64Array; z: Float64Array;
  /** Unit tangent (direction of travel). */
  tx: Float64Array; tz: Float64Array;
  /** Curvature (1/m): + = bends left. */
  k: Float64Array;
  /** Distance round at each sample. */
  s: Float64Array;
  step: number;
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** Sample the loop every ~`step` metres. */
export function buildTrack(points: XZ[] = TRACK_POINTS, step = 1): Track {
  const dense: XZ[] = [];
  const P = points, m = P.length;
  for (let i = 0; i < m; i++) {
    const a = P[(i - 1 + m) % m], b = P[i], c = P[(i + 1) % m], d = P[(i + 2) % m];
    for (let j = 0; j < 40; j++) { const t = j / 40; dense.push([catmull(a[0], b[0], c[0], d[0], t), catmull(a[1], b[1], c[1], d[1], t)]); }
  }
  // even spacing along the curve
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) { const p = dense[i - 1], q = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const len = cum[cum.length - 1];
  const n = Math.round(len / step), h = len / n;
  const x = new Float64Array(n), z = new Float64Array(n), s = new Float64Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const want = i * h;
    while (cum[j + 1] < want) j++;
    const f = (want - cum[j]) / (cum[j + 1] - cum[j] || 1);
    const p = dense[j], q = dense[(j + 1) % dense.length];
    x[i] = p[0] + (q[0] - p[0]) * f; z[i] = p[1] + (q[1] - p[1]) * f; s[i] = want;
  }
  const tx = new Float64Array(n), tz = new Float64Array(n), k = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n, b = (i + 1) % n;
    const dx = x[b] - x[a], dz = z[b] - z[a], l = Math.hypot(dx, dz) || 1;
    tx[i] = dx / l; tz[i] = dz / l;
  }
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n, b = (i + 1) % n;
    // the heading's change over 2h: cross of the two tangents
    const cross = tx[a] * tz[b] - tz[a] * tx[b];
    k[i] = -Math.asin(Math.max(-1, Math.min(1, cross))) / (2 * h);
  }
  // smooth the curvature a little (the AI's brake points)
  const k2 = new Float64Array(n);
  for (let i = 0; i < n; i++) { let t = 0; for (let d = -3; d <= 3; d++) t += k[(i + d + n) % n]; k2[i] = t / 7; }
  return { n, len, x, z, tx, tz, k: k2, s, step: h };
}

/** The sample index at distance s round. */
export const idxAt = (T: Track, s: number) => ((Math.floor((((s % T.len) + T.len) % T.len) / T.step)) % T.n);
/** The track's left (the + lat side) at a sample: the tangent turned a quarter. */
export const leftOf = (T: Track, i: number): XZ => [T.tz[i], -T.tx[i]];

/** A kart's place in the world: x, z and its yaw (three.js: 0 faces +z). */
export function worldOf(T: Track, k: Kart): { x: number; z: number; yaw: number } {
  const i = idxAt(T, k.s), [lx, lz] = leftOf(T, i);
  const f = ((k.s % T.len) + T.len) % T.len - T.s[i];
  const x = T.x[i] + T.tx[i] * f + lx * k.lat, z = T.z[i] + T.tz[i] * f + lz * k.lat;
  const base = Math.atan2(T.tx[i], T.tz[i]);
  return { x, z, yaw: base + k.ang };
}

export interface Driver {
  id: string;
  name: string;
  /** His kart's colour and his helmet's. */
  colour: string;
  helmet: string;
  /** You (steered by you) or the squad (the AI). */
  you?: boolean;
  /** 0..1: how close to the limit he drives (the squad's fastest ~0.93; you are always 1: it is your driving). */
  skill: number;
}

export interface Kart {
  d: Driver;
  s: number; lat: number; ang: number; v: number;
  lap: number;
  /** Total distance (laps × length + s) for the order. */
  prog: number;
  done: boolean; time: number;
  barrier: number;
  /** The AI's own line offset (a bit of each driver). */
  line: number;
  steer: number;
}

/** The squad's corner speed against the grip (tuned so a clean line beats the fastest of them by a second or so: tests/star/karting.mts). */
export const AI = { corner: 1.25 };
export const KART = { vmax: 14.5, accel: 5.2, grip: 11.5, steer: 1.9, grass: 6.5, scrub: 7.0 };

export interface Race {
  T: Track; karts: Kart[]; laps: number;
  t: number;
  /** Seconds of countdown left (3 2 1 GO). */
  count: number;
  phase: "count" | "race" | "done";
  /** Your finish position (1 = first), when you have finished. */
  place: number | null;
  seed: number;
}

function rnd(seed: number) { let q = (seed * 9301 + 49297) % 233280 || 7; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; }

/** The grid: two by two behind the line, you in the second row's outside (so you have to pass). */
export function startRace(drivers: Driver[], o: { laps?: number; seed?: number; T?: Track } = {}): Race {
  const T = o.T ?? buildTrack();
  const r = rnd(o.seed ?? 7);
  const order = drivers.slice().sort((a, b) => (a.you ? 1 : 0) - (b.you ? 1 : 0) || b.skill - a.skill);
  // you start 3rd of the grid when there are 4 or more (the fastest two ahead)
  const youI = order.findIndex((d) => d.you);
  if (youI >= 0 && order.length >= 4) { const [y] = order.splice(youI, 1); order.splice(2, 0, y); }
  const karts: Kart[] = order.map((d, i) => ({
    d, s: T.len - 4 - Math.floor(i / 2) * 4.5, lat: (i % 2 ? -1.4 : 1.4), ang: 0, v: 0, lap: -1, prog: 0, done: false, time: 0, barrier: 0,
    line: (r() - 0.5) * 1.2, steer: 0,
  }));
  for (const k of karts) k.prog = k.s - T.len;
  return { T, karts, laps: o.laps ?? 3, t: 0, count: 3.2, phase: "count", place: null, seed: o.seed ?? 7 };
}

/** One step. `steer` is your input (-1 left .. 1 right). */
export function stepRace(R: Race, dt: number, steer: number) {
  const { T } = R;
  R.t += dt;
  if (R.phase === "count") { R.count -= dt; if (R.count <= 0) { R.phase = "race"; R.count = 0; } return; }
  for (const k of R.karts) {
    if (k.done) { k.v = Math.max(0, k.v - 6 * dt); }
    const i = idxAt(T, k.s);
    const kap = T.k[i];
    // the input: yours, or the AI's line
    let u: number, vWant = KART.vmax;
    if (k.d.you && !k.done) u = Math.max(-1, Math.min(1, steer));
    else {
      // look ahead: the tightest bend in the next 14 m sets the speed; aim for the inside of it
      let kMax = 0, kSigned = 0;
      for (let d = 2; d <= 14; d += 2) { const kk = T.k[idxAt(T, k.s + d)]; if (Math.abs(kk) > kMax) { kMax = Math.abs(kk); kSigned = kk; } }
      const sk = k.d.skill;
      vWant = Math.min(KART.vmax * (0.9 + 0.1 * sk), Math.sqrt((KART.grip * AI.corner * (0.82 + 0.18 * sk)) / Math.max(1e-3, kMax)));
      const latT = Math.max(-TRACK_W2 + 1, Math.min(TRACK_W2 - 1, Math.sign(kSigned) * Math.min(2.6, kMax * 60) + k.line));
      const angT = Math.atan2(latT - k.lat, 7);
      // the heading he wants against the track's own turning: steer to it
      const want = angT - k.ang;
      u = Math.max(-1, Math.min(1, -(want * 1.8 + kap * k.v) / KART.steer));
    }
    k.steer += (u - k.steer) * Math.min(1, dt * 10);
    // the turn you ask for, held to the grip (fast = less turn); asking too much scrubs speed
    const off = Math.abs(k.lat) > TRACK_W2;
    const grip = KART.grip * (off ? 0.6 : 1);
    const wMax = grip / Math.max(2, k.v);
    let w = -k.steer * KART.steer * Math.min(1, k.v / 4);
    if (Math.abs(w) > wMax) { k.v -= KART.scrub * dt * Math.min(1, Math.abs(w) / wMax - 1); w = Math.sign(w) * wMax; }
    // the track turns under him: his heading against it changes by his turn less the track's
    k.ang += (w - kap * k.v) * dt;
    k.ang = Math.max(-1.2, Math.min(1.2, k.ang));
    // the throttle (always on); the grass slows you; the AI lifts for bends
    const cap = off ? KART.grass : vWant;
    if (!k.done) { if (k.v < cap) k.v = Math.min(cap, k.v + KART.accel * dt * (1 - k.v / (KART.vmax * 1.15))); else k.v = Math.max(cap, k.v - 7 * dt); }
    // a heading across the track scrubs a little
    k.v = Math.max(0, k.v - Math.abs(Math.sin(k.ang)) * 2.2 * dt);
    const ds = (k.v * Math.cos(k.ang) * dt) / Math.max(0.5, 1 - kap * k.lat);
    k.s += ds; k.prog += ds;
    k.lat += k.v * Math.sin(k.ang) * dt;
    // the tyres
    const wall = TRACK_W2 + GRASS;
    if (Math.abs(k.lat) > wall) { if (Math.abs(k.lat) > wall + 0.05 || k.v > 2) k.barrier++; k.lat = Math.sign(k.lat) * (wall - 0.06); k.v *= 0.35; k.ang *= -0.25; }
    // a lap
    if (k.s >= T.len) { k.s -= T.len; k.lap++; if (k.lap >= R.laps && !k.done) { k.done = true; k.time = R.t; if (k.d.you) R.place = 1 + R.karts.filter((o) => o !== k && o.done).length; } }
  }
  // karts don't drive through each other: the one behind is pushed aside and slows
  const ks = R.karts;
  for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
    const A = ks[a], B = ks[b];
    let dsAB = B.prog - A.prog;
    if (Math.abs(dsAB) > 3) continue;
    const dl = B.lat - A.lat;
    if (Math.abs(dsAB) < 1.7 && Math.abs(dl) < 1.25) {
      const push = (1.25 - Math.abs(dl)) / 2 * Math.sign(dl || (a % 2 ? 1 : -1));
      A.lat -= push; B.lat += push;
      const back = dsAB > 0 ? A : B, front = dsAB > 0 ? B : A;
      if (back.v > front.v) back.v = front.v * 0.98;
      dsAB = 0;
    }
  }
  // over when everyone is in, or six seconds after you are (the rest are placed by where they are)
  const me = ks.find((k) => k.d.you);
  if (ks.every((k) => k.done) || (me?.done && R.t - me.time > 6)) R.phase = "done";
}

/** The order now (first first). */
export function orderOf(R: Race): Kart[] {
  return R.karts.slice().sort((a, b) => (a.done && b.done ? a.time - b.time : a.done ? -1 : b.done ? 1 : b.prog - a.prog));
}

export interface KartOut { place: number; of: number; won: boolean; barrier: number; time: number; abandoned: boolean }
export function resultOf(R: Race, abandoned = false): KartOut {
  const me = R.karts.find((k) => k.d.you)!;
  const place = R.place ?? orderOf(R).indexOf(me) + 1;
  return { place, of: R.karts.length, won: !abandoned && place === 1, barrier: me.barrier, time: me.time || R.t, abandoned };
}

/**
 * A bot for you (the tests and the test page's "Drive it for me"): the AI's own line at `skill`. With skill 1
 * it drives about as well as a good thumb can, so the squad's fastest (0.93) can be beaten but not by a lazy line.
 */
export function botSteer(R: Race, skill = 1): number {
  const k = R.karts.find((x) => x.d.you)!;
  const T = R.T;
  let kMax = 0, kSigned = 0;
  for (let d = 2; d <= 14; d += 2) { const kk = T.k[idxAt(T, k.s + d)]; if (Math.abs(kk) > kMax) { kMax = Math.abs(kk); kSigned = kk; } }
  const latT = Math.max(-TRACK_W2 + 1, Math.min(TRACK_W2 - 1, Math.sign(kSigned) * Math.min(2.6, kMax * 60)));
  const want = Math.atan2(latT - k.lat, 7) - k.ang;
  const kap = T.k[idxAt(T, k.s)];
  const vCorner = Math.sqrt(KART.grip / Math.max(1e-3, kMax));
  // a real thumb lifts by steering a touch harder into the bend when it is too fast
  void vCorner;
  // a worse thumb wobbles off the line (skill 1: none)
  const wobble = (1 - skill) * Math.sin(R.t * 1.7 + 0.6) * 0.9;
  return Math.max(-1, Math.min(1, -(want * 1.8 + kap * k.v) / KART.steer + wobble));
}
