/** The Dam's own toys, and its two waters. Sizes are in dam.json, which the shapes were modelled from. */
import { BALL_R, G } from "../../star/play3d/constants";
import S from "../sets/dam.json";
import { water } from "../sets/damland";
import { type Collider, collider, type Frame, frame, toLocal } from "../shapes";
import type { Ball, Sim } from "../sim";
import type { SurfaceId } from "../surfaces";
import { slopes, ToyBody } from "../toybody";
import type { Makers } from "../toys";
import type { Ev, P3 } from "../types";
import { axisMat, clamp, DEG, matMul, rot, type V3, v3, yawMat } from "../vec";
import Z from "./dam.json";

declare module "../types" {
  interface ToyKinds {
    /** Something with an open top. boat: the work boat. truck: the dumper, full of sand. roof: the mat on top of the gate tower. hatch: the open hatch of the power station. */
    tub: { at: P3; yaw: number; as: TubAs };
    /** A floating goal. */
    polo: { at: P3; yaw: number };
    /** The balcony and the open door high up on the face of the dam: how far along the arch (degrees) and how high its floor is. */
    gallery: { deg: number; y: number };
    /** A huge air cushion: what lands on it goes back up. */
    cushion: { at: P3 };
    /** A basket on a cable or under the helicopter. `swing`: to and fro, or once `from` to `to`. */
    cradle: { from: P3; to: P3; secs: number; swing?: boolean; as: "gondola" | "chopper" };
    /** A big blown-up ring, floating. */
    lifering: { at: P3 };
    /** A round open water tank, full. `at`: the ground it stands on. */
    tank: { at: P3 };
    /** A blown-up duck as big as a bus, going slowly round and round. `at`: the middle of its way, `round`: how wide that is. You want to be in its back. */
    duck: { at: P3; round: number; secs: number; start?: number };
    /** The toll bar before the gate tower: it goes up and comes down. `at`: its post, `long`: how long the arm is. */
    tollbar: { at: P3; yaw: number; long: number; secs: number };
    /** The giant basketball hoop. `at`: the middle of its ring. It looks to where `yaw` says. */
    damhoop: { at: P3; yaw: number };
  }
}
export type TubAs = "boat" | "truck" | "roof" | "hatch";
export const DAM_TOYS = Z;
const P = (a: P3): V3 => v3(a[0], a[1], a[2]), Y = v3(0, 1, 0), X = v3(1, 0, 0), Fz = v3(0, 0, 1);
const box = (f: Frame, id: string, part: string, surf: SurfaceId, c: P3, h: P3): Collider => collider(f, { k: "box", c: P(c), h: P(h) }, id, part, surf);
const rod = (f: Frame, id: string, part: string, surf: SurfaceId, a: P3, b: P3, r: number): Collider => collider(f, { k: "rod", a: P(a), b: P(b), r }, id, part, surf);
interface Tray { w: number; d: number; h: number; floor: number }
const calm = (b: Ball, f: Frame, up: number) => { const x = b.v.x - f.v.x, y = b.v.y - f.v.y, z = b.v.z - f.v.z; return (x * x + y * y + z * z) / 2 < G * (up + BALL_R * 0.5); };
const inTray = (q: V3, b: Ball, f: Frame, s: Tray) => q.y < s.h && q.y > s.floor && Math.abs(q.x) < s.w && Math.abs(q.z) < s.d && calm(b, f, s.h - q.y);
const edge = (part: string, q: V3, s: Tray) => (part !== "side" ? part : q.y > s.h ? "rim" : Math.abs(q.x) < s.w && Math.abs(q.z) < s.d ? "inside" : "outside");
const tray = (f: Frame, id: string, q: Tray, sf: SurfaceId, on: SurfaceId) => { const m = q.h / 2, t = 0.04; return [box(f, id, "floor", on, [0, q.floor / 2, 0], [q.w, q.floor / 2, q.d]), box(f, id, "side", sf, [q.w - t, m, 0], [t, m, q.d]), box(f, id, "side", sf, [-q.w + t, m, 0], [t, m, q.d]), box(f, id, "side", sf, [0, m, q.d - t], [q.w, m, t]), box(f, id, "side", sf, [0, m, -q.d + t], [q.w, m, t])]; };

