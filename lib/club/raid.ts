/**
 * AN AWAY DAY. Pure rules, ten steps a second, no clock and no luck: the same ground, the same men and the same
 * sendings-on always end the same way. The screen steps a Fight along to show it; the club takes the result by playing the
 * log again from the start (`play`), so what a phone claims never matters, and a replay costs nothing.
 *
 * Buildings shut; people are never hurt. A beaten man walks off and is home for a rest.
 */
import { BUILDINGS, CAPTAIN, FOOT, KICKS, GUARDS, LAND, LIT, ROUND, PLAYER_IDS, SHUTS, type Coin, type PlayerId } from "./data";
import type { Ground, Stand } from "./foes";

export const STEP = 100, LENGTH = 1800, MOST_MEN = 60;
export type Squad = Record<PlayerId, number>;
/** [step, who, x, y]: x and y in tenths of a square, so a log is all whole numbers. */
export type Send = [step: number, player: PlayerId | "captain" | "rally", x: number, y: number];
export type Who = PlayerId | "captain";
const how = (k: Who) => (k === "captain" ? CAPTAIN.kick : KICKS[k]);
export interface Man { id: number; kind: Who; x: number; y: number; /** last step, to draw between */ px: number; py: number; fx: number; fy: number; hp: number; at: Stand | null; path: number[]; wait: number; kick: number; wet: boolean; off: boolean }
export interface Ball { x: number; y: number; fx: number; fy: number; n: number; of: number; high: number; hurt: number; /** who kicked it */ by: Man | null; man: Man | null; stand: Stand | null }
export type Noise = { what: "kick" } | { what: "shot"; id: number } | { what: "thump" | "shut"; id: number } | { what: "off"; id: number } | { what: "rally" };
export interface Fight {
  ground: Ground; bench: Squad; step: number; men: Man[]; balls: Ball[]; left: Map<number, number>; full: Map<number, number>; cool: Map<number, number>; soak: number[];
  solid: Uint8Array; /** which piece of wall stands on a square, 0 = none */ wall: Int32Array; /** trees and heaps: they push through, but would rather not */ rough: Uint8Array; zone: Int16Array; /** what each kind of man starts with */ fit: Record<Who, number>; /** how good the captain is, 0 = not here; is he still on the bench; the step his rally ends, 0 = not called yet */ cap: number; capBench: boolean; rally: number; edge: [number, number, number, number]; sent: Squad; log: Send[]; noise: Noise[]; over: boolean;
}

const rect = (b: Stand) => ({ x0: b.x, y0: b.y, x1: b.x + FOOT[b.type][0], y1: b.y + FOOT[b.type][1] });
const far = (x: number, y: number) => Math.sqrt(x * x + y * y);
/** From a point to the nearest wall of a building. */
const reach = (b: Stand, x: number, y: number) => { const r = rect(b); return far(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.y0 - y, 0, y - r.y1)); };
const middle = (b: Stand) => ({ x: b.x + FOOT[b.type][0] / 2, y: b.y + FOOT[b.type][1] / 2 });
export const toughness = (b: Stand) => Math.round(SHUTS[b.type] * (b.type === "stadium" ? 1.2 : 1.32) ** (b.level - 1));
/** Turns a small whole number into one from 0 to 1. Not luck: the same man always gets the same. */
const own = (n: number) => { const h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 12)) >>> 0) / 4294967296; };

