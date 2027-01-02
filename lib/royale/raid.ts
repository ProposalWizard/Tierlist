/**
 * THE RAID. Clash of Clans rules: you drop players round the edge, they pick their own targets and fight their way in, you help with calls from the bench.
 * Fixed steps and one seed, so the same base, the same seed and the same drops always give the same raid (replays, and checking a result later).
 * Three stars: half the ground, the stadium, and the match inside it. What you smash before you go in decides who you face there (`inside`).
 */
import { FINDS, at, CALLS, LADS, MAP, THINGS, type Call, type Kind, type Lad, type Find } from "./data";
export const DT = 0.05, CLOCK = 120;
export interface Placed { kind: Kind; level: number; x: number; y: number }
export interface Base { name: string; seed: number; things: Placed[]; cash: number; talent: number; /** the rare things standing on it, which help it */ finds?: readonly Find[] }
export interface Block { i: number; kind: Kind; level: number; x: number; y: number; s: number; cx: number; cy: number; hp: number; max: number; up: boolean; wait: number; aim: number; /** which way it points */ turn: number; cash: number; talent: number; hit: number; sprung: boolean }
export interface Man { id: number; kind: Lad; x: number; y: number; vx: number; vy: number; hp: number; max: number; up: boolean; /** the building he is after, and the wall in his way */ goal: number; wall: number; path: number[]; step: number; wait: number; face: number; kick: number; wet: number; fire: number; home: [number, number]; gone: number; rethink: number; hurt: number }
export interface Shot { from: number; /** a player's ball goes to a building, a defence's to a player */ mine: boolean; to: number; x0: number; y0: number; z0: number; x: number; y: number; t: number; life: number; hit: number; splash: number; kind: string }
export interface Ring { call: Call; x: number; y: number; left: number; /** called by the side whose ground it is */ home?: boolean }
export type Heard =
  | { k: "kick"; x: number; y: number; who: Lad } | { k: "gun"; i: number } | { k: "thud"; x: number; y: number; z: number; n: number; wall: boolean } | { k: "fall"; i: number } | { k: "hurt"; x: number; y: number; n: number } | { k: "out"; x: number; y: number; who: Lad }
  | { k: "star"; n: number } | { k: "in" } | { k: "flag"; i: number; n: number } | { k: "drop"; x: number; y: number; who: Lad } | { k: "call"; c: Call; x: number; y: number } | { k: "loot"; x: number; y: number; cash: number; talent: number } | { k: "splash"; x: number; y: number; r: number } | { k: "dive"; x: number; y: number };
export type Order = { t: number; drop: Lad; x: number; y: number } | { t: number; call: Call; x: number; y: number; home?: boolean };
/** The path grid: half squares, with a border to drop on. */
const PAD = 5, N = (MAP + PAD * 2) * 2, cell = (v: number) => Math.max(0, Math.min(N - 1, Math.floor((v + PAD) * 2))), mid = (c: number) => (c + 0.5) / 2 - PAD;
export const OUT = PAD - 0.5;
const hyp = Math.hypot, FAR = 1e9;
const g = new Float32Array(N * N), from = new Int32Array(N * N), seen = new Int32Array(N * N); let stamp = 0;
/** distance from a point to a square footprint */
export const gap = (b: { x: number; y: number; s: number }, x: number, y: number, inset = 0) => hyp(Math.max(b.x + inset - x, 0, x - b.x - b.s + inset), Math.max(b.y + inset - y, 0, y - b.y - b.s + inset));

