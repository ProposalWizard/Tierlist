/**
 * The Dam, built from dam.json (tools/toss/dam.py and components/toss/worlds/dam draw from the same file).
 * y = 0 is the road along the top. The lake is behind it (+z), the valley floor 82 m below in front (-z). The wall is an
 * arch, so most of it is said as an angle from the middle and a distance from the arch's own centre.
 */
import { type Collider, collider, frame } from "../shapes";
import type { SurfaceId } from "../surfaces";
import { DAM_MAKERS, Flume, Lake } from "../toys/dam";
import { axisMat, clamp, DEG, matMul, v3, yawMat } from "../vec";
import { face, land, onArch, out, water } from "./damland";
import type { SetRules } from "./rules";
import g from "./dam.json";


const A = g.arch;
const height = (x: number, z: number) => { const w = water(x, z); return w === null ? land(x, z) : w - g.float; };
const inHatch = (x: number, y: number, z: number, m = 0) => { const [hx, hz, w, d, deep] = g.power.hatch; return Math.abs(x - hx) < w - m && Math.abs(z - hz) < d - m && y > g.power.y - deep; };

let made: Collider[] | null = null;
function parts(): Collider[] {
  if (made) return made; const all: Collider[] = [], N = 21;
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, toy: string, part: string, s: SurfaceId) => all.push(collider(frame(), { k: "box", c: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h: v3((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2) }, toy, part, s));
  /** A piece of the arch between two distances, all the way along or only some of it. */
  const bend = (r0: number, r1: number, y0: number, y1: number, toy: string, part: string, s: SurfaceId, a0 = -A.half, a1 = A.half, n = N) => { const d = (a1 - a0) / n; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * d, rm = (r0 + r1) / 2, [x, z] = onArch(a, rm); all.push(collider(frame(v3(x, (y0 + y1) / 2, z), yawMat(a * DEG)), { k: "box", c: v3(), h: v3(Math.tan((d / 2) * DEG) * r1 + 0.02, (y1 - y0) / 2, (r1 - r0) / 2) }, toy, part, s)); } };
  bend(A.down, A.up, -A.deep, 0, "crest", "road", "tarmac"); 
  for (let y = -A.deep; y > A.foot; y -= 8) bend(face(y - 4), A.up - 1, Math.max(A.foot, y - 8), y, "dam", "wall", "slab");
  // the kerbs and the rails; on the valley side they have gates, standing open
  bend(A.up - 0.45, A.up, 0, 1.0, "crest", "parapet", "slab"); { const e = [-A.half, ...g.rail.gaps.flat(), A.half]; for (let i = 0; i < e.length; i += 2) { const n = Math.ceil((e[i + 1] - e[i]) / 4); bend(A.down, A.down + 0.35, 0, g.rail.kerb, "crest", "kerb", "slab", e[i], e[i + 1], n); for (const h of [0.72, g.rail.h]) for (let k = 0; k < n; k++) { const d = (e[i + 1] - e[i]) / n, p = onArch(e[i] + k * d, A.down + 0.17), q = onArch(e[i] + (k + 1) * d, A.down + 0.17); all.push(collider(frame(), { k: "rod", a: v3(p[0], h, p[1]), b: v3(q[0], h, q[1]), r: 0.03 }, "crest", "rail", "steel")); } } }
  { // the gate tower in the middle, with the road going through it, and the board sticking out over the drop
    const t = g.tower, x0 = t.x - t.w, x1 = t.x + t.w, z0 = t.z - t.d, z1 = t.z + t.d; box(x0, x1, 0, t.y, z1 - 1.4, z1, "tower", "wall", "slab"); box(x0, x1, 0, t.y, z0, z0 + 1.4, "tower", "wall", "slab"); box(x0, x1, t.high, t.y, z0 + 1.4, z1 - 1.4, "tower", "wall", "slab");
    for (const [a, b, c, d] of [[x0, x0 + t.wall, z0, z1], [x1 - t.wall, x1, z0, z1], [x0, x1, z1 - t.wall, z1], [x0, -g.board.w - 0.2, z0, z0 + t.wall], [g.board.w + 0.2, x1, z0, z0 + t.wall]]) box(a, b, t.y, t.y + t.lip, c, d, "tower", "lip", "slab");
    box(-g.board.w, g.board.w, g.board.y - g.board.t, g.board.y, g.board.z1, g.board.z0 + 1.2, "board", "board", "wood");
  }
  { const j = g.jetty; box(j.x - j.w, j.x + j.w, j.y - 0.35, j.y, j.z0, j.z1, "jetty", "deck", "deck"); }
  { // the power station: a roof with one hatch open
    const p = g.power, [hx, hz, hw, hd, deep] = p.hatch, x0 = p.x - p.w, x1 = p.x + p.w, z0 = p.z - p.d, z1 = p.z + p.d; for (const [a, b, c, d] of [[x0, hx - hw, z0, z1], [hx + hw, x1, z0, z1], [hx - hw, hx + hw, z0, hz - hd], [hx - hw, hx + hw, hz + hd, z1]]) box(a, b, -81, p.y, c, d, "station", "roof", "deck"); box(hx - hw, hx + hw, p.y - deep - 1, p.y - deep, hz - hd, hz + hd, "station", "hall", "seat");
  }
  for (const l of g.ledge) box(l.x - l.w, l.x + l.w, l.y - 1.2, l.y, l.z - l.d, l.z + l.d, "ledge", "ledge", "slab");
  { const p = g.pad; box(p.x - p.w, p.x + p.w, -82.5, p.y, p.z - p.d, p.z + p.d, "pad", "pad", "slab"); }
  { const i = g.isle; all.push(collider(frame(v3(i.x, 0, i.z)), { k: "turned", pts: [0, i.y - 0.3, i.r - 0.3, i.y - 0.3, i.r - 0.3, -83], th: 0.3 }, "isle", "isle", "slab")); }
  { // the flume: a floor in straight pieces between two walls
    const f = g.flume, Y = yawMat(-f.yaw * DEG); for (let i = 0; i + 1 < f.line.length; i++) { const [s0, y0] = f.line[i], [s1, y1] = f.line[i + 1], L = Math.hypot(s1 - s0, y1 - y0), tip = Math.atan2(y1 - y0, s1 - s0), m = matMul(Y, axisMat(v3(1, 0, 0), tip)), sm = (s0 + s1) / 2, p = v3(f.at[0] + Math.sin(f.yaw * DEG) * sm, (y0 + y1) / 2, f.at[2] - Math.cos(f.yaw * DEG) * sm), fr = frame(p, m); all.push(collider(fr, { k: "box", c: v3(0, -0.5, 0), h: v3(f.w, 0.5, L / 2 + 0.05) }, "flume", "floor", "slab")); for (const e of [-1, 1]) all.push(collider(fr, { k: "box", c: v3(e * (f.w + 0.3), f.side / 2 - 0.5, 0), h: v3(0.3, f.side / 2 + 0.5, L / 2 + 0.3) }, "flume", "wall", "slab")); }
  }
  return (made = all);
}
/** Is this spot inside something big? `m`: how much room to leave round it. */
const solid = (x: number, y: number, z: number, m: number) => {
  const r = out(x, z), t = g.tower; if (Math.abs(x) < 82 && r > face(y) - m && r < A.up + m && y < m) return true;
  if (Math.abs(x - t.x) < t.w + m && Math.abs(z - t.z) < t.d + m && y < t.y + m && !(y < t.high - m && Math.abs(z - t.z) < t.d - 1.4 - m)) return true;
  const p = g.power; if (Math.abs(x - p.x) < p.w + m && Math.abs(z - p.z) < p.d + m && y < p.y + m && !inHatch(x, y, z, m)) return true;
  return y < height(x, z) + m;
};
export const DAM_RULES: SetRules = {
  ground: { x0: -130, x1: 130, z0: -262, z1: 152, deep: 90, at: (x, z) => (water(x, z) !== null ? "water" : "soil"), hill: (x, z, o, y = -999) => { o.h = inHatch(x, 0, z) ? -81 : height(x, z); if (y > o.h + 1) { o.x = o.z = 0; return o; } const e = 0.25; o.x = clamp((height(x + e, z) - height(x - e, z)) / (2 * e), -2, 2); o.z = clamp((height(x, z + e) - height(x, z - e)) / (2 * e), -2, 2); if (water(x, z) !== null) o.x = o.z = 0; return o; } },
  parts, toys: DAM_MAKERS, always: () => [new Lake(), new Flume()],
  room: (p) => !solid(p.x, p.y, p.z, 0.4), blocks: (x, y, z) => solid(x, y, z, -0.08),
};