/**
 * Water a ball can skim on. Fast and flat, it is pushed up again the way a stone is; slow or steep, it goes in and floats.
 * Nothing is decided: the push comes from how fast it goes and how deep it is.
 */
export class Lake extends ToyBody {
  /** seconds since it last touched water, where, and how hard */ since = -1; x = 0; y = 0; z = 0; hard = 0; /** how often it has skimmed */ skims = 0; private wet = false; private flat = 0;
  constructor() { super("lake", "lake"); }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  ball(dt: number, s: Sim) {
    if (s.phase !== "fly") return; const { p, v } = s.ball, w = water(p.x, p.z), d = w === null ? 0 : w + BALL_R - p.y; if (d <= 0 || d > 0.8) { if (this.wet) { this.wet = false; if (v.y > 0.6 && d <= 0) { this.skims++; s.tell({ e: "hit", t: s.air, toy: "lake", part: "skim", surf: "water", speed: v.y, at: { ...p }, n: v3(0, 1, 0), bounce: true }); } } return; }
    const h = Math.hypot(v.x, v.z); if (!this.wet) { this.wet = true; this.flat = clamp(1.25 - Math.max(0, -v.y) / (h * 0.42 + 0.01), 0, 1) * clamp((h - 4) / 4, 0, 1); this.hard = Math.min(1, Math.hypot(v.y, h * 0.3) / 12); this.since = 0; this.x = p.x; this.y = w!; this.z = p.z; if (this.hard > 0.05) s.tell({ e: "does", t: s.air, toy: "lake", what: "splash", at: { ...p } }); }
    const k = Math.min(1.5, d / BALL_R), up = 2.8 * h * h * k * this.flat, drag = (0.55 * h * k + 0.3) * dt; v.y += up * dt; v.y *= 1 - Math.min(0.5, 3 * dt * k); v.x *= 1 - Math.min(0.5, drag); v.z *= 1 - Math.min(0.5, drag);
  }
}
/** The water in the flume takes the ball along: it is pulled up to the speed of the stream, and the stream runs down the middle. */
export class Flume extends ToyBody {
  /** the ball is in the stream */ in = false; /** seconds since it went in */ since = -1;
  constructor() { super("stream", "stream"); }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  ball(dt: number, s: Sim) {
    const f = S.flume, a = f.yaw * DEG, fx = Math.sin(a), fz = -Math.cos(a), { p, v } = s.ball, dx = p.x - f.at[0], dz = p.z - f.at[2], along = dx * fx + dz * fz, q = -dx * fz + dz * fx, L = f.line; if (along < 0 || along > L[L.length - 1][0] || Math.abs(q) > f.w) { this.in = false; return; }
    let i = 0; while (i < L.length - 2 && along > L[i + 1][0]) i++; const [s0, y0] = L[i], [s1, y1] = L[i + 1], g = (y1 - y0) / (s1 - s0), n = Math.sqrt(1 + g * g), up = (p.y - y0 - (along - s0) * g) / n; if (up > BALL_R + 0.8 || up < -0.5) { this.in = false; return; }
    if (!this.in) { this.in = true; if (this.since < 0) { this.since = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "in", at: { ...p } }); } }
    const V = f.v0 + (f.v1 - f.v0) * clamp(along / 40, 0, 1), k = 5 * dt, c = 2.5 * dt, side = -fz * v.x + fx * v.z, push = (-2.2 * q - 2.6 * side) * dt; v.x += ((fx / n) * V - v.x) * k - fz * push; v.z += ((fz / n) * V - v.z) * k + fx * push; v.y += ((g / n) * V - v.y) * c;
  }
}

