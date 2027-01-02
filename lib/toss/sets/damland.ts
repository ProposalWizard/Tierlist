/** Where the land, the lake, the river and the arch of the Dam are: used by its rules, its toys and its picture. */
import { clamp, DEG } from "../vec";
import g from "./dam.json";

const A = g.arch, line = (t: number[][], a: number) => { let i = 0; while (i < t.length - 2 && a > t[i + 1][0]) i++; const [p, q] = [t[i], t[i + 1]], k = clamp((a - p[0]) / (q[0] - p[0]), 0, 1); return p[1] + (q[1] - p[1]) * k; };
/** A place on the arch: `deg` from the middle (+ = right), `r` from its centre. */
export const onArch = (deg: number, r = A.r): [number, number] => [Math.sin(deg * DEG) * r, A.z + Math.cos(deg * DEG) * r];
/** How far from the arch's centre its valley side is, at a height. */
export const face = (y: number) => A.down + (A.base - A.down) * clamp((A.crest - y) / (A.crest - A.foot), 0, 1);
export const out = (x: number, z: number) => (z < A.z ? 0 : Math.hypot(x, z - A.z));
/** Half the width of the water in the valley. */
export const river = (z: number) => { const [a, b] = g.river.pool, k = clamp((a - z) / 9, 0, 1) * clamp((z - b) / 22, 0, 1); return g.river.w + (g.river.wide - g.river.w) * k * k * (3 - 2 * k); };
const ease = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
/** How far the lake goes to the side, and how the rock comes forward and steps back. tools/toss/dam.py has the same lines. */
const shore = (s: number, z: number) => g.lake.shore + (6 * Math.sin(0.043 * z + s) + 3 * Math.sin(0.11 * z + 2 * s)) * ease(20, 60, z);
const warp = (a: number, s: number, x: number, z: number) => (3.2 * Math.sin(0.071 * z + 1.3 * s) + 1.9 * Math.sin(0.173 * z + 2.1 * s + 0.9) + 0.9 * Math.sin(0.41 * z + 0.13 * x)) * ease(32, 52, a);
/** Cut and filled so that something flat can stand here: never further from `y` than `k` a metre away from it. */
const flat = (v: number, y: number, d: number, k: number) => clamp(v, y - k * d, y + k * d);
/** The ground without its water. */
export function land(x: number, z: number): number {
  const a = Math.abs(x), s = Math.sign(x), r = out(x, z), side = () => line(g.side, a + warp(a, s, x, z));
  if (r > A.up) { const l = Math.max(line(g.bank, a - shore(s, z)), a > 76 ? side() - 1.2 * (r - A.up) : -99), k = 1 - ease(-119, -72, z); return k > 0 ? l + (side() - l) * k : l; } // behind the ridge the two hillsides become one
  let v = side() + 1.1 * Math.sin(0.31 * x + 0.2 * z) * Math.sin(0.23 * z - 0.17 * x) * ease(36, 54, a); if (a < 34) return v;
  const F = g.flume, c = Math.sin(F.yaw * DEG), n = -Math.cos(F.yaw * DEG), dx = x - F.at[0], dz = z - F.at[2], t = dx * c + dz * n, q = Math.abs(-dx * n + dz * c), e = Math.max(0, q - F.w - 0.9, -3 - t, t - 56); if (e < 22) v = flat(v, line(F.line, clamp(t, 0, 56)) - 1.7, e, 1.5);
  for (const l of g.ledge) { const d = Math.max(0, Math.abs(x - l.x) - l.w, Math.abs(z - l.z) - l.d); if (d < 20) v = flat(v, l.y - 1.3, d, 1.7); }
  { const T = g.stand, d = Math.max(0, Math.hypot(x - T[0], z - T[2]) - T[3]); if (d < 20) v = flat(v, T[1], d, 1.4); } { const p = g.power, d = Math.max(0, Math.abs(x - p.x) - p.w, Math.abs(z - p.z) - p.d); v = Math.min(v, p.y - 4 + 2.6 * d); }
  return v;
}
/** The water's height here, or null where there is none. */
export function water(x: number, z: number): number | null { if (out(x, z) > A.up - 1) return Math.abs(x) < 76 || land(x, z) < g.lake.y ? g.lake.y : null; return Math.abs(x) < river(z) ? g.river.y : null; }
