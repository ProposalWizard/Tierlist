// CAR GLASS (30 Dec 2026). The generated cars came with open holes for windows (scripts/lookcheck found
// them). This adds one thin tinted shell just inside the bodywork: the shape round everything above the
// window line, pulled in a little, so it shows only through the openings. Seen from outside only.
//   GLTOOLS=<dir with node_modules of @gltf-transform, meshoptimizer> node tools/cars/glass.mjs <file.glb> ...
// Safe to run twice: an old shell is taken out first. OUT=<dir> writes a try somewhere else.
import { createRequire } from "node:module";
import path from "node:path";
import { Vector3 } from "three";
import { ConvexHull } from "three/examples/jsm/math/ConvexHull.js";
const require = createRequire(process.env.GLTOOLS ? process.env.GLTOOLS + "/x.js" : import.meta.url);
const { NodeIO } = require("@gltf-transform/core");
const { ALL_EXTENSIONS } = require("@gltf-transform/extensions");
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = require("meshoptimizer");
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

// as parts of the car's own box: window line (height), cabin's back and front (0 = tail, 1 = nose), half width
const CABIN = {
  // (the family car and the hatchback came with painted windows: nothing to add)
  suv: [0.62, 0.03, 0.72, 0.84],
  sports: [0.64, 0.08, 0.7, 0.78], classic: [0.66, 0.1, 0.66, 0.8], super: [0.66, 0.3, 0.74, 0.76],
};
const IN = 0.006; // how far inside the bodywork, as a part of the car's length (about 2.7 cm)

const mul = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];

