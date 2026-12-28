/** A match body with its clips, off the files on disk, for measuring (strideRun.mts). */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { readFileSync } from "node:fs";
import { loadPeople3d, makePerson3d, type Person3D } from "../../lib/star/people3d";
import { addClips, clipInfo, loadAnims3d } from "../../lib/star/three3d/footballAnims";
function strip(raw: Buffer): ArrayBuffer {
  const jl = raw.readUInt32LE(12); const js = JSON.parse(raw.subarray(20, 20 + jl).toString());
  delete js.textures; delete js.images; delete js.samplers;
  for (const m of js.materials ?? []) { delete m.occlusionTexture; delete m.normalTexture; delete m.emissiveTexture; if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; } }
  const f = (e: string) => e !== "EXT_texture_webp" && e !== "KHR_texture_basisu";
  js.extensionsUsed = (js.extensionsUsed ?? []).filter(f); js.extensionsRequired = (js.extensionsRequired ?? []).filter(f);
  const jb = Buffer.from(JSON.stringify(js)), pad = Buffer.alloc((4 - (jb.length % 4)) % 4, 0x20), rest = raw.subarray(20 + jl), head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + jb.length + pad.length + rest.length, 8); head.writeUInt32LE(jb.length + pad.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const g = Buffer.concat([head, jb, pad, rest]); return g.buffer.slice(g.byteOffset, g.byteOffset + g.byteLength) as ArrayBuffer;
}
export const loader = { setMeshoptDecoder() { return this; }, async loadAsync(u: string) { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder as never); return new Promise((r, j) => l.parse(strip(readFileSync("public" + u.split("?")[0])), "", r, j)); } };
export async function body(head = "h1", pre?: (p: Person3D) => void) {
  const anims = await loadPeople3d(loader as never, "anims", "new"), fb = await loadAnims3d(loader as never, "football");
  const model = await loadPeople3d(loader as never, "player", "new", [head as never]);
  const p = makePerson3d(THREE as never, SkeletonUtils as never, model, anims, { who: "you", toonHead: head, toonBody: "c1", outline: 0 } as never);
  pre?.(p); addClips(THREE as never, p, fb);
  const pose = (clip: string, t: number, pin = true) => {
    for (const a of Object.values(p.actions)) a.stop();
    p.rest.forEach(([pos, q], b) => { b.position.copy(pos); b.quaternion.copy(q); });
    const a = p.actions[clip]; a.enabled = true; a.play(); a.setEffectiveWeight(1); a.time = Math.max(1e-4, Math.min(t, a.getClip().duration - 1e-3)); p.mixer.update(0);
    if (pin) { const r = p.rest.get(p.bones.Hips)![0]; p.bones.Hips.position.x = r.x; p.bones.Hips.position.z = r.z; }
    p.root.updateMatrixWorld(true);
  };
  const at = (n: string) => p.bones[n].getWorldPosition(new THREE.Vector3());
  return { p, fb, pose, at, info: (n: string) => clipInfo(fb as never, n)! };
}
export { THREE };
