/**
 * HAT HAIR (docs/plans/ACCESSORY_FIT.md, "v2: the game way"). When an item covers the head (a kart helmet, a cap, a
 * beanie), nothing under it may show through it:
 *
 *   - hair from a separate file (style3d/toon/hair.ts "ToonHair": the women's hair, the men's modelled cuts) is
 *     HIDDEN under a full cover (the helmet), or PRESSED in under a crown (cap, beanie: long hair still falls
 *     from under the edge);
 *   - hair that is part of the body mesh (the quiff, the bun, the curls of a fused image-to-3D head) is pressed in:
 *     this person gets his own copy of the body's mesh with every head point that stands outside the item's inner
 *     surface moved just inside it. The paint keeps the file's own rest (toon/shader.ts TOON_AREST), so pressed
 *     hair is still painted hair. The ink line's copy goes deeper still (it is drawn nearer the camera).
 *
 * Only points the head or neck carry most of are pressed (never the shoulders), and only where the item covers
 * them (`press` returns null elsewhere). The face is never pressed: each item is sized from the head's measured
 * face, ears and jaw, so the face sits inside it with room to spare (style3d/fit/rigid.ts).
 *
 * coverHead() returns the undo (the body, its ink and the hair given back as they were). Hair that arrives later
 * (hair.ts loads after the body) is pressed or hidden the same way: hair.ts reads p.capPress.
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";

type Three = typeof import("three");
type V = THREE.Vector3;

/** A bind-space point → where it goes (just inside the item), or null: not covered / already inside. `hair`: a point of a separate hair file. */
export type Press = ((v: V, hair: boolean) => V | null) & {
  /** Optional: shown every point of a hair file first (bind space, x y z in a row), before any is pressed: a cap
   * finds a high ponytail there, to bring all of it down to the back opening as one piece. */
  prepare?: (pts: Float32Array) => void;
};
/** What hair.ts calls on hair that loads after the item is on (returns the points moved). */
export type HairPress = (hair: THREE.SkinnedMesh) => number;

interface Saved { body: THREE.BufferGeometry; ink: THREE.BufferGeometry; hair: { mesh: THREE.SkinnedMesh; visible: boolean; pos?: THREE.BufferAttribute | THREE.InterleavedBufferAttribute; inkGeo?: { mesh: THREE.SkinnedMesh; geo: THREE.BufferGeometry; visible: boolean } }[] }

const KEY = "coverSaved";

/** Give everything back as it was before the last cover (safe to call when nothing is covered). */
export function uncoverHead(p: Person3D) {
  const ud = p.body.userData as { [KEY]?: Saved };
  const s = ud[KEY];
  if (!s) return;
  if (p.body.geometry !== s.body) { p.body.geometry.dispose(); p.body.geometry = s.body; }
  if (p.outline.geometry !== s.ink) { p.outline.geometry.dispose(); p.outline.geometry = s.ink; }
  for (const h of s.hair) {
    h.mesh.visible = h.visible;
    if (h.pos) { h.mesh.geometry.setAttribute("position", h.pos); (h.mesh.geometry as { capPressed?: boolean }).capPressed = false; h.mesh.geometry.computeBoundingSphere(); }
    if (h.inkGeo) { if (h.inkGeo.mesh.geometry !== h.inkGeo.geo) h.inkGeo.mesh.geometry.dispose(); h.inkGeo.mesh.geometry = h.inkGeo.geo; h.inkGeo.mesh.visible = h.inkGeo.visible; }
  }
  ud[KEY] = undefined;
  (p as Person3D & { capPress?: HairPress | null }).capPress = null;
}

/**
 * Press the head under an item. `hideHair`: separate hair files are hidden (a full cover), else pressed.
 * Returns the undo, and how many body points moved.
 */