export class Raid {
  t = 0; blocks: Block[]; men: Man[] = []; shots: Shot[] = []; rings: Ring[] = []; heard: Heard[] = []; log: Order[] = []; cash = 0; talent = 0; stars = [false, false, false]; over = false; broken = false; started = false; private grid = new Int16Array(N * N).fill(-1); private total = 0; private fit: number; private r: number;
  private boot: number;
  constructor(readonly base: Base, readonly army: Record<Lad, number>, readonly calls: Record<Call, number>, seed = 1, /** the level of the pitch they trained on */ pitch = 1, /** what the side at home may call */ readonly helps: Record<Call, number> = { sponge: 0, roar: 0, smoke: 0 }) {
    this.fit = 1 + (pitch - 1) * 0.14; this.r = seed >>> 0 || 1; army = this.army = { ...army }; this.calls = { ...calls }; this.helps = { ...helps };
    const has = (f: Find) => !!base.finds?.includes(f); this.boot = has("boot") ? 1 + FINDS.boot.by : 1; if (has("goat") && this.helps.roar) this.helps.roar++;
    this.blocks = base.things.map((p, i) => { const t = THINGS[p.kind], hp = Math.round(at(t.hp, p.level) * (p.kind === "wall" && has("roller") ? 1 + FINDS.roller.by : p.kind === "stadium" && has("chair") ? 1 + FINDS.chair.by : 1)), s = t.size; return { i, kind: p.kind, level: p.level, x: p.x, y: p.y, s, cx: p.x + s / 2, cy: p.y + s / 2, hp, max: hp, up: true, wait: 0.5, aim: -1, turn: 0, cash: 0, talent: 0, hit: 0, sprung: false }; });
    // what can be taken sits in the buildings that keep it
    for (const [what, job] of [["cash", "cash"], ["talent", "talent"]] as const) { const keep = this.blocks.filter((b) => THINGS[b.kind].job === job || b.kind === "stadium"), w = (b: Block) => (b.kind === "office" || b.kind === "academy" ? 4 : b.kind === "stadium" ? 3 : 1), all = keep.reduce((n, b) => n + w(b), 0) || 1; keep.forEach((b) => (b[what] = Math.round((base[what] * w(b)) / all))); }
    for (const b of this.blocks) { if (b.kind === "flag") continue; if (b.kind !== "wall") this.total++; this.fill(b, b.i); }
  }
  private rnd() { this.r = (Math.imul(this.r, 1664525) + 1013904223) >>> 0; return this.r / 4294967296; }
  private fill(b: Block, v: number) { const e = b.kind === "wall" ? 0 : 0.5; for (let y = cell(b.y + e); y < cell(b.y + b.s - e - 0.01) + 1; y++) for (let x = cell(b.x + e); x < cell(b.x + b.s - e - 0.01) + 1; x++) this.grid[y * N + x] = v; }
  get down() { return this.blocks.reduce((n, b) => n + +(!b.up && b.kind !== "wall" && b.kind !== "flag"), 0) / this.total; }
  get left() { return Math.max(0, CLOCK - this.t); }
  get standing() { return this.men.filter((m) => m.up); }
  get room() { return Object.values(this.army).reduce((a, b) => a + b, 0); }
  /** Nobody may be dropped on or right beside their ground. */
  free(x: number, y: number) { if (x < -OUT || y < -OUT || x > MAP + OUT || y > MAP + OUT) return false; return !this.blocks.some((b) => b.up && b.kind !== "flag" && gap(b, x, y) < 1.6); }
  drop(who: Lad, x: number, y: number) {
    if (this.over || !this.army[who] || !this.free(x, y)) return false; this.army[who]--; this.started = true; this.log.push({ t: this.t, drop: who, x, y }); const k = LADS[who];
    this.men.push({ id: this.men.length, kind: who, x, y, vx: 0, vy: 0, hp: k.hp * this.fit, max: k.hp * this.fit, up: true, goal: -1, wall: -1, path: [], step: 0, wait: 0.35, face: 0, kick: 9, wet: 0, fire: 0, home: [x, y], gone: 0, rethink: 0, hurt: 0 }); this.heard.push({ k: "drop", x, y, who }); return true;
  }
  call(c: Call, x: number, y: number) { if (this.over || !this.calls[c]) return false; this.calls[c]--; this.started = true; this.log.push({ t: this.t, call: c, x, y }); this.rings.push({ call: c, x, y, left: CALLS[c].last }); this.heard.push({ k: "call", c, x, y }); return true; }
  /** The home side's calls: sponge mends the ground, roar makes the guns fire faster, smoke stops raiders seeing. */
  help(c: Call, x: number, y: number) { if (this.over || !this.helps[c]) return false; this.helps[c]--; this.log.push({ t: this.t, call: c, x, y, home: true }); this.rings.push({ call: c, x, y, left: CALLS[c].last + 2, home: true }); this.heard.push({ k: "call", c, x, y }); return true; }
  private inside1(c: Call, x: number, y: number, home = false) { return this.rings.some((r) => r.call === c && !!r.home === home && hyp(r.x - x, r.y - y) < CALLS[c].r); }

