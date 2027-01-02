/**
 * The Stadium, built from stadium.json (tools/toss/stadium.py and components/toss/worlds/stadium draw from the same file).
 * Two tiers and a roof run round the pitch as one shape: everything is a distance `d` back from the front wall.
 */
import { type Collider, collider, frame } from "../shapes";
import type { SurfaceId } from "../surfaces";
import { STADIUM_MAKERS } from "../toys/stadium";
import { v3, yawMat } from "../vec";
import type { SetRules } from "./rules";
import g from "./stadium.json";

export const BOWL = g;
const F = g.front, L = g.lower, U = g.upper, B = g.boxes, R = g.roof, TN = g.tunnel;
/** How far back from the front wall a place is (below 0 = out on the grass). The corners are round. */
export function back(x: number, z: number): number { const a = Math.abs(x) - (F.x - F.r), b = Math.abs(z) - (F.z - F.r); return a > 0 && b > 0 ? Math.hypot(a, b) - F.r : Math.max(a, b) - F.r; }
/** How high you stand at that distance. */
export function stand(d: number): number { if (d < 0) return 0; if (d < L.n * L.deep) return F.h + (Math.floor(d / L.deep) + 0) * L.rise; if (d < B.d) return B.y0; if (d < g.back.d) return U.y + Math.floor((d - B.d) / U.deep) * U.rise; return g.back.y; }
const inTunnel = (x: number, y: number, z: number) => x < -F.x + 0.01 && x > -F.x - TN.deep && Math.abs(z - TN.z) < TN.w && y < TN.h;
/** The notch over the tunnel's mouth: no seats in front of it. */
const notch = (x: number, z: number) => x < 0 && Math.abs(z - TN.z) < TN.w && -F.x - x < 6.8;