export function begin(ground: Ground, squad: Squad, cap = 0): Fight {
  const wall = new Int32Array(LAND * LAND), solid = new Uint8Array(LAND * LAND), rough = new Uint8Array(LAND * LAND), left = new Map<number, number>(), full = new Map<number, number>(); let x0 = LAND, y0 = LAND, x1 = 0, y1 = 0;
  for (const b of ground.buildings) { const r = rect(b), n = Math.round(toughness(b) * (ground.home ?? 1)); left.set(b.id, n); full.set(b.id, n); for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) solid[y * LAND + x] = 1; if (b.type === "wall") wall[r.y0 * LAND + r.x0] = b.id; x0 = Math.min(x0, r.x0); y0 = Math.min(y0, r.y0); x1 = Math.max(x1, r.x1); y1 = Math.max(y1, r.y1); }
  for (const [type, x, y] of ground.clutter ?? []) for (let j = y; j < y + FOOT[type][1]; j++) for (let i = x; i < x + FOOT[type][0]; i++) if (i >= 0 && j >= 0 && i < LAND && j < LAND) rough[j * LAND + i] = 1;
  // Squares you can walk between have the same number (a wall can be kicked down, so it counts as a way), so nobody ever searches for a way that is not there.
  const zone = new Int16Array(LAND * LAND); for (let s = 0, n = 0; s < zone.length; s++) if (!zone[s] && (!solid[s] || wall[s])) { zone[s] = ++n; const todo = [s]; while (todo.length) { const k = todo.pop()!, x = k % LAND; for (const j of [x ? k - 1 : -1, x < LAND - 1 ? k + 1 : -1, k - LAND, k + LAND]) if (j >= 0 && j < zone.length && !zone[j] && (!solid[j] || wall[j])) { zone[j] = n; todo.push(j); } } }
  const none = () => Object.fromEntries(PLAYER_IDS.map((p) => [p, 0])) as Squad;
  return { ground, bench: { ...squad }, step: 0, men: [], balls: [], left, full, cool: new Map(), soak: [], solid, wall, rough, zone, fit: { ...Object.fromEntries(PLAYER_IDS.map((p) => [p, KICKS[p].hp])), captain: Math.round(CAPTAIN.kick.hp * CAPTAIN.up ** Math.max(0, cap - 1)) } as Record<Who, number>, cap, capBench: cap > 0, rally: 0, edge: [Math.max(1, x0 - 2), Math.max(1, y0 - 2), Math.min(LAND - 1, x1 + 2), Math.min(LAND - 1, y1 + 2)], sent: none(), log: [], noise: [], over: false };
}
export type NoSend = "over" | "none" | "line" | "crowd";
export function whyNotSend(f: Fight, p: Who, x: number, y: number): NoSend | null {
  if (f.over) return "over"; if (!(p === "captain" ? f.capBench : f.bench[p] > 0)) return "none"; if (f.men.length >= MOST_MEN) return "crowd"; const [x0, y0, x1, y1] = f.edge;
  return (x > x0 && x < x1 && y > y0 && y < y1) || !(x >= 0.3 && y >= 0.3 && x <= LAND - 0.3 && y <= LAND - 0.3) ? "line" : null;
}
/** Sends one man on. The clock starts with the first. */
export function send(f: Fight, p: Who, atX: number, atY: number): NoSend | null {
  const X = Math.round(atX * 10), Y = Math.round(atY * 10), x = X / 10, y = Y / 10, why = whyNotSend(f, p, x, y); if (why) return why;
  if (p === "captain") f.capBench = false; else { f.bench[p]--; f.sent[p]++; } f.log.push([f.step, p, X, Y]); const id = f.men.length + 1; f.men.push({ id, kind: p, x, y, px: x, py: y, fx: 0, fy: 0, hp: f.fit[p], at: null, path: [], wait: 0, kick: 0, wet: false, off: false }); return null;
}
/** Can he be pressed? Once, while he is on. */
export const canRally = (f: Fight) => !f.over && !f.rally && f.men.some((m) => m.kind === "captain" && !m.off);
export const rallying = (f: Fight) => f.rally > f.step;
export function rally(f: Fight): boolean {
  if (!canRally(f)) return false; f.rally = f.step + CAPTAIN.rally.lasts; f.log.push([f.step, "rally", 0, 0]); for (const m of f.men) if (m.kind === "captain" && !m.off) m.hp = Math.min(f.fit.captain, m.hp + f.fit.captain * CAPTAIN.rally.heal); f.noise.push({ what: "rally" }); return true;
}

