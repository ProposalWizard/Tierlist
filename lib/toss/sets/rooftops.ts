/** The Rooftops' walls and roofs, built from rooftops.json (tools/toss/rooftops.py draws from the same file). There is no ground: miss a roof and the ball is gone. */
import { type Collider, collider, frame } from "../shapes";
import type { SurfaceId } from "../surfaces";
import { ROOF_MAKERS } from "../toys/rooftops";
import { v3 } from "../vec";
import g from "./rooftops.json";
import type { SetRules } from "./rules";

export const ROOFS = g;
const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, toy: string, part: string, surf: SurfaceId): Collider =>
  collider(frame(), { k: "box", c: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h: v3(Math.abs(x1 - x0) / 2, (y1 - y0) / 2, Math.abs(z1 - z0) / 2) }, toy, part, surf);
/** What each roof is laid with. */
const LAID: Record<string, SurfaceId> = { a: "felt", b: "felt", c: "slab", d: "slate", s: "slab", t: "slab", e: "felt" };

let made: Collider[] | null = null;
function parts(): Collider[] {
  if (made) return made; const out: Collider[] = [], add = (...a: Parameters<typeof slab>) => out.push(slab(...a)), { h, t } = g.parapet, S = g.skylight;
  for (const [id, r] of Object.entries(g.roofs)) {
    const [x0, x1] = r.x, [z0, z1] = r.z, top = r.y, low = g.street, roof = (a: number, b: number, c: number, d: number) => add(a, b, low, top, c, d, `roof-${id}`, "roof", LAID[id]);
    if (id === "b") { roof(x0, S.x - S.w, z0, z1); roof(S.x + S.w, x1, z0, z1); roof(S.x - S.w, S.x + S.w, z0, S.z - S.d); roof(S.x - S.w, S.x + S.w, S.z + S.d, z1); } else roof(x0, x1, z0, z1);
    for (const [a, b, c, d] of [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0 + t, z1 - t], [x1 - t, x1, z0 + t, z1 - t]]) add(a, b, top, top + h, c, d, "parapet", "parapet", "brick");
  }
  { const y = g.roofs.b.y, c = S.curb, k = 0.09; for (const [a, b, d, e] of [[S.x - S.w - k, S.x - S.w, S.z - S.d - k, S.z + S.d + k], [S.x + S.w, S.x + S.w + k, S.z - S.d - k, S.z + S.d + k], [S.x - S.w, S.x + S.w, S.z - S.d - k, S.z - S.d], [S.x - S.w, S.x + S.w, S.z + S.d, S.z + S.d + k]]) add(a, b, y, y + c, d, e, "curb", "curb", "metal"); add(S.x - S.w, S.x + S.w, y - S.deep - 0.4, y - S.deep, S.z - S.d, S.z + S.d, "bed", "bed", "leaf"); }
  for (const { kind, at: [x, y, z], size: [w, hh, d] } of g.things) add(x - w / 2, x + w / 2, y, y + hh, z - d / 2, z + d / 2, kind, kind, kind === "stack" || kind === "hut" ? "brick" : "metal");
  { const [x, y, z] = g.switch.at, r = g.switch.r; out.push(collider(frame(v3(x, y, z)), { k: "rod", a: v3(0, 0, 0), b: v3(0, 0, 0.01), r: 0.16 }, "button", "button", "plastic"), slab(x - r, x + r, y - r, y + r, z, z + 0.08, "button", "plate", "steel")); }
  { const { at: [x, y, z], r, leg, h: hh } = g.tank; out.push(collider(frame(v3(x, 0, z)), { k: "rod", a: v3(0, y + leg + 0.4, 0), b: v3(0, y + leg + hh - 0.4, 0), r }, "tank", "tank", "wood")); }
  return (made = out);
}
const inside = (x: number, y: number, z: number, m: number) => Object.values(g.roofs).some((r) => x > r.x[0] - m && x < r.x[1] + m && z > r.z[0] - m && z < r.z[1] + m && y < r.y + m);
export const ROOF_RULES: SetRules = {
  ground: { x0: -34, x1: 34, z0: -82, z1: 16, at: () => "felt", none: true, deep: 14.5 }, parts, toys: ROOF_MAKERS,
  room: (p) => !inside(p.x, p.y, p.z, 0.12) && !g.things.some(({ at, size }) => Math.abs(p.x - at[0]) < size[0] / 2 + 0.2 && Math.abs(p.z - at[2]) < size[2] / 2 + 0.2 && p.y < at[1] + size[1] + 0.2),
  blocks: (x, y, z) => inside(x, y, z, -0.02) || g.things.some(({ at, size }) => Math.abs(x - at[0]) < size[0] / 2 && Math.abs(z - at[2]) < size[2] / 2 && y < at[1] + size[1] && y > at[1]),
};