export function coverHead(T: Three, p: Person3D, press: Press, opts: { hideHair?: boolean } = {}): { undo(): void; moved: number } {
  uncoverHead(p);
  const saved: Saved = { body: p.body.geometry, ink: p.outline.geometry, hair: [] };
  (p.body.userData as { [KEY]?: Saved })[KEY] = saved;
  const head = bindHead(T, p);
  const moved = pressBody(T, p, press, head);
  const hp: HairPress = (hair) => {
    const ink = hair.parent?.children.find((o) => o.name === "ToonHairOutline" && (o as THREE.SkinnedMesh).geometry === hair.geometry) as THREE.SkinnedMesh | undefined;
    if (opts.hideHair) {
      saved.hair.push({ mesh: hair, visible: hair.visible, inkGeo: ink ? { mesh: ink, geo: ink.geometry, visible: ink.visible } : undefined });
      hair.visible = false;
      if (ink) ink.visible = false;
      return hair.geometry.getAttribute("position").count;
    }
    const geo = hair.geometry;
    if ((geo as { capPressed?: boolean }).capPressed) return 0;
    const p0 = geo.getAttribute("position") as THREE.BufferAttribute;
    saved.hair.push({ mesh: hair, visible: hair.visible, pos: p0, inkGeo: ink ? { mesh: ink, geo: ink.geometry, visible: ink.visible } : undefined });
    // plain floats (a packed file's points are small quantised whole numbers)
    const f = new Float32Array(p0.count * 3);
    for (let i = 0; i < p0.count; i++) { f[i * 3] = p0.getX(i); f[i * 3 + 1] = p0.getY(i); f[i * 3 + 2] = p0.getZ(i); }
    const pos = new T.BufferAttribute(f, 3);
    press.prepare?.(f);
    const inkF = ink ? new Float32Array(f) : null;
    const v = new T.Vector3();
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const to = press(v, true);
      if (!to) continue;
      pos.setXYZ(i, to.x, to.y, to.z);
      // (the ink goes deeper only for hair pressed IN; hair moved and kept outside, a ponytail brought down, keeps its ink with it)
      const pressedIn = to.distanceTo(head) < v.distanceTo(head) - 0.002;
      if (inkF) { const deep = pressedIn ? to.clone().lerp(head, 0.4 * Math.min(1, v.distanceTo(to) / 0.03)) : to; inkF[i * 3] = deep.x; inkF[i * 3 + 1] = deep.y; inkF[i * 3 + 2] = deep.z; }
      n++;
    }
    geo.setAttribute("position", pos);
    geo.computeBoundingSphere();
    (geo as { capPressed?: boolean; capMoved?: number }).capPressed = true;
    (geo as { capMoved?: number }).capMoved = n;
    if (ink && inkF) { const ig = geo.clone(); ig.setAttribute("position", new T.BufferAttribute(inkF, 3)); ink.geometry = ig; }
    return n;
  };
  (p as Person3D & { capPress?: HairPress | null }).capPress = hp;
  for (const o of [...(p.body.parent?.children ?? [])]) if (o.name === "ToonHair") hp(o as THREE.SkinnedMesh);
  return { undo: () => uncoverHead(p), moved };
}

/** The Head joint in bind space (the ink's deeper press goes towards it). */
function bindHead(T: Three, p: Person3D): V {
  const j = (p.meta as unknown as { joints?: Record<string, [number, number, number]> }).joints?.Head;
  return j ? new T.Vector3(j[0], j[1], j[2]) : new T.Vector3(0, 1.6, 0);
}

function pressBody(T: Three, p: Person3D, press: Press, head: V): number {
  const src = p.body.geometry;
  const bones = p.body.skeleton.bones;
  const hb = bones.findIndex((b) => b.name === "Head"), nb = bones.findIndex((b) => b.name === "neck");
  const si = src.getAttribute("skinIndex"), sw = src.getAttribute("skinWeight");
  const geo = src.clone(), ink = src.clone();
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, ipos = ink.getAttribute("position") as THREE.BufferAttribute;
  if (!geo.getAttribute("aRest")) { const r = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { r[i * 3] = pos.getX(i); r[i * 3 + 1] = pos.getY(i); r[i * 3 + 2] = pos.getZ(i); } geo.setAttribute("aRest", new T.BufferAttribute(r, 3)); }
  const v = new T.Vector3();
  let moved = 0;
  for (let i = 0; i < pos.count; i++) {
    // the head's and neck's points only (a raised shoulder under a helmet's back edge is not pressed)
    let w = 0;
    for (let q = 0; q < 4; q++) { const b = si.getComponent(i, q); if (b === hb || b === nb) w += sw.getComponent(i, q); }
    if (w < 0.5) continue;
    v.fromBufferAttribute(pos, i);
    const to = press(v, false);
    if (!to) continue;
    const deep = to.clone().lerp(head, 0.4);
    pos.setXYZ(i, to.x, to.y, to.z);
    ipos.setXYZ(i, deep.x, deep.y, deep.z);
    moved++;
  }
  if (!moved) { geo.dispose(); ink.dispose(); return 0; }
  pos.needsUpdate = true; ipos.needsUpdate = true;
  geo.userData = { ...src.userData, squashed: moved };
  p.body.geometry = geo;
  p.outline.geometry = ink;
  const mat = p.body.material as THREE.Material & { defines?: Record<string, string> };
  if (!mat.defines || !("TOON_AREST" in mat.defines)) { mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "" }; mat.needsUpdate = true; }
  return moved;
}
