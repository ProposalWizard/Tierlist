/**
 * THE MATCH once you have broken in: you attack, they attack, on their pitch. Also every drill. Its own small-sided rules (a fully 3D game,
 * RUL-3D-001) on the shared ball: size, gravity, bounce and how a skill strikes a ball come from lib/star/play3d.
 * Every attack is played towards y = 0; metres. No dice decide a save, a block or a tackle: only where bodies and the ball are.
 */
import { BALL_R, G, JOG_SPEED, sprintSpeed, strikeNumbers } from "../../star/play3d/constants";
import { newBall, stepBall3d, type Ball3, type GoalShape } from "../../star/play3d/ball";
import { gauss, makeRng, type Rng } from "../../star/play3d/rng";
import type { Footballer } from "./men";
export const STEP = 1 / 60, HALF_W = 12, LONG = 30, GOAL: GoalShape = { x1: -2.6, x2: 2.6, h: 2.15, back: 1.5 };
export interface Man { who: Footballer; x: number; y: number; vx: number; vy: number; face: number; ph: number; tx: number; ty: number; think: number; /** 0 = not, else seconds since */ kick: number; down: number }
export interface Dive { /** where the hands are going, from the middle of the body: across (as he faces the ball), up */ dx: number; dz: number; t: number }
export interface Keeper extends Man { dive: Dive | null; reach: number; quick: number; react: number; wait: number; /** which way he faces: straight at the ball, so he dives across its path */ turn: number }
export type End = "goal" | "saved" | "wide" | "over" | "post" | "blocked" | "tackled" | "cut out" | "time";
export type Phase = "ready" | "play" | "after" | "done";
export interface Go { mine: boolean; end: End | null; scorer: Footballer | null }
export type Heard = { kind: "kick"; hard: number } | { kind: "bounce" } | { kind: "frame" } | { kind: "end"; end: End; mine: boolean; x: number; y: number; z: number } | { kind: "touch" } | { kind: "start"; mine: boolean };
export const GO_TIME = 15, READY = 1.1, AFTER = 2.1, WIND = 0.62;
const len = Math.hypot, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), turn = (a: number, b: number, k: number) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + clamp(d, -k, k); };
/** how far a point is from the line a to b, on the grass */
const off = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1); return { d: len(ax + dx * t - x, ay + dy * t - y), t }; };
const man = (who: Footballer): Man => ({ who, x: 0, y: 0, vx: 0, vy: 0, face: 0, ph: 0, tx: 0, ty: 0, think: 0, kick: 0, down: 0 });
export const glove = (who: Footballer): Keeper => ({ ...man(who), dive: null, reach: 1.15 + who.skills.keep * 0.0065, quick: 3.1 + who.skills.keep * 0.018, react: 0.34 - who.skills.keep * 0.0013, wait: 0, turn: 0 });
/** Across from where he stands (in his own left and right) and up: where the keeper's hands and body are `t` into a dive. */
export function stretch(k: Keeper): { hx: number; hz: number; bx: number; bz: number } {
  const d = k.dive; if (!d) return { hx: 0, hz: 1.25, bx: 0, bz: 0.95 }; const far = len(d.dx, d.dz) || 1, go = Math.min(far, k.quick * d.t), hx = (d.dx / far) * go, hz = Math.max(0.18, 1 + (d.dz / far) * go); return { hx, hz, bx: (d.dx / far) * Math.max(0, go - 0.95), bz: Math.max(0.3, 0.95 + ((d.dz / far) * Math.max(0, go - 0.95)) * 0.8 - Math.max(0, d.t - 0.35) * 0.5) };
}
/** A strike as the thumb gives it: across and strength (0 to 1; past 1 it climbs over the bar). */
export function struck(b: Ball3, who: Footballer, ang: number, pull: number, miss = 0): Ball3 {
  const p = clamp(pull, 0.12, 1.2), n = strikeNumbers(0.42 + Math.min(1, p) * 0.5, { cx: 0, cy: -0.95 + p * 0.98 + (p > 1 ? (p - 1) * 3 : 0) }, who.skills.shot, 78), a = ang + miss; return { ...b, z: Math.max(b.z, BALL_R), vx: Math.sin(a) * n.Sh, vy: -Math.cos(a) * n.Sh, vz: n.vz * (0.35 + p * 0.62), spin: 0, topspin: 0, inNet: false };
}
/** Where a ball now on its way crosses the goal line, and when. */
export function crossing(b: Ball3): { x: number; z: number; t: number } | null { const c = { ...b }; for (let t = 0; t < 2.5; t += STEP) { stepBall3d(c, STEP, null); if (c.y <= 0) return { x: c.x, z: c.z, t }; if (len(c.vx, c.vy) < 0.5) return null; } return null; }

