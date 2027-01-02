/**
 * HOME FOR TEA: the race. Two kids, two balls, one fixed step, and nothing left to luck: the same thumb
 * always gives the same race. Your ball is the game's own ball in the game's own world (sim.ts): a foot
 * only ever changes how fast it goes, and whatever it meets on the way decides the rest.
 * No three.js here. The picture (components/toss/dash/) only reads.
 */
import { BALL_R, STEP } from "../../star/play3d/constants";
import { Sim } from "../sim";
import type { Car } from "../toys/street";
import { type Cat, type HomeWin, type Orange, type Shunt, Wheelie } from "../toys/dash";
import type { Ev, Kick, Level } from "../types";
import { clamp, type V3, v3 } from "../vec";
import { CAT, DARE, DEANO, END, type Gap, GAPS, home, lane, MINE, out, PUDDLES, room, SPILL, spot, STAND_Z, THEIRS, TURN, VAN, way } from "./course";

/** Metres a second: with the ball, chasing it, round the skip, and Deano's. */
export const PACE = { run: 4.7, sprint: 6.3, bend: 4.1, squeeze: 3.0, deano: 5.5, deanoHome: 5.15 };
/** One whole run cycle (two steps) carries a kid this far. */
const CYCLE = 2.9, FEET = 0.5, NUTMEG = 0.17, WAITS = 4.2, LUNGE = 0.55;

export type Act = "stand" | "run" | "kick" | "dare" | "sit" | "fist" | "sad" | "trip";
export interface Kid { s: number; lane: number; x: number; z: number; yaw: number; v: number; /** 0..1 through a run cycle */ phase: number; act: Act; /** seconds into it */ at: number; /** leaning into a turn */ lean: number }
export type Tell = { t: number } & ({ e: "touch"; k: number } | { e: "kick"; k: number } | { e: "lose"; why: string } | { e: "got" } | { e: "fresh" } | { e: "splash"; x: number; z: number; who: 0 | 1 } | { e: "meg" } | { e: "nick" } | { e: "spill" } | { e: "home"; who: 0 | 1 } | { e: "step"; who: 0 | 1 } | { e: "open"; gap: Gap["id"] } | { e: "turn" } | { e: "oof" });
export type Mode = "ready" | "feet" | "loose" | "kicked" | "stand" | "home";

const kid = (s: number, l: number): Kid => { const w = way(s); return { s, lane: l, x: w.x - w.fz * l, z: w.z + w.fx * l, yaw: Math.atan2(w.fx, w.fz), v: 0, phase: 0, act: "stand", at: 0, lean: 0 }; };
const near = (a: number, b: number, d: number) => a + clamp(b - a, -d, d);
type Say = Tell extends infer U ? (U extends Tell ? Omit<U, "t"> : never) : never;

export class Dash {
  readonly sim: Sim; /** the ball as it went in: from here on it is in your room */ inn: { p: V3; v: V3 } | null = null; t = 0; mode: Mode = "ready"; you = kid(0, 0.85); deano = kid(2.2, -0.9); /** where the ball is along the course, and how far off its middle */ sb = FEET; lb = 0.85;
  tells: Tell[] = []; /** Deano's ball */ his: V3 = v3(); stars: [boolean, boolean, boolean] = [false, false, false]; hisHome = -1; yourHome = -1; /** the lamps have been told to come on */ dusk = -1; /** the way out of here that is open now */ gap: Gap | null = null; /** how many goes you have had at the window */ tries = 0;
  private since = 0; private touchAt = -1; private read = 0; private until = 0; private dodge: { x: number; s: number; side: number } | null = null; private slowK = 1; private wet = [false, false]; private used = new Set<string>(); private hisKick = -1; private from = v3(); private dared = false; private passed = false; private megT = -1; private round = 0; private give = 0; private near_ = 0; private idle = 0;
  constructor(readonly level: Level) { this.sim = new Sim(level); this.sim.phase = "fly"; const w = way(FEET); this.sim.ball.p = v3(w.x - w.fz * 0.85, BALL_R, w.z + w.fx * 0.85); this.carry(0); }
  private tell(e: Say) { this.tells.push({ ...e, t: this.t } as Tell); }
  private get<X>(id: string) { return this.sim.toy(id) as unknown as X; }
  /** How slowly time goes just now (1 = as it is). */
  get slow() { const g = this.gap; if (this.yourHome >= 0) return this.t < this.yourHome + 0.12 ? 0.35 : 1; if (g && this.mode !== "kicked") return g.id === "window" ? 0.5 : 0.2; if (!this.passed && this.deano.act === "dare" && this.near_ < 3.4) return 0.42; return 1; }
  go() { if (this.mode !== "ready") return; this.mode = "feet"; this.you.act = "run"; this.deano.act = "run"; this.sim.air = 0; }
  /** The level a pull is read in right now (the same one the kick will use, so the dots never lie). */
  aim(): Level | null { const g = this.gap, p = this.sim.ball.p; if (!g || this.mode === "kicked" || this.mode === "home" || (g.id !== "window" && this.mode !== "feet")) return null; return spot(this.level, g, { x: p.x, y: Math.max(0, p.y - BALL_R), z: p.z }, way(this.you.s)); }
  kick(v: V3, w: V3, k: Kick) {
    const g = this.gap; if (!g || !this.aim()) return false; const b = this.sim.ball; b.v = { ...v }; b.w = { ...w }; this.mode = "kicked"; this.since = 0; this.you.act = "kick"; this.you.at = 0; this.used.add(g.id); if (g.id === "window") this.tries++; else this.gap = null; this.tell({ e: "kick", k: k.power }); return true;
  }

