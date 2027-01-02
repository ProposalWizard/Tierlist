/**
 * The School Playground's own toys. Same rules as the shared ones (lib/toss/toys.ts): everything
 * runs on the level's clock and on what it hears, never on chance, so the same kick always sets
 * off the same run. Weights are counted in footballs.
 */
import { BALL_R, G } from "../../star/play3d/constants";
import { type Collider, collider, type Frame, frame, type Giver, toLocal, toWorld } from "../shapes";
import type { Ball, Sim } from "../sim";
import { slopes, ToyBody } from "../toybody";
import type { Ev, P3 } from "../types";
import type { Makers } from "../toys";
import { axisMat, clamp, copy, cross, DEG, dot, matMul, norm, rot, sub, v3, type V3, yawMat } from "../vec";
import Z from "./playground.sizes.json";

export const SIZES = Z;
declare module "../types" {
  interface ToyKinds {
    /** Basketball hoop on a post. Its ring faces +z, turned by yaw. `h`: how high the ring is. `wall`: no post. */
    hoop: { at: P3; yaw: number; h: number; wall?: true; /** how many times the real thing */ k?: number };
    /** A sprung seesaw frozen to the ground at one end. Land in the low seat: the ice cracks and it throws the ball along +x (turned by yaw). */
    seesaw: { at: P3; yaw: number; speed: number };
    /** A roundabout that never stops. `secs`: one turn (minus = the other way). `tub`: a tub rides on its edge. */
    carousel: { at: P3; secs: number; tub?: number };
    /** A swing. `deg`, `secs`: how far and how long there and back. */
    swing: { at: P3; yaw: number; deg: number; secs: number; start?: number };
    /** A space hopper: the ball flies off it. */
    hopper: { at: P3 };
    /** The school bell. When it rings, the doors open and the lights come on. */
    bell: { at: P3; yaw: number };
    /** The double doors under the flat roof. */
    doors: { open?: true; /** they stay shut whatever the bell does */ stays?: true };
    /** A crash mat, or a drift of frosty leaves: a ball that lands on it stays. */
    mat: { at: P3; yaw: number; w: number; d: number; leaves?: true };
    /** Somebody's old ball, stuck where nobody can reach it. */
    lost: { at: P3 };
    /** Pigeons, minding their own business. */
    pigeons: { spots: P3[] };
    /** The classroom lights. */
    lights: { on?: true };
    /** A hula hoop caught in a tree, or hung up: go through it. */
    ring: { at: P3; yaw: number; swing?: number };
  }
}
const P = (a: P3): V3 => v3(a[0], a[1], a[2]), X = v3(1, 0, 0), Y = v3(0, 1, 0), ZZ = v3(0, 0, 1);
const add = (a: V3, b: V3) => v3(a.x + b.x, a.y + b.y, a.z + b.z), mul = (a: V3, k: number) => v3(a.x * k, a.y * k, a.z * k);

