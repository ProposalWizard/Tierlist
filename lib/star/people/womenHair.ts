/**
 * HER OWN HAIR, SCULPTED INTO HER HEAD (the new women, 28 Dec 2026, RUL-3D-034): how it is painted, how it grows and how it swings.
 *
 * Her hair is part of her body's one mesh (tools/heads3d/women.py). Each point of it says in the file's second picture coordinates how
 * loose it is (0 on her head … 1 a free end) and how it grows (0: not hair; 0.1 to 0.55: outwards, this much; 1: it gets longer).
 *   markOwnHair(T, p)          before she is dressed: her hair is painted as hair wherever it hangs, in front of her face or on her back
 *   wearOwnHair(T, p, weeks)   after: grown out this many weeks since it was last done, and swinging (hair.ts); one draw, as before
 *   womanHairWeeks(look)       how long ago that was, this week of the career: from her id and the week alone, nothing saved
 * Braids and locs get longer, never lumpier; an afro and a short cut grow out evenly; a bob gets longer until it is cut again.
 */
import type * as THREE from "three";
import type { Person3D } from "../people3d";
import { hairSpring, swingOn, swingUniforms } from "../style3d/toon/hair";
import { hairLength } from "../style3d/toon/hairGrow";
import { peopleWeek } from "./grooming";
import { WOMAN_WHO } from "./womenWho";
import type { NewWomanBody, WomanLookResult } from "./women";

type Three = typeof THREE;
const isHair = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) => a.getY(i) > 0.05;

/** Her hair's marks (how loose, which way it grows) by place: her clothes are cut from her body, and the body they leave has only what they know of. */
export type OwnHairMarks = Map<string, [number, number]>;
const spot = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) => `${Math.round(a.getX(i) * 2e4)},${Math.round(a.getY(i) * 2e4)},${Math.round(a.getZ(i) * 2e4)}`;
export function markOwnHairAgain(T: Three, p: Person3D, marks: OwnHairMarks): void {
  const g = p.body.geometry; if (g.getAttribute("uv1")) return;
  const pos = g.getAttribute("position"), a = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { const m = marks.get(spot(pos, i)); if (m) a.set(m, i * 2); }
  const at = new T.BufferAttribute(a, 2); g.setAttribute("uv1", at); g.setAttribute("aSwing", at);
}

export function markOwnHair(T: Three, p: Person3D): OwnHairMarks | null {
  const g0 = p.body.geometry, uv1 = g0.getAttribute("uv1");
  if (!uv1) return null;
  const g = g0.clone(), pos = g0.getAttribute("position"), n = pos.count, R = new Float32Array(n * 3), at = [0, p.meta.face.eyeY + 0.1, (p.meta.joints.Head?.[2] ?? 0) - 0.01];
  // (the body's paint is chosen by place: her hair's place is the top of her head, wherever it hangs)
  for (let i = 0; i < n; i++) R.set(isHair(uv1, i) ? at : [pos.getX(i), pos.getY(i), pos.getZ(i)], i * 3);
  g.setAttribute("aRest", new T.BufferAttribute(R, 3)); g.setAttribute("aSwing", uv1);
  p.body.geometry = g; p.outline.geometry = g;
  const mat = p.body.material as THREE.MeshStandardMaterial; mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "", TOON_OWN_HAIR: "" }; mat.needsUpdate = true;
  const marks: OwnHairMarks = new Map(); for (let i = 0; i < n; i++) if (isHair(uv1, i)) marks.set(spot(pos, i), [uv1.getX(i), uv1.getY(i)]);
  return marks;
}

export function wearOwnHair(T: Three, p: Person3D, weeks: number): { update(dt: number): void } | null {
  const g0 = p.body.geometry, uv1 = g0.getAttribute("uv1"), L = hairLength(weeks); if (!uv1) return null;
  const g = g0.clone(), n = uv1.count, pos = g0.getAttribute("position"), nor = g0.getAttribute("normal"), c = [0, p.meta.face.eyeY + 0.035, p.meta.joints.Head?.[2] ?? 0];
  let loose = false; for (let i = 0; i < n && !loose; i++) loose = uv1.getX(i) > 0.1;
  if (L > 0) {
    // points that share a place move as one, or the hair would split where its picture does
    const P = new Float32Array(n * 3), mean = new Map<string, number[]>(), at = (i: number) => spot(pos, i);
    for (let i = 0; i < n; i++) if (isHair(uv1, i)) { const k = at(i), m = mean.get(k) ?? [0, 0, 0]; m[0] += nor.getX(i); m[1] += nor.getY(i); m[2] += nor.getZ(i); mean.set(k, m); }
    for (let i = 0; i < n; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (isHair(uv1, i)) {
        const kind = (uv1.getY(i) - 0.1) / 0.9, free = uv1.getX(i);
        if (kind > 0.75) y -= L * 1.6 * free;
        else if (kind > 0.01) { const m = mean.get(at(i))!, l = Math.hypot(m[0], m[1], m[2]) || 1, dx = x - c[0], dy = y - c[1], dz = z - c[2], d = Math.hypot(dx, dy, dz) || 1, w = L * 0.8 * Math.min(1, kind * 2); x += w * (0.35 * m[0] / l + 0.65 * dx / d); y += Math.max(-0.15 * w, w * (0.35 * m[1] / l + 0.65 * dy / d)); z += w * (0.35 * m[2] / l + 0.65 * dz / d); }
      }
      P.set([x, y, z], i * 3);
    }
    g.setAttribute("position", new T.BufferAttribute(P, 3));
  }
  // her face's moves (a smile, a frown) are her skin's, never the hair's beside it
  for (const k of ["position", "normal"] as const) if (g0.morphAttributes[k]) g.morphAttributes[k] = g0.morphAttributes[k]!.map((a) => { const b = a.clone(); for (let i = 0; i < n; i++) if (isHair(uv1, i)) b.setXYZ(i, 0, 0, 0); return b; });
  p.body.geometry = g; p.outline.geometry = g;
  if (!loose) return null;
  const sw = swingUniforms(T, p); swingOn(p.body.material as THREE.Material, sw); swingOn(p.outline.material as THREE.Material, sw);
  return hairSpring(T, p, sw, 0.8);   // (her hair was laid over her own shoulders already)
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Test pages only: every woman's hair this many weeks old. */
export const HAIR_WEEKS_TEST: { weeks: number | null } = { weeks: null };
export function womanHairWeeks(look: WomanLookResult, week: number | null = peopleWeek()): number {
  if (HAIR_WEEKS_TEST.weeks !== null) return HAIR_WEEKS_TEST.weeks;
  // (the first three: short or combed back, trimmed every three to seven weeks, no longer than their heads can show; tied up on top, a tail is left to grow)
  const redo = WOMAN_WHO[look.woman as NewWomanBody]?.redo ?? (look.womanHair === "own" ? 5 : 18); if (week === null) return 0;
  const every = redo + (hash(`${look.id}#redo`) % 5) - 2;
  return (week + (hash(`${look.id}#phase`) % 97)) % Math.max(3, every);
}
