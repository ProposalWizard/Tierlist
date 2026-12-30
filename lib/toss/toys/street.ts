/** The Street's own toys. Sizes are in street.json, which the shapes were modelled from. */
import { BALL_R, G } from "../../star/play3d/constants";
import { collider, type Frame, frame, toLocal, toWorld } from "../shapes";
import type { Ball, Sim } from "../sim";
import { slopes, ToyBody } from "../toybody";
import type { Makers } from "../toys";
import type { Ev, P3 } from "../types";
import { axisMat, clamp, copy, DEG, IDENT, matMul, rot, type V3, v3, yawMat } from "../vec";
import S from "../sets/street.json";
import Z from "./street.json";

declare module "../types" {
  interface ToyKinds {
    /** Builder's skip: the big friendly target. */
    skip: { at: P3; yaw: number };
    /** A car asleep under its cover: the roof throws the ball back up and sets the alarm off. */
    car: { at: P3; yaw: number };
    /** Plastic crate: the fussy target. */
    crate: { at: P3; yaw: number };
    /** The shop's awning (always there; it is a trampoline on a slope). */
    awning: object;
    /** Open-top bus. Goes `from` → `to` in `secs`: round and round, or once and stops there (`once`). */
    bus: { from: P3; to: P3; secs: number; start?: number; once?: boolean };
    /** Van: the back doors stay shut until it hears `opens` do something. */
    van: { at: P3; yaw: number; opens?: string };
    /** Ladder against a wall: a knock on its foot and it goes over sideways, `falls` = which way along z. */
    ladder: { at: P3; yaw: number; falls: 1 | -1 };
    /** Gate across the pavement, held shut until it hears `opens`. */
    gate: { at: P3; yaw: number; w: number; opens: string };
    /** A lamp post that answers when you hit its lantern: the whole street lights up. */
    lamp: { post: number };
    /** Satellite dish: a bowl that throws the ball back at the sky. */
    dish: { at: P3; yaw: number; tilt: number; r: number };
  }
}
export const STREET_TOYS = Z;
const P = (a: P3): V3 => v3(a[0], a[1], a[2]), Y = v3(0, 1, 0), X = v3(1, 0, 0);
const slow = (b: Ball, f: Frame, below: number) => { const x = b.v.x - f.v.x, y = b.v.y - f.v.y, z = b.v.z - f.v.z; return (x * x + y * y + z * z) / 2 < G * (below + BALL_R * 0.5); };
const box = (f: Frame, id: string, part: string, surf: Parameters<typeof collider>[4], c: [number, number, number], h: [number, number, number]) => collider(f, { k: "box", c: v3(...c), h: v3(...h) }, id, part, surf);
/** 0 → 1, softly, `d` seconds long. */
const ease = (t: number, d: number) => { const k = clamp(t / d, 0, 1); return k * k * (3 - 2 * k); };

