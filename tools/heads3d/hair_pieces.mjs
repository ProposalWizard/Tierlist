#!/usr/bin/env node
/** The modelled hairstyles we already own (public/star/people3d/hair/hair-h3-*.glb, tools/hair3d) as plain arrays, for sculpt.py `graft`. node tools/heads3d/hair_pieces.mjs OUTDIR --tools=… */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), out = args.find((a) => !a.startsWith("--"));
const req = createRequire(path.join(path.resolve(opt("tools") ?? "."), "noop.js")), { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions"), { MeshoptDecoder } = req("meshoptimizer"); await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder }), dir = "public/star/people3d/hair"; fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(dir).filter((x) => x.startsWith("hair-h3-"))) {
  const doc = await io.read(path.join(dir, f)), node = doc.getRoot().listNodes().find((n) => n.getMesh()), m = node.getWorldMatrix(), P = [], I = [], S = [];
  for (const p of node.getMesh().listPrimitives()) {
    const a = p.getAttribute("POSITION"), u = p.getAttribute("TEXCOORD_1"), b = P.length, e = [0, 0, 0], t = [0, 0];
    for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); P.push([0, 1, 2].map((r) => m[r] * e[0] + m[4 + r] * e[1] + m[8 + r] * e[2] + m[12 + r])); if (u) u.getElement(i, t); S.push([...t]); }
    for (const i of p.getIndices().getArray()) I.push(i + b);
  }
  fs.writeFileSync(path.join(out, f.slice(8, -4) + ".json"), JSON.stringify({ P: P.map((q) => q.map((v) => +v.toFixed(5))), I, S, extras: doc.getRoot().listScenes()[0].getExtras() }));
  console.log(f, P.length, I.length / 3, JSON.stringify(P[0]), JSON.stringify(node.getMesh().listPrimitives().map((p) => p.listSemantics())));
}
