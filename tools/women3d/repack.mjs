#!/usr/bin/env node
/**
 * The first three women's files made smaller, their look and shape kept (28 Dec 2026): node tools/women3d/repack.mjs --tools=… IN.glb OUT.glb [picture side] [quality]
 * Their picture was wider than any screen shows a head, and where each point sits on it was kept to more figures than it needs.
 */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { snugPositions } from "./snug.mjs";
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), [inp, out, side = 832, qu = 78] = args.filter((a) => !a.startsWith("--"));
const req = createRequire(path.join(path.resolve(opt("tools") ?? "."), "noop.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS, EXTMeshoptCompression } = req("@gltf-transform/extensions"), { reorder, quantize } = req("@gltf-transform/functions"), { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer"), sharp = req("sharp");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(inp), root = doc.getRoot(), mat = root.listMaterials()[0];
const c = mat.getBaseColorTexture(), m = mat.getOcclusionTexture();
c.setImage(new Uint8Array(await sharp(c.getImage()).resize(+side).webp({ quality: +qu, effort: 6, smartSubsample: true }).toBuffer()));
m.setImage(new Uint8Array(await sharp(m.getImage()).resize(448).webp({ quality: 60, effort: 6, smartSubsample: true }).toBuffer()));
for (const e of root.listExtensionsUsed()) if (e.extensionName === "EXT_meshopt_compression") e.dispose();
await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }), quantize({ pattern: /^TEXCOORD_0$/, quantizeTexcoord: 12 }));
{ const sc = root.listScenes()[0], ex = structuredClone(sc.getExtras()); snugPositions(doc, ex, 8); sc.setExtras(ex); }
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(out, doc);
const b = fs.readFileSync(out), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), short = (v) => typeof v === "number" ? (Number.isInteger(v) ? v : +v.toPrecision(7)) : Array.isArray(v) ? v.map(short) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x)])) : v;
let t = Buffer.from(JSON.stringify(short(j))); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const rest = b.subarray(20 + n), h = Buffer.from(b.subarray(0, 20)); h.writeUInt32LE(20 + t.length + rest.length, 8); h.writeUInt32LE(t.length, 12); fs.writeFileSync(out, Buffer.concat([h, t, rest]));
console.log(path.basename(out), Math.round(fs.statSync(inp).size / 1024), "->", Math.round((20 + t.length + rest.length) / 1024), "KB; pictures", j.images.map((i) => Math.round(j.bufferViews[i.bufferView].byteLength / 1024)).join(" "));
