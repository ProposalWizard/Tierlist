/**
 * lib/mb/sim.ts — Mo and Barry: the rules (Leo, 25 Dec 2026).
 *
 * Our own two-player platformer. One tile = 1; y goes up; a player's x is his
 * middle and y his feet. No drawing and no network in here.
 *
 * Why online works: each phone moves only its OWN player. Everything else that
 * moves (enemies, lifts, mud, the boss) is a pure sum of the level clock, so
 * both phones see it in the same place without sending it. Everything that
 * HAPPENS (a drop collected, a pot broken, an enemy squashed) is one short word,
 * a "mark". Marks can arrive twice or late and nothing goes wrong.
 */
import type { Level, Foe, Lift } from "./levels";

export const STEP = 1 / 120, HW = 0.33, TALL = 1.12, REACH_W = 0.5;
/** kite: float down · sling: throw leaves · hopper: a second jump in the air · pebble: thorns and burrs cannot hurt you */
export type Power = "" | "kite" | "sling" | "hopper" | "pebble";
export const POWERS: Power[] = ["kite", "sling", "hopper", "pebble"];
export type Item = "kite" | "sling" | "hopper" | "pebble" | "heart" | "clover";
export const POT: Record<string, Item> = { K: "kite", L: "sling", H: "heart", J: "hopper", P: "pebble", C: "clover" };
export interface Input { x: number; jump: boolean; run: boolean; down: boolean; /** throw, where that is its own button (phones); otherwise pressing run throws */ act?: boolean; /** wrap yourself in a dandelion puff */ puff?: boolean }
export const REST: Input = { x: 0, jump: false, run: false, down: false };
export interface Player {
  id: 0 | 1; x: number; y: number; vx: number; vy: number; face: 1 | -1; ground: boolean; wall: -1 | 0 | 1; slam: number; glide: boolean; hearts: number; power: Power;
  inv: number; /** seconds until he drifts back in; 0 = in play */ out: number; drift: boolean; away: boolean; throws: number; hops: number;
  coyote: number; buf: number; held: boolean; ranHeld: boolean; lock: number; lift: number; cool: number;
  lives: number; /** how many times he has run out of lives */ conts: number; /** no lives left: sits out until a lantern, a restart or the next place */ gone: boolean; /** drops he picked up himself */ got: number;
  duck: boolean; /** holding the friend up */ carry: boolean; /** being held up */ up: boolean; upT: number; chain: number; landT: number; twirl: number; dizzy: number; slamT: number; /** the second jump is spent */ hopped: boolean; /** turning at speed */ skid: boolean; /** how well he rang the bell: 0 not yet, 1 to 3 */ rang: number;
}
/** how near the friend must be to be picked up: the button shows at the same distance */
export const GRAB = 1.5;
export const LIVES = 5, DROPS_A_LIFE = 50, START_HEARTS = 2;
const down = (p: Player) => p.out > 0 || p.drift || p.gone || p.away;
export interface Leaf { x: number; y: number; vx: number; t: number; mine: boolean }
export type Fx = { e: "jump" | "wall" | "land" | "slam" | "bounce" | "hurt" | "out" | "back" | "throw" | "drop" | "seed" | "pot" | "stomp" | "power" | "heart" | "lamp" | "goal" | "boss" | "bossdead" | "spring" | "friend" | "thud" | "grab" | "toss" | "bump" | "pop" | "life" | "gone" | "quake" | "twirl" | "puff" | "hop" | "chime" | "allin" | "both" | "skid"; x: number; y: number; id?: number; v?: number };
export const MAX_HEARTS = 3;

/* ── things that are only a function of time ── */
const tri = (t: number) => { const f = t - Math.floor(t); return f < 0.5 ? f * 2 : 2 - f * 2; };
export function foeAt(f: Foe, t: number): { x: number; y: number; dir: 1 | -1; up: number } {
  const span = f.b - f.a, per = span > 0.1 ? (2 * span) / f.speed : 1, k = t / per + f.phase, u = tri(k), dir = (k - Math.floor(k) < 0.5 ? 1 : -1) as 1 | -1, x = f.a + span * u;
  if (f.kind === "drip") { const h = ((t * 0.85 + f.phase) % 1 + 1) % 1, up = h < 0.62 ? 4 * 2.5 * (h / 0.62) * (1 - h / 0.62) : 0; return { x, y: f.y + up, dir, up }; }
  if (f.kind === "moth") return { x, y: f.y + Math.sin(t * 2.1 + f.phase * 6.283) * f.amp, dir, up: 1 };
  return { x, y: f.y, dir, up: 0 };
}
export const MUD_EVERY = 2.6;
/** The mud ball a toad has in the air now. */
export function mudAt(f: Foe, t: number): { x: number; y: number } | null { const u = (((t / MUD_EVERY + f.phase) % 1) + 1) % 1 * MUD_EVERY; if (u > 1.9) return null; return { x: f.a + f.face * (0.5 + 4.6 * u), y: f.y + 0.7 + 7.5 * u - 6.2 * u * u }; }
export function liftAt(l: Lift, t: number) { if (l.r) { const a = (t / l.every + l.phase) * 6.283185; return { x: l.x + Math.cos(a) * l.r - l.n / 2, y: l.y + Math.sin(a) * l.r }; } const s = (1 - Math.cos((t / l.every + l.phase) * 6.283185)) / 2; return { x: l.x + l.dx * s, y: l.y + l.dy * s }; }