/** An open box you drop the ball into. */
class Tub extends ToyBody {
  f: Frame;
  constructor(id: string, kind: "skip" | "crate", at: V3, yaw: number, private w: number, private d: number, private low: number, private h: number, private floor: number) {
    super(id, kind); const f = (this.f = frame(at, yawMat(yaw * DEG))), sf = kind === "skip" ? "steel" : "plastic", tilt = Math.atan2(d - low, h), t = 0.02, L = h / 2 / Math.cos(tilt);
    const end = (s: 1 | -1) => collider(frame(toWorld(f, v3(0, h / 2, (s * (d + low)) / 2)), matMul(f.m, axisMat(X, s * tilt))), { k: "box", c: v3(0, 0, -s * t), h: v3(w, L, t) }, id, "side", sf);
    this.parts = [box(f, id, "side", sf, [w - t, h / 2, 0], [t, h / 2, d]), box(f, id, "side", sf, [-w + t, h / 2, 0], [t, h / 2, d]), end(1), end(-1), box(f, id, "floor", kind === "skip" ? "soil" : "plastic", [0, floor / 2, 0], [w, floor / 2, low]),
      ...([[-w, -d, w, -d], [w, -d, w, d], [w, d, -w, d], [-w, d, -w, -d]] as const).map((e) => collider(f, { k: "rod", a: v3(e[0], h, e[1]), b: v3(e[2], h, e[3]), r: kind === "skip" ? 0.035 : 0.012 }, id, "rim", sf))];
  }
  partOf(part: string, b: V3) { if (part !== "side") return part; return this.within(toLocal(this.f, b)) ? "inside" : "outside"; }
  /** The ends slope: under the overhang is outside. */
  private within(q: V3) { return Math.abs(q.x) < this.w && Math.abs(q.z) < this.d - (1 - q.y / this.h) * (this.d - this.low); }
  mouth() { return { p: v3(this.f.p.x, this.f.p.y + this.h, this.f.p.z), r: Math.min(this.w, this.d), n: Y, box: [this.w, this.d] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return q.y < this.h && q.y > this.floor && this.within(q) && slow(b, this.f, this.h - q.y); }
}

export class Car extends ToyBody {
  f: Frame; /** seconds of alarm so far (0 = asleep), and how far it has sunk on its springs */ loud = 0; dip = 0; private v = 0;
  constructor(id: string, at: V3, yaw: number) {
    super(id, "car"); const f = (this.f = frame(at, yawMat(yaw * DEG))), w = Z.car.w / 2, l = Z.car.l / 2, h = Z.car.h;
    this.parts = [box(f, id, "body", "panel", [0, 0.43, 0], [w, 0.43, l]), box(f, id, "roof", "roof", [0, h - 0.3, 0.12], [w * 0.8, 0.3, l * 0.46])];
  }
  step(dt: number) { if (this.loud > 0) this.loud += dt; this.v += (-420 * this.dip - 9 * this.v) * dt; this.dip += this.v * dt; }
  hear(e: Ev, s: Sim) { if (e.e !== "hit" || e.toy !== this.id) return; if (e.n.y > 0.5) this.v += 0.16 * e.speed; if (!this.loud && e.speed > 1.2) { this.loud = 1e-3; s.tell({ e: "does", t: s.air, toy: this.id, what: "alarm", at: { ...this.f.p, y: 1 } }); } }
}

export class Awning extends ToyBody {
  f: Frame; dip = 0; at = 0; private v = 0;
  constructor(id: string) {
    super(id, "awning"); const a = Z.awning, [z0, z1] = S.shop.awning.z, f = (this.f = frame(v3(-S.road.front, 0, (z0 + z1) / 2), yawMat(90 * DEG))), ang = Math.atan2(a.top - a.low, a.out), L = Math.hypot(a.top - a.low, a.out);
    this.parts = [collider(frame(toWorld(f, v3(0, (a.top + a.low) / 2, a.out / 2)), matMul(f.m, axisMat(X, ang))), { k: "box", c: v3(0, -0.02, 0), h: v3(a.l / 2, 0.02, L / 2) }, id, "cloth", "canvas"),
      collider(f, { k: "rod", a: v3(-a.l / 2, a.low - 0.02, a.out), b: v3(a.l / 2, a.low - 0.02, a.out), r: 0.02 }, id, "bar", "steel")];
  }
  step(dt: number) { this.v += (-900 * this.dip - 11 * this.v) * dt; this.dip += this.v * dt; }
  hear(e: Ev) { if (e.e === "hit" && e.toy === this.id && e.part === "cloth") { this.v += 0.55 * e.speed; this.at = toLocal(this.f, e.at).x; } }
}

export class Bus extends ToyBody {
  f: Frame; gone = 0; private t: number; private d: V3; private len: number; private told = false; /** with you on board it does not start its lap again */ private lap = -1;
  constructor(id: string, private from: V3, to: V3, private secs: number, start: number, readonly once: boolean) {
    super(id, "bus"); this.clock = this.sags = true; const q = Z.bus, w = q.w / 2, l = q.l / 2, dx = to.x - from.x, dz = to.z - from.z; this.len = Math.hypot(dx, dz); this.d = v3(dx / this.len, 0, dz / this.len); this.t = start;
    const f = (this.f = frame({ ...from }, yawMat(Math.atan2(-dx, -dz)))); this.deck = f; const b = (part: string, sf: "panel" | "deck" | "seat", c: [number, number, number], h: [number, number, number]) => box(f, id, part, sf, c, h), m = (q.floor + q.top) / 2, u = (q.top - q.floor) / 2;
    this.parts = [b("body", "panel", [0, 1.3, 0], [w, 1.0, l]), b("floor", "deck", [0, q.floor - 0.03, 0], [w, 0.03, l]), b("side", "panel", [w - 0.03, m, 0], [0.03, u, l]), b("side", "panel", [-w + 0.03, m, 0], [0.03, u, l]), b("side", "panel", [0, m, l - 0.03], [w, u, 0.03]), b("side", "panel", [0, m, -l + 0.03], [w, u, 0.03])];
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = q.seats[0] + i * q.seats[1]; this.parts.push(b("seat", "seat", [s * 0.72, q.floor + 0.4, z], [0.4, 0.05, 0.2]), b("seat", "seat", [s * 0.72, q.floor + 0.64, z + 0.21], [0.4, 0.24, 0.04])); }
    this.place();
  }
  private place() {
    const T = this.secs; let k: number, v: number;
    if (this.once) { const x = clamp(this.t / T, 0, 1), a = 0.3; k = x < 1 - a ? x / (1 - a / 2) : 1 - (1 - x) ** 2 / (2 * a) / (1 - a / 2); v = x >= 1 ? 0 : (x < 1 - a ? 1 : (1 - x) / a) / (1 - a / 2); } // steady, then it brakes for the last third
    else { k = this.lap < 0 ? (((this.t / T) % 1) + 1) % 1 : this.t / T - this.lap; v = 1; }
    const s = k * this.len, sp = (v * this.len) / T; this.gone = s; const { p, v: V } = this.f; p.x = this.from.x + this.d.x * s; p.z = this.from.z + this.d.z * s; p.y = this.from.y; V.x = this.d.x * sp; V.z = this.d.z * sp;
  }
  /** Upstairs slopes to the aisle, and the aisle to the open space at the front. */
  ball(dt: number, s: Sim) { if (s.phase !== "in" || s.level.target !== this.id) return; if (this.lap < 0) this.lap = Math.floor(this.t / this.secs); const q = toLocal(this.f, s.ball.p), aisle = Math.abs(q.x) < 0.2 || q.z < -2.45, D = rot(this.f.m, v3(q.x, 0, aisle ? q.z + 2.7 : 0)); if (q.y < Z.bus.floor + 1.1) slopes(s.ball, this.f.v, D.x, D.z, dt); }
  step(dt: number, s: Sim) { this.t += dt; this.place(); if (!this.told && s.phase === "fly") { this.told = true; if (s.ride === this && Math.hypot(this.f.v.x, this.f.v.z) > 0.5) s.tell({ e: "does", t: 0, toy: this.id, what: "moving", at: { ...this.f.p } }); } }
  partOf(part: string, b: V3) { if (part !== "side") return part; const q = toLocal(this.f, b); return Math.abs(q.x) < Z.bus.w / 2 - 0.03 && Math.abs(q.z) < Z.bus.l / 2 - 0.03 ? "inside" : q.y > Z.bus.top - 0.05 ? "rim" : "outside"; }
  mouth() { const { w, l, top } = Z.bus; return { p: v3(this.f.p.x, top, this.f.p.z), r: w / 2, n: Y, box: [w / 2 - 0.05, l / 2 - 0.05] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return q.y < Z.bus.top - 0.05 && q.y > Z.bus.floor && Math.abs(q.x) < Z.bus.w / 2 && Math.abs(q.z) < Z.bus.l / 2 && (q.y < Z.bus.floor + 0.35 || slow(b, this.f, Z.bus.top - q.y)); }
}

/** Shut, waiting, swinging, open. */
const WAIT = 0.12, SWING = 0.34;
export class Van extends ToyBody {
  f: Frame; doors: [Frame, Frame]; open: number; private since = -1;
  constructor(id: string, at: V3, yaw: number, private opens?: string) {
    super(id, "van"); const q = Z.van, w = q.w / 2, l = q.l / 2, top = q.h - 0.12, f = (this.f = frame(at, yawMat(yaw * DEG))), b = (part: string, sf: "panel" | "deck", c: [number, number, number], h: [number, number, number]) => box(f, id, part, sf, c, h), z0 = -l + 1.6, m = (z0 + l) / 2, hz = (l - z0) / 2;
    this.open = opens ? 0 : 1; this.doors = [frame(), frame()]; const dw = (w - 0.03) / 2, y = (top + q.floor) / 2, dh = (top - q.floor) / 2 + 0.04;
    this.parts = [b("side", "panel", [w - 0.03, (q.h + 0.3) / 2, m], [0.03, (q.h - 0.3) / 2, hz]), b("side", "panel", [-w + 0.03, (q.h + 0.3) / 2, m], [0.03, (q.h - 0.3) / 2, hz]), b("roof", "panel", [0, q.h - 0.05, m], [w * 0.92, 0.07, hz]), b("floor", "deck", [0, q.floor - 0.1, m], [w, 0.1, hz]), b("wall", "deck", [0, 1.4, z0], [w, 0.85, 0.05]),
      b("cab", "panel", [0, 0.7, -l + 0.8], [w * 0.95, 0.45, 0.8]), b("cab", "panel", [0, 1.55, -l + 1.2], [w * 0.95, 0.55, 0.42]), b("bumper", "panel", [0, 0.4, l + 0.05], [w, 0.07, 0.06]),
      ...this.doors.map((d) => collider(d, { k: "box", c: v3(dw, y, 0), h: v3(dw, dh, 0.03) }, id, "door", "panel"))]; this.pose(0);
  }
  private pose(w: number) { const x = Z.van.w / 2 - 0.03, l = Z.van.l / 2, a = this.open * 128 * DEG; this.doors.forEach((d, i) => { const s = i ? -1 : 1; copy(d.p, toWorld(this.f, v3(-s * x, 0, l))); d.m = matMul(this.f.m, yawMat(i ? Math.PI + a : -a)); d.w = v3(0, -s * w, 0); }); }
  step(dt: number, s: Sim) { if (this.since < 0) return; const was = this.open; this.since += dt; this.open = ease(this.since - WAIT, SWING); if (this.open !== was) this.pose(((this.open - was) / dt) * 128 * DEG); if (was < 1 && this.open >= 1) s.tell({ e: "clunk", t: s.air, toy: this.id, surf: "panel", speed: 3, at: { ...this.f.p, y: 1.4 } }); }
  hear(e: Ev, s: Sim) { if (this.since < 0 && this.opens && e.e === "does" && e.toy === this.opens) { this.since = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "open", at: { ...this.f.p, y: 1.4 } }); } }
  mouth() { const q = Z.van, top = q.h - 0.12; return { p: toWorld(this.f, v3(0, (top + q.floor) / 2, q.l / 2)), r: (top - q.floor) / 2, n: rot(this.f.m, v3(0, 0, 1)), box: [q.w / 2 - 0.06, (top - q.floor) / 2] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return this.open > 0.5 && q.z < Z.van.l / 2 - BALL_R && q.z > -1 && Math.abs(q.x) < Z.van.w / 2 && q.y > Z.van.floor && q.y < Z.van.h; }
}