export class Tub extends ToyBody {
  readonly f: Frame; readonly q: Tray; /** seconds since it was hit */ since = -1; hard = 0;
  constructor(id: string, at: V3, yaw: number, readonly as: TubAs) {
    super(id, "tub"); const t = S.tower, h = S.power.hatch; this.q = as === "roof" ? { w: t.w - t.wall, d: t.d - t.wall, h: t.lip, floor: 0.14 } : as === "hatch" ? { w: h[2], d: h[3], h: h[4], floor: 0.05 } : Z[as]; this.f = frame(at, yawMat(yaw * DEG)); this.deck = this.f; this.sags = true;
    this.parts = as === "roof" ? [box(this.f, id, "floor", "seat", [0, 0.07, 0], [this.q.w, 0.07, this.q.d])] : as === "hatch" ? [] : tray(this.f, id, this.q, as === "boat" ? "wood" : "steel", as === "boat" ? "seat" : "soil");
  }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev) { if (e.e === "hit" && e.toy === this.id && (this.since < 0 || this.since > 0.3)) { this.since = 0; this.hard = Math.min(1, e.speed / 14); } }
  ball(dt: number, s: Sim) { if (s.phase !== "in" || s.level.target !== this.id || s.ball.p.y - this.f.p.y > this.q.floor + 0.2) return; const q = toLocal(this.f, s.ball.p), o = rot(this.f.m, v3(q.x, 0, q.z)); slopes(s.ball, this.f.v, o.x, o.z, dt); }
  partOf(part: string, b: V3) { return edge(part, toLocal(this.f, b), this.q); }
  mouth() { const { w, d, h } = this.q; return { p: v3(this.f.p.x, this.f.p.y + h, this.f.p.z), r: Math.min(w, d), n: Y, box: [w, d] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return this.as === "hatch" ? q.y < this.q.h - 0.4 && Math.abs(q.x) < this.q.w && Math.abs(q.z) < this.q.d : inTray(q, b, this.f, this.q); }
}

export class Polo extends ToyBody {
  readonly f: Frame; /** seconds since the net was hit, and where */ since = -1; px = 0; py = 0;
  constructor(id: string, at: V3, yaw: number) { super(id, "polo"); const { w, h, deep, r } = Z.polo, x = w / 2, f = (this.f = frame(at, yawMat(yaw * DEG))); this.parts = [rod(f, id, "rim", "rubber", [-x, 0, 0], [-x, h, 0], r), rod(f, id, "rim", "rubber", [x, 0, 0], [x, h, 0], r), rod(f, id, "rim", "rubber", [-x, h, 0], [x, h, 0], r), box(f, id, "net", "net", [0, h / 2, -deep], [x, h / 2, 0.05]), box(f, id, "net", "net", [-x - 0.05, h / 2, -deep / 2], [0.04, h / 2, deep / 2]), box(f, id, "net", "net", [x + 0.05, h / 2, -deep / 2], [0.04, h / 2, deep / 2]), box(f, id, "net", "net", [0, h + 0.02, -deep / 2], [x, 0.03, deep / 2])]; }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev) { if (e.e === "hit" && e.toy === this.id && this.since < 0) { const q = toLocal(this.f, e.at); this.since = 0; this.px = q.x; this.py = q.y; } }
  mouth() { const { w, h } = Z.polo; return { p: v3(this.f.p.x, this.f.p.y + h / 2, this.f.p.z), r: h / 2, n: rot(this.f.m, Fz), box: [w / 2, h / 2] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p), { w, h, deep } = Z.polo; return q.z < -BALL_R * 0.95 && q.z > -deep && Math.abs(q.x) < w / 2 && q.y < h; }
}

