#!/usr/bin/env node
/**
 * Add the woman's shape (tools/human3d/female_shape.py) to a built human.glb as one more build shape,
 * "female" (HumanSpec.female 0 … 1): the body's move on the Shapes points, the joints' move and her height
 * in the scene's human.shapes list, exactly as build_human.py writes every other shape. Nothing else changes.
 *
 *   node tools/human3d/add_female_shape.mjs --tools=<dir with @gltf-transform core/extensions, meshoptimizer> <female.npz.json> <human.glb> <out.glb>
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [fj, inp, out] = args.filter((a) => !a.startsWith("--"));
const req = createRequire(path.join(path.resolve(opt("tools") ?? process.env.SHRINK_TOOLS ?? "."), "noop.js"));
const { NodeIO } = req("@gltf-transform/core");
const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const F = JSON.parse(fs.readFileSync(fj, "utf8"));
const doc = await io.read(inp);
const root = doc.getRoot();
const shapes = root.listMeshes().find((m) => m.getName() === "Shapes");
const prim = shapes.listPrimitives()[0];
const names = shapes.getExtras().targetNames ?? [];
if (names.includes("female")) throw new Error("the file has a female shape already");
const n = prim.getAttribute("POSITION").getCount();
if (n * 3 !== F.dV.length) throw new Error(`vertex count: file ${n}, shape ${F.dV.length / 3}`);
const acc = doc.createAccessor("female").setType("VEC3").setArray(new Float32Array(F.dV)).setBuffer(root.listBuffers()[0]);
const t = doc.createPrimitiveTarget("female").setAttribute("POSITION", acc);
prim.addTarget(t);
shapes.setExtras({ ...shapes.getExtras(), targetNames: [...names, "female"] });
shapes.setWeights([...(shapes.getWeights() ?? names.map(() => 0)), 0]);
const scene = root.listScenes()[0];
const ex = structuredClone(scene.getExtras());
ex.human.shapes.push({ name: "female", height: Math.round((ex.human.height + (F.h - F.hm)) * 1e4) / 1e4, joints: F.dJ });
scene.setExtras(ex);
await io.write(out, doc);
console.log(`female shape added: ${path.basename(out)} ${(fs.statSync(out).size / 1024).toFixed(0)} KB (was ${(fs.statSync(inp).size / 1024).toFixed(0)} KB); her height before the sliders ${ex.human.shapes.at(-1).height} m`);
