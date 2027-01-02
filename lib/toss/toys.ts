/**
 * The toys: what each placed thing is made of, how it moves on its own clock, and how it gives
 * when the ball hits it. Weights are counted in footballs (0.43 kg), so a push is just a speed.
 */
import { BALL_R, G } from "../star/play3d/constants";
import { Cloth } from "./cloth";
import { type Collider, collider, type Frame, frame, type Giver, toLocal } from "./shapes";
import type { Ball, Sim } from "./sim";
import { ToyBody } from "./toybody";
import { HIDE } from "./secrets";
import type { Ev, Level, P3, Toy, ToyKind, ToyOf } from "./types";
import { axisMat, clamp, copy, cross, DEG, dot, IDENT, type Mat3, matMul, rot, sub, tidy, type V3, v3, yawMat } from "./vec";
import { SETS } from "./sets";
import Z_ from "./sizes.json";

const P = (a: P3): V3 => v3(a[0], a[1], a[2]);
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);

/** Can the ball still climb out? (below the rim by d, in a frame that may move) */
function stays(b: Ball, f: Frame, below: number) { const x = b.v.x - f.v.x, y = b.v.y - f.v.y, z = b.v.z - f.v.z; return (x * x + y * y + z * z) / 2 < G * (below + BALL_R * 0.5); }

/** Barrel and bucket hold water, the mower's box holds cuttings: a ball that drops in stays in. */
export const POT = { barrel: Z_.barrel, bucket: Z_.bucket, box: Z_.box };
class Pot extends ToyBody {
  f: Frame; s: { top: number; foot: number; h: number; th: number; water: number }; private wet = false;
  /** `soft` = grass cuttings instead of water. */
  constructor(id: string, kind: "barrel" | "bucket" | "box", at: V3, f?: Frame, private soft = false) {
    super(id, kind); this.f = f ?? frame(at); const s = (this.s = POT[kind]);
    this.parts = [
      collider(this.f, { k: "turned", pts: [s.foot, 0, s.top, s.h - 0.02], th: s.th }, id, "side", "wood"),
      collider(this.f, { k: "turned", pts: [0, soft ? s.water - 0.09 : 0.03, s.foot, soft ? s.water - 0.09 : 0.03], th: 0.01 }, id, "floor", soft ? "leaf" : "wood"),
      collider(this.f, { k: "turned", pts: [s.top, s.h], th: s.th + 0.006 }, id, "rim", "wood"),
    ];
  }
  partOf(part: string, b: V3) { if (part !== "side") return part; const q = toLocal(this.f, b); return Math.sqrt(q.x * q.x + q.z * q.z) < this.s.top ? "inside" : "outside"; }
  ball(dt: number, sim: Sim) {
    if (this.soft) return;
    const { p, v, w } = sim.ball, q = toLocal(this.f, p); if (q.y > this.s.water + BALL_R || q.y < 0 || q.x * q.x + q.z * q.z > this.s.top * this.s.top) return;
    const sub = clamp((this.s.water - q.y + BALL_R) / (2 * BALL_R), 0, 1);
    if (!this.wet) { this.wet = true; sim.tell({ e: "hit", t: sim.air, toy: this.id, part: "water", surf: "water", speed: -v.y, at: v3(p.x, this.f.p.y + this.s.water, p.z), n: v3(0, 1, 0), bounce: false }); }
    v.y += G * 4.2 * sub * dt; const k = Math.max(0, 1 - 7.5 * sub * dt); v.x *= k; v.y *= k; v.z *= k; w.x *= k; w.y *= k; w.z *= k;
  }
  mouth() { return { p: v3(this.f.p.x, this.f.p.y + this.s.h, this.f.p.z), r: this.s.top, n: Y }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return q.y < this.s.h && q.y > 0 && q.x * q.x + q.z * q.z < this.s.top * this.s.top && stays(b, this.f, this.s.h - q.y); }
}

