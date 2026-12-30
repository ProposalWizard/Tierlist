/** The Rooftops' own toys. Sizes are in rooftops.json, which the shapes were modelled from. */
import { BALL_R, G } from "../../star/play3d/constants";
import S from "../sets/rooftops.json";
import { type Collider, collider, type Frame, frame, toLocal } from "../shapes";
import type { Ball, Sim } from "../sim";
import { slopes, ToyBody } from "../toybody";
import type { Makers } from "../toys";
import type { Ev, P3 } from "../types";
import { clamp, rot, type V3, v3 } from "../vec";
import Z from "./rooftops.json";
import { STREET_MAKERS } from "./street";

declare module "../types" {
  interface ToyKinds {
    /** The tray on the crane's hook. `swing`: to and fro for ever, or once `from` → `to` and stop there. The ball can ride on it. */
    hook: { from: P3; to: P3; secs: number; swing?: boolean };
    /** A goods train of open wagons with no end to it, going by at `speed` (metres a second, − = to the left). */
    train: { at: P3; speed: number };
    /** Hot air out of the roof: it throws the ball straight up, `high` metres or so. */
    vent: { at: P3; high: number };
    /** The skylight: a soft ball bounces off, a hard one goes through and lands on the bed. */
    skylight: object;
    /** The big red button on the stair hut. The city's lights are out until you hit it. */
    power: object;
    /** Wind over the roofs, metres a second a second. The sock shows it. */
    wind: { at: P3; x: number; z: number };
  }
}
export const ROOF_TOYS = Z;
const P = (a: P3): V3 => v3(a[0], a[1], a[2]), Y = v3(0, 1, 0), X = v3(1, 0, 0);
const box = (f: Frame, id: string, part: string, surf: Parameters<typeof collider>[4], c: [number, number, number], h: [number, number, number]): Collider => collider(f, { k: "box", c: v3(...c), h: v3(...h) }, id, part, surf);
/** Four sides and a floor, half sizes w and d. */
const tray = (f: Frame, id: string, x: number, q: { w: number; d: number; h: number; floor: number }, sf: "wood" | "steel", on: "seat" | "leaf") => { const m = q.h / 2, t = 0.03; return [box(f, id, "floor", on, [x, q.floor / 2, 0], [q.w, q.floor / 2, q.d]), box(f, id, "side", sf, [x + q.w - t, m, 0], [t, m, q.d]), box(f, id, "side", sf, [x - q.w + t, m, 0], [t, m, q.d]), box(f, id, "side", sf, [x, m, q.d - t], [q.w, m, t]), box(f, id, "side", sf, [x, m, -q.d + t], [q.w, m, t])]; };
const calm = (b: Ball, f: Frame, up: number) => { const x = b.v.x - f.v.x, y = b.v.y - f.v.y, z = b.v.z - f.v.z; return (x * x + y * y + z * z) / 2 < G * (up + BALL_R * 0.5); };

