// A head file's own mesh (rest places in metres, where each corner sits on its picture, the triangles) as JSON for paint.py.
//   node tools/faces3d/geo.mjs public/star/people3d/toon-p3.glb > out.json
import fs from "node:fs";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
await MeshoptDecoder.ready;
const d = fs.readFileSync(process.argv[2]), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n)), bin = d.subarray(28 + n);
const view = (i) => { const v = j.bufferViews[i], c = v.extensions?.EXT_meshopt_compression; if (!c) return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
  const out = new Uint8Array(c.count * c.byteStride); MeshoptDecoder.decodeGltfBuffer(out, c.count, c.byteStride, bin.subarray(c.byteOffset ?? 0, (c.byteOffset ?? 0) + c.byteLength), c.mode, c.filter); return Buffer.from(out.buffer); };
const read = (i) => { const a = j.accessors[i], v = view(a.bufferView), k = { SCALAR: 1, VEC2: 2, VEC3: 3, MAT4: 16 }[a.type], [sz, get, div] = { 5126: [4, "readFloatLE", 1], 5125: [4, "readUInt32LE", 1], 5123: [2, "readUInt16LE", 65535], 5122: [2, "readInt16LE", 32767], 5121: [1, "readUInt8", 255], 5120: [1, "readInt8", 127] }[a.componentType];
  const bv = j.bufferViews[a.bufferView], st = bv.extensions?.EXT_meshopt_compression?.byteStride ?? bv.byteStride ?? sz * k, o = []; for (let q = 0; q < a.count; q++) for (let c = 0; c < k; c++) o.push(v[get]((a.byteOffset ?? 0) + q * st + c * sz) / (a.normalized ? div : 1)); return o; };
const node = j.nodes.find((x) => x.mesh !== undefined), pr = j.meshes[node.mesh].primitives[0], mat = j.materials[pr.material], tt = mat.pbrMetallicRoughness.baseColorTexture.extensions?.KHR_texture_transform;
const pos = read(pr.attributes.POSITION), uv = read(pr.attributes.TEXCOORD_0); if (tt) for (let i = 0; i < uv.length; i += 2) { uv[i] = uv[i] * (tt.scale?.[0] ?? 1) + (tt.offset?.[0] ?? 0); uv[i + 1] = uv[i + 1] * (tt.scale?.[1] ?? 1) + (tt.offset?.[1] ?? 0); }
// (a packed file keeps its places in -1..1: any joint's rest place times its bind matrix brings them back to metres)
{ const { Matrix4, Vector3, Quaternion } = await import("three"), sk = j.skins[node.skin], up = new Map(); j.nodes.forEach((x, i) => x.children?.forEach((c) => up.set(c, i)));
  const loc = (x) => x.matrix ? new Matrix4().fromArray(x.matrix) : new Matrix4().compose(new Vector3(...(x.translation ?? [0, 0, 0])), new Quaternion(...(x.rotation ?? [0, 0, 0, 1])), new Vector3(...(x.scale ?? [1, 1, 1])));
  const M = new Matrix4().fromArray(read(sk.inverseBindMatrices).slice(0, 16)); for (let i = sk.joints[0]; i !== undefined; i = up.get(i)) M.premultiply(loc(j.nodes[i]));
  const v = new Vector3(); for (let i = 0; i < pos.length; i += 3) { v.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(M); pos[i] = +v.x.toFixed(5); pos[i + 1] = +v.y.toFixed(5); pos[i + 2] = +v.z.toFixed(5); } }
process.stdout.write(JSON.stringify({ pos, uv, idx: read(pr.indices) }));