/** A 240-litre wheelie bin, 107 cm to the top of its lid. */
export const BIN = Z_.bin;
class Bin extends ToyBody {
  f: Frame; lid: Frame; angle: number; speed = 0; private o: V3; private ax: V3; private free: boolean; private closed = false;
  private static I = (4.4 * BIN.lid ** 2) / 3;
  constructor(id: string, at: V3, yaw: number, propped: boolean) {
    super(id, "bin"); const m = yawMat(yaw * DEG); this.f = frame(at, m); this.lid = frame(); this.free = propped; this.angle = (propped ? BIN.open : 262) * DEG;
    this.o = sub(rot(m, v3(0, BIN.h + 0.02, -BIN.d)), mul3(at, -1)); this.ax = rot(m, X);
    const { w, d, bw, bd, h } = BIN, t = 0.012;
    const wall = (part: string, tilt: Mat3, off: V3, half: V3) => collider(frame(add3(at, rot(m, off)), matMul(m, tilt)), { k: "box", c: v3(), h: half }, id, part, "plastic");
    const tz = Math.atan2(d - bd, h), tx = Math.atan2(w - bw, h), L = h / 2 / Math.cos(tz);
    this.parts = [
      wall("side", axisMat(X, tz), v3(0, h / 2, (d + bd) / 2 - t), v3((w + bw) / 2, L, t)),
      wall("side", axisMat(X, -tz), v3(0, h / 2, -(d + bd) / 2 + t), v3((w + bw) / 2, L, t)),
      wall("side", axisMat(Z, -tx), v3((w + bw) / 2 - t, h / 2, 0), v3(t, L, (d + bd) / 2)),
      wall("side", axisMat(Z, tx), v3(-(w + bw) / 2 + t, h / 2, 0), v3(t, L, (d + bd) / 2)),
      wall("side", IDENT, v3(0, 0.09, 0), v3(bw, 0.03, bd)),
      ...([[-w, -d, w, -d], [w, -d, w, d], [w, d, -w, d], [-w, d, -w, -d]] as const).map((e) => collider(this.f, { k: "rod", a: v3(e[0], h, e[1]), b: v3(e[2], h, e[3]), r: 0.017 }, id, "rim", "plastic")),
      collider(this.f, { k: "rod", a: v3(-w * 0.8, h - 0.02, -d - 0.07), b: v3(w * 0.8, h - 0.02, -d - 0.07), r: 0.016 }, id, "outside", "plastic"),
      collider(this.lid, { k: "box", c: v3(0, 0.012, BIN.lid / 2), h: v3(w + 0.012, 0.018, BIN.lid / 2) }, id, "lid", "plastic"),
    ];
    if (propped) this.lid.giver = this.giver;
    this.pose();
  }
  private pose() { this.lid.m = matMul(this.f.m, axisMat(X, -this.angle)); copy(this.lid.p, this.o); this.lid.w = mul3(this.ax, -this.speed); }
  private lever(p: V3, n: V3) { return dot(cross(mul3(this.ax, -1), sub(p, this.o)), n); }
  private giver: Giver = {
    eff: (p, n) => this.lever(p, n) ** 2 / Bin.I,
    push: (p, n, j) => { this.speed += (this.lever(p, n) * j) / Bin.I; },
  };
  step(dt: number, s: Sim) {
    if (!this.free) return;
    this.speed += -23 * Math.cos(this.angle) * dt; this.speed *= 1 - 0.25 * dt; this.angle += this.speed * dt;
    const top = BIN.open * DEG;
    if (this.angle > top) { this.angle = top; if (this.speed > 0.5) s.tell({ e: "clunk", t: s.air, toy: this.id, surf: "plastic", speed: this.speed, at: this.lidEnd() }); this.speed = this.speed < 0.15 ? 0 : -this.speed * 0.5; }
    if (this.angle < 0) {
      this.angle = 0; const v = -this.speed;
      if (!this.closed && v > 0.8) { this.closed = true; s.tell({ e: "shut", t: s.air, toy: this.id, speed: v }); }
      else if (v > 0.8) s.tell({ e: "clunk", t: s.air, toy: this.id, surf: "plastic", speed: v * 0.4, at: this.lidEnd() });
      this.speed = v < 0.6 ? 0 : v * 0.22;
    }
    this.pose();
  }
  private lidEnd() { return add3(this.o, rot(this.lid.m, v3(0, 0, BIN.lid * 0.7))); }
  partOf(part: string, b: V3) { if (part !== "side") return part; const q = toLocal(this.f, b); return Math.abs(q.x) < BIN.w && Math.abs(q.z) < BIN.d ? "inside" : "outside"; }
  mouth() { return { p: v3(this.f.p.x, BIN.h, this.f.p.z), r: BIN.w, n: Y, box: [BIN.w, BIN.d] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return q.y < BIN.h - 0.03 && Math.abs(q.x) < BIN.w && Math.abs(q.z) < BIN.d && (stays(b, this.f, BIN.h - q.y) || (this.closed && this.angle < 0.1)); }
}

/** Anything that can be knocked over: a stiff body with a turned skin and a few feet that find the ground. */
export const GNOME = Z_.gnome;
class Gnome extends ToyBody {
  f: Frame; private M = 10; private I: V3; private feet: V3[]; private still = true; private down = false; private calm = 0; private floor: number;
  constructor(id: string, at: V3, yaw: number) {
    super(id, "gnome"); const { h, r, com, pts } = GNOME; this.floor = at.y;
    this.f = frame(v3(at.x, at.y + com, at.z), yawMat(yaw * DEG));
    this.I = v3((this.M * (3 * r * r + h * h)) / 12, (this.M * r * r) / 2, (this.M * (3 * r * r + h * h)) / 12);
    this.feet = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; this.feet.push(v3(Math.cos(a) * 0.1, -com, Math.sin(a) * 0.1)); if (i % 2) this.feet.push(v3(Math.cos(a) * r, 0.02, Math.sin(a) * r), v3(Math.cos(a) * 0.08, 0.2, Math.sin(a) * 0.08)); }
    this.feet.push(v3(0, h - com - 0.01, 0));
    this.parts = [collider(this.f, { k: "turned", pts: pts.map((v, i) => (i % 2 ? v - com : v)), th: 0.004 }, id, "body", "clay")];
    this.f.giver = this.giver;
  }
  private turn(t: V3): V3 { const m = this.f.m, l = v3(m[0] * t.x + m[3] * t.y + m[6] * t.z, m[1] * t.x + m[4] * t.y + m[7] * t.z, m[2] * t.x + m[5] * t.y + m[8] * t.z); return rot(m, v3(l.x / this.I.x, l.y / this.I.y, l.z / this.I.z)); }
  private give(p: V3, n: V3) { const r = sub(p, this.f.p); return 1 / this.M + dot(cross(this.turn(cross(r, n)), r), n); }
  private shove(p: V3, n: V3, j: number) { const { v, w } = this.f, r = sub(p, this.f.p), a = this.turn(cross(r, mul3(n, j))); v.x += (n.x * j) / this.M; v.y += (n.y * j) / this.M; v.z += (n.z * j) / this.M; w.x += a.x; w.y += a.y; w.z += a.z; }
  private giver: Giver = { eff: (p, n) => this.give(p, n), push: (p, n, j) => { if (Math.abs(j) > 0.15) this.still = false; if (!this.still) { this.shove(p, n, j); this.calm = 0; } } };
  step(dt: number, s: Sim) {
    if (this.still) return;
    const f = this.f; f.v.y -= G * dt;
    f.p.x += f.v.x * dt; f.p.y += f.v.y * dt; f.p.z += f.v.z * dt;
    const a = Math.hypot(f.w.x, f.w.y, f.w.z); if (a > 1e-6) f.m = tidy(matMul(axisMat({ x: f.w.x / a, y: f.w.y / a, z: f.w.z / a }, a * dt), f.m));
    let deep = 0, knock = 0, kp = f.p;
    for (const q of this.feet) {
      const r = rot(f.m, q), p = add3(f.p, r), pen = this.floor - p.y; if (pen <= 0) continue; deep = Math.max(deep, pen);
      const vx = f.v.x + f.w.y * r.z - f.w.z * r.y, vy = f.v.y + f.w.z * r.x - f.w.x * r.z, vz = f.v.z + f.w.x * r.y - f.w.y * r.x;
      if (vy >= 0) continue; if (-vy > knock) { knock = -vy; kp = p; }
      const j = ((-vy < 0.5 ? 1 : 1.22) * -vy) / this.give(p, Y); this.shove(p, Y, j);
      const sp = Math.hypot(vx, vz); if (sp > 1e-4) { const d = v3(-vx / sp, 0, -vz / sp); this.shove(p, d, Math.min(0.55 * j, sp / this.give(p, d))); }
    }
    if (deep > 0) f.p.y += deep * 0.3;
    if (knock > 0.7) s.tell({ e: "clunk", t: s.air, toy: this.id, surf: "clay", speed: knock, at: { ...kp } });
    f.w = mul3(f.w, 1 - 0.9 * dt); f.v = mul3(f.v, 1 - 0.15 * dt);
    if (!this.down && f.m[4] < 0.55) { this.down = true; s.tell({ e: "topple", t: s.air, toy: this.id }); }
    const e = dot(f.v, f.v) + dot(f.w, f.w) * 0.02; this.calm = e < 0.004 ? this.calm + dt : 0;
    if (this.calm > 0.25) { this.still = true; f.v = v3(); f.w = v3(); }
  }
}

