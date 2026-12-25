/**
 * lib/mb/sim.ts — Moss & Bramble: the rules (Leo, 25 Dec 2026).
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
export type Power = "" | "kite" | "sling";
export interface Input { x: number; jump: boolean; run: boolean; down: boolean; /** throw, where that is its own button (phones); otherwise pressing run throws */ act?: boolean }
export const REST: Input = { x: 0, jump: false, run: false, down: false };
export interface Player {
  id: 0 | 1; x: number; y: number; vx: number; vy: number; face: 1 | -1; ground: boolean; wall: -1 | 0 | 1; slam: number; glide: boolean; hearts: number; power: Power;
  inv: number; /** seconds until he drifts back in; 0 = in play */ out: number; drift: boolean; away: boolean; throws: number; hops: number;
  coyote: number; buf: number; held: boolean; ranHeld: boolean; lock: number; lift: number; cool: number;
}
export interface Leaf { x: number; y: number; vx: number; t: number; mine: boolean }
export type Fx = { e: "jump" | "wall" | "land" | "slam" | "bounce" | "hurt" | "out" | "back" | "throw" | "drop" | "seed" | "pot" | "stomp" | "power" | "heart" | "lamp" | "goal" | "boss" | "bossdead" | "spring" | "friend" | "thud"; x: number; y: number; id?: number; v?: number };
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
export function liftAt(l: Lift, t: number) { const s = (1 - Math.cos((t / l.every + l.phase) * 6.283185)) / 2; return { x: l.x + l.dx * s, y: l.y + l.dy * s }; }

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

const SOLID = new Set(["#", "o", "K", "L", "H", "x", "G", "%"]);
export const isPot = (c: string) => c === "o" || c === "K" || c === "L" || c === "H";

export class World {
  t = 0; p: Player[] = []; marks = new Set<string>(); fx: Fx[] = []; /** marks made here since last asked, for the other phone */ news: string[] = [];
  leaves: Leaf[] = []; items = new Map<string, "kite" | "sling" | "heart">(); popped = new Map<string, number>(); deadAt = new Map<number, number>();
  lamp = -1; boss: BossState | null = null; won = 0; drops = 0; seeds = 0; falls = 0; private clock = 0;
  /** `mine`: which players this phone moves. The rest are puppets. */
  constructor(readonly lv: Level, readonly mine: (0 | 1)[], count: 1 | 2) {
    for (let i = 0; i < count; i++) this.p.push({ id: i as 0 | 1, x: lv.start.x - i * 1.1, y: lv.start.y, vx: 0, vy: 0, face: 1, ground: true, wall: 0, slam: 0, glide: false, hearts: MAX_HEARTS, power: "", inv: 0, out: 0, drift: false, away: false, throws: 0, hops: 0, coyote: 0, buf: 0, held: true, ranHeld: true, lock: 0, lift: -1, cool: 0 });
  }
  tile(tx: number, ty: number): string { if (tx < 0 || tx >= this.lv.w) return "#"; if (ty < 0 || ty >= this.lv.h) return " "; const c = this.lv.g[ty][tx]; if (c === " " || c === "#") return c; if ((isPot(c) || c === "x") && this.marks.has(`p${tx},${ty}`)) return " "; if (c === "G" && this.boss?.hp === 0) return " "; return c; }
  solid(tx: number, ty: number) { return SOLID.has(this.tile(tx, ty)); }
  private say(e: Fx["e"], x: number, y: number, id?: number, v?: number) { this.fx.push({ e, x, y, id, v }); }

