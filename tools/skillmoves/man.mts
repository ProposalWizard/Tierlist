/** The match man for tests and pictures, as makePerson3d leaves him, with the run loops, the kicks and the skill moves. No browser. */
import * as THREE from "three";
import { nodeBody, parse, stripped } from "../motionref/nodeBody.mts";
import { fitHipJoints } from "../../lib/star/three3d/hipFit";
import { HOME_MATCH_BUILD } from "../../lib/star/style3d/toon/shader";
import { addClips } from "../../lib/star/three3d/footballAnims";
import { skillSetOf } from "../../lib/star/style3d/skillClips";
export const T = THREE as never as typeof import("three");
export const set = skillSetOf(T, await parse(stripped("public/star/anims3d/skills.glb")));
const anims = await parse(stripped("public/star/people3d/anims.glb"));
export const loops = await parse(stripped("public/star/anims3d/mocap.glb"));
export const loopInfo = (n: string) => (loops.scene.userData.clips as Record<string, { contact?: number; ball?: number[]; contactPoint?: number[]; plants?: { L: [number, number][]; R: [number, number][] }; speed?: number; duration?: number }>)[n];
export async function man(head: string, file = `toon-p${head.slice(1)}`) {
  const b = await nodeBody(`public/star/people3d/${file}.glb@c1`);
  const s0 = b.inner.scale.clone();
  b.inner.scale.set(1, 1, 1);
  for (const n of ["neck", "Head", "LeftHand", "RightHand"]) b.bones[n]?.scale.set(1, 1, 1);
  b.root.updateMatrixWorld(true);
  const quant = b.meta.quant as { scale: number; offset: [number, number, number] } | undefined;
  if (quant) {
    const pos = b.body.geometry.getAttribute("position"), n = pos.count, P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { P[i * 3] = pos.getX(i) * quant.scale + quant.offset[0]; P[i * 3 + 1] = pos.getY(i) * quant.scale + quant.offset[1]; P[i * 3 + 2] = pos.getZ(i) * quant.scale + quant.offset[2]; }
    b.body.geometry.setAttribute("position", new THREE.BufferAttribute(P, 3));
    const inv = new THREE.Matrix4().makeScale(quant.scale, quant.scale, quant.scale).setPosition(...quant.offset).invert();
    b.body.skeleton.boneInverses = b.body.skeleton.boneInverses.map((m) => m.clone().multiply(inv));
  }
  fitHipJoints(T, b.root, b.body, anims.scene);
  b.inner.scale.copy(s0).multiply(new THREE.Vector3(...HOME_MATCH_BUILD.across));
  b.root.updateMatrixWorld(true);
  const J = b.body.geometry.getAttribute("skinIndex"), W = b.body.geometry.getAttribute("skinWeight"), names = b.body.skeleton.bones.map((x) => x.name);
  const boot: Record<"L" | "R", number[]> = { L: [], R: [] };
  for (let i = 0; i < J.count; i++) {
    let c = 0;
    for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, c)) c = k;
    const m = /^(Left|Right)(Foot|ToeBase)/.exec(names[J.getComponent(i, c)]);
    if (m) boot[m[1] === "Left" ? "L" : "R"].push(i);
  }
  const mixer = new THREE.AnimationMixer(b.inner);
  const rest = new Map(Object.values(b.bones).map((o) => [o, [o.position.clone(), o.quaternion.clone()]] as const));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p: any = { root: b.root, body: b.body, bones: b.bones, mixer, actions: {}, meta: b.meta, rest, hipsRest: b.bones.Hips.position.clone(), unit: 0.01, toonHead: head, hand: b.palm };
  addClips(T, p, loops); addClips(T, p, set.gltf);
  return { b, p, boot };
}
export type Man = Awaited<ReturnType<typeof man>>;
const vtx = new THREE.Vector3();
/** How far that boot's skin is from the ball's (cm; under 0 is inside). */
export const gap = (m: Man, foot: "L" | "R", ball: THREE.Vector3, r: number) => {
  m.b.root.updateMatrixWorld(true);
  let d = 9;
  for (const i of m.boot[foot]) { m.b.body.getVertexPosition(i, vtx); d = Math.min(d, vtx.applyMatrix4(m.b.body.matrixWorld).distanceTo(ball)); }
  return (d - r) * 100;
};
const CANON = { hips: "Hips", spine1: "Spine02", spine2: "Spine01", spine3: "Spine", neck: "neck", head: "Head", shL: "LeftShoulder", armL: "LeftArm", foreL: "LeftForeArm", handL: "LeftHand", shR: "RightShoulder", armR: "RightArm", foreR: "RightForeArm", handR: "RightHand", thighL: "LeftUpLeg", shinL: "LeftLeg", footL: "LeftFoot", toeL: "LeftToeBase", thighR: "RightUpLeg", shinR: "RightLeg", footR: "RightFoot", toeR: "RightToeBase" };
/** This frame, for draw_frames.py. */
export const snap = (m: Man, ball: THREE.Vector3 | null, label = "") => {
  const loc: Record<string, number[]> = {}; for (const [k, n] of Object.entries(CANON)) loc[k] = m.b.bones[n].quaternion.toArray() as number[];
  return { loc, hips: m.b.bones.Hips.position.toArray(), root: [m.b.root.position.x, m.b.root.position.y, m.b.root.position.z, m.b.root.rotation.y], ball: ball ? ball.toArray() : null, label };
};