/** Kids' pop-up goal: white tube, orange net, the back slopes down to the grass. */
export const GOAL = Z_.goal;
class Goal extends ToyBody {
  f: Frame; net: Cloth; private hitAt = -9;
  constructor(id: string, at: V3, yaw: number, readonly w: number, readonly h: number) {
    super(id, "goal"); const m = yawMat(yaw * DEG), f = (this.f = frame(at, m)), x = w / 2, d = GOAL.deep, r = GOAL.r;
    const rod = (a: V3, b: V3, part: string) => collider(f, { k: "rod", a, b, r }, id, part, "steel");
    this.parts = [rod(v3(-x, 0, 0), v3(-x, h, 0), "rim"), rod(v3(x, 0, 0), v3(x, h, 0), "rim"), rod(v3(-x, h, 0), v3(x, h, 0), "rim"), rod(v3(-x, 0, -d), v3(x, 0, -d), "back"), rod(v3(-x, 0, 0), v3(-x, 0, -d), "back"), rod(v3(x, 0, 0), v3(x, 0, -d), "back"),
      ...[-x, x].map((s) => collider(frame(at, m), { k: "box", c: v3(s, h * 0.28, -d * 0.4), h: v3(0.006, h * 0.28, d * 0.4) }, id, "net", "net"))];
    const nx = Math.round(w / 0.1) + 1, ny = Math.round(Math.hypot(h, d) / 0.1) + 1;
    this.net = new Cloth({ nx, ny, mass: 0.9, keep: 0.05, rounds: 5, slack: 1.05,
      at: (i, j) => { const t = j / (ny - 1), sag = Math.sin(Math.PI * t) * Math.sin((Math.PI * i) / (nx - 1)) * 0.05; return add3(at, rot(m, v3(-x + (w * i) / (nx - 1), h * (1 - t), -d * t - sag))); },
      pin: (i, j) => i === 0 || j === 0 || i === nx - 1 || j === ny - 1 });
  }
  private n = 0; private woken = false;
  ball(dt: number, s: Sim) {
    // the net hangs still until the ball is nearly there
    if (!this.woken && !this.net.nearTo(s.ball.p, 0.7)) return; this.woken = true;
    if ((this.n++ & 1) === 0) return;
    const met = this.net.step(dt * 2, G * 0.35, null, s.ball);
    if (met > 0.8 && s.air - this.hitAt > 0.5) { this.hitAt = s.air; s.tell({ e: "hit", t: s.air, toy: this.id, part: "net", surf: "net", speed: met, at: { ...s.ball.p }, n: rot(this.f.m, Z), bounce: false }); }
  }
  mouth() { return { p: add3(this.f.p, v3(0, this.h / 2, 0)), r: Math.min(this.w, this.h) / 2, n: rot(this.f.m, Z), box: [this.w / 2, this.h / 2] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p); return q.z < -BALL_R * 0.9 && q.z > -GOAL.deep - 0.4 && Math.abs(q.x) < this.w / 2 && q.y < this.h; }
}

