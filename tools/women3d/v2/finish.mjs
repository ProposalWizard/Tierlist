#!/usr/bin/env node
/**
 * WOMEN v2 (Harry, 3 Dec 2026: "all features for the girl need to be more woman like"): the last step of a
 * woman's body made like the men's (concept -> Meshy image-to-3D -> tools/modeltest/fit.py ->
 * scripts/people3d/build_toon_bodies.py). Adds her `woman` extras (id, label, height) and writes the body to
 * public/star/women3d/toon-<id>.glb, unpacked; pack it after with scripts/perf3d/shrink-models.mjs.
 *
 *   node tools/women3d/v2/finish.mjs --tools=<dir with @gltf-transform core/extensions> <raw toon-w1.glb> w1
 */
import path from "node:path";
import { createRequire } from "node:module";
const ROOT = new URL("../../../", import.meta.url).pathname;
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [src, id] = args.filter((a) => !a.startsWith("--"));
const req = createRequire(path.join(path.resolve(opt("tools") ?? process.env.SHRINK_TOOLS ?? ROOT), "noop.js"));
const { NodeIO } = req("@gltf-transform/core");
const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const LABEL = { w1: "Woman", w2: "Fuller, older", w3: "Girl" };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const scene = doc.getRoot().listScenes()[0];
const ex = scene.getExtras();
let top = 0;
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute("POSITION"); const mx = a.getMax([0, 0, 0]); top = Math.max(top, mx[1]); }

/**
 * THE BUN OFF. Her concept wears her hair tied back so the separate hair files can sit on her head, but the
 * picture-to-3D model sculpts the knot as a lump (w1 a low bun at the nape, w2 a knot over the neck, w3 one on
 * the crown). Every hairstyle would have to swallow it (the hair build found 49 to 133 crossing triangles at
 * it). So the skull is fitted as an ellipsoid (least squares on the head above the eyes, the lumps dropped as
 * outliers) and every vertex behind the ears that sticks out past it is pulled back onto it. The face, the
 * ears and the neck are not touched.
 */
const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
const posA = prim.getAttribute("POSITION");
const P = posA.getArray();
const nV = P.length / 3;
const eyeY = ex.face.eyeY;
const solve = (A, b) => { // Gaussian elimination, small dense
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) { let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r; [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
  return M.map((r, i) => r[n] / r[i]);
};
let use = [];
for (let i = 0; i < nV; i++) if (P[3 * i + 1] > eyeY + 0.005) use.push(i);
let q = null;
for (let pass = 0; pass < 8; pass++) {
  // A x² + B y² + C z² + D y + E z = 1 (her left and right are the same)
  const AtA = [...Array(5)].map(() => Array(5).fill(0)), Atb = Array(5).fill(0);
  for (const i of use) { const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; const r = [x * x, y * y, z * z, y, z]; for (let a = 0; a < 5; a++) { Atb[a] += r[a]; for (let b = 0; b < 5; b++) AtA[a][b] += r[a] * r[b]; } }
  q = solve(AtA, Atb);
  const res = use.map((i) => { const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; return q[0] * x * x + q[1] * y * y + q[2] * z * z + q[3] * y + q[4] * z - 1; });
  const sorted = [...res].sort((a, b) => a - b), cut = sorted[Math.floor(sorted.length * 0.9)];
  use = use.filter((_, k) => res[k] <= Math.max(cut, 0.02));
}
const [A, B, C, D, E] = q;
const cy = -D / (2 * B), cz = -E / (2 * C);
const k1 = 1 + B * cy * cy + C * cz * cz;
const ax = Math.sqrt(k1 / A), ay = Math.sqrt(k1 / B), az = Math.sqrt(k1 / C);
let moved = 0, most = 0;
const earX = 0.8 * ax;
for (let i = 0; i < nV; i++) {
  const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
  const dx = x, dy = y - cy, dz = z - cz, len = Math.hypot(dx, dy, dz);
  if (dz > -0.25 * az || len < 1e-6) continue;                  // only the back of the head
  const el = Math.asin(dy / len);
  if (el < -0.8) continue;                                       // never the neck under the skull
  if (Math.abs(x) > earX && y < eyeY + 0.05) continue;          // never the ears
  const r = len / Math.sqrt((dx * dx) / (ax * ax) + (dy * dy) / (ay * ay) + (dz * dz) / (az * az)); // the skull's radius this way
  if (len <= r) continue;
  const w = Math.min(1, Math.max(0, (el + 0.8) / 0.15));         // eased in above the neck
  const nl = len + (r - len) * w;
  P[3 * i] = dx / len * nl; P[3 * i + 1] = cy + dy / len * nl; P[3 * i + 2] = cz + dz / len * nl;
  moved++; most = Math.max(most, len - nl);
}
if (moved) {
  posA.setArray(P);
  // smooth normals again (welded by position, as build_toon_bodies.py made them)
  const idx = prim.getIndices().getArray(), key = (i) => `${Math.round(P[3 * i] * 1e5)},${Math.round(P[3 * i + 1] * 1e5)},${Math.round(P[3 * i + 2] * 1e5)}`;
  const acc = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
    const u = [P[3 * b] - P[3 * a], P[3 * b + 1] - P[3 * a + 1], P[3 * b + 2] - P[3 * a + 2]], v = [P[3 * c] - P[3 * a], P[3 * c + 1] - P[3 * a + 1], P[3 * c + 2] - P[3 * a + 2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [a, b, c]) { const k = key(i); const s = acc.get(k) ?? [0, 0, 0]; s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; acc.set(k, s); }
  }
  const N = prim.getAttribute("NORMAL").getArray();
  for (let i = 0; i < nV; i++) { const s = acc.get(key(i)); const l = Math.hypot(...s) || 1; N[3 * i] = s[0] / l; N[3 * i + 1] = s[1] / l; N[3 * i + 2] = s[2] / l; }
  prim.getAttribute("NORMAL").setArray(N);
}
console.log(`skull ellipsoid centre y ${cy.toFixed(3)} z ${cz.toFixed(3)} axes ${ax.toFixed(3)} ${ay.toFixed(3)} ${az.toFixed(3)}; bun off: ${moved} vertices, at most ${(most * 1000).toFixed(1)} mm`);
scene.setExtras({ ...ex, model: `toon-${id}`, woman: { id, label: LABEL[id], height: Math.round(top * 1e4) / 1e4, v: 2 } });
const out = path.join(ROOT, "public/star/women3d", `toon-${id}.glb`);
await io.write(out, doc);
console.log("wrote", out, "height", top.toFixed(4));
