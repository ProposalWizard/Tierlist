/**
 * One round, from the first picture to the verdict: it runs the real move, stops it,
 * takes your answer, plays it out and winds it back to show why.
 * It knows nothing about the screen; ReadTheGame.tsx feeds it time and touches.
 */
import type { Mark, Picture, Sprite } from "@/components/readTheGame/stage";
import { Body, type Deed } from "./bodies";
import { bestSpot, mark, type Verdict } from "./marks";
import { ballAt, LAST, manAt, type Moment } from "./moment";
import { cutOut, run, shotOf, type Shot } from "./shot";
import { around, clamp, ease, mix, type Spot, type Window } from "./view";

export type Phase = "in" | "look" | "ask" | "act" | "done";
export interface Label { text: string; x: number; y: number; z?: number; tone?: "lime" | "red" | "dim" }
export type Cue = "kick" | "net" | "save" | "roar" | "groan" | "cheer" | "lamp" | "tick" | "rewind";
const LIME = [0.86, 1, 0.12], WHITE = [0.93, 0.97, 1], RED = [1, 0.28, 0.2], TIME = { B: 10, P: 12, D: 14, K: 12, S: 15 };
const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

export class Director {
  phase: Phase = "in"; clock = 1; spots: Spot[] = []; pick?: number; verdict?: Verdict; told = false;
  onChange: () => void = () => {}; onCue: (c: Cue, vol?: number) => void = () => {};
  private t: number; private age = 0; private world = 0; private bodies: Body[]; private view: Window; private home: Window; private late: Window; private lamp = 1; private dim = 0; private joy = 0; private roll = 0; private last: { x: number; y: number } | null = null; private dir = 0;
  private lead: number; private pace: number; private shot?: Shot; private cut?: { at: number; spot: Spot }; private passer: number; private shooter: number; private heard = new Set<string>(); private hold: { x: number; y: number; from: Spot } | null = null; readonly best?: Spot; private slow = false;

