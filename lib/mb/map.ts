/**
 * lib/mb/map.ts — the world you walk between places, and the two little games on it (Leo and Mikey, 26 Dec 2026).
 *
 * A map is stepping stones joined by straight paths: one press walks to the next stone. The first player leads and the
 * second follows. A path opens when the place at either end of it is finished. Only pure rules in here: the picture is
 * mapview.ts, and online both phones share `Trip` (duo.ts), which can only ever move forward, so it never gets confused.
 */
import { WORLDS } from "./worlds";
import type { Power } from "./sim";
export type Stone = "home" | "place" | "castle" | "gift" | "pairs" | "on";
export interface Node { x: number; z: number; kind: Stone; /** the place's number in LEVELS */ lv?: number }
export interface MapDef { nodes: Node[]; edges: [number, number][] }
const N = (x: number, z: number, kind: Stone, lv?: number): Node => ({ x, z, kind, lv });
/** Paths only ever run straight, left-right or up-down. */
export const MAPS: MapDef[] = [
  { nodes: [N(0, 4, "home"), N(3, 4, "place", 16), N(3, 1, "place", 17), N(0, 1, "gift"), N(6, 1, "place", 18), N(6, 4, "place", 19), N(9, 1, "place", 20), N(9, 4, "place", 21), N(12, 4, "pairs"), N(9, -2, "place", 22), N(6, -2, "castle", 23), N(3, -2, "on")], edges: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [4, 6], [5, 7], [6, 7], [7, 8], [6, 9], [9, 10], [10, 11]] },
  { nodes: [N(0, 3, "home"), N(3, 3, "place", 24), N(6, 3, "place", 25), N(6, 0, "place", 26), N(9, 3, "place", 27), N(9, 0, "place", 28), N(12, 3, "gift"), N(3, 0, "pairs"), N(9, -3, "place", 29), N(6, -3, "place", 30), N(3, -3, "castle", 31)], edges: [[0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5], [4, 6], [3, 7], [5, 8], [8, 9], [9, 10]] },
];
/** One shared world: everything you and one friend have done together. */
export interface Trip { /** places finished, one bit each (bit 0 = LEVELS[16]) */ done: number; /** seeds found: three bits for each of the sixteen */ stars: number[]; /** huts already visited, and how many times they have been filled again */ used: number; fill: number; /** story scenes seen, one bit each */ seen: number; world: number; at: number; /** goes up on every step, so the newest one wins */ n: number }
export const newTrip = (): Trip => ({ done: 0, stars: Array(16).fill(0), used: 0, fill: 0, seen: 0, world: 0, at: 0, n: 0 });
const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
export function tidyTrip(o: unknown): Trip { const r = (o && typeof o === "object" ? o : {}) as Partial<Trip>, world = int(r.world, MAPS.length - 1); return { done: int(r.done, 0xffff), stars: newTrip().stars.map((_, i) => int(Array.isArray(r.stars) ? r.stars[i] : 0, 7)), used: int(r.used, 0xffffff), fill: int(r.fill, 1e6), seen: int(r.seen, 255), world, at: int(r.at, MAPS[world].nodes.length - 1), n: int(r.n, 1e9) }; }
/** Two phones' idea of the same world, put together. Nothing either has done is ever lost. */
export function join(a: Trip, b: Trip): Trip { const w = b.n > a.n ? b : a, f = b.fill === a.fill ? null : b.fill > a.fill ? b : a; return { done: a.done | b.done, stars: a.stars.map((s, i) => s | (b.stars[i] ?? 0)), used: f ? f.used : a.used | b.used, fill: Math.max(a.fill, b.fill), seen: a.seen | b.seen, world: w.world, at: w.at, n: w.n }; }
export const doneAt = (t: Trip, lv: number) => !!(t.done & (1 << (lv - 16)));
const through = (t: Trip, n: Node) => (n.lv === undefined ? n.kind === "home" || n.kind === "on" : doneAt(t, n.lv));
/** Can you walk this path? */
export const openPath = (t: Trip, w: number, a: number, b: number) => { const m = MAPS[w].nodes; return through(t, m[a]) || (through(t, m[b]) && m[b].kind !== "on"); };
/** The next stone that way, or -1. `blocked` when there is a path but it is still shut. */
export function step(t: Trip, dx: number, dz: number): { to: number; blocked: boolean } { const m = MAPS[t.world], c = m.nodes[t.at]; for (const [a, b] of m.edges) { const o = a === t.at ? b : b === t.at ? a : -1; if (o < 0) continue; const n = m.nodes[o]; if (Math.sign(n.x - c.x) === dx && Math.sign(n.z - c.z) === dz) return openPath(t, t.world, t.at, o) ? { to: o, blocked: false } : { to: -1, blocked: true }; } return { to: -1, blocked: false }; }
/** Ways you can go from here, for the arrows. */
export const ways = (t: Trip) => ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).filter(([x, z]) => step(t, x, z).to >= 0);
/** The stones to pass to get from one to another (never through a shut path). */
export function route(t: Trip, w: number, from: number, to: number): number[] { const prev = new Map<number, number>([[from, -1]]), q = [from]; while (q.length) { const c = q.shift()!; if (c === to) break; for (const [a, b] of MAPS[w].edges) { const o = a === c ? b : b === c ? a : -1; if (o >= 0 && !prev.has(o) && openPath(t, w, c, o)) { prev.set(o, c); q.push(o); } } } if (!prev.has(to)) return [to]; const out: number[] = []; for (let c = to; c !== from && c >= 0; c = prev.get(c)!) out.unshift(c); return out; }
export const worldDone = (t: Trip, w: number) => doneAt(t, WORLDS[w].first + 7);
export const starCount = (t: Trip) => t.stars.reduce((n, s) => n + (s & 1) + ((s >> 1) & 1) + ((s >> 2) & 1), 0);
/** After a bell. Finishing a world's castle again fills its huts again. */
export function finish(t: Trip, lv: number, seeds: number): Trip { const i = lv - 16; if (i < 0 || i > 15) return t; const castle = i % 8 === 7, w = i >> 3; return { ...t, done: t.done | (1 << i), stars: t.stars.map((s, k) => (k === i ? s | seeds : s)), ...(castle ? { used: t.used & ~(0xfff << (w * 12)), fill: t.fill + 1 } : {}) }; }
const hut = (t: Trip) => 1 << (t.world * 12 + t.at); export const hutUsed = (t: Trip, w = t.world, at = t.at) => !!(t.used & (1 << (w * 12 + at))); export const useHut = (t: Trip): Trip => ({ ...t, used: t.used | hut(t) });

