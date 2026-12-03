/**
 * Read a game GLB in Node (no browser): three's own loader with the meshopt decoder, the pictures dropped
 * (Node has no image decoder). The same way tests/star/propHold.mts reads the bodies.
 * Used by scripts/fit3d/measure-bodies.mts and tests/star/accessoryFit.mts.
 */
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/** A GLB with its textures and images taken out (the geometry, skin, extras and clips kept). */
export function stripGlb(raw: Buffer): ArrayBuffer {
  const jl = raw.readUInt32LE(12);
  const js = JSON.parse(raw.subarray(20, 20 + jl).toString());
  delete js.textures; delete js.images; delete js.samplers;
  for (const m of js.materials ?? []) {
    delete m.occlusionTexture; delete m.normalTexture; delete m.emissiveTexture;
    if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; }
  }
  const drop = (e: string) => e !== "EXT_texture_webp" && e !== "KHR_texture_basisu";
  js.extensionsUsed = (js.extensionsUsed ?? []).filter(drop);
  js.extensionsRequired = (js.extensionsRequired ?? []).filter(drop);
  const jb = Buffer.from(JSON.stringify(js)); const pad = Buffer.alloc((4 - (jb.length % 4)) % 4, 0x20);
  const rest = raw.subarray(20 + jl);
  const head = Buffer.alloc(20); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4);
  head.writeUInt32LE(20 + jb.length + pad.length + rest.length, 8); head.writeUInt32LE(jb.length + pad.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const glb = Buffer.concat([head, jb, pad, rest]);
  return glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength) as ArrayBuffer;
}

/** A loader shaped like the game's (`loadAsync(url)`), reading public/ from the repo root. */
export const nodeLoader = {
  setMeshoptDecoder() { return this; },
  async loadAsync(url: string): Promise<unknown> {
    const path = url.startsWith("public/") || url.startsWith("/home") ? url : "public" + url.split("?")[0];
    const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder as never);
    return new Promise((res, rej) => l.parse(stripGlb(readFileSync(path)), "", res, rej));
  },
};
