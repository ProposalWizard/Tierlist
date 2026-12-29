/**
 * lib/mb/map.ts — the world you walk between places, and the two little games on it (Leo and Mikey, 26 Dec 2026).
 *
 * A map is stops joined by winding paths. Everybody walks wherever they like on the paths (roam.ts); a path opens when
 * the place at either end of it is finished. Only pure rules in here: the picture is mapview.ts, and online both phones
 * share `Trip` (duo.ts), which can only ever move forward, so it never gets confused.
 */
import { WORLDS } from "./worlds";
import type { Power } from "./sim";
export type Stone = "home" | "place" | "castle" | "gift" | "pairs" | "on" | /** a cloud that carries you to World 3 */ "cloud";
export interface Node { x: number; z: number; kind: Stone; /** the place's number in LEVELS */ lv?: number; /** where its landmark stands, from the stop */ ox: number; oz: number; /** a little smaller, where there is little room */ os?: number }
/** From stop to stop; the third number is how far the path bows out to one side. A fourth: a secret way, open once the second bell of that place has been rung. */
export interface MapDef { nodes: Node[]; edges: [number, number, number, number?][]; /** the stream (or the embers) the paths cross on bridges */ stream: [number, number][] }
/** The landmarks stand where they neither touch a path nor hide one from the camera (Mikey, 28 Dec 2026: "it's covering the pathway … and you can walk through it"): moved one? node tools/mb/cover.mjs says what is in the way. */
const N = (x: number, z: number, kind: Stone, lv: number | undefined, ox: number, oz: number, os = 1): Node => ({ x, z, kind, lv, ox, oz, os });
export const MAPS: MapDef[] = [
  { nodes: [N(0, 12, "home", undefined, -0.2, -4.8), N(10.5, 13.6, "place", 16, 4.6, -1.6), N(15, 3.8, "place", 17, 0.2, -5.6), N(4, 2.4, "gift", undefined, -0.2, -4.8), N(27, 5, "place", 18, -0.2, -4.4), N(30, 15.4, "place", 19, 5.5, -4.2), N(38.5, 4.6, "place", 20, 4.2, -2.4), N(42.5, 15.2, "place", 21, 3, -3.6), N(54, 13.4, "pairs", undefined, -0.2, -4.5), N(41, -7, "place", 22, 0.2, -4.5), N(27.5, -9, "castle", 23, 0, -6.2), N(11, -8.6, "on", undefined, -0.2, -4.4), /* only by the cloud over level 4 */ N(33, 26, "cloud", undefined, 4.6, -0.6)],
    edges: [[0, 1, 1.6], [1, 2, -2], [2, 3, 1.5], [2, 4, -1.6], [4, 5, 1.6], [4, 6, 1.7], [5, 7, -1.7], [6, 7, 1.7], [7, 8, 1.6], [6, 9, -1.8], [9, 10, 1.5], [10, 11, -1.6], /* the tunnel */ [4, 9, 1, 18], /* the cloud */ [5, 12, 1.2, 19]], stream: [[17, -34], [20.5, -20], [18.6, -10], [21.6, -2], [20.4, 6], [22.6, 14], [20, 22], [22, 40]] },
  { nodes: [N(0, 12, "home", undefined, -0.2, -4.4), N(9.6, 13.8, "place", 24, 0.2, -4.9), N(20, 12.6, "place", 25, -5.8, -4.4, 0.92), N(17.6, 2.4, "place", 26, -0.2, -4.8), N(33, 14.2, "place", 27, 5.5, -4.8, 0.85), N(32.6, 3, "place", 28, 4.2, -2.8), N(45, 12.6, "gift", undefined, -0.2, -4.8), N(6, 3.2, "pairs", undefined, -0.2, -4.5), N(33.4, -8, "place", 29, -0.2, -4.4), N(19.4, -9.4, "place", 30, -0.2, -4.4), N(5, -9, "castle", 31, 0, -7.6), N(-9, -3, "on", undefined, -0.2, -4.4)],
    edges: [[0, 1, 1.5], [1, 2, -1.6], [2, 3, -1.6], [2, 4, 1.7], [3, 5, -1.6], [4, 5, 1.6], [4, 6, -1.6], [3, 7, 1.5], [5, 8, -1.6], [8, 9, 1.6], [9, 10, -1.5], [10, 11, 1.4]], stream: [[24, -34], [27.6, -20], [25.4, -9], [27.4, 0], [25, 7], [26.4, 14], [28.4, 22], [26, 40]] },
  { nodes: [N(0, 10, "home", undefined, 0.0, -4.5), N(10, 13, "place", 32, -1.9, -4.6), N(21, 10, "place", 33, -4.8, -2.8), N(20, -2, "gift", undefined, 0.0, -4.5), N(32, 14.5, "place", 34, 4.9, 4.9), N(34, 2, "place", 35, 4.9, -4.9), N(46, 13, "place", 36, -3.3, -4.4), N(47, 0, "place", 37, 0.0, -4.5), N(58, 9, "pairs", undefined, 0.0, -4.5), N(35, -11, "place", 38, 0.0, -4.5), N(50, -13, "castle", 39, 0.0, -6.0), N(62, -7, "on", undefined, 0.0, -4.5)],
    edges: [[0, 1, 1.6], [1, 2, -1.8], [2, 3, 1.5], [2, 4, 1.6], [4, 5, 1.6], [4, 6, -1.7], [5, 7, 1.7], [6, 7, 1.6], [6, 8, -1.6], [5, 9, -1.6], [9, 10, 1.7], [10, 11, -1.6]], stream: [[26, -34], [27.5, -20], [26.6, -8], [28, 3], [26, 12], [27.4, 24], [26, 40]] },
  { nodes: [N(0, 14, "home", undefined, 0.0, -4.5), N(11, 15, "place", 40, 1.2, -4.3), N(22, 12.5, "place", 41, 3.9, -3.9), N(33, 15.5, "place", 42, 2.2, -5.0), N(44, 12.5, "gift", undefined, 0.0, -4.5), N(32, 3, "place", 43, -1.4, -5.3), N(19, 1, "place", 44, -1.2, -4.3), N(8, 3.5, "pairs", undefined, 0.0, -4.5), N(24, -11, "place", 45, 0.0, -4.5), N(38, -8, "place", 46, 0.0, -4.5), N(52, -8, "castle", 47, 0.0, -6.0), N(62, 1, "on", undefined, 0.6, -4.5)],
    edges: [[0, 1, -1.6], [1, 2, 1.7], [2, 3, -1.6], [3, 4, 1.6], [3, 5, -1.7], [5, 6, 1.7], [6, 7, -1.5], [6, 8, 1.6], [5, 9, 1.6], [8, 9, -1.6], [9, 10, 1.7], [10, 11, -1.6]], stream: [[46, -34], [44.5, -20], [45.8, -8], [43, 1], [40, 8], [39.6, 15], [38, 24], [38, 40]] },
  { nodes: [N(0, 3, "home", undefined, 0.0, -4.5), N(10, 8, "place", 48, -2.1, -5.1), N(20, 15, "place", 49, 0.0, -4.5), N(32, 16, "place", 50, -1.4, -5.3), N(43, 11, "place", 51, -3.3, -4.4), N(54, 15, "gift", undefined, 0.6, -4.5), N(21, 0, "place", 52, 0.0, -7.0), N(32, -7, "place", 53, 0.0, -4.5), N(10, -8, "pairs", undefined, 0.0, -4.5), N(44, -3, "place", 54, -1.4, -5.3), N(56, -9, "castle", 55, 0.0, -6.0), N(66, -1, "on", undefined, 1.9, -4.6)],
    edges: [[0, 1, 1.6], [1, 2, -1.7], [2, 3, 1.6], [3, 4, -1.7], [4, 5, 1.6], [1, 6, -1.7], [6, 8, 1.6], [6, 7, -1.6], [7, 9, 1.7], [4, 9, 1.6], [9, 10, -1.6], [10, 11, 1.6]], stream: [[26, -34], [27, -18], [25.6, -6], [27.6, 3], [25.8, 13], [27, 24], [26, 40]] },
  { nodes: [N(0, 12, "home", undefined, 0.0, -4.5), N(11, 15, "place", 56, -5.6, -4.3), N(11, 3, "place", 57, 0.0, -4.5), N(22, 10, "place", 58, 0.0, -4.5), N(34, 15, "place", 59, 5.2, -3.0), N(46, 16, "gift", undefined, 0.0, -4.5), N(34, 2, "place", 60, -1.3, -4.8), N(47, 4, "place", 61, 0.0, -4.5), N(22, -6, "pairs", undefined, 0.0, -4.5), N(38, -11, "place", 62, -0.6, -4.5), N(53, -12, "castle", 63, 0.0, -6.0), N(62, 0, "on", undefined, 2.5, -4.3)],
    edges: [[0, 1, 1.6], [1, 2, -1.6], [1, 3, 1.6], [2, 3, -1.6], [3, 4, -1.6], [4, 5, 1.6], [4, 6, 1.6], [6, 7, -1.6], [2, 8, 1.6], [6, 9, 1.7], [9, 10, -1.6], [10, 11, 1.6]], stream: [[27, -34], [29, -20], [27.6, -8], [28.6, 2], [27.4, 12], [29, 24], [28, 40]] },
  { nodes: [N(0, 14, "home", undefined, 0.0, -4.5), N(12, 15.5, "place", 64, 0.0, -5.0), N(24, 14, "place", 65, 0.0, -4.5), N(36, 15.5, "place", 66, -1.9, -4.6), N(48, 11, "place", 67, 5.1, -2.1), N(59, 15, "gift", undefined, 0.6, -4.5), N(47, -2, "place", 68, 0.0, -4.5), N(34, 3, "place", 69, 0.0, -5.0), N(21, 1, "place", 70, -0.6, -4.5), N(8, 3, "pairs", undefined, 0.0, -4.5), N(30, -13, "castle", 71, 0.0, -6.0), N(14, -12, "on", undefined, 0.0, -4.5)],
    edges: [[0, 1, 1.6], [1, 2, -1.7], [2, 3, 1.7], [3, 4, -1.7], [4, 5, 1.6], [4, 6, 1.6], [6, 7, -1.7], [7, 8, 1.7], [8, 9, -1.6], [8, 10, 1.7], [10, 11, -1.6]], stream: [[40, -34], [39, -18], [41, -6], [40, 3], [42, 12], [41, 24], [42, 40]] },
  { nodes: [N(0, -5, "home", undefined, 0.0, -4.5), N(11, -8, "place", 72, 0.0, -4.5), N(22, -2, "place", 73, 0.0, -4.5), N(18, 10, "place", 74, -2.5, -4.3), N(5, 9, "gift", undefined, 0.0, -4.5), N(30, 15, "place", 75, 0.0, -5.5), N(42, 13, "place", 76, -2.8, -4.8), N(54, 16, "pairs", undefined, 0.0, -4.5), N(44, 0, "place", 77, 1.2, -4.3), N(34, -10, "place", 78, 0.0, -4.5), N(50, -13, "castle", 79, 0.0, -6.0)],
    edges: [[0, 1, 1.6], [1, 2, -1.7], [2, 3, 1.7], [3, 4, -1.6], [3, 5, 1.7], [5, 6, -1.7], [6, 7, 1.6], [6, 8, 1.7], [8, 9, -1.7], [9, 10, 1.7]], stream: [[28, -34], [29, -18], [27.6, -6], [29.4, 3], [24.5, 11], [25, 24], [24, 40]] },
];
/** One shared world: everything you and one friend have done together. */
/** The bag belongs to the whole team (Mikey, 28 Dec 2026: "items collected are joint for all characters"): `in` is how many were ever won of each, `out` how many were ever used, by which character, so two phones can always be put together without losing or doubling one. `got`: the last hut games already paid out. */
export interface Trip { in: Bag; out: number[]; got: number[]; /** places finished in the first two worlds, one bit each (bit 0 = LEVELS[16]) */ done: number; /** seeds found: three bits for each place */ stars: number[]; /** second bells rung: one bit for each place, 32 in a number */ sly: number[]; /** huts already visited, and how many times they have been filled again */ used: number; fill: number; /** story scenes seen, one bit each */ seen: number; /** worlds 3 to 8: places finished, a byte each, and huts visited, twelve bits each */ more: number[]; huts: number[]; world: number; at: number; /** goes up on every step, so the newest one wins */ n: number }
export const newTrip = (): Trip => ({ in: noBag(), out: Array(16).fill(0), got: [], done: 0, stars: Array(WORLDS.length * 8).fill(0), sly: [0, 0], used: 0, fill: 0, seen: 0, more: Array(WORLDS.length - 2).fill(0), huts: Array(WORLDS.length - 2).fill(0), world: 0, at: 0, n: 0 });
const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
export function tidyTrip(o: unknown): Trip { const r = (o && typeof o === "object" ? o : {}) as Partial<Trip>, world = int(r.world, MAPS.length - 1); return { in: KEPT.reduce((b, k) => ({ ...b, [k]: int(r.in?.[k], 99999) }), noBag()), out: Array.from({ length: 16 }, (_, i) => int(Array.isArray(r.out) ? r.out[i] : 0, 99999)), got: Array.isArray(r.got) ? r.got.slice(-8).map((q) => int(q, 2e9)) : [], done: int(r.done, 0xffff), stars: newTrip().stars.map((_, i) => int(Array.isArray(r.stars) ? r.stars[i] : 0, 7)), sly: [0, 1].map((i) => int(Array.isArray(r.sly) ? r.sly[i] : 0, 0x7fffffff)), used: int(r.used, 0xffffff), fill: int(r.fill, 1e6), seen: int(r.seen, 0xffff), more: newTrip().more.map((_, i) => int(Array.isArray(r.more) ? r.more[i] : 0, 255)), huts: newTrip().huts.map((_, i) => int(Array.isArray(r.huts) ? r.huts[i] : 0, 0xfff)), world, at: int(r.at, MAPS[world].nodes.length - 1), n: int(r.n, 1e9) }; }
/** Two phones' idea of the same world, put together. Nothing either has done is ever lost. */
export function join(a: Trip, b: Trip): Trip { const w = b.n > a.n ? b : a, f = b.fill === a.fill ? null : b.fill > a.fill ? b : a; return { in: KEPT.reduce((q, k) => ({ ...q, [k]: Math.max(a.in[k], b.in[k]) }), noBag()), out: a.out.map((v, i) => Math.max(v, b.out[i] ?? 0)), got: Array.from(new Set([...a.got, ...b.got])).sort((p, q) => p - q).slice(-8), done: a.done | b.done, stars: a.stars.map((s, i) => s | (b.stars[i] ?? 0)), sly: (a.sly ?? [0, 0]).map((v, i) => v | (b.sly?.[i] ?? 0)), used: f ? f.used : a.used | b.used, fill: Math.max(a.fill, b.fill), seen: a.seen | b.seen, more: a.more.map((v, i) => v | b.more[i]), huts: a.huts.map((v, i) => (f ? f.huts[i] : v | b.huts[i])), world: w.world, at: w.at, n: w.n }; }
export const doneAt = (t: Trip, lv: number) => { const i = lv - 16; return i < 16 ? !!(t.done & (1 << i)) : !!((t.more[(i >> 3) - 2] ?? 0) & (1 << (i & 7))); };
/** Has the second bell of this place been rung? */ export const slyAt = (t: Trip, lv: number) => !!((t.sly?.[Math.floor((lv - 16) / 31)] ?? 0) & (1 << (lv - 16) % 31));
const through = (t: Trip, n: Node) => (n.lv === undefined ? n.kind === "home" || n.kind === "on" || n.kind === "cloud" : doneAt(t, n.lv));
/** Can you walk this path? */
export const openPath = (t: Trip, w: number, a: number, b: number) => { const m = MAPS[w].nodes, sec = MAPS[w].edges.find((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))?.[3]; if (sec !== undefined) return slyAt(t, sec); return through(t, m[a]) || (through(t, m[b]) && m[b].kind !== "on"); };
/** The stops to pass to get from one to another (never through a shut path). */
export function route(t: Trip, w: number, from: number, to: number): number[] { const prev = new Map<number, number>([[from, -1]]), q = [from]; while (q.length) { const c = q.shift()!; if (c === to) break; for (const [a, b] of MAPS[w].edges) { const o = a === c ? b : b === c ? a : -1; if (o >= 0 && !prev.has(o) && openPath(t, w, c, o)) { prev.set(o, c); q.push(o); } } } if (!prev.has(to)) return [to]; const out: number[] = []; for (let c = to; c !== from && c >= 0; c = prev.get(c)!) out.unshift(c); return out; }
export const worldDone = (t: Trip, w: number) => doneAt(t, WORLDS[w].first + 7);
export const starCount = (t: Trip) => t.stars.reduce((n, s) => n + (s & 1) + ((s >> 1) & 1) + ((s >> 2) & 1), 0);
/** Where "back" leads from the start of a world: the way you came, which may have been by cloud. */
export function goBack(t: Trip): { world: number; at: number } { const w = t.world - 1; if (w === 1 && !worldDone(t, 1) && slyAt(t, 19)) return { world: 0, at: MAPS[0].nodes.findIndex((n) => n.kind === "cloud") }; return { world: w, at: MAPS[w].nodes.findIndex((n) => n.kind === "on") }; }
/** After a bell. Finishing a world's castle again fills its huts again. */
export function finish(t: Trip, lv: number, seeds: number, sly = false): Trip {
  const i = lv - 16, w = i >> 3; if (i < 0 || w >= WORLDS.length) return t; const o = { ...t, stars: t.stars.map((s, k) => (k === i ? s | seeds : s)) };
  if (sly) o.sly = (t.sly ?? [0, 0]).map((v, k) => (k === Math.floor(i / 31) ? v | (1 << i % 31) : v)); if (w < 2) o.done |= 1 << i; else o.more = t.more.map((v, k) => (k === w - 2 ? v | (1 << (i & 7)) : v));
  if (i % 8 === 7) { o.fill++; if (w < 2) o.used &= ~(0xfff << (w * 12)); else o.huts = t.huts.map((v, k) => (k === w - 2 ? 0 : v)); } return o;
}
export const hutUsed = (t: Trip, w = t.world, at = t.at) => !!((w < 2 ? t.used >> (w * 12) : t.huts[w - 2]) & (1 << at));
export const useHut = (t: Trip): Trip => (t.world < 2 ? { ...t, used: t.used | (1 << (t.world * 12 + t.at)) } : { ...t, huts: t.huts.map((v, k) => (k === t.world - 2 ? v | (1 << t.at) : v)) });

