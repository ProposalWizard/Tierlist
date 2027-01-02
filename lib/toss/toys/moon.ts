/** The Moon's own toys. The still things they belong to (domes, airlock, rocket) are in sets/moon.ts. */
import { BALL_R, G } from "../../star/play3d/constants";
import { BOWL, DOMES, HATCH, LOCK, MOON_PULL, ROCKET } from "../sets/moon.plan";
import { type Collider, collider, type Frame, frame, toLocal, toWorld } from "../shapes";
import type { Ball, Sim } from "../sim";
import { HALL_MAKERS } from "./hall";
import { slopes, ToyBody } from "../toybody";
import type { Makers } from "../toys";
import type { Ev, P3 } from "../types";
import { axisMat, clamp, type Mat3, matMul, rot, type V3, v3 } from "../vec";

declare module "../types" {
  interface ToyKinds {
    /** The hole at the bottom of the big crater. */
    cup: object;
    /** A tight gold sheet on legs. A ball that lands on it goes up `high` metres. */
    sheet: { at: P3; r: number; high: number };
    /** The open hatch in the top of the first dome. */
    hatch: object;
    /** The rover, going to and fro with a drum on its back. */
    rover: { from: P3; to: P3; secs: number; start?: number };
    /** The big button by the airlock: it opens the door. */
    panel: { open?: boolean };
    /** The airlock behind the sliding door. `open`: it has been opened already. */
    airlock: { open?: boolean };
    /** A satellite on a very low orbit: round `at`, this wide and this deep. */
    satellite: { at: P3; rx: number; rz: number; secs: number };
    /** A big dish that leans as it turns, with a hole in the middle. */
    dish2: { at: P3; tilt: number; secs: number };
    /** The lift's open platform. The ball can ride it. */
    lift: { from: P3; to: P3; secs: number };
    /** The big net round the lift: a funnel that catches a ball from right across the Moon and drops it on the platform. `down`: it has been let down. */
    basket: { at: P3; down?: boolean };
    /** The rocket's cargo door. When the ball is in, it shuts and the rocket goes. */
    rocket: object;
  }
}
const g = G * MOON_PULL, P = (a: P3): V3 => v3(a[0], a[1], a[2]), Y = v3(0, 1, 0), X = v3(1, 0, 0), Z = v3(0, 0, 1);
type S = Parameters<typeof collider>[4];
const box = (f: Frame, id: string, part: string, surf: S, c: P3, h: P3): Collider => collider(f, { k: "box", c: P(c), h: P(h) }, id, part, surf);
/** Can it no longer climb out over a rim this far above it? */
const calm = (b: Ball, f: Frame, up: number) => { const x = b.v.x - f.v.x, y = b.v.y - f.v.y, z = b.v.z - f.v.z; return (x * x + y * y + z * z) / 2 < g * (up + BALL_R * 0.5); };
const NONE = frame();

