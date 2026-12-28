#!/usr/bin/env node
/**
 * A packed Style A head file made smaller again (29 Dec 2026): points on a 0.12 mm grid on the head and 0.25 mm under it, bone weights in 1/32 steps with the traces under 4% dropped,
 * joints in one byte, UVs on a quarter-texel grid, the pictures at web quality, the duplicate skeleton numbers rounded. Nothing you can see changes.
 *   node tools/heads3d/pack.mjs FILE.glb … --tools=…      (run it after shrink-models.mjs; a file already done is left alone)
 */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), files = args.filter((a) => !a.startsWith("--"));
const req = createRequire(path.join(path.resolve(opt("tools") ?? process.env.TOOLS ?? "."), "noop.js")), { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS, EXTMeshoptCompression } = req("@gltf-transform/extensions"), { reorder } = req("@gltf-transform/functions"), { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer"), sharp = req("sharp");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
let a = 0, b = 0;
for (const f of files) {
  const doc = await io.read(f), root = doc.getRoot(), scene = root.listScenes()[0], ex = scene.getExtras(), was = fs.statSync(f).size; a += was;
  if (ex.packed === 1) { b += was; continue; }
  const prim = root.listNodes().find((n) => n.getName() === "Body").getMesh().listPrimitives()[0], n = prim.getAttribute("POSITION").getCount(), e = [];
  { const p = prim.getAttribute("POSITION"), src = p.getArray(), max = 32767, q = ex.quant, st = (m) => Math.max(1, Math.round(m / q.scale * max)), fine = st(0.00012), rough = st(0.00025); if (!(src instanceof Int16Array)) throw new Error(`${f}: positions are not 16-bit`);
    const neck = Math.round((1.42 - q.offset[1]) / q.scale * max), out = src.slice(); for (let i = 0; i < n; i++) { const s = src[i * 3 + 1] > neck ? fine : rough; for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.max(-max, Math.min(max, Math.round(src[i * 3 + k] / s) * s)); } p.setArray(out); }
  { const p = prim.getAttribute("TEXCOORD_0"), src = p.getArray(); if (src instanceof Uint16Array) p.setArray(src.map((v) => Math.min(65535, Math.round(v / 16) * 16))); }
  { const w = prim.getAttribute("WEIGHTS_0"), j = prim.getAttribute("JOINTS_0"), W = new Uint8Array(n * 4), J = new Uint8Array(n * 4), g = [];
    for (let i = 0; i < n; i++) {
      w.getElement(i, e); j.getElement(i, g); let q = [0, 1, 2, 3].map((k) => [e[k], g[k]]).sort((x, y) => y[0] - x[0]); const top = q[0][0]; q = q.filter((x) => x[0] >= 0.04 * top); const s = q.reduce((k, x) => k + x[0], 0);
      let left = 255; q.forEach((x, k) => { if (k) { const v = Math.round(x[0] / s * 32) * 8; W[i * 4 + k] = Math.min(v, 248); left -= W[i * 4 + k]; J[i * 4 + k] = v ? x[1] : 0; } }); W[i * 4] = left; J[i * 4] = q[0][1];
    }
    w.setArray(W).setNormalized(true); j.setArray(J); }
  const mat = prim.getMaterial();
  for (const [t, q] of [[mat.getBaseColorTexture(), 66], [mat.getOcclusionTexture(), 62]]) { const o = await sharp(Buffer.from(t.getImage())).webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer(); if (o.length < t.getImage().byteLength * 0.95) t.setImage(new Uint8Array(o)); }
  const round = (v, k) => typeof v === "number" ? +v.toFixed(k) : Array.isArray(v) ? v.map((x) => round(x, k)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([q, x]) => [q, q === "quant" ? x : round(x, k)])) : v;
  scene.setExtras({ ...round(ex, 5), packed: 1 });
  for (const b of root.listNodes()) { b.setRotation(round(b.getRotation(), 6)); b.setTranslation(round(b.getTranslation(), 6)); b.setScale(round(b.getScale(), 6)); }
  root.listExtensionsUsed().find((x) => x.extensionName === "EXT_meshopt_compression")?.dispose();
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(f, doc); const now = fs.statSync(f).size; b += now; console.log(path.basename(f), Math.round(was / 1024), "->", Math.round(now / 1024), "KB");
}
console.log("total", Math.round(a / 1024), "->", Math.round(b / 1024), "KB");
