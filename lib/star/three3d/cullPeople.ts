/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * OFF-SCREEN MEN COST NOTHING (9 Oct 2026, lag pass 2). Every skinned body
 * is built with frustumCulled = false (a body's rest-pose bounds don't follow
 * its bones), so all 22 men of a match were drawn every frame even when the
 * TV camera showed six of them: ~21k triangles each.
 *
 * This gives each skinned mesh a generous sphere of its own (its rest-pose
 * sphere, `grow` times wider: a dive, a stretch, a kick still fit inside) and
 * lets three skip the men the camera can't see. A man anywhere on screen is
 * drawn exactly as before; one off it is simply not sent. Off: ?cullpeople=0.
 */
import type * as THREE from "three";

export const CULL_GROW = 3;

export function cullPeopleOff(): boolean {
  if (typeof window === "undefined") return false;
  if ((window as any).__cullPeopleOff) return true;
  try { return new URLSearchParams(window.location.search).get("cullpeople") === "0"; } catch { return false; }
}

/** Let the camera skip the skinned meshes under `root` when they are off screen. Returns how many. */
export function cullSkinned(T: typeof import("three"), root: THREE.Object3D, grow = CULL_GROW): number {
  if (cullPeopleOff()) return 0;
  let n = 0;
  root.traverse((o: any) => {
    if (!o.isSkinnedMesh || o.frustumCulled || o.userData.cullSphere) return;
    const g = o.geometry;
    if (!g?.attributes?.position) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const s = g.boundingSphere;
    if (!s || !(s.radius > 0)) return;
    o.boundingSphere = new T.Sphere(s.center.clone(), s.radius * grow);
    o.userData.cullSphere = true;
    o.frustumCulled = true;
    n++;
  });
  return n;
}

/**
 * The same, for people the camera comes close to or looks up at. cullSkinned above puts the sphere in the mesh's own
 * units: where the skeleton is stored in centimetres (the toon people) it shrinks to a 3 cm ball at his feet, so he
 * goes the moment his feet leave the picture (25 Dec 2026, fans at a rail). Here `person` is his root, one unit a
 * metre, and every part of him (body, clothes, hair) goes by one sphere round all of him: arms up and a hop
 * included. Returns how many meshes.
 */
export function cullWhole(T: typeof import("three"), person: THREE.Object3D, grow = 1.7): number {
  if (cullPeopleOff()) return 0;
  const parts: any[] = [];
  let all: THREE.Sphere | null = null;
  person.traverse((o: any) => {
    const g = o.geometry;
    if (!o.isSkinnedMesh || !g?.attributes?.position) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    parts.push(o);
    if (g.boundingSphere?.radius > (all?.radius ?? 0)) all = g.boundingSphere;
  });
  if (!all) return 0;
  const { center, radius } = all as THREE.Sphere;
  person.updateWorldMatrix(true, true);
  for (const o of parts) {
    // from his root's metres to the mesh's own units (the two never move against each other)
    const own = new T.Matrix4().copy(o.matrixWorld).invert().multiply(person.matrixWorld);
    o.boundingSphere = new T.Sphere(center.clone(), radius * grow).applyMatrix4(own);
    o.userData.cullSphere = true;
    o.frustumCulled = true;
  }
  return parts.length;
}
