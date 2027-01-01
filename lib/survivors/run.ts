/**
 * ONE MATCH of Last Man On, start to whistle: no pictures, no page, the same every time for the same seed and thumb.
 * x runs across, y up the screen, z is height; metres. The ball's size, gravity, bounce and bend are the site's shared 3D ones (lib/star/play3d).
 * Nothing is made anew while it runs: men, balls, bodies and what they drop all come out of pools filled at the start.
 */
import { AIR_DRAG, BALL_R, BOUNCE_H, BOUNCE_SPIN_KEEP, BOUNCE_VZ, CURL_K, G, GROUND_FRICTION, MIN_BOUNCE_VZ } from "../star/play3d/constants";
import { newBall, stepBall3d, type Ball3, type GoalShape } from "../star/play3d/ball";
import { makeRng, type Rng } from "../star/play3d/rng";
import { BOSSES, FULL, KIND, KINDS, MOST, MOVES, MOVE_IDS, PASSIVES, PASSIVE_IDS, SLOTS, STAMPEDES, TOP_MOVE, WAVES, meanness, needFor, topOf, toughness, type KindName, type MoveId, type MoveNumbers, type PassiveId } from "./data";

export const STEP = 1 / 60;
/** The marshes: the same pitch again and again, for ever. The goal that matters stands at the far end of one of them. */
export const TILE = { w: 54, h: 72, pw: 45, pl: 62 };
export const MOUTH: GoalShape = { x1: -4.1, x2: 4.1, h: 3.3, back: 2.6 };
/** how high a ball can still hit a man of size 1 */
const TALL = 2.7, HERO_R = 0.52, CELL = 1.7, SIDE = 48, HALF = (SIDE * CELL) / 2;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;

export const enum Do { Run, Wind, Go, Rest, Down }
export class Man {
  id = 0; kind = 0; x = 0; y = 0; vx = 0; vy = 0; /** shoved about, on top of his own running */ kx = 0; ky = 0; z = 0; vz = 0; hp = 1; full = 1; face = 0; ph = 0; flash = 0; bite = 0; act: Do = Do.Run; t = 0; tx = 0; ty = 0; orb = 0; slid = 0; seed = 0; r = 0.6; heavy = 1; turn = 0; more = 0;
}
export interface Body { kind: number; seed: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; dir: number; face: number; tilt: number; w: number; t: number; on: boolean }
export type ShotKind = MoveId | "goal";
export class Shot {
  on = false; kind: ShotKind = "strike"; x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0; spin = 0; dmg = 0; through = 0; r = 0.3; t = 0; last = 1; left = 0; splash = 0; to: Man | null = null; loose = false; wasPass = false; great = false; still = 0; seen = new Int32Array(12); n = 0; ball: Ball3 = newBall(0, 0);
  saw(id: number) { for (let i = 0; i < 12; i++) if (this.seen[i] === id) return true; return false; }
  see(id: number) { this.seen[this.n++ % 12] = id; }
}
export const enum Drop { Ball, Boot, Gold, Orange, Coin, Bag, Whistle }
export interface Loot { on: boolean; what: Drop; n: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; pull: number; t: number; rest: boolean; turn: number }
export interface Slot { id: MoveId; lv: number; great: boolean; cd: number; /** time it stays on (keepie-uppies) */ on: number }
export type Pick = { what: "move"; id: MoveId; lv: number; great?: boolean } | { what: "passive"; id: PassiveId; lv: number } | { what: "orange" } | { what: "coins"; n: number };
export type Heard = "kick" | "hard" | "pass" | "hit" | "down" | "big" | "thump" | "ring" | "slide" | "hurt" | "ball" | "level" | "goalup" | "goaldown" | "goal" | "save" | "post" | "boss" | "bossdown" | "stampede" | "orange" | "coin" | "bag" | "whistle" | "warn" | "land" | "over" | "win" | "touch";
export interface Note { what: Heard; x: number; y: number; z: number; k: number }
export interface GoalUp { on: boolean; x: number; y: number; t: number; left: number; n: number; shots: number; /** seconds since it went in, or -1 */ scored: number; aim: number; cd: number; near: boolean; keeper: { x: number; hx: number; hz: number; to: number; tz: number; t: number; dive: number; ph: number } }
export interface Built { start: MoveId; gifts: Record<PassiveId, number> }
const BARE: Built = { start: "strike", gifts: { power: 0, pace: 0, stamina: 0, touch: 0, bag: 0, quick: 0 } };
const SHOTS = 150, BODIES = 130, LOOT = 420, NOTES = 96;

