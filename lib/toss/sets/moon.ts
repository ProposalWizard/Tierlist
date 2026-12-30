/**
 * The Moon: its ground, its base and its rocket. Everything is here as numbers and the picture is built from the same
 * numbers (components/toss/worlds/moon), so there is no model file. It pulls with 0.18 of Earth's pull and has no air:
 * no drag, no bend, and a bounce goes on for ever.
 */
import { type Collider, collider, frame } from "../shapes";
import type { SurfaceId } from "../surfaces";
import { MOON_MAKERS } from "../toys/moon";
import { v3 } from "../vec";
import { arch, BOWL, CRATES, DOMES, HATCH, height, HULL, LANDER, LOCK, MOON_PULL, ROCKET } from "./moon.plan";
import type { SetRules } from "./rules";

function hill(x: number, z: number, o: { h: number; x: number; z: number }) {
  if (Math.hypot(x - BOWL.x, z - BOWL.z) < BOWL.hole) { o.h = -BOWL.d - BOWL.deep; o.x = o.z = 0; return o; }
  const e = 0.02; o.h = height(x, z); o.x = (height(x + e, z) - height(x - e, z)) / (2 * e); o.z = (height(x, z + e) - height(x, z - e)) / (2 * e); return o;
}

const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, toy: string, part: string, surf: SurfaceId) => collider(frame(), { k: "box", c: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h: v3((x1 - x0) / 2, (y1 - y0) / 2, Math.abs(z1 - z0) / 2) }, toy, part, surf);
let made: Collider[] | null = null;
function parts(): Collider[] {
  if (made) return made; const out: Collider[] = [];
  DOMES.forEach((d, i) => { out.push(collider(frame(v3(d.x, 0, d.z)), { k: "turned", pts: arch(d.r, i ? 0.02 : HATCH.r), th: 0.05 }, "dome", "dome", "panel")); });
  { const f = frame(v3(DOMES[0].x, 0, DOMES[0].z)); out.push(collider(f, { k: "turned", pts: [HATCH.r, HATCH.floor, HATCH.r, HATCH.top], th: 0.03 }, "hatch", "rim", "metal"), collider(f, { k: "turned", pts: [0, HATCH.floor, HATCH.r, HATCH.floor], th: 0.03 }, "hatch", "floor", "seat")); }
  { const { x0, x1, z, back, h, door: D, panel: [px, py], r } = LOCK, t = 0.16, a = D.x - D.w, b = D.x + D.w, B = (x: number, X: number, y: number, Y: number, zz: number, Z: number, p = "wall", s: SurfaceId = "panel") => out.push(block(x, X, y, Y, zz, Z, "lock", p, s));
    B(x0, a, 0, h, z - t, z); B(b, x1, 0, h, z - t, z); B(a, b, D.h, h, z - t, z); B(x0, x0 + t, 0, h, back, z - t); B(x1 - t, x1, 0, h, back, z - t); B(x0, x1, 0, h, back - t, back); B(x0, x1, h - t, h, back, z - t); B(a - 0.5, a - 0.3, 0, h - t, back, z - t, "inside"); B(b + 0.3, b + 0.5, 0, h - t, back, z - t, "inside"); B(a - 0.4, b + 0.4, -0.2, 0.03, back, z - t, "floor", "seat");
    out.push(block(px - r, px + r, py - r, py + r, z, z + 0.1, "panel", "panel", "seat")); }
  for (const [x, z, s, y] of CRATES) out.push(block(x - s / 2, x + s / 2, y, y + s, z - s / 2, z + s / 2, "crates", "crate", "panel"));
  { const L = LANDER, f = frame(v3(L.x, 0, L.z)); out.push(collider(f, { k: "turned", pts: [0, L.low, L.r, L.low, L.r, 2.5, 1.2, 2.6, 1.15, L.high, 0, L.high + 0.2], th: 0.04 }, "lander", "lander", "metal")); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); out.push(collider(f, { k: "rod", a: v3(c * L.r, 1.9, s * L.r), b: v3(c * L.foot, 0.1, s * L.foot), r: 0.06 }, "lander", "leg", "metal")); } }
  { const R = ROCKET, f = frame(v3(R.x, 0, R.z)), H = HULL, W = R.bay.w, F = 1.72, add = (p: number[]) => out.push(collider(f, { k: "turned", pts: p, th: 0.03 }, "rocket", "hull", "metal")), B = (...a: [number, number, number, number, number, number]) => out.push(block(R.x + a[0], R.x + a[1], a[2], a[3], R.z + a[4], R.z + a[5], "rocket", "bay", "seat"));
    add([...H.slice(0, 8), F, R.bay.y0 - 0.05]); add([1.62, R.bay.y1 + 0.05, ...H.slice(8)]); B(-F, F, R.bay.y0 - 0.1, R.bay.y0, -F, F * 0.86); B(-F, F, R.bay.y1, R.bay.y1 + 0.1, -F, F * 0.86); B(-F, -W, R.bay.y0, R.bay.y1, -1.4, F * 0.86); B(W, F, R.bay.y0, R.bay.y1, -1.4, F * 0.86); B(-W, W, R.bay.y0, R.bay.y1, -1.3, -1.2);
    out.push(block(R.x - W, R.x + W, R.bay.y0 - 0.12, R.bay.y0 - 0.02, R.z + F * 0.8, R.z + F + R.lip, "rocket", "ramp", "metal")); }
  { const B = BOWL, f = frame(v3(B.x, 0, B.z)); out.push(collider(f, { k: "turned", pts: [B.hole, -B.d - B.deep, B.hole, -B.d + 0.015], th: 0.012 }, "cup", "rim", "metal"), collider(f, { k: "turned", pts: [0, -B.d - B.deep + 0.04, B.hole, -B.d - B.deep + 0.04], th: 0.02 }, "cup", "floor", "leaf")); }
  return (made = out);
}
const near = (x: number, y: number, z: number, m: number) => DOMES.some((d) => Math.hypot(x - d.x, y, z - d.z) < d.r + m) || (x > LOCK.x0 - m && x < LOCK.x1 + m && z < LOCK.z + m && z > LOCK.back - m && y < LOCK.h + m) || (Math.hypot(x - LANDER.x, z - LANDER.z) < LANDER.r + m && y < LANDER.high + m && y > LANDER.low - m) || (Math.hypot(x - ROCKET.x, z - ROCKET.z) < 1.75 + m && y < ROCKET.tall + m);
export const MOON_RULES: SetRules = {
  gravity: MOON_PULL, air: 0, toys: MOON_MAKERS, parts,
  ground: { x0: -38, x1: 38, z0: -42, z1: 18, deep: 6, hill, at: (x, z) => (Math.hypot(x - BOWL.x, z - BOWL.z) < BOWL.r * 0.97 ? "glaze" : "dust") },
  room: (p) => p.y > height(p.x, p.z) + 0.14 && !near(p.x, p.y, p.z, 0.3), blocks: (x, y, z) => near(x, y, z, -0.12) || y < height(x, z) - 0.02,
};
