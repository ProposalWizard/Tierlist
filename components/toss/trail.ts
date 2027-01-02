/**
 * THE WAY THROUGH A PLACE, for the map: seen from straight above, always the same way up, from the same height, with the same
 * room between levels and the same swing from side to side, in every place. A place only says where its first and last levels
 * stand; everything is measured in steps (one step = one level up the screen), so a garden and a valley look equally big.
 * Everything here is sums on `s`: 0 is the first level of the place, 1 the next. No picture, no page: game.ts draws the place,
 * scene/trailPaint.ts the paint, Journey.tsx the numbers.
 */
import * as T from "three";
import { BALL_R } from "../../lib/star/play3d/constants";
import type { Shot } from "./scene/stage";

export interface TrailPlan {
  /** Where the first and the last level stand, and the line down the middle, metres. */
  from: number; to: number; x: number;
  /** Where the middle line is by the last level, if the place bends. The camera goes along with it. */ end?: number;
  /** How high the way lies. */
  y?: number;
  /** Brighter than the place really is: evening seen from straight above is mostly dark ground. */
  light?: number;
}
/** How far the line runs on before the first level and after the last, in levels. */
export const LEAD = 0.8, TAIL = 1.1;
/** How many levels the height of the screen holds, how far the way swings out, how big the ball and the paint are (all in steps), how wide the camera sees. */
export const ROWS = 6.8, SWAY = 1, FOV = 62;
/** The last level of a place is the big one: further on than the others, in the middle, and this big (in steps). */
export const FAR = 0.62, HATCH = 0.6;
const BALL = 0.2, WIDE = 0.1, /** where on the screen the ball is, from the top */ BALL_AT = 0.6;

export class Trail {
  readonly step: number; /** how much bigger than it is the ball is drawn */ readonly ball: number; readonly wide: number; readonly high: number;
  constructor(readonly plan: TrailPlan, readonly n: number) { this.step = Math.abs(plan.to - plan.from) / Math.max(1, n - 1 + (n > 3 ? FAR : 0)); this.ball = (BALL * this.step) / BALL_R; this.wide = WIDE * this.step; this.high = (ROWS * this.step) / 2 / Math.tan((FOV * Math.PI) / 360); }
  /** 0 until the last level but one, 1 at the last. */
  private last(s: number) { const k = this.n > 3 ? Math.min(1, Math.max(0, s - (this.n - 2))) : 0; return k * k * (3 - 2 * k); }
  /** How far up the way `s` is, and how far to the side, in steps. */
  up(s: number) { return s + FAR * this.last(s); }
  side(s: number) { return Math.sin((s * Math.PI) / 2 + 0.5) * SWAY * (1 - this.last(s)); }
  /** The middle line at `s`. */
  mid(s: number) { const { x, end = x } = this.plan; return x + (end - x) * (s / Math.max(1, this.n - 1)); }
  /** On the ground at `s`. */
  at(s: number): T.Vector3 { const { plan: p } = this; return new T.Vector3(this.mid(s) + this.side(s) * this.step, p.y ?? 0, p.from - this.up(s) * this.step); }
  /** Straight down. On a phone held very upright the picture is taller for the same width (stage.ts), never wider. */
  shot(s: number): Shot {
    const p = this.plan, x = this.mid(s), z = p.from - this.up(s) * this.step - (BALL_AT - 0.5) * ROWS * this.step, y = (p.y ?? 0) + this.high, h = this.high;
    return { at: new T.Vector3(x, y, z), look: new T.Vector3(x, y - h, z - h * 1e-3), fov: FOV, sharp: [0.01, h * 30, h * 90], wide: true };
  }
  /** How far the ball has turned between two spots. */
  turn(a: T.Vector3, b: T.Vector3, q: T.Quaternion, r: number) { const d = b.clone().sub(a), l = Math.hypot(d.x, d.z); if (l > 1e-5) q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(d.z / l, 0, -d.x / l), Math.min(2.4, l / r))); }
}

/** Where a level stands on the screen when the ball is at `s`: x and y as shares of it. */
export function seeing(t: Trail, s: number, W: number, H: number) {
  const tall = Math.max(1, 0.45 / (W / H)), wide = (W / H) * ROWS * tall; const px = 1 / wide, go = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  /** How far a number steps aside, in shares of the width: the ball rolls up past it, never through it. */
  const aside = (k: number) => { const on = t.up(s) - t.up(k), need = 0.64 * go(on, 0.06, 0.34) * (1 - go(on, 1, 1.3)); if (need <= 0) return 0; const side = t.side(k + 1) > t.side(k) ? -1 : 1, d = (t.side(k) - t.side(s) + (t.mid(k) - t.mid(s)) / t.step) * side; return Math.max(0, need - d) * side * px; };
  return (k: number) => ({ aside: aside(k), x: 0.5 + (t.side(k) + (t.mid(k) - t.mid(s)) / t.step) / wide, y: 0.5 + (BALL_AT - 0.5 - (t.up(k) - t.up(s)) / ROWS) / tall });
}
