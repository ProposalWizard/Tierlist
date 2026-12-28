/**
 * lib/mb/map.ts — the world you walk between places, and the two little games on it (Leo and Mikey, 26 Dec 2026).
 *
 * A map is stops joined by winding paths. Everybody walks wherever they like on the paths (roam.ts); a path opens when
 * the place at either end of it is finished. Only pure rules in here: the picture is mapview.ts, and online both phones
 * share `Trip` (duo.ts), which can only ever move forward, so it never gets confused.
 */
import { WORLDS } from "./worlds";
import type { Power } from "./sim";
export type Stone = "home" | "place" | "castle" | "gift" | "pairs" | "on";
export interface Node { x: number; z: number; kind: Stone; /** the place's number in LEVELS */ lv?: number; /** where its landmark stands, from the stop */ ox: number; oz: number; /** a little smaller, where there is little room */ os?: number }
/** From stop to stop; the third number is how far the path bows out to one side. */
export interface MapDef { nodes: Node[]; edges: [number, number, number][]; /** the stream (or the embers) the paths cross on bridges */ stream: [number, number][] }
/** The landmarks stand where they neither touch a path nor hide one from the camera (Mikey, 28 Dec 2026: "it's covering the pathway … and you can walk through it"): moved one? node tools/mb/cover.mjs says what is in the way. */
const N = (x: number, z: number, kind: Stone, lv: number | undefined, ox: number, oz: number, os = 1): Node => ({ x, z, kind, lv, ox, oz, os });
export const MAPS: MapDef[] = [
  { nodes: [N(0, 12, "home", undefined, -0.2, -4.8), N(10.5, 13.6, "place", 16, 4.6, -1.6), N(15, 3.8, "place", 17, 0.2, -5.6), N(4, 2.4, "gift", undefined, -0.2, -4.8), N(27, 5, "place", 18, -0.2, -4.4), N(30, 15.4, "place", 19, 5.5, -4.2), N(38.5, 4.6, "place", 20, 4.2, -2.4), N(42.5, 15.2, "place", 21, 3, -3.6), N(54, 13.4, "pairs", undefined, -0.2, -4.5), N(41, -7, "place", 22, 0.2, -4.5), N(27.5, -9, "castle", 23, 0, -6.2), N(11, -8.6, "on", undefined, -0.2, -4.4)],
    edges: [[0, 1, 1.6], [1, 2, -2], [2, 3, 1.5], [2, 4, -1.6], [4, 5, 1.6], [4, 6, 1.7], [5, 7, -1.7], [6, 7, 1.7], [7, 8, 1.6], [6, 9, -1.8], [9, 10, 1.5], [10, 11, -1.6]], stream: [[17, -34], [20.5, -20], [18.6, -10], [21.6, -2], [20.4, 6], [22.6, 14], [20, 22], [22, 40]] },
  { nodes: [N(0, 12, "home", undefined, -0.2, -4.4), N(9.6, 13.8, "place", 24, 0.2, -4.9), N(20, 12.6, "place", 25, -5.8, -4.4, 0.92), N(17.6, 2.4, "place", 26, -0.2, -4.8), N(33, 14.2, "place", 27, 5.5, -4.8, 0.85), N(32.6, 3, "place", 28, 4.2, -2.8), N(45, 12.6, "gift", undefined, -0.2, -4.8), N(6, 3.2, "pairs", undefined, -0.2, -4.5), N(33.4, -8, "place", 29, -0.2, -4.4), N(19.4, -9.4, "place", 30, -0.2, -4.4), N(5, -9, "castle", 31, 0, -7.6)],
    edges: [[0, 1, 1.5], [1, 2, -1.6], [2, 3, -1.6], [2, 4, 1.7], [3, 5, -1.6], [4, 5, 1.6], [4, 6, -1.6], [3, 7, 1.5], [5, 8, -1.6], [8, 9, 1.6], [9, 10, -1.5]], stream: [[24, -34], [27.6, -20], [25.4, -9], [27.4, 0], [25, 7], [26.4, 14], [28.4, 22], [26, 40]] },
];
/** One shared world: everything you and one friend have done together. */
/** The bag belongs to the whole team (Mikey, 28 Dec 2026: "items collected are joint for all characters"): `in` is how many were ever won of each, `out` how many were ever used, by which character, so two phones can always be put together without losing or doubling one. `got`: the last hut games already paid out. */
export interface Trip { in: Bag; out: number[]; got: number[]; /** places finished, one bit each (bit 0 = LEVELS[16]) */ done: number; /** seeds found: three bits for each of the sixteen */ stars: number[]; /** huts already visited, and how many times they have been filled again */ used: number; fill: number; /** story scenes seen, one bit each */ seen: number; world: number; at: number; /** goes up on every step, so the newest one wins */ n: number }
export const newTrip = (): Trip => ({ in: noBag(), out: Array(16).fill(0), got: [], done: 0, stars: Array(16).fill(0), used: 0, fill: 0, seen: 0, world: 0, at: 0, n: 0 });
const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
export function tidyTrip(o: unknown): Trip { const r = (o && typeof o === "object" ? o : {}) as Partial<Trip>, world = int(r.world, MAPS.length - 1); return { in: KEPT.reduce((b, k) => ({ ...b, [k]: int(r.in?.[k], 99999) }), noBag()), out: Array.from({ length: 16 }, (_, i) => int(Array.isArray(r.out) ? r.out[i] : 0, 99999)), got: Array.isArray(r.got) ? r.got.slice(-8).map((q) => int(q, 2e9)) : [], done: int(r.done, 0xffff), stars: newTrip().stars.map((_, i) => int(Array.isArray(r.stars) ? r.stars[i] : 0, 7)), used: int(r.used, 0xffffff), fill: int(r.fill, 1e6), seen: int(r.seen, 255), world, at: int(r.at, MAPS[world].nodes.length - 1), n: int(r.n, 1e9) }; }
/** Two phones' idea of the same world, put together. Nothing either has done is ever lost. */
export function join(a: Trip, b: Trip): Trip { const w = b.n > a.n ? b : a, f = b.fill === a.fill ? null : b.fill > a.fill ? b : a; return { in: KEPT.reduce((q, k) => ({ ...q, [k]: Math.max(a.in[k], b.in[k]) }), noBag()), out: a.out.map((v, i) => Math.max(v, b.out[i] ?? 0)), got: Array.from(new Set([...a.got, ...b.got])).sort((p, q) => p - q).slice(-8), done: a.done | b.done, stars: a.stars.map((s, i) => s | (b.stars[i] ?? 0)), used: f ? f.used : a.used | b.used, fill: Math.max(a.fill, b.fill), seen: a.seen | b.seen, world: w.world, at: w.at, n: w.n }; }
export const doneAt = (t: Trip, lv: number) => !!(t.done & (1 << (lv - 16)));
const through = (t: Trip, n: Node) => (n.lv === undefined ? n.kind === "home" || n.kind === "on" : doneAt(t, n.lv));
/** Can you walk this path? */
export const openPath = (t: Trip, w: number, a: number, b: number) => { const m = MAPS[w].nodes; return through(t, m[a]) || (through(t, m[b]) && m[b].kind !== "on"); };
/** The stops to pass to get from one to another (never through a shut path). */
export function route(t: Trip, w: number, from: number, to: number): number[] { const prev = new Map<number, number>([[from, -1]]), q = [from]; while (q.length) { const c = q.shift()!; if (c === to) break; for (const [a, b] of MAPS[w].edges) { const o = a === c ? b : b === c ? a : -1; if (o >= 0 && !prev.has(o) && openPath(t, w, c, o)) { prev.set(o, c); q.push(o); } } } if (!prev.has(to)) return [to]; const out: number[] = []; for (let c = to; c !== from && c >= 0; c = prev.get(c)!) out.unshift(c); return out; }
export const worldDone = (t: Trip, w: number) => doneAt(t, WORLDS[w].first + 7);
export const starCount = (t: Trip) => t.stars.reduce((n, s) => n + (s & 1) + ((s >> 1) & 1) + ((s >> 2) & 1), 0);
/** After a bell. Finishing a world's castle again fills its huts again. */
export function finish(t: Trip, lv: number, seeds: number): Trip { const i = lv - 16; if (i < 0 || i > 15) return t; const castle = i % 8 === 7, w = i >> 3; return { ...t, done: t.done | (1 << i), stars: t.stars.map((s, k) => (k === i ? s | seeds : s)), ...(castle ? { used: t.used & ~(0xfff << (w * 12)), fill: t.fill + 1 } : {}) }; }
const hut = (t: Trip) => 1 << (t.world * 12 + t.at); export const hutUsed = (t: Trip, w = t.world, at = t.at) => !!(t.used & (1 << (w * 12 + at))); export const useHut = (t: Trip): Trip => ({ ...t, used: t.used | hut(t) });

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