/** Open to the front (its own z, which looks down the valley). */
export class Gallery extends ToyBody {
  readonly f: Frame; /** seconds since the ball went in: the lights come on */ since = -1;
  constructor(id: string, deg: number, y: number) {
    super(id, "gallery"); const A = S.arch, { w, d, h, out } = Z.gallery, r = A.down + (A.base - A.down) * ((A.crest - y) / (A.crest - A.foot)) - out, f = (this.f = frame(v3(Math.sin(deg * DEG) * r, y, A.z + Math.cos(deg * DEG) * r), yawMat((deg + 180) * DEG)));
    this.parts = [box(f, id, "floor", "deck", [0, -0.2, -d / 2], [w, 0.2, d / 2]), box(f, id, "roof", "slab", [0, h + 0.2, -d / 2], [w, 0.2, d / 2]), box(f, id, "back", "cloth", [0, h / 2, -d + 0.1], [w, h / 2, 0.1]), box(f, id, "side", "slab", [w + 0.15, h / 2, -d / 2], [0.15, h / 2, d / 2]), box(f, id, "side", "slab", [-w - 0.15, h / 2, -d / 2], [0.15, h / 2, d / 2]), rod(f, id, "rail", "steel", [-w, 0.55, 0], [w, 0.55, 0], 0.05)];
  }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev) { if (e.e === "in" && e.toy === this.id) this.since = 0; }
  partOf(part: string, b: V3) { const q = toLocal(this.f, b); return part === "rail" || q.z > -BALL_R ? "rim" : q.y < Z.gallery.h && Math.abs(q.x) < Z.gallery.w ? "inside" : "rim"; }
  mouth() { const { w, h } = Z.gallery; return { p: v3(this.f.p.x, this.f.p.y + h / 2, this.f.p.z), r: h / 2, n: rot(this.f.m, Fz), box: [w, h / 2] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p), { w, d, h } = Z.gallery; return q.z < -0.2 && q.z > -d && Math.abs(q.x) < w && q.y > 0 && q.y < h; }
}

export class Cushion extends ToyBody {
  /** seconds since it was last hit, how hard, and where */ since = -1; hard = 0; dx = 0; dz = 0;
  constructor(id: string, readonly at: V3) { super(id, "cushion"); const { r, h } = Z.cushion, f = frame(at); this.parts = [collider(f, { k: "turned", pts: [0, h - 0.04, r - 0.3, h - 0.04], th: 0.04 }, id, "skin", "canvas"), collider(f, { k: "turned", pts: [r - 0.35, h - 0.35, r - 0.35, 0.3], th: 0.35 }, id, "edge", "rubber")]; }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev, s: Sim) { if (e.e === "hit" && e.toy === this.id && e.part === "skin" && (this.since < 0 || this.since > 0.25)) { this.since = 0; this.hard = Math.min(1, e.speed / 24); this.dx = e.at.x - this.at.x; this.dz = e.at.z - this.at.z; s.tell({ e: "does", t: s.air, toy: this.id, what: "boing", at: { ...e.at } }); } }
}

export class Cradle extends ToyBody {
  readonly f: Frame; t = 0; private told = false; readonly q: Tray & { eye: number }; /** caught one: it comes to its waiting place, half way, and hangs there for the next kick */ private home: { u: number; p: V3; v: V3 } | null = null;
  constructor(id: string, readonly from: V3, readonly to: V3, private secs: number, private swing: boolean, readonly as: "gondola" | "chopper") {
    super(id, "cradle"); this.clock = this.sags = true; const q = (this.q = Z[as]), f = (this.f = frame({ ...from })); this.deck = f; this.parts = tray(f, id, q, "net", "seat");
    if (as === "chopper") for (const a of [-1, 1]) for (const b of [-1, 1]) this.parts.push(rod(f, id, "rope", "cloth", [a * (q.w - 0.05), q.h, b * (q.d - 0.05)], [0, q.eye, 0], 0.014)); else for (const a of [-1, 1]) this.parts.push(rod(f, id, "arm", "steel", [a * q.w, q.h, 0], [0, q.eye, 0], 0.04));
    this.place();
  }
  private place() {
    const H = this.home; if (H) { const L = 1.7, u = Math.min(1, H.u / L), a = 2 * u ** 3 - 3 * u * u + 1, b = (u ** 3 - 2 * u * u + u) * L, da = (6 * u * u - 6 * u) / L, db = 3 * u * u - 4 * u + 1, { p, v } = this.f; for (const k of ["x", "y", "z"] as const) { const m = (this.from[k] + this.to[k]) / 2; p[k] = m + (H.p[k] - m) * a + H.v[k] * b; v[k] = (H.p[k] - m) * da + H.v[k] * db; } return; }
    const T = this.secs, x = this.t / T, c = clamp(x, 0, 1), k = this.swing ? 0.5 - 0.5 * Math.cos(x * 2 * Math.PI) : c * c * (3 - 2 * c), v = this.swing ? (Math.PI / T) * Math.sin(x * 2 * Math.PI) : (6 * c * (1 - c)) / T, { p, v: V } = this.f, A = this.from, B = this.to;
    p.x = A.x + (B.x - A.x) * k; p.y = A.y + (B.y - A.y) * k; p.z = A.z + (B.z - A.z) * k; V.x = (B.x - A.x) * v; V.y = (B.y - A.y) * v; V.z = (B.z - A.z) * v;
  }
  ball(dt: number, s: Sim) { if (s.phase === "in" && s.level.target === this.id && s.ball.p.y - this.f.p.y < 0.45) slopes(s.ball, this.f.v, s.ball.p.x - this.f.p.x, s.ball.p.z - this.f.p.z, dt); }
  hear(e: Ev) { if (e.e === "in" && e.toy === this.id && this.swing && !this.home) this.home = { u: 0, p: { ...this.f.p }, v: { ...this.f.v } }; }
  step(dt: number, s: Sim) { this.t += dt; if (this.home) this.home.u += dt; this.place(); if (!this.told && s.phase === "fly") { this.told = true; const { v } = this.f; if (s.ride === this && Math.hypot(v.x, v.y, v.z) > 0.5) s.tell({ e: "does", t: 0, toy: this.id, what: "moving", at: { ...this.f.p } }); } }
  partOf(part: string, b: V3) { return edge(part, toLocal(this.f, b), this.q); }
  mouth() { const { w, d, h } = this.q, p = this.f.p; return { p: v3(p.x, p.y + h, p.z), r: Math.min(w, d), n: Y, box: [w, d] as [number, number], u: X }; }
  holds(b: Ball) { return inTray(toLocal(this.f, b.p), b, this.f, this.q); }
}

