/**
 * THE BODIES THE CELEBRATIONS ARE MADE FOR, as numbers Python can read (tools/celebrations3d/body.py).
 *
 *   npx tsx tools/celebrations3d/skin.mts out.json [body.glb ...]     (default: the six player heads)
 *
 * For each body, exactly as the game builds it (people3d.ts: its hip joints fitted, three3d/hipFit.ts):
 * every bone's place at rest, and every skin point of the standing body (place, facing) with the bones it
 * hangs on and how much on each, so a bent knee is as thick here as it is in the game.
 * The performances are solved on these bones, stood on the grass with this skin, and checked for one body
 * part inside another with it (RUL-3D-005).
 */
import * as THREE from "three";
import { writeFileSync } from "node:fs";
import { nodeBody, parse, stripped } from "../motionref/nodeBody.mts";
import { fitHipJoints } from "../../lib/star/three3d/hipFit";

const [out, ...rest] = process.argv.slice(2);
const files = rest.length ? rest : ["p1", "p2", "p3", "p4", "p5", "p6"].map((n) => `public/star/people3d/toon-${n}.glb`);
const anims = await parse(stripped("public/star/people3d/anims.glb"));
const res: Record<string, unknown> = {};
for (const f of files) {
  const nb = await nodeBody(f);
  // the build scale is the game's own business (it scales the whole man): measured here at 1
  nb.inner.scale.set(1, 1, 1);
  nb.root.updateMatrixWorld(true);
  // people3d fits the hip joints BEFORE it scales the head and hands
  const keep = ["neck", "Head", "LeftHand", "RightHand"].map((n) => [nb.bones[n], nb.bones[n]?.scale.clone()] as const);
  for (const [b] of keep) b?.scale.set(1, 1, 1);
  nb.root.updateMatrixWorld(true);
  const report = fitHipJoints(THREE as never, nb.root, nb.body, anims.scene);
  for (const [b, s] of keep) if (b && s) b.scale.copy(s);
  nb.root.updateMatrixWorld(true);
  const geo = nb.body.geometry, pos = geo.getAttribute("position"), nor = geo.getAttribute("normal"), si = geo.getAttribute("skinIndex"), sw = geo.getAttribute("skinWeight");
  const names = nb.body.skeleton.bones.map((b) => b.name);
  const bones: Record<string, { p: number[]; q: number[] }> = {};
  const skin: number[][] = [];
  for (const [n, b] of Object.entries(nb.bones)) {
    const p = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), q = b.getWorldQuaternion(new THREE.Quaternion());
    bones[n] = { p: p.toArray().map((v) => +v.toFixed(5)), q: q.toArray().map((v) => +v.toFixed(6)) };
  }
  const v = new THREE.Vector3(), n3 = new THREE.Vector3(), NM = new THREE.Matrix3().getNormalMatrix(nb.body.matrixWorld);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos as THREE.BufferAttribute, i); nb.body.applyBoneTransform(i, v); v.applyMatrix4(nb.body.matrixWorld);
    n3.fromBufferAttribute(nor as THREE.BufferAttribute, i).applyMatrix3(NM).normalize();
    const row = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4), +n3.x.toFixed(2), +n3.y.toFixed(2), +n3.z.toFixed(2)];
    for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > 0.004) row.push(si.getComponent(i, k), +w.toFixed(3)); }
    skin.push(row);
  }
  const meta = nb.meta as { hands?: unknown; kit?: unknown; face?: unknown };
  res[f.split("/").pop()!.replace(".glb", "")] = { bones, names, skin, hands: meta.hands, kit: meta.kit, face: meta.face, fit: report };
  console.log(f, "points", pos.count, "hips", JSON.stringify(report));
}
writeFileSync(out, JSON.stringify(res));