export class Hook extends ToyBody {
  f: Frame; private told = false; private t = 0;
  constructor(id: string, private from: V3, private to: V3, private secs: number, private swing: boolean) {
    super(id, "hook"); this.clock = this.sags = true; const q = Z.hook, f = (this.f = frame({ ...from })); this.deck = f; this.parts = tray(f, id, 0, q, "wood", "seat");
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.parts.push(collider(f, { k: "rod", a: v3(a * (q.w - 0.04), q.h, b * (q.d - 0.04)), b: v3(0, q.eye, 0), r: 0.014 }, id, "chain", "steel")); this.place();
  }
  private place() {
    const T = this.secs, x = this.t / T, c = clamp(x, 0, 1), k = this.swing ? 0.5 - 0.5 * Math.cos(x * 2 * Math.PI) : c * c * (3 - 2 * c), v = this.swing ? (Math.PI / T) * Math.sin(x * 2 * Math.PI) : (6 * c * (1 - c)) / T;
    const { p, v: V } = this.f, A = this.from, B = this.to; p.x = A.x + (B.x - A.x) * k; p.y = A.y + (B.y - A.y) * k; p.z = A.z + (B.z - A.z) * k; V.x = (B.x - A.x) * v; V.y = (B.y - A.y) * v; V.z = (B.z - A.z) * v;
  }
  /** The boards sag a little in the middle: a ball that has landed rolls there. */
  ball(dt: number, s: Sim) { if (s.phase === "in" && s.level.target === this.id && s.ball.p.y - this.f.p.y < 0.24) slopes(s.ball, this.f.v, s.ball.p.x - this.f.p.x, s.ball.p.z - this.f.p.z, dt); }
  step(dt: number, s: Sim) { this.t += dt; this.place(); if (!this.told && s.phase === "fly") { this.told = true; const { v } = this.f; if (s.ride === this && Math.hypot(v.x, v.y, v.z) > 0.5) s.tell({ e: "does", t: 0, toy: this.id, what: "moving", at: { ...this.f.p } }); } }
  partOf(part: string, b: V3) { if (part !== "side") return part; const q = toLocal(this.f, b), { w, d, h } = Z.hook; return q.y > h ? "rim" : Math.abs(q.x) < w && Math.abs(q.z) < d ? "inside" : "outside"; }
  mouth() { const { w, d, h } = Z.hook; return { p: v3(this.f.p.x, this.f.p.y + h, this.f.p.z), r: Math.min(w, d), n: Y, box: [w, d] as [number, number], u: rot(this.f.m, X) }; }
  holds(b: Ball) { const q = toLocal(this.f, b.p), { w, d, h, floor } = Z.hook; return q.y < h && q.y > floor && Math.abs(q.x) < w && Math.abs(q.z) < d && calm(b, this.f, h - q.y); }
}

/** Every wagon is the same, so when the first has gone a wagon's length the whole train steps back by one and nobody can tell. */
export class Train extends ToyBody {
  f: Frame; private x0: number;
  constructor(id: string, at: V3, private speed: number) { super(id, "train"); this.clock = true; this.f = frame({ ...at }); this.x0 = at.x; this.f.v.x = speed; const q = Z.wagon, m = (q.n - 1) / 2; for (let i = -m; i <= m; i++) this.parts.push(...tray(this.f, id, i * q.gap, q, "steel", "leaf")); }
  step(dt: number) { const g = Z.wagon.gap, p = this.f.p; p.x += this.speed * dt; if (p.x < this.x0 - g / 2) p.x += g; else if (p.x > this.x0 + g / 2) p.x -= g; }
  private at(b: V3) { const q = toLocal(this.f, b), g = Z.wagon.gap; q.x -= Math.round(q.x / g) * g; return q; }
  partOf(part: string, b: V3) { if (part !== "side") return part; const q = this.at(b), { w, d, h } = Z.wagon; return q.y > h ? "rim" : Math.abs(q.x) < w && Math.abs(q.z) < d ? "inside" : "outside"; }
  mouth() { const { w, d, h } = Z.wagon, p = this.f.p; return { p: v3(p.x, p.y + h, p.z), r: d, n: Y, box: [w, d] as [number, number], u: X }; }
  holds(b: Ball) { const q = this.at(b.p), { w, d, h, floor } = Z.wagon; return q.y < h && q.y > floor && Math.abs(q.x) < w && Math.abs(q.z) < d && calm(b, this.f, h - q.y); }
}

export class Vent extends ToyBody {
  /** Seconds since the ball was last in it (−1 = never). */ blew = -1; private n = 0; private up: number;
  constructor(id: string, readonly at: V3, readonly high: number) { super(id, "vent"); const { w, h } = Z.vent; this.up = Math.sqrt(2 * G * high); this.parts = [box(frame(at), id, "box", "metal", [0, h / 2, 0], [w, h / 2, w])]; }
  step(dt: number) { if (this.blew >= 0) this.blew += dt; }
  ball(dt: number, s: Sim) {
    const { p, v } = s.ball, x = p.x - this.at.x, z = p.z - this.at.z, y = p.y - this.at.y - Z.vent.h; if (x * x + z * z > Z.vent.r ** 2 || y < 0 || y > 2.2 || v.y > this.up) return;
    if (this.blew < 0 || this.blew > 0.5) s.tell({ e: "does", t: s.air, toy: this.id, what: "blow", at: { ...p } }), this.n++; this.blew = 0; const up = this.up * 0.7 ** (this.n - 1); if (v.y > up) return; // a ball that drops straight back gets less and less
    v.y = Math.min(up, v.y + (G + (up * up) / 1.6) * dt * 4); // it leaves the top going fast enough for `high`
  }
}