// ------------------------------------------------------------ hoop
export class Hoop extends ToyBody {
  f: Frame; private r: number; private was = 9; private swished = false;
  /** How far the net is pushed, and which way: only for the picture. */
  net = v3(); private nv = v3();
  constructor(id: string, at: V3, yaw: number, h: number, wall: boolean, /** how many times the real thing */ readonly k = 1, kind = "hoop") {
    super(id, kind); const o = Z.hoop, q = { ...o, rim: o.rim * k, wire: o.wire * k, reach: o.reach * k, board: o.board.map((b) => b * k), up: o.up * k, pole: o.pole * k, back: o.back * k }; this.r = q.rim; const m = yawMat(yaw * DEG), top = v3(at.x, at.y + h, at.z); this.f = frame(top, m); const f = this.f, B = q.board, bz = -q.reach;
    this.parts = [
      collider(f, { k: "turned", pts: [q.rim, 0], th: q.wire }, id, "rim", "steel"),
      collider(f, { k: "box", c: v3(0, q.up, bz - B[2]), h: v3(B[0], B[1], B[2]) }, id, "board", "wood"),
      collider(f, { k: "box", c: v3(0, -0.02 * k, (bz - q.rim) / 2), h: v3(0.05 * k, 0.012 * k, (-bz - q.rim) / 2) }, id, "rim", "steel"),
      ...(wall ? [] : [collider(f, { k: "rod", a: v3(0, -h, bz - q.back), b: v3(0, q.up + 0.1 * k, bz - q.back), r: q.pole }, id, "pole", "steel")]),
    ];
  }
  ball(dt: number, s: Sim) {
    const { p, v } = s.ball, q = toLocal(this.f, p), rho = Math.hypot(q.x, q.z), n = Z.hoop.net * this.k;
    // the net: it slows what falls through, and swings after it
    const k = 260, a = this.net, w = this.nv; w.x += (-k * a.x - 9 * w.x) * dt; w.y += (-k * 2 * a.y - 12 * w.y) * dt; w.z += (-k * a.z - 9 * w.z) * dt; a.x += w.x * dt; a.y += w.y * dt; a.z += w.z * dt;
    if (rho < this.r && q.y < 0 && q.y > -n && s.phase !== "ready") {
      const g = Math.max(0, 1 - 7 * dt); if (v.y < 0) { v.x *= g; v.z *= g; if (v.y < -2.6) v.y *= Math.max(0, 1 - 5 * dt); w.x += v.x * 9 * dt; w.y += v.y * 5 * dt; w.z += v.z * 9 * dt; }
      const edge = this.r * (1 + 0.42 * (q.y / n)) - BALL_R * 0.5; if (rho > edge) { const o = rot(this.f.m, v3(q.x / rho, 0, q.z / rho)), out = dot(v, o); if (out > 0) { v.x -= out * o.x * 1.2; v.z -= out * o.z * 1.2; w.x += o.x * out * 0.6; w.z += o.z * out * 0.6; } }
      if (!this.swished && q.y < -0.06 && v.y < 0) { this.swished = true; s.tell({ e: "hit", t: s.air, toy: this.id, part: "net", surf: "net", speed: Math.min(6, -v.y * 1.6), at: { ...p }, n: Y, bounce: false }); }
    }
    this.was = q.y;
  }
  mouth() { return { p: this.f.p, r: this.r, n: Y }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return q.y < -0.03 && q.y > -0.35 * this.k && Math.hypot(q.x, q.z) < this.r && b.v.y < 0; }
}