  /** Something happened, here or on the other phone. Safe to repeat. */
  mark(m: string, by?: number): boolean {
    const k = m[0];
    if (k === "b") { const [hp, t0, side] = m.slice(1).split("@").map(Number); if (!(hp >= 0) || !Number.isFinite(t0) || (this.boss && hp >= this.boss.hp)) return false; const was = this.boss; this.boss = { hp, t0, side: side < 0 ? -1 : 1 }; if (was) { const q = bossAt(this.lv, was, this.t); this.say(hp ? "boss" : "bossdead", q.x, q.y + 1); } else this.say("thud", this.lv.boss!.b - 2, this.lv.boss!.y); this.news.push(m); return true; }
    if (this.marks.has(m)) return false; const [a, c] = m.slice(1).split(",").map(Number); if (!Number.isFinite(a)) return false;
    if (k === "d") { this.drops++; this.say("drop", a + 0.5, c + 0.5); }
    else if (k === "s") { const s = this.lv.seeds[a]; if (!s) return false; this.seeds |= 1 << a; this.say("seed", s.x + 0.5, s.y + 0.5); }
    else if (k === "p") { const t = this.lv.g[c]?.[a]; if (!t || !(isPot(t) || t === "x")) return false; this.say("pot", a + 0.5, c + 0.5); if (t === "o") { this.drops += 3; this.popped.set(m, this.t); } else if (t !== "x") this.items.set(`i${a},${c}`, t === "K" ? "kite" : t === "L" ? "sling" : "heart"); }
    else if (k === "i") { this.items.delete(m); }
    else if (k === "f") { const f = this.lv.foes[a]; if (!f) return false; this.deadAt.set(a, this.t); const q = foeAt(f, this.t); this.say("stomp", q.x, q.y + 0.4); }
    else if (k === "l") { const l = this.lv.lamps[a]; if (!l) return false; if (a > this.lamp) this.lamp = a; this.say("lamp", l.x, l.y + 1.5); }
    else if (k === "g") { this.won = this.t || 0.001; this.say("goal", this.lv.goal.x, this.lv.goal.y + 2.5, by); }
    else return false;
    this.marks.add(m); this.news.push(m); return true;
  }
  /** Everything so far, for a friend who has just come (back) in. */
  all() { return [...Array.from(this.marks), ...(this.boss ? [`b${this.boss.hp}@${this.boss.t0}@${this.boss.side}`] : [])]; }
  takeNews() { const n = this.news; this.news = []; return n; } takeFx() { const f = this.fx; this.fx = []; return f; }

  /** Run `dt` real seconds. `rate` nudges the clock to match the friend's. */
  run(dt: number, input: (i: number) => Input, rate = 1) { this.clock += Math.min(dt, 0.1); while (this.clock >= STEP) { this.clock -= STEP; this.step(input, STEP * rate); } }
  step(input: (i: number) => Input, adv = STEP) {
    const t0 = this.t; this.t += adv;
    for (const i of this.mine) if (this.p[i]) this.move(this.p[i], this.won ? { ...REST, x: 0 } : input(i), t0);
    for (const l of this.leaves) { l.t += STEP; l.x += l.vx * STEP; l.vx *= 1 - 0.5 * STEP; const hit = this.solid(Math.floor(l.x), Math.floor(l.y)); if (hit) l.t = 9; if (l.mine) this.leafHits(l); } this.leaves = this.leaves.filter((l) => l.t < 1.3);
    const A = this.lv.boss; if (A && !this.boss && this.mine.some((i) => this.p[i] && this.p[i].x > A.a + 3 && !this.p[i].out)) this.mark(`b${BOSS_HP}@${this.t.toFixed(2)}@1`);
  }
  leaf(x: number, y: number, face: number, mine: boolean) { this.leaves.push({ x: x + face * 0.4, y: y + 0.6, vx: face * 15, t: 0, mine }); }
  private leafHits(l: Leaf) {
    for (let i = 0; i < this.lv.foes.length; i++) { const f = this.lv.foes[i]; if (Math.abs(f.a - l.x) > 30 || this.deadAt.has(i)) continue; const q = foeAt(f, this.t); if (Math.abs(q.x - l.x) < 0.6 && l.y > q.y - 0.1 && l.y < q.y + 1.1) { this.mark("f" + i); l.t = 9; return; } }
  }