export class Ladder extends ToyBody {
  /** 0 = standing, 1 = on the ground; how fast it is going over. */ a = 0; private w = 0; private going = false; private landed = false; private rest: number;
  constructor(id: string, readonly at: V3, yaw: number, readonly falls: 1 | -1) { super(id, "ladder"); void yaw; this.asleep = true; this.rest = 84 * DEG; }
  cross(_a: V3, p: V3, s: Sim) { if (this.going || Math.hypot(p.x - this.at.x, p.z - this.at.z) > 0.34 || p.y > this.at.y + 1.2) return; this.going = true; this.w = 0.9; const v = s.ball.v; v.x *= 0.86; v.z *= 0.86; s.tell({ e: "hit", t: s.air, toy: this.id, part: "foot", surf: "steel", speed: 4, at: { ...p }, n: v3(0, 0, -this.falls), bounce: true }); s.tell({ e: "topple", t: s.air, toy: this.id }); }
  step(dt: number, s: Sim) {
    if (!this.going || this.landed) return; this.w += 1.5 * (G / Z.ladder.l) * Math.sin(this.a + 0.12) * 1.5 * dt; this.a += this.w * dt;
    if (this.a >= this.rest) { this.a = this.rest; this.landed = true; const at = v3(this.at.x, 0.6, this.at.z + this.falls * Z.ladder.l * 0.8); s.tell({ e: "clunk", t: s.air, toy: this.id, surf: "steel", speed: 5, at }); s.tell({ e: "does", t: s.air, toy: this.id, what: "down", at }); }
  }
}