export interface BossState { hp: number; t0: number; side: 1 | -1 }
export const BOSS_HP = 4, BOSS_W = 1.5, BOSS_H = 2.1;
/** The beetle king: shakes, charges across, then sits dazed. */
export function bossAt(lv: Level, b: BossState, t: number) {
  const A = lv.boss!, dash = 2.1 - (BOSS_HP - b.hp) * 0.28, cyc = 0.9 + dash + 1.9, u = Math.max(0, t - b.t0 - 1.2), n = Math.floor(u / cyc), v = u - n * cyc, from = (n % 2 === 0 ? b.side : -b.side) as 1 | -1, l = A.a + 1.8, r = A.b - 1.8, X = (s: number) => (s < 0 ? l : r);
  if (t - b.t0 < 1.2) return { x: X(b.side), y: A.y, mode: "spin" as const, dir: -b.side };
  if (v < 0.9) return { x: X(from) + Math.sin(v * 60) * 0.07, y: A.y, mode: "shake" as const, dir: -from };
  if (v < 0.9 + dash) { const s = (v - 0.9) / dash, e = s * s * (3 - 2 * s), hop = A.hops || b.hp <= 2 ? Math.abs(Math.sin(s * Math.PI * (b.hp <= 1 ? 3 : 2))) * 3.4 : 0; return { x: X(from) + (X(-from) - X(from)) * e, y: A.y + hop, mode: "dash" as const, dir: -from }; }
  return { x: X(-from), y: A.y, mode: "dazed" as const, dir: from };
}

/** How long the friend has to ring too, and how many stomps without landing earn a life. */
export const RING_WAIT = 5, HOPS_A_LIFE = 5;
const SOLID = new Set(["#", "o", "K", "L", "H", "J", "P", "C", "x", "G", "%"]);
export const isPot = (c: string) => c === "o" || c in POT;
export interface Rush { n: number; t0: number; got: Set<number>; done: boolean }

export class World {
  t = 0; p: Player[] = []; marks = new Set<string>(); fx: Fx[] = []; /** marks made here since last asked, for the other phone */ news: string[] = [];
  leaves: Leaf[] = []; items = new Map<string, Item>(); /** the chimes: which try, when it began, what has been caught */ rush: Rush[] = []; /** when the bell was first rung; the level ends when both have, or a little later */ ring = 0; /** both rang it */ both = false; popped = new Map<string, number>(); deadAt = new Map<number, number>();
  lamp = -1; boss: BossState | null = null; won = 0; drops = 0; seeds = 0; falls = 0; private clock = 0; resets = 0; /** drops carried over towards the next extra life */ bank = 0; /** true while old marks are being handed over */ replay = false; private seq = 0; private popT = 0;
  /** `mine`: which players this phone moves. The rest are puppets. */
  constructor(readonly lv: Level, readonly mine: (0 | 1)[], count: 1 | 2) {
    this.rush = lv.rushes.map(() => ({ n: 0, t0: -99, got: new Set<number>(), done: false })); for (let i = 0; i < count; i++) this.p.push({ id: i as 0 | 1, x: lv.start.x - i * 1.1, y: lv.start.y, vx: 0, vy: 0, face: 1, ground: true, wall: 0, slam: 0, glide: false, hearts: START_HEARTS, power: "", inv: 0, out: 0, drift: false, away: false, throws: 0, hops: 0, coyote: 0, buf: 0, held: true, ranHeld: true, lock: 0, lift: -1, cool: 0, lives: LIVES, conts: 0, gone: false, got: 0, duck: false, carry: false, up: false, upT: 0, chain: 0, landT: -9, twirl: 0, dizzy: 0, slamT: -9, hopped: false, skid: false, rang: 0 });
  }
  tile(tx: number, ty: number): string { if (tx < 0 || tx >= this.lv.w) return "#"; if (ty < 0 || ty >= this.lv.h) return " "; const c = this.lv.g[ty][tx]; if (c === " " || c === "#") return c; if ((isPot(c) || c === "x") && this.marks.has(`p${tx},${ty}`)) return " "; if (c === "G" && this.boss?.hp === 0) return " "; return c; }
  solid(tx: number, ty: number) { return SOLID.has(this.tile(tx, ty)); }
  private say(e: Fx["e"], x: number, y: number, id?: number, v?: number) { this.fx.push({ e, x, y, id, v }); }