/** The story to tell before the map: 0 the beginning, k the end of world k, the last one the end of it all. -1 = none. */
export function tale(t: Trip): number { if (!(t.seen & 1)) return 0; for (let k = 1; k <= WORLDS.length; k++) if (doneAt(t, WORLDS[k - 1].first + 7) && !(t.seen & (1 << k))) return k; return -1; }

/* ── the gate game, in both huts ── */
/**
 * Eighteen panels on a gate (Mikey, 27 Dec 2026). Smack one and it swings round and stays open. Two the same and the item is
 * yours. Four of them are signs of two different thieves, two each: open both signs of the SAME thief and it is over, with
 * nothing. There are no turns: anyone, any time. What is won goes into the team's bag.
 */
export type Prize = "life" | "bean" | "chilli" | "wing" | "pebble" | "magpie" | "beetle";
export const ITEMS = ["life", "bean", "chilli", "wing", "pebble"] as const, THIEVES = ["magpie", "beetle"] as const, PANELS = 18, LEAVE = 99;
export const isThief = (p: Prize) => p === "magpie" || p === "beetle";
export interface Game { kind: "gift" | "pairs"; seed: number; /** each move is count * 1000 + player * 100 + panel (or LEAVE): see `tap` */ moves: number[] }
const roll = (seed: number) => { let s = seed || 1; const r = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r(); return r; };
/** What is behind each panel: seven pairs of items, at most three pairs of one kind, and the two thieves twice. */
export function panels(g: Game): Prize[] {
  const r = roll(g.seed), n = ITEMS.map(() => 0), o: Prize[] = THIEVES.flatMap((p) => [p, p]); for (let k = 0; k < 7; k++) { let i = Math.floor(r() * ITEMS.length); while (n[i] >= 3) i = (i + 1) % ITEMS.length; n[i]++; o.push(ITEMS[i], ITEMS[i]); }
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o;
}
export interface Table { panels: Prize[]; open: boolean[]; /** the other half of a finished pair, or -1 */ mate: number[]; /** everything won so far, in order */ won: Prize[]; /** the thief that ended it */ lost: Prize | null; /** somebody walked out of the door */ left: boolean; over: boolean }
export function table(g: Game): Table {
  const p = panels(g), t: Table = { panels: p, open: p.map(() => false), mate: p.map(() => -1), won: [], lost: null, left: false, over: false };
  for (const m of g.moves) { const i = m % 100; if (t.over) break; if (i === LEAVE) { t.left = t.over = true; break; } if (!(i >= 0 && i < p.length) || t.open[i]) continue; t.open[i] = true; const j = p.findIndex((q, k) => k !== i && q === p[i] && t.open[k] && t.mate[k] < 0); if (j < 0) continue; t.mate[i] = j; t.mate[j] = i;
    if (isThief(p[i])) { t.lost = p[i]; t.won = []; t.over = true; } else { t.won.push(p[i]); if (t.won.length === 7) t.over = true; } }
  return t;
}
/** Player `who` smacks panel `i` (or leaves). */
export const tap = (g: Game, who: number, i: number): Game => ({ ...g, moves: tidyMoves([...g.moves, (g.moves.length ? Math.floor(g.moves[g.moves.length - 1] / 1000) + 1 : 0) * 1000 + who * 100 + i]) });
/** One order everybody agrees on, and each panel only once: two phones that smack at the same moment end up with the same gate. */
export function tidyMoves(l: number[]): number[] { const seen = new Set<number>(); return Array.from(new Set(l)).sort((a, b) => a - b).filter((m) => { const i = m % 100; if (seen.has(i)) return false; seen.add(i); return true; }); }
/** Two phones' idea of the same game, put together. */
export const later = (a: Game | null, b: Game | null): Game | null => (!a ? b : !b ? a : a.seed !== b.seed ? (a.moves.length >= b.moves.length ? a : b) : { ...a, moves: tidyMoves([...a.moves, ...b.moves]) });

