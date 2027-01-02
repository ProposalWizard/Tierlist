/**
 * THE WAY THROUGH A PLACE, for the map: a line over its ground with the levels standing along it. Scroll and a ball rolls
 * down that line, with the camera behind it, so the place goes by. Everything here is sums on `s`: 0 is the first level of
 * the place, 1 the next. No picture, no page: game.ts draws the place, scene/trailPaint.ts the paint, Journey.tsx the numbers.
 */
import * as T from "three";
import type { Shot } from "./scene/stage";

type P3 = [number, number, number];
export interface TrailPlan {
  /** Where it goes, near end first. Points up in the air are a jump. */
  way: P3[];
  /** The camera: how far behind, how high, and how far in front it looks, metres. */
  back: number; up: number; ahead: number; fov?: number;
  /** How big the ball is drawn (1 = real). Bigger in bigger places, or it is lost. */
  ball: number;
  /** Seen from above, always facing the same way: for places where walls and buses would stand in front of the levels. */
  above?: true;
  /** The camera stays inside this: [x, z] least and most (walls, hedges). */
  keep?: [[number, number], [number, number]];
  /** Brighter than the place really is: evening seen from straight above is mostly dark ground. */
  light?: number;
  /** how wide the paint is, metres */ wide: number;
}
/** How far the line runs on before the first level and after the last, in levels. */
export const LEAD = 0.8, TAIL = 1.1;

export class Trail {
  readonly step: number; private c: T.CatmullRomCurve3; private span: number; private d0 = new T.Vector3(); private d1 = new T.Vector3();
  constructor(readonly plan: TrailPlan, readonly n: number) {
    this.c = new T.CatmullRomCurve3(plan.way.map((p) => new T.Vector3(...p)), false, "centripetal"); this.c.arcLengthDivisions = 600; this.span = n - 1 + LEAD + TAIL; this.step = this.c.getLength() / this.span;
    const go = (a: number, b: number, o: T.Vector3) => o.copy(this.at(b)).sub(this.at(a)).setY(0).normalize().multiplyScalar(this.step * 0.7); go(-LEAD, 2, this.d0); go(n - 3, n - 1 + TAIL, this.d1);
  }
  /** On the ground at `s`; straight on past either end. */
  at(s: number): T.Vector3 { const u = (s + LEAD) / this.span; if (u < 0) return this.c.getPointAt(0).addScaledVector(this.d0, u * this.span); if (u > 1) return this.c.getPointAt(1).addScaledVector(this.d1, (u - 1) * this.span); return this.c.getPointAt(u); }
  /** The same way with its bends ironed out: what the camera walks along. */
  private mid(s: number, w = 1.15): T.Vector3 { const o = new T.Vector3(); let k = 0; for (let i = -3; i <= 3; i++) { const g = 1 - Math.abs(i) / 4.5; o.addScaledVector(this.at(s + (i / 3) * w), g); k += g; } return o.multiplyScalar(1 / k); }
  /** `slim`: a phone held upright sees less to each side, so it stands further off. */
  shot(s: number, slim = true): Shot {
    const p = this.plan, k = slim ? 1.16 : 1, m = this.mid(s), d = this.mid(s + 2.2, 2.4).sub(this.mid(s - 1.4, 2.4)).setY(0).normalize(); if (p.above) d.set(0, 0, -1); const at = m.clone().addScaledVector(d, -p.back * k), look = m.clone().addScaledVector(d, p.ahead); at.y = m.y + p.up * k;
    if (p.keep) { const [lo, hi] = p.keep; at.x = Math.min(hi[0], Math.max(lo[0], at.x)); at.z = Math.min(hi[1], Math.max(lo[1], at.z)); }
    return { at, look, fov: p.fov ?? 60, sharp: [0.01, p.back * 14, p.back * 40], wide: true };
  }
  /** How far the ball has turned between two spots. */
  turn(a: T.Vector3, b: T.Vector3, q: T.Quaternion, r: number) { const d = b.clone().sub(a), l = Math.hypot(d.x, d.z); if (l > 1e-5) q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(d.z / l, 0, -d.x / l), Math.min(2.4, l / r))); }
}

const CAM = new T.PerspectiveCamera(), V = new T.Vector3();
/** Where a spot stands on the screen: x and y as shares of it, how big things are there (1 = at the ball), and how clearly to show it. */
export function seeing(t: Trail, s: number, W: number, H: number) {
  const o = t.shot(s, W < H), tall = Math.tan((o.fov * Math.PI) / 360) * Math.max(1, 0.45 / (W / H)); CAM.fov = (Math.atan(tall) * 360) / Math.PI; CAM.aspect = W / H; CAM.near = 0.05; CAM.far = 4000; CAM.position.copy(o.at); CAM.lookAt(o.look); CAM.updateProjectionMatrix(); CAM.updateMatrixWorld(true); const ref = o.at.distanceTo(t.at(s));
  return (k: number): { x: number; y: number; size: number; show: number } => {
    V.copy(t.at(k)); const d = V.distanceTo(o.at); V.y += t.plan.ball * 0.11 * ((t.plan.above ? 0.95 : 0.5) + 1.45 * Math.max(0, 1 - Math.abs(k - s) * 1.6)) /* over the ball when it is there */; V.project(CAM); const size = ref / d, show = V.z > 1 || d < ref * 0.3 ? 0 : Math.min(1, Math.max(0, (size - 0.4) / 0.12)) * Math.min(1, Math.max(0, (1.9 - size) / 0.3)); return { x: V.x * 0.5 + 0.5, y: 0.5 - V.y * 0.5, size, show };
  };
}