let made: Collider[] | null = null;
function parts(): Collider[] {
  if (made) return made; const out: Collider[] = [], LX = F.x - F.r, LZ = F.z - F.r, SEG = 3;
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, toy: string, part: string, s: SurfaceId) => { if (x1 - x0 > 0.01 && z1 - z0 > 0.01) out.push(collider(frame(), { k: "box", c: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h: v3((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2) }, toy, part, s)); };
  /** One band of the bowl, from d0 to d1 back, all the way round. `cut`: holes in it: which side, from, to. */
  const band = (d0: number, d1: number, y0: number, y1: number, toy: string, part: string, s: SurfaceId, cut?: { side: "w" | "n"; a: number; b: number }) => {
    const e = F.x, f = F.z, spans = (side: string, l: number): [number, number][] => cut?.side === side ? [[-l, cut.a], [cut.b, l]] : [[-l, l]];
    for (const [a, b] of spans("w", LZ)) box(-e - d1, -e - d0, y0, y1, a, b, toy, part, s); box(e + d0, e + d1, y0, y1, -LZ, LZ, toy, part, s);
    for (const [a, b] of spans("n", LX)) box(a, b, y0, y1, -f - d1, -f - d0, toy, part, s); box(-LX, LX, y0, y1, f + d0, f + d1, toy, part, s);
    const rm = F.r + (d0 + d1) / 2, half = Math.tan(Math.PI / 4 / SEG) * (F.r + d1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < SEG; i++) { const a = ((i + 0.5) / SEG) * (Math.PI / 2), cx = Math.cos(a) * sx, cz = Math.sin(a) * sz; out.push(collider(frame(v3(LX * sx + cx * rm, (y0 + y1) / 2, LZ * sz + cz * rm), yawMat(Math.atan2(cx, cz))), { k: "box", c: v3(), h: v3(half, (y1 - y0) / 2, (d1 - d0) / 2) }, toy, part, s)); }
  };
  const gap = { side: "w" as const, a: TN.z - TN.w, b: TN.z + TN.w };
  band(-0.16, 0, 0, F.h + 0.75, "wall", "wall", "panel", gap);
  for (let i = 0; i < L.n; i++) { const y = F.h + i * L.rise, d = i * L.deep; band(d, d + L.deep, y - 1.3, y, "stand", "row", "seat", y - 1.3 < TN.h ? gap : undefined); }
  band(B.d, B.d + 0.5, B.y0 - 0.5, B.y1, "stand", "boxes", "panel", { side: "n", a: -g.lodge.w, b: g.lodge.w });
  for (const s of [-1, 1]) box(Math.min(s * g.lodge.w, s * 27), Math.max(s * g.lodge.w, s * 27), B.y0, B.y1, -F.z - B.d - 0.5, -F.z - B.d, "stand", "boxes", "panel");
  for (let i = 0; i < U.n; i++) { const y = U.y + i * U.rise, d = B.d + i * U.deep; band(d, d + U.deep, y - 0.9, y, "stand", "row", "seat"); }
  band(g.back.d, g.back.d + 0.5, U.y + 6, g.back.y, "stand", "back", "panel"); band(R.d0, R.d1, R.y0, R.y1, "roof", "roof", "panel");
  // the tunnel: two walls, a back and a lid
  box(-F.x - TN.deep, -F.x, 0, TN.h, -TN.w - 0.4, -TN.w, "tunnel", "wall", "brick"); box(-F.x - TN.deep, -F.x, 0, TN.h, TN.w, TN.w + 0.4, "tunnel", "wall", "brick"); box(-F.x - TN.deep - 0.4, -F.x - TN.deep, 0, TN.h, -TN.w, TN.w, "tunnel", "wall", "brick"); box(-F.x - TN.deep, -F.x - 1.2, TN.h, TN.h + 0.5, -TN.w - 0.4, TN.w + 0.4, "tunnel", "lid", "panel");
  // the screen stands on the roof
  { const q = g.screen, [x, y, z] = q.at; box(x - q.w, x + q.w, y - q.h, y + q.h, z - q.t, z, "screen", "glass", "panel"); for (const s of [-1, 1]) box(x + s * 7 - 0.3, x + s * 7 + 0.3, R.y1 - 0.2, y - q.h, z - q.t - 0.3, z - 0.1, "screen", "leg", "steel"); }
  // the boards round the grass: behind the goals and down the far side
  { const q = g.boards, x = g.pitch.x + q.gap, z = g.pitch.z + q.gap + 0.6; for (const s of [-1, 1]) for (const e of [-1, 1]) box(e > 0 ? 5.2 : -30, e > 0 ? 30 : -5.2, 0, q.h, s * z - q.t / 2, s * z + q.t / 2, "boards", "board", "panel"); box(x - q.t / 2, x + q.t / 2, 0, q.h, -46, 46, "boards", "board", "panel"); }
  return (made = out);
}
const solid = (x: number, y: number, z: number, m: number) => {
  if (inTunnel(x, y, z)) return false; const d = back(x, z); if (d > R.d0 - m && d < R.d1 + m && y > R.y0 - m && y < R.y1 + m) return true;
  if (d + m < 0) return false; if (d > 46) return false; if (notch(x, z) && y > TN.h - 1) return false; if (z < 0 && Math.abs(x) < g.lodge.w - m && y > g.lodge.y0 + m && y < g.lodge.y1 - m && d > B.d - 1 && d < B.d + g.lodge.deep) return false; return y < stand(d + m) + m && (d < g.back.d + 0.5 + m || y < g.back.y);
};
export const STADIUM_RULES: SetRules = {
  ground: { x0: -76, x1: 76, z0: -96, z1: 96, at: (x, z) => (back(x, z) < 0 ? "grass" : "slab") }, parts, toys: STADIUM_MAKERS,
  room: (p) => p.y > 0.3 && !solid(p.x, p.y, p.z, 0.35), blocks: (x, y, z) => solid(x, y, z, -0.05),
};