// ------------------------------------------------------------ the frozen seesaw
/** How long the ball sits in the seat before the ice gives, and how long the throw takes. */
const HOLD = 0.42, THROW = 0.2;
export class Seesaw extends ToyBody {
  f: Frame; private base: V3; private yaw: number; angle: number; private speed: number; private w = 0;
  /** 0 frozen, 1 ball in the seat, 2 throwing, 3 done */
  stage = 0; private at = 0;
  constructor(id: string, at: V3, yaw: number, speed: number) {
    super(id, "seesaw"); const q = Z.seesaw; this.base = v3(at.x, at.y + q.pivot, at.z); this.yaw = yaw * DEG; this.speed = speed; this.angle = -q.low * DEG; this.f = frame({ ...this.base }); this.pose();
    const f = this.f, t = q.plank, foot = frame(at, yawMat(this.yaw));
    this.parts = [
      collider(f, { k: "box", c: v3(0, 0, 0), h: v3(q.half, t, 0.13) }, id, "plank", "wood"),
      // the low seat is a shallow bowl with a back; the far end has a handle
      collider(f, { k: "box", c: v3(-q.seat, t, 0), h: v3(q.catch, 0.012, q.catch * 0.9) }, id, "seat", "rubber"),
      collider(f, { k: "rod", a: v3(q.seat - 0.22, 0, 0), b: v3(q.seat - 0.22, 0.3, 0), r: 0.018 }, id, "handle", "steel"),
      collider(foot, { k: "rod", a: v3(0, 0.04, 0), b: v3(0, q.pivot - 0.08, 0), r: 0.07 }, id, "foot", "steel"),
    ];
  }
  private pose() { this.f.m = matMul(yawMat(this.yaw), axisMat(ZZ, -this.angle)); this.f.w = rot(yawMat(this.yaw), v3(0, 0, -this.w)); }
  /** Where the middle of the ball sits in the seat. */
  private spot() { return toWorld(this.f, v3(-Z.seesaw.seat, Z.seesaw.plank + 0.012 + BALL_R, 0)); }
  mouth() { return { p: toWorld(this.f, v3(-Z.seesaw.seat, 0.1, 0)), r: Z.seesaw.catch, n: rot(this.f.m, Y) }; }
  holds() { return this.stage > 0; }
  ball(dt: number, s: Sim) {
    const b = s.ball, q = Z.seesaw; if (s.phase === "ready") return;
    if (this.stage === 0) {
      const l = toLocal(this.f, b.p); if (Math.abs(l.x + q.seat) < q.catch && Math.abs(l.z) < q.catch * 0.9 && l.y > 0 && l.y < q.deep + BALL_R + 0.06 && b.v.y < 1) { this.stage = 1; this.at = s.air; s.tell({ e: "does", t: s.air, toy: this.id, what: "sat", at: { ...b.p } }); }
      return;
    }
    if (this.stage === 1) { // the bowl of the seat brings it to the middle
      const g = this.spot(), k = 90, c = 17; b.v.x += ((g.x - b.p.x) * k - c * b.v.x) * dt; b.v.z += ((g.z - b.p.z) * k - c * b.v.z) * dt; b.v.y += ((g.y - b.p.y) * k - c * b.v.y + G) * dt; b.w = mul(b.w, 1 - 8 * dt);
      if (s.air - this.at >= HOLD) { this.stage = 2; this.at = s.air; s.tell({ e: "does", t: s.air, toy: this.id, what: "crack", at: g }); s.tell({ e: "hit", t: s.air, toy: this.id, part: "ice", surf: "glass", speed: 5, at: g, n: Y, bounce: false }); }
      return;
    }
    if (this.stage === 2) {
      const t = s.air - this.at, R = q.seat, end = this.speed / R, go = q.low * DEG + q.high * DEG, T = Math.max(THROW, (2 * go) / end), acc = end / T; // from still to full speed over the whole turn
      this.w = Math.min(end, acc * t); this.angle = Math.min(q.high * DEG, -q.low * DEG + 0.5 * acc * t * t); this.pose(); const g = this.spot(); copy(b.p, g); const r = sub(g, this.base), a = this.f.w; b.v = v3(a.y * r.z - a.z * r.y, a.z * r.x - a.x * r.z, a.x * r.y - a.y * r.x); b.w = v3();
      if (t >= T || this.angle >= q.high * DEG) { this.stage = 3; this.at = s.air; const up = rot(this.f.m, Y); b.v = mul(up, this.speed); s.tell({ e: "does", t: s.air, toy: this.id, what: "throw", at: { ...b.p } }); s.tell({ e: "clunk", t: s.air, toy: this.id, surf: "steel", speed: 3, at: { ...b.p } }); }
    }
  }
  step(dt: number) { // afterwards it rocks to a rest, level
    if (this.stage !== 3) return; this.w += (-this.angle * 60 - this.w * 3.2) * dt; this.angle += this.w * dt; this.pose();
  }
}

