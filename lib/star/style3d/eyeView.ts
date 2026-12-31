/**
 * A BALL THAT COMES TO YOU, SEEN BY YOU (RUL-3D-027, Harry, 28 Dec 2026: "different camera angles can start where the
 * ball is coming in from and you have to time it - it should always be pov though"; "if it's a cross tracking the ball
 * until you have to hit it").
 *
 * One view for every ball type (ballTypes.ts). It opens on the man who has the ball. It leaves him and grows towards
 * you; your head follows it, and you step on to it, so the goal swings in as it arrives. You hit it where it is.
 *
 * Drawing only. When it reaches you (D) and how long it is good to hit are the match's own (airControl.ts). The ball
 * is drawn a little quicker at first and slows as it gets to you, so it hangs in front of you for as long as the hit
 * is good: real pace would take it through the whole picture in a tenth of a second. It is where the match has it at D.
 *
 * Pure: from the ball's path and the clock alone. No three.js, no memory.
 */
import { CX } from "../pitch";

export const EYE = {
  /** Your eyes (m), how far off the ball they are as you hit it, and how much further back you start. */
  up: 1.62, back: 1.8, run: 11, /** Reduced motion: you stand further off and hardly move, with the goal always in as you hit it and no faster turn than `rate`. */ calmBack: 4, calmRun: 3,
  /** The ball comes in this far to the crosser's side of straight ahead (degrees), you having started this far round the other way. */
  side: 10, side0: -50,
  /** Where your head ends: this far to the crosser's side of the goal's middle, as you see it from there; and on the way it is this far in front of the ball (under 0: behind it, so it has less far to go); 0 while the lens is close on him. */
  end: 0, ahead: -8,
  /** The fastest your head turns by itself (degrees a second), and with reduced motion. */
  rate: 60, calmRate: 36, /** Only for a cross that cannot be followed to the goal at that (from behind you, close in): up to this. */ rateMax: 125,
  /** A ball too quick for that turn: your head stops short of the goal rather than lose the ball. It has this share of the ball's flight to turn in, and this much more (s). */
  turnOf: 1, turnS: 0.1,
  /** The ball slows over this long before it gets to you (s), down to this share of its pace. */
  slowS: 1.7, slowTo: 0.05,
  /** The lens (degrees, up and down the picture): on the man who has the ball, close enough to see him hit it (`manFr` of the picture tall, between fovMin and fov0); then open while the ball comes; then as it arrives, opened further (never past fovMax) until both posts are in with `room` (degrees) to spare. */
  fov0: 46, fovMin: 30, manFr: 0.1, openTo: 0.4, fovMax: 98, room: 3, /** Your head turns until both posts are in with this lens; only what is left over opens it further. */ fovTurn: 86,
  fov: 98, fovAt: 76, /** Until this share of the way a longer lens stays on the ball (Harry: "too much crowd", and the ball was a dot): this one, or as much wider as it takes to keep the ball within `keep` of the picture's half width. */ long: 40, /** …and longer still while the ball is far. */ long0: 34, longTo: 0.66, keep: 0.58, /** …and never wider than this across, so a wide screen does not stretch at its edges. */ across: 88,
  /** Where the ball is in the picture as you hit it, share from the top: low on you, at your head. */
  lowFr: 0.47, highFr: 0.21, /** ...but never looking so far down that the goal goes out at the top: */ barFr: 0.24,
  /** The rest of the way: grass, goal and men, not stands (Harry: "there's too much crowd in alot of these shots"): the far line of the pitch lies this far down the picture; you look up only as far as keeps a high ball this far from the top. */
  landFr: 0.26, /** ...and the foot of the boards round it no further down than this, while no high ball needs more. */ crowdFr: 0.19, /** (as you hit it, so the bar is in:) */ crowdHit: 0.25, topFr: 0.1, topHit: 0.19, /** ...and a lens wide enough for a high ball that the horizon stays this far down at most: */ skyFr: 0.42,
  /** A header: you jump, and your eyes go up this much (m) by the time you hit it. */
  jump: 0.45,
  /** You tap early: at once he drops to spring (this much, m, in this long, s), and is on his way up this long before he meets it. */
  dip: 0.15, dipVolley: 0.09, dipS: 0.13, springS: 0.46,
  /** The picture opens this long before the ball is struck (s). */
  preS: 0.6,
};

