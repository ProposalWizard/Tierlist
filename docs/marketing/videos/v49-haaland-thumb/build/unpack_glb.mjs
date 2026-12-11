// Unpack a meshopt-packed GLB into a plain GLB Blender 4.0 can import.
// Uses only the meshoptimizer decoder already in node_modules. No installs.
//   node unpack_glb.mjs in.glb out.glb
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire("/home/user/Tierlist/package.json");
const { MeshoptDecoder } = require("meshoptimizer");
await MeshoptDecoder.ready;
const [inp, out] = process.argv.slice(2);
const buf = fs.readFileSync(inp);
let off = 12, json = null, bin = null;
while (off < buf.length) {
  const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4);
  const data = buf.subarray(off + 8, off + 8 + len);
  if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8")); else bin = data;
  off += 8 + len;
}
const chunks = []; let total = 0;
for (const bv of json.bufferViews) {
  const e = bv.extensions?.EXT_meshopt_compression;
  let data;
  if (e) {
    const src = bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength);
    data = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(data, e.count, e.byteStride, src, e.mode, e.filter || "NONE");
    delete bv.extensions.EXT_meshopt_compression;
    if (!Object.keys(bv.extensions).length) delete bv.extensions;
  } else data = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
  bv.buffer = 0; bv.byteOffset = total; bv.byteLength = data.length;
  chunks.push(Buffer.from(data)); total += data.length;
  const pad = (4 - (total % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); total += pad; }
}
json.buffers = [{ byteLength: total }];
for (const k of ["extensionsUsed", "extensionsRequired"]) if (json[k]) { json[k] = json[k].filter((x) => x !== "EXT_meshopt_compression"); if (!json[k].length) delete json[k]; }
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + total, 8);
const h1 = Buffer.alloc(8); h1.writeUInt32LE(js.length, 0); h1.writeUInt32LE(0x4e4f534a, 4);
const h2 = Buffer.alloc(8); h2.writeUInt32LE(total, 0); h2.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(out, Buffer.concat([head, h1, js, h2, ...chunks]));
console.log("wrote", out, total, "ext:", json.extensionsUsed, json.extensionsRequired);
