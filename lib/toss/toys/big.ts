/** The big ones: what the last level of a world is kicked from, and what it is kicked into. */
import { type Collider, collider, type Frame, frame, toLocal } from "../shapes";
import type { Ball } from "../sim";
import type { SurfaceId } from "../surfaces";
import { type Mouth, ToyBody } from "../toybody";
import type { Makers } from "../toys";
import type { P3 } from "../types";
import { axisMat, DEG, v3, type V3, yawMat } from "../vec";

declare module "../types" {
  interface ToyKinds {
    /** Boards on scaffold poles, up where nobody should be kicking a ball. `at`: the middle of the boards. */
    perch: { at: P3; yaw: number; w: number; d: number; /** how far down the poles go */ legs: number };
    /** A big old chimney with its pots off, on the house over the back. `at`: the middle of its foot. `roof`: the house under it, so a short one bounces off the slates. */
    chimney: { at: P3; w: number; d: number; h: number; roof: { x: [number, number]; z: [number, number]; eave: number; ridge: number } };
    /** The middle arch of the railway bridge at the end of the road. `at`: the middle of its foot, on this side. */
    arch: { at: P3; w: number; spring: number; top: number; deep: number };
    /** All the other gardens, from up here: lawns, fences, hedges, sheds. Only to look at. */
    yards: { at: P3 };
    /** A country lane with nothing on it. Only to look at. */
    lane: { at: P3; w: number; l: number };
  }
}
const P = (a: P3): V3 => ({ x: a[0], y: a[1], z: a[2] }), Y = v3(0, 1, 0);
const box = (f: Frame, id: string, part: string, surf: SurfaceId, c: P3, h: P3): Collider => collider(f, { k: "box", c: P(c), h: P(h) }, id, part, surf);

export class Perch extends ToyBody {
  constructor(id: string, at: V3, yaw: number, w: number, d: number) { super(id, "perch"); this.parts = [box(frame(at, yawMat(yaw * DEG)), id, "boards", "wood", [0, -0.05, 0], [w / 2, 0.05, d / 2])]; }
}

/** Bricks round a dark hole. It narrows inside, so a ball that is in stays in. */
export class Chimney extends ToyBody {
  /** how far down the hole the ball comes to rest */ readonly pit = 1.05;
  constructor(id: string, readonly at: V3, readonly w: number, readonly d: number, readonly h: number, q: { x: [number, number]; z: [number, number]; eave: number; ridge: number }) {
    super(id, "chimney"); const f = frame(at), T = 0.24, w2 = w / 2, d2 = d / 2, lo = h - this.pit;
    const ring = (part: string, y0: number, y1: number, grow: number, t: number) => { const y = (y0 + y1) / 2, e = (y1 - y0) / 2, W = w2 + grow, D = d2 + grow; this.parts.push(box(f, id, part, "brick", [W - t / 2, y, 0], [t / 2, e, D]), box(f, id, part, "brick", [-W + t / 2, y, 0], [t / 2, e, D]), box(f, id, part, "brick", [0, y, D - t / 2], [W, e, t / 2]), box(f, id, part, "brick", [0, y, -D + t / 2], [W, e, t / 2])); };
    this.parts.push(box(f, id, "stack", "brick", [0, lo / 2, 0], [w2, lo / 2, d2])); ring("stack", lo, h - 0.2, 0, T); ring("rim", h - 0.2, h, 0.07, T + 0.07);
    const zm = (q.z[0] + q.z[1]) / 2, half = (q.z[1] - q.z[0]) / 2, a = Math.atan2(q.ridge - q.eave, half), L = Math.hypot(q.ridge - q.eave, half), g = frame(), cx = (q.x[0] + q.x[1]) / 2, wx = (q.x[1] - q.x[0]) / 2;
    this.parts.push(box(g, id, "house", "brick", [cx, q.eave / 2, zm], [wx, q.eave / 2, half])); for (const s of [1, -1]) this.parts.push(collider(frame(v3(cx, (q.eave + q.ridge) / 2, zm + (s * half) / 2), axisMat(v3(1, 0, 0), s * a)), { k: "box", c: v3(0, -0.12, 0), h: v3(wx + 0.2, 0.12, L / 2) }, id, "roof", "slate"));
  }
  mouth(): Mouth { return { p: v3(this.at.x, this.at.y + this.h, this.at.z), r: Math.min(this.w, this.d) / 2 - 0.2, n: Y, box: [this.w / 2 - 0.22, this.d / 2 - 0.22], u: v3(1, 0, 0) }; }
  holds(b: Ball) { const x = b.p.x - this.at.x, y = b.p.y - this.at.y - this.h, z = b.p.z - this.at.z; return Math.abs(x) < this.w / 2 && Math.abs(z) < this.d / 2 && y < -0.16 && y > -this.pit - 0.1; }
}

/** The ball does not stop here: it goes through, and on. */
export class Arch extends ToyBody {
  keeps = false; private f: Frame;
  constructor(id: string, readonly at: V3, readonly w: number, readonly spring: number, readonly top: number, readonly deep: number) {
    super(id, "arch"); const f = (this.f = frame(at)), r = w / 2, z = -deep / 2, D = deep / 2, pier = 1.1, crown = spring + r;
    for (const s of [-1, 1]) for (const k of [0, 1]) this.parts.push(box(f, id, "pier", "brick", [s * (r + pier + k * 7.4), spring / 2 + 0.6, z], [pier, spring / 2 + 0.6, D]));
    this.parts.push(box(f, id, "bridge", "brick", [0, (crown + top) / 2 + 0.05, z], [22, (top - crown) / 2, D]));
    for (const c of [-7.4, 0, 7.4]) for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * Math.PI, R = r + 0.5; this.parts.push(collider(f, { k: "rod", a: v3(c + Math.cos(a) * R, spring + Math.sin(a) * R, 0), b: v3(c + Math.cos(a) * R, spring + Math.sin(a) * R, -deep), r: 0.5 }, id, "arch", "brick")); }
  }
  mouth(): Mouth { return { p: v3(this.at.x, this.at.y + (this.spring + this.w / 2) / 2, this.at.z), r: this.w / 2, n: v3(0, 0, 1), box: [this.w / 2 - 0.1, (this.spring + this.w / 2) / 2 - 0.1], u: v3(1, 0, 0) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p), up = q.y - this.spring; return q.z < -0.4 && q.z > -this.deep && Math.abs(q.x) < this.w / 2 && (up < 0 || Math.hypot(q.x, up) < this.w / 2); }
}
class Look extends ToyBody { asleep = true; }
export const BIG_MAKERS: Makers = {
  perch: (t) => new Perch(t.id, P(t.at), t.yaw, t.w, t.d), lane: (t) => new Look(t.id, "lane"), yards: (t) => new Look(t.id, "yards"),
  chimney: (t) => new Chimney(t.id, P(t.at), t.w, t.d, t.h, t.roof), arch: (t) => new Arch(t.id, P(t.at), t.w, t.spring, t.top, t.deep),
};
