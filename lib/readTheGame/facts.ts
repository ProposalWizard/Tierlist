/**
 * Two rounds made of real goals and real shots (Wyscout, CC BY 4.0; tools/read-the-game/facts.py).
 * goal: the real passes before a real goal, run at their real times. Who scores it?
 * chance: three real shots. Which one goes in most often?
 * Only the men who really touched the ball are drawn, where they really touched it; the keeper is ours.
 */
import type { Mark, Picture, Sprite } from "@/components/readTheGame/stage";
import { Body, type Deed } from "./bodies";
import type { Cue, Label, Phase } from "./director";
import { around, clamp, ease, flat, mix, type Spot, type Window } from "./view";

export interface GoalQ { k: "goal"; comp: string; stage: string; home: string; away: string; team: string; score: [number, number]; final: [number, number]; min: number; body: string; move: [number, number, number, number, number, string, string][]; secs: number; shot: [number, number]; end: number; z: number; who: string; options: string[] }
export interface ChanceQ { k: "chance"; shots: { x: number; y: number; xg: number; head: boolean; who: string; vs: string; out: string; comp: string; end: number }[] }
export type FactQ = GoalQ | ChanceQ;
const LIME = [0.86, 1, 0.12], WHITE = [0.93, 0.97, 1], gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
interface Player { name: string; body: Body; keys: { t: number; x: number; y: number }[]; kicks: { t: number; to: Spot }[] }

export abstract class Fact {
  phase: Phase = "in"; clock = 1; told = false; verdict?: { pts: number; why: string }; pick?: number; age = 0; world = 0; t = 0; onChange: () => void = () => {}; onCue: (c: Cue, vol?: number) => void = () => {};
  abstract readonly options: string[]; abstract readonly ask: string; hint = ""; line2 = ""; abstract readonly think: number; protected view!: Window; protected joy = 0; protected roll = 0; private heard = new Set<string>();
  constructor(protected shape: number, protected free: [number, number], protected big: (v: Window) => number, protected fast = false) {}
  get ready() { return false; } get left() { return 0; } get seconds() { return Math.ceil(this.clock * this.think); } get window() { return this.view; }
  choose(i: number) { if (this.phase === "ask") { this.pick = i; this.confirm(); } }
  down(_p: Spot, _near: number) {} move(_p: Spot) {} up(_p: Spot | null) {}
  protected once(k: string, c: Cue, vol = 1) { if (!this.heard.has(k)) { this.heard.add(k); this.onCue(c, vol); } }
  protected tell(v: { pts: number; why: string }) { if (this.told) return; this.told = true; this.verdict = v; this.onCue(v.pts >= 70 ? "cheer" : "groan", v.pts >= 70 ? 0.55 : 0.35); this.onChange(); }
  protected to(p: Phase) { this.phase = p; this.age = 0; this.onChange(); }
  abstract confirm(): void; abstract tick(dt: number): void; abstract picture(): Picture; abstract labels(): Label[];
}