/** What hangs on the line: width, drop, how heavy it is wet. */
export const WASH = Z_.wash;
export type Wash = keyof typeof WASH;
/** Shape of each piece in its own rectangle, 0..1 across and down. */
export function washShape(what: Wash, u: number, v: number): boolean {
  if (what === "shirt") { const a = Math.abs(u - 0.5) * 2; return v < 0.3 ? a > 0.12 || v > 0.05 ? a < 1 - v * 0.15 : false : a < 0.62; }
  if (what === "pants") { const a = Math.abs(u - 0.5) * 2; return a > (v - 0.72) * 1.4 && a < 1 && !(v > 0.55 && a > 1 - (v - 0.55) * 0.9); }
  return true;
}
export interface Hung { what: Wash; cloth: Cloth; u: number; last: number; n: number }
class Washing extends ToyBody {
  hung: Hung[]; readonly a: V3; readonly b: V3; private n = 0;
  constructor(id: string, from: V3, to: V3, items: { what: Wash; u: number }[]) {
    super(id, "washing"); this.a = from; this.b = to;
    const F = frame(), foot = (p: V3) => v3(p.x, 0, p.z);
    this.parts = [collider(F, { k: "rod", a: foot(from), b: from, r: 0.03 }, id, "post", "steel"), collider(F, { k: "rod", a: foot(to), b: to, r: 0.03 }, id, "post", "steel")];
    const L = Math.hypot(to.x - from.x, to.z - from.z), dx = (to.x - from.x) / L, dz = (to.z - from.z) / L;
    this.hung = items.map(({ what, u }) => {
      const s = WASH[what], gap = what === "pants" || what === "shirt" ? 0.075 : 0.105, nx = Math.max(6, Math.round(s.w / gap) + 1), ny = Math.max(5, Math.round(s.h / gap) + 1), c = L * u;
      return { what, u, last: -9, n: 0, cloth: new Cloth({ nx, ny, mass: s.m, keep: 0.12, rounds: 3, slack: 1.0,
        at: (i, j) => { const d = c + (i / (nx - 1) - 0.5) * s.w, k = d / L, y = this.line(k); const w = Math.sin(i * 1.7 + u * 20) * 0.012 * (j / ny); return v3(from.x + dx * d - dz * w, y - (s.h * j) / (ny - 1), from.z + dz * d + dx * w); },
        pin: (i, j) => j === 0 && (i % 4 === 0 || i === nx - 1),
        has: (i, j) => washShape(what, i / (nx - 1), j / (ny - 1)) }) };
    });
  }
  /** Height of the line at share k: it sags. */
  line(k: number) { return this.a.y + (this.b.y - this.a.y) * k - Math.sin(Math.PI * clamp(k, 0, 1)) * 0.07; }
  private blow(h: Hung, dt: number, subs: number, b: Ball | null) {
    h.n += subs; const t = h.n * dt, gust = 0.9 + 0.7 * Math.sin(t * 0.9 + h.u * 5) + 0.35 * Math.sin(t * 2.3 + h.u * 11);
    return h.cloth.step(dt * subs, G, (x, y) => v3(gust * 0.25 * Math.sin(y * 5 + t * 2.1), 0, gust * (0.8 + 0.5 * Math.sin(x * 3.1 + t * 2.7 + y * 2))), b);
  }
  step(dt: number, s: Sim) {
    this.n++;
    const b = s.phase === "ready" ? null : s.ball;
    for (const h of this.hung) {
      // blowing about needs 120 looks a second; meeting a ball needs 240. When nobody is
      // watching (the robot) far pieces wait, then catch up the moment the ball comes near:
      // the same steps in the same order, so the same answer.
      const close = !!b && h.cloth.nearTo(b.p, 0.45, true);
      if (!close) { if (!s.quick && this.n - h.n >= 4) this.blow(h, dt, 4, null); continue; }
      while (this.n - 1 - h.n >= 4) this.blow(h, dt, 4, null);
      while (this.n - h.n >= 2) {
        const met = this.blow(h, dt, 2, b); if (met > 0.5 && s.air - h.last > 0.45) s.tell({ e: "hit", t: s.air, toy: this.id, part: h.what, surf: "cloth", speed: met, at: { ...b.p }, n: v3(0, 0, 1), bounce: false });
        if (met > 0) h.last = s.air;
      }
    }
  }
}