  private lampSpot() { const l = this.lamp >= 0 ? this.lv.lamps[this.lamp] : null; return l ? { x: l.x, y: l.y } : { x: this.lv.start.x, y: this.lv.start.y }; }
  private knock(p: Player) { if (p.out) return; p.out = 1.6; p.hearts = MAX_HEARTS; p.power = ""; p.vx = p.vy = 0; p.slam = 0; p.glide = false; p.lift = -1; this.falls++; this.say("out", p.x, p.y + 0.5, p.id); }
  hurt(p: Player, from: number) { if (p.inv > 0 || p.out || p.drift || this.won) return; if (p.power) p.power = ""; else if (--p.hearts <= 0) return this.knock(p); p.inv = 1.8; p.vx = p.x < from ? -7 : 7; p.vy = 9; p.lock = 0.22; p.slam = 0; p.ground = false; this.say("hurt", p.x, p.y + 0.6, p.id); }
  private comeBack(p: Player) {
    const pal = this.p.find((q) => q !== p && !q.out && !q.drift && !q.away); p.inv = 2; p.vx = p.vy = 0; p.held = true; p.buf = 0;
    if (pal) { p.drift = true; p.x = Math.max(1, pal.x - 0.8); p.y = Math.min(this.lv.h + 1, pal.y + 7); } else { const s = this.lampSpot(); p.x = s.x; p.y = s.y; p.ground = true; } this.say("back", p.x, p.y, p.id);
  }

