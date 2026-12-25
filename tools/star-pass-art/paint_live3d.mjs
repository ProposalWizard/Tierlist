// PAINT THE SPINNING MODELS (list item O37, 25 Dec 2026).
// Blender paints some rewards by position (the suit's shirt and lapels, the flat's lit windows, the jet's gold line) and
// wraps the football pictures round a ball without a map. Neither survives the export to GLB, so in the tap-to-spin view
// the black suit was white, the flat had no windows and every ball was one plain colour. This puts the paint back, from
// the same sums as render_pass_rewards.py: the ball pictures already in the files get their map, the other three get a
// small painted picture. Shapes are untouched. Running it twice changes nothing.
//
//   GLTOOLS=<dir with the gltf-transform packages> node tools/star-pass-art/paint_live3d.mjs
//   node scripts/perf3d/asset-versions.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(process.env.GLTOOLS ? process.env.GLTOOLS + "/x.js" : import.meta.url);
const { NodeIO } = require("@gltf-transform/core");
const { ALL_EXTENSIONS, EXTMeshoptCompression } = require("@gltf-transform/extensions");
const { reorder } = require("@gltf-transform/functions");
const { MeshoptDecoder, MeshoptEncoder } = require("meshoptimizer");
const sharp = require("sharp");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const DIR = "public/star/star-pass/3d/";

const srgb = (c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A w × h picture from at(u, v) → [r, g, b] in linear light, four looks a pixel each way. */
async function paint(w, h, at, linear = false) {
  const px = Buffer.alloc(w * h * 3), N = 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = [0, 0, 0];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) s = mix(s, at((x + (i + 0.5) / N) / w, (y + (j + 0.5) / N) / h), 1 / (j * N + i + 1));
    for (let k = 0; k < 3; k++) px[(y * w + x) * 3 + k] = linear ? Math.round(s[k] * 255) : srgb(s[k]);
  }
  return sharp(px, { raw: { width: w, height: h, channels: 3 } }).webp({ lossless: true }).toBuffer();
}

/** Give a mesh a map: uv(corner positions of one triangle) → its three [u, v]. Corners that need two values are split. */
function setMap(doc, prim, uv) {
  const attrs = prim.listSemantics().map((s) => [s, prim.getAttribute(s)]);
  const pos = prim.getAttribute("POSITION"), idx = prim.getIndices();
  const n = idx ? idx.getCount() : pos.getCount();
  const from = [], uvs = [], index = [], seen = new Map();
  for (let t = 0; t < n; t += 3) {
    const c = [0, 1, 2].map((k) => (idx ? idx.getScalar(t + k) : t + k));
    const m = uv(c.map((i) => pos.getElement(i, [])));
    c.forEach((i, k) => {
      const q = m[k].map((v) => Math.min(65535, Math.max(0, Math.round(v * 65535)))), key = `${i}|${q}`;
      if (!seen.has(key)) { seen.set(key, from.length); from.push(i); uvs.push(...q); }
      index.push(seen.get(key));
    });
  }
  const buffer = doc.getRoot().listBuffers()[0];
  for (const [s, a] of attrs) {
    const size = a.getElementSize(), old = a.getArray(), out = new old.constructor(from.length * size);
    from.forEach((i, j) => { for (let k = 0; k < size; k++) out[j * size + k] = old[i * size + k]; });
    prim.setAttribute(s, a.clone().setArray(out));
  }
  prim.setAttribute("TEXCOORD_0", doc.createAccessor().setType("VEC2").setArray(new Uint16Array(uvs)).setNormalized(true).setBuffer(buffer));
  prim.setIndices(doc.createAccessor().setType("SCALAR").setArray(from.length > 65535 ? new Uint32Array(index) : new Uint16Array(index)).setBuffer(buffer));
}

/** The map Blender's Environment Texture uses on a ball, seen from its middle. (glTF x, y, z = Blender x, z, -y.) */
const round = (tri) => {
  const m = tri.map(([x, y, z]) => { const r = Math.hypot(x, y, z); return { u: 0.5 - Math.atan2(-z, x) / (2 * Math.PI), v: 0.5 - Math.asin(y / r) / Math.PI, pole: Math.hypot(x, z) / r < 1e-3 }; });
  const side = m.filter((p) => !p.pole);
  if (Math.max(...side.map((p) => p.u)) - Math.min(...side.map((p) => p.u)) > 0.5) for (const p of side) if (p.u < 0.5) p.u += 1;
  for (const p of m) if (p.pole) p.u = side.reduce((s, q) => s + q.u, 0) / side.length;
  return m.map((p) => [p.u, p.v]);
};

const picture = (doc, name, data) => doc.createTexture(name).setImage(data).setMimeType("image/webp");
const meshOf = (doc, name) => { const n = doc.getRoot().listNodes().find((q) => q.getName() === name); return { prim: n.getMesh().listPrimitives()[0], s: n.getScale()[0] }; };