  /** Something happened, here or on the other phone. Safe to repeat. */
  mark(m: string, by?: number): boolean {
    const k = m[0];
    if (k === "b") { const [hp, t0, side] = m.slice(1).split("@").map(Number); if (!(hp >= 0) || !Number.isFinite(t0) || (this.boss && hp >= this.boss.hp)) return false; const was = this.boss; this.boss = { hp, t0, side: side < 0 ? -1 : 1 }; if (was) { const q = bossAt(this.lv, was, this.t); this.say(hp ? "boss" : "bossdead", q.x, q.y + 1); } else this.say("thud", this.lv.boss!.b - 2, this.lv.boss!.y); this.news.push(m); return true; }
    if (k === "x") { this.meet(m); this.news.push(m); return true; }
    if (this.marks.has(m)) return false; const [a, c, e] = m.slice(1).split(",").map(Number); if (!Number.isFinite(a)) return false;
    if (k === "r") { if (a <= this.resets) return false; this.resets = a; this.restart(); }
    else if (k === "d") { this.bankDrops(1); if (by !== undefined && this.mine.includes(by as 0 | 1)) this.p[by].got++; this.say("drop", a + 0.5, c + 0.5); }
    else if (k === "s") { const s = this.lv.seeds[a]; if (!s) return false; this.seeds |= 1 << a; this.say("seed", s.x + 0.5, s.y + 0.5); }
    else if (k === "p") { const t = this.lv.g[c]?.[a]; if (!t || !(isPot(t) || t === "x")) return false; this.say("pot", a + 0.5, c + 0.5); if (t === "o") { this.bankDrops(3); this.popped.set(m, this.t); } else if (t !== "x") this.items.set(`i${a},${c}`, POT[t]); }
    else if (k === "i") { const id = `i${a},${c}`; if (this.p.every((q) => `${id},${q.id}` === m || this.marks.has(`${id},${q.id}`))) this.items.delete(id); }
    else if (k === "f") { const f = this.lv.foes[a]; if (!f) return false; this.deadAt.set(a, this.t); const q = foeAt(f, this.t); this.say("stomp", q.x, q.y + 0.4); }
    else if (k === "l") { const l = this.lv.lamps[a]; if (!l) return false; if (a > this.lamp) this.lamp = a; if (!this.replay) for (const i of this.mine) if (this.p[i]?.gone) this.back(this.p[i]); this.say("lamp", l.x, l.y + 1.5); }
    else if (k === "g") { const p = this.p[a], h = Math.max(1, Math.min(3, c || 1)); if (!p || p.rang) return false; p.rang = h; if (!this.ring) this.ring = this.t || 0.001; this.bankDrops(h * 5); this.say("goal", this.lv.goal.x, this.lv.goal.y + 2.5, a, h); if (h === 3 && !this.replay && this.mine.includes(p.id)) this.life(p); if (this.p.length > 1 && this.p.every((q) => q.rang)) { this.both = true; this.bankDrops(10); this.say("both", this.lv.goal.x, this.lv.goal.y + 3); } }
    else if (k === "c") { const r = this.rush[a]; if (!r || r.done || !(c > r.n) || !Number.isFinite(e)) return false; r.n = c; r.t0 = e / 100; r.got = new Set(); const o = this.lv.rushes[a]; this.say("chime", o.x + 0.5, o.y + 1); }
    else if (k === "e") { const r = this.rush[a], o = this.lv.rushes[a]; if (!r || !o?.drops[c] || r.n !== e) return false; r.got.add(c); this.bankDrops(1); if (by !== undefined && this.mine.includes(by as 0 | 1)) this.p[by].got++; this.say("drop", o.drops[c].x + 0.5, o.drops[c].y + 0.5); if (r.got.size === o.drops.length) { r.done = true; this.say("allin", o.drops[c].x, o.drops[c].y + 1); if (!this.replay) for (const i of this.mine) this.life(this.p[i]); } }
    else return false;
    this.marks.add(m); this.news.push(m); return true;
  }
  private life(p?: Player) { if (!p || p.gone) return; p.lives = Math.min(99, p.lives + 1); this.say("life", p.x, p.y + 1, p.id); }
  /** Can this chime's drops be caught now? */
  live(i: number) { const r = this.rush[i]; return !!r && r.n > 0 && !r.done && this.t - r.t0 < this.lv.rushes[i].secs && this.t - r.t0 > -1; }
  /** The strength of the warm wind here: 0 or 1. */
  wind(x: number, y: number) { return this.lv.winds.some((v) => x > v.x && x < v.x + v.w && y >= v.y - 0.1 && y < v.y + v.h) ? 1 : 0; }
  private bankDrops(n: number) { const was = Math.floor((this.bank + this.drops) / DROPS_A_LIFE); this.drops += n; if (!this.replay && Math.floor((this.bank + this.drops) / DROPS_A_LIFE) > was) for (const i of this.mine) { const p = this.p[i]; this.life(p); } }
  /* ── the two of them ── What one does to the other is a word too: x<number>,<who>,<what>,<x>,<y>,<way>. The one it happens to decides what it does to him, so both phones agree. */
  private tell(from: number, what: "slam" | "pop" | "grab" | "toss" | "drop" | "head", x = 0, y = 0, way = 0) { this.mark(`x${++this.seq},${from},${["slam", "pop", "grab", "toss", "drop", "head"].indexOf(what)},${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(way * 100)}`); }
  private meet(m: string) {
    if (this.replay) return; const [, from, what, X, Y, W] = m.slice(1).split(",").map(Number); if ((from !== 0 && from !== 1) || !Number.isFinite(what + X + Y + W)) return; const f = this.p[from], p = this.p[1 - from]; if (!f || !p) return; const x = X / 100, y = Y / 100, way = Math.max(-20, Math.min(20, W / 100)), ours = this.mine.includes(p.id);
    if (what === 0) { f.slamT = this.t; if (Math.abs(p.slamT - this.t) < 0.55) { this.quake((p.x + f.x) / 2, y); return; } const d = p.x - x; if (ours && !down(p) && !p.up && Math.abs(p.y - y) < 1.4 && Math.abs(d) < 2.1 && p.slam === 0) { const hard = Math.abs(d) < 0.75; p.dizzy = hard ? 0.6 : 0.3; p.lock = p.dizzy; p.vx = Math.sign(d || 1) * (hard ? 3 : 7.5); p.vy = hard ? 5 : 8.5; p.ground = false; p.lift = -1; if (p.carry) this.letGo(p, false); this.say("bump", p.x, p.y + 0.5, p.id); } }
    else if (!ours) return;
    else if (what === 1) { if (!p.drift) return; p.drift = false; p.inv = 1.4; p.vy = 7; p.vx = 0; p.held = true; if (!this.free(p.x, p.y)) { p.x = f.x; p.y = f.y; } this.say("pop", p.x, p.y + 0.6, p.id); }
    else if (what === 2) { if (down(p) || p.up || p.carry) return; p.up = true; p.upT = 0; p.slam = 0; p.duck = false; p.held = true; this.say("grab", p.x, p.y + 0.5, p.id); }
    else if (what === 3 || what === 4) { if (!p.up) return; p.up = false; if (!this.free(p.x, p.y)) { p.x = f.x; p.y = f.y; } p.vx = what === 3 ? way : 0; p.vy = what === 3 ? 10 : 3; p.lock = what === 3 ? 0.4 : 0.1; p.ground = false; p.held = true; this.say(what === 3 ? "toss" : "bump", p.x, p.y + 0.5, p.id); }
    else if (what === 5) { if (!p.ground && p.vy > -6) p.vy = -6; p.dizzy = Math.max(p.dizzy, 0.12); this.say("bump", p.x, p.y + 1, p.id); }
  }
  /** Both slammed together: everything on the ground nearby is squashed. */
  private quake(x: number, y: number) { for (const p of this.p) p.slamT = -9; this.say("quake", x, y); this.lv.foes.forEach((f, i) => { const q = foeAt(f, this.t); if (!this.deadAt.has(i) && q.up < 0.3 && Math.abs(q.x - x) < 11 && Math.abs(q.y - y) < 7) this.mark("f" + i); }); }
  private free(x: number, y: number) { for (const a of [-HW + 0.02, HW - 0.02]) for (const b of [0.05, 0.6, TALL - 0.05]) if (this.solid(Math.floor(x + a), Math.floor(y + b))) return false; return true; }
  private letGo(p: Player, toss: boolean) { if (!p.carry) return; p.carry = false; p.cool = 0.35; this.tell(p.id, toss ? "toss" : "drop", 0, 0, p.face * 11.5 + p.vx * 0.5); }
  /** Back in after running out: five more lives. Alone, or with nobody up, straight to the lantern. */
  private back(p: Player) { p.gone = false; p.lives = LIVES; p.out = 0; this.comeBack(p); }
  /** Nobody is up: everyone on this phone starts again from the last lantern. */
  private restart() { if (this.replay) return; const s = this.lampSpot(); for (const i of this.mine) { const p = this.p[i]; if (!p) continue; if (p.gone) { p.gone = false; p.lives = LIVES; } p.out = 0; p.drift = p.up = p.carry = p.duck = false; p.x = s.x - i * 0.9; p.y = s.y; p.vx = p.vy = 0; p.ground = true; p.inv = 2; p.held = true; p.slam = 0; p.hearts = Math.max(START_HEARTS, p.hearts); this.say("back", p.x, p.y, p.id); } }

