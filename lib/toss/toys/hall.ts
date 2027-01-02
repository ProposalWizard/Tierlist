/** The doorways: the one that opens at the end of the Moon, and the ones above the clouds it leads to. */
import { DOORS, STONE } from "../sets/hall.plan";
import { collider, type Frame, frame, toLocal } from "../shapes";
import type { Ball, Sim } from "../sim";
import { ToyBody } from "../toybody";
import type { Makers } from "../toys";
import type { Ev, P3 } from "../types";
import { DEG, rot, type V3, v3, yawMat } from "../vec";

declare module "../types" {
  interface ToyKinds {
    /** A ring of light standing in the air. `at`: its middle. It grows out of nothing. */
    skygate: { at: P3; r: number; after: number };
    /** A stone doorway above the clouds: which one (sets/hall.plan.ts). */
    door: { n: number };
  }
}
const Z = v3(0, 0, 1);

export class Gate extends ToyBody {
  readonly f: Frame; t = 0; since = -1;
  constructor(id: string, at: V3, readonly r: number, readonly after: number) { super(id, "skygate"); this.clock = true; this.f = frame(at); }
  step(dt: number) { this.t += dt; if (this.since >= 0) this.since += dt; }
  hear(e: Ev, s: Sim) { if (e.e === "in" && e.toy === this.id) { this.since = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "through", at: { ...this.f.p } }); } }
  mouth() { return { p: this.f.p, r: this.r, n: Z }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return q.z < 0 && q.z > -2.5 && Math.hypot(q.x, q.y) < this.r; }
}
export class Door extends ToyBody {
  readonly f: Frame; readonly d; /** seconds since somebody knocked on the light of a door that is not open yet, and where; seconds since the ball went through */ knock = -1; kx = 0; ky = 0; since = -1;
  constructor(id: string, n: number) {
    super(id, "door"); this.d = DOORS[n]; const { at, yaw, w, h, open } = this.d, f = (this.f = frame(v3(...at), yawMat(yaw * DEG))), a = STONE.side / 2, D = STONE.deep / 2, x = w / 2, B = (c: V3, hh: V3, part: string) => collider(f, { k: "box", c, h: hh }, id, part, "slab");
    this.parts = [B(v3(-x - a, h / 2, 0), v3(a, h / 2, D), "stone"), B(v3(x + a, h / 2, 0), v3(a, h / 2, D), "stone"), B(v3(0, -STONE.step / 2, 0.15), v3(x + 0.9, STONE.step / 2, D + 0.45), "step")];
    for (let i = 0; i < 7; i++) { const p = (k: number) => { const q = (Math.PI * k) / 7; return v3(Math.cos(q) * (x + a), h + Math.sin(q) * (x + a), 0); }; this.parts.push(collider(f, { k: "rod", a: p(i), b: p(i + 1), r: a }, id, "stone", "slab")); }
    if (!open) this.parts.push(collider(f, { k: "box", c: v3(0, (h + x) / 2, -0.1), h: v3(x, (h + x) / 2, 0.08) }, id, "veil", "canvas"));
  }
  step(dt: number) { if (this.knock >= 0) this.knock += dt; if (this.since >= 0) this.since += dt; }
  hear(e: Ev, s: Sim) {
    if (e.e === "in" && e.toy === this.id) this.since = 0;
    if (e.e === "hit" && e.toy === this.id && e.part === "veil" && (this.knock < 0 || this.knock > 0.4)) { const q = toLocal(this.f, e.at); this.knock = 0; this.kx = q.x; this.ky = q.y; s.tell({ e: "does", t: s.air, toy: this.id, what: "soon", at: { ...e.at } }); }
  }
  mouth() { const { w, h } = this.d, H = h + w * 0.3, q = rot(this.f.m, Z), p = this.f.p; return { p: v3(p.x, p.y + H / 2, p.z), r: w / 2, n: q, box: [w / 2, H / 2] as [number, number], u: rot(this.f.m, v3(1, 0, 0)) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p), { w, h } = this.d; return q.z < -0.12 && q.z > -3 && Math.abs(q.x) < w / 2 && q.y > -0.1 && q.y < h + w / 2; }
}
const P = (a: P3) => v3(a[0], a[1], a[2]);
export const HALL_MAKERS: Makers = { skygate: (t) => new Gate(t.id, P(t.at), t.r, t.after), door: (t) => new Door(t.id, t.n) };
