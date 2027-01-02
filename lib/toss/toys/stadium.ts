/** The Stadium's own toys. Sizes are in stadium.json, which the shapes were modelled from. */
import { BALL_R, G } from "../../star/play3d/constants";
import S from "../sets/stadium.json";
import { type Collider, collider, type Frame, frame, toLocal } from "../shapes";
import type { Ball, Sim } from "../sim";
import type { SurfaceId } from "../surfaces";
import { slopes, ToyBody } from "../toybody";
import { Hoop } from "./playground";
import type { Makers } from "../toys";
import type { Ev, P3 } from "../types";
import { clamp, DEG, rot, type V3, v3, yawMat } from "../vec";
import Z from "./stadium.json";

declare module "../types" {
  interface ToyKinds {
    /** A full size goal with a deep net. */
    net: { at: P3; yaw: number };
    /** A free kick wall of sprung training dummies, `n` in a row. */
    wall: { at: P3; yaw: number; n: number };
    /** Two big bins hooked over the bar of a goal, one in each top corner. `at`: the middle of the goal's foot. */
    topbins: { at: P3; goal: string };
    /** Something with an open top. */
    cage: { at: P3; yaw: number; size: CageSize };
    /** Where the substitutes sit: seats under a clear curved roof. */
    dugout: { at: P3; yaw: number };
    /** The supporters' giant drum, on its side on a platform. The ball comes off its skin. */
    drum: { at: P3 };
    /** The directors' box: its window is slid open. */
    lodge: object;
    /** The camera on four wires, with a tray of its own under it. `swing`: to and fro, or once `from` to `to`. */
    spider: { from: P3; to: P3; secs: number; swing?: boolean };
    /** The big screen on the roof. */
    screen: object;
    /** The great round cover that lies on the centre circle before kick off. */
    spot: { at: P3 };
    /** A giant basketball hoop wheeled out on to the grass. `h`: how high its ring is. `k`: how many times a real one. */
    bighoop: { at: P3; yaw: number; h: number; k: number };
  }
}
/** trolley: what the balls come out on. deck: the basket at the very back. bag: the big air mat you land stunts on. */
export type CageSize = "trolley" | "deck" | "bag";
export const STADIUM_TOYS = Z;
const P = (a: P3): V3 => v3(a[0], a[1], a[2]), Y = v3(0, 1, 0), X = v3(1, 0, 0), Fz = v3(0, 0, 1);
const box = (f: Frame, id: string, part: string, surf: SurfaceId, c: P3, h: P3): Collider => collider(f, { k: "box", c: P(c), h: P(h) }, id, part, surf);
const rod = (f: Frame, id: string, part: string, surf: SurfaceId, a: P3, b: P3, r: number): Collider => collider(f, { k: "rod", a: P(a), b: P(b), r }, id, part, surf);
type Tray = { w: number; d: number; h: number; floor: number };
/** Four sides and a floor: half sizes w and d. */
const tray = (f: Frame, id: string, q: Tray, sf: SurfaceId, on: SurfaceId) => { const m = q.h / 2, t = 0.03; return [box(f, id, "floor", on, [0, q.floor / 2, 0], [q.w, q.floor / 2, q.d]), box(f, id, "side", sf, [q.w - t, m, 0], [t, m, q.d]), box(f, id, "side", sf, [-q.w + t, m, 0], [t, m, q.d]), box(f, id, "side", sf, [0, m, q.d - t], [q.w, m, t]), box(f, id, "side", sf, [0, m, -q.d + t], [q.w, m, t])]; };
const calm = (b: Ball, f: Frame, up: number) => { const x = b.v.x - f.v.x, y = b.v.y - f.v.y, z = b.v.z - f.v.z; return (x * x + y * y + z * z) / 2 < G * (up + BALL_R * 0.5); };
const inTray = (q: V3, b: Ball, f: Frame, s: Tray) => q.y < s.h && q.y > s.floor && Math.abs(q.x) < s.w && Math.abs(q.z) < s.d && calm(b, f, s.h - q.y);
const edge = (part: string, q: V3, s: Tray) => (part !== "side" ? part : q.y > s.h ? "rim" : Math.abs(q.x) < s.w && Math.abs(q.z) < s.d ? "inside" : "outside");