export class Gate extends ToyBody {
  leaf: Frame; open = 0; private since = -1; private yaw: number;
  constructor(id: string, readonly at: V3, yaw: number, readonly w: number, private opens: string) { super(id, "gate"); this.yaw = yaw * DEG; this.leaf = frame(at, yawMat(this.yaw)); this.parts = [box(this.leaf, id, "leaf", "wood", [w / 2, Z.gate.h / 2 + 0.05, 0], [w / 2, Z.gate.h / 2, 0.03])]; }
  step(dt: number) { if (this.since < 0) return; this.since += dt; const was = this.open; this.open = ease(this.since, 0.38); this.leaf.m = yawMat(this.yaw + this.open * 98 * DEG); this.leaf.w = v3(0, ((this.open - was) / dt) * 98 * DEG, 0); }
  hear(e: Ev, s: Sim) { if (this.since < 0 && e.e === "does" && e.toy === this.opens) { this.since = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "open", at: { ...this.at, y: 1 } }); } }
}

export class Lamp extends ToyBody {
  /** Seconds since it was hit (−1 = not yet). */ lit = -1; private c: V3;
  constructor(id: string, readonly post: number) { super(id, "lamp"); this.keeps = false; const [x, z] = S.lamps[post]; this.c = v3(x, S.lamp.h + S.road.kerb - 0.1, z); }
  step(dt: number) { if (this.lit >= 0) this.lit += dt; }
  hear(e: Ev, s: Sim) { if (this.lit < 0 && e.e === "hit" && e.toy === `lamp${this.post}`) { if (e.part !== "lantern") return; this.lit = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "on", at: { ...this.c } }); } }
  mouth() { return { p: this.c, r: 0.26, n: v3(0, 0, 1) }; }
  holds() { return this.lit >= 0; }
}