/* ── the two huts ── */
export type Prize = "life" | "bean" | "chilli" | "wing" | "pebble" | "drops" | "magpie";
export interface Game { kind: "gift" | "pairs"; seed: number; /** each move is player * 100 + pot */ moves: number[] }
const shuffle = <T,>(l: T[], seed: number) => { let s = seed || 1; const r = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647, o = [...l]; for (let i = 0; i < 5; i++) r(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
export const pots = (g: Game): Prize[] => (g.kind === "gift" ? shuffle<Prize>(["bean", "chilli", "wing", "life", "pebble", "life"], g.seed) : shuffle<Prize>((["life", "life", "bean", "chilli", "wing", "pebble", "drops", "magpie"] as Prize[]).flatMap((p) => [p, p]), g.seed));
export interface Table { pots: Prize[]; /** who won each pot, or -1 */ won: number[]; /** face up but not matched yet */ up: number[]; /** the last two, when they did not match: shown for a moment */ miss: number[]; turn: number; prizes: [Prize[], Prize[]]; over: boolean; magpie: boolean }
/**
 * The pairs game: take turns, turn two pots over, keep what matches and go again. Two magpies end the game, but nobody
 * ever loses anything they have won. The gift hut is simpler: one pot each.
 */
export function table(g: Game, players: number): Table {
  const p = pots(g), t: Table = { pots: p, won: p.map(() => -1), up: [], miss: [], turn: 0, prizes: [[], []], over: false, magpie: false };
  for (const m of g.moves) { const who = Math.floor(m / 100), i = m % 100; if (!legal(t, g.kind, who, i)) continue; t.miss = []; if (g.kind === "gift") { t.won[i] = who; t.prizes[who as 0 | 1].push(p[i]); t.turn++; t.over = t.turn >= players; continue; }
    t.up.push(i); if (t.up.length < 2) continue; const [a, b] = t.up; t.up = []; if (p[a] !== p[b]) { t.miss = [a, b]; t.turn = (t.turn + 1) % players; continue; } t.won[a] = t.won[b] = who; if (p[a] === "magpie") { t.over = t.magpie = true; break; } t.prizes[who as 0 | 1].push(p[a]); if (t.won.filter((w) => w < 0).length <= 2) { t.over = true; break; } }
  return t;
}
export const legal = (t: Table, _kind: Game["kind"], who: number, i: number) => !t.over && who === t.turn && i >= 0 && i < t.pots.length && t.won[i] < 0 && !t.up.includes(i);
/** Two phones' idea of the same game: the longer one is newer. */
export const later = (a: Game | null, b: Game | null): Game | null => (!a ? b : !b ? a : a.seed !== b.seed ? (a.moves.length >= b.moves.length ? a : b) : b.moves.length > a.moves.length ? b : a);
/** What you walk away with. */
export function takeHome(l: Prize[], b: { lives: number; h: number; p: Power }): { lives: number; h: number; p: Power } { let { lives, h, p } = b; for (const q of l) { if (q === "life") lives = Math.min(99, lives + 1); else if (q === "bean") h = 2; else if (q !== "drops" && q !== "magpie") { h = 2; p = q; } } return { lives, h, p }; }