type P2 = { x: number; y: number };
export interface EyeBall { t: number; D: number; spot: P2; from: P2; /** The match's own ball, u seconds after it was struck. */ at: (u: number) => P2 & { z: number }; /** How this kind of ball is met (ballTypes.ts). */ feel?: EyeFeel; /** The moment you tapped (on `t`'s clock): he goes for it from then. */ go?: number }
/** What makes one ball unlike another as you hit it: how far to the crosser's side it is (degrees; under 0 = across your body), how far your head tilts (degrees; + = towards the side it comes from), how much lower your eyes go (m). */
export interface EyeFeel { side?: number; lean?: number; down?: number; /** This many of the men nearest you go up with you (a corner). */ jumpers?: number }
export interface EyeCam { pos: [number, number, number]; look: [number, number, number]; fov: number; /** Which way it looks (degrees from straight at the goal; + = right). */ yaw: number; /** Your head tilts this much (degrees; + = to the right). */ roll: number }

const RAD = Math.PI / 180;
const smooth = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const wrap = (a: number) => ((a + 540) % 360) - 180;

/** How far off the advertising boards are, looking this way (they stand 4 m off the pitch). */
function boardsOff(q: P2, yaw: number): number {
  const dx = Math.sin(yaw), dy = -Math.cos(yaw), x = dx > 1e-6 ? (72 - q.x) / dx : dx < -1e-6 ? (-4 - q.x) / dx : 1e9, y = dy > 1e-6 ? (108.6 - q.y) / dy : dy < -1e-6 ? (-3.6 - q.y) / dy : 1e9;
  return Math.max(1, Math.min(x, y));
}

/** The clock the ball is drawn on: 0 at 0, D at D. */
export function eyeBallT(t: number, D: number): number {
  if (t <= 0) return 0;
  const w = Math.min(EYE.slowS, 0.75 * D), e = EYE.slowTo, r = (D - (w * e) / 2) / (D - w / 2);
  if (t < D - w) return r * t;
  if (t < D) { const s = t - (D - w); return r * (D - w) + r * s + ((e - r) * s * s) / (2 * w); }
  return D + e * (t - D);
}
/** Where the ball is drawn at this moment. */
export const eyeBall = (a: EyeBall) => a.at(eyeBallT(a.t, a.D));

/** The goal's direction from the spot (radians, 0 = straight up the pitch), and which side the ball comes from. */
interface Set { g0: number; sg: number; /** Where you start, round from straight behind (degrees), and the fastest your head turns. */ side0: number; rate: number; /** Reduced motion. */ still?: boolean; /** The lens as you hit it, worked out once. */ fov?: number; /** How far off the ball you are as you hit it (m), where that is not `EYE.back`. */ back?: number }
/**
 * The match's crosses come from anywhere, often from further back than you with the goal round the other side. You start where
 * you can follow the ball all the way AND have the goal in the picture as you hit it, the usual place if that will do; only if
 * nowhere will, your head turns faster. Worked out once for each ball.
 */