  /** One step. `want`: where the thumb would like the ball, metres off the middle (+ = right). */
  step(want: number) {
    const { sim } = this; this.t += STEP; this.since += STEP; sim.phase = "fly"; if (this.mode !== "ready") { this.push(want); this.run(); } sim.step(); sim.phase = "fly"; this.hear(); this.where(); if (this.mode !== "ready") { this.other(); this.things(); this.rules(); } this.carry(STEP);
  }
  // ------------------------------------------------------------ your ball
  /** Where the ball is on the course. */
  private where() { const p = this.sim.ball.p; for (let i = 0; i < 3; i++) { const w = way(this.sb); this.sb += clamp((p.x - w.x) * w.fx + (p.z - w.z) * w.fz, -1.2, 1.2); } this.sb = clamp(this.sb, -2, END + 20); const w = way(this.sb); this.lb = -(p.x - w.x) * w.fz + (p.z - w.z) * w.fx; }
  /** Where there is room for it: never into a parked car, and round the nose of the van. */
  private fit(l: number, s: number, feet: boolean): number {
    let [a, b] = room(s); const w = way(s), van = this.get<Shunt>("van"), side = w.fz < 0 ? 1 : -1; if (!van.away && side > 0 && w.z < VAN.z + (feet ? (this.mode === "kicked" ? 3.6 : 2.5) : 1.35) && w.z > VAN.z - 1.3) a = Math.max(a, van.nose + (feet ? 0.34 : 0.24)); void home;
    const d = this.dodge; if (d && s < d.s + 0.9) { const x = -(d.x - w.x) * w.fz; if (d.side > 0) a = Math.max(a, Math.min(b - 0.1, x + 0.62)); else b = Math.min(b, Math.max(a + 0.1, x - 0.62)); } else if (d) this.dodge = null; return clamp(l, a, Math.max(a, b));
  }
  private push(want: number) {
    const b = this.sim.ball, w = way(this.sb), you = this.you; let vf = b.v.x * w.fx + b.v.z * w.fz, vl = -b.v.x * w.fz + b.v.z * w.fx; const gap = this.sb - you.s, low = b.p.y < BALL_R + 0.12;
    if (this.mode === "feet") {
      const to = this.fit(want, this.sb + 0.7, false); vl += clamp((to - this.lb) * 62 - vl * 14, -30, 30) * STEP; vl = clamp(vl, -4.4, 4.4);
      // one touch a cycle, just hard enough to be back at your feet for the next
      const T_ = CYCLE / Math.max(2.2, you.v), rel = vf - you.v, drag = 3.6; vf -= clamp(rel, -1, 1) * 0 + (rel > 0 ? drag : rel < -0.4 ? -14 : -drag) * STEP; if (gap < FEET && this.t - this.touchAt > T_ * 0.45) { vf = you.v + (drag * T_) / 2; this.touchAt = this.t; this.tell({ e: "touch", k: Math.min(1, you.v / 5) }); } if (gap > 1.35) vf = Math.min(vf, you.v - 1.2); if (gap < 0.2) vf = Math.max(vf, you.v + 1.5);
      if (b.p.y > BALL_R + 0.02) b.v.y = Math.min(b.v.y, 1.2);
    } else if (this.mode === "loose") {
      if (low) { if (vf < 1.3) vf += 11 * STEP; else if (vf > you.v + 2.4) vf -= 7 * STEP; const to = this.fit(this.lb, this.sb + 0.35, false); vl += clamp((to - this.lb) * 40 - vl * 3, -22, 22) * STEP; }
    } else if (this.mode === "kicked") {
      if (low && this.since > 0.25) { const sp = Math.hypot(vf, vl), cut = Math.min(sp, (sp > 3 ? 3.4 : 1.2) * STEP) / (sp || 1); vf -= vf * cut; vl -= vl * cut; if (Math.abs(b.p.x) > 2.7 && b.p.z < 5) { const inn = b.p.x > 0 ? -1 : 1; vl += -inn * w.fz * 5 * STEP; } }
    } else if (this.mode === "stand") { const to = END + FEET; vf += clamp((to - this.sb) * 60 - vf * 14, -30, 30) * STEP; vl += clamp((0 - this.lb) * 60 - vl * 14, -30, 30) * STEP; }
    else return; b.v.x = vf * w.fx - vl * w.fz; b.v.z = vf * w.fz + vl * w.fx;
  }
  private lose(why: string, secs: number) { if (this.mode !== "feet") return; this.mode = "loose"; this.since = 0; this.until = secs; this.slowK = 0.62; this.tell({ e: "lose", why }); if (why !== "deano") { this.you.act = "trip"; this.you.at = 0; } }
  /** A new ball at your feet, the way the game always gives you one. */
  private fresh() { const b = this.sim.ball, w = way(this.you.s + FEET), y = this.you; b.p = v3(w.x - w.fz * y.lane, BALL_R + 0.02, w.z + w.fx * y.lane); b.v = v3(w.fx * y.v, 0, w.fz * y.v); b.w = v3(); this.sb = y.s + FEET; this.lb = y.lane; this.mode = this.you.s >= END - 0.02 ? "stand" : "feet"; this.since = 0; this.tell({ e: "fresh" }); }