export class Dish extends ToyBody {
  f: Frame; hit = -1;
  constructor(id: string, at: V3, yaw: number, tilt: number, private r: number) {
    super(id, "dish"); this.keeps = false; this.f = frame(at, matMul(yawMat(yaw * DEG), axisMat(X, tilt * DEG))); // the bowl opens along its own +y
    const pts: number[] = []; for (let i = 0; i <= 6; i++) { const q = (i / 6) * r; pts.push(q, (q * q) / (r * 2.6)); } this.parts = [collider(this.f, { k: "turned", pts, th: 0.012 }, id, "bowl", "steel")];
  }
  step(dt: number) { if (this.hit >= 0) this.hit += dt; }
  hear(e: Ev, s: Sim) { if (this.hit < 0 && e.e === "hit" && e.toy === this.id) { this.hit = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "ring", at: { ...this.f.p } }); } }
  mouth() { const n = rot(this.f.m, Y); return { p: toWorld(this.f, v3(0, 0.1, 0)), r: this.r, n }; }
  holds() { return this.hit >= 0; }
}

/**
 * The downpipe with a funnel on top: always there. Inside it the ball is on rails, so it comes out
 * of the bottom the same way every time, and whatever it sets off next is the same every time too.
 */
export class Pipe extends ToyBody {
  /** Seconds since it went in (−1 = not yet). */ in = -1; private out = false; private path: V3[]; private laps: number[] = []; private secs = 0; private from = v3();
  /** Which way it leaves: along the pavement towards the sun if something is there to be hit, else out into the road. */
  constructor(private way: V3) {
    super("pipe", "pipe"); const { x, z, top, r } = S.pipe, F = S.road.front, f = frame(), t = 0.012, cx = (x - r + F) / 2, hx = (F - x + r) / 2, y = top - 0.08;
    this.parts = [collider(f, { k: "rod", a: v3(x + 0.04, 0.42, z), b: v3(x + 0.04, top - 0.55, z), r: 0.13 }, "pipe", "pipe", "steel"), box(f, "pipe", "funnel", "steel", [x - r, y, z], [t, 0.09, r + 0.03]), box(f, "pipe", "funnel", "steel", [cx, y, z - r - 0.03], [hx, 0.09, t]), box(f, "pipe", "funnel", "steel", [cx, y, z + r + 0.03], [hx, 0.09, t]), box(f, "pipe", "funnel", "steel", [cx, top - 0.42, z], [hx, 0.1, r])];
    this.path = [v3(x + 0.03, top - 0.3, z), v3(x + 0.05, top - 0.8, z), v3(x + 0.05, 1.6, z), v3(x + 0.05, 0.6, z), v3(x + 0.02, 0.33, z), v3(x - 0.14, 0.26, z)];
    let v = 1.2; for (let i = 1; i < this.path.length; i++) { const a = this.path[i - 1], b = this.path[i], L = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); v = Math.min(5.5, Math.sqrt(v * v + 2 * 5.5 * Math.max(0, a.y - b.y))); this.laps.push((this.secs += L / v)); }
  }
  ball(dt: number, s: Sim) {
    const { p, v, w } = s.ball, { x, z, top, r } = S.pipe;
    if (this.in < 0) { if (p.y > top - 0.02 || p.y < top - 0.3 || Math.abs(p.z - z) > r + 0.02 || p.x < x - r - 0.02) return; this.in = 0; this.asleep = true; this.from = { ...p }; s.tell({ e: "does", t: s.air, toy: "pipe", what: "in", at: { ...p } }); }
    if (this.out) { if (this.in < this.secs + 0.6) this.in += dt; return; } this.in += dt;
    if (this.in >= this.secs) { this.out = true; copy(p, this.path[this.path.length - 1]); copy(v, this.way); w.x = this.way.z / BALL_R; w.y = 0; w.z = -this.way.x / BALL_R; s.tell({ e: "does", t: s.air, toy: "pipe", what: "out", at: { ...p } }); return; }
    let i = 0; while (this.laps[i] < this.in) i++; const t0 = i ? this.laps[i - 1] : 0, k = (this.in - t0) / (this.laps[i] - t0), a = i ? this.path[i] : this.from, b = this.path[i + 1], d = this.laps[i] - t0;
    p.x = a.x + (b.x - a.x) * k; p.y = a.y + (b.y - a.y) * k; p.z = a.z + (b.z - a.z) * k; v.x = (b.x - a.x) / d; v.y = (b.y - a.y) / d; v.z = (b.z - a.z) / d;
  }
  mouth() { return { p: v3(S.pipe.x + 0.02, S.pipe.top, S.pipe.z), r: S.pipe.r, n: Y }; }
}

