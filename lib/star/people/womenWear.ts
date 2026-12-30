/**
 * HER OVERLAYS (job M): the two pieces a role needs that the clothes system has no kind for, cut by the
 * clothes system's own builder (style3d/toon/clothes/build.ts buildClothes: her body's surface cut along
 * landmark lines, pushed off the skin, skinned with her own weights, so every clip fits) and drawn with
 * its own cloth material. Nothing in the clothes files is edited.
 *
 *   tabard   the canteen: a sleeveless over-top in the club's colour, a V at the neck, to below the hips,
 *            worn over the tee (it sits 1.2 cm outside the tee's shell)
 *   scarf    a coat and scarf (mum, nan, the neighbour), a young fan's club scarf: a thick band round the
 *            neck, below the jaw, and two ends down the front
 *
 * Built once per body file and piece (cached), coloured per person.
 */
import { wearUnder } from "../style3d/toon/clothes/layers";
import type * as THREE from "three";
import type { Person3D } from "../people3d";
import { people3dOutline } from "../people3d";
import { buildClothes, rigOf, type GarmentSpec, type Built } from "../style3d/toon/clothes/build";
import { clothMaterial, type ClothSlot } from "../style3d/toon/clothes";
import type { WomanLookResult } from "./women";

type Three = typeof import("three");
type V3 = [number, number, number];
const NONE = -1;

export interface WomanOverlays { meshes: THREE.Object3D[]; dispose(): void }

/** The body surface she had before her clothes cut it (the overlays are cut from the whole body). */
const WHOLE = new WeakMap<Person3D, THREE.BufferGeometry>();
/** Keep her uncut body (call before dressCloth; makeWoman3d does). */
export function keepWholeBody(p: Person3D) { if (!WHOLE.has(p)) WHOLE.set(p, p.body.geometry); }

const CACHE = new Map<string, Built>();
/** Her own clothes as they lie under a tabard (style3d/toon/clothes/layers.ts), by the clothes they were. */
const UNDER = new WeakMap<THREE.BufferGeometry, ReturnType<typeof wearUnder>>();

function specs(p: Person3D, kind: "tabard" | "scarf"): GarmentSpec[] {
  const j = (n: string) => (p.meta.joints[n] ?? [0, 0, 0]) as V3;
  const neck = j("neck"), hips = j("Hips");
  const mk = p.meta.kit as Person3D["meta"]["kit"] & { collarY?: number };
  const collarY = mk.collarY ?? neck[1] - 0.03;
  if (kind === "tabard") {
    // the neck: a wide ring at the back and sides, a V down the front
    const ring = (pt: THREE.Vector3) => {
      const dx = pt.x - neck[0], dz = pt.z - (neck[2] + 0.012);
      const e = Math.hypot(dx / 0.088, dz / (dz > 0 ? 0.11 : 0.075));
      const front = Math.max(0, Math.min(1, (pt.z - neck[2]) / 0.05));
      const vY = collarY - 0.11 * front * Math.max(0, 1 - Math.abs(dx) / 0.075);
      // (the ring counts at the neckline only: under her bust the cloth comes back inside it, and the edging was painted there, a jagged patch)
      return Math.max(Math.min((1 - e) * 0.07, pt.y - (collarY - 0.025 - 0.105 * front)), pt.y - Math.min(collarY - 0.01, vY + 0.07 * (1 - front)), (pt.y - vY) * 0.7);
    };
    return [{
      name: "tabard", offset: 0.024, lip: 0.005, relax: [3, 10],
      // its own swept shape, bigger than the tee and the trousers' seat under it at every height (nothing pokes through)
      shape: { torso: { knots: [[0, 1.14, 1.14], [0.45, 1.08, 1.08], [1, 1.05, 1.05]], hold: true } },
      fields: (pt, arm) => ({ neck: ring(pt), sleeve: (arm - 0.3) * 0.1, hem: arm > 0.3 ? NONE : hips[1] - 0.07 - pt.y, leg: NONE }),
    }];
  }
  return [{
    name: "scarf", offset: 0.03, lip: 0.012, relax: [2, 8],
    fields: (pt, arm) => {
      // a band round the neck from just below the collar line to under the jaw; the ends hang down the front
      const band = Math.max(pt.y - (collarY + 0.018), (collarY - 0.035) - pt.y);
      const endX = Math.abs(Math.abs(pt.x - neck[0]) - 0.045) - 0.03;
      const end = pt.z > neck[2] + 0.03 ? Math.max(endX, pt.y - collarY, (collarY - 0.27) - pt.y) : 1;
      return { neck: Math.min(band, end), sleeve: arm > 0.3 ? 1 : NONE, hem: NONE, leg: NONE };
    },
  }];
}

function piece(T: Three, p: Person3D, kind: "tabard" | "scarf", slot: ClothSlot): THREE.Object3D[] {
  const whole = WHOLE.get(p) ?? p.body.geometry;
  const key = `${String(p.meta.file)}|${kind}`;
  let built = CACHE.get(key);
  if (!built) {
    const src = { geometry: whole, skeleton: p.body.skeleton } as unknown as THREE.SkinnedMesh;
    built = buildClothes(T, src, rigOf(T, p.body, p.meta.joints as Record<string, V3>), specs(p, kind));
    CACHE.set(key, built);
  }
  if (kind === "tabard") {
    const own = (n: string) => p.body.parent!.children.find((o) => o.name === n) as THREE.SkinnedMesh | undefined, cloth = own("Cloth"), line = own("ClothInk");
    if (cloth && line) { let u = UNDER.get(cloth.geometry); if (!u) UNDER.set(cloth.geometry, (u = wearUnder(T, cloth.geometry, line.geometry, built.cloth))); cloth.geometry = u.cloth; line.geometry = u.ink; }
  }
  const mat = clothMaterial(T, [slot], []);
  const m = new T.SkinnedMesh(built.cloth, mat);
  m.name = `Woman-${kind}`; m.frustumCulled = false; m.castShadow = p.body.castShadow;
  const ink = new T.SkinnedMesh(built.ink, people3dOutline(T, 0.0055 * 1.3));
  ink.name = `Woman-${kind}-ink`; ink.frustumCulled = false; ink.visible = p.outline.visible;
  p.body.parent!.add(m); p.body.parent!.add(ink);
  m.bind(p.body.skeleton, p.body.bindMatrix); ink.bind(p.body.skeleton, p.body.bindMatrix);
  return [m, ink];
}

/** Her tabard and scarf, if her look has them. */
export function addWomanOverlays(T: Three, p: Person3D, look: Pick<WomanLookResult, "tabard" | "scarf">): WomanOverlays | null {
  const meshes: THREE.Object3D[] = [];
  const C = (h: string) => new T.Color(h);
  if (look.tabard) meshes.push(...piece(T, p, "tabard", { color: C(look.tabard.color), trim: C(look.tabard.trim), fabric: "poly", bands: [0.012, 0, 0, 0] }));
  if (look.scarf) meshes.push(...piece(T, p, "scarf", { color: C(look.scarf.color), trim: C(look.scarf.color2), fabric: "wool", bands: [0.01, 0.01, 0, 0] }));
  if (!meshes.length) return null;
  return {
    meshes,
    dispose() { for (const m of meshes) { m.removeFromParent(); ((m as THREE.Mesh).material as THREE.Material)?.dispose?.(); } },
  };
}