  // ------------------------------------------------------------ you
  private run() {
    const y = this.you, gap = this.sb - y.s; y.at += STEP; let v = PACE.run; if (y.s > TURN[0] - 1.5 && y.s < TURN[1] + 0.5) v = PACE.bend; const van = this.get<Shunt>("van"), w0 = way(y.s);
    if (this.mode === "feet" && !van.away && w0.fz < 0 && w0.z < VAN.z + 2.6 && w0.z > VAN.z - 1.1) v = PACE.squeeze; if (this.mode === "kicked") v = this.since < 0.28 ? PACE.run : gap > 1.1 ? PACE.sprint : Math.max(1.2, PACE.run * clamp(gap / 0.8, 0.2, 1)); if (this.mode === "loose") v = gap > 1.3 ? 5.2 : gap < 0.35 ? 1.5 : 3.6;
    this.slowK = Math.min(1, this.slowK + STEP * 1.1); v *= this.slowK; for (const p of PUDDLES) if (((y.x - p.x) / p.rx) ** 2 + ((y.z - p.z) / p.rz) ** 2 < 1) v *= 0.5; if (y.s >= END - 1.4) v = Math.min(v, Math.sqrt(Math.max(0, END - y.s)) * 3.4);
    if (this.mode === "stand" || this.mode === "home" || (this.gap?.id === "window" && this.mode === "kicked")) v = 0; y.v = near(y.v, v, (v > y.v ? 9 : 14) * STEP); y.s = Math.min(END, y.s + y.v * STEP);
    const to = this.fit(this.mode === "stand" || this.mode === "home" || (this.mode === "kicked" && this.gap?.id === "window") ? -0.44 : this.mode === "feet" ? this.lb - 0.19 : clamp(this.lb, -2.6, 2.6), y.s + 0.25, true), d = this.deano; let l = to;
    if (d.act === "dare" || d.act === "sit") { const off = -(d.x - way(d.s).x) * way(d.s).fz, far = d.s - y.s; if (far > -0.6 && far < 2 && Math.abs(l - off) < 0.82) { /* one side of him, and stick to it */ this.round ||= this.lb > off + 0.2 ? 1 : -1; l = off + 0.82 * this.round; } } const was = y.lane; y.lane += clamp((l - y.lane) * (1 - Math.exp(-9 * STEP)), -4.6 * STEP, 4.6 * STEP);
    const w = way(y.s), side = (y.lane - was) / STEP, won = this.mode === "home" && this.t > this.yourHome + 0.35; y.x = w.x - w.fz * y.lane; y.z = w.z + w.fx * y.lane; const face = Math.atan2(w.fx - w.fz * (side / Math.max(3, y.v)) * 0.6, w.fz + w.fx * (side / Math.max(3, y.v)) * 0.6) + (won ? 2.75 : 0); /* and round he turns, to see what Deano makes of that */ y.yaw += clamp(Math.atan2(Math.sin(face - y.yaw), Math.cos(face - y.yaw)), -9 * STEP, 9 * STEP); y.lean += (clamp(-side * 0.05, -0.2, 0.2) - y.lean) * 8 * STEP;
    this.pace(y, 0); if (y.act === "kick" && y.at > 0.5) y.act = "run"; if (y.act === "trip" && y.at > 0.5) y.act = "run"; if (y.v < 0.25 && (y.act === "run" || y.act === "trip")) y.act = "stand"; else if (y.act === "stand" && y.v > 0.5) y.act = "run"; if (y.s >= END - 0.03 && this.mode === "feet") { this.mode = "stand"; this.since = 0; }
  }
  private pace(k: Kid, who: 0 | 1) { const was = k.phase; k.phase = (k.phase + (k.v * STEP) / (k.v > 5.2 ? CYCLE * 1.12 : CYCLE)) % 1; if (k.v > 1 && (Math.floor(was * 2) !== Math.floor(k.phase * 2))) { this.tell({ e: "step", who }); const p = PUDDLES.find((q) => ((k.x - q.x) / q.rx) ** 2 + ((k.z - q.z) / q.rz) ** 2 < 1); if (p) this.tell({ e: "splash", x: k.x, z: k.z, who }); } }