/** A big old tyre: 72 cm across, a hole the ball fits twice. The frame's y runs through the hole. */
export const TYRE = Z_.tyre;
class Tyre extends ToyBody {
  f: Frame; readonly top: V3; readonly L: number; q = [0, 0, 0]; dq = [0, 0, 0]; private base: Mat3; private ax: V3[] = [X, X, X]; private w0: number; private I: number[];
  private static flip = axisMat(X, Math.PI / 2);
  constructor(id: string, at: V3, rope: number, yaw: number, swing?: { deg: number; secs: number; start?: number }) {
    super(id, "tyre"); this.clock = !!swing; this.top = at; this.L = rope + TYRE.out; this.base = yawMat(yaw * DEG); this.f = frame();
    this.w0 = swing ? (2 * Math.PI) / swing.secs : Math.sqrt(G / this.L);
    if (swing) { const a = swing.deg * DEG, s = (swing.start ?? 0) * 2 * Math.PI; this.q[0] = a * Math.cos(s); this.dq[0] = -a * this.w0 * Math.sin(s); }
    const M = 20; this.I = [M * this.L ** 2, M * this.L ** 2, M * 0.09];
    const { out, hole, half } = TYRE, t = 0.012;
    this.parts = [collider(this.f, { k: "turned", pts: [hole + t, -half * 0.75, hole + t, half * 0.75, (hole + out) / 2, half - t, out - 0.03, half * 0.7, out - t, 0, out - 0.03, -half * 0.7, (hole + out) / 2, -half + t, hole + t, -half * 0.75], th: t }, id, "tyre", "rubber")];
    this.f.giver = { eff: (p, n) => { let e = 0; for (let i = 0; i < 3; i++) e += this.lever(i, p, n) ** 2 / this.I[i]; return e; }, push: (p, n, j) => { for (let i = 0; i < 3; i++) this.dq[i] += (this.lever(i, p, n) * j) / this.I[i]; } };
    this.pose();
  }
  private lever(i: number, p: V3, n: V3) { return dot(cross(this.ax[i], sub(p, this.top)), n); }
  private pose() {
    const [a, b, c] = this.q, A = matMul(this.base, axisMat(Z, a)), B = matMul(A, axisMat(X, b)), C = matMul(B, axisMat(Y, c));
    this.ax = [rot(this.base, Z), rot(A, X), rot(B, Y)];
    this.f.m = matMul(C, Tyre.flip); const r = rot(C, v3(0, -this.L, 0)); copy(this.f.p, add3(this.top, r));
    const w = v3(); for (let i = 0; i < 3; i++) { w.x += this.ax[i].x * this.dq[i]; w.y += this.ax[i].y * this.dq[i]; w.z += this.ax[i].z * this.dq[i]; }
    this.f.w = w; this.f.v = cross(w, r);
  }
  step(dt: number) {
    const { q, dq } = this;
    dq[0] += -this.w0 * this.w0 * Math.sin(q[0]) * dt; dq[1] += (-(G / this.L) * Math.sin(q[1]) - 0.35 * dq[1]) * dt; dq[2] += (-5 * q[2] - 0.9 * dq[2]) * dt;
    for (let i = 0; i < 3; i++) q[i] += dq[i] * dt;
    this.pose();
  }
  cross(from: V3, to: V3, s: Sim) {
    const a = toLocal(this.f, from), b = toLocal(this.f, to); if (a.y * b.y > 0 || a.y === b.y) return;
    const k = a.y / (a.y - b.y); if (Math.hypot(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k) < TYRE.hole) s.tell({ e: "through", t: s.air, toy: this.id });
  }
}

