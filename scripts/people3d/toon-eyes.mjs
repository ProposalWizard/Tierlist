#!/usr/bin/env node
/**
 * THE BED UNDER EACH EYE (25 Dec 2026).
 *
 * The eyes of a Style A person are DRAWN on the skin (faceIdShader.ts). The generated heads came with their own
 * eyes modelled in: lids, folds and corners in 15 to 25 big triangles that stand up to 18 mm in and out and face
 * every way. Straight on nobody sees it. From the side of a talk's camera the drawn eye was bent over those folds:
 * an iris like a leaf, a wedge of white, one eye never matching the other.
 *
 * This smooths the skin there: inside each eye's own opening the surface is what its surroundings (brow, nose,
 * temple, cheek) say it should be, with the eyeball's own slight round; it fades back to the head's own skin before
 * the brow and the nose. Only how far forward a point lies changes: nothing in the picture, the paint, the size
 * of the head or the eye's place moves (RUL-3D-006).
 *
 *   node scripts/people3d/toon-eyes.mjs --tools=<dir> star/people3d/toon-p3.glb …     (no names: all 17 bodies)
 * On a packed file or one straight out of its builder. A body that has it is skipped. --out=<dir> writes elsewhere.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = new URL("../../", import.meta.url).pathname;
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const req = createRequire(path.join(path.resolve(opt("tools") ?? process.env.SHRINK_TOOLS ?? ROOT), "noop.js"));
const { NodeIO } = req("@gltf-transform/core");
const { ALL_EXTENSIONS, EXTMeshoptCompression } = req("@gltf-transform/extensions");
const { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer");

/** Which head (faceLandmarks.ts) each file wears. */
const HEADS = {
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`star/people3d/toon-p${n}.glb`, `h${n}`])),
  "star/people3d/toon-mgr.glb": "m1", "star/people3d/toon-mgr2.glb": "m2", "star/people3d/toon-mgr3.glb": "m3",
  "star/women3d/toon-w1.glb": "w1", "star/women3d/toon-w2.glb": "w2", "star/women3d/toon-w3.glb": "w3",
  "star/kids3d/toon-k1.glb": "k1", "star/kids3d/toon-k2.glb": "k2",
};
/** Each face's own measures, by head (the men) or by file (the women, the kids). */
const LM = ["style3d/toon/faceLandmarks", "people/womenLandmarks", "people/kidsLandmarks"].map((f) => fs.readFileSync(path.join(ROOT, `lib/star/${f}.ts`), "utf8")).join("\n");
const landmarks = (h, file) => JSON.parse((LM.match(new RegExp(`\\n\\s*${h}: (\\{.*\\}),`)) ?? LM.match(new RegExp(`\\n\\s*"${file}": (\\{.*\\}),`)))[1]);