  // ------------------------------------------------------------ Deano
  private other() {
    const d = this.deano, y = this.you; d.at += STEP; let v = 0; this.near_ = Math.abs(d.s - y.s);
    if (d.act === "run") { v = d.s < DARE.s - 0.05 ? PACE.deano : PACE.deanoHome; if (!this.dared && d.s >= DARE.s - 1.6) v = Math.max(0.8, (DARE.s - d.s) * 4); if (d.s > END - 1.4) v = Math.min(v, Math.sqrt(Math.max(0, END - d.s)) * 3.4); if (!this.dared && d.s >= DARE.s - 0.06) { this.dared = true; d.act = "dare"; d.at = 0; v = 0; } }
    if (d.act === "dare") { const gone = this.passed || this.sb > d.s + 0.5 || d.at > WAITS; if (gone && this.megT < 0 && (this.passed ? this.t > this.near0 + 0.45 : true)) { d.act = "run"; d.at = 0; this.passed = true; } }
    if (this.megT >= 0 && d.act === "dare" && this.t > this.megT + 0.1) { d.act = "sit"; d.at = 0; this.tell({ e: "oof" }); } if (d.act === "sit" && d.at > 2.3) { d.act = "run"; d.at = 0; }
    if (d.act === "run" && d.s >= END - 0.03 && this.hisKick < 0) { this.hisKick = this.t + 0.35; d.act = "stand"; d.at = 0; }
    if (this.hisKick >= 0 && d.act === "stand" && this.t >= this.hisKick && this.hisHome < 0 && d.at < 90) { d.act = "kick"; d.at = 0; this.from = { ...this.his }; this.hisKick = this.t; }
    d.v = near(d.v, v, (v > d.v ? 8 : 16) * STEP); d.s = Math.min(END, d.s + d.v * STEP); const was = d.lane; d.lane = d.s >= DARE.s - 0.2 && d.s < DARE.s + 0.2 ? d.lane + (lane(DEANO, d.s) - d.lane) * 6 * STEP : lane(DEANO, d.s) + this.give; /* he runs his own race, but he steps round you and not through you */ const gapTo = d.lane - this.give - y.lane, shy = d.act !== "dare" && d.act !== "sit" && this.near_ < 2.6 && Math.abs(gapTo) < (d.s > END - 3 ? 1.02 : 0.72) ? (gapTo < 0 && y.lane > -1.7 || y.lane > 1.7 ? -1 : 1) * (d.s > END - 3 ? 1.02 : 0.72) - gapTo : 0; this.give += clamp((shy - this.give) * 7 * STEP, -3.2 * STEP, 3.2 * STEP); const w = way(d.s), side = d.v > 0.5 ? (d.lane - was) / STEP : 0; d.x = w.x - w.fz * d.lane; d.z = w.z + w.fx * d.lane;
    let face = Math.atan2(w.fx - w.fz * (side / Math.max(3, d.v)), w.fz + w.fx * (side / Math.max(3, d.v))); if (d.act === "sad" || d.act === "fist") face -= 2.7; if (d.act === "dare" || d.act === "sit") { face += Math.PI; if (d.act === "dare") { const b = this.sim.ball.p; face = this.passed ? face : Math.atan2(b.x - d.x, b.z - d.z); } } d.yaw += clamp(Math.atan2(Math.sin(face - d.yaw), Math.cos(face - d.yaw)), -11 * STEP, 11 * STEP); d.lean += (clamp(-side * 0.05, -0.2, 0.2) - d.lean) * 8 * STEP; this.pace(d, 1);
    // the moment of truth: where does the ball go by him?
    if (d.act === "dare" && !this.passed && this.sb > d.s && this.mode !== "ready") { this.passed = true; this.near0 = this.t; const p = this.sim.ball.p, off = Math.abs(p.x - d.x); if (p.y < 0.45 && off < NUTMEG) { this.megT = this.t; this.stars[2] = true; this.tell({ e: "meg" }); } else if (off < LUNGE && p.y < 0.6) { const b = this.sim.ball, k = p.x > d.x ? 1 : -1; b.v.x += k * 3.4; b.v.y = 1.3; b.v.z *= 0.45; this.tell({ e: "nick" }); this.lose("deano", 0.5); } }
    if (this.hisKick >= 0 && d.act === "kick" && this.hisHome < 0 && this.t > this.hisKick + 1.3) { this.hisHome = this.t; d.act = this.yourHome >= 0 ? "sad" : "fist"; d.at = 0; this.tell({ e: "home", who: 1 }); } if (this.yourHome >= 0 && d.act === "stand" && d.s >= END - 0.1) { /* still has his kick to take */ }
  }
  private near0 = 0;
  /** His ball is always at his feet: he is better than you, and he knows it. */
  private carry(dt: number) {
    const d = this.deano, w = way(d.s), h = this.his, c = dt ? 1 - Math.exp(-dt * 22) : 1; if (this.hisKick >= 0 && this.t >= this.hisKick && (d.act === "kick" || this.hisHome >= 0)) { const u = Math.min(1.12, (this.t - this.hisKick) / 1.3), a = this.from; h.x = a.x + (THEIRS.x - a.x) * u; h.z = a.z + (THEIRS.z - a.z) * u; h.y = a.y + (4.05 - a.y) * u + 4 * 1.9 * u * (1 - u); return; }
    let f = FEET + 0.05 + 0.2 * Math.sin(d.phase * Math.PI * 2) ** 2, l = 0.04; if (d.act === "dare") { f = 0.1; l = 0.62; } else if (d.act === "sit") { f = 0.35; l = 0.75; } else if (d.v < 0.4) f = FEET; const x = d.x + w.fx * f - w.fz * l, z = d.z + w.fz * f + w.fx * l; h.x += (x - h.x) * c; h.z += (z - h.z) * c; h.y = BALL_R;
  }