const JOBS = {
  // The dinner jacket: black wool, a white shirt in a V, shiny lapels beside it (job_night_suit's own sums).
  "night-suit": async (doc) => {
    const { prim, s } = meshOf(doc, "jacket"), mat = prim.getMaterial();
    if (mat.getBaseColorTexture()) return false;
    const W = 1.3, H = 1.4, zv = 0.62;
    const part = (X, Z) => { const hw = (Z - zv) * 0.3 + 0.02, ax = Math.abs(X); return Z > zv && ax < hw ? "shirt" : Z > zv - 0.08 && ax < hw + 0.11 ? "lapel" : "wool"; };
    const at = (f) => (u, v) => f(part((u - 0.5) * W, (1 - v) * H));
    mat.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(picture(doc, "suit_c", await paint(512, 512, at((p) => (p === "shirt" ? [0.9, 0.9, 0.88] : [0.012, 0.012, 0.014])))));
    mat.setRoughnessFactor(1).setMetallicRoughnessTexture(picture(doc, "suit_r", await paint(256, 256, at((p) => [0, p === "lapel" ? 0.13 : 0.55, 0]), true)));
    for (const m of doc.getRoot().listMaterials()) if (["suit", "black"].includes(m.getName())) m.setExtension("KHR_materials_sheen", null); // (it greyed the black)
    // the front is seen from the front; the back is all wool (the picture's bottom corner)
    setMap(doc, prim, (tri) => (tri.reduce((q, p) => q + p[2], 0) > 0 ? tri.map(([x, y]) => [(x * s) / W + 0.5, 1 - ((y + 1) * s) / H]) : tri.map(() => [0.01, 0.99])));
    return true;
  },
  // The flat's tower: Blender's brick pattern as a wall of windows, some lit (job_penthouse).
  penthouse: async (doc) => {
    const { prim, s } = meshOf(doc, "tower"), mat = prim.getMaterial();
    if (mat.getBaseColorTexture()) return false;
    const S = 4, H = 2.1, BW = 0.28, RH = 0.42, GAP = 0.025;
    const noise = (n) => { n = (n + 1013) & 0x7fffffff; n = (n >>> 13) ^ n; return 0.5 * (((Math.imul(n, (Math.imul(Math.imul(n, n), 60493) + 19990303) | 0) + 1376312589) & 0x7fffffff) / 1073741824); };
    const at = (u, v) => {
      const x = (u - 0.5) * S, y = (0.5 - v) * H, row = Math.floor(y / RH), b = Math.floor(x / BW), bx = x - b * BW, by = y - row * RH;
      if (Math.min(bx, by, BW - bx, RH - by) < GAP) return [0.08, 0.09, 0.1];
      return mix([1, 0.6, 0.25], [0.01, 0.015, 0.03], Math.min(1, Math.max(0, noise((row << 16) + (b & 0xffff)) + 0.3)));
    };
    const pic = picture(doc, "windows", await paint(1024, 512, at));
    mat.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(pic).setEmissiveFactor([1, 1, 1]).setEmissiveTexture(pic);
    setMap(doc, prim, (tri) => tri.map(([x, y, z]) => [((x - z) * s) / S + 0.5, 0.5 - (y * s) / H]));
    return true;
  },
  // The jet: a white body with one gold line along it, by height (job_private_jet).
  "private-jet": async (doc) => {
    const { prim, s } = meshOf(doc, "fuselage"), mat = prim.getMaterial();
    if (mat.getBaseColorTexture()) return false;
    const W = 0.7, gold = (u) => { const X = (u - 0.5) * W; return X > -0.11 && X < -0.055; };
    mat.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(picture(doc, "livery_c", await paint(512, 4, (u) => (gold(u) ? [1, 0.72, 0.28] : [0.92, 0.92, 0.93]))));
    mat.setMetallicFactor(1).setMetallicRoughnessTexture(picture(doc, "livery_m", await paint(512, 4, (u) => [0, 1, gold(u) ? 1 : 0], true)));
    setMap(doc, prim, (tri) => tri.map(([x]) => [(x * s) / W + 0.5, 0.5]));
    return true;
  },
};

for (const f of fs.readdirSync(DIR).filter((n) => /^reward-.*\.glb$/.test(n)).sort()) {
  const doc = await io.read(DIR + f), did = [];
  const job = JOBS[f.slice(7, -4)];
  if (job && (await job(doc))) did.push("painted");
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    if (p.getMaterial()?.getBaseColorTexture() && !p.getAttribute("TEXCOORD_0")) { setMap(doc, p, round); did.push(`map for ${p.getMaterial().getName()}`); }
  }
  if (!did.length) continue;
  for (const a of doc.getRoot().listAccessors()) if (!a.listParents().some((q) => q !== doc.getRoot())) a.dispose(); // the old corners
  const was = fs.statSync(DIR + f).size;
  // packed as shrink-models.mjs packs them
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(DIR + f, doc);
  console.log(f, did.join(", "), `${(was / 1024).toFixed(0)} → ${(fs.statSync(DIR + f).size / 1024).toFixed(0)} KB`);
}