  /** Everything so far, for a friend who has just come (back) in. */
  all() { return [...Array.from(this.marks), ...(this.boss ? [`b${this.boss.hp}@${this.boss.t0}@${this.boss.side}`] : [])]; }
  takeNews() { const n = this.news; this.news = []; return n; } takeFx() { const f = this.fx; this.fx = []; return f; }

  /** Run `dt` real seconds. `rate` nudges the clock to match the friend's. */
  run(dt: number, input: (i: number) => Input, rate = 1) { this.clock += Math.min(dt, 0.1); while (this.clock >= STEP) { this.clock -= STEP; this.step(input, STEP * rate); } }
  step(input: (i: number) => Input, adv = STEP) {
    const t0 = this.t; this.t += adv;
    for (const i of this.mine) if (this.p[i]) this.move(this.p[i], this.won || this.p[i].rang ? REST : input(i), t0);
    if (this.ring && !this.won) { const slow = this.p.some((q) => !q.rang && !q.gone && !q.away && !q.out); if (this.t - this.ring > (slow ? RING_WAIT : 0.6)) this.won = this.t; }
    for (const l of this.leaves) { l.t += STEP; l.x += l.vx * STEP; l.vx *= 1 - 0.5 * STEP; const hit = this.solid(Math.floor(l.x), Math.floor(l.y)); if (hit) l.t = 9; if (l.mine) this.leafHits(l); } this.leaves = this.leaves.filter((l) => l.t < 1.3);
    if (this.mine.length && !this.ring && this.p.every(down) && this.mine.every((i) => !this.p[i] || this.p[i].out <= 0)) this.mark("r" + (this.resets + 1));
    const A = this.lv.boss; if (A && !this.boss && this.mine.some((i) => this.p[i] && this.p[i].x > A.a + 3 && !this.p[i].out)) this.mark(`b${BOSS_HP}@${this.t.toFixed(2)}@1`);
  }
  leaf(x: number, y: number, face: number, mine: boolean) { this.leaves.push({ x: x + face * 0.4, y: y + 0.6, vx: face * 15, t: 0, mine }); }
  private leafHits(l: Leaf) {
    for (let i = 0; i < this.lv.foes.length; i++) { const f = this.lv.foes[i]; if (Math.abs(f.a - l.x) > 30 || this.deadAt.has(i)) continue; const q = foeAt(f, this.t); if (Math.abs(q.x - l.x) < 0.6 && l.y > q.y - 0.1 && l.y < q.y + 1.1) { this.mark("f" + i); l.t = 9; return; } }
  }

