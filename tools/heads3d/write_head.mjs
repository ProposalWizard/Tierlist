#!/usr/bin/env node
/**
 * A sculpted head (sculpt.py's arrays and pictures) back into a Style A head file. The skeleton, the clothes' part of the
 * picture and every joint stay the base file's; positions, normals, UVs, weights, triangles, picture and mask are replaced.
 *   node tools/heads3d/write_head.mjs BASE.glb DIR OUT.glb --tools=<dir with @gltf-transform, meshoptimizer, sharp>
 * Then pack it: node scripts/perf3d/shrink-models.mjs --tools=… star/people3d/OUT.glb
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [base, dir, out] = args.filter((a) => !a.startsWith("--"));
const req = createRequire(path.join(path.resolve(opt("tools") ?? process.env.SHRINK_TOOLS ?? "."), "noop.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions"), { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer"), sharp = req("sharp");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(base), root = doc.getRoot(), scene = root.listScenes()[0], ex = structuredClone(scene.getExtras()), q = ex.quant;
const body = root.listNodes().find((n) => n.getName() === "Body"), prim = body.getMesh().listPrimitives()[0];
const f32 = (n) => { const b = fs.readFileSync(path.join(dir, n)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const put = (sem, arr) => prim.getAttribute(sem).setArray(arr).setNormalized(false);
put("POSITION", f32("pos.f32")); put("NORMAL", f32("nor.f32")); put("TEXCOORD_0", f32("uv.f32")); put("WEIGHTS_0", f32("weights.f32"));
{ const b = fs.readFileSync(path.join(dir, "joints.u16")); prim.getAttribute("JOINTS_0").setArray(new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); }
{ const b = fs.readFileSync(path.join(dir, "idx.u32")); prim.getIndices().setArray(new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); }
// the packed file's bind matrices carry its 16-bit packing: back to metres (as tools/hair3d/reshape_heads.mjs)
const ibm = body.getSkin().getInverseBindMatrices(), IB = new Float32Array(ibm.getCount() * 16);
for (let k = 0; k < ibm.getCount(); k++) {
  const m = ibm.getElement(k, []), o = q.offset, s = q.scale, c3 = [0, 1, 2, 3].map((r) => m[12 + r] - (m[r] * o[0] + m[4 + r] * o[1] + m[8 + r] * o[2]) / s);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 4; r++) IB[k * 16 + c * 4 + r] = m[c * 4 + r] / s;
  IB.set(c3, k * 16 + 12);
}
ibm.setArray(IB);
for (const e of root.listExtensionsUsed()) if (["EXT_meshopt_compression", "KHR_mesh_quantization"].includes(e.extensionName)) e.dispose();
const mat = prim.getMaterial();
for (const [tex, name] of [[mat.getBaseColorTexture(), "color.png"], [mat.getOcclusionTexture(), "mask.png"]]) tex.setImage(await sharp(path.join(dir, name)).png().toBuffer()).setMimeType("image/png");
delete ex.quant;
Object.assign(ex, JSON.parse(fs.readFileSync(path.join(dir, "extras.json"), "utf8")), { model: path.basename(out, ".glb") });
scene.setExtras(ex);
await io.write(out, doc);
console.log(`${out}: ${prim.getAttribute("POSITION").getCount()} points, ${prim.getIndices().getCount() / 3} triangles`);
