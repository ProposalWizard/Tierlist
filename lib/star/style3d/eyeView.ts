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
  up: 1.62, back: 1.8, run: 10,
  /** The ball comes in this far to the crosser's side of straight ahead (degrees), you having started this far round the other way. */
  side: 15, side0: -40,
  /** Where your head ends: this far to the crosser's side of the goal's middle; and on the way it is this far in front of the ball (under 0: behind it, so it has less far to go). */
  end: 16, ahead: -8,
  /** The fastest your head turns by itself (degrees a second), and with reduced motion. */
  rate: 60, calmRate: 36,
  /** The ball slows over this long before it gets to you (s), down to this share of its pace. */
  slowS: 1.2, slowTo: 0.05,
  /** How open the lens is while it comes and as it arrives (degrees, up and down the picture). */
  fov: 98, fovAt: 76, /** …and never wider than this across, so a wide screen does not stretch at its edges. */ across: 88,
  /** Where the ball is in the picture as you hit it, share from the top: low on you, over your eyes. */
  lowFr: 0.7, highFr: 0.33,
  /** The picture opens this long before the ball is struck (s). */
  preS: 0.6,
};

type P2 = { x: number; y: number };
export interface EyeBall { t: number; D: number; spot: P2; from: P2; /** The match's own ball, u seconds after it was struck. */ at: (u: number) => P2 & { z: number } }
export interface EyeCam { pos: [number, number, number]; look: [number, number, number]; fov: number; /** Which way it looks (degrees from straight at the goal; + = right). */ yaw: number }

const RAD = Math.PI / 180;
const smooth = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const wrap = (a: number) => ((a + 540) % 360) - 180;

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
function setUp(a: EyeBall): { g0: number; sg: number } {
  const g0 = Math.atan2(CX - a.spot.x, a.spot.y), f = Math.atan2(a.from.x - a.spot.x, a.spot.y - a.from.y);
  return { g0, sg: Math.sign(Math.sin(f - g0)) || 1 };
}
function eyeAt(a: EyeBall, s: { g0: number; sg: number }, t: number): P2 {
  const k = smooth((t + EYE.preS) / (a.D + EYE.preS)), b = EYE.back + EYE.run * (1 - k), A = s.g0 + s.sg * (EYE.side + (EYE.side0 - EYE.side) * (1 - k)) * RAD;
  return { x: a.spot.x - Math.sin(A) * b, y: a.spot.y + Math.cos(A) * b };
}

const N = 120, SOFT = 11;
/** Your head's turn for the whole ball, worked back from the goal so that it never has to hurry. */
function headTurn(a: EyeBall, s: { g0: number; sg: number }, rate: number): (t: number) => number {
  const t0 = -EYE.preS, dt = (a.D + EYE.preS + 0.2) / N, raw: number[] = new Array(N + 1);
  for (let i = N; i >= 0; i--) {
    const t = t0 + i * dt;
    if (i === N || t >= a.D - 0.03) { raw[i] = s.sg * EYE.end; continue; }
    const b = a.at(eyeBallT(t, a.D)), q = eyeAt(a, s, t), be = wrap((Math.atan2(b.x - q.x, q.y - b.y) - s.g0) / RAD);
    const d = be - s.sg * EYE.ahead - raw[i + 1];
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

/** Your eyes at this moment. `ballR`: the drawn ball's radius (its middle stands that much over the match's height). `look`: your own turn of the head on top (degrees, + = right and up). */
export function eyeCam(a: EyeBall, ballR: number, calm = false, look: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 }, aspect = 0.49): EyeCam {
  const s = setUp(a), q = eyeAt(a, s, a.t), turn = headTurn(a, s, calm ? EYE.calmRate : EYE.rate)(a.t);
  const k = smooth((a.t - 0.45 * a.D) / (0.55 * a.D)), fov = Math.min(EYE.fov + (EYE.fovAt - EYE.fov) * k, (2 * Math.atan(Math.tan((EYE.across / 2) * RAD) / aspect)) / RAD);
  const drop = a.at(a.D).z + ballR - EYE.up;
  const at = Math.atan2(drop, EYE.back) + Math.atan((2 * (drop > -0.2 ? EYE.highFr : EYE.lowFr) - 1) * Math.tan((fov / 2) * RAD));
  const pitch = 3 * RAD + (at - 3 * RAD) * k + look.pitch * RAD, yaw = s.g0 + (turn + look.yaw) * RAD, c = Math.cos(pitch);
  return { pos: [q.x, EYE.up, q.y], look: [q.x + Math.sin(yaw) * c, EYE.up + Math.sin(pitch), q.y - Math.cos(yaw) * c], fov, yaw: turn };
}