  private move(p: Player, k: Input, t0: number) {
    const dt = STEP; p.inv = Math.max(0, p.inv - dt); p.cool = Math.max(0, p.cool - dt);
    if (p.out) { p.out -= dt; if (p.out <= 0) { p.out = 0; this.comeBack(p); } return; }
    const press = k.jump && !p.held, fire = k.act ?? k.run, act = fire && !p.ranHeld; p.held = k.jump; p.ranHeld = fire; p.buf = press ? 0.12 : Math.max(0, p.buf - dt); p.lock = Math.max(0, p.lock - dt);
    if (p.drift) { // floating back in on a dandelion: steer, then drop
      p.vx += (k.x * 6 - p.vx) * 5 * dt; p.x += p.vx * dt; p.y -= 1.5 * dt; p.x = Math.max(HW, Math.min(this.lv.w - HW, p.x)); const free = !this.solid(Math.floor(p.x - HW), Math.floor(p.y)) && !this.solid(Math.floor(p.x + HW), Math.floor(p.y)) && !this.solid(Math.floor(p.x), Math.floor(p.y + TALL)); const under = this.solid(Math.floor(p.x), Math.floor(p.y - 0.1));
      const pal = this.p.find((q) => q !== p && !q.out && !q.drift); if (pal && Math.abs(pal.x - p.x) > 11) p.x += Math.sign(pal.x - p.x) * 14 * dt; if (!free) p.y += 4 * dt; else if (press || under) { p.drift = false; p.inv = 1.6; p.vy = 0; p.buf = 0; } if (p.y < 1) p.y = 1; return;
    }
    const ice = p.ground && this.lv.ice, dir = p.lock > 0 ? 0 : Math.abs(k.x) > 0.2 ? Math.sign(k.x) : 0, top = (k.run ? 9.4 : 6) * (dir ? Math.max(0.45, Math.min(1, Math.abs(k.x))) : 1);
    if (dir) p.face = dir as 1 | -1;
    // Along the ground.
    if (p.slam === 0) { const want = dir * top, turning = dir && p.vx * dir < 0, a = p.ground ? (dir ? (turning ? 52 : Math.abs(p.vx) > 6 ? 13 : 32) : 30) * (ice ? 0.28 : 1) : dir ? (turning ? 38 : 26) : 7; if (p.lock <= 0 || p.ground) p.vx += Math.max(-a * dt, Math.min(a * dt, want - p.vx)); }
    // Jumps.
    p.coyote = p.ground ? 0.09 : Math.max(0, p.coyote - dt); if (p.ground) p.hops = 0;
    if (p.buf > 0 && p.slam === 0) {
      if (p.coyote > 0) { p.vy = 17.2 + Math.min(1, Math.abs(p.vx) / 9.4) * 1.5; p.buf = p.coyote = 0; p.ground = false; p.lift = -1; this.say("jump", p.x, p.y, p.id); }
      else if (p.wall) { p.vy = 16.2; p.vx = -p.wall * 8.4; p.face = -p.wall as 1 | -1; p.lock = 0.16; p.buf = 0; p.wall = 0; this.say("wall", p.x + HW * -p.face, p.y + 0.5, p.id); }
    }
    // Slam.
    if (k.down && !p.ground && p.slam === 0 && p.coyote <= 0 && p.vy < 13 && !p.wall) { p.slam = 0.17; p.vx = 0; p.vy = 0; p.glide = false; }
    if (p.slam > 0) { p.slam -= dt; p.vy = 0; if (p.slam <= 0) { p.slam = -1; p.vy = -27; } }
    else if (p.slam < 0) p.vy = -27;
    else { const g = p.vy > 0 ? (k.jump ? 36 : 84) : 54; p.vy -= g * dt; p.glide = p.power === "kite" && k.jump && p.vy < 0; if (p.glide && p.vy < -2.6) p.vy = -2.6; if (p.wall && p.vy < -4.5) p.vy = -4.5; if (p.vy < -21) p.vy = -21; }
    if (act && p.power === "sling" && p.cool <= 0) { p.cool = 0.32; p.throws++; this.leaf(p.x, p.y, p.face, true); this.say("throw", p.x, p.y + 0.6, p.id); }
    // Riding a lift.
    if (p.lift >= 0) { const l = this.lv.lifts[p.lift], a = liftAt(l, t0), b = liftAt(l, this.t); p.x += b.x - a.x; p.y = b.y; }
    // Sideways.
    const wasAir = !p.ground, vy0 = p.vy; p.x += p.vx * dt; p.wall = 0; const y0 = Math.floor(p.y + 0.02), y1 = Math.floor(p.y + TALL - 0.02);
    for (const s of [-1, 1] as const) { const ex = Math.floor(p.x + s * HW); let hit = false, slide = false; for (let ty = y0; ty <= y1; ty++) if (this.solid(ex, ty)) { hit = true; if (ty > 0) slide = true; } if (hit) { p.x = s > 0 ? ex - HW - 0.0005 : ex + 1 + HW + 0.0005; if (p.vx * s > 0) p.vx = 0; if (slide && !p.ground && p.vy < 6 && dir === s && this.solid(ex, Math.floor(p.y + 0.6))) p.wall = s; } }
    // Up and down.
    const feet = p.y; p.y += p.vy * dt; p.ground = false; const xa = Math.floor(p.x - HW + 0.03), xb = Math.floor(p.x + HW - 0.03);
    if (p.vy > 0) { const ty = Math.floor(p.y + TALL); let best = -1, bd = 9; for (let tx = xa; tx <= xb; tx++) if (this.solid(tx, ty)) { const d = Math.abs(tx + 0.5 - p.x); if (d < bd) { bd = d; best = tx; } } if (best >= 0) { // a little forgiveness at the corner
        const side = p.x - (best + 0.5); if (xa !== xb && bd > 0.62 && !this.solid(best + Math.sign(side), ty)) p.x = side > 0 ? best + 1 + HW : best - HW; else { p.y = ty - TALL - 0.001; p.vy = -1; this.hit(best, ty); this.say("thud", p.x, p.y + TALL); } } }
    else {
      const ty = Math.floor(p.y); let land = false, broke = false;
      for (let tx = xa; tx <= xb; tx++) { const c = this.tile(tx, ty); if (SOLID.has(c)) { if (p.slam < 0 && (isPot(c) || c === "x")) { this.hit(tx, ty); broke = true; } else land = true; } else if (c === "=" && feet >= ty + 1 - 0.02) land = true; }
      if (land && !broke) { p.y = ty + 1; p.ground = true; } else if (broke) { p.slam = 0; p.vy = 11; }
      p.lift = -1; if (!p.ground) for (let i = 0; i < this.lv.lifts.length; i++) { const l = this.lv.lifts[i], b = liftAt(l, this.t), a = liftAt(l, t0); if (p.x > b.x - HW + 0.05 && p.x < b.x + l.n + HW - 0.05 && p.y <= b.y + 0.03 && feet >= a.y - 0.12) { p.y = b.y; p.ground = true; p.lift = i; break; } }
      if (p.ground) { if (p.slam < 0) { this.say("slam", p.x, p.y, p.id); p.slam = 0; } else if (wasAir && vy0 < -7) this.say("land", p.x, p.y, p.id, -vy0); p.vy = 0; p.glide = false; }
    }
    if (p.y < -2.5) return this.knock(p);
    this.touch(p);
  }
  private hit(tx: number, ty: number) { const c = this.tile(tx, ty); if (isPot(c) || c === "x") this.mark(`p${tx},${ty}`); }