const standing = (f: Fight, b: Stand) => f.left.get(b.id)! > 0;
/** Who he fancies: the nearest of his kind of building, or the nearest of any once those are shut. */
function choose(f: Fight, m: Man): Stand | null {
  const wants = how(m.kind).wants; let best: Stand | null = null, score = Infinity;
  for (const b of f.ground.buildings) if (b.type !== "wall" && standing(f, b)) { const d = reach(b, m.x, m.y) + (wants && !wants.includes(b.type) ? 1000 : 0); if (d < score) { score = d; best = b; } } return best;
}
/** The way round: the shortest walk to anywhere he can kick it from. Eight ways, never through a corner. */
function route(f: Fight, m: Man, b: Stand | null): { way: number[]; to: Stand } | null {
  const goals = b ? [b] : f.ground.buildings.filter((k) => k.type !== "wall" && standing(f, k)), sx = 0.5 + own(m.id * 7 + 3) * 0.6 - 0.3, sy = 0.5 + own(m.id * 11 + 5) * 0.6 - 0.3; // the spot in a square where he likes to stand
  const range = how(m.kind).range * 0.97, from = Math.min(LAND - 1, Math.max(0, Math.floor(m.y))) * LAND + Math.min(LAND - 1, Math.max(0, Math.floor(m.x))), cost = new Float64Array(LAND * LAND).fill(Infinity), back = new Int32Array(LAND * LAND).fill(-1), shut = new Uint8Array(LAND * LAND);
  if (b && !f.solid[from]) { const r = rect(b), e = Math.ceil(range); let any = false; for (let y = Math.max(0, r.y0 - e); y < Math.min(LAND, r.y1 + e) && !any; y++) for (let x = Math.max(0, r.x0 - e); x < Math.min(LAND, r.x1 + e); x++) if (f.zone[y * LAND + x] === f.zone[from] && reach(b, x + sx, y + sy) <= range) { any = true; break; } if (!any) return null; }
  const heap: [number, number][] = [[0, from]], add = (k: [number, number]) => { let i = heap.push(k) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const take = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; for (let i = 0; ;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  cost[from] = 0; const guess = (x: number, y: number) => (b ? Math.max(0, reach(b, x + sx, y + sy) - range) : 0);
  while (heap.length) {
    const [, k] = take(); if (shut[k]) continue; shut[k] = 1; const x = k % LAND, y = (k - x) / LAND;
    const to = f.solid[k] && k !== from ? undefined : goals.find((g) => reach(g, x + sx, y + sy) <= range); if (to) { const way = [k]; for (let i = back[k]; i !== from && i >= 0; i = back[i]) way.push(i); return through(f, m, { way, to }, range, sx, sy); }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const i = x + dx, j = y + dy; if ((!dx && !dy) || i < 0 || j < 0 || i >= LAND || j >= LAND) continue; const n = j * LAND + i; if (shut[n] || (f.solid[n] && (!f.wall[n] || (dx && dy))) || (dx && dy && (f.solid[y * LAND + i] || f.solid[j * LAND + x]))) continue;
      const c = cost[k] + (dx && dy ? Math.SQRT2 : 1) * (f.rough[n] ? 3 : 1) + (f.wall[n] ? ROUND : 0); if (c < cost[n]) { cost[n] = c; back[n] = k; add([c + guess(i, j), n]); }
    }
  }
  return null;
}
/** If the way goes through a wall, that piece comes first: he walks to where he can kick it from. */
function through(f: Fight, m: Man, r: { way: number[]; to: Stand }, range: number, sx: number, sy: number): { way: number[]; to: Stand } {
  for (let i = r.way.length - 1; i >= 0; i--) { const id = f.wall[r.way[i]]; if (!id) continue; const to = f.ground.buildings.find((b) => b.id === id)!, way = r.way.slice(i + 1); while (way.length > 1 && reach(to, (way[1] % LAND) + sx, Math.floor(way[1] / LAND) + sy) <= range) way.shift(); return { way, to }; } return r;
}
/** Finds his way to the one he fancies; walled off, to whatever he can get at. False: nowhere to go just now. */
function lead(f: Fight, m: Man): boolean { const r = route(f, m, m.at) ?? route(f, m, null); if (!r) { m.at = null; m.path = []; m.wait = 20; return false; } m.at = r.to; m.path = r.way; return true; }
function thump(f: Fight, b: Stand, n: number) {
  const had = f.left.get(b.id)!; if (had <= 0) return; f.left.set(b.id, Math.max(0, had - n)); f.noise.push({ what: "thump", id: b.id });
  if (had - n <= 0) { if (b.type === "wall") { f.solid[b.y * LAND + b.x] = 0; f.wall[b.y * LAND + b.x] = 0; for (const m of f.men) if (m.at?.type === "wall" && m.at !== b) { m.at = null; m.path = []; m.wait = Math.max(m.wait, 1 + Math.floor(own(m.id) * 4)); } } // a hole: everyone else at the wall looks again
    f.noise.push({ what: "shut", id: b.id }); for (const m of f.men) if (m.at === b) { m.at = null; m.path = []; m.wait = 2 + Math.floor(own(m.id) * 5); } }
}
/** One tenth of a second. */
export function tick(f: Fight) {
  if (f.over || !f.men.length) return; f.step++; f.noise = []; f.soak = [];
  const up = f.men.filter((m) => !m.off); for (const m of f.men) { m.px = m.x; m.py = m.y; m.wet = false; if (m.kick) m.kick--; }
  // Their ground: cannons fire at whoever is nearest, sprinklers soak everyone in reach.
  for (const b of f.ground.buildings) {
    const g = GUARDS[b.type]; if (!g || !standing(f, b)) continue; const c = middle(b), more = 1.3 ** (b.level - 1);
    if (g.slows) { let any = false; for (const m of up) if (far(m.x - c.x, m.y - c.y) <= g.range) { any = m.wet = true; m.hp -= g.hurt * more * 0.1; } if (any) f.soak.push(b.id); continue; }
    const wait = f.cool.get(b.id) ?? 0; if (wait > 0) { f.cool.set(b.id, wait - 1); continue; }
    let aim: Man | null = null, d = 0, range = g.range, every = g.every; for (const l of f.ground.buildings) if (l.type === "floodlight" && standing(f, l)) { const p = middle(l); if (far(p.x - c.x, p.y - c.y) <= LIT.range) { range = Math.max(range, g.range * LIT.further(l.level)); every = Math.min(every, Math.round(g.every * LIT.wait(l.level))); } }
    let best = Infinity; for (const m of up) { const k = far(m.x - c.x, m.y - c.y), s = g.big ? k * 0.01 - m.hp : k; if (k <= range && m.hp > 0 && s < best) { best = s; d = k; aim = m; } } if (!aim) continue;
    const of = Math.max(2, Math.round(d / 1.3)); f.balls.push({ x: c.x, y: c.y, fx: c.x, fy: c.y, n: 0, of, high: 1.2 + d * 0.12, hurt: g.hurt * more, by: null, man: aim, stand: null }); f.cool.set(b.id, every); f.noise.push({ what: "shot", id: b.id });
  }
  for (const m of f.men) {
    if (m.off) { const c = LAND / 2, dx = m.x - c, dy = m.y - c, d = far(dx, dy) || 1; m.fx = dx / d; m.fy = dy / d; m.x += m.fx * 0.13; m.y += m.fy * 0.13; continue; } // beaten: walks off, straight home
    if (m.wait > 0) m.wait--; const k = how(m.kind), up = f.rally > f.step;
    if (!m.at) { if (m.wait > 0) continue; m.at = choose(f, m); if (!m.at || !lead(f, m)) continue; }
    const c = middle(m.at), near = reach(m.at, m.x, m.y);
    if (near <= k.range && m.path.length < 2) {
      const r = rect(m.at), tx = Math.min(r.x1 - 0.4, Math.max(r.x0 + 0.4, m.x)), ty = Math.min(r.y1 - 0.4, Math.max(r.y0 + 0.4, m.y)), d = far(c.x - m.x, c.y - m.y) || 1; m.fx = (c.x - m.x) / d; m.fy = (c.y - m.y) / d;
      if (m.wait <= 0) { m.wait = Math.max(2, Math.round(k.every * (up ? CAPTAIN.rally.wait : 1))); m.kick = 4; f.balls.push({ x: m.x, y: m.y, fx: m.x, fy: m.y, n: 0, of: Math.max(2, Math.round(near / k.pace) + 1), high: k.high, hurt: k.hurt * (k.wants?.includes(m.at.type) ? k.more : 1) * (m.kind === "captain" ? CAPTAIN.up ** (f.cap - 1) : 1), by: m, man: null, stand: m.at }); m.path = [-1 - Math.round(tx * 10) - Math.round(ty * 10) * 1000]; f.noise.push({ what: "kick" }); }
      continue;
    }
    if (m.path.length && m.path[0] < 0) m.path = []; if (!m.path.length && !lead(f, m)) continue;
    let go = k.speed * (up ? CAPTAIN.rally.run : 1) * (m.wet ? GUARDS.sprinkler!.slows! : 1) * 0.1; const sway = own(m.id * 7 + 3) * 0.6 - 0.3, lean = own(m.id * 11 + 5) * 0.6 - 0.3;
    while (go > 0 && m.path.length) { const n = m.path[m.path.length - 1], x = (n % LAND) + 0.5 + sway, y = Math.floor(n / LAND) + 0.5 + lean, dx = x - m.x, dy = y - m.y, d = far(dx, dy); if (d > 0.001) { m.fx = dx / d; m.fy = dy / d; } if (d <= go) { m.x = x; m.y = y; go -= d; m.path.pop(); } else { m.x += m.fx * go; m.y += m.fy * go; go = 0; } }
  }
  for (const b of f.balls) { b.n++; const to = b.man ?? spot(b); const k = Math.min(1, b.n / b.of); b.x = b.fx + (to.x - b.fx) * k; b.y = b.fy + (to.y - b.fy) * k; if (b.n >= b.of) { if (b.man) b.man.hp -= b.hurt; else thump(f, b.stand!, b.hurt); } }
  f.balls = f.balls.filter((b) => b.n < b.of);
  for (const m of f.men) if (!m.off && m.hp <= 0) { m.off = true; m.hp = 0; m.at = null; m.kick = 0; m.path = []; f.noise.push({ what: "off", id: m.id }); }
  const s = score(f); if (s.shut === s.of || f.step >= LENGTH || (!f.men.some((m) => !m.off) && !f.balls.some((b) => b.stand) && !f.capBench && !PLAYER_IDS.some((p) => f.bench[p] > 0))) f.over = true;
}
/** Where a ball kicked at a building lands: the wall in front of the man, a step in. */
const spot = (b: Ball) => { const r = rect(b.stand!); return { x: Math.min(r.x1 - 0.5, Math.max(r.x0 + 0.5, b.fx)), y: Math.min(r.y1 - 0.5, Math.max(r.y0 + 0.5, b.fy)) }; };

/** Their plan when they come to you: big men first, then the rest, from one side. The same numbers always make the same plan. */
export function invade(ground: Ground, squad: Squad, luck: (n: number) => number): Outcome & { log: Send[] } {
  const f = begin(ground, squad), [x0, y0, x1, y1] = f.edge, side = Math.floor(luck(1) * 4), along = 0.25 + luck(2) * 0.5, inside = (v: number) => Math.min(LAND - 0.5, Math.max(0.5, v)), line = (["centrehalf", "sunday", "winger"] as PlayerId[]).flatMap((p) => Array<PlayerId>(squad[p]).fill(p)); let k = 0;
  const next = () => { const a = along + (((k * 7) % 5) - 2) * 0.03, x = side === 0 ? x1 + 0.7 : side === 1 ? x0 - 0.7 : x0 + (x1 - x0) * a, y = side === 2 ? y1 + 0.7 : side === 3 ? y0 - 0.7 : y0 + (y1 - y0) * a; if (send(f, line[k], inside(x), inside(y))) f.bench[line[k]] = Math.max(0, f.bench[line[k]] - 1); k++; };
  next(); while (!f.over && f.men.length) { tick(f); if (k < line.length && f.step % 3 === 0 && (k < squad.centrehalf || f.step > (squad.centrehalf ? 40 : 0))) next(); }
  return { log: f.log, score: score(f), sent: f.sent, beaten: Object.fromEntries(PLAYER_IDS.map((p) => [p, f.men.filter((m) => m.off && m.kind === p).length])) as Squad, steps: f.step };
}

/* ---------- how it stands ---------- */
export interface Score { stars: number; half: boolean; stadium: boolean; all: boolean; shut: number; of: number; part: number; cash: number; talent: number }
/** What each building has in it: cash in the ones that take it, talent in the ones that find it, and some of both in the stadium. */
export const carries = (b: Stand, coin: Coin) => { const d = BUILDINGS[b.type]; return b.type === "stadium" ? 2 : (d.flow?.coin ?? d.batch?.coin ?? d.store?.coin) === coin ? 1 : 0; };
export function score(f: Fight): Score {
  const all = f.ground.buildings.filter((b) => b.type !== "wall"), shut = all.filter((b) => !standing(f, b)).length, of = all.length, half = shut * 2 >= of, stadium = all.some((b) => b.type === "stadium" && !standing(f, b)), every = shut === of;
  const got = (coin: Coin) => { let a = 0, n = 0; for (const b of all) { const k = carries(b, coin); n += k; a += k * (1 - f.left.get(b.id)! / f.full.get(b.id)!); } return n ? Math.floor((f.ground[coin] * a) / n + 1e-6) : 0; };
  return { half, stadium, all: every, stars: +half + +stadium + +every, shut, of, part: shut / of, cash: got("cash"), talent: got("talent") };
}
export interface Outcome { score: Score; sent: Squad; beaten: Squad; steps: number; /** did he go on, and was he beaten */ captain?: "fine" | "beaten" }
/** The whole day again from its log. null = not a log that could have happened. */
export function play(ground: Ground, squad: Squad, log: Send[], end: number, cap = 0): Outcome | null {
  if (!Array.isArray(log) || !log.length || log.length > MOST_MEN + 1 || !Number.isInteger(end) || end < 0 || end > LENGTH) return null; const f = begin(ground, squad, cap); let i = 0;
  while (i < log.length && log[i][0] === 0) if (!sendLogged(f, log[i++])) return null;
  if (!i) return null; while (!f.over && f.step < end) { tick(f); while (i < log.length && log[i][0] === f.step) if (!sendLogged(f, log[i++])) return null; } if (i < log.length) return null;
  const beaten = Object.fromEntries(PLAYER_IDS.map((p) => [p, f.men.filter((m) => m.off && m.kind === p).length])) as Squad, he = f.men.find((m) => m.kind === "captain"); return { score: score(f), sent: f.sent, beaten, steps: f.step, ...(he ? { captain: he.off ? "beaten" as const : "fine" as const } : {}) };
}
const sendLogged = (f: Fight, s: Send) => Array.isArray(s) && (s[1] === "rally" ? rally(f) : (s[1] === "captain" || PLAYER_IDS.includes(s[1])) && Number.isInteger(s[2]) && Number.isInteger(s[3]) && send(f, s[1], s[2] / 10, s[3] / 10) === null);