export class Goal extends Fact {
  think = 12; options; ask = "Who scores it?"; private P: Player[] = []; private keeper: Body; private at: number[] = []; private rate: number; private T: number; private hit: Spot; private last?: Spot; private dir = 0; private hide = false;
  constructor(readonly q: GoalQ, shape: number, free: [number, number], big: (v: Window) => number, fast?: boolean) {
    super(shape, free, big, fast); this.options = q.options; this.T = q.secs; this.rate = Math.max(1, q.secs / 6.5) * (fast ? 4 : 1); this.hit = { x: q.shot[0], y: q.shot[1] };
    this.hint = `${q.home} ${q.score[0]}-${q.score[1]} ${q.away}, ${q.min}′`; this.line2 = `${q.home} ${q.final[0]}-${q.final[1]} ${q.away}, ${q.min}′. ${q.comp}`;
    const man = (n: string) => { let p = this.P.find((x) => x.name === n); if (!p) this.P.push((p = { name: n, body: new Body("you", n.length * 3.7 + this.P.length * 5.3 + q.min), keys: [], kicks: [] })); return p; };
    // the last pass goes to the man we ask about: he has no name until you answer
    const end = q.move[q.move.length - 1]; this.hide = end[6] === q.who;
    q.move.forEach((m, i) => { const a = { x: m[1], y: m[2] }, b = { x: m[3], y: m[4] }, next = q.move[i + 1]?.[0] ?? q.secs, got = Math.min(next, m[0] + Math.max(0.35, gap(a, b) / 15)); this.at.push(got); const f = man(m[5]); f.keys.push({ t: m[0], ...a }); f.kicks.push({ t: m[0], to: b }); man(m === end && this.hide ? "?" : m[6]).keys.push({ t: got, ...b }); });
    const s = man("?"); s.keys.push({ t: q.secs, ...this.hit }); s.kicks.push({ t: q.secs, to: { x: q.end, y: 0 } }); this.keeper = new Body("keeper", q.min); this.P.forEach((p) => p.keys.sort((a, b) => a.t - b.t));
    this.view = this.eye(this.ball(0), 1); this.P.forEach((p) => p.body.place(this.where(p, 0), { x: 0, y: -2 }, this.ball(0))); this.keeper.place({ x: 34, y: 1 }, { x: 0, y: 0 }, this.ball(0));
  }
  /** On his way to the ball, or away from it, at a run: only the places where he touched it are facts. */
  private where(p: Player, t: number): Spot {
    const K = p.keys, a = K[0], z = K[K.length - 1]; if (t <= a.t) { const s = Math.min(9, (a.t - t) * 4.6), side = a.x > 34 ? 0.25 : -0.25; return { x: a.x + side * s, y: a.y + s * (p.name === "?" ? 0.95 : 0.5) }; }
    if (t >= z.t) { const s = (1 - Math.exp(-(t - z.t) * 0.7)) / 0.7 * 4; return { x: z.x + (34 - z.x) * 0.02 * s, y: Math.max(3.5, z.y - s) }; }
    const i = K.findIndex((k) => k.t > t), b = K[i], c = K[i - 1], f = (t - c.t) / Math.max(0.01, b.t - c.t); return { x: mix(c.x, b.x, f), y: mix(c.y, b.y, f) };
  }
  private ball(t: number): Spot & { z: number } {
    const M = this.q.move, q = this.q; if (t >= this.T) { const D = gap(this.hit, { x: q.end, y: 0 }), u = (t - this.T) / (D / 22), over = Math.max(0, t - this.T - D / 22); if (u >= 1) { const g = clamp(over / 0.1, 0, 1); return { x: q.end, y: -1.4 * g, z: Math.max(0.08, q.z - 4.9 * over * over) }; } return { x: mix(this.hit.x, q.end, u), y: this.hit.y * (1 - u), z: mix(/Head/.test(q.body) ? 1.8 : 0.1, q.z, u) + D * 0.02 * 4 * u * (1 - u) }; }
    let i = M.length - 1; while (i > 0 && M[i][0] > t) i--; const m = M[i], got = this.at[i], next = M[i + 1] ? { x: M[i + 1][1], y: M[i + 1][2], t: M[i + 1][0] } : { ...this.hit, t: this.T };
    if (t <= got) { const u = clamp((t - m[0]) / (got - m[0]), 0, 1), L = Math.hypot(m[3] - m[1], m[4] - m[2]); return { x: mix(m[1], m[3], u), y: mix(m[2], m[4], u), z: 0.1 + (L > 24 ? L * 0.11 : 0) * 4 * u * (1 - u) }; }
    const u = clamp((t - got) / Math.max(0.05, next.t - got), 0, 1); return { x: mix(m[3], next.x, u), y: mix(m[4], next.y, u), z: 0.1 };
  }
  private eye(b: Spot, k: number): Window { const w = this.phase === "act" || this.phase === "done" ? 30 : 36, f = flat(b.x, Math.min(56, b.y) - 5), h = w / this.shape, mid = (this.free[0] + this.free[1]) / 2, to = this.phase === "act" || this.phase === "done" ? around([{ x: clamp(this.hit.x, 22, 46), y: Math.min(24, this.hit.y + 2) }, { x: 34, y: -2 }], this.shape, this.free, w, 44) : { x: clamp(f.x * 0.75, -20, 20), y: f.y - (0.5 - mid) * h, w }; if (!this.view || k >= 1) return to; return { x: mix(this.view.x, to.x, k), y: mix(this.view.y, to.y, k), w: mix(this.view.w, to.w, k) }; }
  confirm() { if (this.phase === "ask") this.to("act"); }
  tick(dt: number) {
    this.age += dt; this.world += dt; const from = this.t, q = this.q, stop = this.T - 0.12, home = this.at.length;
    if (this.phase === "in") { if (this.age > 0.9 || this.fast) this.t = Math.min(stop, this.t + dt * this.rate); if (this.t >= stop) this.to("ask"); for (let i = 0; i < home; i++) if (this.t > q.move[i][0]) this.once(`p${i}`, "kick", 0.45); }
    else if (this.phase === "ask") { this.clock = Math.max(0, this.clock - dt / this.think); if (this.clock <= 0) this.confirm(); }
    else if (this.phase === "act") { if (this.age > 0.25) this.t += dt * (this.fast ? 3 : 0.8); const D = gap(this.hit, { x: q.end, y: 0 }) / 22; if (this.t > this.T) this.once("s", "kick", 1); if (this.t > this.T + D) { this.once("n", "net", 1); this.once("r", "roar", 0.8); this.joy = Math.max(0, 1 - (this.t - this.T - D) * 0.3); this.tell({ pts: this.pick === undefined ? 0 : q.options[this.pick] === q.who ? 100 : 10, why: `${q.who}, for ${q.team}` }); } if (this.t > this.T + D + 1.6) this.to("done"); }
    else this.t += dt * 0.5;
    const step = this.t - from, b = this.ball(this.t); if (step > 0) { this.P.forEach((p) => p.body.step(this.where(p, this.t), step, b)); const x = clamp(34 + (b.x - 34) * 0.12, 32, 36); this.keeper.step({ x, y: 1 }, step, b); }
    if (this.last) { const d = gap(b, this.last); if (d > 0.002 && d < 5) { this.roll += d / 0.2; this.dir = Math.atan2(-(b.y - this.last.y), b.x - this.last.x); } } this.last = b; this.view = this.eye(b, 1 - Math.exp(-dt * 3));
  }
  picture(): Picture {
    const q = this.q, b = this.ball(this.t), marks: Mark[] = [], men: Sprite[] = [], D = gap(this.hit, { x: q.end, y: 0 }) / 22, goal = this.t > this.T + D, foot = 0.62 * this.big(this.view);
    q.move.forEach((m, i) => { if (this.t > m[0]) { const g = clamp((this.t - m[0]) / (this.at[i] - m[0]), 0, 1); marks.push({ kind: "arrow", x: m[1], y: m[2], x2: m[3], y2: m[4], w: 0.1, color: LIME, alpha: 0.55, grow: g }); } });
    for (const p of this.P) { const near = p.keys[0].t - this.t, alpha = near > 1.6 ? clamp(1 - (near - 1.6) / 0.6, 0, 1) : 1; if (alpha <= 0) continue; const k = p.kicks.find((x) => Math.abs(this.t - x.t) < 0.5), joy = goal && this.t > this.T + D + 0.3 && gap(p.body, this.hit) < 22, deed: Deed | undefined = joy ? { move: "joy", at: this.T + D + 0.3 } : k ? { move: k.t === this.T && /Head/.test(q.body) ? "head" : "kick", at: k.t, face: k.to } : undefined; men.push({ ...p.body.sprite(this.t, deed), alpha }); if (p.name === "?" && this.phase !== "done" && near < 1.6) marks.push({ kind: "ring", x: p.body.x, y: p.body.y, r: foot + 0.3, w: 0.12, color: LIME, alpha }); }
    const side = q.end > 34 ? 1 : -1, dive = this.t > this.T + D * 0.35 && Math.abs(q.end - 34) > 0.8; men.push(this.keeper.sprite(this.t, dive ? { move: q.z > 1.05 ? "gdiveh" : "gdivel", at: this.T + D + 0.08, mirror: side < 0 } : undefined, true));
    return { view: this.view, men, ball: { ...b, roll: this.roll, dir: this.dir }, marks, lamp: 1, dim: this.phase === "ask" ? 0.6 : 0, joy: this.joy, time: this.world, net: goal && this.phase !== "done" ? { x: q.end, z: q.z, t: this.t - this.T - D } : undefined };
  }
  labels(): Label[] {
    const up = 1.5 * this.big(this.view), out: Label[] = []; const now = this.q.move.findIndex((m, i) => this.t < (this.q.move[i + 1]?.[0] ?? 99)), who = this.phase === "in" || this.phase === "ask" ? [this.q.move[now]?.[5], this.t > this.at[now] - 0.3 ? this.q.move[now]?.[6] : ""] : [];
    for (const p of this.P) if (p.name !== "?" && who.includes(p.name)) out.push({ text: p.name, x: p.body.x, y: p.body.y, z: up }); const s = this.P.find((p) => p.name === "?")!; if (this.phase === "ask" || this.told) out.unshift({ text: this.told ? this.q.who : "?", x: s.body.x, y: s.body.y, z: up, tone: "lime" }); return out;
  }
}

