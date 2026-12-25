/**
 * THE BODY AT HIS AGE (age.ts): a scale on the person's own frame, as the builds are (bodies.ts TOON_BUILD_SCALE), with
 * the head kept its own size, a heavier middle on some older men, a longer neck, and thinner arms and thighs on the young.
 * No new file, triangle or draw call. The clips only turn bones, so nothing here moves a joint off its clip; feet stay on
 * the floor, since the scale is from the ground. Arms and thighs are taken in along their own surface, in the vertex
 * shader: hands, wrists and joints stay exactly where they were (RUL-3D-005).
 */
import type * as THREE from "three";
import type { Person3D } from "../people3d";
import type { AgeBody } from "./age";

/** `fixedHeight`: a man of the match, whose height never changes (RUL-3D-006). */
type Aged = Person3D & { ageBody?: AgeBody; fixedHeight?: boolean; slimU?: { value: THREE.Vector4[] } };
const NONE: AgeBody = { w: 1, h: 1, d: 1, belly: 0, neck: 0, slim: 0 };

/** The arms and thighs of this mesh (his body, his clothes, their ink) follow his age. */
export function slimLimbs(p: Person3D, mat: THREE.Material): void {
  const a = p as Aged;
  if (!a.slimU || mat.userData.slim === a.slimU) return;
  const u = a.slimU, prev = mat.onBeforeCompile.bind(mat), first = !mat.userData.slim;
  mat.userData.slim = u;
  if (!first) return;
  mat.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uSlim = mat.userData.slim as typeof u;
    // [arm, forearm, thigh, shin] of his left, of his right, how much for each
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec4 uSlim[3];")
      .replace("#include <skinning_vertex>", `{ float sl = 0.0;
  for (int k = 0; k < 4; k++) { vec4 on = step(abs(uSlim[0] - skinIndex[k]), vec4(0.5)) + step(abs(uSlim[1] - skinIndex[k]), vec4(0.5)); sl += skinWeight[k] * dot(on, uSlim[2]); }
  transformed -= normalize(normal) * sl; }
#include <skinning_vertex>`);
  };
  const key = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => `${key()}|slim`;
  mat.needsUpdate = true;
}

export function setAgeBody(p: Person3D, body: AgeBody | null): void {
  const a = p as Aged, was = a.ageBody ?? NONE, want = body ?? NONE;
  const q: AgeBody = a.fixedHeight ? { ...want, h: 1, neck: 0 } : want;
  const inner = p.root.children[0], { Head, Spine, Spine2 } = p.bones;
  if (!inner) return;
  inner.scale.set((inner.scale.x / was.w) * q.w, (inner.scale.y / was.h) * q.h, (inner.scale.z / was.d) * q.d);
  if (Head) {
    Head.scale.set((Head.scale.x * was.w) / q.w, (Head.scale.y * was.h) / q.h, (Head.scale.z * was.d) / q.d);
    Head.position.multiplyScalar((1 + q.neck) / (1 + was.neck));
    p.rest.get(Head)?.[0].copy(Head.position);
  }
  if (Spine && Spine2) {
    const k = (1 + q.belly) / (1 + was.belly), kz = (1 + 2 * q.belly) / (1 + 2 * was.belly);
    Spine.scale.x *= k; Spine.scale.z *= kz; Spine2.scale.x /= k; Spine2.scale.z /= kz;
  }
  a.ageBody = q;
  if (q.slim > 0 || a.slimU) {
    const bones = p.body.skeleton.bones, id = (n: string) => (p.bones[n] ? bones.indexOf(p.bones[n]) : -9);
    if (!a.slimU) { a.slimU = { value: [] }; }
    const vec = (x: number, y: number, z: number, w: number) => ({ x, y, z, w, isVector4: true, toArray(o: number[], at = 0) { o[at] = x; o[at + 1] = y; o[at + 2] = z; o[at + 3] = w; return o; } }) as unknown as THREE.Vector4;
    const side = (s: string) => vec(id(`${s}Arm`), id(`${s}ForeArm`), id(`${s}UpLeg`), id(`${s}Leg`));
    a.slimU.value = [side("Left"), side("Right"), vec(q.slim, q.slim * 0.55, q.slim * 1.25, q.slim * 0.6)];
    for (const o of [p.body, p.outline, ...(p.body.parent?.children ?? []).filter((c) => c.name === "Cloth" || c.name === "ClothInk")] as THREE.Mesh[]) if (o?.material && !Array.isArray(o.material)) slimLimbs(p, o.material);
  }
}