const PLANS = new Map<string, Set>();
function setUp(a: EyeBall, calm = false, aspect = 0.49): Set {
  const key = [a.D, a.spot.x, a.spot.y, a.from.x, a.from.y, aspect, a.feel?.side ?? EYE.side, a.feel?.lean ?? 0].map((v) => v.toFixed(2)).join() + calm, had = PLANS.get(key);
  if (had) return had;
  const base = { ...toGoal(a), side0: EYE.side0, rate: calm ? EYE.calmRate : EYE.rate, still: calm };
  let best: Set = base, cost = Infinity;
  const wide = (f: number) => Math.atan(Math.tan((f / 2) * RAD) * Math.min(aspect, 1)) / RAD, half = wide(EYE.fov), post = wide(EYE.fovTurn) * 0.95, goal = goalFrom(a, base);
  for (const rate of calm ? [EYE.calmRate, EYE.rate] : [EYE.rate, 80, 100, EYE.rateMax]) {
    for (const side0 of [-50, -35, -65, -20, -80, -5, 10, 25, 40, 55, 70, 85, 100]) {
      const s = { ...base, side0, rate }, q0 = eyeAt(a, s, -EYE.preS); if (q0.y < 1.5) continue;
      const head = headTurn(a, s, rate); let c = 4 * Math.max(0, Math.abs(wrap(head(a.D) - goal.mid)) + goal.half - Math.max(post, goal.half + 1)) + (rate - base.rate) * 0.1;
      for (let i = 0; i <= 24; i++) { const t = a.D * (i / 24), b = a.at(eyeBallT(t, a.D)), e = eyeAt(a, s, t), off = Math.abs(wrap((Math.atan2(b.x - e.x, e.y - b.y) - s.g0) / RAD - head(t))); c += Math.max(0, off - half * (i > 11 ? 0.5 : 0.95)) * (i > 11 ? 1 : 0.4); }
      if (c < cost - 0.5) { cost = c; best = s; }
      if (c <= 0.5 + (rate - base.rate) * 0.1) break;
    }
    if (cost <= 0.5) break;
  }
  // a goal too near for the widest lens: you meet the ball from a step further back
  if (!calm) for (const back of [undefined, 2.1, 2.4, 2.7, 3]) { best = { ...best, back }; if (lensAtHit(a, best, headTurn(a, best, best.rate)(a.D), 0.15, aspect)) break; }
  if (PLANS.size > 40) PLANS.clear();
  PLANS.set(key, best);
  return best;
}
function toGoal(a: EyeBall): { g0: number; sg: number } {
  const g0 = Math.atan2(CX - a.spot.x, a.spot.y), f = Math.atan2(a.from.x - a.spot.x, a.spot.y - a.from.y);
  return { g0, sg: Math.sign(Math.sin(f - g0)) || 1 };
}
/** From where you hit it: the goal's middle (degrees from `g0`) and half its width. */
function goalFrom(a: EyeBall, s: Set): { mid: number; half: number; posts: number[] } {
  const q = eyeAt(a, s, a.D), b = (x: number) => wrap((Math.atan2(x - q.x, q.y) - s.g0) / RAD), l = b(CX - 3.66), r = b(CX + 3.66);
  return { mid: (l + r) / 2, half: Math.abs(r - l) / 2, posts: [l, r] };
}
function eyeAt(a: EyeBall, s: Set, t: number): P2 {
  const side = a.feel?.side ?? EYE.side, k = smooth((t + EYE.preS) / (a.D + EYE.preS)), b = (s.still ? EYE.calmBack + EYE.calmRun * (1 - k) : (s.back ?? EYE.back) + EYE.run * (1 - k)), A = s.g0 + s.sg * (side + (s.side0 - side) * (1 - k)) * RAD;
  return { x: a.spot.x - Math.sin(A) * b, y: a.spot.y + Math.cos(A) * b };
}

/** How far he has dropped to spring (m) since you tapped: at once, held while the ball comes, gone as he meets it. */
function dipOf(a: EyeBall, head: boolean): number {
  if (a.go === undefined || a.t <= a.go) return 0;
  const up = Math.max(a.go + 0.05, a.D - EYE.springS);
  return (head ? EYE.dip : EYE.dipVolley) * smooth((a.t - a.go) / EYE.dipS) * (1 - smooth((a.t - up) / Math.max(0.05, a.D - up)));
}