// ------------------------------------------------------------ the roundabout
export class Carousel extends ToyBody {
  f: Frame; private c: V3; a = 0; private om: number; private pot: Frame | null = null; private out = 0; private t = 0; readonly tub: number;
  constructor(id: string, at: V3, secs: number, tub: number | undefined) {
    super(id, "carousel"); const q = Z.carousel; this.c = at; this.om = (Math.PI * 2) / secs; this.f = frame({ ...at }); this.f.w = v3(0, this.om, 0); const f = this.f; this.tub = tub ?? -1;
    this.parts = [ // round and round is always the same shape, so the moment you kick does not matter (unless there is a tub)
      collider(f, { k: "turned", pts: [0, q.h, q.r, q.h], th: 0.02 }, id, "deck", "rubber"), collider(f, { k: "turned", pts: [q.r, q.h - 0.02, q.r - 0.04, 0.1], th: 0.015 }, id, "edge", "steel"),
      collider(f, { k: "rod", a: v3(0, 0, 0), b: v3(0, q.top, 0), r: q.post }, id, "post", "steel"),
      collider(f, { k: "turned", pts: [q.rail, q.top - 0.06], th: 0.02 }, id, "rail", "steel"),
    ];
    if (tub !== undefined) {
      this.clock = true; const T = Z.tub, p = (this.pot = frame()); this.a = tub * DEG; this.out = T.out;
      this.parts = this.parts.filter((x) => x.part !== "rail"); this.parts.push(collider(p, { k: "turned", pts: [T.foot, 0, T.top, T.h - 0.02], th: T.th }, id, "side", "plastic"), collider(p, { k: "turned", pts: [0, 0.03, T.foot, 0.03], th: 0.01 }, id, "floor", "leaf"), collider(p, { k: "turned", pts: [T.top, T.h], th: T.th + 0.006 }, id, "rim", "plastic")); this.pose();
    }
  }
  private pose() { this.f.m = yawMat(this.a); const p = this.pot; if (!p) return; const o = rot(this.f.m, v3(this.out, 0, 0)); p.p.x = this.c.x + o.x; p.p.y = this.c.y + Z.carousel.h + 0.02; p.p.z = this.c.z + o.z; p.m = this.f.m; p.v = v3(this.om * o.z, 0, -this.om * o.x); p.w = this.f.w; }
  step(dt: number) { this.t += dt; this.a += this.om * dt; this.pose(); }
  private rode = false;
  ball(dt: number, s: Sim) { // wet rubber: it takes the ball with it
    const { p, v } = s.ball, x = p.x - this.c.x, z = p.z - this.c.z, y = p.y - this.c.y - Z.carousel.h; if (Math.hypot(x, z) > Z.carousel.r || y < 0 || y > BALL_R + 0.05 || s.phase === "ready") return;
    if (!this.rode) { this.rode = true; s.tell({ e: "does", t: s.air, toy: this.id, what: "ride", at: { ...p } }); }
    const k = Math.min(1, 3.4 * dt); v.x += (this.om * z - v.x) * k; v.z += (-this.om * x - v.z) * k;
  }
  partOf(part: string, b: V3) { if (part !== "side" || !this.pot) return part; return Math.hypot(b.x - this.pot.p.x, b.z - this.pot.p.z) < Z.tub.top ? "inside" : "outside"; }
  mouth() { const p = this.pot; return p ? { p: v3(p.p.x, p.p.y + Z.tub.h, p.p.z), r: Z.tub.top, n: Y } : { p: v3(this.c.x, this.c.y + Z.carousel.h + 0.02, this.c.z), r: Z.carousel.r, n: Y }; }
  holds(b: Ball) { const p = this.pot; if (!p) return this.rode; const y = b.p.y - p.p.y; return Math.hypot(b.p.x - p.p.x, b.p.z - p.p.z) < Z.tub.top && y < Z.tub.h && y > 0 && (b.v.y * b.v.y + (b.v.x - p.v.x) ** 2 + (b.v.z - p.v.z) ** 2) / 2 < G * (Z.tub.h - y + BALL_R * 0.5); }
}

