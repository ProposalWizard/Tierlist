/**
 * The match man, exactly as the 3D match builds him, for the skill move builder (Python).
 *
 *   npx tsx tools/skillmoves/dump_body.mts <out dir> [toon-p1 …]
 *
 * Writes <out>/<name>.json (bones after the game's own hip fit, kit lines) and <name>.bin (the skin).
 * No browser: nodeBody.mts opens the file, lib/star/three3d/hipFit.ts moves the hip joints as makePerson3d does,
 * and the match's own build (HOME_MATCH_BUILD: head, neck, across) goes on last, as style3d/engineView.ts does.
 */
import * as THREE from "three";
import { writeFileSync, mkdirSync } from "node:fs";
import { nodeBody, parse, stripped } from "../motionref/nodeBody.mts";
import { fitHipJoints } from "../../lib/star/three3d/hipFit";
import { HOME_MATCH_BUILD } from "../../lib/star/style3d/toon/shader";

const [out, ...names] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const anims = await parse(stripped("public/star/people3d/anims.glb"));
for (const name of names.length ? names : ["toon-p1"]) {
  const b = await nodeBody(`public/star/people3d/${name}.glb@c1`);
  // back to the file's own pose and size: the fit is made before the build
  b.inner.scale.set(1, 1, 1);
  for (const n of ["neck", "Head", "LeftHand", "RightHand"]) b.bones[n]?.scale.set(1, 1, 1);
  b.root.updateMatrixWorld(true);
  const meta = b.meta as { quant?: { scale: number; offset: [number, number, number] }; kit: Record<string, number>; skinAvg: number[]; hairAvg: number[] };
  const g = b.body.geometry;
  const n = g.getAttribute("position").count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2), J = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  const q = meta.quant ?? { scale: 1, offset: [0, 0, 0] as [number, number, number] };
  // 16-bit positions back to metres (people3d.ts dequantize), the bind matrices losing the same step
  const pos = g.getAttribute("position"), nor = g.getAttribute("normal"), uv = g.getAttribute("uv"), si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight");
  for (let i = 0; i < n; i++) {
    P[i * 3] = pos.getX(i) * q.scale + q.offset[0]; P[i * 3 + 1] = pos.getY(i) * q.scale + q.offset[1]; P[i * 3 + 2] = pos.getZ(i) * q.scale + q.offset[2];
    const l = Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i)) || 1;
    N[i * 3] = nor.getX(i) / l; N[i * 3 + 1] = nor.getY(i) / l; N[i * 3 + 2] = nor.getZ(i) / l;
    UV[i * 2] = uv.getX(i); UV[i * 2 + 1] = uv.getY(i);
    for (let k = 0; k < 4; k++) { J[i * 4 + k] = si.getComponent(i, k); W[i * 4 + k] = sw.getComponent(i, k); }
  }
  if (meta.quant) {
    const inv = new THREE.Matrix4().makeScale(q.scale, q.scale, q.scale).setPosition(...q.offset).invert();
    b.body.skeleton.boneInverses = b.body.skeleton.boneInverses.map((m) => m.clone().multiply(inv));
  }
  const fit = fitHipJoints(THREE, b.root, b.body, anims.scene);
  b.root.updateMatrixWorld(true);
  const L = HOME_MATCH_BUILD.look;
  const scaleOf: Record<string, [number, number, number]> = { neck: [L.neck, 1, L.neck], Head: [L.head / L.neck, L.head, L.head / L.neck] };
  const nodes: { name: string; parent: string | null; t: number[]; r: number[]; s: number[]; look: number[] }[] = [];
  b.inner.traverse((o) => {
    if (o === b.inner || (o as THREE.SkinnedMesh).isMesh) return;
    nodes.push({ name: o.name, parent: o.parent && o.parent !== b.inner ? o.parent.name : null, t: o.position.toArray(), r: o.quaternion.toArray() as number[], s: o.scale.toArray(), look: scaleOf[o.name] ?? [1, 1, 1] });
  });
  const idx = Uint32Array.from(g.getIndex()!.array as ArrayLike<number>);
  writeFileSync(`${out}/${name}.json`, JSON.stringify({
    name, verts: n, tris: idx.length / 3, fit, nodes, kit: meta.kit, skinAvg: meta.skinAvg, hairAvg: meta.hairAvg,
    joints: b.body.skeleton.bones.map((x) => x.name), inverses: b.body.skeleton.boneInverses.map((m) => m.toArray()), bind: b.body.bindMatrix.toArray(),
    build: [0.95 * HOME_MATCH_BUILD.across[0], 1, 0.95 * HOME_MATCH_BUILD.across[2]],
  }));
  writeFileSync(`${out}/${name}.bin`, Buffer.concat([P, N, UV, W, J, idx].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))));
  console.log(name, n, "points", idx.length / 3, "triangles, hip fit", fit);
}
