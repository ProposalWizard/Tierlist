/** What stands, rolls and runs about on the way home (lib/toss/dash/): bins that go over, a van turning round, loose oranges, a cat. */
import { BALL_R, G } from "../../star/play3d/constants";
import { collider, type Frame, frame } from "../shapes";
import type { Sim } from "../sim";
import { ToyBody } from "../toybody";
import { BIN, type Makers } from "../toys";
import type { P3 } from "../types";
import { axisMat, clamp, copy, DEG, type Mat3, matMul, rot, type V3, v3, yawMat } from "../vec";
import { MINE, VAN, VAN_GONE } from "../dash/course";
import { Van } from "./street";

declare module "../types" {
  interface ToyKinds {
    /** A wheelie bin out for the morning: lid shut, and over it goes if you run into it. */
    wheelie: { at: P3; yaw: number; colour?: "blue" };
    /** The van turning round across the road: to and fro, until it has room and goes. */
    shunt: object;
    /** One loose orange. */
    orange: { at: P3; go: [number, number]; r: number };
    /** The black cat from number nine. */
    cat: { at: P3; yaw: number };
    /** Your own bedroom window, at the end of the road. */
    homewin: object;
  }
}
const P = (a: P3): V3 => v3(a[0], a[1], a[2]);

export class Wheelie extends ToyBody {
  f: Frame; lid: Frame = frame(); /** how far over it is, 0..90 degrees in radians */ a = 0; down = false; private w = 0; private m: Mat3; private ax = v3(1, 0, 0); private foot = v3(); private done = false; private bumps = 0;
  constructor(id: string, readonly at: V3, yaw: number) {
    super(id, "wheelie"); this.m = yawMat(yaw * DEG); this.f = frame({ ...at }, this.m); const { w, d, h } = BIN;
    this.parts = [collider(this.f, { k: "box", c: v3(0, h / 2, 0), h: v3(w * 0.95, h / 2 + 0.02, d * 0.95) }, id, "bin", "plastic")]; this.pose();
  }
  private pose() {
    const { d, h } = BIN, t = axisMat(this.ax, this.a), o = this.foot, r = rot(t, v3(-o.x, 0, -o.z)); this.f.m = this.a ? matMul(t, this.m) : this.m; this.f.p.x = this.at.x + o.x + r.x; this.f.p.y = this.at.y + r.y; this.f.p.z = this.at.z + o.z + r.z;
    const e = rot(this.f.m, v3(0, h + 0.02, -d)), flap = clamp((this.a - 0.5) * 1.5, 0, 1.25); copy(this.lid.p, v3(this.f.p.x + e.x, this.f.p.y + e.y, this.f.p.z + e.z)); this.lid.m = flap ? matMul(this.f.m, axisMat(v3(1, 0, 0), -flap)) : this.f.m;
  }
  /** Knocked, from this way. */
  knock(dx: number, dz: number, s: Sim) { if (this.down) return; this.down = true; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; this.ax = v3(dz, 0, -dx); this.foot = v3(dx * BIN.d, 0, dz * BIN.d); this.w = 1.9; s.tell({ e: "topple", t: s.air, toy: this.id }); }
  step(dt: number, s: Sim) {
    if (!this.down || this.done) return; this.w += 13 * Math.max(0.12, Math.sin(this.a + 0.1)) * dt; this.a += this.w * dt;
    if (this.a >= Math.PI / 2) { this.a = Math.PI / 2; s.tell({ e: "clunk", t: s.air, toy: this.id, surf: "plastic", speed: this.w, at: { ...this.f.p } }); this.w *= -0.22; if (++this.bumps > 2) { this.done = true; this.w = 0; } } this.pose();
  }
}

export class Shunt extends Van {
  /** seconds on its own clock; how far along the road it has gone once it has room */ t = 0; away = 0; private side = 1;
  constructor(id: string) { super(id, v3(VAN.x, 0, VAN.z), -90, "nobody"); this.move(0); }
  /** Which way it is going: 1 = forward, -1 = reversing (it bleeps). */
  get going() { return this.away ? 0 : this.side; }
  /** Where its nose is, across the road. */
  get nose() { return this.f.p.x + 2.45; }
  private move(dt: number) { const was = this.f.p.x, a = (this.t / VAN.secs) * Math.PI * 2; this.f.p.x = VAN.x + VAN.go * Math.sin(a); this.side = Math.cos(a) >= 0 ? 1 : -1; this.f.v.x = dt ? (this.f.p.x - was) / dt : 0; this.doors.forEach((d) => { d.p.x += this.f.p.x - was; d.v.x = this.f.v.x; }); }
  step(dt: number, s: Sim) { void s; if (this.away) return; this.t += dt; if (this.t > VAN_GONE) return; this.move(dt); }
  /** You are well past it and looking the other way: it has gone when you come back. */
  leave() { if (this.away) return; this.away = 1; this.asleep = true; this.f.p.z = -200; this.doors.forEach((d) => { d.p.z = -200; }); }
}