export class Match {
  phase: Phase = "ready"; t = 0; go = 0; score: [number, number] = [0, 0]; list: Go[]; /** the four or fewer who attack, the ones who stop them, the one in goal */ atk: Man[] = []; def: Man[] = []; keeper!: Keeper; ball: Ball3 = newBall(0, 20); has = 0; to = -1; flying: "pass" | "shot" | null = null; from = 0; heard: Heard[] = [];
  /** the thumb is pulling back */ aiming = false; wind = -1; /** where their next shot is going */ mark: [number, number] = [0, 1]; press = 0; clock = 0; private shotAt = 0; private rng: Rng; private hold = 0; private plan = 0; private touched = 0;
  readonly mine: { out: Footballer[]; goal: Footballer }; readonly theirs: { out: Footballer[]; goal: Footballer }; /** the man you sent, where to, and for how much longer */ sent: { i: number; x: number; y: number; on: number; left: number } | null = null; /** men who went in and were sold: how long they are still on their heels */ readonly beat = new Map<number, number>();
  constructor(us: Footballer[], them: Footballer[], seed: number, goes = [true, false, true, false, true]) {
    this.rng = makeRng(seed); const inGoal = us.find((f) => f.keeper) ?? [...us].sort((a, b) => b.skills.keep - a.skills.keep)[0]; this.mine = { goal: inGoal, out: us.length > 1 ? us.filter((f) => f !== inGoal) : us }; this.theirs = { goal: them.find((f) => f.keeper)!, out: them.filter((f) => !f.keeper) }; this.list = goes.map((mine) => ({ mine, end: null, scorer: null })); this.set();
  }
  get now() { return this.list[this.go]; }
  /** how fast time runs: slow while you aim, and while their shot is coming, so a thumb can answer */
  get rate() { return this.phase !== "play" ? 1 : this.aiming && this.flying === null ? 0.3 : !this.now.mine && (this.flying === "shot" || this.wind >= 0) ? 0.55 : 1; }
  private set() {
    const m = this.now.mine, a = m ? this.mine : this.theirs, d = m ? this.theirs : this.mine, R = this.rng; this.atk = a.out.map(man); this.def = (d.out.length === 1 && d.out[0] === d.goal ? [] : d.out).map(man); this.keeper = glove(d.goal); this.keeper.y = 0.7; if (!m) { /* your own hands on him: he goes further and faster than he would by himself */ this.keeper.reach += 0.18; this.keeper.quick *= 1.18; } this.beat.clear(); this.keeper.face = 0;
    const n = this.atk.length, first = Math.floor(R() * n); this.atk.forEach((q, i) => { q.x = n === 1 ? (R() - 0.5) * 13 : (i / (n - 1) - 0.5) * 12.5 + (R() - 0.5) * 1.5; q.y = LONG - 6 - (i % 2) * 3 - R() * 1.6; q.tx = q.x; q.ty = q.y; q.face = Math.PI; }); this.has = first; this.atk[first].y = LONG - 3.5;
    const D = this.def.length; this.def.forEach((q, i) => { q.x = (D === 1 ? 0 : (i / (D - 1) - 0.5) * 11) + (R() - 0.5) * 2; q.y = 9.5 + (i % 2) * 3.4 + (R() - 0.5) * 1.6; q.tx = q.x; q.ty = q.y; q.face = 0; }); const c = this.atk[first]; this.ball = newBall(c.x, c.y - 0.55); this.flying = null; this.wind = -1; this.to = -1; this.press = 0; this.clock = 0; this.aiming = false; this.sent = null; this.hold = 0; this.plan = 1.1 + R() * 0.9; this.phase = "ready"; this.t = 0; this.touched = 0;
  }
  private say(end: End) { const g = this.now; if (g.end) return; g.end = end; if (end === "goal") { g.scorer = this.atk[this.from]?.who ?? null; this.score[g.mine ? 0 : 1]++; } this.phase = "after"; this.t = 0; this.aiming = false; this.heard.push({ kind: "end", end, mine: g.mine, x: this.ball.x, y: this.ball.y, z: this.ball.z }); }
  /** Can he be found with a pass, and how safely: metres the nearest of them is from its line. */
  lane(i: number) { const b = this.ball, q = this.atk[i], T = len(q.x - b.x, q.y - b.y) / 13; return this.def.reduce((m, d) => { const o = off(b.x, b.y, q.x + q.vx * T, q.y + q.vy * T, d.x, d.y); return Math.min(m, o.d - (o.t < 0.12 ? 0 : 0.2)); }, 9); }
  /** How clear the way to a spot in the goal is. */
  clear(x: number) { const b = this.ball; return this.def.reduce((m, d) => (d.y > b.y ? m : Math.min(m, off(b.x, b.y, x, 0, d.x, d.y).d)), 9); }
  pass(i: number) {
    if (this.phase !== "play" || this.flying || i === this.has || !this.atk[i] || this.wind >= 0) return false; const c = this.atk[this.has], q = this.atk[i], b = this.ball, D = len(q.x - b.x, q.y - b.y), v = clamp(8.5 + D * 0.42, 9.5, 17), T = D / (v * 0.93), wild = gauss(this.rng) * (100 - c.who.skills.pass) * 0.0006, x = clamp(q.x + q.vx * T * 0.9, -HALF_W, HALF_W), y = Math.max(2, q.y + q.vy * T * 0.9), a = Math.atan2(x - b.x, y - b.y) + wild;
    b.vx = Math.sin(a) * v; b.vy = Math.cos(a) * v; b.vz = 0; this.from = this.has; this.to = i; this.has = -1; this.flying = "pass"; this.touched = 0; c.kick = 0.001; c.face = a; q.tx = x; q.ty = y; this.press = 0; this.heard.push({ kind: "kick", hard: 0.3 }); return true;
  }
  /** `ang`: 0 = straight at the goal line, plus = to the right. */
  shoot(ang: number, pull: number) {
    if (this.phase !== "play" || this.flying || this.has < 0) return false; const c = this.atk[this.has], s = c.who.skills; this.ball = struck(this.ball, c.who, ang, pull, (gauss(this.rng) * ((100 - s.shot) * 0.022 + 0.35) * Math.PI) / 180); this.off(c, ang); return true;
  }
  private off(c: Man, ang: number) { this.from = this.has; this.has = -1; this.flying = "shot"; this.touched = 0; c.kick = 0.001; c.face = Math.PI - ang; this.aiming = false; this.wind = -1; this.keeper.wait = 0; this.shotAt = 0; this.heard.push({ kind: "kick", hard: Math.min(1, len(this.ball.vx, this.ball.vy) / 28) }); }
  /** Your swipe: across and up, in metres of dive. */
  dive(dx: number, dz: number) { const k = this.keeper; if (this.phase !== "play" || this.now.mine || k.dive) return false; const l = len(dx, dz) || 1, r = clamp(l, 0.5, k.reach); k.dive = { dx: (dx / l) * r, dz: clamp((dz / l) * r, -0.85, 1.35), t: 0 }; this.heard.push({ kind: "touch" }); return true; }
  /** Your tap when they attack: the nearest of yours runs there, or at a man (`on`). */
  send(x: number, y: number, on = -1) { if (this.phase !== "play" || this.now.mine || this.flying === "shot") return -1; const free = this.def.map((q, i) => ({ i, d: this.beat.has(i) ? 99 : len(q.x - x, q.y - y) })).sort((p, q) => p.d - q.d)[0], n = { j: free && free.d < 99 ? free.i : -1 }; if (n.j < 0 || this.sent?.i === n.j && this.sent.on === on) return -1; this.sent = { i: n.j, x, y, on, left: 1.5 }; this.heard.push({ kind: "touch" }); return n.j; }
  private run(m: Man, top: number, ax = 10) { const dx = m.tx - m.x, dy = m.ty - m.y, d = len(dx, dy), v = Math.min(top, d * 3.2), wx = d > 0.05 ? (dx / d) * v : 0, wy = d > 0.05 ? (dy / d) * v : 0, ex = wx - m.vx, ey = wy - m.vy, e = len(ex, ey), k = Math.min(1, (ax * STEP) / (e || 1)); m.vx += ex * k; m.vy += ey * k; m.x = clamp(m.x + m.vx * STEP, -HALF_W, HALF_W); m.y = clamp(m.y + m.vy * STEP, 0.6, LONG); const s = len(m.vx, m.vy); if (s > 0.5) m.face = turn(m.face, Math.atan2(m.vx, m.vy), 9 * STEP); m.ph += s * STEP * 2.3; if (m.kick) m.kick = m.kick > 0.6 ? 0 : m.kick + STEP; }
  private apart() { const all = [...this.atk, ...this.def]; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, d = len(dx, dy) || 0.01, r = 0.72; if (d < r) { const k = ((r - d) / 2 / d); a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } } }
  private near(x: number, y: number) { let j = -1, d = 99; this.def.forEach((q, i) => { if (this.beat.has(i)) return; const e = len(q.x - x, q.y - y); if (e < d) { d = e; j = i; } }); return { j, d }; }
  /** Those without the ball look for a spot where they can be found. */
  private support(q: Man, i: number) { q.think -= STEP; if (q.think > 0) return; const R = this.rng; q.think = 0.45 + R() * 0.35; const b = this.ball, n = this.atk.length, side = n === 1 ? 0 : (i / (n - 1) - 0.5) * 13; let best = -9; for (let k = 0; k < 7; k++) { const x = clamp(clamp(q.x + (R() - 0.5) * 9, b.x - 7, b.x + 7), -HALF_W + 1, HALF_W - 1), y = clamp(q.y - 1.6 + (R() - 0.6) * 7, 3.6, Math.max(5, Math.min(LONG - 3, b.y + 1))), open = this.near(x, y).d, way = this.def.reduce((m, d) => Math.min(m, off(b.x, b.y, x, y, d.x, d.y).d), 4), mates = this.atk.reduce((m, a) => (a === q ? m : Math.min(m, len(a.x - x, a.y - y))), 6), v = Math.min(open, 4) * 0.8 + Math.min(way, 2.5) * 1.1 + Math.min(mates, 5) * 0.5 - y * 0.13 - Math.abs(x - side) * 0.14; if (v > best) { best = v; q.tx = x; q.ty = y; } } }
  step() {
    this.t += STEP; if (this.phase === "done") return; const b = this.ball, mine = this.now.mine;
    if (this.phase === "ready") { if (this.t >= READY) { this.phase = "play"; this.t = 0; this.heard.push({ kind: "start", mine }); } return; }
    if (this.phase === "after") { stepBall3d(b, STEP, GOAL).forEach((e) => this.hear(e.kind)); const k = this.keeper; if (k.dive) k.dive.t += STEP; const won = this.now.end === "goal"; [...this.atk, ...this.def].forEach((m) => { const up = this.atk.includes(m) ? won : !won; if (up && this.t > 0.25) { const s = this.atk[this.from] ?? m; m.tx = m.x + (s.x - m.x) * 0.6; m.ty = m.y + (s.y - m.y) * 0.6; } else { m.tx = m.x; m.ty = m.y; } this.run(m, 3); }); this.apart(); if (this.t >= AFTER) { if (this.go + 1 >= this.list.length) { this.phase = "done"; } else { this.go++; this.set(); } } return; }
    this.clock += STEP; const D = this.def, A = this.atk;
    // ── the ball
    if (this.flying) {
      const got = stepBall3d(b, STEP, this.flying === "shot" ? GOAL : null); this.touched += STEP; got.forEach((e) => this.hear(e.kind)); if (got.some((e) => e.kind === "goal")) return this.say("goal"); if (got.some((e) => e.kind === "byline")) return this.say(b.z > GOAL.h ? "over" : "wide");
      if (Math.abs(b.x) > HALF_W + 1.4 || b.y > LONG + 2) return this.say("wide");
      // bodies in the way
      for (const d of D) { const r = this.flying === "shot" ? 0.4 : (this.sent && D[this.sent.i] === d ? 0.72 : 0.62) + d.who.skills.tackle * 0.0022; if (this.touched > 0.09 && b.z < 1.85 && len(d.x - b.x, d.y - b.y) < r + BALL_R) { if (this.flying === "shot") { const nx = (b.x - d.x) / (r || 1), ny = (b.y - d.y) / (r || 1), vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.5 * vn * nx; b.vy -= 1.5 * vn * ny; } b.vx *= 0.5; b.vy *= 0.5; b.vz = Math.abs(b.vz) * 0.6 + 1.6; this.heard.push({ kind: "touch" }); return this.say("blocked"); } b.vx *= 0.15; b.vy *= 0.15; return this.say("cut out"); } }
      if (this.flying === "pass") { for (let i = 0; i < A.length; i++) { const q = A[i]; if ((i !== this.from || this.touched > 0.6) && b.z < 1.2 && len(q.x - b.x, q.y - b.y) < 0.85) { this.has = i; this.flying = null; this.to = -1; b.vx = b.vy = b.vz = 0; b.z = BALL_R; this.press = 0; this.hold = 0; this.plan = 0.55 + this.rng() * 0.9; this.heard.push({ kind: "touch" }); break; } } if (this.flying && len(b.vx, b.vy) < 0.6 && this.touched > 1) return this.say("cut out"); }
      else { const k = this.keeper; if (this.held(b, k)) { const s = stretch(k); b.vx = (s.hx - s.bx) * 1.6; b.vy = 2.6; b.vz = 1.4; this.heard.push({ kind: "touch" }); return this.say("saved"); } if (this.touched > 2.6 || (b.y > 0 && len(b.vx, b.vy) < 0.4)) return this.say("wide"); if (got.some((e) => e.kind === "post" || e.kind === "bar") && b.vy > 0) return this.say("post"); }
    }
    // ── the man on the ball
    const c = this.has >= 0 ? A[this.has] : null;
    if (c) {
      this.hold += STEP; const n = this.near(c.x, c.y), d = n.j >= 0 ? D[n.j] : null, about = D.filter((q) => len(q.x - c.x, q.y - c.y) < 4.5).length, /* two men round him and he has to keep turning back */ top = (JOG_SPEED + c.who.skills.pace * 0.014) * (1 - Math.max(0, about - 1) * 0.18) * (this.wind >= 0 || this.aiming ? 0.25 : 1); let gx = -c.x * 0.6, gy = -Math.max(0, c.y - 6.5); if (c.y < 7) gy = 0; const l = len(gx, gy) || 1; gx /= l; gy /= l;
      D.forEach((q) => { const dx = c.x - q.x, dy = c.y - q.y, e = len(dx, dy); if (e < 4.2) { const w = ((4.2 - e) / 4.2) * 1.5; gx += (dx / (e || 1)) * w + (q.y < c.y ? Math.sign(dx || 1) * w * 0.7 : 0); gy += (dy / (e || 1)) * w * 0.45; } }); if (Math.abs(c.x) > HALF_W - 2) gx -= Math.sign(c.x) * 0.8; const m = len(gx, gy); c.tx = c.x + (m > 0.15 ? gx / m : 0) * 2.2; c.ty = c.y + (m > 0.15 ? gy / m : 0) * 2.2; this.run(c, top); const fx = this.aiming || this.wind >= 0 ? 0 : Math.sin(c.face), fy = this.aiming || this.wind >= 0 ? -1 : Math.cos(c.face), k = 1 - Math.exp(-16 * STEP); const ox = b.x, oy = b.y; b.x += (c.x + fx * 0.62 - b.x) * k; b.y += (c.y + fy * 0.62 - b.y) * k; b.vx = b.vy = 0; void ox; void oy;
      // a tackle is won by staying on him: the closer and the better, the sooner
      if (d && n.d < 1.35) this.press += (STEP * (0.75 + d.who.skills.tackle * 0.011)) / (0.75 + c.who.skills.pace * 0.004); else this.press = Math.max(0, this.press - STEP * 1.4); if (this.press >= 1) { b.vx = (b.x - c.x) * 4; b.vy = 3; this.from = this.has; return this.say("tackled"); }
      /* the man you sent gets there: he wins it, or he is sold and left behind */
      if (this.sent && len(D[this.sent.i].x - c.x, D[this.sent.i].y - c.y) < 1.15) { const q = D[this.sent.i], s = q.who.skills.tackle, back = q.y < c.y ? 0.12 : 0, win = clamp(0.26 + s * 0.0042 + back - c.who.skills.pace * 0.0014, 0.12, 0.8); if (this.rng() < win) { b.vx = (b.x - c.x) * 4; b.vy = 3; this.from = this.has; return this.say("tackled"); } this.beat.set(this.sent.i, 1.25); this.sent = null; const w = Math.sign(c.x - q.x || 1); c.vx += w * 3.4; c.vy -= 1.6; this.press = 0; this.heard.push({ kind: "touch" }); }
      if (this.clock > GO_TIME && this.wind < 0) return this.say("time"); if (!mine) this.brain(c, n.d);
    } else for (const q of A) if (q !== A[this.to] || this.flying === "shot") { /* carry on */ }
    A.forEach((q, i) => { if (i === this.has) return; if (this.flying === "pass" && i === this.to) { const T = 0.25; q.tx = b.x + b.vx * T; q.ty = b.y + b.vy * T; const o = off(b.x, b.y, b.x + b.vx, b.y + b.vy, q.x, q.y); q.tx = b.x + b.vx * o.t; q.ty = b.y + b.vy * o.t; } else if (this.flying === "shot") { q.tx = q.x; q.ty = q.y; } else this.support(q, i); this.run(q, this.flying === "pass" && i === this.to ? sprintSpeed(q.who.skills.pace) : 4.4 + q.who.skills.pace * 0.012); });
    // ── those who stop it: one hunts the ball, the rest keep between their man and the goal
    if (D.length) {
      const bx = b.x + b.vx * 0.15, by = b.y + b.vy * 0.15, order = D.map((q, i) => ({ i, d: len(q.x - bx, q.y - by) + (q.y > by ? 1.5 : 0) })).sort((p, q) => p.d - q.d), free = new Set(A.map((_, i) => i)); if (this.has >= 0) free.delete(this.has); const spare = Math.max(0, D.length - A.length); let sit = 0;
      if (this.sent && (this.sent.left -= STEP) <= 0) this.sent = null; order.forEach(({ i }, n) => { const q = D[i], s = this.sent, out = this.beat.get(i); if (out !== undefined) { if (out <= STEP) this.beat.delete(i); else this.beat.set(i, out - STEP); q.tx = q.x; q.ty = q.y; this.run(q, 1, 9); return; } if (s && s.i === i) { const a = s.on >= 0 ? A[s.on] : null; q.tx = a ? a.x + a.vx * 0.25 : s.x; q.ty = a ? a.y + a.vy * 0.25 - 0.3 : s.y; this.run(q, 6.2 + q.who.skills.pace * 0.012, 14); return; } if (n < 1) { const s = 0.55, dx = -bx, dy = -by, l = len(dx, dy) || 1; q.tx = bx + (dx / l) * s; q.ty = by + (dy / l) * s; this.run(q, (4.2 + q.who.skills.pace * 0.011 + q.who.skills.tackle * 0.009) * (this.clock < 0.5 ? 0.5 : 1), 8); return; } let j = -1, e = 99; free.forEach((a) => { const d = len(A[a].x - q.x, A[a].y - q.y); if (d < e) { e = d; j = a; } }); if (j >= 0) { free.delete(j); const a = A[j], k = 0.27; q.tx = a.x * (1 - k) + bx * 0.12; q.ty = Math.max(2.4, a.y * (1 - k) - 0.3); } else { /* the men they have spare stand between the ball and the corners of the goal */ const to = spare < 3 ? 0 : (sit - 1.5) * 2.4, k = clamp(1 - 5.4 / (len(bx, by) || 1), 0.25, 0.75); sit++; if (sit <= spare - 1 + (spare === 1 ? 1 : 0) && sit < 3 && by < 23 && this.has >= 0) { /* one of them steps up to meet him */ const l = len(bx, by) || 1; const w = spare < 3 ? 0 : (sit - 1.5) * 0.9; q.tx = bx - (bx / l) * 0.9 + w; q.ty = by - (by / l) * 0.9; this.run(q, 5.7, 9); return; } q.tx = to + (bx - to) * (1 - k); q.ty = Math.max(2.6, by * (1 - k)); } this.run(q, 3.9 + q.who.skills.pace * 0.01, 8); });
    }
    this.apart(); this.guard();
  }
  private hear(k: string) { if (k === "bounce") this.heard.push({ kind: "bounce" }); else if (k === "post" || k === "bar") this.heard.push({ kind: "frame" }); }
  /** Do his hands, arms or body meet the ball? */
  private held(b: Ball3, k: Keeper) { const o = this.seen(k, b.x, b.y); if (Math.abs(o.on) > 0.5) return false; const s = stretch(k), q = off(s.bx, s.bz, s.hx, s.hz, o.side, b.z); return q.d < BALL_R + (k.dive ? 0.27 : 0.36) || (!k.dive && Math.abs(o.side) < 0.55 && b.z < 2.15); }
  /** A spot as the keeper sees it: how far to his side, how far in front. */
  seen(k: Keeper, x: number, y: number) { const c = Math.cos(k.turn), s = Math.sin(k.turn), dx = x - k.x, dy = y - k.y; return { side: dx * c - dy * s, on: dx * s + dy * c }; }
  /** Where a shot will pass him, and how high. */
  meets(k: Keeper) { const c = { ...this.ball }; for (let t = 0; t < 2.2; t += STEP) { const o = this.seen(k, c.x, c.y); if (o.on <= 0.05) return { side: o.side, z: c.z, t }; stepBall3d(c, STEP, null); } return null; }
  private guard() {
    const k = this.keeper, b = this.ball; k.ph += STEP * 5; if (k.dive) { k.dive.t += STEP; if (k.dive.t > 1.5) { k.x = clamp(k.x + k.dive.dx * 0.6 * Math.cos(k.turn), -2.4, 2.4); k.dive = null; } return; }
    if (this.flying !== "shot") { k.turn = turn(k.turn, clamp(Math.atan2(b.x - k.x, Math.max(1, b.y - k.y)), -1.1, 1.1), 3 * STEP); const l = len(b.x, b.y) || 1, out = 1.45, want = clamp((b.x / l) * out, -1.5, 1.5), v = 2.8, wy = clamp((b.y / l) * out, 0.6, out); k.x += clamp(want - k.x, -v * STEP, v * STEP); k.y += clamp(wy - k.y, -v * STEP, v * STEP); return; }
    this.shotAt += STEP; if (!this.now.mine) return; if (this.shotAt < k.react) return; const p = this.meets(k); if (!p) return; const dx = p.side, dz = p.z - 1; if (Math.abs(dx) < 0.4 && p.z < 2) return; const l = len(dx, dz), r = Math.min(k.reach, l + 0.12); k.dive = { dx: (dx / l) * r, dz: clamp((dz / l) * r, -0.85, 1.35), t: 0 };
  }
  /** Their man on the ball: passes out of trouble, shoots when he can see the goal, and shows it before he does. */
  private brain(c: Man, close: number) {
    const R = this.rng; if (this.wind >= 0) { this.wind += STEP; if (this.wind >= WIND) { const b = this.ball, s = c.who.skills, tx = this.mark[0] + gauss(R) * (100 - s.shot) * 0.006, tz = clamp(this.mark[1] + gauss(R) * (100 - s.shot) * 0.005, 0.2, 2.6), D = len(tx - b.x, b.y), v = 14.5 + s.shot * 0.065, T = (D / v) * 1.05; b.vx = ((tx - b.x) / D) * v; b.vy = (-b.y / D) * v; b.vz = (tz - b.z + 0.5 * G * T * T) / T; if (tz < 0.4) b.vz = 0.4; b.spin = 0; this.off(c, Math.atan2(b.vx, -b.vy)); } return; }
    if (this.hold < this.plan * 0.5 && close > 1.2) return; const spots = [-2.05, 2.05, -1.3, 1.3], best = spots.map((x) => ({ x, v: Math.min(this.clear(x), 1.4) + R() * 0.7 - (Math.sign(x) === Math.sign(this.keeper.x) ? 0.25 : 0) })).sort((p, q) => q.v - p.v)[0], see = this.clear(best.x);
    if ((c.y < 13.5 && see > 0.75) || (c.y < 9.5 && see > 0.45) || (this.clock > 9 && see > 0.4) || this.clock > 12.5) { this.wind = 0; this.mark = [best.x, R() < 0.55 ? 0.3 + R() * 0.35 : 1.1 + R() * 0.75]; return; }
    if (this.hold > this.plan || close < 1.5) { let to = -1, v = 0.8; this.atk.forEach((q, i) => { if (i === this.has) return; const w = Math.min(this.lane(i), 2.5) + Math.min(this.near(q.x, q.y).d, 4) * 0.35 - q.y * 0.05; if (this.lane(i) > 0.85 && w > v) { v = w; to = i; } }); if (to >= 0) this.pass(to); else this.plan = this.hold + 0.3; }
  }
}