const N = 120, SOFT = 11;
/** Your head's turn for the whole ball, worked back from the goal so that it never has to hurry. */
function headTurn(a: EyeBall, s: Set, rate: number): (t: number) => number {
  const q0 = eyeAt(a, s, 0), b0 = a.at(0), goal = goalFrom(a, s).mid + s.sg * EYE.end;
  const short = s.sg * (wrap((Math.atan2(b0.x - q0.x, q0.y - b0.y) - s.g0) / RAD) - goal) - rate * (EYE.turnOf * a.D + EYE.turnS);
  const t0 = -EYE.preS, end = goal + s.sg * (s.still ? 0 : Math.max(0, short)), dt = (a.D + EYE.preS + 0.2) / N, raw: number[] = new Array(N + 1);
  for (let i = N; i >= 0; i--) {
    const t = t0 + i * dt;
    if (i === N || t >= a.D - 0.03) { raw[i] = end; continue; }
    const b = a.at(eyeBallT(t, a.D)), q = eyeAt(a, s, t), be = wrap((Math.atan2(b.x - q.x, q.y - b.y) - s.g0) / RAD);
    const d = be - s.sg * EYE.ahead * smooth((t + 0.1) / (EYE.openTo * a.D + 0.1)) - raw[i + 1];
    raw[i] = raw[i + 1] + Math.sign(d) * Math.min(Math.abs(d), rate * dt);
  }
  const at = (g: number) => { if (g < 0) return raw[0] + (raw[0] - raw[1]) * -g; const h = Math.min(N, g), i = Math.min(N - 1, Math.floor(h)); return raw[i] + (raw[i + 1] - raw[i]) * (h - i); };
  return (t) => {
    const f = Math.max(0, Math.min(N, (t - t0) / dt));
    let sum = 0, n = 0;
    for (let k = -SOFT; k <= SOFT; k++) { const w = SOFT + 1 - Math.abs(k); sum += w * at(f + k); n += w; }
    return sum / n;
  };
}

/** How high your eyes are and how far up or down they look (radians), through a lens of `fov`, your head at `turn`. */
function upDown(a: EyeBall, s: Set, t: number, fov: number, turn: number, ballR: number, aspect: number): { up: number; pitch: number; late: number } {
  const q = eyeAt(a, s, t), k = smooth((t - 0.45 * a.D) / (0.55 * a.D)), yaw = s.g0 + turn * RAD;
  const zD = a.at(a.D).z + ballR, head = zD - EYE.up > -0.2, late = smooth((t - 0.6 * a.D) / (0.4 * a.D)), up = EYE.up + (head ? EYE.jump : -(a.feel?.down ?? 0)) * late - (s.still ? 0 : dipOf({ ...a, t }, head));
  const half = Math.tan((fov / 2) * RAD), lift = (fr: number) => Math.atan((2 * fr - 1) * half); // (looking this far over a thing puts it `fr` down the picture)
  const at = Math.min(s.still && !head ? lift(0.31) : 9, Math.max(lift(EYE.barFr), Math.atan2(zD - EYE.up - (head ? EYE.jump : 0), s.still ? EYE.calmBack : s.back ?? EYE.back) + lift(head ? EYE.highFr : EYE.lowFr))), land = lift(EYE.landFr);
  const b = a.at(eyeBallT(t, a.D)), high = Math.atan2(b.z + ballR - up, Math.max(0.5, Math.hypot(b.x - q.x, b.y - q.y))) + lift(EYE.topFr + (EYE.topHit - EYE.topFr) * k), out = Math.atan(half * Math.min(aspect, 1)) * 0.6;
  // never more stand and advertising board than this, unless the ball is up there (Harry: "there's too much crowd")
  const foot = [-out, 0, out].reduce((n, o) => n + Math.atan2(up, boardsOff(q, yaw + o)), 0) / 3, go = Math.min(land + (at - land) * k, lift(EYE.crowdFr + (EYE.crowdHit - EYE.crowdFr) * k) - foot);
  return { up, pitch: (go + high + Math.hypot(go - high, 0.03)) / 2, late };
}
/** The lens as you hit it: the longest that has the whole goal in, foot to bar, with your head tilted as it is. */
function lensAtHit(a: EyeBall, s: Set, turn: number, ballR: number, aspect: number): number {
  const q = eyeAt(a, s, a.D), yaw = s.g0 + turn * RAD, ro = s.still ? 0 : s.sg * (a.feel?.lean ?? 0) * RAD;
  const fits = (fov: number) => {
    const { up, pitch } = upDown(a, s, a.D, fov, turn, ballR, aspect), h = Math.tan((fov / 2) * RAD), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [CX - 3.72, CX + 3.72].every((x) => [0, 2.5].every((z) => {
      const dx = x - q.x, dy = q.y, dz = z - up, f = dx * Math.sin(yaw) + dy * Math.cos(yaw), r = dx * Math.cos(yaw) - dy * Math.sin(yaw), far = f * cp + dz * sp, u = dz * cp - f * sp;
      return far > 0.05 && Math.abs(r * Math.cos(ro) - u * Math.sin(ro)) < 0.97 * far * h * aspect;
    }));
  };
  for (let f = EYE.fovAt; f < EYE.fovMax; f += 2) if (fits(f)) return f;
  return fits(EYE.fovMax) ? EYE.fovMax : 0;
}

