/** Building in code: shapes are put together into one piece, each corner carrying its own colour and what it is made of. One shader draws them all (shell.ts). */
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type C3 = readonly [number, number, number];
/** What a part is made of. */
export const MADE = { paint: 0, metal: 0.2, glass: 0.4, foil: 0.6, dust: 0.8, glow: 1 } as const;
export type Stuff = keyof typeof MADE;
/** Our colours up here: white, dark, one gold, one green. */
export const WHITE: C3 = [0.74, 0.74, 0.725], GREY: C3 = [0.27, 0.275, 0.285], DARK: C3 = [0.035, 0.037, 0.042], GOLD: C3 = [0.95, 0.56, 0.14], GREEN: C3 = [0.02, 0.36, 0.145], DUST: C3 = [0.30, 0.295, 0.285], CELL: C3 = [0.012, 0.022, 0.07], WARM: C3 = [1, 0.62, 0.28], LIME: C3 = [0.22, 1, 0.45];

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), UP = new T.Vector3(0, 1, 0), N3 = new T.Matrix3();
export class Build {
  private P: number[] = []; private N: number[] = []; private A: number[] = []; private B: number[] = []; private I: number[] = [];
  private stack = [new T.Matrix4()];
  /** Everything added inside `f` is moved and turned as one. */
  at(p: C3, r: C3, f: () => void) { const m = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...(r as [number, number, number]))), new T.Vector3(1, 1, 1)); this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); f(); this.stack.pop(); return this; }
  put(g: T.BufferGeometry, tint: C3, stuff: Stuff = "paint", p: C3 = [0, 0, 0], r: C3 = [0, 0, 0], open = 1, s: C3 = [1, 1, 1]) {
    M.compose(new T.Vector3(...p), Q.setFromEuler(E.set(r[0], r[1], r[2])), new T.Vector3(...s)).premultiply(this.stack[this.stack.length - 1]); return this.raw(g, M, tint, stuff, open);
  }
  private raw(g: T.BufferGeometry, m: T.Matrix4, tint: C3, stuff: Stuff, open: number) {
    const base = this.P.length / 3, pos = g.getAttribute("position"), nor = g.getAttribute("normal"), v = new T.Vector3(); N3.getNormalMatrix(m); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(nor, i).applyMatrix3(N3).normalize(); this.N.push(v.x, v.y, v.z); this.A.push(open, open, open, 1); this.B.push(tint[0] / 1.6, tint[1] / 1.6, tint[2] / 1.6, MADE[stuff]); }
    const ix = g.getIndex(); if (ix) for (let i = 0; i < ix.count; i++) this.I.push(base + ix.getX(i)); else for (let i = 0; i < pos.count; i++) this.I.push(base + i); g.dispose(); return this;
  }
  box(w: number, h: number, d: number, tint: C3, stuff?: Stuff, p?: C3, r?: C3, open?: number, round = 0.03) { return this.put(round ? new RoundedBoxGeometry(w, h, d, 1, Math.min(round, w / 2.01, h / 2.01, d / 2.01)) : new T.BoxGeometry(w, h, d), tint, stuff, p, r, open); }
  can(r0: number, r1: number, h: number, tint: C3, stuff?: Stuff, p?: C3, r?: C3, seg = 28, openEnds = false, open?: number) { return this.put(new T.CylinderGeometry(r1, r0, h, seg, 1, openEnds), tint, stuff, p, r, open); }
  ring(R: number, t: number, tint: C3, stuff?: Stuff, p?: C3, r?: C3, seg = 48, open?: number) { return this.put(new T.TorusGeometry(R, t, 8, seg), tint, stuff, p, r ?? [Math.PI / 2, 0, 0], open); }
  ball(r: number, tint: C3, stuff?: Stuff, p?: C3, s?: C3, open?: number) { return this.put(new T.SphereGeometry(r, 14, 10), tint, stuff, p, [0, 0, 0], open, s); }
  disc(r: number, tint: C3, stuff?: Stuff, p?: C3, r_?: C3, open?: number) { return this.put(new T.CircleGeometry(r, 32), tint, stuff, p, r_, open); }
  /** A round bar from here to there. */
  bar(a: C3, b: C3, r: number, tint: C3, stuff: Stuff = "metal", seg = 8, open = 1) { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), L = d.length(), m = new T.Matrix4().compose(A.addScaledVector(d, 0.5), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), new T.Vector3(1, 1, 1)).premultiply(this.stack[this.stack.length - 1]); return this.raw(new T.CylinderGeometry(r, r, L, seg, 1), m, tint, stuff, open); }
  /** Turned round the upright: pairs (radius, height). `inside`: seen from within. */
  turn(pts: readonly number[], tint: C3, stuff?: Stuff, p?: C3, seg = 64, from = 0, sweep = Math.PI * 2, open?: number, inside = false) { const P: T.Vector2[] = []; for (let i = 0; i < pts.length; i += 2) P.push(new T.Vector2(Math.max(pts[i], 1e-4), pts[i + 1])); const g = new T.LatheGeometry(P, seg, from, sweep); if (inside) { const ix = g.getIndex()!, a = ix.array as Uint16Array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } const n = g.getAttribute("normal"); for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } return this.put(g, tint, stuff, p, [0, 0, 0], open); }
  done(): T.BufferGeometry {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.A, 4)); g.setAttribute("color_1", new T.Float32BufferAttribute(this.B, 4)); g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((this.P.length / 3) * 2), 2)); g.setIndex(this.I); return g;
  }
}
/** A smooth line through these points (radius, height), for turned shapes. */
export const smoothLine = (pts: readonly number[], n = 40) => { const c = new T.CatmullRomCurve3(Array.from({ length: pts.length / 2 }, (_, i) => new T.Vector3(pts[i * 2], pts[i * 2 + 1], 0)), false, "centripetal"); return c.getPoints(n).flatMap((p) => [p.x, p.y]); };
