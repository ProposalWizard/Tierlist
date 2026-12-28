/**
 * TURNING A MAN'S BONES ON TOP OF HIS CLIP, in the 3D match: a lean, a bank, his eyes on the ball.
 *
 * A clip writes a bone only when its own turn changes. On a bone it holds still, last picture's lean is still there, and the
 * next one goes on top of it: the turn runs away, and any error of size in it grows with it. That is how a crouching
 * defender's head swelled until it filled the screen (28 Dec 2026). So: every bone that is turned here is remembered first,
 * and `putBack` returns it to the clip's own before his clips move on. Never turn a bone after the clips in any other way.
 * Test: tests/star/boneLean.mts.
 */
import type * as THREE_NS from "three";
import type { Person3D } from "../people3d";

export function createLean(T: typeof THREE_NS) {
  const kept = new WeakMap<object, Map<THREE_NS.Object3D, [THREE_NS.Vector3, THREE_NS.Quaternion]>>();
  const q = new T.Quaternion(), up = new T.Quaternion(), a = new T.Vector3();
  /** Remember a bone as the clip has it (the first time since `putBack`). */
  const keep = (p: Person3D, bone: THREE_NS.Object3D) => {
    let m = kept.get(p);
    if (!m) kept.set(p, (m = new Map()));
    if (!m.has(bone)) m.set(bone, [bone.position.clone(), bone.quaternion.clone()]);
  };
  /** First of all, every picture: his bones back to what his clips left them at. */
  const putBack = (p: Person3D) => {
    const m = kept.get(p);
    if (!m?.size) return;
    m.forEach(([x, r], b) => { b.position.copy(x); b.quaternion.copy(r); });
    m.clear();
  };
  /** Turn a bone about an axis of his own body (x to his left, y up, z the way he faces), degrees. Only the turns between his root and the bone are worked out (every man, every picture). */
  const lean = (p: Person3D, name: string, axis: readonly [number, number, number], deg: number) => {
    const bone = p.bones[name];
    if (!bone?.parent) return;
    keep(p, bone);
    up.identity();
    for (let o: THREE_NS.Object3D | null = bone.parent; o && o !== p.root; o = o.parent) up.premultiply(o.quaternion);
    up.normalize();
    q.setFromAxisAngle(a.fromArray(axis), (deg * Math.PI) / 180).multiply(up);
    bone.quaternion.premultiply(q.premultiply(up.invert())).normalize();
  };
  /** For the tests: the most any bone is turned from the clip's own now (degrees), and the most any bone is off its true size (1 = right). */
  const laid = (p: Person3D): { turn: number; size: number } => {
    let turn = 0, size = 1;
    kept.get(p)?.forEach(([, r], b) => { turn = Math.max(turn, (2 * Math.acos(Math.min(1, Math.abs(r.dot(b.quaternion)) / (r.length() * b.quaternion.length()))) * 180) / Math.PI); });
    for (const b of Object.values(p.bones)) { const l = b.quaternion.length(); size = Math.max(size, l, 1 / l); }
    return { turn, size };
  };
  return { keep, putBack, lean, laid };
}
export type Lean = ReturnType<typeof createLean>;