/** The bedroom window, thrown open. */
export class Bedroom extends ToyBody {
  /** Seconds since somebody woke up (−1 = asleep). */ lit = -1;
  constructor() { super("bedroom", "bedroom"); }
  step(dt: number) { if (this.lit >= 0) this.lit += dt; }
  hear(e: Ev, s: Sim) { if (e.e === "in" && e.toy === this.id && this.lit < 0) { this.lit = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "light", at: this.mouth().p }); } }
  mouth() { const { z, y } = S.bedroom; return { p: v3(S.road.front + 0.05, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2), r: (z[1] - z[0]) / 2, n: v3(-1, 0, 0), box: [(z[1] - z[0]) / 2, (y[1] - y[0]) / 2] as [number, number], u: v3(0, 0, 1) }; }
  holds(b: Ball) { const { z, y } = S.bedroom; return b.p.x > S.road.front + 0.24 && b.p.y > y[0] - 1 && b.p.y < y[1] + 1 && b.p.z > z[0] - 1.2 && b.p.z < z[1] + 1.2; }
}

export const STREET_MAKERS: Makers = {
  skip: (t) => new Tub(t.id, "skip", P(t.at), t.yaw, Z.skip.w / 2, Z.skip.d / 2, Z.skip.bd / 2, Z.skip.h, 0.3),
  crate: (t) => new Tub(t.id, "crate", P(t.at), t.yaw, Z.crate.w / 2, Z.crate.d / 2, Z.crate.d / 2, Z.crate.h, 0.03),
  car: (t) => new Car(t.id, P(t.at), t.yaw), awning: (t) => new Awning(t.id), bus: (t) => new Bus(t.id, P(t.from), P(t.to), t.secs, t.start ?? 0, !!t.once), van: (t) => new Van(t.id, P(t.at), t.yaw, t.opens),
  ladder: (t) => new Ladder(t.id, P(t.at), t.yaw, t.falls), gate: (t) => new Gate(t.id, P(t.at), t.yaw, t.w, t.opens), lamp: (t) => new Lamp(t.id, t.post), dish: (t) => new Dish(t.id, P(t.at), t.yaw, t.tilt, t.r),
};
void IDENT;
