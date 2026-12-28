#!/usr/bin/env node
/**
 * Room for sculpted hair inside the same triangle budget: the BODY below the neck is drawn with fewer triangles where nobody
 * can see it (flat cloth), the head, the hands, the picture's seams and every joint kept. Prints how far the surface moved.
 *   node tools/heads3d/thin_body.mjs DUMP OUTDUMP TRIANGLES --tools=<dir with meshoptimizer>
 */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const a = process.argv.slice(2).filter((x) => !x.startsWith("--")), tools = process.argv.find((x) => x.startsWith("--tools=")).slice(8);
const { MeshoptSimplifier: M } = createRequire(path.join(path.resolve(tools), "noop.js"))("meshoptimizer"); await M.ready; M.useExperimentalFeatures = true;
const [src, out, want] = a, rd = (n, T) => { const b = fs.readFileSync(path.join(src, n)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const P = rd("pos.f32", Float32Array), N = rd("nor.f32", Float32Array), UV = rd("uv.f32", Float32Array), I = rd("idx.u32", Uint32Array), W = rd("weights.f32", Float32Array), J = rd("joints.u16", Uint16Array);
const head = JSON.parse(fs.readFileSync(path.join(src, "head.json"), "utf8")), n = P.length / 3, names = head.joints, neck = head.extras.kit.collarY;
const hand = names.map((s) => /Hand|Finger|Thumb|Index|Middle|Ring|Pinky/i.test(s)), lock = new Uint8Array(n), at = new Float32Array(n * 5);
for (let i = 0; i < n; i++) {
  let h = 0; for (let k = 0; k < 4; k++) if (hand[J[i * 4 + k]]) h += W[i * 4 + k];
  lock[i] = P[i * 3 + 1] > neck - 0.02 || h > 0.3 ? 1 : 0; at.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], UV[i * 2], UV[i * 2 + 1]], i * 5);
}
const [idx, err] = M.simplifyWithAttributes(I, P, 3, at, 5, [0.35, 0.35, 0.35, 1.5, 1.5], lock, +want * 3, 0.02, ["LockBorder"]);
const map = new Int32Array(n).fill(-1); let m = 0; for (const i of idx) if (map[i] < 0) map[i] = m++;
const take = (A, k) => { const o = new A.constructor(m * k); for (let i = 0; i < n; i++) if (map[i] >= 0) for (let c = 0; c < k; c++) o[map[i] * k + c] = A[i * k + c]; return o; };
fs.mkdirSync(out, { recursive: true }); const wr = (f, A) => fs.writeFileSync(path.join(out, f), Buffer.from(A.buffer, A.byteOffset, A.byteLength));
wr("pos.f32", take(P, 3)); wr("nor.f32", take(N, 3)); wr("uv.f32", take(UV, 2)); wr("weights.f32", take(W, 4)); wr("joints.u16", take(J, 4)); wr("idx.u32", Uint32Array.from(idx, (i) => map[i]));
for (const [f, k] of [["mask.u8", 3], ["whead.f32", 1]]) wr(f, take(f.endsWith("u8") ? rd(f, Uint8Array) : rd(f, Float32Array), k));
for (const f of ["color.png", "mask.png"]) fs.copyFileSync(path.join(src, f), path.join(out, f));
fs.writeFileSync(path.join(out, "head.json"), JSON.stringify({ ...head, verts: m, tris: idx.length / 3 }));
// how far any old point is from the new surface
const tri = []; for (let t = 0; t < idx.length; t += 3) tri.push([idx[t], idx[t + 1], idx[t + 2]].map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]));
const C = 0.03, cells = new Map(), key = (x, y, z) => `${Math.floor(x / C)},${Math.floor(y / C)},${Math.floor(z / C)}`;
tri.forEach((t, q) => { const lo = [0, 1, 2].map((c) => Math.floor(Math.min(...t.map((p) => p[c])) / C)), hi = [0, 1, 2].map((c) => Math.floor(Math.max(...t.map((p) => p[c])) / C)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = `${x},${y},${z}`; (cells.get(k) ?? cells.set(k, []).get(k)).push(q); } });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const near = (p, [a, b, c]) => { const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); const len = (u, v) => { const q = [a[0] + ab[0] * u + ac[0] * v, a[1] + ab[1] * u + ac[1] * v, a[2] + ab[2] * u + ac[2] * v], d = sub(p, q); return Math.sqrt(dot(d, d)); };
  if (d1 <= 0 && d2 <= 0) return len(0, 0); const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return len(1, 0); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return len(d1 / (d1 - d3), 0);
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return len(0, 1); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return len(0, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return len(1 - w, w); } const k = 1 / (va + vb + vc); return len(vb * k, vc * k); };
const D = []; for (let i = 0; i < n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; let b = 1; for (const q of cells.get(key(...p)) ?? []) b = Math.min(b, near(p, tri[q])); if (b < 1) D.push(b); }
D.sort((x, y) => x - y); console.log(`${out}: ${I.length / 3} -> ${idx.length / 3} triangles; the body's surface moved ${(D[D.length >> 1] * 1000).toFixed(2)} mm in the middle, ${(D[Math.floor(D.length * .99)] * 1000).toFixed(2)} mm for the worst 1 in 100, ${(D[D.length - 1] * 1000).toFixed(2)} mm at the most (error ${err.toFixed(5)})`);