/** The net gives: a ball that reaches it pushes it out, slows, and drops. */
export class Net extends ToyBody {
  readonly f: Frame; /** how far the net is pushed out, where (along the goal, up), and seconds since it was hit (−1 = not yet) */ dip = 0; px = 0; py = 0; since = -1; private told = false;
  constructor(id: string, at: V3, yaw: number) {
    super(id, "net"); const { w, h, r, deep, top } = S.goal, x = w / 2, f = (this.f = frame(at, yawMat(yaw * DEG)));
    this.parts = [rod(f, id, "rim", "steel", [-x, 0, 0], [-x, h, 0], r), rod(f, id, "rim", "steel", [x, 0, 0], [x, h, 0], r), rod(f, id, "rim", "steel", [-x, h, 0], [x, h, 0], r)];
    for (const s of [-1, 1]) this.parts.push(box(f, id, "net", "net", [s * (x + 0.05), h / 2, -top / 2], [0.03, h / 2, top / 2]), box(f, id, "net", "net", [s * (x + 0.05), h * 0.3, -deep * 0.7], [0.03, h * 0.3, deep * 0.3]), rod(f, id, "stanchion", "steel", [s * (x + 0.9), 0, -deep - 0.5], [s * (x + 0.9), h, -deep - 0.5], 0.04));
    this.parts.push(box(f, id, "roof", "net", [0, h, -top / 2], [x, 0.02, top / 2]));
  }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  /** How far behind the net's own slope a place is. */
  private past(q: V3) { const { h, deep, top } = S.goal, L = Math.hypot(h, deep - top), nz = h / L, ny = (deep - top) / L; return { s: -(q.z + deep) * nz + q.y * ny + BALL_R, nz, ny }; }
  ball(dt: number, s: Sim) {
    const q = toLocal(this.f, s.ball.p), { w, h, deep } = S.goal; if (Math.abs(q.x) > w / 2 || q.y > h + 0.1 || q.z > 0 || q.z < -deep - 1.4) { this.dip *= 1 - 6 * dt; return; }
    const { s: d, nz, ny } = this.past(q); if (d <= 0) { this.dip *= 1 - 6 * dt; return; }
    const n = rot(this.f.m, v3(0, ny, -nz)), v = s.ball.v, vn = v.x * n.x + v.y * n.y + v.z * n.z, a = -(d * 260 + vn * 11) * dt; if (!this.told) { this.told = true; this.since = 0; s.tell({ e: "hit", t: s.air, toy: this.id, part: "net", surf: "net", speed: vn, at: { ...s.ball.p }, n: v3(-n.x, -n.y, -n.z), bounce: false }); }
    const p = Math.max(a, -Math.abs(vn) - 1.2); v.x += n.x * p; v.y += n.y * p; v.z += n.z * p; const k = 1 - 3.5 * dt; v.x *= k; v.z *= k; this.dip = d; this.px = q.x; this.py = q.y;
  }
  mouth() { const { w, h } = S.goal; return { p: v3(this.f.p.x, this.f.p.y + h / 2, this.f.p.z), r: h / 2, n: rot(this.f.m, Fz), box: [w / 2, h / 2] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p), { w, h, deep } = S.goal; return q.z < -BALL_R * 0.95 && q.z > -deep - 1 && Math.abs(q.x) < w / 2 && q.y < h; }
}

export class Wall extends ToyBody {
  readonly f: Frame; /** which one was hit last, and seconds since */ who = -1; since = -1; hard = 0; private x0: number;
  constructor(id: string, at: V3, yaw: number, readonly n: number) { super(id, "wall"); const { r, h, gap } = Z.dummy; this.f = frame(at, yawMat(yaw * DEG)); this.x0 = (-(n - 1) * gap) / 2; for (let i = 0; i < n; i++) this.parts.push(rod(this.f, id, `d${i}`, "rubber", [this.x0 + i * gap, r, 0], [this.x0 + i * gap, h - r, 0], r)); }
  partOf() { return "wall"; }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev) { if (e.e === "hit" && e.toy === this.id) { const q = toLocal(this.f, e.at); this.who = clamp(Math.round((q.x - this.x0) / Z.dummy.gap), 0, this.n - 1); this.since = 0; this.hard = Math.min(1, e.speed / 12); } }
}