export class Ring extends ToyBody {
  readonly f: Frame; /** seconds since the ball landed in it */ since = -1;
  constructor(id: string, readonly at: V3) { super(id, "lifering"); const { r, tube } = Z.ring, f = (this.f = frame(at)); this.parts = [collider(f, { k: "turned", pts: [r, tube * 0.6], th: tube }, id, "rim", "rubber")]; }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev) { if (e.e === "in" && e.toy === this.id) this.since = 0; }
  mouth() { const { r, tube } = Z.ring; return { p: v3(this.at.x, this.at.y + tube, this.at.z), r: r - tube, n: Y }; }
  holds(b: Ball) { const { r, tube } = Z.ring; return Math.hypot(b.p.x - this.at.x, b.p.z - this.at.z) < r - tube && b.p.y < this.at.y + BALL_R * 2; }
}

export class Duck extends ToyBody {
  readonly f: Frame; /** how far round it is, and how fast it still goes (it stops when it has the ball) */ turn = 0; private rate = 1; /** seconds since the ball was in, and since it was last knocked */ since = -1; bonk = -1;
  constructor(id: string, readonly at: V3, readonly round: number, private secs: number, start = 0) {
    super(id, "duck"); this.clock = true; this.turn = start; const q = Z.duck, f = (this.f = frame({ ...at }));
    this.parts = [collider(f, { k: "turned", pts: [q.r, q.tube * 0.45], th: q.tube }, id, "rim", "rubber"), rod(f, id, "head", "rubber", [0, 1.5, -q.r - 0.2], [0, 3.4, -q.r - 0.5], 1.15), rod(f, id, "head", "rubber", [-0.02, q.head[1], q.head[2]], [0.02, q.head[1], q.head[2]], q.head[3]), rod(f, id, "head", "rubber", [0, q.head[1] - 0.35, q.head[2] - 1.9], [0, q.head[1] - 0.35, q.head[2] - 2.7], 0.5), rod(f, id, "tail", "rubber", [0, 1.4, q.r + 0.5], [0, 2.5, q.r + 1.7], 0.6)]; this.place();
  }
  private place() { const { f, turn: a } = this, w = (this.rate * 2 * Math.PI) / this.secs, c = Math.cos(a), s = Math.sin(a); f.p.x = this.at.x + c * this.round; f.p.z = this.at.z + s * this.round; f.v.x = -s * this.round * w; f.v.z = c * this.round * w; f.w.y = -w; f.m = yawMat(this.yaw); }
  /** Its beak points where it is going. */
  get yaw() { return -this.turn - Math.PI; }
  step(dt: number) { if (this.since >= 0) { this.since += dt; this.rate *= Math.exp(-dt * 1.1); } if (this.bonk >= 0) this.bonk += dt; this.turn += (this.rate * 2 * Math.PI * dt) / this.secs; this.place(); }
  hear(e: Ev, s: Sim) { if (e.e === "in" && e.toy === this.id) { this.since = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "quack", at: { ...this.f.p } }); } else if (e.e === "hit" && e.toy === this.id && (this.bonk < 0 || this.bonk > 0.5)) { this.bonk = 0; if (e.part === "head") s.tell({ e: "does", t: s.air, toy: this.id, what: "bonk", at: { ...e.at } }); } }
  mouth() { const { r, tube } = Z.duck, p = this.f.p; return { p: v3(p.x, p.y + tube * 1.4, p.z), r: r - tube, n: Y }; }
  holds(b: Ball) { const { r, tube } = Z.duck, p = this.f.p; return Math.hypot(b.p.x - p.x, b.p.z - p.z) < r - tube * 0.9 && b.p.y < p.y + tube * 0.9; }
}

