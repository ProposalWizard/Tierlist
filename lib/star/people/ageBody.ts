/**
 * THE BODY AT HIS AGE (age.ts): a scale on the person's own frame, as the builds are (bodies.ts TOON_BUILD_SCALE), with
 * the head kept its own size, and a heavier middle on some older men. No new file, triangle or draw call. The clips only
 * turn bones, so nothing here moves a joint off its clip; feet stay on the floor, since the scale is from the ground.
 */
import type { Person3D } from "../people3d";
import type { AgeBody } from "./age";

/** `fixedHeight`: a man of the match, whose height never changes (RUL-3D-006). */
type Aged = Person3D & { ageBody?: AgeBody; fixedHeight?: boolean };
const NONE: AgeBody = { w: 1, h: 1, d: 1, belly: 0 };

export function setAgeBody(p: Person3D, body: AgeBody | null): void {
  const a = p as Aged, was = a.ageBody ?? NONE, want = body ?? NONE;
  const q: AgeBody = a.fixedHeight ? { ...want, h: 1 } : want;
  const inner = p.root.children[0], { Head, Spine, Spine2 } = p.bones;
  if (!inner) return;
  inner.scale.set((inner.scale.x / was.w) * q.w, (inner.scale.y / was.h) * q.h, (inner.scale.z / was.d) * q.d);
  if (Head) Head.scale.set((Head.scale.x * was.w) / q.w, (Head.scale.y * was.h) / q.h, (Head.scale.z * was.d) / q.d);
  if (Spine && Spine2) {
    const k = (1 + q.belly) / (1 + was.belly), kz = (1 + 2 * q.belly) / (1 + 2 * was.belly);
    Spine.scale.x *= k; Spine.scale.z *= kz; Spine2.scale.x /= k; Spine2.scale.z /= kz;
  }
  a.ageBody = q;
}