  private lampSpot() { const l = this.lamp >= 0 ? this.lv.lamps[this.lamp] : null; return l ? { x: l.x, y: l.y } : { x: this.lv.start.x, y: this.lv.start.y }; }
  private knock(p: Player) { if (p.out) return; p.out = 1.6; p.hearts = START_HEARTS; if (p.carry) this.letGo(p, false); p.up = false; p.duck = false; p.dizzy = 0; p.lives = Math.max(0, p.lives - 1); if (!p.lives) p.conts++; p.power = ""; p.vx = p.vy = 0; p.slam = 0; p.glide = false; p.lift = -1; this.falls++; this.say("out", p.x, p.y + 0.5, p.id); }
  hurt(p: Player, from: number) { if (p.inv > 0 || p.out || p.drift || p.gone || p.up || p.rang || this.won) return; if (p.power) p.power = ""; else if (--p.hearts <= 0) return this.knock(p); p.inv = 1.8; p.vx = p.x < from ? -7 : 7; p.vy = 9; p.lock = 0.22; p.slam = 0; p.ground = false; if (p.carry) this.letGo(p, false); this.say("hurt", p.x, p.y + 0.6, p.id); }
  private comeBack(p: Player) {
    if (!p.lives) { p.gone = true; this.say("gone", p.x, Math.max(1, p.y), p.id); return; }
    const pal = this.p.find((q) => q !== p && !down(q)); p.inv = 2; p.vx = p.vy = 0; p.held = true; p.buf = 0; p.drift = true; if (pal) { p.x = Math.max(1, pal.x - 5); p.y = Math.min(this.lv.h + 1, pal.y + 6); this.say("back", p.x, p.y, p.id); } // nobody up: step() restarts them both
  }