  constructor(readonly m: Moment, private shape: number, private free: [number, number], private big: (v: Window) => number, private fast = false) {
    const men = m.men, B = ballAt(m, m.go);
    this.lead = Math.min(m.t, m.kind === "B" ? 2.6 : 2.1); this.pace = clamp(this.lead / 1.7, 0.4, 1); this.t = m.t - this.lead;
    const nearest = (s: Spot, t: number) => { let k = -1, d = 99; men.forEach((p, i) => { if (p.side === "opp" || p.side === "keeper") return; const g = gap(manAt(m, i, t), s); if (g < d) { d = g; k = i; } }); return k; };
    this.passer = m.kind === "P" ? m.man : nearest(B, m.go); const you = men.findIndex((p) => p.side === "you"); this.shooter = you >= 0 ? you : nearest(ballAt(m, LAST), LAST);
    if (m.grid) this.best = bestSpot(m);
    // what must be on the screen while you think; the size never changes in a round, the camera only slides
    const see: Spot[] = m.kind === "P" ? [B, ...Object.keys(m.marks!).filter((i) => gap(manAt(m, +i, m.go), B) < 34).map((i) => manAt(m, +i, m.go))] : m.kind === "D" ? [B, ...[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, y]) => ({ x: m.grid!.c.x + x * 5.8, y: m.grid!.c.y + y * 5.8 })), manAt(m, m.pass!.to, m.go)] : m.kind === "K" ? [{ x: 28.5, y: -2.5 }, { x: 39.5, y: -2.5 }, ballAt(m, 3), ballAt(m, LAST)] : m.kind === "S" ? [...m.find!.map((i) => manAt(m, i, m.go)), { x: m.c!.x - 11, y: m.c!.y }, { x: m.c!.x + 11, y: m.c!.y }] : [B, { x: m.c!.x - 13, y: m.c!.y - 9 }, { x: m.c!.x + 13, y: m.c!.y + 9 }];
    this.home = around(see, shape, free, m.kind === "K" ? 26 : 32, 46);
    const w = this.home.w, goal = around([{ x: clamp(ballAt(m, LAST).x, 34 - w * 0.42, 34 + w * 0.42), y: Math.min(24, ballAt(m, LAST).y) }, { x: 34, y: -3 }], shape, free, w, w); this.late = { ...goal, x: clamp(mix(goal.x, 34, 0.4), -40, 40) - 0, w };
    this.late = m.kind === "K" ? this.home : { x: this.lean(m), y: goal.y, w }; this.view = { ...this.home, y: this.home.y + 5 };
    const touch = (man: number, at: number, to: Spot, keep: boolean) => { if (man < 0 || (man === m.man && m.kind === "D")) return; const b = ballAt(m, at), p = manAt(m, man, at), d = gap(p, b), l = Math.max(0.1, gap(b, to)), t = keep ? { x: b.x - ((to.x - b.x) / l) * 0.5, y: b.y - ((to.y - b.y) / l) * 0.5 } : { x: b.x + ((p.x - b.x) / Math.max(0.1, d)) * 0.55, y: b.y + ((p.y - b.y) / Math.max(0.1, d)) * 0.55 }; if (gap(p, t) > 0.35) this.touches.push({ man, at, from: Math.max(at - 1.1, keep ? (m.kind === "K" ? m.t : Math.min(m.go, at - 0.5)) : 0), off: { x: t.x - p.x, y: t.y - p.y }, keep }); };
    if (m.pass) { touch(this.passer, m.go, ballAt(m, Math.min(LAST, m.pass.got)), false); if (m.pass.got < LAST - 0.6 || m.pass.to !== this.shooter) touch(m.pass.to, Math.min(LAST, m.pass.got), { x: 34, y: 0 }, false); }
    touch(this.shooter, LAST, m.end, true); this.push = men.map(() => ({ x: 0, y: 0 }));
    this.bodies = men.map((p, i) => new Body(p.side === "opp" ? "opp" : p.side === "keeper" ? "keeper" : "you", i * 7.13 + m.go * 31.7 + m.end.x)); this.reset(this.t);
  }
  /** A real move that plays itself, round and round, behind the front page. */
  static reel(m: Moment, shape: number, free: [number, number], big: (v: Window) => number): Director {
    const d = new Director(m, shape, free, big), g = m.men.findIndex((p) => p.side === "keeper"), w = 40; d.auto = true; d.phase = "act"; d.age = 9; d.told = true; d.home = d.late = { ...around([{ x: 34, y: -4 }, { x: 34, y: 30 }], shape, free, w, w) }; d.view = { ...d.home };
    d.shot = shotOf(m, g >= 0 ? { man: g, at: manAt(m, g, LAST) } : null, big(d.home)); d.t = 0; d.reset(0); return d;
  }
  private auto = false; private rest = 0; private touches: { man: number; at: number; from: number; off: Spot; keep: boolean }[] = []; private push: Spot[] = [];
  /** Where the tracking has him, plus the last step to the ball if he plays it. */
  private real(i: number, t: number): Spot { const p = { ...manAt(this.m, i, t) }; for (const k of this.touches) if (k.man === i && t > k.from) { const f = t <= k.at ? ease((t - k.from) / Math.max(0.1, k.at - k.from)) : k.keep ? 1 : 1 - ease((t - k.at) / 0.8); p.x += k.off.x * f; p.y += k.off.y * f; } return p; }
  /** Nobody ends up standing inside somebody else. */
  private apart(dt: number) {
    const P = this.bodies.map((_, i) => this.where(i, this.t)); if (this.phase !== "act") { this.push.forEach((q) => { q.x = q.y = 0; }); return P; }
    const n = P.length, k = Math.min(1, dt * 7); P.forEach((p, i) => { p.x += this.push[i].x; p.y += this.push[i].y; });
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = P[j].x - P[i].x, dy = P[j].y - P[i].y, d = Math.hypot(dx, dy); if (d >= 1.15) continue; const ux = d > 0.01 ? dx / d : i % 2 ? 1 : -1, uy = d > 0.01 ? dy / d : 0, s = (1.15 - d) * 0.5 * k; for (const [q, g] of [[i, -1], [j, 1]]) { this.push[q].x += ux * s * g; this.push[q].y += uy * s * g; P[q].x += ux * s * g; P[q].y += uy * s * g; } }
    return P;
  }
  private lean(m: Moment) { const b = ballAt(m, LAST), w = this.home.w, a = around([{ x: b.x, y: Math.min(b.y, 26) }, { x: 34, y: 0 }], this.shape, this.free, w, w); return a.x; }

  // ── where everybody is ──
  /** The man you moved: the defender or the keeper. */
  private mine(t: number): Spot {
    const m = this.m, p = this.spots[0], c = manAt(m, m.man, m.t);
    if (m.kind === "K") { const k = p ?? { x: 34, y: 0.4 }, s = this.shot?.keeper; if (!s || t < s.from) return k; const f = ease((t - s.from) / Math.max(0.05, s.at - s.from)); return { x: mix(k.x, s.to.x, f), y: mix(k.y, s.to.y, f) }; }
    if (!p) return manAt(m, m.man, t);
    if (t <= m.go) { const f = ease((t - m.t) / (m.go - m.t)); return { x: mix(c.x, p.x, f), y: mix(c.y, p.y, f) }; }
    if (this.cut) { const q = this.cut.spot, f = clamp((t - m.go) / Math.max(0.15, this.cut.at - m.go), 0, 1), g = f * f * (2 - f), on = Math.max(0, t - this.cut.at), away = { x: q.x > 34 ? 1.4 : -1.4, y: 2.2 }, s = (1 - Math.exp(-on * 1.2)) / 1.2; return { x: mix(p.x, q.x, g) + away.x * s, y: mix(p.y, q.y, g) + away.y * s }; }
    const b = this.shot?.blocker; if (b && b.man === m.man && this.verdict?.does === "block") { const f = ease((t - LAST + 0.25) / (b.at - LAST + 0.25)); return { x: mix(p.x, b.to.x, f), y: mix(p.y, b.to.y, f) }; }
    const to = ballAt(m, Math.min(LAST, m.pass!.got)), d = gap(p, to), s = Math.min(Math.max(0, d - 1.1), run(t - m.go)); return d < 0.1 ? p : { x: p.x + ((to.x - p.x) * s) / d, y: p.y + ((to.y - p.y) * s) / d };
  }
  private where(i: number, t: number): Spot {
    const m = this.m; if (i === m.man && (m.kind === "D" || m.kind === "K") && this.phase !== "in" && (this.phase !== "ask" || m.kind === "K")) return this.mine(t);
    const p = this.real(i, t), s = this.shot; if (!s || t < LAST - 0.1) return p;
    if (s.blocker?.man === i) { const f = ease((t - LAST + 0.1) / (s.blocker.at - LAST + 0.1)); return { x: mix(p.x, s.blocker.to.x, f), y: mix(p.y, s.blocker.to.y, f) }; }
    if (m.men[i].side === "keeper" && s.keeper) { const f = ease((t - s.keeper.from) / Math.max(0.05, s.keeper.at - s.keeper.from)); return { x: mix(p.x, s.keeper.to.x, f), y: mix(p.y, s.keeper.to.y, f) }; }
    return p;
  }
  private ballNow(t: number): { x: number; y: number; z: number } {
    if (this.cut && t > this.cut.at) { const p = this.mine(t), on = t - this.cut.at; return { x: p.x + (p.x > 34 ? 0.35 : -0.35), y: p.y + 0.55, z: Math.max(0.05, 0.3 - on) }; }
    return t > LAST && this.shot ? this.shot.ball(t) : ballAt(this.m, Math.min(t, LAST));
  }
  private deed(i: number): Deed | undefined {
    const m = this.m, s = this.shot, t = this.t;
    if (i === m.man && m.kind === "D" && this.cut) return gap(this.spots[0], this.cut.spot) > 1.8 ? { move: "slide", at: this.cut.at, face: this.cut.spot } : undefined;
    if (s && !this.cut && t > LAST - 0.6) { if (i === this.shooter) return t > s.at + 0.35 && s.end === "goal" ? { move: "joy", at: s.at + 0.35 } : { move: /head/i.test(m.body) ? "head" : "kick", at: LAST, face: s.line[1] }; if (s.keeper && (m.men[i].side === "keeper")) return s.keeper.deed; if (s.blocker?.man === i) return { move: "slide", at: s.blocker.at, face: s.line[0] }; if (s.end === "goal" && t > s.at + 0.5 && m.men[i].side === "mate" && gap(this.bodies[i], s.line[0]) < 16) return { move: "joy", at: s.at + 0.5 + (i % 4) * 0.12 }; }
    if (i === this.passer && m.pass && Math.abs(t - m.go) < 0.6) return { move: "kick", at: m.go, face: ballAt(m, Math.min(LAST, m.pass.got)) };
    return undefined;
  }
  private reset(t: number) { const b = this.ballNow(t); this.bodies.forEach((o, i) => { const a = this.where(i, t - 0.1), c = this.where(i, t + 0.1), p = this.where(i, t), k = t < 0.1 ? 1 / (0.1 + t) : 5; o.place(p, { x: (c.x - a.x) * k, y: (c.y - a.y) * k }, b); }); }

  // ── your answer ──
  get ready() { const m = this.m; return this.phase === "ask" && (m.kind === "P" ? this.pick !== undefined : m.kind === "S" ? this.spots.length === m.find!.length : this.spots.length > 0); }
  get left() { return this.m.kind === "S" ? this.m.find!.length - this.spots.length : 0; }
  get seconds() { return Math.ceil(this.clock * TIME[this.m.kind]); }
  /** A spot he can really stand on. */
  private allow(p: Spot): Spot {
    const m = this.m; if (m.kind === "K") return { x: clamp(p.x, 26.4, 41.6), y: clamp(p.y, 0.2, Math.min(11.5, ballAt(m, LAST).y - 1.6)) };
    if (m.kind === "D") { const c = m.grid!.c, d = gap(p, c), k = d > 5.6 ? 5.6 / d : 1; return { x: clamp(c.x + (p.x - c.x) * k, 0.6, 67.4), y: clamp(c.y + (p.y - c.y) * k, 0.7, 60) }; }
    return { x: clamp(p.x, 0, 68), y: clamp(p.y, 0, 60) };
  }
  /** near = how many metres count as touching something */
  down(p: Spot, near: number) {
    if (this.phase !== "ask") return; const m = this.m;
    if (m.kind === "P") { let k = -1, d = near * 1.7; Object.keys(m.marks!).forEach((i) => { const q = manAt(m, +i, m.go), g = Math.hypot(q.x - p.x, (q.y - 0.8 - p.y) * 0.8); if (g < d) { d = g; k = +i; } }); if (k >= 0 && k !== this.pick) { this.pick = k; this.onCue("tick", 0.6); this.onChange(); } return; }
    if (m.kind === "S") { const i = this.spots.findIndex((q) => gap(p, q) < near); if (i >= 0) { this.hold = { ...p, from: this.spots[i] }; this.spots.push(this.spots.splice(i, 1)[0]); } else if (this.spots.length < m.find!.length) { this.spots.push(this.allow(p)); this.hold = { ...p, from: this.spots[this.spots.length - 1] }; this.onCue("tick", 0.6); } this.onChange(); return; }
    if (m.kind === "B" || !this.spots.length) { if (m.kind === "D") this.spots = [manAt(m, m.man, m.t)]; else { this.spots = [this.allow(p)]; this.onCue("tick", 0.6); } this.hold = { ...p, from: this.spots[0] }; this.slow = m.kind === "D"; this.onChange(); return; }
    this.hold = { ...p, from: this.spots[0] }; this.slow = true;
  }
  /** Your finger does not have to be on him: he moves as far as it does. */
  move(p: Spot) { if (!this.hold || this.phase !== "ask") return; const h = this.hold; this.spots[this.spots.length - 1] = this.allow({ x: h.from.x + p.x - h.x, y: h.from.y + p.y - h.y }); if (gap(p, h) > 0.35) this.slow = false; }
  up(p: Spot | null) { if (this.hold && p && this.slow && this.phase === "ask" && gap(p, this.hold) < 0.5) { this.spots[0] = this.allow(p); this.onCue("tick", 0.6); this.onChange(); } this.hold = null; this.slow = false; }

  confirm() {
    if (this.phase !== "ask") return; const m = this.m; this.hold = null;
    if (m.kind === "D" && !this.spots.length) this.spots = [manAt(m, m.man, m.t)];
    this.verdict = mark(m, { spots: this.spots, man: this.pick });
    const g = m.men.findIndex((p) => p.side === "keeper"), at = g >= 0 ? manAt(m, g, LAST) : null, big = this.big(this.home);
    if (m.kind === "D" && this.verdict.does === "stop") this.cut = cutOut(m, this.spots[0]);
    this.shot = shotOf(m, m.kind === "K" ? (this.spots[0] ? { man: m.man, at: this.spots[0] } : null) : at ? { man: g, at } : null, big, m.kind === "K" ? this.verdict.does === "stop" : undefined, m.kind === "D" && this.verdict.does === "block" ? { man: m.man, at: this.spots[0] } : undefined);
    this.phase = "act"; this.age = 0; if (m.kind === "S") this.onCue("lamp"); this.onChange();
  }
  /** Seconds of standing still before the move goes on, so the arrows can be read. */
  private get pause() { return { B: 1.0, P: 0.9, D: 0, K: 0, S: 99 }[this.m.kind]; }
  private get over() { return this.cut ? this.cut.at + 1.3 : (this.shot?.at ?? LAST) + (this.shot?.end === "goal" ? 2.1 : 1.5); }
  /** when the points come up */
  private get news() { const m = this.m; return this.cut ? this.cut.at + 0.25 : m.kind === "D" ? (this.verdict?.does === "block" ? this.shot!.at + 0.2 : Math.min(this.shot!.at, m.pass!.got + 0.35)) : m.kind === "K" ? this.shot!.at + 0.35 : 0; }
  private tell() { if (this.told) return; this.told = true; const p = this.verdict?.pts ?? 0; if ("BPS".includes(this.m.kind)) { if (p >= 85) this.onCue("cheer", 0.55); else if (p < 35) this.onCue("groan", 0.35); } this.onChange(); }
  private once(k: string, c: Cue, vol = 1) { if (!this.heard.has(k)) { this.heard.add(k); this.onCue(c, vol); } }

  tick(dt: number) {
    const m = this.m; this.age += dt; this.world += dt; const from = this.t;
    if (this.auto) { this.t += dt * 0.85; if (this.t > this.over + 1) { this.rest += dt; if (this.rest > 0.4) { this.rest = 0; this.t = 0; this.last = null; this.reset(0); this.joy = 0; } } }
    else if (this.phase === "in") { this.t = Math.min(m.t, this.t + dt * this.pace); if (this.t >= m.t && this.age > 0.4) { this.phase = m.kind === "S" ? "look" : "ask"; this.age = 0; this.onChange(); } }
    else if (this.phase === "look") { this.clock = Math.max(0, 1 - this.age / 3); if (this.age > (this.fast ? 0.4 : 3)) { this.phase = "ask"; this.clock = 1; this.age = 0; this.onCue("lamp"); this.onChange(); } }
    else if (this.phase === "ask") { this.clock = Math.max(0, this.clock - dt / TIME[m.kind]); if (this.clock <= 0) this.confirm(); }
    else if (this.phase === "act") {
      if (m.kind === "S") { if (this.age > 0.55) this.tell(); if (this.age > 1.2) { this.phase = "done"; this.age = 0; this.onChange(); } }
      else {
        if (this.age > this.pause) this.t = Math.min(this.over, this.t + dt * (this.fast ? 3 : 1));
        if ((m.kind === "B" || m.kind === "P") && this.age > 0.35) this.tell(); else if (this.news && this.t >= this.news) this.tell();
        this.noises(); if (this.t >= this.over) { this.phase = "done"; this.age = 0; this.tell(); this.onCue("rewind", 0.5); this.onChange(); }
      }
    } else if (m.kind !== "S") { const stop = m.kind === "K" ? LAST : m.go, long = Math.min(0.7, (this.over - stop) * 0.25); this.t = this.age >= long ? stop : mix(this.over, stop, ease(this.age / long)); }
    // the men
    const step = this.t - from, b = this.ballNow(this.t);
    if (step < 0 || (this.phase === "done" && step === 0 && this.age < 1)) this.reset(this.t); else if (step > 0) { const P = this.apart(step); this.bodies.forEach((o, i) => o.step(P[i], step, b)); }
    else if (m.kind === "K" && this.phase === "ask" && this.spots[0]) this.bodies[m.man].place(this.spots[0], { x: 0, y: 0 }, b);
    if (this.last) { const d = gap(b, this.last); if (d > 0.002 && d < 5) { this.roll += d / 0.2; this.dir = Math.atan2(-(b.y - this.last.y), b.x - this.last.x); } } this.last = { x: b.x, y: b.y };
    // light, crowd, camera
    const dark = m.kind === "S" && this.phase === "ask", aim = dark ? 0 : 1; this.lamp = Math.abs(this.lamp - aim) < 0.01 ? aim : this.lamp + (aim - this.lamp) * Math.min(1, dt * (dark ? 9 : 14));
    this.dim += ((this.phase === "ask" || this.phase === "done" ? 1 : 0) - this.dim) * Math.min(1, dt * 7); this.joy = Math.max(0, this.joy - dt * 0.35);
    const to = this.phase === "act" && this.t > m.go + 0.05 && this.age > this.pause ? this.late : this.home, k = 1 - Math.exp(-dt * (this.phase === "in" ? 3.2 : this.phase === "done" ? 6 : 2.6)); this.view.x += (to.x - this.view.x) * k; this.view.y += (to.y - this.view.y) * k; this.view.w = this.home.w;
  }
  private noises() {
    const m = this.m, t = this.t, s = this.shot; if (m.pass && t >= m.go && m.kind !== "K") this.once("pass", "kick", 0.5);
    if (this.cut) { if (t >= this.cut.at) { this.once("cut", "kick", 0.8); this.once("cheer", "cheer", 0.7); } return; }
    if (t >= LAST) this.once("shot", "kick", 1);
    if (s && t >= s.at) { if (s.end === "goal") { this.once("net", "net", 0.9); if (!this.heard.has("roar")) this.joy = 1; this.once("roar", "roar", m.kind === "K" || m.kind === "D" ? 0.55 : 0.8); } else if (s.end === "saved" || s.end === "blocked") { this.once("save", "save", 0.9); this.once("cheer", m.kind === "K" || m.kind === "D" ? "cheer" : "groan", 0.55); } else this.once("groan", "groan", 0.6); }
  }
  // ── what to draw ──
  private spotMark(p: Spot, color: number[], r = 1.05): Mark[] { const k = 1 + 0.07 * Math.sin(this.world * 5); return [{ kind: "ring", x: p.x, y: p.y, r: r * k, w: 0.12, color, alpha: 0.95 }]; }
  picture(): Picture {
    const m = this.m, ask = this.phase === "ask", done = this.phase === "done", v = this.verdict, marks: Mark[] = [], men: Sprite[] = [], big = this.big(this.home), b = this.ballNow(this.t), p = this.spots[0], foot = 0.62 * big;
    if (this.auto) { this.bodies.forEach((o, i) => men.push({ ...o.sprite(this.t, this.deed(i), m.men[i].side === "keeper" && this.t > LAST - 1.6 && this.t < (this.shot?.keeper?.at ?? LAST) + 0.1) })); return { view: this.view, men, ball: { ...b, roll: this.roll, dir: this.dir }, marks: [], lamp: Math.min(1, this.world * 1.6), dim: 0.15, joy: this.shot?.end === "goal" && this.t > this.shot.at ? 1 : 0, time: this.world, net: this.shot?.end === "goal" && this.t > this.shot.at ? { x: this.shot.line[1].x, z: 1, t: this.t - this.shot.at } : undefined }; }
    const show = done ? ease((this.age - 0.45) / 0.5) : 0, still = this.phase === "act" && this.age < this.pause + 0.5;
    if (m.kind === "D") {
      const c = manAt(m, m.man, m.t), at = ask ? p ?? c : this.bodies[m.man];
      if (ask) { marks.push({ kind: "dash", x: m.grid!.c.x, y: m.grid!.c.y, r: 5.6, w: 0.08, color: WHITE, alpha: 0.75 }); if (p && gap(p, c) > 0.8) marks.push({ kind: "arrow", x: c.x, y: c.y, x2: p.x, y2: p.y, w: 0.10, color: LIME, alpha: 0.6 }); }
      if (!done && this.phase !== "in") marks.push(...this.spotMark(at, LIME, foot + 0.35)); if (this.phase === "in" && this.age > 0.3) marks.push(...this.spotMark(this.bodies[m.man], LIME, foot + 0.35));
    }
    if (m.kind === "K" && p && !done) marks.push(...this.spotMark(this.bodies[m.man], LIME, foot + 0.35));
    if (m.kind === "K" && ask) marks.push({ kind: "ring", x: b.x, y: b.y, r: 1.0 + 0.12 * Math.sin(this.world * 5), w: 0.1, color: WHITE, alpha: 0.95 });
    if (m.kind === "P" && (ask || still || done)) {
      const real = manAt(m, m.pass!.to, m.go), you = this.pick === undefined ? null : manAt(m, this.pick, m.go), same = this.pick === m.pass!.to, grow = ask ? 1 : ease(this.age / 0.4), arrow = (q: Spot, color: number[], g = 1, w = 0.17): Mark => { const d = gap(q, b), k = (d - foot - 0.3) / d; return { kind: "arrow", x: b.x, y: b.y, x2: b.x + (q.x - b.x) * k, y2: b.y + (q.y - b.y) * k, w, color, alpha: 0.95, grow: g }; };
      if (ask) for (const i of Object.keys(m.marks!)) if (+i !== this.pick) { const q = manAt(m, +i, m.go); marks.push({ kind: "ring", x: q.x, y: q.y, r: foot + 0.1, w: 0.07, color: WHITE, alpha: 0.55 }); }
      const vis = done ? show : 1; if (you) { marks.push({ ...arrow(you, ask || same ? LIME : v && v.pts >= 40 ? WHITE : RED), alpha: 0.95 * vis }, { kind: "ring", x: you.x, y: you.y, r: foot + 0.3, w: 0.12, color: ask || same ? LIME : WHITE, alpha: vis }); }
      if (!ask && !same) marks.push({ ...arrow(real, LIME, done ? show : grow), alpha: 0.95 * vis }, { kind: "ring", x: real.x, y: real.y, r: foot + 0.3, w: 0.12, color: LIME, alpha: vis });
    }
    if (m.kind === "B" && p && this.phase !== "in" && (ask || still || done)) { const vis = done ? show : 1; marks.push({ kind: "ring", x: p.x, y: p.y, r: 1.1, w: 0.13, color: LIME, alpha: vis }, { kind: "disc", x: p.x, y: p.y, r: 0.28, color: LIME, alpha: vis }); if (!ask && v && v.metres! > 1.4) marks.push({ kind: "beam", x: p.x, y: p.y, x2: b.x, y2: b.y, w: 0.07, color: WHITE, alpha: 0.9 * vis, grow: done ? show : ease(this.age / 0.35) }); if (!ask) marks.push({ kind: "ring", x: b.x, y: b.y, r: 1.0, w: 0.1, color: WHITE, alpha: vis }); }
    if (m.kind === "S") {
      if (ask) this.spots.forEach((q) => marks.push({ kind: "disc", x: q.x, y: q.y, r: 0.85, color: RED, alpha: 0.9 }, { kind: "ring", x: q.x, y: q.y, r: 1.35, w: 0.12, color: RED, alpha: 0.8 }));
      if ((this.phase === "act" || done) && v) { const real = m.find!.map((i) => manAt(m, i, m.go)), g = done ? 1 : ease(this.age / 0.5); v.pairs?.forEach((q) => { const ok = q.d <= 2.5; marks.push({ kind: "disc", x: q.at.x, y: q.at.y, r: 0.42, color: ok ? LIME : WHITE, alpha: 0.95 }, { kind: "beam", x: q.at.x, y: q.at.y, x2: q.real.x, y2: q.real.y, w: 0.08, color: ok ? LIME : WHITE, alpha: 0.9, grow: g }, { kind: "ring", x: q.real.x, y: q.real.y, r: foot + 0.3, w: 0.12, color: ok ? LIME : WHITE, alpha: g }); }); real.filter((r) => !v.pairs?.some((q) => gap(q.real, r) < 0.01)).slice(0, real.length - this.spots.length).forEach((r) => marks.push({ kind: "ring", x: r.x, y: r.y, r: foot + 0.3, w: 0.12, color: RED, alpha: g })); }
    }
    if (done && m.grid) {
      const n = m.grid.n, reach = m.kind === "D" ? 5.6 : 7.2; marks.unshift({ kind: "heat", x: m.grid.c.x, y: m.grid.c.y, r: (n * 0.8) / 2, x2: reach, color: LIME, alpha: show });
      if (m.kind === "D") marks.unshift({ kind: "dash", x: m.grid.c.x, y: m.grid.c.y, r: 5.6, w: 0.07, color: WHITE, alpha: 0.5 * show });
      if (m.kind === "K" && this.shot) marks.push({ kind: "beam", x: this.shot.line[0].x, y: this.shot.line[0].y, x2: this.shot.line[1].x, y2: this.shot.line[1].y, w: 0.07, color: WHITE, alpha: 0.85 * show });
      if (p) marks.push({ kind: "ring", x: p.x, y: p.y, r: foot + 0.3, w: 0.13, color: WHITE, alpha: show });
      if (m.kind === "D" && v && !v.does && v.pts < 75 && v.left !== undefined && v.left >= 0) { const q = manAt(m, v.left, m.go), a = ballAt(m, m.go), d = gap(q, a), k = Math.max(0.2, (d - foot) / d); marks.push({ kind: "arrow", x: a.x, y: a.y, x2: a.x + (q.x - a.x) * k, y2: a.y + (q.y - a.y) * k, w: 0.12, color: RED, alpha: 0.9 * show, grow: show }); }
      const pro = manAt(m, m.man, m.kind === "K" ? LAST : m.go); if (!p || gap(pro, p) > 1.2) men.push({ x: pro.x, y: pro.y, move: "stand", turn: 1, mirror: pro.x > 34, frame: 0, kit: "ghost", skin: 0, hair: 0, alpha: 0.7 * show });
    }
    this.bodies.forEach((o, i) => {
      if (m.kind === "K" && i === m.man && !this.spots[0]) return;
      const side = m.men[i].side, near = side === "keeper" && this.t > LAST - 1.6 && this.t < (this.shot?.keeper?.at ?? LAST) + 0.1; const s = o.sprite(this.t, done ? undefined : this.deed(i), near || (m.kind === "K" && i === m.man && ask));
      if (m.kind === "D" && i === m.man && ask && p) { const c = manAt(m, i, m.t); if (gap(p, c) > 0.8) men.push({ ...s, alpha: 0.35 }); const f = Math.atan2(b.x - p.x, b.y - p.y); men.push({ ...s, x: p.x, y: p.y, move: "stand", frame: 0, turn: Math.round(Math.abs(f) / (Math.PI / 8)), mirror: f < 0 }); return; }
      men.push(s);
    });
    const hide = m.kind === "B" && (this.phase === "in" || ask), drop = m.kind === "B" && this.phase === "act" ? Math.max(0, 1 - this.age / 0.28) : 0, s = this.shot;
    return { view: this.view, men, ball: hide ? null : { ...b, z: b.z + drop * drop * 5, roll: this.roll, dir: this.dir }, marks, lamp: this.lamp, dim: this.dim * (m.kind === "S" ? 0 : 1), joy: this.joy, time: this.world, net: s?.end === "goal" && !done && this.t > s.at ? { x: s.line[1].x, z: 1, t: this.t - s.at } : undefined };
  }
  /** Small words on the pitch. */
  labels(): Label[] {
    if (this.auto) return [];
    const m = this.m, out: Label[] = [], done = this.phase === "done" && this.age > 0.6, still = this.phase === "act" && this.age < this.pause && this.age > 0.3, p = this.spots[0], up = 1.5 * this.big(this.home);
    if (m.kind === "P" && (done || still)) { const r = manAt(m, m.pass!.to, m.go), same = this.pick === m.pass!.to; out.push({ text: same ? "You and the pro" : "The pro", ...r, z: up, tone: "lime" }); if (!same && this.pick !== undefined) out.push({ text: "You", ...manAt(m, this.pick, m.go), z: up }); }
    if (m.kind === "B" && (done || still) && p && this.verdict?.metres! > 1.4) out.push({ text: "You", ...p, z: 1.2, tone: "lime" });
    if (done && m.grid) {
      const pro = manAt(m, m.man, m.kind === "K" ? LAST : m.go), far = !p || gap(pro, p) > 1.2, v = this.verdict;
      if (p) out.push({ text: far ? "You" : "You and the pro", ...p, z: up });
      if (m.kind === "D" && v && !v.does && v.pts < 75 && v.left !== undefined && v.left >= 0) out.push({ text: "Free", ...manAt(m, v.left, m.go), z: up, tone: "red" });
      if (this.best && (v?.pts ?? 0) < 75 && gap(this.best, pro) > 1.6) out.push({ text: "Best", ...this.best, z: 0.4, tone: "lime" });
      if (far) out.push({ text: "The pro", ...pro, z: up, tone: "dim" });
    }
    return out;
  }
  get window() { return this.view; }
}