// ------------------------------------------------------------ the swing
export class Swing extends ToyBody {
  f: Frame; private top: V3; private m0; private deg: number; private secs: number; private t0: number; private t = 0; private L: number; ang = 0; private hitW = 0; private extra = 0;
  constructor(id: string, at: V3, yaw: number, deg: number, secs: number, start: number) {
    super(id, "swing"); const q = Z.swing; this.clock = true; this.L = q.frame - 0.48; this.top = v3(at.x, at.y + q.frame, at.z); this.m0 = yawMat(yaw * DEG); this.deg = deg * DEG; this.secs = secs; this.t0 = start * secs; this.f = frame();
    const s = q.seat, b = frame(at, this.m0), leg = (x: number, z: number) => collider(b, { k: "rod", a: v3(x * 1.06, 0, z), b: v3(x, q.frame, 0), r: 0.03 }, id, "post", "steel");
    this.parts = [collider(this.f, { k: "box", c: v3(0, -this.L, 0), h: v3(s[0], s[1], s[2]) }, id, "seat", "rubber"), leg(-q.span, 0.7), leg(-q.span, -0.7), leg(q.span, 0.7), leg(q.span, -0.7), collider(b, { k: "rod", a: v3(-q.span, q.frame, 0), b: v3(q.span, q.frame, 0), r: 0.034 }, id, "beam", "steel")];
    this.f.giver = { eff: (p, n) => { const r = sub(p, this.top), a = rot(this.m0, X), l = dot(cross(a, r), n); return (l * l) / (7 * this.L * this.L); }, push: (p, n, j) => { const r = sub(p, this.top), a = rot(this.m0, X); this.hitW += (dot(cross(a, r), n) * j) / (7 * this.L * this.L); } }; this.pose();
  }
  private pose() { const w0 = (Math.PI * 2) / this.secs, t = this.t + this.t0, a = this.deg * Math.sin(w0 * t) + this.extra, w = this.deg * w0 * Math.cos(w0 * t) + this.hitW; this.ang = a; copy(this.f.p, this.top); this.f.m = matMul(this.m0, axisMat(X, a)); this.f.w = rot(this.m0, v3(w, 0, 0)); }
  step(dt: number) { this.t += dt; this.hitW += (-(G / this.L) * this.extra - 0.6 * this.hitW) * dt; this.extra += this.hitW * dt; this.pose(); }
}

// ------------------------------------------------------------ the space hopper
export class Hopper extends ToyBody {
  /** How squashed it is, for the picture: 0 = round. */
  dip = 0; private dv = 0; at: V3;
  constructor(id: string, at: V3) { super(id, "hopper"); this.at = at; this.parts = [collider(frame(at), { k: "turned", pts: Z.hopper.body, th: 0.01 }, id, "skin", "mat")]; }
  /** It flattens under the ball, so it throws it on more squarely than a hard round thing would. */
  hear(e: Ev, s: Sim) { if (e.e !== "hit" || e.toy !== this.id) return; this.dv += Math.min(2.2, e.speed * 0.3); if (e.n.y < 0.45 || e.speed < 1) return; const f = norm(v3(e.n.x * 0.3, e.n.y, e.n.z * 0.3)), v = s.ball.v, k = 1.9 * e.speed, way = sub(v, mul(e.n, k)), on = Math.max(0, -dot(way, f)); s.ball.v = add(way, mul(f, 1.93 * on)); }
  step(dt: number) { this.dv += (-620 * this.dip - 7 * this.dv) * dt; this.dip += this.dv * dt; }
}

// ------------------------------------------------------------ the bell
export class Bell extends ToyBody {
  f: Frame; ang = 0; private w = 0; private hang: V3; private m0; private rung = false;
  constructor(id: string, at: V3, yaw: number) {
    super(id, "bell"); const q = Z.bell; this.hang = v3(at.x, at.y + q.drop, at.z); this.m0 = yawMat(yaw * DEG); this.f = frame({ ...this.hang }, this.m0);
    this.parts = [collider(this.f, { k: "turned", pts: [0.03, -q.drop + q.h * 0.55, q.r * 0.62, -q.drop + q.h * 0.42, q.r * 0.78, -q.drop, q.r, -q.drop - q.h * 0.45], th: 0.012 }, id, "bell", "metal")];
    this.f.giver = { eff: () => 0.12, push: (_p, n, j) => { this.w += dot(n, rot(this.m0, ZZ)) * j * 1.6; } };
  }
  hear(e: Ev, s: Sim) { if (e.e === "hit" && e.toy === this.id && !this.rung && e.speed > 0.5) { this.rung = true; s.tell({ e: "does", t: s.air, toy: this.id, what: "ring", at: { ...this.hang } }); } }
  step(dt: number) { this.w += (-38 * this.ang - 0.9 * this.w) * dt; this.ang = clamp(this.ang + this.w * dt, -1.1, 1.1); this.f.m = matMul(this.m0, axisMat(X, -this.ang)); }
  mouth() { return { p: v3(this.hang.x, this.hang.y - Z.bell.drop, this.hang.z), r: Z.bell.r * 1.35, n: rot(this.m0, ZZ) }; }
  holds() { return this.rung; }
}

