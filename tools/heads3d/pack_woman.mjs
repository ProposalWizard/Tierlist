#!/usr/bin/env node
/**
 * A new woman (women.py's arrays and small picture) into her own file, packed: node tools/heads3d/pack_woman.mjs BODY.glb DIR OUT.glb --tools=…
 * The skeleton is her body's own file's. TEXCOORD_1 = how loose each point of hair is, and how it grows (0 out, 1 down).
 */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { snugPositions } from "../women3d/snug.mjs";
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), [base, dir, out] = args.filter((a) => !a.startsWith("--"));
const req = createRequire(path.join(path.resolve(opt("tools") ?? "."), "noop.js"));
const { NodeIO, PropertyType } = req("@gltf-transform/core"), { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } = req("@gltf-transform/extensions"), { reorder, quantize, dedup, prune } = req("@gltf-transform/functions"), { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer"), sharp = req("sharp");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(base), root = doc.getRoot(), scene = root.listScenes()[0], ex = structuredClone(scene.getExtras()), q = ex.quant;
const body = root.listNodes().find((n) => n.getName() === "Body"), prim = body.getMesh().listPrimitives()[0];
const rd = (n, T) => { const b = fs.readFileSync(path.join(dir, n)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const put = (sem, arr) => prim.getAttribute(sem).setArray(arr).setNormalized(false), P = rd("pos.f32", Float32Array), W = rd("weights.f32", Float32Array), J = rd("joints.u16", Uint16Array);
put("POSITION", P); put("NORMAL", rd("nor.f32", Float32Array)); put("TEXCOORD_0", rd("uv.f32", Float32Array)); prim.getIndices().setArray(rd("idx.u32", Uint32Array)); prim.getAttribute("JOINTS_0").setArray(Uint8Array.from(J)).setNormalized(false); { const w8 = new Uint8Array(W.length); for (let i = 0; i < W.length; i += 4) { let m = i, s = 0; for (let k = 0; k < 4; k++) { w8[i + k] = Math.round(W[i + k] * 255); s += w8[i + k]; if (W[i + k] > W[m]) m = i + k; } w8[m] += 255 - s; } prim.getAttribute("WEIGHTS_0").setArray(w8).setNormalized(true); }
{ const s = rd("swing.f32", Float32Array); if (s.some((v) => v > 0)) prim.setAttribute("TEXCOORD_1", doc.createAccessor().setType("VEC2").setArray(Uint8Array.from(s, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255))).setNormalized(true)); }
const ibm = body.getSkin().getInverseBindMatrices(), IB = new Float32Array(ibm.getCount() * 16);   // (back to metres, as write_head.mjs)
for (let k = 0; k < ibm.getCount(); k++) { const m = ibm.getElement(k, []), o = q.offset, s = q.scale, c3 = [0, 1, 2, 3].map((r) => m[12 + r] - (m[r] * o[0] + m[4 + r] * o[1] + m[8 + r] * o[2]) / s); for (let c = 0; c < 3; c++) for (let r = 0; r < 4; r++) IB[k * 16 + c * 4 + r] = m[c * 4 + r] / s; IB.set(c3, k * 16 + 12); }
ibm.setArray(IB); for (const e of root.listExtensionsUsed()) if (["EXT_meshopt_compression", "KHR_mesh_quantization"].includes(e.extensionName)) e.dispose();
const mat = prim.getMaterial(), Q = +(opt("q") ?? 68);
mat.getBaseColorTexture().setImage(new Uint8Array(await sharp(path.join(dir, "color.png")).webp({ quality: Q, effort: 6, smartSubsample: true }).toBuffer())).setMimeType("image/webp");
mat.getOcclusionTexture().setImage(new Uint8Array(await sharp(path.join(dir, "mask.png")).resize(+(opt("mask") ?? 368)).webp({ quality: 50, effort: 6, smartSubsample: true }).toBuffer())).setMimeType("image/webp");
const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR] }), prune({ keepAttributes: true, keepLeaves: true, keepSolidTextures: true }), reorder({ encoder: MeshoptEncoder, target: "size" }), quantize({ pattern: /^(POSITION|NORMAL|TEXCOORD_0)$/, quantizePosition: 13, quantizeNormal: 8, quantizeTexcoord: 11 }));
delete ex.quant; delete ex.woman; Object.assign(ex, JSON.parse(fs.readFileSync(path.join(dir, "extras.json"), "utf8")), { model: path.basename(out, ".glb"), quant: { scale: Math.max(...[0, 1, 2].map((k) => (hi[k] - lo[k]) / 2)), offset: [0, 1, 2].map((k) => lo[k] + (hi[k] - lo[k]) / 2) } });
snugPositions(doc, ex, 4); scene.setExtras(ex); doc.createExtension(EXTTextureWebP).setRequired(true); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(out, doc);
// numbers written with sixteen figures: five are a tenth of a millimetre
{ const b = fs.readFileSync(out), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), short = (v) => typeof v === "number" ? (Number.isInteger(v) ? v : +v.toPrecision(5)) : Array.isArray(v) ? v.map(short) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x)])) : v;
  let t = Buffer.from(JSON.stringify(short(j))); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const rest = b.subarray(20 + n), h = Buffer.from(b.subarray(0, 20)); h.writeUInt32LE(20 + t.length + rest.length, 8); h.writeUInt32LE(t.length, 12); fs.writeFileSync(out, Buffer.concat([h, t, rest])); }
{ const b = fs.readFileSync(out), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), im = j.images.map((i) => j.bufferViews[i.bufferView].byteLength); console.log(`${path.basename(out)}: ${(b.length / 1024).toFixed(0)} KB (picture ${(im[0] / 1024).toFixed(0)}, mask ${(im[1] / 1024).toFixed(0)}, words ${(n / 1024).toFixed(0)}, shape ${((b.length - n - im[0] - im[1]) / 1024).toFixed(0)})`); }