export class Tollbar extends ToyBody {
  readonly f: Frame; readonly arm: Frame; t = 0; /** how far up the arm is, degrees */ up = 0; private side = 0; private base;
  constructor(id: string, at: V3, yaw: number, readonly long: number, private secs: number) {
    super(id, "tollbar"); this.clock = true; this.base = yawMat(yaw * DEG); this.f = frame(at, this.base); this.arm = frame(v3(at.x, at.y + Z.toll.h, at.z), this.base); this.parts = [box(this.f, id, "post", "steel", [0, 0.62, 0], [0.26, 0.62, 0.3]), rod(this.arm, id, "arm", "wood", [0.3, 0, 0], [long, 0, 0], 0.07)]; this.place(0);
  }
  private place(dt: number) { const x = (this.t / this.secs) % 1, k = clamp((Math.abs(x * 2 - 1) - 0.2) / 0.5, 0, 1), up = 78 * (1 - k * k * (3 - 2 * k)), was = this.up; this.up = up; const w = dt ? ((up - was) * DEG) / dt : 0, ax = rot(this.base, Fz); this.arm.m = matMul(this.base, axisMat(Fz, up * DEG)); this.arm.w.x = ax.x * w; this.arm.w.y = ax.y * w; this.arm.w.z = ax.z * w; }
  /** Says which way the ball went past it. */
  ball(dt: number, s: Sim) { if (s.phase !== "fly") return; const q = toLocal(this.f, s.ball.p), n = Math.sign(q.z); if (this.side && n !== this.side && q.x > 0 && q.x < this.long + 1) { const c = Math.cos(this.up * DEG), h = Z.toll.h + (q.x * Math.sin(this.up * DEG)) / Math.max(0.1, c); s.tell({ e: "does", t: s.air, toy: this.id, what: q.x < this.long * c && q.y > h ? "over" : "under", at: { ...s.ball.p } }); } this.side = n; }
  step(dt: number) { this.t += dt; this.place(dt); }
}

export class Tank extends ToyBody {
  readonly f: Frame; /** seconds since the splash, and where */ since = -1; dx = 0; dz = 0;
  constructor(id: string, readonly at: V3) { super(id, "tank"); const { r, h, full } = Z.tank, f = (this.f = frame(at)); this.parts = [collider(f, { k: "turned", pts: [r, 0, r, h], th: 0.12 }, id, "side", "steel"), collider(f, { k: "turned", pts: [0, full - 0.2, r, full - 0.2], th: 0.1 }, id, "water", "water")]; }
  step(dt: number) { if (this.since >= 0) this.since += dt; }
  hear(e: Ev, s: Sim) { if (this.since < 0 && e.e === "hit" && e.toy === this.id && e.part === "water") { this.since = 0; this.dx = e.at.x - this.at.x; this.dz = e.at.z - this.at.z; s.tell({ e: "does", t: s.air, toy: this.id, what: "splash", at: { ...e.at } }); } }
  partOf(part: string, b: V3) { const q = toLocal(this.f, b); return part === "water" ? part : q.y > Z.tank.h ? "rim" : Math.hypot(q.x, q.z) < Z.tank.r ? "inside" : "outside"; }
  mouth() { const { r, h } = Z.tank; return { p: v3(this.at.x, this.at.y + h, this.at.z), r: r - 0.1, n: Y }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return Math.hypot(q.x, q.z) < Z.tank.r && q.y < Z.tank.full + 0.4 && q.y > 0; }
}