/** Your eyes at this moment. `ballR`: the drawn ball's radius (its middle stands that much over the match's height). `look`: your own turn of the head on top (degrees, + = right and up). */
export function eyeCam(a: EyeBall, ballR: number, calm = false, look: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 }, aspect = 0.49): EyeCam {
  const s = setUp(a, calm, aspect), q = eyeAt(a, s, a.t), headAt = headTurn(a, s, s.rate), turn = headAt(a.t);
  const open = smooth((a.t + 0.1) / (EYE.openTo * a.D + 0.1));
  const fovAt = s.fov ??= lensAtHit(a, s, headAt(a.D), ballR, aspect) || EYE.fovMax;
  const far = Math.hypot(a.from.x - eyeAt(a, s, 0).x, a.from.y - eyeAt(a, s, 0).y), near = Math.max(EYE.fovMin, Math.min(EYE.fov0, (2 * Math.atan(1.8 / (2 * far * EYE.manFr))) / RAD));
  // how far off the middle the ball is, now and just ahead, says how long the lens can be
  const lens = (e: number) => { let lo = 0.2, hi = Math.tan((EYE.fov / 2) * RAD); const spans = (h: number) => Math.atan((1 - 2 * EYE.topFr) * h) - Math.atan((1 - 2 * EYE.skyFr) * h); if (spans(lo) >= e) return 0; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (spans(m) >= e) hi = m; else lo = m; } return (2 * Math.atan(hi)) / RAD; };
  let need = 0, sum = 0, tall = 0;
  for (let i = -6; i <= 6; i++) {
    const t = Math.max(-EYE.preS, Math.min(a.D, a.t + i * 0.05)), b = a.at(eyeBallT(t, a.D)), e = eyeAt(a, s, t), off = Math.min(80, Math.abs(wrap((Math.atan2(b.x - e.x, e.y - b.y) - s.g0) / RAD - headAt(t)))), w = 7 - Math.abs(i);
    tall += w * lens(Math.atan2(b.z + ballR - EYE.up, Math.max(0.5, Math.hypot(b.x - e.x, b.y - e.y))));
    need += w * Math.min(EYE.fov, (2 * Math.atan(Math.tan(off * RAD) / (EYE.keep * Math.min(aspect, 1)))) / RAD); sum += w;
  }
  const o = smooth((a.t - EYE.longTo * a.D) / ((1 - EYE.longTo) * a.D)), long = Math.max(EYE.long0 + (EYE.long - EYE.long0) * smooth((a.t / a.D - 0.2) / (EYE.longTo - 0.2)), need / sum), wide = Math.max(long + (fovAt - long) * o, need / sum, tall / sum), fov = Math.min(near + (wide - near) * open, (2 * Math.atan(Math.tan((EYE.across / 2) * RAD) / aspect)) / RAD);
  const { up, pitch: down, late } = upDown(a, s, a.t, fov, turn + look.yaw, ballR, aspect), yaw = s.g0 + (turn + look.yaw) * RAD, pitch = down + look.pitch * RAD, c = Math.cos(pitch);
  return { pos: [q.x, up, q.y], look: [q.x + Math.sin(yaw) * c, up + Math.sin(pitch), q.y - Math.cos(yaw) * c], fov, yaw: turn, roll: calm ? 0 : s.sg * (a.feel?.lean ?? 0) * late };
}