/** Garden trampoline: a round mat on springs. The ball sinks in and is thrown back. */
export const TRAMP = { ...Z_.trampoline, k: 430, c: 0.9 };
class Trampoline extends ToyBody {
  at: V3; r: number; f: Frame;
  /** How far the ball has pushed the mat down, and where (for the picture). */
  dip = 0; dx = 0; dz = 0; private on = false; private above = true;
  constructor(id: string, at: V3, r: number) {
    super(id, "trampoline"); this.at = at; this.r = r; const f = (this.f = frame(at)), h = TRAMP.h;
    this.parts = [collider(f, { k: "turned", pts: [r, h, r + TRAMP.pad, h - 0.015], th: 0.018 }, id, "pad", "rubber"), collider(f, { k: "turned", pts: [r + TRAMP.pad - 0.02, h - 0.06], th: 0.024 }, id, "frame", "steel"),
      ...[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2 + 0.5, R = r + TRAMP.pad - 0.03; return collider(f, { k: "rod", a: v3(Math.cos(a) * R, 0, Math.sin(a) * R), b: v3(Math.cos(a) * R, h - 0.05, Math.sin(a) * R), r: 0.02 }, id, "leg", "steel"); })];
  }
  ball(dt: number, s: Sim) {
    const { p, v, w } = s.ball, x = p.x - this.at.x, z = p.z - this.at.z, rho = Math.hypot(x, z), y = p.y - BALL_R - this.at.y - TRAMP.h;
    if (!this.on) { if (y > 0) { this.above = true; return; } if (!this.above || rho > this.r) { this.above = false; return; } this.on = true; s.tell({ e: "hit", t: s.air, toy: this.id, part: "mat", surf: "mat", speed: -v.y, at: v3(p.x, this.at.y + TRAMP.h, p.z), n: v3(0, 1, 0), bounce: -v.y > 0.75 }); }
    if (y >= 0) { this.on = false; this.dip = 0; return; }
    v.y += (-y * TRAMP.k - TRAMP.c * v.y) * dt;
    // a dished mat leans the ball back to the middle a touch, and holds its slide
    v.x += (-x * 1.2 - v.x * 0.5) * dt; v.z += (-z * 1.2 - v.z * 0.5) * dt; const k = 1 - 3 * dt; w.x *= k; w.y *= k; w.z *= k;
    if (rho > this.r) { v.x -= (x / rho) * 0.5 * dt; v.z -= (z / rho) * 0.5 * dt; }
    this.dip = -y; this.dx = x; this.dz = z;
  }
}