// ------------------------------------------------------------ doors, lights, birds
export const DOORS = { x: [-8.25, -6.75] as const, z: -5.06, h: 2.08, t: 0.022 };
export class Doors extends ToyBody {
  leaves: Frame[]; a: number; private opening: number;
  constructor(id: string, open: boolean, private stays = false) {
    super(id, "doors"); this.a = open ? 1 : 0; this.opening = open ? 1 : 0; const w = (DOORS.x[1] - DOORS.x[0]) / 2; this.leaves = [frame(v3(DOORS.x[0], 0, DOORS.z)), frame(v3(DOORS.x[1], 0, DOORS.z))];
    this.parts = this.leaves.map((f, i) => collider(f, { k: "box", c: v3((i ? -1 : 1) * (w / 2 - 0.004), DOORS.h / 2, 0), h: v3(w / 2 - 0.004, DOORS.h / 2, DOORS.t) }, id, "door", "wood")); this.pose(0);
  }
  private pose(v: number) { this.leaves.forEach((f, i) => { const s = i ? -1 : 1, e = this.a * this.a * (3 - 2 * this.a) * 96 * DEG; f.m = yawMat(s * e); f.w = v3(0, s * v, 0); }); }
  hear(e: Ev) { if (e.e === "does" && e.what === "ring" && !this.stays) this.opening = 1; }
  private told = false;
  step(dt: number, s: Sim) { if (this.a >= this.opening) return; this.a = Math.min(1, this.a + dt / 0.75); this.pose(this.a < 1 ? 1.6 : 0); if (this.a > 0.3 && !this.told) { this.told = true; s.tell({ e: "does", t: s.air, toy: this.id, what: "open", at: v3((DOORS.x[0] + DOORS.x[1]) / 2, 1, DOORS.z) }); } }
}
/** Old school lights: they come on when the bell goes or when something flies into the room. */
export class Lights extends ToyBody {
  k: number; private on: boolean;
  constructor(id: string, on: boolean) { super(id, "lights"); this.on = on; this.k = on ? 1 : 0; }
  hear(e: Ev, s: Sim) { if (!this.on && ((e.e === "does" && e.what === "ring") || (e.e === "hit" && (e.toy === "desks" || (e.toy === "school" && e.part === "floor"))))) { this.on = true; s.tell({ e: "does", t: s.air, toy: this.id, what: "on", at: v3(-1.7, 3.2, -8.1) }); } }
  step(dt: number, s: Sim) { if (!this.on) return; const t = s.t; this.k = Math.min(1, this.k + dt * 2.2); void t; }
}
export class Pigeons extends ToyBody {
  up = -1; /** Seconds since they went, for the picture. */ age = -1; private at: V3[];
  constructor(id: string, at: P3[]) { super(id, "pigeons"); this.at = at.map(P); }
  step(dt: number) { if (this.up >= 0) this.age = Math.max(0, this.age) + dt; }
  private go(s: Sim, near: V3) { if (this.up >= 0) return; this.up = s.t; s.tell({ e: "does", t: s.air, toy: this.id, what: "scatter", at: { ...near } }); s.tell({ e: "hit", t: s.air, toy: this.id, part: "wings", surf: "cloth", speed: 5, at: { ...near }, n: Y, bounce: false }); }
  hear(e: Ev, s: Sim) { if (e.e === "does" && e.what === "ring") this.go(s, this.at[0]); if (e.e === "hit" && e.bounce && e.speed > 1.5) for (const p of this.at) if (Math.hypot(e.at.x - p.x, e.at.y - p.y, e.at.z - p.z) < 1.5) { this.go(s, p); break; } }
  ball(_dt: number, s: Sim) { if (this.up >= 0 || s.phase === "ready") return; const b = s.ball.p; for (const p of this.at) if (Math.hypot(b.x - p.x, b.y - p.y - 0.1, b.z - p.z) < 0.85) { this.go(s, p); return; } }
}