  private pick(m: Man): number {
    const k = LADS[m.kind], ok = this.blocks.filter((b) => b.up && b.kind !== "flag" && b.kind !== "wall"); if (!ok.length) return -1;
    let set = ok; if (k.wants === "defend") { const d = ok.filter((b) => THINGS[b.kind].gun); if (d.length) set = d; } else if (k.wants === "money") { const d = ok.filter((b) => THINGS[b.kind].job === "cash" || THINGS[b.kind].job === "talent"); if (d.length) set = d; }
    let best = -1, n = FAR; for (const b of set) { const d = gap(b, m.x, m.y) + (b.kind === "stadium" && k.wants === "any" ? -1 : 0); if (d < n) { n = d; best = b.i; } } return best;
  }
  /** The quickest way: round if it is not far, else straight through the hoardings. */
  private route(m: Man, b: Block) {
    const k = LADS[m.kind], reach = k.range + 0.35, sx = cell(m.x), sy = cell(m.y), s = sy * N + sx, tx = b.cx, ty = b.cy, wall = m.kind === "header" ? 0.5 : m.kind === "half" ? 5 : 8; stamp++; g[s] = 0; from[s] = -1; seen[s] = stamp;
    const heap: number[] = [s], key = new Map<number, number>([[s, 0]]), up = (i: number) => { const v = heap[i], kv = key.get(v)!; while (i > 0) { const p = (i - 1) >> 1; if (key.get(heap[p])! <= kv) break; heap[i] = heap[p]; i = p; } heap[i] = v; };
    const pop = () => { const top = heap[0], v = heap.pop()!; if (heap.length) { let i = 0; const kv = key.get(v)!; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && key.get(heap[c + 1])! < key.get(heap[c])!) c++; if (key.get(heap[c])! >= kv) break; heap[i] = heap[c]; i = c; } heap[i] = v; } return top; };
    let end = -1; const done = new Set<number>(); while (heap.length) {
      const c = pop(); if (done.has(c)) continue; done.add(c); const cx = c % N, cy = (c / N) | 0, px = mid(cx), py = mid(cy), on = this.grid[c]; if (gap(b, px, py) <= reach && (on < 0 || on === b.i)) { end = c; break; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const n = ny * N + nx, o = this.grid[n]; let w = dx && dy ? 0.707 : 0.5;
        if (o >= 0) { if (this.blocks[o].kind === "wall") w += wall * 0.5; else if (o !== b.i) continue; }
        if (dx && dy) { const a = this.grid[cy * N + nx], q = this.grid[ny * N + cx]; if (a >= 0 || q >= 0) continue; }
        const v = g[c] + w; if (seen[n] !== stamp || v < g[n] - 1e-4) { seen[n] = stamp; g[n] = v; from[n] = c; const h = hyp(mid(nx) - tx, mid(ny) - ty) - b.s * 0.72; key.set(n, v + Math.max(0, h)); heap.push(n); up(heap.length - 1); }
      }
    }
    m.path = []; m.step = 0; for (let c = end; c >= 0 && c !== s; c = from[c]) m.path.push(c); m.path.reverse();
  }
  private think(m: Man) { m.goal = this.pick(m); m.wall = -1; m.rethink = 2.5 + this.rnd(); if (m.goal < 0) return; this.route(m, this.blocks[m.goal]); if (m.kind === "header") { // the first hoarding on the way; none on the way: the nearest one to where he is
      const c = m.path.find((p) => this.grid[p] >= 0 && this.blocks[this.grid[p]].kind === "wall"); m.wall = c !== undefined ? this.grid[c] : -1; } }
  private harm(b: Block, n: number, x: number, y: number, z: number) {
    if (!b.up) return; const real = Math.min(b.hp, n); b.hp -= real; b.hit = 0.16; this.heard.push({ k: "thud", x, y, z, n: real, wall: b.kind === "wall" });
    const share = real / b.max, c = Math.round(at2(b.cash, b, share)), t = Math.round(at2(b.talent, b, share)); if (c || t) { this.cash += c; this.talent += t; this.heard.push({ k: "loot", x: b.cx, y: b.cy, cash: c, talent: t }); }
    if (b.hp <= 0) { b.up = false; this.fill(b, -1); this.heard.push({ k: "fall", i: b.i }); this.men.forEach((m) => { if (m.goal === b.i || m.wall === b.i || b.kind === "wall") { m.rethink = Math.min(m.rethink, m.goal === b.i || m.wall === b.i ? 0 : this.rnd() * 0.6); } });
      if (b.kind === "stadium") { this.broken = true; this.heard.push({ k: "in" }); this.star(1); } if (this.down >= 0.5) this.star(0); }
  }
  private star(i: number) { if (!this.stars[i]) { this.stars[i] = true; this.heard.push({ k: "star", n: this.stars.filter(Boolean).length }); } }
  private hurt(m: Man, n: number) { if (!m.up) return; m.hp -= n; m.hurt = 0.12; if (m.hp <= 0) { m.up = false; m.gone = 0; this.heard.push({ k: "out", x: m.x, y: m.y, who: m.kind }); } else this.heard.push({ k: "hurt", x: m.x, y: m.y, n }); }

  step() {
    if (this.over) return; if (this.started) this.t += DT;
    for (const r of this.rings) { r.left -= DT; if (r.home) { if (r.call === "sponge") for (const b of this.blocks) if (b.up && b.kind !== "flag" && gap(b, r.x, r.y) < CALLS.sponge.r) b.hp = Math.min(b.max, b.hp + b.max * 0.09 * DT); } else if (r.call === "sponge") for (const m of this.men) if (m.up && hyp(m.x - r.x, m.y - r.y) < CALLS.sponge.r) m.hp = Math.min(m.max, m.hp + (26 + m.max * 0.09) * DT); } this.rings = this.rings.filter((r) => r.left > 0);
    for (const m of this.men) {
      if (!m.up) { m.gone += DT; continue; } m.kick += DT; m.wet = Math.max(0, m.wet - DT); m.hurt = Math.max(0, m.hurt - DT); m.rethink -= DT; m.wait -= DT; const k = LADS[m.kind], hot = this.inside1("roar", m.x, m.y); m.fire = hot ? 1 : 0;
      if (this.inside1("smoke", m.x, m.y, true)) { /* lost in it: he wanders out the way he was going */ m.wait = Math.max(m.wait, 0.3); m.vx *= 0.94; m.vy *= 0.94; m.kick = Math.max(m.kick, 1); if (hyp(m.vx, m.vy) < 0.25) { m.vx = Math.cos(m.id * 2.4) * 0.3; m.vy = Math.sin(m.id * 2.4) * 0.3; } const x = m.x + m.vx * DT, y = m.y + m.vy * DT; if (this.grid[cell(y) * N + cell(x)] < 0) { m.x = x; m.y = y; } continue; }
      if (m.goal < 0 || !this.blocks[m.goal].up || m.rethink <= 0) this.think(m); if (m.goal < 0) { m.vx *= 0.8; m.vy *= 0.8; continue; }
      // is a hoarding next on his way?
      const b = this.blocks[m.goal]; if (m.wall >= 0 && !this.blocks[m.wall].up) m.wall = -1; const near = gap(b, m.x, m.y) <= k.range + 0.3; let to: Block | null = m.kind !== "header" && near ? b : null;
      if (!to && m.kind !== "header") for (let j = m.step; j < Math.min(m.path.length, m.step + 3); j++) { const o = this.grid[m.path[j]]; if (o >= 0 && this.blocks[o].kind === "wall") { if (gap(this.blocks[o], m.x, m.y) <= Math.min(k.range, 1.5)) to = this.blocks[o]; break; } }
      if (m.kind === "header") { if (m.wall >= 0 && gap(this.blocks[m.wall], m.x, m.y) < k.range) { const w = this.blocks[m.wall]; this.heard.push({ k: "dive", x: w.cx, y: w.cy }); this.blocks.forEach((q) => { if (q.up && q.kind === "wall" && hyp(q.cx - w.cx, q.cy - w.cy) < 1.2) this.harm(q, k.hit, q.cx, q.cy, 0.5); }); m.up = false; m.gone = 0; this.heard.push({ k: "out", x: m.x, y: m.y, who: m.kind }); continue; } if (m.wall < 0 && near) to = b; }
      let wx = 0, wy = 0; const top = k.speed * (hot ? 1.45 : 1) * (m.wet > 0 ? 0.5 : 1);
      if (to) { m.face = Math.atan2(to.cy - m.y, to.cx - m.x); if (m.wait <= 0) { m.wait = k.every / (hot ? 1.3 : 1); m.kick = 0; const px = Math.max(to.x + 0.3, Math.min(to.x + to.s - 0.3, m.x)), py = Math.max(to.y + 0.3, Math.min(to.y + to.s - 0.3, m.y)), far = hyp(px - m.x, py - m.y), dmg = (m.kind === "header" ? 14 : k.hit) * this.fit * (hot ? 1.5 : 1) * (m.kind === "winger" && (to.cash || to.talent) ? 1.8 : 1);
          this.shots.push({ from: m.id, mine: true, to: to.i, x0: m.x, y0: m.y, z0: 0.2, x: px, y: py, t: -0.12, life: Math.max(0.1, far / 11), hit: dmg, splash: 0, kind: m.kind }); this.heard.push({ k: "kick", x: m.x, y: m.y, who: m.kind }); } }
      else { while (m.step < m.path.length && hyp(mid(m.path[m.step] % N) - m.x, mid((m.path[m.step] / N) | 0) - m.y) < 0.42) m.step++; const c = m.path[Math.min(m.step, m.path.length - 1)]; if (c !== undefined) { const dx = mid(c % N) - m.x, dy = mid((c / N) | 0) - m.y, d = hyp(dx, dy) || 1; wx = (dx / d) * top; wy = (dy / d) * top; } }
      m.vx += (wx - m.vx) * 0.3; m.vy += (wy - m.vy) * 0.3; let px = m.x + m.vx * DT, py = m.y + m.vy * DT; for (const o of this.men) if (o !== m && o.up) { const dx = px - o.x, dy = py - o.y, d = dx * dx + dy * dy, w = m.kind === "half" || o.kind === "half" ? 1.05 : 0.85; if (d < w * w && d > 1e-6) { const e = Math.sqrt(d), p = (w - e) * 0.16; px += (dx / e) * p; py += (dy / e) * p; } }
      const solid = (x: number, y: number) => this.grid[cell(y) * N + cell(x)] >= 0; if (!solid(px, py)) { m.x = px; m.y = py; } else if (!solid(px, m.y)) m.x = px; else if (!solid(m.x, py)) m.y = py; if (!to && hyp(m.vx, m.vy) > 0.3) m.face = Math.atan2(m.vy, m.vx);
      // offside flags
      for (const f of this.blocks) if (f.kind === "flag" && !f.sprung && hyp(f.cx - m.x, f.cy - m.y) < 1.3) { f.sprung = true; f.up = false; let n = 0, room = 6; for (const o of this.men) if (o.up && room >= LADS[o.kind].space && hyp(f.cx - o.x, f.cy - o.y) < 2.4) { room -= LADS[o.kind].space; o.x = o.home[0]; o.y = o.home[1]; o.vx = o.vy = 0; o.goal = -1; o.wait = 1; n++; } this.heard.push({ k: "flag", i: f.i, n }); }
    }
    for (const b of this.blocks) {
      b.hit = Math.max(0, b.hit - DT); const q = THINGS[b.kind].gun; if (!q || !b.up) continue; b.wait -= DT * (this.inside1("roar", b.cx, b.cy, true) ? 2.4 : 1); if (this.inside1("smoke", b.cx, b.cy)) { b.aim = -1; continue; }
      const can = (m: Man) => { const d = hyp(m.x - b.cx, m.y - b.cy); return m.up && m.gone === 0 && d < q.range && d >= (q.near ?? 0); };
      if (q.slow) { if (b.wait > 0) continue; const wet = this.men.filter(can); if (!wet.length) { b.aim = -1; continue; } b.aim = wet[0].id; b.wait = q.every; wet.forEach((m) => { m.wet = 0.9; this.hurt(m, at(q.hit, b.level)); }); this.heard.push({ k: "gun", i: b.i }); continue; }
      if (b.aim < 0 || !can(this.men[b.aim])) { let n = FAR; b.aim = -1; for (const m of this.men) if (can(m)) { const d = hyp(m.x - b.cx, m.y - b.cy); if (d < n) { n = d; b.aim = m.id; } } }
      if (b.aim < 0) continue; const m = this.men[b.aim]; b.turn = Math.atan2(m.y - b.cy, m.x - b.cx); if (b.wait > 0) continue; b.wait = q.every; const d = hyp(m.x - b.cx, m.y - b.cy), life = Math.max(0.12, d / (q.fly ?? 14)), lead = q.splash ? 0.35 : 0;
      this.shots.push({ from: b.i, mine: false, to: m.id, x0: b.cx, y0: b.cy, z0: b.kind === "tower" ? 2.6 : 1.1, x: m.x + m.vx * life * lead, y: m.y + m.vy * life * lead, t: 0, life, hit: at(q.hit, b.level) * this.boot, splash: q.splash ?? 0, kind: b.kind }); this.heard.push({ k: "gun", i: b.i });
    }
    for (const s of this.shots) { s.t += DT; if (s.t < s.life) { if (!s.mine && !s.splash) { const m = this.men[s.to]; s.x = m.x; s.y = m.y; } continue; }
      if (s.mine) this.harm(this.blocks[s.to], s.hit, s.x, s.y, 0.7); else if (s.splash) { this.heard.push({ k: "splash", x: s.x, y: s.y, r: s.splash }); for (const m of this.men) if (m.up && hyp(m.x - s.x, m.y - s.y) < s.splash) this.hurt(m, s.hit); } else this.hurt(this.men[s.to], s.hit); }
    this.shots = this.shots.filter((s) => s.t < s.life);
    if (this.t >= CLOCK || this.down >= 1 || (this.started && !this.standing.length && !this.room && !this.shots.some((s) => s.mine))) this.over = true;
  }
  /** What you will meet through the gate: who you have left, and what is left of their team. */
  get inside() { const level = (k: Kind) => this.blocks.filter((b) => b.kind === k && b.up).reduce((n, b) => Math.max(n, b.level), 0); return { lads: this.standing.map((m) => m.kind), keeper: level("keeper"), tackle: level("tackle"), stadium: this.base.things.find((b) => b.kind === "stadium")?.level ?? 1, down: this.down }; }
  stop() { this.over = true; }
}
/** loot leaves a building with the hits it takes, in whole pounds */
const at2 = (all: number, b: Block, share: number) => { const before = Math.floor(all * (1 - (b.hp / b.max + share))), after = Math.floor(all * (1 - b.hp / b.max)); return Math.max(0, after - before); };
