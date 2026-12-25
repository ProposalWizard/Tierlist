// THE GOLDEN SET FOR THE TROPHY ROOM (list item O37, 25 Dec 2026).
// The Star Pass's level 100 reward (public/star/star-pass/3d/reward-golden-set.glb: the gold man, car, ball and boots)
// without the card's own marble and velvet stand (the room gives it one), joined to one mesh per material and simplified, for the house:
// 94 meshes and 133,000 triangles → a handful of meshes and about 12,000. No new model was made.
//
//   GLTOOLS=<dir with the gltf-transform packages> node tools/home3d/make_golden_set.mjs
//   node scripts/perf3d/shrink-models.mjs --tools=<same dir> star/home3d/golden-set.glb
import { createRequire } from "node:module";
const require = createRequire(process.env.GLTOOLS ? process.env.GLTOOLS + "/x.js" : import.meta.url);
const { NodeIO } = require("@gltf-transform/core");
const { ALL_EXTENSIONS } = require("@gltf-transform/extensions");
const { weld, simplify, prune, dedup, flatten, join, dequantize } = require("@gltf-transform/functions");
const { MeshoptSimplifier, MeshoptDecoder } = require("meshoptimizer");
await MeshoptSimplifier.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });

const SRC = "public/star/star-pass/3d/reward-golden-set.glb", OUT = "public/star/home3d/golden-set.glb";
const MAX = 12000;
const doc = await io.read(SRC);
const r = doc.getRoot();
for (const e of r.listExtensionsUsed()) if (/meshopt|clearcoat|emissive_strength/.test(e.extensionName)) e.dispose();
// the card's own stand goes: the marble rings and the glowing edge
for (const m of r.listMeshes()) for (const p of m.listPrimitives()) if (["marble", "glow"].includes(p.getMaterial()?.getName() ?? "")) p.dispose();
for (const n of r.listNodes()) if (["b1", "b2", "b3", "Torus"].includes(n.getName())) n.dispose();
// every gold is one gold (one mesh), the rest keeps its own colour; the wood grain picture goes
const mats = r.listMaterials();
const gold = mats.find((m) => m.getName() === "statue") ?? mats.find((m) => m.getName() === "gold");
for (const m of r.listMeshes()) for (const p of m.listPrimitives()) {
  const name = p.getMaterial()?.getName() ?? "";
  if (/^(gold|statue|carpaint|goldball|galloy|gtrim|bootg0|bootg1)$/.test(name)) p.setMaterial(gold);
  for (const s of p.listSemantics()) if (/TEXCOORD|TANGENT|COLOR/.test(s)) p.setAttribute(s, null);
}
// (the same gold as the trophies in the house: roomBuild.ts goldM, #d9a83c)
gold.setBaseColorFactor([0.694, 0.392, 0.045, 1]).setMetallicFactor(1).setRoughnessFactor(0.3).setEmissiveFactor([0, 0, 0]);
for (const m of mats) { m.setBaseColorTexture(null).setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null); }
const count = () => { let t = 0; for (const m of r.listMeshes()) for (const p of m.listPrimitives()) t += (p.getIndices()?.getCount() ?? 0) / 3; return t; };
await doc.transform(prune(), dequantize(), flatten(), dedup(), join(), weld());
const t0 = count();
for (let k = 0; k < 8 && count() > MAX; k++) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: (MAX / count()) * 0.97, error: 0.01 + k * 0.004, lockBorder: false }));
await doc.transform(prune());
await io.write(OUT, doc);
console.log(`${SRC} → ${OUT}: triangles ${t0} → ${count()}, meshes ${r.listMeshes().length}, materials ${r.listMaterials().map((m) => m.getName())}`);