/** Down through the ring. The net holds it up a little, pulls it to the middle, and lets it drop out below. */
export class BigHoop extends ToyBody {
  readonly f: Frame; /** seconds since it went through (−1 = not yet), and where the ball is in the net (0..1 down, sideways) */ since = -1; low = 0; qx = 0; qz = 0; /** seconds since the board was hit */ shook = -1;
  constructor(id: string, at: V3, yaw: number) { super(id, "damhoop"); this.keeps = false; const { r, tube, gap, board, low } = Z.hoop, f = (this.f = frame(at, yawMat(yaw * DEG))); this.parts = [collider(f, { k: "turned", pts: [r, 0], th: tube }, id, "rim", "steel"), box(f, id, "board", "glass", [0, board[1] - low, -r - gap], [board[0], board[1], 0.14]), box(f, id, "arm", "steel", [0, -0.3, -r - gap / 2], [0.7, 0.22, gap / 2]), rod(f, id, "pole", "steel", [0, -1, -r - gap - 1.6], [0, -Z.hoop.h, -r - gap - 1.6], 0.42)]; }
  step(dt: number) { if (this.since >= 0) this.since += dt; if (this.shook >= 0) this.shook += dt; }
  hear(e: Ev, s: Sim) { if (e.e === "hit" && e.toy === this.id && e.part !== "pole") this.shook = 0; if (e.e === "in" && e.toy === this.id) { this.since = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "gates", at: { ...this.f.p } }); } }
  ball(dt: number, s: Sim) {
    const q = toLocal(this.f, s.ball.p), { r, net } = Z.hoop, k = -q.y / net; this.low = clamp(k, 0, 1.2); this.qx = q.x; this.qz = q.z; if (k < 0 || k > 1 || s.phase !== "in") return; const wide = r * (1 - 0.5 * k) - BALL_R, a = Math.hypot(q.x, q.z), v = s.ball.v, slow = (4.5 * k) * dt; v.x *= 1 - slow; v.z *= 1 - slow; v.y *= 1 - (v.y < -7 ? slow * 1.4 : 0);
    if (a > wide && a < r + 1.5) { const n = rot(this.f.m, v3(-q.x / a, 0, -q.z / a)), out = -(v.x * n.x + v.z * n.z), p = ((a - wide) * 160 + Math.max(0, out) * 14) * dt; v.x += n.x * p; v.z += n.z * p; }
  }
  mouth() { return { p: { ...this.f.p }, r: Z.hoop.r, n: Y }; }
  holds(b: Ball) { if (this.since >= 0) return true; const q = toLocal(this.f, b.p); return b.v.y < 0 && q.y < -BALL_R * 1.5 && q.y > -1.2 && Math.hypot(q.x, q.z) < Z.hoop.r - 0.05; }
}

export const DAM_MAKERS: Makers = {
  tub: (t) => new Tub(t.id, t.as === "hatch" ? v3(S.power.hatch[0], S.power.y - S.power.hatch[4], S.power.hatch[1]) : t.as === "roof" ? v3(S.tower.x, S.tower.y, S.tower.z) : P(t.at), t.yaw, t.as), polo: (t) => new Polo(t.id, P(t.at), t.yaw), gallery: (t) => new Gallery(t.id, t.deg, t.y), cushion: (t) => new Cushion(t.id, P(t.at)),
  cradle: (t) => new Cradle(t.id, P(t.from), P(t.to), t.secs, !!t.swing, t.as), lifering: (t) => new Ring(t.id, P(t.at)), tank: (t) => new Tank(t.id, P(t.at)), duck: (t) => new Duck(t.id, P(t.at), t.round, t.secs, t.start), tollbar: (t) => new Tollbar(t.id, P(t.at), t.yaw, t.long, t.secs), damhoop: (t) => new BigHoop(t.id, P(t.at), t.yaw),
};
