/**
 * KNEE LINE: every 3D body (men, builds, suits, women, kids), every clip that stands: how far each knee sits to the side of
 * its own hip-to-ankle line (cm, + = outwards), judged the way the foot points, how much the knee bends, how the feet
 * stand and whether they slide. The same measure tests/star/standKnees.mts holds the game to.
 *   npx tsx scripts/people3d/kneeLine.mts [clip ...]      HEADS=h1,w1  WHO=name  STAND=0 (the clips as the files have them)
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { readFileSync } from "node:fs";
import { loadPeople3d, makePerson3d, type Person3D } from "../../lib/star/people3d";
import { addClips, loadAnims3d } from "../../lib/star/three3d/footballAnims";
import { TOON_ALL_HEADS, type ToonHead } from "../../lib/star/style3d/toon/bodies";
import { loadWoman3d, womanAnims } from "../../lib/star/people/women3d";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

export function strip(raw: Buffer): ArrayBuffer {
  const jl = raw.readUInt32LE(12);
  const js = JSON.parse(raw.subarray(20, 20 + jl).toString());
  delete js.textures; delete js.images; delete js.samplers;
  for (const m of js.materials ?? []) { delete m.occlusionTexture; delete m.normalTexture; delete m.emissiveTexture; if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; } }
  const ok = (e: string) => e !== "EXT_texture_webp" && e !== "KHR_texture_basisu";
  js.extensionsUsed = (js.extensionsUsed ?? []).filter(ok); js.extensionsRequired = (js.extensionsRequired ?? []).filter(ok);
  const jb = Buffer.from(JSON.stringify(js)); const pad = Buffer.alloc((4 - (jb.length % 4)) % 4, 0x20);
  const rest = raw.subarray(20 + jl), head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + jb.length + pad.length + rest.length, 8); head.writeUInt32LE(jb.length + pad.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const glb = Buffer.concat([head, jb, pad, rest]);
  return glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength) as ArrayBuffer;
}
export const loader = {
  setMeshoptDecoder() { return this; },
  async loadAsync(url: string) {
    const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder as never);
    return new Promise((res, rej) => l.parse(strip(readFileSync("public" + url.split("?")[0])), "", res, rej));
  },
};
export const OWN = ["w1", "w2", "w3", "k1", "k2"] as const;
export const ALL_BODIES: string[] = [...TOON_ALL_HEADS, ...OWN];

let anims: GLTF | null = null, fb: GLTF | null = null;
/** One person of a body file, with every clip he has in the game. */
export async function personOf(body: string, who = `t-${body}`, you = false): Promise<Person3D> {
  anims ??= await loadPeople3d(loader as never, "anims", "new"); fb ??= await loadAnims3d(loader as never, "football");
  const own = (OWN as readonly string[]).includes(body);
  const model = own ? await loadWoman3d(loader as never, body as never) : await loadPeople3d(loader as never, "player", "new", [body as ToonHead]);
  const p = makePerson3d(THREE, SkeletonUtils as never, model, own ? womanAnims(anims, body as never, THREE) : anims, { who, you, toonHead: own ? "h3" : body, toonBody: "c2", outline: 0 } as never);
  addClips(THREE, p, fb);
  return p;
}
export interface Knees { out: [number, number]; bend: [number, number]; ankles: number; hips: number; knees: number; slide: number; kneeSwing: number; soles: number; stands: boolean }
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
/** Worst over the clip: each knee outside its line (cm, L then R), mean bend (degrees), spacing (cm), how far an ankle travels (cm). */
export function kneesOf(p: Person3D, name: string, n = 24): Knees {
  const B = p.bones, a = p.actions[name], D = a.getClip().duration;
  p.mixer.stopAllAction();
  a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play();
  const legs = (["Left", "Right"] as const).map((S) => ({ h: B[`${S}UpLeg`], k: B[`${S}Leg`], f: B[`${S}Foot`], t: B[`${S}ToeBase`], sg: S === "Left" ? 1 : -1 }));
  const r: Knees = { out: [0, 0], bend: [0, 0], ankles: 0, hips: 0, knees: 0, slide: 0, kneeSwing: 0, soles: 0, stands: true };
  const at: THREE.Vector3[][] = [[], []], kn: THREE.Vector3[][] = [[], []];
  for (let i = 0; i < n; i++) {
    p.mixer.setTime(Math.max(1e-4, (i / n) * D)); p.root.updateMatrixWorld(true);
    legs.forEach((l, s) => {
      const h = wp(l.h), k = wp(l.k), f = wp(l.f), t = wp(l.t);
      const line = f.clone().sub(h), len = line.length(); line.normalize();
      const fw = t.sub(f); fw.y = 0; fw.sub(line.clone().multiplyScalar(fw.dot(line))).normalize();
      const side = fw.clone().cross(line).normalize(); // checked below: outwards for the left
      const o = k.clone().sub(h).dot(side) * 100 * (side.x * l.sg > 0 ? 1 : -1);
      if (Math.abs(o) > Math.abs(r.out[s])) r.out[s] = o;
      r.bend[s] += (180 - (h.clone().sub(k).angleTo(f.clone().sub(k)) * 180) / Math.PI) / n;
      if (len < 0.9 * (h.distanceTo(k) + k.distanceTo(f)) || line.y > -0.94) r.stands = false;
      at[s].push(f); kn[s].push(k);
    });
    r.ankles += (wp(B.LeftFoot).x - wp(B.RightFoot).x) * 100 / n; r.knees += (wp(B.LeftLeg).x - wp(B.RightLeg).x) * 100 / n; r.hips += (wp(B.LeftUpLeg).x - wp(B.RightUpLeg).x) * 100 / n;
  }
  const travel = (v: THREE.Vector3[]) => Math.max(...v.map((q) => q.distanceTo(v[0]))) * 100;
  r.slide = Math.max(travel(at[0]), travel(at[1])); r.kneeSwing = Math.max(travel(kn[0]), travel(kn[1]));
  if (r.slide > 12) r.stands = false;
  return r;
}
if (process.argv[1]?.includes("kneeLine")) {
  const asked = process.argv.slice(2), f1 = (x: number) => x.toFixed(1).padStart(6);
  for (const b of process.env.HEADS?.split(",") ?? (asked.length ? ALL_BODIES : ["h1"])) {
    const p = await personOf(b, process.env.WHO);
    for (const c of asked.length ? asked : Object.keys(p.actions).sort()) {
      if (!p.actions[c]) { console.log(b, c, "missing"); continue; }
      const r = kneesOf(p, c);
      if (!asked.length && !r.stands) continue;
      console.log(`${b} ${c.padEnd(20)} outside L ${f1(r.out[0])} R ${f1(r.out[1])}  bend ${f1(r.bend[0])} ${f1(r.bend[1])}  hips ${f1(r.hips)} knees ${f1(r.knees)} ankles ${f1(r.ankles)}  slide ${f1(r.slide)} knee moves ${f1(r.kneeSwing)}`);
    }
  }
}