export class Chances extends Fact {
  think = 12; options = ["A", "B", "C"]; ask = "Which chance is best?"; hint = "Three real shots"; private B: Body[]; private best: number; private kick = 0;
  constructor(readonly q: ChanceQ, shape: number, free: [number, number], big: (v: Window) => number, fast?: boolean) {
    super(shape, free, big, fast); const S = q.shots; this.best = S.reduce((b, s, i) => (s.xg > S[b].xg ? i : b), 0); this.B = S.map((s, i) => new Body("you", s.x + i * 7)); this.B.forEach((b, i) => b.place(this.man(i), { x: 0, y: 0 }, { x: 34, y: 0 })); this.view = around([...S, { x: 34, y: -2 }], shape, free, 24, 48); this.view = { ...this.view, y: this.view.y + 4 };
    const s = S[this.best]; this.line2 = `${s.who} v ${s.vs}, ${s.comp}: ${{ Goal: "goal", Saved: "saved", "Off T": "missed", Blocked: "blocked", Post: "hit the post" }[s.out] ?? s.out}`;
  }
  private man(i: number): Spot { const s = this.q.shots[i], a = Math.atan2(s.x - 34, s.y); return { x: s.x + Math.sin(a) * 0.6, y: s.y + Math.cos(a) * 0.6 }; }
  confirm() { if (this.phase === "ask") this.to("act"); }
  tick(dt: number) {
    this.age += dt; this.world += dt; this.t += dt; const to = around([...this.q.shots, { x: 34, y: -2 }], this.shape, this.free, 24, 48), k = 1 - Math.exp(-dt * 3); this.view = { x: to.x, y: mix(this.view.y, to.y, k), w: to.w };
    if (this.phase === "in" && this.age > 0.9) this.to("ask"); else if (this.phase === "ask") { this.clock = Math.max(0, this.clock - dt / this.think); if (this.clock <= 0) this.confirm(); }
    else if (this.phase === "act") { this.kick += dt * (this.fast ? 4 : 1); this.once("k", "kick", 0.9); if (this.kick > 1.1) { const S = this.q.shots, p = this.pick; this.tell({ pts: p === undefined ? 0 : p === this.best ? 100 : Math.round(Math.min(40, (S[p].xg / S[this.best].xg) * 60)), why: `${"ABC"[this.best]}: about ${Math.round(S[this.best].xg * 100)} in 100 go in from there` }); } if (this.kick > 2.2) this.to("done"); }
  }
  private fly(i: number) { const s = this.q.shots[i], D = Math.hypot(s.x - s.end, s.y), u = clamp((this.kick * 20) / D, 0, 1); return { x: mix(s.x, s.end, u), y: s.y * (1 - u), z: (s.head ? 1.7 * (1 - u) + 0.6 * u : 0.1 + 0.8 * u), u }; }
  picture(): Picture {
    const S = this.q.shots, marks: Mark[] = [], foot = 0.62 * this.big(this.view); S.forEach((s, i) => { const c = this.pick === i ? LIME : WHITE; marks.push({ kind: "ring", x: s.x, y: s.y, r: foot + 0.35, w: 0.1, color: this.told ? (i === this.best ? LIME : WHITE) : c, alpha: 0.9 }); if (this.kick > 0) marks.push({ kind: "arrow", x: s.x, y: s.y, x2: mix(s.x, 34, 0.92), y2: s.y * 0.08, w: 0.02 + 0.5 * s.xg, color: i === this.best ? LIME : WHITE, alpha: 0.8, grow: ease(this.kick) }); });
    const f = this.kick > 0 && this.kick < 1.6 ? this.fly(this.best) : null, s = S[this.best]; return { view: this.view, men: this.B.map((b, i) => b.sprite(this.t, this.kick > 0 && i === this.best ? { move: s.head ? "head" : "kick", at: this.t - this.kick, face: { x: 34, y: 0 } } : undefined)), ball: f ? { ...f, roll: this.kick * 60, dir: 1.5 } : { ...S[this.best], z: s.head ? 1.9 : 0.1, roll: 0, dir: 0 }, marks, lamp: 1, dim: this.phase === "ask" ? 0.6 : 0, joy: 0, time: this.world };
  }
  labels(): Label[] { const up = 1.5 * this.big(this.view); return this.q.shots.map((s, i) => ({ text: this.told ? `${"ABC"[i]} ${Math.round(s.xg * 100)} in 100` : s.head ? `${"ABC"[i]} header` : "ABC"[i], x: this.B[i].x, y: this.B[i].y, z: up, tone: this.told && i === this.best ? "lime" as const : undefined })); }
}
export function makeFact(q: FactQ, shape: number, free: [number, number], big: (v: Window) => number, fast = false): Fact { return q.k === "goal" ? new Goal(q, shape, free, big, fast) : new Chances(q, shape, free, big, fast); }