for (const file of process.argv.slice(2)) {
  const kind = Object.keys(CABIN).find((k) => file.includes(`car-${k}`)); if (!kind) throw new Error("which car? " + file);
  const doc = await io.read(file), root = doc.getRoot();
  for (const n of root.listNodes()) if (n.getName() === "glass") { const m = n.getMesh(); n.dispose(); m?.listPrimitives().forEach((p) => { p.listAttributes().forEach((a) => a.dispose()); p.getIndices()?.dispose(); p.getMaterial()?.dispose(); p.dispose(); }); m?.dispose(); }
  const pts = [], tri = [];
  for (const n of root.listNodes()) { const m = n.getMesh(); if (!m || /wheel/i.test(n.getName())) continue; const w = n.getWorldMatrix();
    for (const p of m.listPrimitives()) { const a = p.getAttribute("POSITION"), e = []; const base = pts.length; for (let i = 0; i < a.getCount(); i++) pts.push(mul(w, a.getElement(i, e))); const ix = p.getIndices(); for (let i = 0; i < ix.getCount(); i++) tri.push(base + ix.getScalar(i)); } }
  const lo = [0, 1, 2].map((k) => Math.min(...pts.reduce((r, p) => (r[0] = Math.min(r[0], p[k]), r), [1e9]))), hi = [0, 1, 2].map((k) => pts.reduce((r, p) => Math.max(r, p[k]), -1e9));
  const L = hi[0] - lo[0] > hi[2] - lo[2] ? 0 : 2, W = 2 - L, len = hi[L] - lo[L], tall = hi[1] - lo[1], half = (hi[W] - lo[W]) / 2, mid = (hi[W] + lo[W]) / 2;
  const [belt, back, front, wide] = CABIN[kind], y0 = lo[1] + tall * belt;
  const grid = new Map(), cell = len * 0.012;
  for (const p of pts) { const t = (p[L] - lo[L]) / len; if (p[1] < y0 || t < back || t > front || Math.abs(p[W] - mid) > half * wide) continue;
    const k = p.map((v) => Math.round(v / cell)).join(); if (!grid.has(k)) grid.set(k, new Vector3(...p)); }
  const hull = new ConvexHull().setFromPoints([...grid.values()]);
  const pos = []; let idx = []; const seen = new Map();
  const vid = (v) => { const k = `${v.x},${v.y},${v.z}`; if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(v.x, v.y, v.z); } return seen.get(k); };
  for (const f of hull.faces) { if (f.normal.y < -0.9) continue; // no floor
    let e = f.edge.next; const a = vid(f.edge.head().point); do { const b = vid(e.head().point), c = vid(e.next.head().point); if (b !== a && c !== a) idx.push(a, b, c); e = e.next; } while (e.next !== f.edge && e !== f.edge); }
  // cut the big faces small, so the shell can be tucked under the paint wherever the roof dips inside it
  for (let round = 0; round < 5; round++) { const next = [], half2 = new Map(), max = (len * 0.03) ** 2; let cut = 0;
    const d2 = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
    const midOf = (a, b) => { if (d2(a, b) <= max) return -1; const k = a < b ? `${a},${b}` : `${b},${a}`; if (!half2.has(k)) { half2.set(k, pos.length / 3); for (let j = 0; j < 3; j++) pos.push((pos[a * 3 + j] + pos[b * 3 + j]) / 2); } return half2.get(k); };
    for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = idx.slice(i, i + 3), x = midOf(a, b), y = midOf(b, c), z = midOf(c, a), n = (x >= 0) + (y >= 0) + (z >= 0); if (n) cut++;
      if (n === 0) next.push(a, b, c); else if (n === 3) next.push(a, x, z, x, b, y, z, y, c, x, y, z);
      else if (n === 1) { if (x >= 0) next.push(a, x, c, x, b, c); else if (y >= 0) next.push(a, b, y, a, y, c); else next.push(a, b, z, z, b, c); }
      else if (x < 0) next.push(a, b, y, a, y, z, z, y, c); else if (y < 0) next.push(b, c, z, b, z, x, x, z, a); else next.push(c, a, x, c, x, y, y, x, b); }
    idx = next; if (!cut) break; }
  const nor = new Float32Array(pos.length), A = new Vector3(), B = new Vector3(), C = new Vector3();
  for (let i = 0; i < idx.length; i += 3) { A.fromArray(pos, idx[i] * 3); B.fromArray(pos, idx[i + 1] * 3).sub(A); C.fromArray(pos, idx[i + 2] * 3).sub(A); B.cross(C); for (let k = 0; k < 3; k++) { nor[idx[i + k] * 3] += B.x; nor[idx[i + k] * 3 + 1] += B.y; nor[idx[i + k] * 3 + 2] += B.z; } }
  // each point goes in by a set amount, or to just under the paint when paint lies below it
  const deep = len * 0.03, under = len * 0.0025; let tucked = 0; const hid = [];
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; for (let k = 0; k < 3; k++) nor[i + k] /= l;
    let go = len * IN; const ox = pos[i], oy = pos[i + 1], oz = pos[i + 2], dx = -nor[i], dy = -nor[i + 1], dz = -nor[i + 2]; let far = -1;
    for (let t = 0; t < tri.length; t += 3) { const P = pts[tri[t]], Q = pts[tri[t + 1]], R = pts[tri[t + 2]]; if (Math.abs(P[0] - ox) > len * 0.12 || Math.abs(P[1] - oy) > len * 0.12 || Math.abs(P[2] - oz) > len * 0.12) continue;
      const e1 = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], e2 = [R[0] - P[0], R[1] - P[1], R[2] - P[2]];
      const hx = dy * e2[2] - dz * e2[1], hy = dz * e2[0] - dx * e2[2], hz = dx * e2[1] - dy * e2[0], det = e1[0] * hx + e1[1] * hy + e1[2] * hz; if (det < 1e-12) continue; // facing out only
      const sx = ox - P[0], sy = oy - P[1], sz = oz - P[2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < -0.02 || u > 1.02) continue;
      const qx = sy * e1[2] - sz * e1[1], qy = sz * e1[0] - sx * e1[2], qz = sx * e1[1] - sy * e1[0], v = (dx * qx + dy * qy + dz * qz) / det; if (v < -0.02 || u + v > 1.02) continue;
      const d = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det; if (d > -len * 0.002 && d < deep) far = Math.max(far, d); }
    hid.push(far >= 0);
    if (far >= 0 && far + under > go) { go = far + under; tucked++; }
    for (let k = 0; k < 3; k++) pos[i + k] -= nor[i + k] * go; }
  // what lies wholly under paint is never seen: out. Then as few triangles as the curve needs.
  const keep = []; for (let i = 0; i < idx.length; i += 3) if (!(hid[idx[i]] && hid[idx[i + 1]] && hid[idx[i + 2]])) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  const [thin] = MeshoptSimplifier.simplify(new Uint32Array(keep), new Float32Array(pos), 3, 0, file.includes("-lod") ? 0.014 : 0.004, []);
  const map = new Map(), P2 = [], N2 = []; idx = Array.from(thin, (v) => { if (!map.has(v)) { map.set(v, P2.length / 3); for (let k = 0; k < 3; k++) { P2.push(pos[v * 3 + k]); N2.push(nor[v * 3 + k]); } } return map.get(v); });
  const buf = root.listBuffers()[0], acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  const mat = doc.createMaterial("car_glass").setBaseColorFactor([0.02, 0.028, 0.035, 0.62]).setAlphaMode("BLEND").setRoughnessFactor(0.12).setMetallicFactor(0);
  const prim = doc.createPrimitive().setMaterial(mat).setAttribute("POSITION", acc("VEC3", new Float32Array(P2))).setAttribute("NORMAL", acc("VEC3", new Float32Array(N2))).setIndices(acc("SCALAR", new Uint16Array(idx)));
  root.listScenes()[0].addChild(doc.createNode("glass").setMesh(doc.createMesh("glass").addPrimitive(prim)));
  for (const e of root.listExtensionsUsed()) if (e.extensionName === "EXT_meshopt_compression") e.setEncoderOptions({ method: "filter" }); // as shrink-models.mjs packed it
  const out = process.env.OUT ? path.join(process.env.OUT, path.basename(path.dirname(file)) + "_" + path.basename(file)) : file;
  await io.write(out, doc);
  console.log(`${out}: glass ${idx.length / 3} triangles, ${tucked} points tucked under the paint, length axis ${"xyz"[L]}`);
}
