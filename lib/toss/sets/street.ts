/** The Street's walls, ground and still things, built from street.json (tools/toss/street.py draws from the same file). */
import { type Collider, collider, frame, type Frame } from "../shapes";
import type { SurfaceId } from "../surfaces";
import { DASH_MAKERS } from "../toys/dash";
import { Bedroom, Pipe, STREET_MAKERS } from "../toys/street";
import { BIG_MAKERS } from "../toys/big";
import { axisMat, v3 } from "../vec";
import g from "./street.json";
import type { SetRules } from "./rules";

export const STREET = g;
const F = g.road.front, K = g.road.kerb, H = g.road.half, [C0, C1] = g.cross.z, T = g.terrace, W = g.wall, B = g.bedroom, FAR = T.z0 - T.n * T.w, WIDE = 14;
const ground = { x0: -WIDE, x1: WIDE, z0: FAR - 5, z1: g.yard.z + 0.4, at: (_x: number, z: number): SurfaceId => (z > W.z ? "slab" : "tarmac") };
const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, toy: string, part: string, surf: SurfaceId, f: Frame = frame()): Collider =>
  collider(f, { k: "box", c: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h: v3(Math.abs(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2) }, toy, part, surf);

let made: Collider[] | null = null;
function parts(): Collider[] {
  if (made) return made; const out: Collider[] = [], add = (...a: Parameters<typeof slab>) => out.push(slab(...a)), w = frame(), deep = T.deep, slope = Math.atan2(T.ridge - T.eaves, deep / 2 + 0.22), L = Math.hypot(T.ridge - T.eaves, deep / 2 + 0.22);
  // pavements
  for (const s of [-1, 1]) { add(Math.min(s * H, s * F), Math.max(s * H, s * F), -0.4, K, FAR - 5, C0, "pavement", "pavement", "pave"); add(Math.min(s * F, s * WIDE), Math.max(s * F, s * WIDE), -0.4, K, T.z0, C0, "pavement", "pavement", "pave"); }
  add(-WIDE, WIDE, -0.4, K, C1, W.z, "pavement", "pavement", "pave");
  // houses: a solid block each side with one bedroom let into it, and the roofs
  const back = F + deep, house = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => add(x0, x1, y0, y1, z0, z1, "house", "wall", "brick");
  house(-back, -F, 0, T.eaves, FAR, T.z0); house(F, back, 0, T.eaves, FAR, B.z[0]); house(F, back, 0, T.eaves, B.z[1], T.z0);
  const fl = B.y[0] - 0.75, ce = B.y[0] + 1.75, xb = F + B.deep, mid = (B.z[0] + B.z[1]) / 2; house(F, back, 0, fl, B.z[0], B.z[1]); house(F, F + 0.16, fl, B.y[0], B.z[0], B.z[1]); house(F, F + 0.16, B.y[1], T.eaves, B.z[0], B.z[1]); house(F + 0.16, back, ce, T.eaves, B.z[0], B.z[1]); house(xb, back, fl, ce, B.z[0], B.z[1]);
  add(F + 0.16, xb, fl + 0.02, fl + 0.55, B.z[0], B.z[0] + 0.5, "bedroom", "bed", "seat"); add(F - 0.14, F + 0.06, B.y[0] - 0.08, B.y[0], B.z[0] - 0.12, B.z[1] + 0.12, "house", "sill", "brick");
  for (const z of [B.z[0] - 0.01, B.z[1] + 0.01]) add(F - 0.6, F, B.y[0], B.y[1], z - 0.02, z + 0.02, "house", "casement", "glass"); void mid;
  for (const s of [-1, 1]) for (const d of [-1, 1]) out.push(collider(frame(v3(s * (F + deep / 2) + (d * (deep / 2 + 0.22)) / 2, (T.eaves + T.ridge) / 2 + 0.03, (FAR + T.z0) / 2), axisMat(v3(0, 0, 1), -d * slope)), { k: "box", c: v3(0, -0.1, 0), h: v3(L / 2, 0.1, (T.z0 - FAR) / 2) }, "roof", "roof", "slate"));
  // chimneys stand on every other party wall, front steps under every door (the same sums as street.py)
  for (const s of [-1, 1]) for (let i = 0; i < T.n; i++) { const n = s > 0 ? i : i + 9, e = n % 2 ? -1 : 1, zc = T.z0 - T.w * (i + 0.5), along = (x: number) => zc + s * x, cz = along((-e * T.w) / 2); add(s * (F + deep / 2) - 0.28, s * (F + deep / 2) + 0.28, T.ridge - 0.6, T.ridge + 1.17, cz - 0.5, cz + 0.5, "roof", "chimney", "brick"); if (s < 0 && !i) continue; const d = along(-1.31 * e); add(Math.min(s * (F - 0.29), s * F), Math.max(s * (F - 0.29), s * F), 0, K + 0.15, d - 0.61, d + 0.61, "house", "step", "slab"); }
  // your own yard, and its wall
  add(-WIDE, WIDE, 0, W.h + 0.07, W.z - W.t / 2, W.z + W.t / 2, "wall", "wall", "brick"); for (const x of g.yard.x) add(x - W.t / 2, x + W.t / 2, 0, W.h + 0.07, W.z, g.yard.z + 0.4, "yard", "wall", "brick"); add(-WIDE, WIDE, 0, 5, g.yard.z + 0.2, g.yard.z + 0.6, "yard", "back", "brick");
  for (const x of [-2.95, 2.95]) add(x - 0.18, x + 0.18, 0, W.h + 0.18, W.z - 0.18, W.z + 0.18, "wall", "wall", "brick");
  // lamp posts, the telegraph pole, dustbins, fruit outside the shop, cars asleep at the far end
  g.lamps.forEach(([x, z], i) => { const h = g.lamp.h + K; out.push(collider(w, { k: "rod", a: v3(x, 0, z), b: v3(x, h - 0.35, z), r: 0.055 }, `lamp${i}`, "post", "steel")); add(x - 0.18, x + 0.18, h - 0.33, h + 0.12, z - 0.18, z + 0.18, `lamp${i}`, "lantern", "glass"); add(x - 0.12, x + 0.12, h + 0.12, h + 0.32, z - 0.12, z + 0.12, `lamp${i}`, "lantern", "steel"); });
  out.push(collider(w, { k: "rod", a: v3(4.6, 0, -8.7), b: v3(4.6, 7.5, -8.7), r: 0.12 }, "pole", "pole", "bark")); for (const [x, z] of [[-4.55, -13.2], [4.5, -19.5]]) out.push(collider(w, { k: "rod", a: v3(x, 0.2, z), b: v3(x, 0.8, z), r: 0.3 }, "can", "can", "metal"));
  for (let k = 0; k < 3; k++) { const z = 3.3 + 0.28 - k * 0.72; add(-F + 0.27, -F + 0.73, 0, K + 0.72, z - 0.31, z + 0.31, "shop", "fruit", "wood"); } add(-F, -F + 0.62, 0, K + 0.68, 0.1, 0.7, "boxes", "boxes", "leaf");
  for (const [x, z] of [[2.25, -27], [-2.25, -33]]) add(x - 0.86, x + 0.86, 0, 1.35, z - 2.15, z + 2.15, "parked", "parked", "panel");
  return (made = out);
}
export const STREET_RULES: SetRules = {
  ground, parts, toys: { ...STREET_MAKERS, ...BIG_MAKERS, ...DASH_MAKERS },
  // if something down the pavement is waiting for the ball, the pipe sends it that way
  always: (l) => [new Bedroom(), new Pipe(l.toys.some((t) => t.kind === "ladder") ? v3(-0.75, 0.2, -5.4) : v3(-4.6, 0.5, 0))],
};
