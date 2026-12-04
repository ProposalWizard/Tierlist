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
const LABEL = { w1: "Woman", w2: "Fuller, older", w3: "Girl", k1: "Boy", k2: "Teen lad" };
// the kids (tools/kids3d, 3 Dec 2026) are finished the same way: a `kid` extra instead of `woman` (the clothes read
// `woman` to cut a woman's top), written to public/star/kids3d/
const KID = /^k\d/.test(id);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const scene = doc.getRoot().listScenes()[0];
const ex = scene.getExtras();
let top = 0;
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute("POSITION"); const mx = a.getMax([0, 0, 0]); top = Math.max(top, mx[1]); }

/**
 * THE BUN OFF (--bun-off; not used for the shipped bodies, kept for a concept that still has a knot). Her first concept wears her hair tied back so the separate hair files can sit on her head, but the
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
// each point weighs its share of the surface: the picture-to-3D mesh packs a knot with small triangles, and
// counted point by point the knot outvoted the skull (w3: the fit took the knot for her skull)
const area = new Float64Array(nV);
{
  const idx = prim.getIndices().getArray();
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
    const u = [P[3 * b] - P[3 * a], P[3 * b + 1] - P[3 * a + 1], P[3 * b + 2] - P[3 * a + 2]], v = [P[3 * c] - P[3 * a], P[3 * c + 1] - P[3 * a + 1], P[3 * c + 2] - P[3 * a + 2]];
    const ar = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 6;
    area[a] += ar; area[b] += ar; area[c] += ar;
  }
}
const SPHERE = opt("skull") === "sphere";
const all = [];
for (let i = 0; i < nV; i++) if (P[3 * i + 1] > eyeY + 0.005) all.push(i);
let use = all, q = null;
for (let pass = 0; pass < 10; pass++) {
  // A x² + B y² + C z² + D y + E z = 1 (her left and right are the same). --skull=sphere: A = B = C (the
  // girl's round toon skull; fitted on a cap above the eyes the free ellipsoid came out flat and long)
  const basis = SPHERE ? (x, y, z) => [x * x + y * y + z * z, y, z] : (x, y, z) => [x * x, y * y, z * z, y, z];
  const n = SPHERE ? 3 : 5;
  const AtA = [...Array(n)].map(() => Array(n).fill(0)), Atb = Array(n).fill(0);
  for (const i of use) { const wa = area[i]; const r = basis(P[3 * i], P[3 * i + 1], P[3 * i + 2]); for (let a = 0; a < n; a++) { Atb[a] += wa * r[a]; for (let b = 0; b < n; b++) AtA[a][b] += wa * r[a] * r[b]; } }
  const s = solve(AtA, Atb);
  q = SPHERE ? [s[0], s[0], s[0], s[1], s[2]] : s;
  // every pass starts from the whole cap again and drops only what sticks OUT (the knot), by its spread:
  // dropping a share each pass instead carved the skull in (w3: a 75 mm tall skull, a jagged back)
  const res = all.map((i) => { const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; return q[0] * x * x + q[1] * y * y + q[2] * z * z + q[3] * y + q[4] * z - 1; });
  const sorted = [...res].sort((a, b) => a - b), med = sorted[sorted.length >> 1];
  const mad = [...res.map((r) => Math.abs(r - med))].sort((a, b) => a - b)[res.length >> 1];
  use = all.filter((_, k) => res[k] <= med + 2.5 * mad);
}
const [A, B, C, D, E] = q;
const cy = -D / (2 * B), cz = -E / (2 * C);
const k1 = 1 + B * cy * cy + C * cz * cz;
const ax = Math.sqrt(k1 / A), ay = Math.sqrt(k1 / B), az = Math.sqrt(k1 / C);
let moved = 0, most = 0;
const earX = 0.8 * ax;
const BUN_OFF = args.includes("--bun-off");   // off by default: only a body whose generated head still wears a knot
const TOL = 0.004;                             // her own skull's bumps stay
// a point of the back of the head that may move (never the face, the ears or the neck under the skull)
const backOf = (i) => {
  const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
  const dx = x, dy = y - cy, dz = z - cz, len = Math.hypot(dx, dy, dz);
  if (dz > -0.25 * az || len < 1e-6) return null;
  const el = Math.asin(dy / len);
  if (el < -0.8) return null;
  if (Math.abs(x) > earX && y < eyeY + 0.05) return null;
  const r = len / Math.sqrt((dx * dx) / (ax * ax) + (dy * dy) / (ay * ay) + (dz * dz) / (az * az)); // the skull's radius this way
  return { dir: [dx / len, dy / len, dz / len], len, r, el };
};
if (BUN_OFF) {
  // 1. the knot: every back point standing out past the skull, and the way it points (weighted by how far)
  const pts = [];
  const axis = [0, 0, 0];
  for (let i = 0; i < nV; i++) { const b = backOf(i); if (!b) continue; pts.push([i, b]); if (b.len > b.r + TOL) for (let k = 0; k < 3; k++) axis[k] += b.dir[k] * (b.len - b.r); }
  const al = Math.hypot(...axis) || 1; axis.forEach((_, k) => { axis[k] /= al; });
  const ang = (b) => Math.acos(Math.max(-1, Math.min(1, b.dir[0] * axis[0] + b.dir[1] * axis[1] + b.dir[2] * axis[2])));
  let cone = 0;
  for (const [, b] of pts) if (b.len > b.r + TOL) cone = Math.max(cone, ang(b));
  cone += 0.12;
  // 2. her skull just outside the knot: the ring's own distance from the centre, as a share of the fit's
  const ring = pts.filter(([, b]) => { const a = ang(b); return a > cone && a < cone + 0.18; }).map(([, b]) => b.len / b.r).sort((a, b) => a - b);
  const ringK = ring.length ? ring[ring.length >> 1] : 1;
  // 3. everything inside the cone goes onto that skull (out of the knot AND up out of the crease round its
  //    foot, which left a step when only the outside was pulled in), eased out to nothing at the cone's edge
  for (const [i, b] of pts) {
    const a = ang(b);
    if (a >= cone) continue;
    const w = Math.min(1, (cone - a) / 0.12) * Math.min(1, Math.max(0, (b.el + 0.8) / 0.15));
    const nl = b.len + (b.r * ringK - b.len) * w;
    if (Math.abs(nl - b.len) < 1e-5) continue;
    P[3 * i] = b.dir[0] * nl; P[3 * i + 1] = cy + b.dir[1] * nl; P[3 * i + 2] = cz + b.dir[2] * nl;
    moved++; most = Math.max(most, Math.abs(b.len - nl));
  }
  console.log(`knot axis ${axis.map((v) => v.toFixed(2)).join(" ")} cone ${(cone * 57.3).toFixed(0)}° ring ${ringK.toFixed(3)} of the fit`);
}

/**
 * THE WEB (RUL-3D-005). Her concept stands with her hands at her thighs, and the picture-to-3D model joins a
 * hand to the thigh where they touch. fit.py turns her arms out into the skeleton's own rest pose, so that join
 * becomes a web of long triangles from the hand to the thigh, and its thigh end a fin the trousers were cut
 * round (w1: trousers flared out to her hand). An arm and a leg never share a triangle on a body, so:
 *  1. every triangle with a hand or arm point AND a leg or hip point and an edge over 5 cm goes;
 *  2. a leg point left standing out of its leg (past 1.3 times the leg's own size at that height) goes back in.
 */