export class Cup extends ToyBody {
  constructor(id: string) { super(id, "cup"); }
  mouth() { return { p: v3(BOWL.x, -BOWL.d + 0.02, BOWL.z), r: BOWL.hole, n: Y }; }
  holds(b: Ball) { const up = -BOWL.d - b.p.y; return up > 0.02 && Math.hypot(b.p.x - BOWL.x, b.p.z - BOWL.z) < BOWL.hole && calm(b, NONE, up); }
}
export class Sheet extends ToyBody {
  /** Seconds since the ball was last on it (−1 = never), and where. */ hit = -1; hx = 0; hz = 0; private n = 0; static H = 0.42;
  constructor(id: string, readonly at: V3, readonly r: number, private high: number) {
    super(id, "sheet"); const f = frame(at), H = Sheet.H; this.parts = [collider(f, { k: "turned", pts: [r, H], th: 0.045 }, id, "frame", "metal")]; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; this.parts.push(collider(f, { k: "rod", a: v3(Math.cos(a) * r, H, Math.sin(a) * r), b: v3(Math.cos(a) * r * 1.12, 0, Math.sin(a) * r * 1.12), r: 0.025 }, id, "leg", "metal")); }
  }
  step(dt: number) { if (this.hit >= 0) this.hit += dt; }
  ball(_dt: number, s: Sim) {
    const { p, v } = s.ball, x = p.x - this.at.x, z = p.z - this.at.z, top = this.at.y + Sheet.H; if (v.y >= 0 || p.y - BALL_R > top || p.y < top - 0.25 || x * x + z * z > (this.r - 0.04) ** 2) return;
    const into = -v.y; p.y = top + BALL_R; v.y = Math.sqrt(2 * g * this.high) * 0.8 ** this.n++; this.hit = 0; this.hx = x; this.hz = z; s.tell({ e: "hit", t: s.air, toy: this.id, part: "gold", surf: "mat", speed: into + 2, at: v3(p.x, top, p.z), n: v3(0, 1, 0), bounce: true });
  }
}
export class Hatch extends ToyBody {
  constructor(id: string) { super(id, "hatch"); }
  mouth() { return { p: v3(DOMES[0].x, HATCH.top, DOMES[0].z), r: HATCH.r - 0.03, n: Y }; }
  holds(b: Ball) { const up = HATCH.top - b.p.y; return up > 0.02 && up < 1 && Math.hypot(b.p.x - DOMES[0].x, b.p.z - DOMES[0].z) < HATCH.r && calm(b, NONE, up); }
}
/** Sizes of the rover: half length, half width, bed height, drum. */
export const ROVER = { l: 1.0, w: 0.62, bed: 0.62, drum: { r: 0.46, h: 0.62, x: 0.42 } };
export class Rover extends ToyBody {
  f: Frame; d: Frame; private t = 0; way = 1;
  constructor(id: string, private from: V3, private to: V3, private secs: number, private start: number) {
    super(id, "rover"); this.clock = true; const R = ROVER, D = R.drum, f = (this.f = frame({ ...from })), d = (this.d = frame({ ...from })); d.v = f.v;
    this.parts = [box(f, id, "body", "metal", [0, R.bed / 2 + 0.12, 0], [R.l, R.bed / 2 - 0.12, R.w]), box(f, id, "body", "metal", [-0.72, 0.98, 0], [0.09, 0.26, 0.2]),
      collider(d, { k: "turned", pts: [D.r, 0, D.r, D.h - 0.02], th: 0.02 }, id, "side", "metal"), collider(d, { k: "turned", pts: [0, 0.05, D.r, 0.05], th: 0.01 }, id, "floor", "leaf"), collider(d, { k: "turned", pts: [D.r, D.h], th: 0.03 }, id, "rim", "metal")]; this.place();
  }
  private place() { const a = (this.t / this.secs + this.start) * 2 * Math.PI, k = 0.5 - 0.5 * Math.cos(a), v = (Math.sin(a) * Math.PI) / this.secs, { p, v: V } = this.f, A = this.from, B = this.to; p.x = A.x + (B.x - A.x) * k; p.z = A.z + (B.z - A.z) * k; V.x = (B.x - A.x) * v; V.z = (B.z - A.z) * v; this.way = V.x < 0 ? -1 : 1; this.d.p.x = p.x + ROVER.drum.x; this.d.p.y = p.y + ROVER.bed; this.d.p.z = p.z; }
  step(dt: number) { this.t += dt; this.place(); }
  partOf(part: string, b: V3) { if (part !== "side") return part; const q = toLocal(this.d, b); return Math.hypot(q.x, q.z) < ROVER.drum.r ? "inside" : "outside"; }
  mouth() { return { p: v3(this.d.p.x, this.d.p.y + ROVER.drum.h, this.d.p.z), r: ROVER.drum.r, n: Y }; }
  holds(b: Ball) { const q = toLocal(this.d, b.p), up = ROVER.drum.h - q.y; return up > 0.02 && q.y > 0 && Math.hypot(q.x, q.z) < ROVER.drum.r && calm(b, this.d, up); }
}
export class Panel extends ToyBody {
  /** Seconds since it was hit (−1 = not yet). */ on = -1;
  constructor(id: string, open: boolean) { super(id, "panel"); this.keeps = false; if (open) this.on = 1; }
  step(dt: number) { if (this.on >= 0) this.on += dt; }
  hear(e: Ev, s: Sim) { if (this.on < 0 && e.e === "hit" && e.toy === this.id) { this.on = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "open", at: { ...e.at } }); } }
  mouth() { return { p: v3(LOCK.panel[0], LOCK.panel[1], LOCK.z + 0.09), r: LOCK.r, n: Z }; }
  holds() { return this.on >= 0; }
}
export class Airlock extends ToyBody {
  /** How far open, 0..1. */ k: number; private going: boolean; private a = frame(); private b = frame();
  constructor(id: string, open: boolean) { super(id, "airlock"); this.k = open ? 1 : 0; this.going = open; const { door: D, z } = LOCK, w = D.w / 2; this.parts = [box(this.a, id, "door", "metal", [D.x - w, D.h / 2, z - 0.25], [w, D.h / 2, 0.05]), box(this.b, id, "door", "metal", [D.x + w, D.h / 2, z - 0.25], [w, D.h / 2, 0.05])]; this.place(); }
  private place() { const e = this.k * this.k * (3 - 2 * this.k); this.a.p.x = -e * LOCK.door.w; this.b.p.x = e * LOCK.door.w; }
  step(dt: number) { if (this.going && this.k < 1) { this.k = Math.min(1, this.k + dt / 1.1); this.place(); } }
  hear(e: Ev) { if (e.e === "does" && e.what === "open") this.going = true; }
  mouth() { const D = LOCK.door; return { p: v3(D.x, D.h / 2, LOCK.z + 0.01), r: D.w, n: Z, box: [D.w, D.h / 2] as [number, number], u: X }; }
  holds(b: Ball) { const D = LOCK.door, { p } = b; return this.k > 0.5 && p.z < LOCK.z - 0.42 && p.z > LOCK.back && Math.abs(p.x - D.x) < D.w + 0.35 && p.y < LOCK.h; }
}
export const SAT = { h: 0.42, wing: 1.05, r: 0.95 };
export class Satellite extends ToyBody {
  f: Frame; private t = 0; /** seconds since it was hit (−1 = not yet) */ hit = -1; private free = v3();
  constructor(id: string, private at: V3, private rx: number, private rz: number, private secs: number) { super(id, "satellite"); this.clock = true; this.keeps = false; const f = (this.f = frame({ ...at })), h = SAT.h; this.parts = [box(f, id, "body", "metal", [0, 0, 0], [h, h, h]), box(f, id, "wing", "panel", [-h - SAT.wing / 2, 0, 0], [SAT.wing / 2, 0.3, 0.04]), box(f, id, "wing", "panel", [h + SAT.wing / 2, 0, 0], [SAT.wing / 2, 0.3, 0.04]), collider(f, { k: "rod", a: v3(0, -h, 0.1), b: v3(0, -h - 0.25, 0.2), r: 0.3 }, id, "ear", "metal")]; this.place(); }
  private place() { const a = (this.t / this.secs) * 2 * Math.PI, { p, v } = this.f, w = (2 * Math.PI) / this.secs; p.x = this.at.x + Math.sin(a) * this.rx; p.y = this.at.y + Math.sin(a * 2 + 1) * 0.12; p.z = this.at.z + Math.cos(a) * this.rz; v.x = Math.cos(a) * this.rx * w; v.z = -Math.sin(a) * this.rz * w; this.f.m = axisMat(Y, 0.25 * Math.sin(a)); }
  step(dt: number) {
    if (this.hit < 0) { this.t += dt; this.place(); return; } this.hit += dt; const { p, v } = this.f, k = this.hit; v.x += (this.free.x - v.x) * dt * 0.8; v.y += (this.free.y - v.y) * dt * 0.8; v.z += (this.free.z - v.z) * dt * 0.8; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; this.f.m = matMul(axisMat(Y, 1.5 * Math.min(k, 9)), axisMat(X, 0.35 * Math.min(1, k)));
  }
  hear(e: Ev, s: Sim) { if (this.hit < 0 && e.e === "hit" && e.toy === this.id) { this.hit = 0; this.free = v3(0.4, 1.5, -2.6); s.tell({ e: "does", t: s.air, toy: this.id, what: "ping", at: { ...e.at } }); } }
  mouth() { const { p } = this.f; return { p: v3(p.x, p.y, p.z + SAT.h), r: SAT.r, n: Z }; }
  holds() { return this.hit >= 0; }
}
/** The big dish: outline from the hole to the edge (radius, height). */
export const DISH = { hole: 0.34, r: 2.5, up: 1.95, pts: [0.34, 0, 0.8, 0.08, 1.3, 0.25, 1.8, 0.5, 2.2, 0.77, 2.5, 1.02], horn: 1.75 };
export class Dish2 extends ToyBody {
  f: Frame; private t = 0; private o: V3;
  constructor(id: string, at: V3, private tilt: number, private secs: number) {
    super(id, "dish2"); this.clock = true; this.o = v3(at.x, at.y + DISH.up, at.z); const f = (this.f = frame({ ...this.o })), H = DISH.hole;
    this.parts = [collider(f, { k: "turned", pts: DISH.pts, th: 0.03 }, id, "bowl", "glaze"), collider(f, { k: "turned", pts: [2.5, 1.02], th: 0.05 }, id, "edge", "metal"), collider(f, { k: "turned", pts: [H, -0.75, H, 0], th: 0.02 }, id, "tube", "metal"), collider(f, { k: "turned", pts: [0, -0.75, H, -0.75], th: 0.02 }, id, "tube", "leaf"), collider(f, { k: "rod", a: v3(0, DISH.horn, 0), b: v3(0, DISH.horn + 0.3, 0), r: 0.24 }, id, "horn", "metal")];
    for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.5; this.parts.push(collider(f, { k: "rod", a: v3(Math.cos(a) * 2.2, 0.8, Math.sin(a) * 2.2), b: v3(0, DISH.horn + 0.1, 0), r: 0.025 }, id, "arm", "metal")); } this.place();
  }
  private m(t: number): Mat3 { const a = (t / this.secs) * 2 * Math.PI, k = (this.tilt * Math.PI) / 180; return axisMat({ x: Math.cos(a), y: 0, z: Math.sin(a) }, k); }
  private place() { this.f.m = this.m(this.t); const w = (2 * Math.PI) / this.secs, a = this.t * w, k = (this.tilt * Math.PI) / 180, s = Math.sin(k); this.f.w = v3(-Math.sin(a) * w * s, (1 - Math.cos(k)) * w, Math.cos(a) * w * s); }
  step(dt: number) { this.t += dt; this.place(); }
  mouth() { const n = rot(this.f.m, Y); return { p: toWorld(this.f, v3(0, 0.02, 0)), r: DISH.hole, n }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return q.y < -0.04 && q.y > -0.8 && Math.hypot(q.x, q.z) < DISH.hole && calm(b, NONE, -q.y); }
}
export const LIFT = { w: 0.95, d: 0.8, h: 0.34, floor: 0.08 };
export class Lift extends ToyBody {
  f: Frame; private t = 0; private told = false;
  constructor(id: string, private from: V3, private to: V3, private secs: number) { super(id, "lift"); this.clock = this.sags = true; const f = (this.f = frame({ ...from })), { w, d, h, floor } = LIFT, m = h / 2, t = 0.025; this.deck = f; this.parts = [box(f, id, "floor", "seat", [0, floor / 2, 0], [w, floor / 2, d]), box(f, id, "side", "metal", [w - t, m, 0], [t, m, d]), box(f, id, "side", "metal", [-w + t, m, 0], [t, m, d]), box(f, id, "side", "metal", [0, m, d - t], [w, m, t]), box(f, id, "side", "metal", [0, m, -d + t], [w, m, t])]; }
  step(dt: number, s: Sim) { this.t += dt; const x = clamp(this.t / this.secs, 0, 1), k = x * x * (3 - 2 * x), v = (6 * x * (1 - x)) / this.secs, { p, v: V } = this.f, A = this.from, B = this.to; p.x = A.x + (B.x - A.x) * k; p.y = A.y + (B.y - A.y) * k; p.z = A.z + (B.z - A.z) * k; V.x = (B.x - A.x) * v; V.y = (B.y - A.y) * v; V.z = (B.z - A.z) * v; if (!this.told && s.phase === "fly") { this.told = true; if (s.ride === this && V.y > 0.3) s.tell({ e: "does", t: 0, toy: this.id, what: "moving", at: { ...p } }); } }
  ball(dt: number, s: Sim) { if (s.phase === "in" && (s.level.target === this.id || s.toy(s.level.target)?.kind === "basket") && s.ball.p.y - this.f.p.y < 0.26 && s.ball.p.y > this.f.p.y) slopes(s.ball, this.f.v, s.ball.p.x - this.f.p.x, s.ball.p.z - this.f.p.z, dt); }
  partOf(part: string, b: V3) { if (part !== "side") return part; const q = toLocal(this.f, b), { w, d, h } = LIFT; return q.y > h ? "rim" : Math.abs(q.x) < w && Math.abs(q.z) < d ? "inside" : "outside"; }
  mouth() { const { w, d, h } = LIFT, p = this.f.p; return { p: v3(p.x, p.y + h, p.z), r: Math.min(w, d), n: Y, box: [w, d] as [number, number], u: X }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p), { w, d, h, floor } = LIFT; return q.y < h && q.y > floor && Math.abs(q.x) < w && Math.abs(q.z) < d && calm(b, this.f, h - q.y); }
}
/** The net's outline, from the platform to the ring (radius, height), and the lift's mast beside it. */
export const BASKET = { pts: [0.7, 0.46, 0.95, 1.1, 1.7, 2.3, 2.9, 3.6], ring: 2.9, top: 3.6, mast: { x: -LIFT.w - 0.42, r: 0.24, tall: 9.4 } };
export class Basket extends ToyBody {
  constructor(id: string, private at: V3, readonly down: boolean) {
    super(id, "basket"); if (down) return; const f = frame(at), { pts, ring, top, mast: M } = BASKET;
    this.parts = [collider(f, { k: "turned", pts, th: 0.03 }, id, "net", "net"), collider(f, { k: "turned", pts: [ring, top], th: 0.05 }, id, "ring", "metal"), collider(f, { k: "rod", a: v3(M.x, 0, 0), b: v3(M.x, M.tall, 0), r: M.r }, id, "mast", "metal")];
  }
  loose(b: Ball) { return b.p.y - this.at.y > LIFT.floor + BALL_R + 0.05; }
  mouth() { return { p: v3(this.at.x, this.at.y + BASKET.top, this.at.z), r: BASKET.ring, n: Y }; }
  /** Under the ring, inside the net, and too slow to climb out again. */
  holds(b: Ball) { const y = b.p.y - this.at.y, { pts, top } = BASKET; if (this.down || y > top || y < 0) return false; let r = pts[0]; for (let i = 2; i < pts.length; i += 2) if (y >= pts[i - 1]) r = pts[i - 2] + ((pts[i] - pts[i - 2]) * Math.min(1, (y - pts[i - 1]) / (pts[i + 1] - pts[i - 1]))); return Math.hypot(b.p.x - this.at.x, b.p.z - this.at.z) < r && calm(b, NONE, top - y); }
}
export class Rocket extends ToyBody {
  /** When in the kick the ball went in (−1 = not yet). */ go = -1;
  constructor(id: string) { super(id, "rocket"); }
  hear(e: Ev, s: Sim) { if (this.go < 0 && e.e === "in" && e.toy === this.id) { this.go = s.air; s.tell({ e: "does", t: s.air, toy: this.id, what: "launch", at: v3(ROCKET.x, 1, ROCKET.z) }); } }
  mouth() { const { bay: { w, y0, y1 }, x, z } = ROCKET; return { p: v3(x, (y0 + y1) / 2, z + 1.5), r: w, n: Z, box: [w, (y1 - y0) / 2] as [number, number], u: X }; }
  holds(b: Ball) { const { bay: { w, y0, y1 }, x, z } = ROCKET, { p } = b; return Math.abs(p.x - x) < w && p.y > y0 && p.y < y1 && p.z < z + 1.25 && p.z > z - 1.4; }
}

export const MOON_MAKERS: Makers = {
  skygate: HALL_MAKERS.skygate,
  cup: (t) => new Cup(t.id), sheet: (t) => new Sheet(t.id, P(t.at), t.r, t.high), hatch: (t) => new Hatch(t.id), rover: (t) => new Rover(t.id, P(t.from), P(t.to), t.secs, t.start ?? 0), panel: (t) => new Panel(t.id, !!t.open), airlock: (t) => new Airlock(t.id, !!t.open),
  satellite: (t) => new Satellite(t.id, P(t.at), t.rx, t.rz, t.secs), dish2: (t) => new Dish2(t.id, P(t.at), t.tilt, t.secs), lift: (t) => new Lift(t.id, P(t.from), P(t.to), t.secs), basket: (t) => new Basket(t.id, P(t.at), !!t.down), rocket: (t) => new Rocket(t.id),
};