/** It is a tray hung off the bar: in over the top. The right one is the target; the left is there for company, and catches too. */
export class TopBins extends ToyBody {
  readonly fs: Frame[]; private q: Tray; /** seconds since one was hit */ since = -1; who = 0;
  constructor(id: string, at: V3) { super(id, "topbins"); const { w, d, h, lift, x } = Z.topbin; this.q = { w, d, h, floor: 0.06 }; this.fs = [1, -1].map((s) => frame(v3(at.x + s * x, at.y + S.goal.h + lift - h, at.z + d + 0.12))); this.fs.forEach((f, i) => this.parts.push(...tray(f, i ? `${id}-left` : id, this.q, "seat", "seat"))); }
  partOf(part: string, b: V3) { return edge(part, toLocal(this.fs[b.x > this.f0() ? 0 : 1], b), this.q); }
  private f0() { return (this.fs[0].p.x + this.fs[1].p.x) / 2; }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev) { if (e.e === "hit" && e.toy.startsWith(this.id)) { this.who = e.toy === this.id ? 0 : 1; if (this.since < 0 || this.since > 0.4) this.since = 0; } }
  mouth() { const f = this.fs[0].p, { w, d, h } = Z.topbin; return { p: v3(f.x, f.y + h, f.z), r: Math.min(w, d), n: Y, box: [w, d] as [number, number], u: X }; }
  holds(b: Ball) { return inTray(toLocal(this.fs[0], b.p), b, this.fs[0], this.q); }
}