let unwebbed = 0, finIn = 0;
{
  const skin = doc.getRoot().listSkins()[0];
  const names = skin.listJoints().map((j) => j.getName());
  const JA = prim.getAttribute("JOINTS_0"), WA = prim.getAttribute("WEIGHTS_0");
  const ARM = /Arm|Hand|Thumb|Index|Middle|Ring|Pinky/, LEG = /UpLeg|Leg$|Foot|Toe/;
  const part = new Int8Array(nV); // 1 arm, 2 leg (left/right by x), 0 other
  const legSide = new Int8Array(nV);
  const j4 = [0, 0, 0, 0], w4 = [0, 0, 0, 0];
  for (let i = 0; i < nV; i++) {
    JA.getElement(i, j4); WA.getElement(i, w4);
    let a = 0, l = 0, lx = 0;
    for (let k = 0; k < 4; k++) { const n = names[j4[k]] ?? ""; if (ARM.test(n)) a += w4[k]; else if (LEG.test(n)) { l += w4[k]; lx += (n.startsWith("Left") ? 1 : -1) * w4[k]; } }
    part[i] = a > 0.5 ? 1 : l > 0.5 ? 2 : 0;
    legSide[i] = lx >= 0 ? 1 : -1;
  }
  const ix = prim.getIndices(), I = ix.getArray(), keep = [];
  const d = (a, b) => Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]];
    const ps = [part[a], part[b], part[c]];
    const mixed = ps.includes(1) && ps.some((q) => q !== 1);
    const long = Math.max(d(a, b), d(b, c), d(c, a)) > 0.05;
    if (mixed && long) { unwebbed++; continue; }
    keep.push(a, b, c);
  }
  if (unwebbed) ix.setArray(new (I.constructor)(keep));
  // 2. THE SHORTS. Her concept's shorts are loose, and the model sculpts them as a flared skirt round the top of
  //    each thigh (wider than the thigh, out to where her hand hung): long trousers were cut round that flare. Up
  //    the shorts, each leg point is held inside the bare thigh's own size just below the hem, growing a third
  //    by the hip (a woman's thigh is widest at the top), measured round the leg's own bone line.
  const Jn = ex.joints, lo = ex.kit?.shortsLoY;
  if (Jn && lo) for (const [side, up, knee] of [[1, Jn.LeftUpLeg, Jn.LeftLeg], [-1, Jn.RightUpLeg, Jn.RightLeg]]) {
    const axisAt = (y) => { const t = (y - knee[1]) / (up[1] - knee[1]); return [knee[0] + (up[0] - knee[0]) * t, knee[2] + (up[2] - knee[2]) * t]; };
    const mine = [];
    for (let i = 0; i < nV; i++) if (part[i] === 2 && legSide[i] === side) mine.push(i);
    const rad = (i) => { const [ax, az] = axisAt(P[3 * i + 1]); return Math.hypot(P[3 * i] - ax, P[3 * i + 2] - az); };
    const bare = mine.filter((i) => P[3 * i + 1] > lo - 0.07 && P[3 * i + 1] < lo - 0.02).map(rad).sort((a, b) => a - b);
    if (bare.length < 8) continue;
    const r0 = bare[Math.floor(bare.length * 0.6)];
    for (const i of mine) {
      const y = P[3 * i + 1];
      if (y < lo - 0.02 || y > up[1]) continue;
      const t = Math.min(1, Math.max(0, (y - (lo - 0.02)) / (up[1] - lo + 0.02)));
      const allow = r0 * (1 + 0.33 * t);
      const [ax, az] = axisAt(y), dx = P[3 * i] - ax, dz = P[3 * i + 2] - az, r = Math.hypot(dx, dz);
      if (r <= allow) continue;
      P[3 * i] = ax + dx / r * allow; P[3 * i + 2] = az + dz / r * allow;
      if (P[3 * i] * side < 0.004) P[3 * i] = 0.004 * side;   // never past her middle
      finIn++; moved++;
    }
    console.log(`leg ${side > 0 ? "L" : "R"}: bare thigh ${(r0 * 1000).toFixed(0)} mm under the shorts`);
  }
  console.log(`the web: ${unwebbed} hand-to-thigh triangles off, ${finIn} shorts points in to the thigh`);
}
// RUL-3D-006: her height does not change (the skull put back round may not rise past her own top)
if (moved) for (let i = 0; i < nV; i++) if (P[3 * i + 1] > top) P[3 * i + 1] = top;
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
const own = { id, label: LABEL[id], height: Math.round(top * 1e4) / 1e4, v: 2 };
scene.setExtras({ ...ex, model: `toon-${id}`, ...(KID ? { kid: own } : { woman: own }) });
const out = path.join(ROOT, KID ? "public/star/kids3d" : "public/star/women3d", `toon-${id}.glb`);
await io.write(out, doc);
console.log("wrote", out, "height", top.toFixed(4));
