/**
 * HOW FAR A FOOT IS ROLLED OVER (28 Dec 2026: Home's fist pump showed his black sole). For every clip that stands or
 * celebrates on the spot: the worst sideways roll of each boot, and how far its toe cap points up at the sky (the sole seen
 * from the front), while that ankle is within 4 cm of its standing height, against the body's own rest pose.
 *   npx tsx scripts/people3d/footRoll.mts [body] [clip,clip…]
 */
import { pathToFileURL } from "node:url";
import * as THREE from "three";
import { personOf } from "./kneeLine.mts";

export interface Roll { roll: number; pitch: number; at: number }
type P = Awaited<ReturnType<typeof personOf>>;
export function footRoll(p: P, clip: string, low = 0.04): [Roll, Roll] | null {
  if (!p.actions[clip]) return null;
  const wq = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion()), wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
  p.mixer.stopAllAction();
  p.rest.forEach(([v, q], b) => { b.position.copy(v); b.quaternion.copy(q); });
  p.root.updateMatrixWorld(true);
  const names = ["Left", "Right"] as const;
  const rest = names.map((s) => { const a = wp(p.bones[`${s}Foot`]), f = wp(p.bones[`${s}ToeBase`]).sub(a); f.y = 0; return { q: wq(p.bones[`${s}Foot`]), y: a.y, f: f.normalize(), tq: wq(p.bones[`${s}ToeBase`]) }; });
  const a = p.actions[clip], dur = a.getClip().duration, N = Math.ceil(dur * 30);
  const out = names.map(() => ({ roll: 0, pitch: 0, at: 0 })) as [Roll, Roll];
  a.reset().play(); a.setEffectiveWeight(1);
  for (let i = 0; i <= N; i++) {
    a.time = Math.min((i / N) * dur, dur - 1e-3); p.mixer.update(0); p.root.updateMatrixWorld(true);
    names.forEach((s, j) => {
      if (wp(p.bones[`${s}Foot`]).y > rest[j].y + low) return;
      const D = wq(p.bones[`${s}Foot`]).multiply(rest[j].q.clone().invert());
      const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), rest[j].f).applyQuaternion(D);
      const roll = Math.asin(Math.max(-1, Math.min(1, side.y))) * 180 / Math.PI, tf = rest[j].f.clone().applyQuaternion(wq(p.bones[`${s}ToeBase`]).multiply(rest[j].tq.clone().invert())), pitch = Math.asin(Math.max(-1, Math.min(1, tf.y))) * 180 / Math.PI;
      if (Math.abs(roll) > Math.abs(out[j].roll)) { out[j].roll = roll; out[j].at = a.time; }
      if (pitch > out[j].pitch) out[j].pitch = pitch;
    });
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const p = await personOf(process.argv[2] ?? "h1", undefined);
  const list = process.argv[3]?.split(",") ?? Object.keys(p.actions).sort();
  for (const c of list) { const r = footRoll(p, c); if (r) console.log(`${c.padEnd(26)} L roll ${r[0].roll.toFixed(0).padStart(4)}° (${r[0].at.toFixed(1)}s) toe cap up ${r[0].pitch.toFixed(0).padStart(3)}°   R roll ${r[1].roll.toFixed(0).padStart(4)}° (${r[1].at.toFixed(1)}s) toe cap up ${r[1].pitch.toFixed(0).padStart(3)}°`); }
}