export class Cage extends ToyBody {
  readonly f: Frame; private q: Tray;
  constructor(id: string, at: V3, yaw: number, readonly size: CageSize) { super(id, "cage"); this.q = Z.cage[size]; this.f = frame(at, yawMat(yaw * DEG)); this.deck = this.f; this.sags = true; this.parts = tray(this.f, id, this.q, size === "trolley" ? "steel" : "seat", size === "trolley" ? "deck" : size === "bag" ? "cloth" : "seat"); }
  ball(dt: number, s: Sim) { if (s.phase !== "in" || s.level.target !== this.id || s.ball.p.y - this.f.p.y > this.q.floor + 0.16) return; const q = toLocal(this.f, s.ball.p), o = rot(this.f.m, v3(q.x, 0, q.z)); slopes(s.ball, this.f.v, o.x, o.z, dt); }
  partOf(part: string, b: V3) { return edge(part, toLocal(this.f, b), this.q); }
  mouth() { const { w, d, h } = this.q; return { p: v3(this.f.p.x, this.f.p.y + h, this.f.p.z), r: Math.min(w, d), n: Y, box: [w, d] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { return inTray(toLocal(this.f, b.p), b, this.f, this.q); }
}

/** Open to the front (its own z). */
export class Dugout extends ToyBody {
  readonly f: Frame;
  constructor(id: string, at: V3, yaw: number) { super(id, "dugout"); const { w, d, h, seat } = Z.dugout, f = (this.f = frame(at, yawMat(yaw * DEG))); this.parts = [box(f, id, "back", "panel", [0, h / 2, -d], [w, h / 2, 0.05]), box(f, id, "side", "panel", [w, h / 2, -d / 2], [0.05, h / 2, d / 2]), box(f, id, "side", "panel", [-w, h / 2, -d / 2], [0.05, h / 2, d / 2]), box(f, id, "roof", "panel", [0, h, -d / 2 + 0.05], [w, 0.05, d / 2 + 0.05]), box(f, id, "bench", "seat", [0, seat / 2, -d + 0.45], [w, seat / 2, 0.4]), box(f, id, "floor", "deck", [0, 0.03, -d / 2], [w, 0.03, d / 2])]; }
  partOf(part: string, b: V3) { if (part === "floor" || part === "bench") return part; const q = toLocal(this.f, b); return q.z < 0 && Math.abs(q.x) < Z.dugout.w && q.y < Z.dugout.h ? "inside" : "rim"; }
  mouth() { const { w, h } = Z.dugout; return { p: v3(this.f.p.x, this.f.p.y + h / 2, this.f.p.z), r: h / 2, n: rot(this.f.m, Fz), box: [w, h / 2] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p), { w, d, h } = Z.dugout; return q.z < -0.12 && q.z > -d && Math.abs(q.x) < w && q.y < h; }
}

export class Drum extends ToyBody {
  /** seconds since it was last hit, and how hard (0..1) */ since = -1; hard = 0; dx = 0; dz = 0;
  constructor(id: string, readonly at: V3) { super(id, "drum"); const { r, h } = Z.drum, f = frame(at); this.parts = [collider(f, { k: "turned", pts: [0, h, r - 0.1, h], th: 0.02 }, id, "skin", "mat"), collider(f, { k: "turned", pts: [r, h + 0.01, r, 0], th: 0.05 }, id, "shell", "wood")]; }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev, s: Sim) { if (e.e === "hit" && e.toy === this.id && e.part === "skin" && (this.since < 0 || this.since > 0.25)) { this.since = 0; this.hard = Math.min(1, e.speed / 13); this.dx = e.at.x - this.at.x; this.dz = e.at.z - this.at.z; s.tell({ e: "does", t: s.air, toy: this.id, what: "boom", at: { ...e.at } }); } }
}

export class Lodge extends ToyBody {
  constructor(id: string) { super(id, "lodge"); const { w, y0, y1, deep } = S.lodge, z = -S.front.z - S.boxes.d, m = (y0 + y1) / 2, f = frame(v3(0, 0, z)); this.parts = [box(f, id, "floor", "deck", [0, y0 - 0.1, -deep / 2], [w, 0.1, deep / 2]), box(f, id, "ceiling", "panel", [0, y1 + 0.1, -deep / 2], [w, 0.1, deep / 2]), box(f, id, "back", "cloth", [0, m, -deep], [w, (y1 - y0) / 2, 0.1]), ...[-1, 1].map((s) => box(f, id, "side", "panel", [s * w, m, -deep / 2], [0.1, (y1 - y0) / 2, deep / 2])), box(f, id, "sill", "panel", [0, y0 + 0.06, 0], [w, 0.1, 0.1])]; }
  mouth() { const { w, y0, y1 } = S.lodge; return { p: v3(0, (y0 + y1) / 2, -S.front.z - S.boxes.d), r: (y1 - y0) / 2, n: Fz, box: [w, (y1 - y0) / 2] as [number, number], u: X }; }
  holds(b: Ball) { const { w, y0, y1, deep } = S.lodge, z = b.p.z + S.front.z + S.boxes.d; return z < -0.25 && z > -deep && Math.abs(b.p.x) < w && b.p.y > y0 && b.p.y < y1; }
}

export class Spider extends ToyBody {
  readonly f: Frame; private t = 0; private told = false;
  constructor(id: string, private from: V3, private to: V3, private secs: number, private swing: boolean) {
    super(id, "spider"); this.clock = this.sags = true; const q = Z.spider, f = (this.f = frame({ ...from })); this.deck = f; this.parts = tray(f, id, q, "panel", "seat");
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.parts.push(rod(f, id, "arm", "steel", [a * (q.w - 0.05), q.h, b * (q.d - 0.05)], [0, q.eye, 0], 0.014)); this.place();
  }
  private place() {
    const T = this.secs, x = this.t / T, c = clamp(x, 0, 1), k = this.swing ? 0.5 - 0.5 * Math.cos(x * 2 * Math.PI) : c * c * (3 - 2 * c), v = this.swing ? (Math.PI / T) * Math.sin(x * 2 * Math.PI) : (6 * c * (1 - c)) / T, { p, v: V } = this.f, A = this.from, B = this.to;
    p.x = A.x + (B.x - A.x) * k; p.y = A.y + (B.y - A.y) * k; p.z = A.z + (B.z - A.z) * k; V.x = (B.x - A.x) * v; V.y = (B.y - A.y) * v; V.z = (B.z - A.z) * v;
  }
  ball(dt: number, s: Sim) { if (s.phase === "in" && s.level.target === this.id && s.ball.p.y - this.f.p.y < 0.28) slopes(s.ball, this.f.v, s.ball.p.x - this.f.p.x, s.ball.p.z - this.f.p.z, dt); }
  step(dt: number, s: Sim) { this.t += dt; this.place(); if (!this.told && s.phase === "fly") { this.told = true; const { v } = this.f; if (s.ride === this && Math.hypot(v.x, v.y, v.z) > 0.5) s.tell({ e: "does", t: 0, toy: this.id, what: "moving", at: { ...this.f.p } }); } }
  partOf(part: string, b: V3) { return edge(part, toLocal(this.f, b), Z.spider); }
  mouth() { const { w, d, h } = Z.spider, p = this.f.p; return { p: v3(p.x, p.y + h, p.z), r: Math.min(w, d), n: Y, box: [w, d] as [number, number], u: X }; }
  holds(b: Ball) { return inTray(toLocal(this.f, b.p), b, this.f, Z.spider); }
}

/** Hit it and you are on it. */
export class Screen extends ToyBody {
  /** seconds since the ball hit it (−1 = not yet), and where */ on = -1; hx = 0; hy = 0;
  constructor(id: string) { super(id, "screen"); this.keeps = false; }
  step(dt: number) { if (this.on >= 0) this.on += dt; }
  hear(e: Ev, s: Sim) { if (this.on < 0 && e.e === "hit" && e.toy === "screen" && e.part === "glass" && e.n.z > 0.5) { this.on = 0; this.hx = e.at.x - S.screen.at[0]; this.hy = e.at.y - S.screen.at[1]; s.tell({ e: "does", t: s.air, toy: this.id, what: "on", at: { ...e.at } }); } }
  mouth() { const [x, y, z] = S.screen.at, { w, h } = S.screen; return { p: v3(x, y, z), r: h, n: Fz, box: [w, h] as [number, number], u: X }; }
  holds() { return this.on >= 0; }
}

export class Spot extends ToyBody {
  private told = false;
  constructor(id: string, readonly at: V3) { super(id, "spot"); const { r, h } = Z.spot; this.parts = [collider(frame(at), { k: "turned", pts: [0, h - 0.03, r, h - 0.03], th: 0.03 }, id, "cover", "leaf")]; }
  hear(e: Ev, s: Sim) { if (!this.told && e.e === "hit" && e.toy === this.id) { this.told = true; if (Math.hypot(e.at.x - this.at.x, e.at.z - this.at.z) < Z.spot.r * 0.4) s.tell({ e: "does", t: s.air, toy: this.id, what: "middle", at: { ...e.at } }); } }
  mouth() { const { r, h } = Z.spot; return { p: v3(this.at.x, this.at.y + h, this.at.z), r, n: Y }; }
  holds(b: Ball) { const { r, h } = Z.spot; return Math.hypot(b.p.x - this.at.x, b.p.z - this.at.z) < r - 0.3 && b.p.y < this.at.y + h + BALL_R * 2 && Math.abs(b.v.y) < 1 && Math.hypot(b.v.x, b.v.z) < 3; }
}

export const STADIUM_MAKERS: Makers = {
  net: (t) => new Net(t.id, P(t.at), t.yaw), wall: (t) => new Wall(t.id, P(t.at), t.yaw, t.n), topbins: (t) => new TopBins(t.id, P(t.at)), cage: (t) => new Cage(t.id, P(t.at), t.yaw, t.size), dugout: (t) => new Dugout(t.id, P(t.at), t.yaw),
  drum: (t) => new Drum(t.id, P(t.at)), lodge: (t) => new Lodge(t.id), spider: (t) => new Spider(t.id, P(t.from), P(t.to), t.secs, !!t.swing), screen: (t) => new Screen(t.id), spot: (t) => new Spot(t.id, P(t.at)), bighoop: (t) => new Hoop(t.id, P(t.at), t.yaw, t.h, false, t.k, "bighoop"),
};
