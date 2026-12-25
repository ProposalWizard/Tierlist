/**
 * THINGS IN THE HAND (docs/plans/ACCESSORY_FIT.md): a can, a cup, the remote, a phone, held in his right palm
 * through the one attach API (style3d/fit/attach.ts, fit mode "inHand").
 *
 * Each is made in the grip's own frame, measured once per body file (fitData.json gripR: a point in the palm,
 * along the fingers, the palm's outward side): y along the fingers, z out of the palm, x across. So it lies in
 * the palm the same way on every body and in every clip, and is carried by the hand bone like the palm's skin.
 * (Before: a box hung off the hand bone at a guessed 7 cm along and 3 cm out, which on most bodies put the phone
 * through the fingers or the heel of the hand.)
 */
import type * as THREE from "three";
import type { Person3D } from "../people3d";
import { attachToPerson } from "../style3d/fit/attach";

type Three = typeof import("three");
export type HandProp = "can" | "cup" | "remote" | "phone";

const mats = new WeakMap<object, Partial<Record<HandProp, THREE.Material>>>();
function material(T: Three, what: HandProp): THREE.Material {
  let m = mats.get(T);
  if (!m) { m = {}; mats.set(T, m); }
  return (m[what] ??= what === "can" ? new T.MeshStandardMaterial({ color: "#d7263d", roughness: 0.3, metalness: 0.7 })
    : what === "cup" ? new T.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.5 })
    : what === "remote" ? new T.MeshStandardMaterial({ color: "#16181c", roughness: 0.4 })
    : new T.MeshStandardMaterial({ color: "#0d0f13", roughness: 0.25, metalness: 0.4 }));
}

/** The prop in the grip's frame (metres; the sizes are the old ones: a phone 7.5 × 15 cm, 1 cm thick, 1 cm further up the fingers since 25 Dec 2026: its bottom corner sat 4 mm in the heel of the hand). */
function propMesh(T: Three, what: HandProp): THREE.Mesh {
  let g: THREE.BufferGeometry;
  if (what === "phone") { g = new T.BoxGeometry(0.075, 0.15, 0.01); g.translate(0, 0.021, 0.006); }
  else if (what === "remote") { g = new T.BoxGeometry(0.045, 0.17, 0.02); g.translate(0, 0.01, 0.011); }
  else {
    // a can or a cup: upright across the fingers (its axis along x, the thumb's side), its side in the palm
    const r = what === "can" ? 0.033 : 0.037;
    g = what === "can" ? new T.CylinderGeometry(0.033, 0.033, 0.12, 12) : new T.CylinderGeometry(0.04, 0.034, 0.09, 12);
    g.rotateZ(Math.PI / 2);
    g.translate(0, 0, r + 0.002);
  }
  const m = new T.Mesh(g, material(T, what));
  m.castShadow = false;
  return m;
}

/**
 * Put a prop in his right hand. Returns its one skinned mesh (remove it from its parent to put it down), or null
 * when the body has no measured grip.
 */
export function holdProp(T: Three, p: Person3D, what: HandProp): THREE.Mesh | null {
  const worn = attachToPerson(T, p, propMesh(T, what), "gripR", "inHand", { name: `Held:${what}` });
  const m = worn?.meshes[0] ?? null;
  if (m) m.castShadow = false;
  return m;
}