/** A robot mower minding its own business, with an open box of cuttings on its back. */
export const MOWER = Z_.mower;
class Mower extends ToyBody {
  f: Frame; pot: Pot; dir: V3; private from: V3; private to: V3; private secs: number; private start: number; way = 1;
  constructor(id: string, from: V3, to: V3, secs: number, start: number) {
    super(id, "mower"); this.clock = true; this.deck = null; this.from = from; this.to = to; this.secs = secs; this.start = start; const d = sub(to, from), l = Math.hypot(d.x, d.z) || 1; this.dir = v3(d.x / l, 0, d.z / l);
    this.f = frame({ ...from }, yawMat(Math.atan2(this.dir.x, this.dir.z))); const top = frame({ ...from }, this.f.m); top.v = this.f.v;
    this.pot = new Pot(id, "box", from, top, true);
    this.parts = [...this.pot.parts, collider(this.f, { k: "turned", pts: [0, MOWER.h - 0.01, 0.2, MOWER.h - 0.02, 0.28, 0.15, MOWER.r, 0.05], th: 0.01 }, id, "body", "plastic")];
    this.pose(0);
  }
  private pose(t: number) {
    const k = (t / this.secs + this.start) * Math.PI * 2, u = 0.5 - 0.5 * Math.cos(k), du = (Math.sin(k) * Math.PI) / this.secs; this.way = du >= 0 ? 1 : -1;
    const { f, from, to } = this; f.p.x = from.x + (to.x - from.x) * u; f.p.z = from.z + (to.z - from.z) * u; f.v.x = (to.x - from.x) * du; f.v.z = (to.z - from.z) * du;
    this.pot.f.p.x = f.p.x; this.pot.f.p.z = f.p.z; this.pot.f.p.y = f.p.y + MOWER.h;
  }
  private t = 0;
  step(dt: number) { this.t += dt; this.pose(this.t); }
  partOf(part: string, b: V3) { return part === "body" ? part : this.pot.partOf(part, b); }
  mouth() { return this.pot.mouth(); }
  holds(b: Ball) { return this.pot.holds(b); }
}