  // ------------------------------------------------------------ everything else
  /** What the ball has run into. */
  private hear() {
    const ev: Ev[] = this.sim.events; for (; this.read < ev.length; this.read++) { const e = ev[this.read]; if (e.e === "in") { this.yourHome = this.t; this.inn = { p: { ...this.sim.ball.p }, v: { ...this.sim.ball.v } }; this.mode = "home"; this.gap = null; this.stars[0] = true; this.stars[1] = this.hisHome < 0; this.you.act = "fist"; this.you.at = 0; this.tell({ e: "home", who: 0 }); if (this.deano.act !== "sit") { /* he still has to get there */ } continue; } if (e.e !== "hit") continue;
      const toy = this.sim.toy(e.toy), b = this.sim.ball; if (toy instanceof Wheelie) { const w = way(this.sb), side = b.p.x > toy.at.x ? 1 : -1; if (!toy.down && e.speed > 0.5) { toy.knock(w.fx * 0.8 - side * 0.5, w.fz, this.sim); } if (this.mode !== "kicked" || this.since > 0.3) { b.v.x = side * 2.3; b.v.y = Math.max(b.v.y, 1.5); b.v.z = w.fz * 1.6; this.dodge = { x: toy.at.x, s: this.sb, side: side * (w.fz < 0 ? 1 : -1) }; } this.lose("bin", 0.42); }
      else if (e.toy.startsWith("orange") && this.mode === "feet" && e.speed > 0.9) { b.v.y = Math.max(b.v.y, 1.1); this.lose("orange", 0.28); } else if ((e.toy === "van" || e.toy === "car" || e.toy.startsWith("car")) && this.mode === "feet" && e.speed > 1) this.lose("van", 0.35); }
  }
  private things() {
    const y = this.you, d = this.deano, sim = this.sim, w = way(y.s); for (const k of [y, d]) for (const t of sim.toys) { if (t instanceof Wheelie && !t.down && (t.at.x - k.x) ** 2 + (t.at.z - k.z) ** 2 < 0.2) { const q = way(k.s); t.knock(q.fx + (t.at.x - k.x) * 0.8, q.fz, sim); if (k === y) { this.slowK = 0.6; y.act = "trip"; y.at = 0; this.tell({ e: "lose", why: "bin" }); } } }
    if (d.s > out(SPILL.z) - 0.3 && !this.used.has("spill")) { this.used.add("spill"); for (const t of sim.toys) if (t.kind === "orange") (t as Orange).spill(); this.tell({ e: "spill" }); }
    for (const t of sim.toys) if (t.kind === "orange") { const p = (t as Orange).f.p; for (const k of [y, d]) { const dx = p.x - k.x, dz = p.z - k.z; if (dx * dx + dz * dz < 0.045 && k.v > 1) (t as Orange).shove(dx * 5 + way(k.s).fx * 1.4, dz * 5 + way(k.s).fz * 1.4); } }
    const cat = this.get<Cat>("cat"); if (cat.ran < 0 && y.s > out(CAT.z) - 3.6) cat.scare(this.lb > CAT.x ? -1 : 1, sim); void w;
    if (y.s > out(VAN.z) + 12) this.get<Shunt>("van").leave(); if (this.dusk < 0 && y.s > TURN[0] - 1) { this.dusk = this.t; this.tell({ e: "turn" }); }
  }
  private rules() {
    const y = this.you, b = this.sim.ball, gap = this.sb - y.s; if (this.mode === "home") return; const g = GAPS.find((x) => this.sb > x.a && this.sb < x.b && !(this.used.has(x.id) && x.id !== "window")) ?? null; if (g?.id !== this.gap?.id) { this.gap = g; if (g) this.tell({ e: "open", gap: g.id }); }
    if (this.mode === "loose") { if (this.since > this.until && Math.abs(gap) < 1 && b.p.y < 0.4 && Math.abs(this.lb - y.lane) < 1.1) { this.mode = "feet"; this.tell({ e: "got" }); } else if (this.since > 2.6) this.fresh(); }
    if (this.mode === "kicked") {
      const atWindow = this.gap?.id === "window"; if (atWindow) { if (this.since > 2.9 || (this.since > 0.9 && b.p.z > 13.6 && b.p.y < 1.4) || (this.since > 0.8 && Math.hypot(b.v.x, b.v.y, b.v.z) < 0.9)) this.fresh(); return; }
      if (this.since > 0.4 && gap < 0.95 && gap > -0.9 && b.p.y < 0.5 && Math.abs(this.lb - y.lane) < 0.9) { this.mode = "feet"; this.tell({ e: "got" }); } else if (this.since > 4.2 || gap < -1.4 || Math.abs(b.p.x) > 4.85 || (b.p.y > 0.6 && Math.hypot(b.v.x, b.v.y, b.v.z) < 0.25)) this.fresh(); this.idle = 0;
    }
  }
  /** Over: you are in, and so is he (or you have waited long enough to see it). */
  get over() { return this.yourHome >= 0 && this.t > this.yourHome + 1.5; }
}
export type { Car, HomeWin };
export { MINE, STAND_Z };