export class Skylight extends ToyBody {
  /** Seconds since it broke, and since the ball reached the bed (−1 = not yet). */ broken = -1; woke = -1; readonly y = S.roofs.b.y + S.skylight.curb;
  constructor(id: string) { super(id, "skylight"); const q = S.skylight; this.parts = [box(frame(v3(q.x, this.y, q.z)), id, "pane", "glass", [0, -0.01, 0], [q.w, 0.01, q.d])]; }
  step(dt: number) { if (this.broken >= 0) this.broken += dt; if (this.woke >= 0) this.woke += dt; }
  ball(_dt: number, s: Sim) {
    const { p, v } = s.ball, q = S.skylight; if (this.broken >= 0 || p.y - BALL_R > this.y + 0.06 || p.y < this.y || v.y > -5 || Math.abs(p.x - q.x) > q.w || Math.abs(p.z - q.z) > q.d) return;
    this.broken = 0; this.parts = []; v.x *= 0.5; v.y *= 0.7; v.z *= 0.5; s.parts = s.toys.flatMap((t) => t.parts); s.tell({ e: "does", t: s.air, toy: this.id, what: "smash", at: { x: p.x, y: this.y, z: p.z } });
  }
  hear(e: Ev, s: Sim) { if (this.woke < 0 && e.e === "hit" && e.toy === "bed") { this.woke = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "light", at: { ...e.at } }); } }
  mouth() { const q = S.skylight; return { p: v3(q.x, this.y, q.z), r: q.d, n: Y, box: [q.w, q.d] as [number, number], u: X }; }
  holds(b: Ball) { const q = S.skylight; return this.broken >= 0 && b.p.y < this.y - 0.3 && Math.abs(b.p.x - q.x) < q.w && Math.abs(b.p.z - q.z) < q.d; }
}

export class Power extends ToyBody {
  /** Seconds since the button went in (−1 = the city is dark). */ on = -1;
  constructor(id: string) { super(id, "power"); this.keeps = false; }
  step(dt: number) { if (this.on >= 0) this.on += dt; }
  hear(e: Ev, s: Sim) { if (this.on < 0 && e.e === "hit" && e.toy === "button") { this.on = 0; s.tell({ e: "does", t: s.air, toy: this.id, what: "on", at: { ...e.at } }); } }
  mouth() { const [x, y, z] = S.switch.at; return { p: v3(x, y, z + 0.1), r: S.switch.r, n: v3(0, 0, 1) }; }
  holds() { return this.on >= 0; }
}

export class Wind extends ToyBody {
  constructor(id: string, readonly at: V3, readonly x: number, readonly z: number) { super(id, "wind"); }
  ball(dt: number, s: Sim) { if (s.phase !== "fly" || s.rolling) return; s.ball.v.x += this.x * dt; s.ball.v.z += this.z * dt; }
}

export const ROOF_MAKERS: Makers = {
  skip: STREET_MAKERS.skip, crate: STREET_MAKERS.crate, dish: STREET_MAKERS.dish,
  hook: (t) => new Hook(t.id, P(t.from), P(t.to), t.secs, !!t.swing), train: (t) => new Train(t.id, P(t.at), t.speed),
  vent: (t) => new Vent(t.id, P(t.at), t.high), skylight: (t) => new Skylight(t.id), power: (t) => new Power(t.id), wind: (t) => new Wind(t.id, P(t.at), t.x, t.z),
};