const add3 = (a: V3, b: V3) => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const mul3 = (a: V3, k: number) => v3(a.x * k, a.y * k, a.z * k);

/** Something that is not what it looks like (secrets.ts). How far along the opening is (seconds) is all the picture needs. */
export class SecretBox extends ToyBody {
  age = 0; f: Frame;
  constructor(t: ToyOf<"secret">) { super(t.id, "secret"); const H = HIDE[t.as]; this.f = frame(P(t.at), yawMat(t.yaw * DEG)); this.parts = [collider(this.f, { k: "box", c: P(H.c), h: P(H.h) }, t.id, "secret", H.surf)]; }
  step(dt: number) { if (this.age) this.age += dt; }
  hear(e: Ev, s: Sim) { if (!this.age && e.e === "hit" && e.toy === this.id) { this.age = 1e-4; s.tell({ e: "does", t: s.air, toy: this.id, what: "found", at: { ...this.f.p } }); } }
}

export type Makers = { [K in ToyKind]?: (t: ToyOf<K>, l: Level) => ToyBody };
/** The toys every world can use. */
const SHARED: Makers = {
  barrel: (t) => new Pot(t.id, "barrel", P(t.at)), bucket: (t) => new Pot(t.id, "bucket", P(t.at)),
  bin: (t) => new Bin(t.id, P(t.at), t.yaw, t.lid === "propped"),
  gnome: (t) => new Gnome(t.id, P(t.at), t.yaw),
  goal: (t) => new Goal(t.id, P(t.at), t.yaw, t.w, t.h),
  washing: (t) => new Washing(t.id, P(t.from), P(t.to), t.items),
  tyre: (t) => new Tyre(t.id, P(t.at), t.rope, t.yaw, t.swing),
  trampoline: (t) => new Trampoline(t.id, P(t.at), t.r),
  secret: (t) => new SecretBox(t),
  mower: (t) => new Mower(t.id, P(t.from), P(t.to), t.secs, t.start ?? 0),
};
export function buildToys(l: Level): ToyBody[] {
  const set = SETS[l.set]!, out = l.toys.map((t: Toy): ToyBody => {
    const make = (set.toys?.[t.kind] ?? SHARED[t.kind]) as ((t: Toy, l: Level) => ToyBody) | undefined;
    if (!make) throw new Error(`level ${l.id}: nobody knows how to make a ${t.kind}`); return make(t, l);
  });
  return [...out, ...(set.always?.(l) ?? [])];
}
export { ToyBody };
export type { Bin, Gnome, Goal, Mower, Pot, Trampoline, Tyre, Washing };