/**
 * Where a man near you is DRAWN while you wait for the ball (m off where the match has him; the match does not read it).
 * He stands clear of your own way to the ball (`room`, so he is not half a body going by as your head turns) and, at the
 * hit, off the picture's edge. The picture never says he is somewhere he is not: at most `max` (m), never across the line
 * from you to the goal, never in front of or behind a man he was not in front of or behind. Where that is not enough he is
 * drawn part see-through while he is in your face (`eyeFade`). The move is there from the first picture, so nobody slides.
 */
export const EDGE = { /** Men this near you (m) go up for a corner. */ jump: 9, near: 4.5, half: 0.78, room: 1.8, roomTo: 2.6, apart: 0.85, max: 2, wide: 1.1, fadeAt: 1.3, fadeTo: 2.2, fade: 0.35, /** Once you have hit it he goes back to his own place at this pace (m/s). */ back: 2.5 };
export function eyeClear(men: readonly P2[], a: EyeBall, ballR: number, aspect = 0.49, calm = false): (P2 | null)[] {
  const LK = { yaw: 0, pitch: 0 }, v = eyeCam({ ...a, t: a.D }, ballR, calm, LK, aspect);
  const yaw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]), edge = Math.atan(Math.tan((v.fov / 2) * RAD) * aspect), sn = Math.sin(yaw), cs = Math.cos(yaw);
  const set = setUp(a, calm, aspect), turn = headTurn(a, set, set.rate), when = (i: number) => -EYE.preS + ((a.D + EYE.preS) * i) / 12, way = Array.from({ length: 13 }, (_, i) => eyeAt(a, set, when(i))), heads = way.map((_, i) => set.g0 + turn(when(i)) * RAD);
  /** 1: he goes through your picture close by at some time while you wait; 0: he never does, and stays where he is. */
  const passes = (m: P2) => { let k = 0; way.forEach((c, i) => { const d = Math.hypot(m.x - c.x, m.y - c.y); if (d < EDGE.roomTo + 0.3) k = Math.max(k, smooth((62 - Math.abs(wrap((Math.atan2(m.x - c.x, c.y - m.y) - heads[i]) / RAD))) / 14)); }); return k; };
  const nearest = (m: P2): P2 => { let b = way[0], d = Infinity; for (let i = 1; i < way.length; i++) { const A = way[i - 1], ux = way[i].x - A.x, uy = way[i].y - A.y, h = Math.max(0, Math.min(1, ((m.x - A.x) * ux + (m.y - A.y) * uy) / (ux * ux + uy * uy || 1))), q = { x: A.x + ux * h, y: A.y + uy * h }, e = Math.hypot(m.x - q.x, m.y - q.y); if (e < d) { d = e; b = q; } } return b; };
  // from your eyes at the hit: how far ahead, how far to the right; and which side of the line to the goal
  const seen = (m: P2) => { const dx = m.x - v.pos[0], dy = v.pos[2] - m.y; return { fw: dx * sn + dy * cs, sd: dx * cs - dy * sn }; };
  const side = (m: P2) => Math.sign((CX - v.pos[0]) * (m.y - v.pos[2]) + v.pos[2] * (m.x - v.pos[0]));
  const at0 = men.map(seen), out = men.map((m) => ({ x: m.x, y: m.y }));
  /** Standing at `p` he would be on another man, or pass in front of or behind one he was not in front of or behind. */
  const inWay = (i: number, p: P2, e: { fw: number; sd: number }) => men.some((o, j) => { if (j === i) return false; const w = seen(out[j]), was = at0[i].fw - at0[j].fw, real = Math.hypot(o.x - men[i].x, o.y - men[i].y);
    return Math.hypot(out[j].x - p.x, out[j].y - p.y) < Math.min(EDGE.apart, real) - 1e-9 || (Math.abs(e.sd - w.sd) < EDGE.wide && was * (e.fw - w.fw) < 0); });
  men.forEach((m, i) => {
    let x = m.x, y = m.y; const pass = passes(m);
    for (let n = 0; n < 3 && pass > 0; n++) { // (again where that puts him beside a later bit of your way)
      const c = nearest({ x, y }), ex = x - c.x, ey = y - c.y, r = Math.hypot(ex, ey), to = n ? EDGE.room - 0.05 : EDGE.roomTo; if (r >= to) break;
      const by = n ? to - r : EDGE.room + (r / to) * (to - EDGE.room) - r; x += (r > 0.02 ? ex / r : 1) * by * pass; y += (r > 0.02 ? ey / r : 0) * by * pass;
    }
    const q = seen({ x, y });
    if (q.fw >= 0.4 && Math.hypot(q.fw, q.sd) <= EDGE.near) {
      const over = Math.abs(q.sd) - Math.tan(edge) * q.fw; // (over 0: his middle is outside)
      if (Math.abs(over) < EDGE.half) { const by = (EDGE.half - over) * (q.sd < 0 ? -1 : 1); x += cs * by; y += sn * by; }
    }
    const far = Math.hypot(x - m.x, y - m.y); if (far < 1e-6) return;
    const full = Math.min(1, (EDGE.max - 1e-6) / far), here = side(m);
    for (let n = 10; n > 0; n--) { // as much of it as is true to where he is
      const k = (full * n) / 10, p = { x: m.x + (x - m.x) * k, y: m.y + (y - m.y) * k }, e = seen(p);
      if (side(p) !== here || inWay(i, p, e)) continue;
      out[i] = p; break;
    }
  });
  // a corner: at least two of the men who go up with you are where you see them as you head it, if up to `max` brings them there
  if (a.feel?.jumpers) {
    const lim = Math.tan(edge), short = (p: P2) => { const e = seen(p), fw = Math.max(e.fw, 1.3); return { fw, sd: Math.max(-lim * fw + 0.4, Math.min(lim * fw - 0.4, e.sd)), e }; };
    const near = men.map((m, i) => ({ i, d: Math.hypot(m.x - a.spot.x, m.y - a.spot.y) })).filter((q) => q.d > 0.9 && q.d < EDGE.jump).map((q) => { const w = short(out[q.i]); return { ...q, w, by: Math.hypot(w.fw - w.e.fw, w.sd - w.e.sd) }; }).sort((x, y) => x.by - y.by);
    let up = near.filter((q) => q.by < 0.2).length;
    for (const q of near) {
      if (up >= 2 || q.by < 0.2) continue;
      const m = men[q.i], dy = q.w.fw - q.w.e.fw, dx = q.w.sd - q.w.e.sd, p = { x: out[q.i].x + sn * dy + cs * dx, y: out[q.i].y - cs * dy + sn * dx };
      if (Math.hypot(p.x - m.x, p.y - m.y) > EDGE.max - 1e-6 || side(p) !== side(m) || inWay(q.i, p, seen(p))) continue;
      out[q.i] = p; up++;
    }
  }
  return men.map((m, i) => (Math.hypot(out[i].x - m.x, out[i].y - m.y) < 1e-6 ? null : { x: out[i].x - m.x, y: out[i].y - m.y }));
}
/** Which of the men (where they are drawn) you see as you hit it. */
export function eyeSees(men: readonly P2[], a: EyeBall, ballR: number, aspect = 0.49, calm = false): boolean[] {
  const v = eyeCam({ ...a, t: a.D }, ballR, calm, { yaw: 0, pitch: 0 }, aspect), yaw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]), lim = Math.tan((v.fov / 2) * RAD) * aspect, sn = Math.sin(yaw), cs = Math.cos(yaw);
  return men.map((m) => { const dx = m.x - v.pos[0], dy = v.pos[2] - m.y, fw = dx * sn + dy * cs; return fw > 0.9 && Math.abs(dx * cs - dy * sn) < lim * fw - 0.1; });
}
/** How solid a man this far from your eyes (m) is drawn: 1, down to `EDGE.fade` when he is in your face. */
export const eyeFade = (d: number) => EDGE.fade + (1 - EDGE.fade) * smooth((d - EDGE.fadeAt) / (EDGE.fadeTo - EDGE.fadeAt));
