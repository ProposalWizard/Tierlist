/**
 * NO FACE ON THE BACK OF THE NECK (25 Dec 2026: a shouting man's open mouth was painted a second time on the back of a
 * slim neck). On every Style A head the game ships, at the slimmest and the widest neck: how much of the drawn face may
 * land on the back half of the neck (faceIdShader.ts FI_DRAW), and that the front of the face keeps all of it.
 *   npx tsx tests/star/facePaintBack.mts
 */
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { nodeLoader } from "../../scripts/fit3d/nodeGltf";
import { BENCH_HEADS, makeBenchPerson } from "../../scripts/fit3d/benchPeople";
import { loadPeople3d } from "../../lib/star/people3d";
import { FACE_PAINT_BACK, FI_DRAW } from "../../lib/star/style3d/toon/faceIdShader";
import { TOON_FACE_FILE_LANDMARKS } from "../../lib/star/style3d/toon/faceFileLandmarks";
import { TOON_FACE_LANDMARKS } from "../../lib/star/style3d/toon/faceLandmarks";

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let bad = 0;
const ok = (is: boolean, what: string) => { if (!is) { bad++; console.log(`  FAIL ${what}`); } };
ok(FI_DRAW.includes(`fiFront *= smoothstep(${FACE_PAINT_BACK[0].toFixed(2)}, ${FACE_PAINT_BACK[1].toFixed(2)}, vRestN.z)`), "the drawing is still held off what looks backwards");

const anims = await loadPeople3d(nodeLoader, "anims", "new");
for (const h of BENCH_HEADS) {
  const p = await makeBenchPerson(THREE as never, SkeletonUtils, nodeLoader, anims, h);
  const lm = (TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? TOON_FACE_LANDMARKS[p.toonHead!])!;
  const g = p.body.geometry, P = g.getAttribute("position"), N = g.getAttribute("normal"), jz = p.meta.joints.Head?.[2] ?? 0.045, collar = p.meta.kit.collarY;
  let back = 0, face = 1, neck = 0, was = 0;
  for (const slim of [0.7, 1, 1.2]) for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), nz = N.getZ(i), onNeck = y > collar - 0.01 && y < lm.chinY + 0.005;
    // (a slimmer neck: its skin nearer its own middle)
    const mid = jz - 0.01, z = onNeck ? mid + (P.getZ(i) - mid) * slim : P.getZ(i);
    const old = smooth(jz - 0.02, jz + 0.01, z), now = old * smooth(FACE_PAINT_BACK[0], FACE_PAINT_BACK[1], nz);
    if (onNeck && nz < -0.6 && Math.abs(x) < 0.05) { neck++; back = Math.max(back, now); was = Math.max(was, old); }
    // the face itself: everything forward of the ears that looks forwards or to the side
    if (y > lm.chinY && y < lm.browY && Math.abs(x) < 0.09 && z > jz + 0.03 && nz > -0.1) face = Math.min(face, now);
  }
  ok(neck > 0, `${h.id}: no back of the neck found`);
  ok(back < 0.01, `${h.id}: face paint on the back of the neck, ${(back * 100).toFixed(0)}%`);
  ok(face > 0.99, `${h.id}: the face lost some of its paint, ${(face * 100).toFixed(0)}% left`);
  console.log(`  ${h.id.padEnd(4)} back of the neck: ${(was * 100).toFixed(0)}% before, ${(back * 100).toFixed(0)}% now; face ${(face * 100).toFixed(0)}%`);
}
console.log(bad ? `${bad} failed` : "all good");
process.exit(bad ? 1 : 0);