  private touch(p: Player) {
    const x0 = Math.floor(p.x - REACH_W), x1 = Math.floor(p.x + REACH_W), y0 = Math.floor(p.y), y1 = Math.floor(p.y + TALL);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const c = this.tile(tx, ty); if (c === "d") this.mark(`d${tx},${ty}`);
      else if (c === "^" && Math.abs(tx + 0.5 - p.x) < 0.62 && p.y < ty + 0.55) this.hurt(p, tx + 0.5 + (p.vx > 0 ? 0.2 : -0.2));
      else if (c === "S" && p.vy <= 0 && p.y < ty + 0.6 && Math.abs(tx + 0.5 - p.x) < 0.75) { p.vy = 27; p.slam = 0; p.ground = false; p.coyote = 0; p.held = true; this.say("spring", tx + 0.5, ty, p.id); }
      const it = this.items.get(`i${tx},${ty}`); if (it && this.t > 0) { this.mark(`i${tx},${ty}`); if (it === "heart") { p.hearts = Math.min(MAX_HEARTS, p.hearts + 1); this.say("heart", p.x, p.y + 1, p.id); } else { p.power = it; this.say("power", p.x, p.y + 1, p.id); } }
    }
    this.lv.seeds.forEach((s, i) => { if (!(this.seeds & (1 << i)) && Math.abs(s.x + 0.5 - p.x) < 0.85 && s.y + 0.5 > p.y - 0.3 && s.y + 0.5 < p.y + TALL + 0.4) this.mark("s" + i); });
    this.lv.lamps.forEach((l, i) => { if (Math.abs(l.x - p.x) < 0.9 && p.y >= l.y - 0.5 && p.y < l.y + 4 && !this.marks.has("l" + i)) { if (this.mark("l" + i)) p.hearts = MAX_HEARTS; } });
    const g = this.lv.goal; if (!this.won && Math.abs(g.x - p.x) < 1.1 && p.y < g.y + 6 && p.y > g.y - 1) this.mark("g0", p.id);
    // Your friend's head is a springboard.
    for (const q of this.p) if (q !== p && !q.out && !q.drift && !q.away && Math.abs(q.x - p.x) < 0.7 && p.vy < 0 && p.y > q.y + 0.65 && p.y < q.y + TALL + 0.15 && p.slam === 0) { p.vy = p.held ? 21 : 13; p.y = q.y + TALL + 0.16; this.say("friend", p.x, p.y, p.id); }
    for (let i = 0; i < this.lv.foes.length; i++) {
      const f = this.lv.foes[i]; if (p.x < f.a - 14 || p.x > f.b + 14 || this.deadAt.has(i)) continue;
      if (f.kind === "toad") { const m = mudAt(f, this.t); if (m && Math.abs(m.x - p.x) < 0.5 && m.y > p.y - 0.15 && m.y < p.y + TALL + 0.1) this.hurt(p, m.x); }
      const q = foeAt(f, this.t); if (Math.abs(q.x - p.x) > 0.72 || p.y > q.y + 0.85 || p.y + TALL < q.y + 0.1) continue;
      if (p.slam < 0 && f.kind !== "burr") { this.mark("f" + i); continue; }
      if (f.kind !== "burr" && p.vy < 1 && !p.ground && p.y > q.y + 0.22) { this.mark("f" + i); p.vy = p.held ? 17.5 : 11; p.hops++; } else this.hurt(p, q.x);
    }
    if (this.boss && this.boss.hp > 0) {
      const q = bossAt(this.lv, this.boss, this.t); if (Math.abs(q.x - p.x) < BOSS_W * 0.8 && p.y < q.y + BOSS_H && p.y + TALL > q.y) {
        if (p.vy < 0 && p.y > q.y + BOSS_H * 0.5) { p.vy = 17; if (p.slam < 0) p.slam = 0; if (q.mode === "dazed") this.mark(`b${this.boss.hp - 1}@${this.t.toFixed(2)}@${q.x > (this.lv.boss!.a + this.lv.boss!.b) / 2 ? 1 : -1}`); else this.say("bounce", p.x, p.y, p.id); } else if (q.mode !== "spin") this.hurt(p, q.x);
      }
    }
  }
}