export class Run {
  t = 0; phase: "play" | "level" | "bag" | "over" = "play"; won = false; rng: Rng;
  hero = { x: 0, y: 0, vx: 0, vy: 0, face: 0, hp: 100, max: 100, speed: 4.9, ph: 0, hurt: 9, safe: 0, kick: 9, head: 9, slide: 0, sdx: 0, sdy: 0, z: 0, vz: 0 };
  /** the ball at his feet */ feet = { x: 0, y: 0.8, vx: 0, vy: 0, gone: 0, next: 0 };
  men: Man[] = []; n = 0; shots: Shot[] = []; bodies: Body[] = []; loot: Loot[] = []; notes: Note[] = []; heard = 0;
  /** the balls circling you */ orbs = new Float32Array(48); orbN = 0; private orbA = 0; private ringAt = 0;
  moves: Slot[] = []; passives: { id: PassiveId; lv: number }[] = []; level = 1; xp = 0; need = needFor(1); owed = 0; choices: Pick[] = []; found: Pick[] = []; bags = 0;
  downs = 0; goals = 0; bosses = 0; coins = 0; hits: Record<string, number> = {}; boss: Man | null = null;
  goal: GoalUp = { on: false, x: 0, y: 0, t: 0, left: 0, n: 0, shots: 0, scored: -1, aim: NaN, cd: 0, near: false, keeper: { x: 0, hx: 0, hz: 1.2, to: 0, tz: 1, t: 9, dive: -1, ph: 0 } };
  private nextGoal = 36; private grid = new Int32Array(SIDE * SIDE); private link = new Int32Array(MOST + 8); private gx = 0; private gy = 0; private ids = 1; private due = 0; private bossAt = 0; private rushAt = 0; private wave = 0; private queue: { id: MoveId; t: number; k: number; of: number; on: boolean }[] = []; private slideId = 0; private loops = 0; private from: Built;
  ix = 0; iy = 0;
  constructor(seed: number, from: Built = BARE) {
    this.rng = makeRng(seed); this.from = from; for (let i = 0; i < MOST + 8; i++) this.men.push(new Man()); for (let i = 0; i < SHOTS; i++) this.shots.push(new Shot());
    for (let i = 0; i < BODIES; i++) this.bodies.push({ kind: 0, seed: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dir: 0, face: 0, tilt: 0, w: 0, t: 0, on: false }); for (let i = 0; i < LOOT; i++) this.loot.push({ on: false, what: 0, n: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, pull: 0, t: 0, rest: false, turn: 0 }); for (let i = 0; i < NOTES; i++) this.notes.push({ what: "hit", x: 0, y: 0, z: 0, k: 0 }); for (let i = 0; i < 40; i++) this.queue.push({ id: "strike", t: 0, k: 0, of: 1, on: false });
    this.moves.push({ id: from.start, lv: 1, great: false, cd: 0.6, on: 0 }); this.hero.max = Math.round(100 * (1 + from.gifts.stamina)); this.hero.hp = this.hero.max; this.sums();
    // the first handful are already walking at you: you are playing from the first second
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.15 + (0.7 * i) / 5); this.join(KIND.sunday, Math.cos(a) * 9.5, 9 + Math.sin(a) * 4); }
  }
  say(what: Heard, x = this.hero.x, y = this.hero.y, z = 0, k = 1) { if (this.heard < NOTES) { const q = this.notes[this.heard++]; q.what = what; q.x = x; q.y = y; q.z = z; q.k = k; } }
  /** what you are worth right now, from your gifts and what you have picked up */
  power = 1; private quick = 1; private more = 0; touch = 2.1; private mend = 0; private pace = 1;
  private lv(id: PassiveId) { for (const p of this.passives) if (p.id === id) return p.lv; return 0; }
  private sums() {
    const g = this.from.gifts, h = this.hero, max = Math.round(100 * (1 + g.stamina + this.lv("stamina") * 0.18)); if (max > h.max) h.hp += max - h.max; h.max = max; this.mend = this.lv("stamina") * 0.45;
    this.power = 1 + g.power + this.lv("power") * 0.16; this.quick = Math.max(0.4, 1 - g.quick - this.lv("quick") * 0.085); this.more = this.lv("bag"); this.touch = 2.1 * (1 + g.touch + this.lv("touch") * 0.5); this.pace = 1 + g.pace + this.lv("pace") * 0.085;
  }
  nums(s: Slot): MoveNumbers { const m = MOVES[s.id]; return s.great ? m.best : m.at[s.lv - 1]; }

  /* ---------- one sixtieth of a second ---------- */
  step() {
    if (this.phase !== "play") return; const dt = STEP; this.t += dt; if (this.t >= FULL) { this.phase = "over"; this.won = true; this.say("win"); return; }
    this.run(dt); this.lay(); this.crowd(dt); this.herd(dt); this.fire(dt); this.fly(dt); this.fall(dt); this.gather(dt); this.goalmouth(dt);
    if (this.hero.hp <= 0) { this.hero.hp = 0; this.phase = "over"; this.say("over"); return; }
    if (this.owed > 0 && this.goal.scored < 0) { this.owed--; this.offer(); }
  }
  /* ---------- you ---------- */
  private run(dt: number) {
    const h = this.hero, f = this.feet, m = Math.min(1, hyp(this.ix, this.iy)), top = h.speed * this.pace; let wx = 0, wy = 0; h.hurt += dt; h.kick += dt; h.head += dt; h.safe = Math.max(0, h.safe - dt); if (this.mend) h.hp = Math.min(h.max, h.hp + this.mend * dt);
    if (m > 0.12) { const a = Math.atan2(this.iy, this.ix); wx = Math.cos(a) * top; wy = Math.sin(a) * top; const d = Math.atan2(Math.sin(a - h.face), Math.cos(a - h.face)); h.face += d * Math.min(1, dt * 16); }
    if (h.slide > 0) { h.slide -= dt; const v = 13.5; h.vx = h.sdx * v; h.vy = h.sdy * v; h.safe = Math.max(h.safe, 0.12); if (h.slide <= 0 && this.sliding?.great) this.boom(h.x, h.y, 3.6, this.nums(this.sliding).dmg * 0.8 * this.power, "slide", 9); } else { const k = Math.min(1, dt * 14); h.vx += (wx - h.vx) * k; h.vy += (wy - h.vy) * k; }
    h.x += h.vx * dt; h.y += h.vy * dt; const v = hyp(h.vx, h.vy); h.ph += dt * (3 + v * 1.75); if (h.z > 0 || h.vz > 0) { h.vz -= G * 1.6 * dt; h.z = Math.max(0, h.z + h.vz * dt); if (h.z === 0) h.vz = 0; }
    this.solid(h, HERO_R);
    // the ball at his feet: a touch every other stride, and it rolls on its own in between
    f.gone = Math.max(0, f.gone - dt); f.next -= dt; const c = Math.cos(h.face), s = Math.sin(h.face), ahead = h.slide > 0 ? 1.35 : 0.85, dx = h.x + c * ahead - f.x, dy = h.y + s * ahead - f.y, off = hyp(dx, dy);
    if (f.next <= 0 || off > 1.05) { const T = 0.26; if (v > 0.6 || off > 0.35) { f.vx = h.vx + (dx / T) * 0.9 + c * v * 0.13; f.vy = h.vy + (dy / T) * 0.9 + s * v * 0.13; if (f.next <= 0 && v > 1) this.say("touch", f.x, f.y, 0, v / 5); } else { f.vx *= 0.5; f.vy *= 0.5; } if (f.next <= 0) f.next = clamp(1.75 / (v + 1), 0.2, 0.5); }
    const fs = hyp(f.vx, f.vy), rub = Math.max(0, fs - GROUND_FRICTION * dt) / (fs || 1); f.vx *= rub; f.vy *= rub; f.x += f.vx * dt; f.y += f.vy * dt; const far = hyp(f.x - h.x, f.y - h.y); if (far > 1.9) { f.x = h.x + ((f.x - h.x) / far) * 1.9; f.y = h.y + ((f.y - h.y) / far) * 1.9; }
  }
  private get sliding() { return this.moves.find((s) => s.id === "slide"); }
  /** Nobody runs through a goal that is standing. */
  private solid(o: { x: number; y: number }, r: number) { const g = this.goal; if (!g.on) return; const lx = o.x - g.x, ly = o.y - g.y, w = MOUTH.x2 + r, b = MOUTH.back + r; if (lx < -w || lx > w || ly < -r * 0.6 || ly > b) return; const l = lx + w, q = w - lx, d = ly + r * 0.6, u = b - ly, m = Math.min(l, q, d, u); if (m === l) o.x = g.x - w; else if (m === q) o.x = g.x + w; else if (m === d) o.y = g.y - r * 0.6; else o.y = g.y + b; }
  hit(n: number, x: number, y: number) { const h = this.hero; if (h.safe > 0 || this.goal.scored >= 0) return; h.hp -= n; h.hurt = 0; this.say("hurt", x, y, 1, n); }

  /* ---------- who is on the pitch ---------- */
  private at(x: number, y: number) { const i = Math.floor((x - this.gx) / CELL), j = Math.floor((y - this.gy) / CELL); return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i; }
  private lay() { this.gx = this.hero.x - HALF; this.gy = this.hero.y - HALF; this.grid.fill(-1); for (let i = 0; i < this.n; i++) { const m = this.men[i], c = this.at(m.x, m.y); if (c < 0) { this.link[i] = -1; continue; } this.link[i] = this.grid[c]; this.grid[c] = i; } }
  join(kind: number, x: number, y: number): Man | null {
    if (this.n >= MOST + (KINDS[kind].boss ? 4 : 0)) return null; const m = this.men[this.n++], k = KINDS[kind]; m.id = this.ids++; m.kind = kind; m.x = x; m.y = y; m.vx = m.vy = m.kx = m.ky = m.z = m.vz = 0; m.full = m.hp = k.hp * (k.boss ? 1 : toughness(this.t)); m.face = Math.atan2(this.hero.y - y, this.hero.x - x); m.ph = this.rng() * 6.28; m.flash = 0; m.bite = 0.2; m.act = Do.Run; m.t = 1 + this.rng() * 2; m.orb = 0; m.slid = 0; m.seed = this.rng(); m.r = k.r; m.heavy = k.heavy; m.turn = 0; m.more = 0; return m;
  }
  /** somewhere just out of the picture, more often the way you are going */
  private edge(o: { x: number; y: number }) {
    const h = this.hero, R = this.rng, v = hyp(h.vx, h.vy); for (let i = 0; i < 3; i++) { const p = R() * 104; let x: number, y: number; if (p < 30) { x = -15 + p; y = 25; } else if (p < 46) { x = -8 + (p - 30); y = -14.5; } else { const q = p - 46, s = q < 29 ? -1 : 1, u = (q % 29) / 29; y = -13 + u * 37; x = s * (10.5 + u * 5.5); } o.x = h.x + x; o.y = h.y + y; if (v < 1 || x * h.vx + y * h.vy > 0 || R() < 0.4) break; }
  }
  private spot = { x: 0, y: 0 };
  private crowd(dt: number) {
    const t = this.t; while (this.wave < WAVES.length - 1 && WAVES[this.wave + 1].at <= t) this.wave++; const w = WAVES[this.wave], h = this.hero; if (this.n < w.crowd) this.due += w.rate * dt * (this.n < w.crowd * 0.5 ? 1.7 : 1); else this.due = Math.min(this.due, 1);
    while (this.due >= 1) { this.due--; let s = 0; for (const q of w.who) s += q[1]; let r = this.rng() * s, k: KindName = "sunday"; for (const q of w.who) { r -= q[1]; if (r <= 0) { k = q[0]; break; } } this.edge(this.spot); this.join(KIND[k], this.spot.x, this.spot.y); }
    if (this.rushAt < STAMPEDES.length && t >= STAMPEDES[this.rushAt]) { const a = Math.floor(this.rng() * 4) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a), n = 12 + this.rushAt * 5; this.rushAt++; this.say("stampede", h.x - c * 12, h.y - s * 12); for (let i = 0; i < n; i++) { const back = 19 + (i % 5) * 1.5 + this.rng(), side = (Math.floor(i / 5) - (n / 5 - 1) / 2) * 1.7 + this.rng() * 0.6, m = this.join(KIND.invader, h.x - c * back - s * side, h.y - s * back + c * side); if (m) { m.tx = c; m.ty = s; m.face = a; } } }
    if (this.bossAt < BOSSES.length && t >= BOSSES[this.bossAt][0]) { const b = BOSSES[this.bossAt++]; this.edge(this.spot); const m = this.join(b[1], h.x + (this.rng() < 0.5 ? -6 : 6), h.y + 22); if (m) { this.boss = m; this.say("boss", m.x, m.y, 0, b[1]); } }
  }
  private herd(dt: number) {
    const h = this.hero, men = this.men, mean = meanness(this.t);
    for (let i = this.n - 1; i >= 0; i--) {
      const m = men[i], k = KINDS[m.kind], dx = h.x - m.x, dy = h.y - m.y, d = hyp(dx, dy) || 1; m.flash -= dt; m.bite -= dt; m.orb -= dt; let wx = 0, wy = 0, grip = 5;
      if (k.boss) { this.big(m, dx, dy, d, dt); if (d > 34) { this.edge(this.spot); m.x = this.spot.x; m.y = this.spot.y; } }
      else {
        if (m.kind === KIND.invader) { if (dx * m.tx + dy * m.ty < -22) { this.gone(i); continue; } } else if (dx > 19 || dx < -19 || dy > 19 || dy < -30) { this.edge(this.spot); m.x = this.spot.x; m.y = this.spot.y; m.kx = m.ky = 0; continue; }
        if (m.act === Do.Down) { m.t -= dt; m.turn = Math.min(1, m.turn + dt * 6); if (m.t <= 0.3) m.turn = Math.max(0, m.t / 0.3); if (m.t <= 0) { m.act = Do.Run; m.t = 1.5; m.turn = 0; } grip = 7; }
        else if (m.kind === KIND.keeper && m.act !== Do.Run) {
          m.t -= dt; if (m.act === Do.Wind) { m.face = Math.atan2(dy, dx); if (m.t <= 0) { const l = 0.35, ax = dx + h.vx * l, ay = dy + h.vy * l, q = hyp(ax, ay) || 1; m.act = Do.Go; m.t = 0.5; m.tx = ax / q; m.ty = ay / q; m.vz = 2.6; m.face = Math.atan2(ay, ax); } } else if (m.act === Do.Go) { wx = m.tx * 10.5; wy = m.ty * 10.5; grip = 30; m.turn = Math.min(1, m.turn + dt * 6); if (m.t <= 0) { m.act = Do.Rest; m.t = 1.1; } } else { grip = 4; if (m.t < 0.3) m.turn = Math.max(0, m.t / 0.3); if (m.t <= 0) { m.act = Do.Run; m.t = 2.2; m.turn = 0; } }
        } else {
          const v = k.speed * (0.9 + m.seed * 0.2); if (m.kind === KIND.invader) { wx = m.tx * v; wy = m.ty * v; } else { let ax = dx, ay = dy; if (m.kind === KIND.marker && d > 2.5) { const l = Math.min(1.3, d / 7); ax += h.vx * l; ay += h.vy * l; } const q = hyp(ax, ay) || 1; wx = (ax / q) * v; wy = (ay / q) * v; if (m.kind === KIND.keeper) { m.t -= dt; if (d < 5.2 && m.t <= 0) { m.act = Do.Wind; m.t = 0.42; } } }
          const a = Math.atan2(wy, wx), e = Math.atan2(Math.sin(a - m.face), Math.cos(a - m.face)); m.face += e * Math.min(1, dt * 8);
        }
        const g = Math.min(1, grip * dt); m.vx += (wx - m.vx) * g; m.vy += (wy - m.vy) * g; m.x += (m.vx + m.kx) * dt; m.y += (m.vy + m.ky) * dt; const f = Math.exp(-4.5 * dt); m.kx *= f; m.ky *= f; m.ph += dt * (2.5 + hyp(m.vx, m.vy) * 1.9); if (m.vz || m.z > 0) { m.vz -= G * dt; m.z += m.vz * dt; if (m.z <= 0) { m.z = 0; m.vz = 0; } } if (this.goal.on) this.solid(m, m.r * 0.8);
      }
      if (d < m.r + HERO_R && m.bite <= 0 && m.act !== Do.Down && m.act !== Do.Rest && h.z < 0.9) { m.bite = 0.62; this.hit(k.hurt * mean * (k.boss && m.act === Do.Go ? 1.5 : 1), m.x, m.y); }
      // shoulder to shoulder: he cannot stand inside you
      if (d < m.r + 0.4 && h.slide <= 0) { const o = m.r + 0.4 - d; if (k.boss) { h.x += (dx / d) * o * 0.6; h.y += (dy / d) * o * 0.6; } else { m.x -= (dx / d) * o; m.y -= (dy / d) * o; } }
    }
    this.apart();
  }
  private apart() {
    const men = this.men, g = this.grid, l = this.link;
    for (let c = 0; c < g.length; c++) for (let i = g[c]; i >= 0; i = l[i]) { if (i >= this.n) continue; this.pair(i, l[i]); const cx = c % SIDE; if (cx < SIDE - 1) this.pair(i, g[c + 1]); if (c + SIDE < g.length) { this.pair(i, g[c + SIDE]); if (cx < SIDE - 1) this.pair(i, g[c + SIDE + 1]); if (cx > 0) this.pair(i, g[c + SIDE - 1]); } }
    for (let b = 0; b < this.n; b++) { const m = men[b]; if (!KINDS[m.kind].boss) continue; for (let i = 0; i < this.n; i++) { if (i === b) continue; const q = men[i], dx = q.x - m.x, dy = q.y - m.y, r = m.r + q.r, d2 = dx * dx + dy * dy; if (d2 < r * r && d2 > 1e-6) { const d = Math.sqrt(d2), o = (r - d) / d; q.x += dx * o; q.y += dy * o; } } }
  }
  private pair(i: number, j: number) { const a = this.men[i]; for (; j >= 0; j = this.link[j]) { if (j >= this.n) continue; const b = this.men[j], dx = b.x - a.x, dy = b.y - a.y, r = (a.r + b.r) * 0.92, d2 = dx * dx + dy * dy; if (d2 >= r * r || d2 < 1e-9) continue; const d = Math.sqrt(d2), o = ((r - d) / d) * 0.42, s = b.heavy / (a.heavy + b.heavy); a.x -= dx * o * s; a.y -= dy * o * s; b.x += dx * o * (1 - s); b.y += dy * o * (1 - s); } }
  /** The big men: walk, show you what is coming, do it, get their breath back. */
  private big(m: Man, dx: number, dy: number, d: number, dt: number) {
    const h = this.hero, k = KINDS[m.kind], weak = m.hp < m.full * 0.5; m.t -= dt; m.more -= dt; let wx = 0, wy = 0, grip = 5;
    if (m.act === Do.Run) {
      m.turn = 0; wx = (dx / d) * k.speed; wy = (dy / d) * k.speed; m.face = Math.atan2(dy, dx); if (m.kind === KIND.skipper && m.more <= 0) { m.more = 13; this.say("warn", m.x, m.y, 0, 3); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, q = this.join(KIND.sunday, h.x + Math.cos(a) * 9.5, h.y + Math.sin(a) * 9.5); if (q) q.bite = 0.8; } }
      if (m.t <= 0 && d < 13) { m.act = Do.Wind; const jump = m.kind === KIND.octopus || (m.kind === KIND.skipper && this.rng() < 0.5); m.slid = jump ? 1 : 0; m.t = weak ? 0.72 : 0.92; const l = jump ? 0.55 : 0.35; m.tx = h.x + h.vx * l; m.ty = h.y + h.vy * l; this.say("warn", m.x, m.y, 0, jump ? 2 : 1); }
    } else if (m.act === Do.Wind) { grip = 9; const a = Math.atan2(m.ty - m.y, m.tx - m.x); m.face = a; if (m.t <= 0) { m.act = Do.Go; if (m.slid) { m.t = 0.78; m.vx = (m.tx - m.x) / 0.78; m.vy = (m.ty - m.y) / 0.78; m.vz = G * 0.39 * 1.7; } else { m.t = 0.72; m.tx = Math.cos(a); m.ty = Math.sin(a); this.say("slide", m.x, m.y, 0, 2); } } }
    else if (m.act === Do.Go) { if (m.slid) { grip = 0; m.vz -= G * 1.7 * dt; m.z = Math.max(0, m.z + m.vz * dt); if (m.t <= 0) { m.z = 0; m.vz = 0; m.act = Do.Rest; m.t = weak ? 0.7 : 1.1; this.say("land", m.x, m.y, 0, 3.1); if (hyp(h.x - m.x, h.y - m.y) < 3.1) this.hit(k.hurt * 1.3, m.x, m.y); } } else { wx = m.tx * 14.5; wy = m.ty * 14.5; grip = 40; m.turn = Math.min(1, m.turn + dt * 9); if (m.t <= 0) { m.act = Do.Rest; m.t = weak ? 0.8 : 1.25; } } }
    else { grip = 5; if (m.t < 0.35) m.turn = Math.max(0, m.t / 0.35); if (m.t <= 0) { m.act = Do.Run; m.t = weak ? 1.7 : 2.8; m.turn = 0; } }
    if (grip) { const g = Math.min(1, grip * dt); m.vx += (wx - m.vx) * g; m.vy += (wy - m.vy) * g; } m.x += (m.vx + m.kx) * dt; m.y += (m.vy + m.ky) * dt; m.kx *= 0.9; m.ky *= 0.9; m.ph += dt * (2 + hyp(m.vx, m.vy) * 1.1); if (this.goal.on && m.act !== Do.Go) this.solid(m, 1);
  }
  private gone(i: number) { const m = this.men[i], l = this.men[--this.n]; this.men[i] = l; this.men[this.n] = m; if (this.boss === m) this.boss = null; }

  /* ---------- knocking them over ---------- */
  /** He takes it; true if he goes down. dx, dy: which way he is hit. */
  hurt(m: Man, n: number, dx: number, dy: number, shove: number, by: string): boolean {
    this.hits[by] = (this.hits[by] ?? 0) + Math.min(n, m.hp); m.hp -= n; m.flash = 0.11; m.kx += (dx * shove) / m.heavy; m.ky += (dy * shove) / m.heavy; if (m.hp > 0) { this.say("hit", m.x, m.y, 1, m.kind); return false; } const i = this.men.indexOf(m); if (i >= 0 && i < this.n) { this.gone(i); this.topple(m, dx, dy, shove); } return true;
  }
  private bodyAt = 0;
  private topple(m: Man, dx: number, dy: number, shove: number) {
    const k = KINDS[m.kind], R = this.rng, b = this.bodies[this.bodyAt++ % BODIES], f = shove / Math.sqrt(k.heavy); this.downs++; b.on = true; b.kind = m.kind; b.seed = m.seed; b.x = m.x; b.y = m.y; b.z = m.z; b.vx = m.vx * 0.3 + dx * (1.2 + f * 0.62); b.vy = m.vy * 0.3 + dy * (1.2 + f * 0.62); b.vz = 1.4 + f * 0.36 + R() * 1.2; b.dir = Math.atan2(dy, dx); b.face = m.face; b.tilt = m.turn * 1.4; b.w = 2.6 + f * 0.28; b.t = 0;
    this.say(k.boss ? "bossdown" : m.kind === KIND.half ? "big" : "down", m.x, m.y, 0, m.kind);
    if (k.boss) { this.bosses++; for (let i = 0; i < 10; i++) this.drop(Drop.Boot, Math.round(k.xp / 10), m.x, m.y, 5); this.drop(Drop.Bag, 1, m.x, m.y, 2); this.drop(Drop.Whistle, 1, m.x, m.y, 3); this.boom(m.x, m.y, 7, 40, "roar", 12); return; }
    const x = k.xp; this.drop(x >= 8 ? Drop.Gold : x >= 3 ? Drop.Boot : Drop.Ball, x, m.x, m.y, 2.2); const r = R(); if (r < 0.007) this.drop(Drop.Orange, 1, m.x, m.y, 2); else if (r < 0.027) this.drop(Drop.Coin, 5, m.x, m.y, 2); else if (r < 0.0285) this.drop(Drop.Whistle, 1, m.x, m.y, 2);
  }
  private lootAt = 0;
  drop(what: Drop, n: number, x: number, y: number, kick: number) {
    let q: Loot | null = null; for (let i = 0; i < LOOT; i++) { const c = this.loot[(this.lootAt + i) % LOOT]; if (!c.on) { q = c; this.lootAt = (this.lootAt + i + 1) % LOOT; break; } }
    if (!q) { for (let i = 0; i < LOOT; i++) { const c = this.loot[(i * 37) % LOOT]; if (c.what < 3 && what < 3) { c.n += n; if (c.n >= 8) c.what = Drop.Gold; return; } } return; }
    const a = this.rng() * 6.283, v = kick * (0.4 + this.rng() * 0.6); q.on = true; q.what = what; q.n = n; q.x = x; q.y = y; q.z = 0.9; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; q.vz = 3 + this.rng() * 1.6; q.pull = 0; q.t = 0; q.rest = false; q.turn = a;
  }
  /** Everybody within r is knocked back from a point. */
  boom(x: number, y: number, r: number, dmg: number, by: string, shove = 6) { for (let i = this.n - 1; i >= 0; i--) { if (i >= this.n) continue; const m = this.men[i]; const dx = m.x - x, dy = m.y - y, d = hyp(dx, dy) || 1; if (d < r + m.r) this.hurt(m, dmg, dx / d, dy / d, shove * (1.2 - (0.6 * d) / (r + m.r)), by); } }

  /* ---------- your moves ---------- */
  private aimAt(k: number, far: number): Man | null { // the k-th nearest
    let best: Man | null = null, under = -1; for (let j = 0; j <= k; j++) { let b: Man | null = null, bd = far * far; for (let i = 0; i < this.n; i++) { const m = this.men[i], d = (m.x - this.hero.x) ** 2 + (m.y - this.hero.y) ** 2; if (d < bd && d > under) { bd = d; b = m; } } if (!b) return best; best = b; under = bd; } return best;
  }
  private shoot(kind: ShotKind, n: MoveNumbers, great: boolean): Shot { let s = this.shots[0]; for (const q of this.shots) { if (!q.on) { s = q; break; } if (q.t > s.t) s = q; } const f = this.feet; s.on = true; s.kind = kind; s.x = f.x; s.y = f.y; s.z = BALL_R; s.vx = s.vy = s.vz = s.spin = 0; s.dmg = n.dmg * this.power; s.through = n.through; s.r = n.r; s.t = 0; s.last = n.last; s.left = 0; s.splash = 0; s.to = null; s.loose = false; s.wasPass = false; s.great = great; s.still = 0; s.seen.fill(0); s.n = 0; f.gone = 0.16; return s; }
  private fire(dt: number) {
    const h = this.hero, busy = this.goal.scored >= 0; this.orbN = 0; if (busy) return;
    for (const s of this.moves) {
      const n = this.nums(s); s.cd -= dt; if (s.id === "ups") { this.circle(s, n, dt); continue; } if (s.cd > 0) continue; const count = n.n + (["strike", "curler", "freekick", "volley", "onetwo"].includes(s.id) ? this.more : 0);
      if (s.id === "header") { let near = false; for (let i = 0; i < this.n && !near; i++) near = hyp(this.men[i].x - h.x, this.men[i].y - h.y) < n.r * 0.95; if (!near) continue; h.head = 0; h.vz = 4.4; this.say("ring", h.x, h.y, 0, n.r); const was = this.downs; this.boom(h.x, h.y, n.r, n.dmg * this.power, "header", s.great ? 13 : 9.5); if (s.great) h.hp = Math.min(h.max, h.hp + Math.min(2, (this.downs - was) * 0.25)); }
      else if (s.id === "slide") { if (hyp(h.vx, h.vy) < 1.5 || !this.aimAt(0, 7)) continue; h.slide = n.last; h.sdx = Math.cos(h.face); h.sdy = Math.sin(h.face); this.slideId = ++this.loops; this.say("slide", h.x, h.y, 0, 1); }
      else { if (s.id === "strike" || s.id === "onetwo" || s.id === "volley") { if (!this.aimAt(0, s.id === "strike" ? 11.5 : 10)) continue; } for (let i = 0; i < count; i++) for (const q of this.queue) if (!q.on) { q.on = true; q.id = s.id; q.t = i * (s.id === "strike" ? 0.085 : s.id === "volley" ? 0.13 : s.id === "onetwo" ? 0.12 : s.id === "curler" ? 0.05 : 0.04); q.k = i; q.of = count; break; } }
      s.cd = n.cd * this.quick;
    }
    if (h.slide > 0) { const s = this.sliding; if (s) { const n = this.nums(s); for (let i = this.n - 1; i >= 0; i--) { if (i >= this.n) continue; const m = this.men[i]; if (m.slid === this.slideId || KINDS[m.kind].boss && m.orb > 0) continue; const dx = m.x - h.x, dy = m.y - h.y, d = hyp(dx, dy) || 1; if (d < n.r + m.r) { if (KINDS[m.kind].boss) m.orb = 0.5; else m.slid = this.slideId; const side = dx * -h.sdy + dy * h.sdx > 0 ? 1 : -1; this.hurt(m, n.dmg * this.power, h.sdx * 0.75 - h.sdy * side * 0.6, h.sdy * 0.75 + h.sdx * side * 0.6, 11, "slide"); } } } }
    for (const q of this.queue) { if (!q.on) continue; q.t -= dt; if (q.t <= 0) { q.on = false; const s = this.moves.find((m) => m.id === q.id); if (s) this.kick(s, q.k, q.of); } }
  }
  private kick(s: Slot, k: number, of: number) {
    const h = this.hero, n = this.nums(s), f = this.feet, side = k - (of - 1) / 2; h.kick = 0;
    if (s.id === "strike") { const m = this.aimAt(k, 13); if (!m) return; const q = this.shoot("strike", n, s.great), v = s.great ? 25 : 18.5, d = hyp(m.x - f.x, m.y - f.y), l = d / v, a = Math.atan2(m.y + m.vy * l - f.y, m.x + m.vx * l - f.x); q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; q.vz = 1.2 + this.rng() * 1.1; q.last = 1.9; this.say(s.great ? "hard" : "kick", f.x, f.y); }
    else if (s.id === "freekick") { const q = this.shoot("freekick", n, s.great), a = h.face + side * 0.24, v = s.great ? 27 : 23; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; q.vz = 0.9; this.say("hard", f.x, f.y); }
    else if (s.id === "curler") { const q = this.shoot("curler", n, s.great), a = h.face - 0.75 + (k / of) * 6.283, v = s.great ? 15.5 : 12.8; q.vx = Math.cos(a) * v + h.vx * 0.35; q.vy = Math.sin(a) * v + h.vy * 0.35; q.vz = 3.4; q.spin = 6.283 / n.last / CURL_K; this.say("kick", f.x, f.y, 0, 0.8); }
    else if (s.id === "volley") { // onto the thickest of them, out of a few looked at
      let bx = 0, by = 0, best = -1; for (let j = 0; j < 7 && this.n; j++) { const m = this.men[(this.rng() * this.n) | 0], d = hyp(m.x - h.x, m.y - h.y); if (d > 10.5 || d < 1.5) continue; let c = 0; for (let g = 0; g < this.n; g++) { const o = this.men[g]; if ((o.x - m.x) ** 2 + (o.y - m.y) ** 2 < n.r * n.r) c++; } if (c > best) { best = c; const l = 1.25; bx = m.x + (d > 3 ? m.vx * l : 0); by = m.y + (d > 3 ? m.vy * l : 0); } } if (best < 0) { const m = this.aimAt(0, 12); if (!m) return; bx = m.x; by = m.y; }
      const q = this.shoot("volley", n, s.great); q.z = 1.2; q.vz = 7.2; const T = (q.vz + Math.sqrt(q.vz * q.vz + 2 * G * (q.z - BALL_R))) / G; q.vx = (bx - q.x) / T; q.vy = (by - q.y) / T; q.splash = n.r; q.left = n.last; q.last = 6; this.say("kick", f.x, f.y, 0, 1.2); h.head = Math.min(h.head, 0.05); }
    else if (s.id === "onetwo") { const m = this.aimAt(k, 11); if (!m) return; const q = this.shoot("onetwo", n, s.great); q.to = m; q.left = n.through; q.through = 0; q.last = 3; this.send(q, m); this.say("pass", f.x, f.y); }
  }
  private send(q: Shot, m: Man) { const v = 17, d = hyp(m.x - q.x, m.y - q.y) || 1, l = d / v; const dx = m.x + m.vx * l - q.x, dy = m.y + m.vy * l - q.y, e = hyp(dx, dy) || 1; q.vx = (dx / e) * v; q.vy = (dy / e) * v; q.vz = 1; q.t = 0; }
  private circle(s: Slot, n: MoveNumbers, dt: number) {
    if (!s.great) { if (s.on > 0) { s.on -= dt; if (s.on <= 0) s.cd = n.cd * this.quick; } else if (s.cd <= 0) { s.on = n.last; this.ringAt = 0; this.say("kick"); } else return; } this.ringAt = Math.min(1, this.ringAt + dt * 4); if (!s.great && s.on < 0.25 && s.on > 0) this.ringAt = s.on * 4; if (s.on <= 0 && !s.great) return;
    const count = Math.min(14, n.n + this.more), h = this.hero; this.orbA += dt * (s.great ? 3.4 : 2.9); const inner = s.great ? Math.ceil(count * 0.42) : count;
    for (let i = 0; i < count; i++) { const out = i >= inner, of = out ? count - inner : inner, a = (out ? -this.orbA * 0.8 : this.orbA) + ((i - (out ? inner : 0)) / of) * 6.283, r = (out ? n.r + 1.9 : n.r) * this.ringAt, x = h.x + Math.cos(a) * r, y = h.y + Math.sin(a) * r, z = 0.55 + Math.abs(Math.sin(a * 2 + i)) * 0.75; this.orbs[i * 3] = x; this.orbs[i * 3 + 1] = y; this.orbs[i * 3 + 2] = z; const R = 0.62; for (let j = -1; j < 2; j++) for (let g = -1; g < 2; g++) { const c = this.at(x + g * CELL, y + j * CELL); if (c < 0) continue; for (let q = this.grid[c]; q >= 0; q = this.link[q]) { if (q >= this.n) continue; const m = this.men[q]; if (m.orb > 0 || KINDS[m.kind].boss) continue; const dx = m.x - x, dy = m.y - y; if (dx * dx + dy * dy < (R + m.r * 0.8) ** 2) { m.orb = 0.42; const ox = m.x - h.x, oy = m.y - h.y, d = hyp(ox, oy) || 1; this.hurt(m, n.dmg * this.power, ox / d, oy / d, 5.5, "ups"); } } } if (this.boss && this.boss.orb <= 0 && hyp(this.boss.x - x, this.boss.y - y) < R + this.boss.r) { this.boss.orb = 0.42; this.hurt(this.boss, n.dmg * this.power, 0, 0, 0, "ups"); } }
    this.orbN = count;
  }
  private fly(dt: number) {
    for (const s of this.shots) {
      if (!s.on) continue; s.t += dt; if (s.kind === "goal") { this.atGoal(s, dt); if (!s.on) continue; } else {
        const air = s.z > BALL_R + 0.02; if (s.spin) { const c = s.spin * CURL_K * dt, x = s.vx; s.vx += c * s.vy * -1; s.vy += c * x; const v = hyp(s.vx, s.vy), w = hyp(x, s.vy) || 1; void w; const keep = (s.great ? 15.5 : 12.8) / (v || 1); s.vx *= keep; s.vy *= keep; } else if (air) { const k = 1 - AIR_DRAG * dt; s.vx *= k; s.vy *= k; }
        s.vz -= G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        if (s.z <= BALL_R) { s.z = BALL_R; if (s.vz < -MIN_BOUNCE_VZ) { if (s.splash && s.left > 0) { s.left--; this.say("thump", s.x, s.y, 0, s.splash); this.boom(s.x, s.y, s.splash, s.dmg, "volley", 7.5); if (s.left <= 0) { s.splash = 0; s.loose = true; s.dmg *= 0.25; } } s.vz *= -BOUNCE_VZ; s.vx *= BOUNCE_H; s.vy *= BOUNCE_H; if (s.loose) s.spin *= BOUNCE_SPIN_KEEP; } else { s.vz = 0; if (!s.spin && s.kind !== "freekick" && s.kind !== "onetwo") { const v = hyp(s.vx, s.vy), k = Math.max(0, v - GROUND_FRICTION * 1.6 * dt) / (v || 1); s.vx *= k; s.vy *= k; } } }
      }
      const v2 = s.vx * s.vx + s.vy * s.vy; if (v2 < 6) s.still += dt; if (s.still > 0.7 || (s.t > s.last && !(s.kind === "goal")) || (s.kind === "goal" && s.t > 2.6)) { s.on = false; continue; }
      if (s.splash || v2 < 14 || s.z > TALL * 1.1) continue; if (this.goal.scored >= 0) continue;
      const bossed = this.boss; if (bossed && !s.saw(bossed.id) && bossed.z < 1 && hyp(bossed.x - s.x, bossed.y - s.y) < s.r + bossed.r) this.struck(s, bossed); if (!s.on) continue;
      const w = s.r > 0.9 ? 2 : 1; scan: for (let j = -w; j <= w; j++) for (let g = -w; g <= w; g++) { const c = this.at(s.x + g * CELL, s.y + j * CELL); if (c < 0) continue; let q = this.grid[c]; while (q >= 0) { const nx = this.link[q]; if (q < this.n) { const m = this.men[q], dx = m.x - s.x, dy = m.y - s.y, r = s.r + m.r; if (dx * dx + dy * dy < r * r && s.z < TALL * KINDS[m.kind].size && !KINDS[m.kind].boss && !s.saw(m.id)) { const pass = s.kind === "onetwo"; this.struck(s, m); if (!s.on || pass || s.through < 0) break scan; } /* one man a touch, or a packed crowd eats every bounce at once */ } q = nx; } }
      if (s.through < 0) s.through = 0;
    }
  }
  private struck(s: Shot, m: Man) {
    s.see(m.id); const v = hyp(s.vx, s.vy) || 1, dx = s.vx / v, dy = s.vy / v, big = s.kind === "freekick" || s.great; this.hurt(m, s.dmg, dx, dy, big ? 11 : s.kind === "curler" ? 5 : 6.5, s.wasPass ? "onetwo" : s.kind);
    if (s.kind === "goal") return; if (s.kind === "curler" && !s.loose) return;
    if (s.kind === "onetwo") { if (--s.left <= 0) { s.kind = "strike"; s.wasPass = true; s.loose = true; s.dmg *= 0.4; s.last = s.t + 1.2; this.off(s, m); return; } let b: Man | null = null, bd = 64; for (let i = 0; i < this.n; i++) { const q = this.men[i]; if (q === m || s.saw(q.id)) continue; const d = (q.x - s.x) ** 2 + (q.y - s.y) ** 2; if (d < bd) { bd = d; b = q; } } if (b) { s.to = b; this.send(s, b); } else { s.seen.fill(0); this.off(s, m); s.left = Math.min(s.left, 2); } return; }
    if (s.through > 0) { s.through--; if (s.kind !== "freekick") { s.vx *= 0.95; s.vy *= 0.95; } return; } this.off(s, m); s.dmg *= 0.55; s.loose = true; s.through = -1;
  }
  /** Comes off him the way it would: straight back off the front, away off the side. */
  private off(s: Shot, m: Man) { const nx = s.x - m.x, ny = s.y - m.y, d = hyp(nx, ny) || 1, vn = (s.vx * nx + s.vy * ny) / d; if (vn < 0) { s.vx -= (1.55 * vn * nx) / d; s.vy -= (1.55 * vn * ny) / d; } s.vz = 2 + this.rng() * 2.4; }

  /* ---------- bodies, and what they drop ---------- */
  private fall(dt: number) {
    for (const b of this.bodies) { if (!b.on) continue; b.t += dt; const flat = Math.PI / 2; b.vz -= G * dt; b.z += b.vz * dt; const down = b.z <= 0; if (down) { b.z = 0; if (b.vz < -1.2) b.vz *= -0.3; else b.vz = 0; } b.w += Math.sin(Math.min(flat, b.tilt + 0.12)) * 9 * dt; b.tilt += b.w * dt; if (b.tilt > flat) { b.tilt = flat; b.w *= -0.28; if (Math.abs(b.w) < 0.6) b.w = 0; } if (down) { const v = hyp(b.vx, b.vy), k = Math.max(0, v - (b.tilt > 1.2 ? 7 : 3) * dt) / (v || 1); b.vx *= k; b.vy *= k; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > (KINDS[b.kind].boss ? 5 : 1.25)) b.on = false; }
  }
  private pickup(q: Loot) {
    const h = this.hero; q.on = false; if (q.what <= Drop.Gold) { this.xp += q.n; this.say("ball", q.x, q.y, 0, q.what); while (this.xp >= this.need) { this.xp -= this.need; this.level++; this.need = needFor(this.level); this.owed++; } } else if (q.what === Drop.Orange) { h.hp = Math.min(h.max, h.hp + h.max * 0.3); this.say("orange"); } else if (q.what === Drop.Coin) { this.coins += q.n; this.say("coin"); } else if (q.what === Drop.Whistle) { for (const l of this.loot) if (l.on && l.what <= Drop.Gold) l.pull = Math.max(l.pull, 0.01); this.say("whistle"); } else this.open(1);
  }
  private gather(dt: number) {
    const h = this.hero; for (const q of this.loot) {
      if (!q.on) continue; q.t += dt; const dx = h.x - q.x, dy = h.y - q.y, d2 = dx * dx + dy * dy;
      if (q.pull > 0) { q.pull += dt; const d = Math.sqrt(d2) || 1, v = -3.5 + q.pull * 34; q.x += (dx / d) * Math.min(d, v * dt); q.y += (dy / d) * Math.min(d, v * dt); q.z += (0.5 - q.z) * dt * 8; q.turn += dt * 9; if (d < 0.75) this.pickup(q); continue; }
      if (d2 < (q.what >= Drop.Bag ? 1.7 : this.touch) ** 2 && q.t > 0.3) { if (q.what === Drop.Bag) { this.pickup(q); continue; } q.pull = 0.01; continue; }
      if (!q.rest) { q.vz -= G * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.turn += dt * 3; if (q.z <= 0) { q.z = 0; if (q.vz < -1) { q.vz *= -0.5; q.vx *= 0.7; q.vy *= 0.7; } else { q.vz = 0; const v = hyp(q.vx, q.vy), k = Math.max(0, v - 3 * dt) / (v || 1); q.vx *= k; q.vy *= k; if (v < 0.1) q.rest = true; } } }
    }
  }

  /* ---------- the goal ---------- */
  private goalmouth(dt: number) {
    const g = this.goal, h = this.hero, k = g.keeper; if (!g.on) { if (this.t >= this.nextGoal && this.t < FULL - 14) this.stand(); return; }
    g.t += dt; if (g.scored >= 0) { g.scored += dt; if (g.scored > 1.8) { g.on = false; g.scored = -1; this.nextGoal = this.t + 48; this.open(0); } return; }
    g.left -= dt; if (g.left <= 0 && !this.shots.some((s) => s.on && s.kind === "goal")) { g.on = false; this.nextGoal = this.t + 34; this.say("goaldown", g.x, g.y); return; }
    const lx = h.x - g.x, ly = g.y - h.y, dx = Math.cos(h.face), dy = Math.sin(h.face); g.cd -= dt; g.near = ly > 1.6 && ly < 17 && Math.abs(lx) < 13; g.aim = NaN;
    if (g.near && dy > 0.12 && h.slide <= 0) { const cx = lx + (dx / dy) * ly; if (Math.abs(cx) < MOUTH.x2 + 3.2) { g.aim = clamp(cx, -MOUTH.x2 + 0.42, MOUTH.x2 - 0.42); if (g.cd <= 0 && g.t > 0.9 && hyp(h.vx, h.vy) > 1.5) this.strikeAtGoal(g); } }
    // the keeper: shuffles across with you, then goes for where it is heading
    k.ph += dt * 6; if (k.dive < 0) { const want = clamp(lx * 0.3, -1.7, 1.7); k.x += clamp(want - k.x, -2.6 * dt, 2.6 * dt); k.hx = k.x; k.hz = 1.3; } else { k.dive += dt; const quick = 5 + Math.min(4, g.n) * 0.4; if (k.dive > k.t) { const far = k.to - k.hx, z = k.tz - k.hz; k.hx += clamp(far, -quick * dt, quick * dt); k.hz += clamp(z, -4 * dt, 4 * dt); } if (k.dive > 1.25) { k.dive = -1; k.x = clamp(k.hx, -2.8, 2.8); } }
  }
  private stand() {
    const h = this.hero, g = this.goal, c = Math.round(h.x / TILE.w), r = Math.round((h.y - TILE.pl / 2) / TILE.h); let bx = 0, by = 0, best = 1e9; for (let i = c - 1; i <= c + 1; i++) for (let j = r - 1; j <= r + 1; j++) { const x = i * TILE.w, y = j * TILE.h + TILE.pl / 2, d = hyp(x - h.x, y - 9 - h.y), s = Math.abs(d - 21) + (x === g.x && y === g.y ? 14 : 0) + (y < h.y ? 3 : 0); if (s < best) { best = s; bx = x; by = y; } }
    g.on = true; g.x = bx; g.y = by; g.t = 0; g.left = 36; g.scored = -1; g.shots = 0; g.cd = 0.4; g.keeper.x = 0; g.keeper.dive = -1; for (let i = 0; i < this.n; i++) this.solid(this.men[i], 0.6); this.solid(h, HERO_R); this.say("goalup", bx, by);
  }
  private strikeAtGoal(g: GoalUp) {
    const f = this.feet, s = this.shoot("goal", MOVES.strike.at[0], false), ly = Math.max(1, g.y - f.y), lx = f.x - g.x, v = 20.5, dx = g.aim - lx, d = hyp(dx, ly); s.vx = (dx / d) * v; s.vy = (ly / d) * v; const T = d / v, z = 0.7 + this.rng() * 1.5; s.vz = (z - BALL_R + 0.5 * G * T * T) / T; s.dmg = 30 * this.power; s.r = 0.45; const b = s.ball; b.x = lx; b.y = ly; b.z = BALL_R; b.vx = s.vx; b.vy = -s.vy; b.vz = s.vz; b.spin = 0; b.topspin = 0; b.inNet = false; s.x = f.x; s.y = f.y; g.cd = 1.15; g.shots++; this.hero.kick = 0; this.say("hard", f.x, f.y, 0, 1.4);
    const k = g.keeper; k.dive = 0; k.t = Math.max(0.16, 0.3 - g.n * 0.018); k.to = g.aim; k.tz = clamp(z, 0.5, 2.5);
  }
  private atGoal(s: Shot, dt: number) {
    const g = this.goal, b = s.ball, k = g.keeper, was = b.y; const ev = stepBall3d(b, dt, MOUTH); s.x = g.x + b.x; s.y = g.y - b.y; s.z = b.z; s.vx = b.vx; s.vy = -b.vy; s.vz = b.vz; if (!g.on) { s.on = false; return; }
    if (g.scored < 0 && !b.inNet && was > 0.1 && b.y < 0.75 && b.vy < 0 && Math.abs(b.x - k.hx) < 0.82 && b.z < 3 && Math.abs(b.z - k.hz) < 1.35) { b.vy = 5 + this.rng() * 4; b.vx = (b.x - k.hx) * 7 + (this.rng() - 0.5) * 5; b.vz = 3; s.dmg *= 0.3; this.say("save", s.x, s.y, s.z); return; }
    for (const e of ev) { if (e.kind === "post" || e.kind === "bar") this.say("post", s.x, s.y, s.z); else if (e.kind === "goal" && g.scored < 0) { g.scored = 0; g.n++; this.goals++; this.hero.safe = 3; this.say("goal", s.x, s.y, s.z); for (const l of this.loot) if (l.on && l.what <= Drop.Gold && l.pull <= 0) l.pull = 0.01; for (let i = this.n - 1; i >= 0; i--) { if (i >= this.n) continue; const m = this.men[i]; if (KINDS[m.kind].boss) continue; const dx = m.x - this.hero.x, dy = m.y - this.hero.y, d = hyp(dx, dy) || 1; if (d < 17) { m.act = Do.Down; m.t = 2.4 + this.rng(); m.turn = 0; this.hurt(m, 18 + this.t * 0.12, dx / d, dy / d, 8, "roar"); } } } }
  }

  /* ---------- getting better ---------- */
  /** What could come next, each with how likely it is. */
  private could(fresh: boolean): { p: Pick; w: number }[] {
    const l: { p: Pick; w: number }[] = [], own = new Set(this.moves.map((m) => m.id)); for (const m of this.moves) if (!m.great && m.lv < TOP_MOVE) l.push({ p: { what: "move", id: m.id, lv: m.lv + 1 }, w: 3 }); for (const p of this.passives) if (p.lv < topOf(p.id)) l.push({ p: { what: "passive", id: p.id, lv: p.lv + 1 }, w: 1.7 }); if (!fresh) return l;
    if (this.moves.length < SLOTS) for (const id of MOVE_IDS) if (!own.has(id)) l.push({ p: { what: "move", id, lv: 1 }, w: 1.5 }); if (this.passives.length < SLOTS) for (const id of PASSIVE_IDS) if (!this.lv(id)) l.push({ p: { what: "passive", id, lv: 1 }, w: this.moves.some((m) => MOVES[m.id].needs === id) ? 1.9 : 0.8 }); return l;
  }
  private offer() {
    const l = this.could(true), R = this.rng, out: Pick[] = []; if (this.level <= 3) for (const q of l) if (q.p.what === "passive") q.w = 0.25; while (out.length < 3 && l.length) { let s = 0; for (const q of l) s += q.w; let r = R() * s, i = 0; for (; i < l.length - 1; i++) { r -= l[i].w; if (r <= 0) break; } out.push(l[i].p); l.splice(i, 1); }
    if (out.length < 3) out.push({ what: "orange" }); if (out.length < 3) out.push({ what: "coins", n: 20 }); this.choices = out; this.phase = "level"; this.say("level");
  }
  take(i: number) { const p = this.choices[i]; if (this.phase !== "level" || !p) return; this.give(p); this.choices = []; this.phase = "play"; this.hero.safe = Math.max(this.hero.safe, 0.5); }
  private give(p: Pick) {
    if (p.what === "move") { const m = this.moves.find((q) => q.id === p.id); if (m) { m.lv = p.lv; if (p.great) m.great = true; m.cd = Math.min(m.cd, 0.3); } else this.moves.push({ id: p.id, lv: 1, great: false, cd: 0.25, on: 0 }); } else if (p.what === "passive") { const q = this.passives.find((o) => o.id === p.id); if (q) q.lv = p.lv; else this.passives.push({ id: p.id, lv: p.lv }); } else if (p.what === "orange") this.hero.hp = Math.min(this.hero.max, this.hero.hp + 35); else this.coins += p.n; this.sums();
  }
  /** A kit bag: a move that is ready becomes its great version, else one or three of what you have gets better. */
  private open(from: number) {
    this.bags++; const out: Pick[] = [], ready = this.moves.find((m) => !m.great && m.lv >= TOP_MOVE && this.lv(MOVES[m.id].needs) > 0); if (ready) out.push({ what: "move", id: ready.id, lv: TOP_MOVE, great: true }); else { const n = this.rng() < 0.16 + from * 0.2 ? 3 : 1; for (let i = 0; i < n; i++) { const l = this.could(false); if (!l.length) break; const p = l[(this.rng() * l.length) | 0].p; out.push(p); this.give(p); } if (!out.length) out.push({ what: "coins", n: 40 }); }
    if (ready || out[0].what === "coins") for (const p of out) this.give(p); this.found = out; this.phase = "bag"; this.say("bag");
  }
  carryOn() { if (this.phase === "bag") { this.phase = "play"; this.found = []; this.hero.safe = Math.max(this.hero.safe, 0.6); } }
  /** the match clock, 0 to 90 */
  get minute() { return Math.min(90, Math.floor((this.t / FULL) * 90)); }
  get took() { return { t: this.t, won: this.won, downs: this.downs, goals: this.goals, bosses: this.bosses, coins: this.coins }; }
}
void PASSIVES;