  private move(p: Player, k: Input, t0: number) {
    const dt = STEP; p.inv = Math.max(0, p.inv - dt); p.cool = Math.max(0, p.cool - dt);
    p.dizzy = Math.max(0, p.dizzy - dt); p.twirl = Math.max(0, p.twirl - dt); if (p.gone) return; if (p.out) { p.out -= dt; if (p.out <= 0) { p.out = 0; this.comeBack(p); } return; }
    const press = k.jump && !p.held, fire = k.act ?? k.run, act = fire && !p.ranHeld; p.held = k.jump; const letgo = p.ranHeld && !fire; p.ranHeld = fire; p.buf = press ? 0.12 : Math.max(0, p.buf - dt); p.lock = Math.max(0, p.lock - dt);
    const pal = this.p.find((q) => q !== p && !down(q));
    if (p.drift) { // in a puff: float to the friend, who has to pop you. Tapping jump hurries it.
      if (pal) { const dx = pal.x - p.x, dy = pal.y + 1.1 + Math.sin(this.t * 2) * 0.5 - p.y, d = Math.hypot(dx, dy) || 1, v = d > 12 ? 13 : 2.6; if (press) { p.vx += (dx / d) * 5; p.vy += (dy / d) * 5; } p.vx += ((dx / d) * v + k.x * 2.5 - p.vx) * 2.2 * dt; p.vy += ((dy / d) * v - p.vy) * 2.2 * dt; } else { p.vx *= 1 - dt; p.vy *= 1 - dt; }
      p.x = Math.max(HW, Math.min(this.lv.w - HW, p.x + p.vx * dt)); p.y = Math.max(1, Math.min(this.lv.h + 2, p.y + p.vy * dt)); return;
    }
    if (k.puff && pal && !p.up && !p.carry) { p.drift = true; p.vx = 0; p.vy = 5; p.slam = 0; p.duck = false; p.lift = -1; p.ground = false; this.say("puff", p.x, p.y + 0.5, p.id); return; }
    const other = this.p.find((q) => q !== p);
    if (p.up) { // carried: jump to wriggle free
      p.upT += dt; if (!other || down(other) || (!other.carry && p.upT > 0.6)) { p.up = false; p.vy = 4; } else { p.x = other.x; p.y = other.y + TALL + 0.02; p.vx = other.vx; p.vy = 0; p.face = other.face; p.ground = false; if (press && p.upT > 0.35) { p.up = false; p.vy = 13; p.buf = 0; if (!this.free(p.x, p.y)) p.y = other.y; this.say("jump", p.x, p.y, p.id); } this.touch(p); return; }
    }
    if (p.carry) { p.upT += dt; if (!other || down(other) || (!other.up && p.upT > 0.6)) p.carry = false; else if (letgo) this.letGo(p, !k.down); }
    const near = !!pal && !pal.up && !pal.carry && Math.abs(pal.x - p.x) < GRAB && Math.abs(pal.y - p.y) < 0.6;
    let used = false; if (act && near && p.ground && pal!.ground && !p.carry && p.cool <= 0) { p.carry = true; p.upT = 0; used = true; this.tell(p.id, "grab"); }
    // Bodies are solid: walk into each other and you both get pushed.
    if (pal && !p.carry && !pal.up && pal.inv <= 0 && p.inv <= 0) { const dx = p.x - pal.x, ov = 0.64 - Math.abs(dx); if (ov > 0 && Math.abs(p.y - pal.y) < 0.8) { const sd = Math.sign(dx) || (p.id ? 1 : -1); p.x += sd * ov * 9 * dt; const hit = (pal.vx - p.vx) * sd; if (hit > 4 && p.lock <= 0) { p.vx += sd * hit * 0.9; p.lock = 0.13; if (hit > 9 && p.ground) { p.vy = 5.5; p.ground = false; p.lift = -1; } this.say("bump", p.x - sd * 0.3, p.y + 0.5, p.id); } } }
    // Ducking: small, and you slide.
    const want = k.down && p.ground && !p.carry; if (want) p.duck = true; else if (p.duck && !this.solid(Math.floor(p.x - HW + 0.03), Math.floor(p.y + TALL - 0.03)) && !this.solid(Math.floor(p.x + HW - 0.03), Math.floor(p.y + TALL - 0.03))) p.duck = false;
    const H = p.duck ? 0.62 : TALL;
    const ice = p.ground && (this.lv.ice || p.duck), dir = p.lock > 0 || (p.duck && p.ground) ? 0 : Math.abs(k.x) > 0.2 ? Math.sign(k.x) : 0, top = (k.run ? 9.4 : 6) * (dir ? Math.max(0.45, Math.min(1, Math.abs(k.x))) : 1);
    if (dir) p.face = dir as 1 | -1; const sk = p.ground && p.vx * dir < -4.5; if (sk && !p.skid) this.say("skid", p.x, p.y, p.id); p.skid = sk;
    // Along the ground.
    if (p.slam === 0) { const want = dir * top, turning = dir && p.vx * dir < 0, a = p.ground ? (dir ? (turning ? (Math.abs(p.vx) > 5 ? 34 : 46) : Math.abs(p.vx) > 6 ? 9.5 : 27) : Math.abs(p.vx) > 6 ? 15 : 21) * (ice ? 0.28 : 1) : dir ? (turning ? 31 : Math.abs(p.vx) > 6 ? 12 : 23) : 4; if (p.lock <= 0 || p.ground) p.vx += Math.max(-a * dt, Math.min(a * dt, want - p.vx)); }
    // Jumps.
    if (!p.ground) p.landT = this.t; p.coyote = p.ground ? 0.09 : Math.max(0, p.coyote - dt); if (p.ground) { p.hops = 0; p.hopped = false; } if (p.wall) p.hopped = false;
    if (p.buf > 0 && p.slam === 0) {
      if (p.coyote > 0) { p.chain = this.t - p.landT < 0.2 && Math.abs(p.vx) > 5 && p.chain < 2 ? p.chain + 1 : 0; p.vy = 17.2 + Math.min(1, Math.abs(p.vx) / 9.4) * 1.5 + p.chain * 1.3 - (p.carry ? 1.5 : 0); if (p.chain === 2) p.twirl = 0.5; p.buf = p.coyote = 0; p.ground = false; p.lift = -1; this.say("jump", p.x, p.y, p.id); }
      else if (p.wall) { p.vy = 16.2; p.vx = -p.wall * 8.4; p.face = -p.wall as 1 | -1; p.lock = 0.16; p.buf = 0; p.wall = 0; this.say("wall", p.x + HW * -p.face, p.y + 0.5, p.id); }
      else if (press && p.power === "hopper" && !p.hopped && !p.carry) { p.hopped = true; p.vy = 16.4; p.buf = 0; this.say("hop", p.x, p.y, p.id); }
      else if (press && p.twirl <= 0 && p.vy < 9 && p.power !== "kite") { p.twirl = 0.42; p.vy = Math.max(p.vy, p.vy < -4 ? -1 : 2.5); this.say("twirl", p.x, p.y + 0.5, p.id); }
    }
    // Slam.
    if (k.down && !p.ground && p.slam === 0 && p.coyote <= 0 && p.vy < 13 && !p.wall) { p.slam = 0.17; p.vx = 0; p.vy = 0; p.glide = false; }
    if (p.slam > 0) { p.slam -= dt; p.vy = 0; if (p.slam <= 0) { p.slam = -1; p.vy = -27; } }
    else if (p.slam < 0) p.vy = -27;
    else { const g = p.vy > 0 ? (k.jump ? (p.vy < 3 ? 31 : 37) : 72) : 54; p.vy -= g * dt; p.glide = p.power === "kite" && k.jump && p.vy < 0; if (p.glide && p.vy < -2.6) p.vy = -2.6; if (p.wall && p.vy < -4.5) p.vy = -4.5; if (p.vy < -21) p.vy = -21; if (this.wind(p.x, p.y + 0.4)) { const up = p.glide || k.jump ? 9 : 6.5; if (p.vy < up) p.vy = Math.min(up, p.vy + (g + 46) * dt); } }
    if (act && !used && !p.carry && p.power === "sling" && p.cool <= 0) { p.cool = 0.32; p.throws++; this.leaf(p.x, p.y, p.face, true); this.say("throw", p.x, p.y + 0.6, p.id); }
    // Riding a lift.
    if (p.lift >= 0) { const l = this.lv.lifts[p.lift], a = liftAt(l, t0), b = liftAt(l, this.t); p.x += b.x - a.x; p.y = b.y; }
    // Sideways.
    const wasAir = !p.ground, vy0 = p.vy; p.x += p.vx * dt; p.wall = 0; const y0 = Math.floor(p.y + 0.02), y1 = Math.floor(p.y + H - 0.02);
    for (const s of [-1, 1] as const) { const ex = Math.floor(p.x + s * HW); let hit = false, slide = false; for (let ty = y0; ty <= y1; ty++) if (this.solid(ex, ty)) { hit = true; if (ty > 0) slide = true; } if (hit) { p.x = s > 0 ? ex - HW - 0.0005 : ex + 1 + HW + 0.0005; if (p.vx * s > 0) p.vx = 0; if (slide && !p.ground && p.vy < 6 && dir === s && this.solid(ex, Math.floor(p.y + 0.6))) p.wall = s; } }
    // Up and down.
    const feet = p.y; p.y += p.vy * dt; p.ground = false; const xa = Math.floor(p.x - HW + 0.03), xb = Math.floor(p.x + HW - 0.03);
    if (p.vy > 0) { const ty = Math.floor(p.y + H); let best = -1, bd = 9; for (let tx = xa; tx <= xb; tx++) if (this.solid(tx, ty)) { const d = Math.abs(tx + 0.5 - p.x); if (d < bd) { bd = d; best = tx; } } if (best >= 0) { // a little forgiveness at the corner
        const side = p.x - (best + 0.5); if (xa !== xb && bd > 0.62 && !this.solid(best + Math.sign(side), ty)) p.x = side > 0 ? best + 1 + HW : best - HW; else { p.y = ty - H - 0.001; p.vy = -1; this.hit(best, ty); this.say("thud", p.x, p.y + TALL); } } }
    else {
      const ty = Math.floor(p.y); let land = false, broke = false;
      for (let tx = xa; tx <= xb; tx++) { const c = this.tile(tx, ty); if (SOLID.has(c)) { if (p.slam < 0 && (isPot(c) || c === "x")) { this.hit(tx, ty); broke = true; } else land = true; } else if (c === "=" && feet >= ty + 1 - 0.02) land = true; }
      if (land && !broke) { p.y = ty + 1; p.ground = true; } else if (broke) { p.slam = 0; p.vy = 11; }
      p.lift = -1; if (!p.ground) for (let i = 0; i < this.lv.lifts.length; i++) { const l = this.lv.lifts[i], b = liftAt(l, this.t), a = liftAt(l, t0); if (p.x > b.x - HW + 0.05 && p.x < b.x + l.n + HW - 0.05 && p.y <= b.y + 0.03 && feet >= a.y - 0.12) { p.y = b.y; p.ground = true; p.lift = i; break; } }
      if (p.ground) { if (p.slam < 0) { this.say("slam", p.x, p.y, p.id); p.slam = 0; p.slamT = this.t; if (this.p.length > 1) this.tell(p.id, "slam", p.x, p.y); } else if (wasAir && vy0 < -7) this.say("land", p.x, p.y, p.id, -vy0); p.vy = 0; p.glide = false; }
    }
    if (p.y < -2.5) return this.knock(p);
    this.touch(p);
  }
  private hit(tx: number, ty: number) { const c = this.tile(tx, ty); if (isPot(c) || c === "x") this.mark(`p${tx},${ty}`); }

