// School Playground, step 4. Packs what the game downloads for this world (see pack.mjs: same squeezing, same upside-down pictures).
//
//   node tools/toss/playground_pack.mjs WORK --tools=<folder with sharp, @gltf-transform/*, meshoptimizer> [--only=tex,light,shape]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = new URL("../../", import.meta.url).pathname, args = process.argv.slice(2), WORK = path.resolve(args[0]), arg = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const req = createRequire(path.join(path.resolve(arg("tools") ?? ROOT), "noop.js")), only = arg("only"), want = (k) => !only || only.includes(k);
const sharp = req("sharp"), { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS, EXTMeshoptCompression } = req("@gltf-transform/extensions"), { reorder, quantize } = req("@gltf-transform/functions"), { MeshoptEncoder } = req("meshoptimizer");
const OUT = path.join(ROOT, "public/mind-the-window/playground"); fs.mkdirSync(OUT, { recursive: true });

const pics = [ // name, width, height, quality
  ["pbrick_d", 1024, 1024, 76], ["pbrick_nr", 1024, 1024, 64], ["tarmac_d", 1024, 1024, 70], ["tarmac_nr", 1024, 1024, 60], ["pslate_d", 512, 512, 74], ["pslate_nr", 512, 512, 66], ["wood_d", 512, 1024, 74], ["wood_nr", 512, 1024, 62],
  ["parquet_d", 512, 512, 74], ["parquet_nr", 512, 512, 62], ["school_d", 512, 256, 74], ["school_nr", 512, 256, 66], ["art_d", 1024, 1024, 78], ["felt_d", 256, 256, 66], ["felt_nr", 256, 256, 60], ["bark_d", 512, 512, 72], ["bark_nr", 512, 512, 64],
];
if (want("tex")) {
  for (const [n, w, h, q] of pics) await sharp(`${WORK}/tex/${n}.png`).removeAlpha().resize(w, h, { fit: "fill", kernel: "lanczos3" }).flip().webp({ quality: q, effort: 6, smartSubsample: n.endsWith("_d") }).toFile(`${OUT}/${n}.webp`);
  await sharp(`${WORK}/tex/paint.png`).removeAlpha().flip().webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(`${OUT}/paint.webp`);
}
if (want("light")) {
  for (const [n, q] of [["ground", 88], ["pano", 92]]) await sharp(`${WORK}/out/${n}.png`).flip().webp({ quality: q, effort: 6, smartSubsample: true }).toFile(`${OUT}/${n}.webp`);
  await sharp(`${WORK}/out/sky.png`).resize(3072).flip().webp({ quality: 64, effort: 6 }).toFile(`${OUT}/sky.webp`); fs.copyFileSync(`${WORK}/out/light.json`, path.join(ROOT, "lib/toss/sets/playground.light.json"));
}
if (want("shape")) {
  await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  for (const [from, to] of [["playground_raw", "set"], ["playground_toys_raw", "toys"]]) {
    const doc = await io.read(`${WORK}/out/${from}.glb`); await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }), quantize({ pattern: /^(POSITION|NORMAL)$/, quantizePosition: 14, quantizeNormal: 8, quantizationVolume: "mesh" }));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(`${OUT}/${to}.glb`, doc);
  }
}
let total = 0; for (const f of fs.readdirSync(OUT).sort()) { const n = fs.statSync(path.join(OUT, f)).size; total += n; console.log(f.padEnd(18), (n / 1024).toFixed(0), "KB"); } console.log("total", (total / 1048576).toFixed(2), "MB");