// ------------------------------------------------------------ soft landings
export class Mat extends ToyBody {
  f: Frame; private w: number; private d: number; private down = false; private h: number;
  constructor(id: string, at: V3, yaw: number, w: number, d: number, leaves: boolean) {
    super(id, "mat"); this.sags = true; const h = (this.h = leaves ? 0.12 : Z.mat.h); this.f = frame(at, yawMat(yaw * DEG)); this.w = w / 2; this.d = d / 2;
    this.parts = [collider(this.f, { k: "box", c: v3(0, h / 2, 0), h: v3(w / 2, h / 2, d / 2) }, id, "top", leaves ? "leaf" : "net")];
  }
  /** It sinks in and stops, in the hollow in the middle. */
  ball(dt: number, s: Sim) { const q = toLocal(this.f, s.ball.p); if (Math.abs(q.x) > this.w || Math.abs(q.z) > this.d || q.y > this.h + BALL_R + 0.02 || q.y < this.h) return; this.down = this.down || s.ball.v.y < 0.6; if (s.phase === "in" && s.level.rolls) { const D = rot(this.f.m, v3(q.x, 0, q.z)); slopes(s.ball, this.f.v, D.x, D.z, dt); return; } const k = Math.max(0, 1 - 7 * dt); s.ball.v.x *= k; s.ball.v.z *= k; }
  mouth() { return { p: v3(this.f.p.x, this.f.p.y + this.h + 0.01, this.f.p.z), r: Math.min(this.w, this.d), n: Y, box: [this.w, this.d] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return this.down && Math.abs(q.x) < this.w && Math.abs(q.z) < this.d && Math.hypot(b.v.x, b.v.y, b.v.z) < 3.2; }
}

/** Somebody's old ball: still until something hits it, then it is a ball like yours. */
export class Lost extends ToyBody {
  f: Frame; private free = false; private g: Giver;
  constructor(id: string, at: V3) {
    super(id, "lost"); this.f = frame(at); this.parts = [collider(this.f, { k: "rod", a: v3(0, 0, 0), b: v3(0, 0.001, 0), r: Z.lost.r }, id, "ball", "rubber")];
    this.g = { eff: () => 2.6, push: (_p, n, j) => { const v = this.f.v; v.x += n.x * j * 2.6; v.y += n.y * j * 2.6; v.z += n.z * j * 2.6; } }; this.f.giver = this.g;
  }
  hear(e: Ev, s: Sim) { if (e.e === "hit" && e.toy === this.id && !this.free) { this.free = true; s.tell({ e: "does", t: s.air, toy: this.id, what: "free", at: { ...this.f.p } }); } }
  step(dt: number, s: Sim) {
    if (!this.free) return; const { p, v } = this.f, r = Z.lost.r; v.y -= G * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; const k = 1 - 0.12 * dt; v.x *= k; v.z *= k;
    // it knows the two roofs and the ground
    const flat = p.x < -5.4 && p.z < -5, floor = flat && p.y > 2.4 ? 2.9 : 0; if (p.y < floor + r) { p.y = floor + r; if (v.y < -0.6) { s.tell({ e: "clunk", t: s.air, toy: this.id, surf: "rubber", speed: -v.y * 0.6, at: { ...p } }); v.y *= -0.55; } else v.y = 0; const c = Math.max(0, 1 - 0.7 * dt); v.x *= c; v.z *= c; }
    if (!flat && p.z < -5 + r && p.z > -6 && p.y < 4.5 && v.z < 0) { p.z = -5 + r; v.z *= -0.5; } if (Math.abs(p.x) > 9.3) { p.x = Math.sign(p.x) * 9.3; v.x *= -0.5; } if (p.z > 8.3) { p.z = 8.3; v.z *= -0.5; }
    const l = Math.hypot(v.x, v.z); if (l > 0.01) this.f.m = matMul(axisMat(v3(v.z / l, 0, -v.x / l), (l / r) * dt), this.f.m);
  }
}

/** Through it, either way. */
export class Ring extends ToyBody {
  f: Frame; private c: V3; private m0; private through = false; private r = Z.ring.r; ang = 0; private w = 0; private deg: number; private t = 0;
  constructor(id: string, at: V3, yaw: number, swing: number) {
    super(id, "ring"); this.c = at; this.m0 = yawMat(yaw * DEG); this.deg = swing * DEG; this.clock = swing > 0; this.f = frame({ ...at }, this.m0); const n = 20, p = (i: number) => v3(Math.cos((i / n) * 6.28319) * this.r, Math.sin((i / n) * 6.28319) * this.r, 0);
    this.parts = Array.from({ length: n }, (_, i): Collider => collider(this.f, { k: "rod", a: p(i), b: p(i + 1), r: Z.ring.t }, id, "rim", "plastic"));
    this.f.giver = { eff: () => 0.9, push: (_q, d, j) => { this.w += dot(d, rot(this.m0, ZZ)) * j * 0.5; } };
  }
  step(dt: number) { this.t += dt; this.w += (-22 * this.ang - 1.1 * this.w) * dt; this.ang += this.w * dt; const a = this.ang + this.deg * Math.sin(this.t * 2.1), top = add(this.c, v3(0, this.r, 0)); this.f.m = matMul(this.m0, axisMat(X, -a)); const o = rot(this.f.m, v3(0, -this.r, 0)); this.f.p.x = top.x + o.x; this.f.p.y = top.y + o.y; this.f.p.z = top.z + o.z; }
  cross(a: V3, b: V3, s: Sim) { if (this.through) return; const p = toLocal(this.f, a), q = toLocal(this.f, b); if (p.z * q.z > 0 || p.z === q.z) return; const k = p.z / (p.z - q.z), x = p.x + (q.x - p.x) * k, y = p.y + (q.y - p.y) * k; if (Math.hypot(x, y) < this.r) { this.through = true; s.tell({ e: "through", t: s.air, toy: this.id }); } }
  mouth() { return { p: this.c, r: this.r, n: rot(this.m0, ZZ) }; }
  holds() { return this.through; }
}

export const PLAYGROUND_TOYS: Makers = {
  hoop: (t) => new Hoop(t.id, P(t.at), t.yaw, t.h, !!t.wall, t.k), seesaw: (t) => new Seesaw(t.id, P(t.at), t.yaw, t.speed), carousel: (t) => new Carousel(t.id, P(t.at), t.secs, t.tub),
  swing: (t) => new Swing(t.id, P(t.at), t.yaw, t.deg, t.secs, t.start ?? 0), hopper: (t) => new Hopper(t.id, P(t.at)), bell: (t) => new Bell(t.id, P(t.at), t.yaw), doors: (t) => new Doors(t.id, !!t.open, !!t.stays), lights: (t) => new Lights(t.id, !!t.on),
  mat: (t) => new Mat(t.id, P(t.at), t.yaw, t.w, t.d, !!t.leaves), lost: (t) => new Lost(t.id, P(t.at)), pigeons: (t) => new Pigeons(t.id, t.spots), ring: (t) => new Ring(t.id, P(t.at), t.yaw, t.swing ?? 0),
};
