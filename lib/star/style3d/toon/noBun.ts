/**
 * THE BUN HEAD WITHOUT ITS BUN (26 Dec 2026). The head file h4 is modelled with a man's bun, so everyone who wore that face
 * wore the same bun: three of twelve players and the referee were one man. This lays the bun flat: its points go down onto the
 * round of his own head behind it, and it is hair combed straight back. One new shape for the whole game (kept with the file's
 * own mesh), no triangle more, nothing per frame.
 *
 *   dropBun(T, p, lm);   // applyToonFaceId calls it (faceId.noBun), before anything else changes his head
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import type { ToonFaceLandmarks } from "./faceLandmarks";

/** From the brow line up, and from the head bone's own z = 0: the bun's middle and reach, the round head's middle and half sizes. */
const BUN = { y: 0.109, z: -0.058, r: [0.072, 0.094] as const }, HEAD = { y: 0.021, z: 0.054, rx: 0.102, ry: 0.113, rz: 0.113 };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const DONE = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

export function dropBun(T: typeof THREE, p: Person3D, lm: ToonFaceLandmarks): boolean {
  const geo0 = p.body.geometry;
  if (p.toonHead !== "h4" || (geo0.userData as { noBun?: boolean }).noBun) return false;
  let geo = DONE.get(geo0);
  if (!geo) {
    geo = geo0.clone();
    const a = geo0.getAttribute("position"), b = geo0.getAttribute("normal"), n = a.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i), by = lm.browY + BUN.y, hy = lm.browY + HEAD.y;
      const k = smooth(lm.browY + 0.012, lm.browY + 0.03, y) * (1 - smooth(BUN.r[0], BUN.r[1], Math.hypot(x, y - by, z - BUN.z)));
      const dx = x / HEAD.rx, dy = (y - hy) / HEAD.ry, dz = (z - HEAD.z) / HEAD.rz, d = Math.hypot(dx, dy, dz) || 1;
      const q = [x + (x / d - x) * k, y + ((y - hy) / d + hy - y) * k, z + ((z - HEAD.z) / d + HEAD.z - z) * k];
      const m = [dx / HEAD.rx, dy / HEAD.ry, dz / HEAD.rz], ml = Math.hypot(m[0], m[1], m[2]) || 1, v = [b.getX(i), b.getY(i), b.getZ(i)].map((c, j) => c + (m[j] / ml - c) * k), vl = Math.hypot(v[0], v[1], v[2]) || 1;
      pos.set(q, i * 3); nor.set(v.map((c) => c / vl), i * 3);
    }
    if (!geo0.getAttribute("aRest")) { const r = new Float32Array(n * 3); for (let i = 0; i < n; i++) r.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); geo.setAttribute("aRest", new T.BufferAttribute(r, 3)); }
    geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.BufferAttribute(nor, 3));
    geo.userData = { ...geo0.userData, noBun: true };
    DONE.set(geo0, geo);
  }
  p.body.geometry = geo; p.outline.geometry = geo;
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (mat.defines?.TOON_AREST === undefined) { mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "" }; mat.needsUpdate = true; }
  return true;
}
