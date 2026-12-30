/**
 * WHAT GROWS BY ITSELF. Footpaths between buildings, and trees and flags on the grounds you visit.
 * Only for the eye: the rules never see any of it, and nobody has to place it.
 */
import { FOOT, LAND, type BuildingId, type ClearId } from "./data";
import type { Kind, Thing } from "./view-api";

interface Box { x0: number; y0: number; x1: number; y1: number }
interface Put { type: BuildingId | ClearId; x: number; y: number }
const NO_PATH = new Set<string>(["cannon", "sprinkler", "floodlight", "keeper", "wall", "hut", "statue"]), WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const some = (n: number) => { const h = Math.sin(n * 91.7 + 4.3) * 24634.6345; return h - Math.floor(h); };

/** Squares of footpath: from the stadium to every building people go to, sharing the way where they can, and out to the town. */
export function paths(all: Put[], open: Box): [number, number][] {
  const full = new Uint8Array(LAND * LAND), road = new Set<number>(), home = all.find((b) => b.type === "stadium"); if (!home) return [];
  const wall = new Set(all.filter((b) => b.type === "wall").map((b) => b.y * LAND + b.x)); // a path would sooner find the gap, but goes under a wall that has none
  for (const b of all) if (b.type !== "wall") for (let y = b.y; y < b.y + FOOT[b.type][1]; y++) for (let x = b.x; x < b.x + FOOT[b.type][0]; x++) full[y * LAND + x] = 1;
  const fine = (x: number, y: number) => x >= open.x0 && y >= open.y0 && x < open.x1 && y < open.y1 && !full[y * LAND + x];
  /** The squares along the two sides that face you, where the doors are. */
  const doors = (b: Put) => { const [w, h] = FOOT[b.type], out: number[] = []; for (let i = 0; i < w; i++) if (fine(b.x + i, b.y + h)) out.push((b.y + h) * LAND + b.x + i); for (let i = 0; i < h; i++) if (fine(b.x + w, b.y + i)) out.push((b.y + i) * LAND + b.x + w); return out; };
  /** Shortest way from any of `from` to any of `to`; walking on a path that is there already is nearly free, and corners cost. */
  const way = (from: number[], to: Set<number>) => {
    const cost = new Float32Array(LAND * LAND * 4).fill(Infinity), back = new Int32Array(LAND * LAND * 4).fill(-1), queue: number[][] = []; const add = (k: number, c: number, b: number) => { if (c >= cost[k]) return; cost[k] = c; back[k] = b; const q = Math.round(c * 4); (queue[q] ??= []).push(k); };
    for (const s of from) for (let d = 0; d < 4; d++) add(s * 4 + d, 0, -1);
    for (let q = 0; q < queue.length; q++) for (let i = 0; i < (queue[q]?.length ?? 0); i++) { const k = queue[q][i]; if (Math.round(cost[k] * 4) !== q) continue; const s = k >> 2; if (to.has(s)) { for (let j = k; j >= 0; j = back[j]) road.add(j >> 2); return; } const x = s % LAND, y = (s - x) / LAND; for (let d = 0; d < 4; d++) { const i2 = x + WAYS[d][0], j2 = y + WAYS[d][1]; if (fine(i2, j2)) { const n = j2 * LAND + i2; add(n * 4 + d, cost[k] + (road.has(n) ? 0.25 : 1) + (d === (k & 3) ? 0 : 0.75) + (wall.has(n) ? 9 : 0), k); } } }
  };
  const [w, h] = FOOT.stadium, mid = [home.x + w / 2, home.y + h / 2], seen = all.filter((b) => b.type in FOOT && b !== home && !NO_PATH.has(b.type) && FOOT[b.type][0] > 2 && b.type !== "allotment").sort((a, b) => Math.hypot(a.x - mid[0], a.y - mid[1]) - Math.hypot(b.x - mid[0], b.y - mid[1]));
  const out = new Set<number>(); for (let i = open.x0; i < open.x1; i++) if (fine(i, open.y1 - 1)) out.add((open.y1 - 1) * LAND + i); const start = doors(home); if (!start.length || !out.size) return []; way(start, out);
  for (const b of seen) { const d = new Set(doors(b)); if (d.size) way(road.size ? Array.from(road) : start, d); }
  return Array.from(road).filter((k) => !wall.has(k)).map((k) => [k % LAND, Math.floor(k / LAND)] as [number, number]);
}
const tile = (kind: Kind, x: number, y: number, id: string): Thing => ({ id, kind, level: 1, x, y, w: FOOT[kind][0], h: FOOT[kind][1] });
let last = "", kept: Thing[] = [];
/** The same, as things to draw. Asked for again only when something has moved. */
export function footpaths(all: Put[], open: Box): Thing[] { const key = JSON.stringify([open, all.map((b) => [b.type, b.x, b.y])]); if (key !== last) { last = key; kept = paths(all, open).map(([x, y]) => tile("road", x, y, `path${x},${y}`)); } return kept; }

/** Trees along the back fence and in the corners, flags by the path. The number is the club's own, so a ground always looks the same. */
export function greenery(all: Put[], roads: Thing[], open: Box, seed: number): Thing[] {
  const full = new Set<number>(), out: Thing[] = [], fill = (x0: number, y0: number, w: number, h: number, by = 0) => { for (let y = y0 - by; y < y0 + h + by; y++) for (let x = x0 - by; x < x0 + w + by; x++) full.add(y * 100 + x); }; for (const b of all) fill(b.x, b.y, FOOT[b.type][0], FOOT[b.type][1], 1); for (const r of roads) fill(r.x, r.y, 1, 1);
  const lay = (kind: Kind, x: number, y: number) => { const [w, h] = FOOT[kind]; if (x < open.x0 || y < open.y0 || x + w > open.x1 || y + h > open.y1) return; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (full.has(j * 100 + i)) return; fill(x, y, w, h); out.push(tile(kind, x, y, `green${out.length}`)); };
  const size = open.x1 - open.x0; for (let i = 0; i < 260 && out.length < 34; i++) { const x = open.x0 + Math.floor(some(seed * 31 + i) * size), y = open.y0 + Math.floor(some(seed * 47 + i + 500) * size), back = Math.min(x - open.x0, y - open.y0), side = Math.min(back, open.x1 - x, open.y1 - y); if (some(seed + i * 3) < (back < 3 ? 0.9 : side < 3 ? 0.5 : 0.12)) lay(some(seed * 3 + i) < 0.6 ? "tree" : "bush", x, y); }
  for (let i = 0, n = 0; i < roads.length && n < 8; i += 5) { const r = roads[i], had = out.length; lay("flag", r.x + 1, r.y); if (out.length > had) n++; } return out;
}
