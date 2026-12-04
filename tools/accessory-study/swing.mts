/**
 * Does the cap swing with the head the way the face does? For each bench head and pose, where the cap's band front
 * and peak tip sit against the face's own skin (the brow and the eyes), in the face's frame, both skinned exactly as
 * the game draws them. A cap that moves with the face gives the same numbers in every pose.
 *
 *   npx tsx tools/accessory-study/swing.mts [h1,m1,…]
 *
 * Prints, per head: pose, band front over brow (mm, along the face's up), peak tip over the eyes (mm), the peak's
 * tilt down from the face's forward line (degrees), how far the cap turned against the face (degrees), and how far the
 * band's front is from the forehead skin it sat on (mm: the same in every pose = the cap moves with the skull).
 */
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { nodeLoader } from "../../scripts/fit3d/nodeGltf";
import { BENCH_HEADS, benchItems, makeBenchPerson, poseBench, type BenchPose } from "../../scripts/fit3d/benchPeople";
import { loadPeople3d, poseRest } from "../../lib/star/people3d";
import { bodyFit } from "../../lib/star/style3d/fit/attach";

const anims = await loadPeople3d(nodeLoader, "anims", "new");
const want = (process.argv[2] ?? "h1,h3,h5,m1,w2").split(",");
const item = benchItems(null).find((i) => i.id === "cap")!;
const v = () => new THREE.Vector3();

function nearest(m: THREE.SkinnedMesh, at: THREE.Vector3, filt?: (p: THREE.Vector3) => boolean) {
  const pa = m.geometry.getAttribute("position"), p = v();
  let best = -1, bd = 1e9;
  for (let i = 0; i < pa.count; i++) {
    p.fromBufferAttribute(pa, i);
    if (filt && !filt(p)) continue;
    const d = p.distanceToSquared(at);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
const world = (m: THREE.SkinnedMesh, i: number) => { const p = v(); m.getVertexPosition(i, p); return p.applyMatrix4(m.matrixWorld); };

for (const id of want) {
  const h = BENCH_HEADS.find((x) => x.id === id);
  if (!h) continue;
  const p = await makeBenchPerson(THREE, SkeletonUtils, nodeLoader, anims, h);
  poseRest(p);
  const hf = bodyFit(p)!.head;
  const worn = item.put(THREE, p)!;
  const cap = worn.objects[0] as THREE.SkinnedMesh;
  const body = p.body as THREE.SkinnedMesh;
  const mm = (a: number[]) => new THREE.Vector3(a[0] / 1000, a[1] / 1000, a[2] / 1000);
  // face points on the body skin (bind): brow, the two eyes' level, the chin
  const iBrow = nearest(body, mm(hf.brow)), iChin = nearest(body, mm(hf.chin));
  const eL = mm(hf.eye).clone(); const iEye = nearest(body, eL);
  // cap points (bind): the band's front at the middle (lowest crown point in front), the peak's tip
  const cpa = cap.geometry.getAttribute("position");
  let iBand = -1, iTip = -1, bandY = 9, tipZ = -9;
  const q = v(), c = mm(hf.c);
  for (let i = 0; i < cpa.count; i++) {
    q.fromBufferAttribute(cpa, i);
    if (Math.abs(q.x - c.x) > 0.01) continue;
    if (q.z > tipZ) { tipZ = q.z; iTip = i; }
  }
  const tipB = v().fromBufferAttribute(cpa, iTip);
  for (let i = 0; i < cpa.count; i++) {
    q.fromBufferAttribute(cpa, i);
    if (Math.abs(q.x - c.x) > 0.01 || q.z < tipB.z - 0.07 || q.z > tipB.z - 0.03) continue;
    if (q.y < bandY) { bandY = q.y; iBand = i; }
  }
  // the forehead's own skin right under the band's front (carried as the skull is, not as the face is)
  const iSkin = nearest(body, v().fromBufferAttribute(cpa, iBand));
  const rows: string[] = [];
  let ref: THREE.Vector3 | null = null;
  for (const pose of ["stand", "stride", "turned"] as BenchPose[]) {
    poseBench(THREE, p, pose);
    p.root.updateMatrixWorld(true);
    const brow = world(body, iBrow), chin = world(body, iChin), eye = world(body, iEye);
    const band = world(cap, iBand), tip = world(cap, iTip), skin = world(body, iSkin);
    // the face's frame: up = chin → brow; forward = the face's facing (the nose bone's forward, flattened against up)
    const up = brow.clone().sub(chin).normalize();
    const hb = p.bones.Head; const fw = v().set(0, 0, 1).transformDirection(hb.matrixWorld);
    fw.addScaledVector(up, -fw.dot(up)).normalize();
    const FH = brow.distanceTo(chin);
    const capAx = tip.clone().sub(band);
    const capUp = capAx.dot(up), capFw = capAx.dot(fw);
    const tilt = -Math.atan2(capUp, capFw) * 180 / Math.PI;
    if (!ref) ref = new THREE.Vector3(tilt, 0, 0);
    rows.push(`${pose.padEnd(7)} band/brow ${((band.clone().sub(brow)).dot(up) * 1000).toFixed(1).padStart(6)} mm (${((band.clone().sub(brow)).dot(up) / FH).toFixed(2)} FH)  tip/eye ${((tip.clone().sub(eye)).dot(up) * 1000).toFixed(1).padStart(6)} mm  peak down ${tilt.toFixed(1).padStart(5)}°  turned vs face ${(tilt - ref.x).toFixed(1).padStart(5)}°  band off its skin ${(band.distanceTo(skin) * 1000).toFixed(1)} mm`);
  }
  console.log(`${id}\n  ${rows.join("\n  ")}`);
  worn.remove();
}