/** It weighs a third of a football. */
export class Orange extends ToyBody {
  f: Frame; q = { x: 0, z: 0 }; private free = false; private floor: number;
  constructor(id: string, at: V3, private go: [number, number], readonly r: number) {
    super(id, "orange"); this.f = frame({ ...at }); this.floor = r; this.parts = [collider(this.f, { k: "rod", a: v3(), b: v3(), r }, id, "orange", "clay")];
    this.f.giver = { eff: () => 2.6, push: (_p, n, j) => { const v = this.f.v; v.x += n.x * j * 2.6; v.z += n.z * j * 2.6; if (n.y * j > 0) v.y += n.y * j; this.free = true; } };
  }
  get rolling() { return this.free; }
  /** The crate has gone over. */
  spill() { if (this.free) return; this.free = true; this.f.v.x = this.go[0]; this.f.v.z = this.go[1]; this.f.v.y = 0.9; }
  /** A foot came by. */
  shove(x: number, z: number) { this.free = true; this.f.v.x += x; this.f.v.z += z; }
  step(dt: number) {
    if (!this.free) return; const { p, v } = this.f; v.y -= G * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; const low = this.floor + (Math.abs(p.x) > 3.1 && p.z < 5.6 ? 0.11 : 0);
    if (p.y < low) { p.y = low; if (v.y < 0) v.y = v.y < -0.7 ? -v.y * 0.45 : 0; const sp = Math.hypot(v.x, v.z), cut = Math.min(sp, 0.52 * dt) / (sp || 1); v.x -= v.x * cut; v.z -= v.z * cut; }
    if (Math.abs(p.x) > 2.9 && v.x * p.x > 0 && p.y < 0.2 && Math.abs(p.x) < 3.1) v.x *= -0.35; this.q.x += (v.z / this.r) * dt; this.q.z -= (v.x / this.r) * dt;
  }
}

export class Cat extends ToyBody {
  /** seconds since you frightened it (-1 = washing itself) */ ran = -1; private way: 1 | -1 = 1;
  constructor(id: string, readonly at: V3, readonly yaw: number) { super(id, "cat"); this.asleep = true; }
  get side() { return this.way; }
  scare(side: 1 | -1, s: Sim) { if (this.ran >= 0) return; this.ran = 0; this.way = side; s.tell({ e: "does", t: s.air, toy: this.id, what: "cat", at: { ...this.at } }); }
  step(dt: number) { if (this.ran >= 0) this.ran += dt; }
}

/** The ball is through once it has crossed the sill. */
export class HomeWin extends ToyBody {
  got = false;
  constructor(id: string) { super(id, "homewin"); }
  mouth() { return { p: v3(MINE.x, (MINE.y[0] + MINE.y[1]) / 2, MINE.z - 0.05), r: MINE.w, n: v3(0, 0, -1), box: [MINE.w + 0.06, (MINE.y[1] - MINE.y[0]) / 2 + 0.05] as [number, number], u: v3(1, 0, 0) }; }
  ball(_dt: number, s: Sim) { const { p, v } = s.ball; if (this.got || p.z < MINE.z - 0.75 || v.z <= 0) return; const t = (MINE.z - p.z) / v.z, x = p.x + v.x * t, y = p.y + v.y * t - (G * t * t) / 2; if (Math.abs(x - MINE.x) < MINE.w + 0.06 && y > MINE.y[0] - 0.02 && y < MINE.y[1] + 0.06) { this.got = true; s.tell({ e: "in", t: s.air, toy: this.id }); } }
}

export const DASH_MAKERS: Makers = {
  wheelie: (t) => new Wheelie(t.id, P(t.at), t.yaw), shunt: (t) => new Shunt(t.id), orange: (t) => new Orange(t.id, P(t.at), t.go, t.r), cat: (t) => new Cat(t.id, P(t.at), t.yaw), homewin: (t) => new HomeWin(t.id),
};
void BALL_R;