/* ── the bag ── */
/** Things to wear, kept for when you want them: how many of each. */
export type Kept = "bean" | "chilli" | "wing" | "pebble";
export type Bag = Record<Kept, number>;
export const KEPT: Kept[] = ["bean", "chilli", "wing", "pebble"];
export const noBag = (): Bag => ({ bean: 0, chilli: 0, wing: 0, pebble: 0 });
/** What the team has now. */
export const bagOf = (t: Trip): Bag => KEPT.reduce((b, k, i) => ({ ...b, [k]: Math.max(0, Math.min(99, t.in[k] - t.out[i * 4] - t.out[i * 4 + 1] - t.out[i * 4 + 2] - t.out[i * 4 + 3])) }), noBag());
/** A hut game is over: what was won goes into the team's bag, once, however many phones say so. */
export function fillBag(t: Trip, l: Prize[], seed: number): Trip { if (t.got.includes(seed)) return t; const b = { ...t.in }; for (const q of l) if (q !== "life" && !isThief(q)) b[q as Kept]++; return { ...t, in: b, got: [...t.got, seed].sort((p, q) => p - q).slice(-8) }; }
/** One out of the bag, taken by hero `who`. */
export const spend = (t: Trip, k: Kept, who: number): Trip => ({ ...t, out: t.out.map((v, i) => (i === KEPT.indexOf(k) * 4 + who ? v + 1 : v)) });
/** Lives won at the hut: they count at once, for everybody who is there. */
export const livesIn = (l: Prize[]) => l.filter((q) => q === "life").length;
/** Put one on. A suit makes you big too, whatever you were (Mikey, 28 Dec 2026). Null when it would change nothing. */
export function putOn<T extends { h: number; p: Power }>(b: T, k: Kept): T | null { if (k === "bean" ? b.h > 1 : b.p === k) return null; return { ...b, h: 2, p: k === "bean" ? b.p : k }; }
