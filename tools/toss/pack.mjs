// Step 4. Packs everything the game downloads: shapes with meshopt (three's own decoder reads it),
// pictures as WebP, sizes picked by hand. Prints what a phone has to fetch.
//
//   node tools/toss/pack.mjs WORK --tools=<folder with sharp, @gltf-transform/*, meshoptimizer> [--world=street [--part=light,shape,tex]]
//
// Pictures are stored upside down on purpose: the first row is v = 0, so the game never has to flip.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = new URL("../../", import.meta.url).pathname, args = process.argv.slice(2), WORK = path.resolve(args[0]);
const tools = args.find((a) => a.startsWith("--tools="))?.slice(8) ?? ROOT;
const req = createRequire(path.join(path.resolve(tools), "noop.js"));
const sharp = req("sharp"), { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS, EXTMeshoptCompression } = req("@gltf-transform/extensions"), { reorder, quantize } = req("@gltf-transform/functions"), { MeshoptEncoder } = req("meshoptimizer");
const OUT = path.join(ROOT, "public/mind-the-window"), SET = path.join(OUT, "garden"), TEX = path.join(OUT, "tex");
for (const d of [OUT, SET, TEX]) fs.mkdirSync(d, { recursive: true });
let total = 0; const kb = (f) => { const n = fs.statSync(f).size; total += n; return `${(n / 1024).toFixed(0)} KB`; };

// ---------------------------------------------------------------- pictures
const pics = [ // name, side, quality (d = colour, nr = bumps and roughness)
  ["brick_d", 1024, 74], ["brick_nr", 1024, 66], ["wood_d", 1024, 74], ["wood_nr", 1024, 64], ["slab_d", 1024, 74], ["slab_nr", 1024, 64], ["lawn_d", 512, 60], ["soil_d", 512, 66], ["soil_nr", 512, 60], ["felt_d", 256, 66], ["felt_nr", 256, 60], ["bark_d", 512, 72], ["bark_nr", 512, 66],
  ["props_d", 2048, 74], ["props_nr", 1024, 66], ["leaves_d", 1024, 70], ["ball_d", 512, 84], ["ball_nr", 512, 78], ["wash_d", 1024, 78],
];
const WORLD = args.find((a) => a.startsWith("--world="))?.slice(8);
const only = WORLD ? "none" : args.find((a) => a.startsWith("--only="))?.slice(7);
if (!only || only.includes("tex")) for (const [n, side, q] of pics) {
  const f = path.join(TEX, `${n}.webp`); await sharp(`${WORK}/tex/${n}.png`).removeAlpha().resize(side, side, { kernel: "lanczos3" }).flip().webp({ quality: q, effort: 6, smartSubsample: n.endsWith("_d") }).toFile(f);
}
if (!only || only.includes("light")) {
  await sharp(`${WORK}/out/ground.png`).flip().webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(`${SET}/ground.webp`);
  await sharp(`${WORK}/out/sun.png`).flip().webp({ quality: 58, effort: 6 }).toFile(`${SET}/sun.webp`);
  await sharp(`${WORK}/out/pano.png`).flip().webp({ quality: 92, effort: 6, smartSubsample: true }).toFile(`${SET}/pano.webp`);
  await sharp(`${WORK}/out/sky.png`).flip().webp({ quality: 62, effort: 6 }).toFile(`${SET}/sky.webp`);
  fs.copyFileSync(`${WORK}/out/light.json`, path.join(ROOT, "lib/toss/sets/garden.light.json"));
}

// ---------------------------------------------------------------- shapes
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
async function shape(from, to) {
  const doc = await io.read(from);
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }), quantize({ pattern: /^(POSITION|NORMAL)$/, quantizePosition: 14, quantizeNormal: 8, quantizationVolume: "mesh" }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(to, doc);
}
if (!only || only.includes("shape")) { await shape(`${WORK}/out/garden_raw.glb`, `${SET}/set.glb`); await shape(`${WORK}/out/toys_raw.glb`, `${OUT}/toys.glb`); }

// ---------------------------------------------------------------- any other world: --world=street
const WORLDS = { street: { tex: [["tar_d", 1024, 70], ["tar_nr", 1024, 62], ["pave_d", 1024, 68], ["pave_nr", 1024, 60], ["slate_d", 512, 68], ["slate_nr", 512, 60], ["street_d", 1024, 74], ["street_nr", 1024, 62]], sky: 92 },
  rooftops: { tex: [["roof_d", 1024, 72], ["roof_nr", 1024, 62]], sky: 90, flat: ["pano", "sky"] },
  stadium: { tex: [["turf_d", 1024, 74], ["turf_nr", 1024, 60], ["words_d", 1024, 70]], sky: 90, flat: ["pano", "sky"] },
  dam: { tex: [["rock_d", 1024, 72], ["rock_nr", 1024, 60]], sky: 88, flat: ["pano", "sky"] } };
if (WORLD) {
  const w = WORLDS[WORLD], D = path.join(OUT, WORLD), part = args.find((a) => a.startsWith("--part="))?.slice(7) ?? "all", is = (p) => part === "all" || part.includes(p); fs.mkdirSync(D, { recursive: true });
  if (is("tex")) for (const [n, side, q] of w.tex) await sharp(`${WORK}/tex/${n}.png`).removeAlpha().resize(side, side, { kernel: "lanczos3" }).flip().webp({ quality: q, effort: 6, smartSubsample: n.endsWith("_d") }).toFile(path.join(D, `${n}.webp`));
  if (is("light")) { for (const [n, q] of [["ground", 88], ["lamps", 88], ["sun", 70], ["pano", 92], ["sky", w.sky]]) { if (w.flat && !w.flat.includes(n)) continue; const f = `${WORLD}_${n}`; await sharp(`${WORK}/out/${f}.png`).flip().webp({ quality: q, effort: 6, smartSubsample: n !== "sun" }).toFile(path.join(D, `${n}.webp`)); } fs.copyFileSync(`${WORK}/out/${WORLD}_light.json`, path.join(ROOT, `lib/toss/sets/${WORLD}.light.json`)); }
  if (is("shape")) { await shape(`${WORK}/out/${WORLD}_raw.glb`, `${D}/set.glb`); await shape(`${WORK}/out/${WORLD}_toys_raw.glb`, `${D}/toys.glb`); }
}
for (const d of WORLD ? [path.join(OUT, WORLD)] : [SET, TEX, OUT]) for (const f of fs.readdirSync(d).sort()) if (fs.statSync(path.join(d, f)).isFile()) console.log(`${path.relative(OUT, path.join(d, f)).padEnd(24)} ${kb(path.join(d, f))}`);
console.log(`total ${(total / 1048576).toFixed(2)} MB`);