/** The bed: this far out from the middle of the eye it is all bed (metres, across and up), and by `out` times that it is the head's own skin again. */
const BED = { x: 0.0225, y: 0.0145, out: 1.55, ball: 0.0018 };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function doBody(io, rel) {
  const src = path.join(opt("from") ?? path.join(ROOT, "public"), rel), dst = opt("out") ? path.join(opt("out"), rel) : src;
  const doc = await io.read(src), root = doc.getRoot(), scene = root.listScenes()[0], extras = scene.getExtras();
  if (extras.eyeBed && !args.includes("--again")) return `${rel}: has it`;
  const lm = landmarks(HEADS[rel], path.basename(rel, ".glb"));
  const mesh = root.listNodes().find((n) => n.getName() === "Body").getMesh(), prim = mesh.listPrimitives()[0];
  const pa = prim.getAttribute("POSITION"), na = prim.getAttribute("NORMAL"), ix = prim.getIndices().getArray(), n = pa.getCount();
  const q = extras.quant ?? { scale: 1, offset: [0, 0, 0] }, e = [0, 0, 0];
  const P = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) { pa.getElement(i, e); for (let k = 0; k < 3; k++) P[i * 3 + k] = e[k] * q.scale + q.offset[k]; }
  const W = new Float32Array(n), G = 0.001;
  let moved = 0, most = 0;
  // (never over the nose's bridge: half way to it at the most)
  const bx = Math.min(BED.x, 0.245 * Math.abs(lm.eyes[1][0] - lm.eyes[0][0])), by = BED.y * (bx / BED.x);
  for (const [cx, cy] of lm.eyes) {
    // the front surface round this eye, as a map of heights on a millimetre grid
    const x0 = cx - 0.045, y0 = cy - 0.034, nx = 91, ny = 69, H = new Float64Array(nx * ny).fill(-1);
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
      if (Math.max(P[a + 2], P[b + 2], P[c + 2]) < lm.eyeZ - 0.07) continue;
      const lx = Math.min(P[a], P[b], P[c]), hx = Math.max(P[a], P[b], P[c]), ly = Math.min(P[a + 1], P[b + 1], P[c + 1]), hy = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      if (hx < x0 || lx > x0 + nx * G || hy < y0 || ly > y0 + ny * G) continue;
      const den = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
      if (Math.abs(den) < 1e-12) continue;
      for (let j = Math.max(0, Math.ceil((ly - y0) / G)); j <= Math.min(ny - 1, Math.floor((hy - y0) / G)); j++) for (let i = Math.max(0, Math.ceil((lx - x0) / G)); i <= Math.min(nx - 1, Math.floor((hx - x0) / G)); i++) {
        const x = x0 + i * G, y = y0 + j * G;
        const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / den, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / den;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const z = P[a + 2] * u + P[b + 2] * v + P[c + 2] * (1 - u - v);
        if (z > H[j * nx + i]) H[j * nx + i] = z;
      }
    }
    const far = (x, y) => Math.hypot((x - cx) / bx, (y - cy) / by);
    // inside the bed's outer edge the heights are unknown: they settle between the edge's own (a stretched skin)
    const R = BED.out * 0.93, free = [];
    let sum = 0, cnt = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (far(x0 + i * G, y0 + j * G) < R) free.push(k); else if (H[k] > 0) { sum += H[k]; cnt++; } }
    for (const k of free) H[k] = sum / cnt;
    const isFree = new Uint8Array(nx * ny); for (const k of free) isFree[k] = 1;
    for (let it = 0; it < 1500; it++) for (const k of free) {
      let s = 0, m = 0;
      for (const d of [-1, 1, -nx, nx]) { const v = H[k + d]; if (v > 0) { s += v; m++; } }
      if (m) H[k] += 1.7 * (s / m - H[k]);
    }
    const height = (x, y) => {
      const fx = Math.min(nx - 1.001, Math.max(0, (x - x0) / G)), fy = Math.min(ny - 1.001, Math.max(0, (y - y0) / G)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * nx + i;
      return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + nx] * (1 - u) + H[k + nx + 1] * u) * v;
    };
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], d = far(x, y);
      if (d >= BED.out || z < lm.eyeZ - 0.06) continue;
      const w = 1 - smooth(1, BED.out, d), b = Math.max(0, 1 - d * d);
      const to = height(x, y) + BED.ball * b;
      P[i * 3 + 2] = z + (to - z) * w;
      W[i] = Math.max(W[i], w); moved++; most = Math.max(most, Math.abs(to - z) * w);
    }
  }
  // the light follows: smooth normals over the bed (the points that share a place turned together)
  const place = new Map(), at = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`; let v = place.get(k); if (v === undefined) { v = i; place.set(k, i); } at[i] = v; }
  const N = new Float64Array(n * 3);
  for (let t = 0; t < ix.length; t += 3) {
    const v = [ix[t], ix[t + 1], ix[t + 2]];
    if (!v.some((i) => W[i] > 0)) continue;
    const p = v.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), s = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], u = s(p[1], p[0]), w = s(p[2], p[0]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (c[2] <= 0) continue;                         // a fold's own back, lying under the bed now
    for (const i of v) for (let k = 0; k < 3; k++) N[at[i] * 3 + k] += c[k];
  }
  for (let i = 0; i < n; i++) {
    if (!W[i]) continue;
    const l = Math.hypot(N[at[i] * 3], N[at[i] * 3 + 1], N[at[i] * 3 + 2]);
    if (l > 0) {
      na.getElement(i, e);
      const k = smooth(0, 0.35, W[i]), v = [0, 1, 2].map((c) => e[c] * (1 - k) + (N[at[i] * 3 + c] / l) * k), m = Math.hypot(...v) || 1;
      na.setElement(i, v.map((c) => c / m));
    }
    pa.setElement(i, [0, 1, 2].map((k) => (P[i * 3 + k] - q.offset[k]) / q.scale));
  }
  scene.setExtras({ ...extras, eyeBed: 1 });
  const ext = root.listExtensionsUsed().find((x) => x.extensionName === "EXT_meshopt_compression");
  if (ext) ext.setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  const was = fs.statSync(src).size;
  await io.write(dst, doc);
  return `${rel}: ${moved} points, the most ${(most * 1000).toFixed(1)} mm; ${was} → ${fs.statSync(dst).size} bytes`;
}

await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const todo = args.filter((x) => !x.startsWith("--")).map((f) => f.replace(/^public\//, "").replace(/^\//, ""));
for (const rel of todo.length ? todo : Object.keys(HEADS)) {
  if (!HEADS[rel]) { console.error(`${rel}: not a Style A body this knows`); process.exitCode = 1; continue; }
  console.log(await doBody(io, rel));
}