  private touch(p: Player) {
    const x0 = Math.floor(p.x - REACH_W), x1 = Math.floor(p.x + REACH_W), y0 = Math.floor(p.y), y1 = Math.floor(p.y + TALL);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const c = this.tile(tx, ty); if (c === "d") this.mark(`d${tx},${ty}`, p.id);
      else if (c === "^" && p.power !== "pebble" && Math.abs(tx + 0.5 - p.x) < 0.62 && p.y < ty + 0.55) this.hurt(p, tx + 0.5 + (p.vx > 0 ? 0.2 : -0.2));
      else if (c === "S" && p.vy <= 0 && p.y < ty + 0.6 && Math.abs(tx + 0.5 - p.x) < 0.75) { p.vy = 27; p.slam = 0; p.ground = false; p.coyote = 0; p.held = true; this.say("spring", tx + 0.5, ty, p.id); }
      const it = this.items.get(`i${tx},${ty}`); if (it && this.t > 0 && !this.marks.has(`i${tx},${ty},${p.id}`)) { this.mark(`i${tx},${ty},${p.id}`); if (it === "clover") this.life(p); else if (it === "heart") { p.hearts = Math.min(MAX_HEARTS, p.hearts + 1); this.say("heart", p.x, p.y + 1, p.id); } else { p.power = it; this.say("power", p.x, p.y + 1, p.id); } }
    }
    this.lv.seeds.forEach((s, i) => { if (!(this.seeds & (1 << i)) && Math.abs(s.x + 0.5 - p.x) < 0.85 && s.y + 0.5 > p.y - 0.3 && s.y + 0.5 < p.y + TALL + 0.4) this.mark("s" + i); });
    this.lv.lamps.forEach((l, i) => { if (Math.abs(l.x - p.x) < 0.9 && p.y >= l.y - 0.5 && p.y < l.y + 4 && !this.marks.has("l" + i)) { if (this.mark("l" + i)) p.hearts = Math.max(p.hearts, START_HEARTS); } });
    this.lv.rushes.forEach((r, i) => { const s = this.rush[i]; if (s.done) return; if (this.live(i)) r.drops.forEach((d, j) => { if (!s.got.has(j) && Math.abs(d.x + 0.5 - p.x) < 0.8 && d.y + 0.5 > p.y - 0.3 && d.y + 0.5 < p.y + TALL + 0.3) this.mark(`e${i},${j},${s.n}`, p.id); }); else if (Math.abs(r.x + 0.5 - p.x) < 0.8 && p.y < r.y + 1.6 && p.y > r.y - 1) this.mark(`c${i},${s.n + 1},${Math.round(this.t * 100)}`); });
    const g = this.lv.goal; if (!this.won && !p.rang && Math.abs(g.x - p.x) < 1.1 && p.y < g.y + 6 && p.y > g.y - 1) this.mark(`g${p.id},${p.y - g.y > 3 ? 3 : p.y - g.y > 1.4 ? 2 : 1}`, p.id);
    // Your friend's head is a springboard.
    for (const q of this.p) if (q !== p && !down(q) && !q.up && !p.up && !p.carry && Math.abs(q.x - p.x) < 0.7 && p.vy < 0 && p.y > q.y + 0.65 && p.y < q.y + TALL + 0.15 && p.slam === 0) { p.vy = p.held ? 21 : 13; p.y = q.y + TALL + 0.16; this.say("friend", p.x, p.y, p.id); this.tell(p.id, "head"); }
    if (!down(p)) for (const q of this.p) if (q !== p && q.drift && !q.away && Math.abs(q.x - p.x) < 1 && Math.abs(q.y + 0.5 - p.y - 0.5) < 1.2 && this.t - this.popT > 0.4) { this.popT = this.t; this.tell(p.id, "pop"); }
    for (let i = 0; i < this.lv.foes.length; i++) {
      const f = this.lv.foes[i]; if (p.x < f.a - 14 || p.x > f.b + 14 || this.deadAt.has(i)) continue;
      if (f.kind === "toad") { const m = mudAt(f, this.t); if (m && Math.abs(m.x - p.x) < 0.5 && m.y > p.y - 0.15 && m.y < p.y + TALL + 0.1) this.hurt(p, m.x); }
      const q = foeAt(f, this.t); if (Math.abs(q.x - p.x) > 0.72 || p.y > q.y + 0.85 || p.y + (p.duck ? 0.62 : TALL) < q.y + 0.1) continue;
      if (p.slam < 0 && (f.kind !== "burr" || p.power === "pebble")) { this.mark("f" + i); continue; }
      if (f.kind !== "burr" && p.vy < 1 && !p.ground && p.y > q.y + 0.22) { this.mark("f" + i); p.vy = p.held ? 17.5 : 11; p.hopped = false; if (++p.hops === HOPS_A_LIFE) this.life(p); } else if (f.kind === "burr" && p.power === "pebble") continue; else this.hurt(p, q.x);
    }
    if (this.boss && this.boss.hp > 0) {
      const q = bossAt(this.lv, this.boss, this.t); if (Math.abs(q.x - p.x) < BOSS_W * 0.8 && p.y < q.y + BOSS_H && p.y + TALL > q.y) {
        if (p.vy < 0 && p.y > q.y + BOSS_H * 0.5) { p.vy = 17; if (p.slam < 0) p.slam = 0; if (q.mode === "dazed") this.mark(`b${this.boss.hp - 1}@${this.t.toFixed(2)}@${q.x > (this.lv.boss!.a + this.lv.boss!.b) / 2 ? 1 : -1}`); else this.say("bounce", p.x, p.y, p.id); } else if (q.mode !== "spin") this.hurt(p, q.x);
      }
    }
  }
}
