// The museum bay's shape, packed for the game: node pack-bay.mjs <folder with @gltf-transform installed> <bay.glb> <out.glb>
import { createRequire } from "module";
const [mods, from, to] = process.argv.slice(2), R = createRequire(`${mods}/package.json`);
const { NodeIO } = R("@gltf-transform/core"), { ALL_EXTENSIONS } = R("@gltf-transform/extensions"), { weld, meshopt, dedup, prune } = R("@gltf-transform/functions"), { MeshoptDecoder, MeshoptEncoder } = R("meshoptimizer");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder }), d = await io.read(from);
for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { p.setMaterial(null); for (const s of p.listSemantics()) if (!["POSITION", "TEXCOORD_0"].includes(s)) p.setAttribute(s, null); }
await d.transform(weld(), dedup(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeTexcoord: 14 }));
await io.write(to, d); console.log("ok", d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).length, "part(s)");
