/** Raw sculpts -> small meshes: simplified, quantised, one file. See README.md. */
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { MeshoptSimplifier, MeshoptEncoder } from "meshoptimizer";
const RAW = process.env.GAFF_OUT ?? "/tmp/gaff/raw", OUT = new URL("../../public/gaffers/", import.meta.url).pathname;
const TARGET = Number(process.argv[2] ?? 5800);
await MeshoptSimplifier.ready; await MeshoptEncoder.ready; mkdirSync(OUT, { recursive: true });
const chunks = []; let at = 0; const index = {};
const put = (u8) => { const o = at; chunks.push(u8); at += u8.length; const pad = (4 - (at % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); at += pad; } return [o, u8.length]; };
/** Weld points that landed on each other, drop the slivers, then simplify; loosen until it is small enough. */
function shrink(idx, V, want) {
  const key = new Map(), rep = new Map(), t = [];
  const w = (v) => { let r = rep.get(v); if (r !== undefined) return r; const k = [0, 1, 2].map((c) => Math.round(V[v * 3 + c] * 1500)).join(); r = key.get(k); if (r === undefined) { key.set(k, v); r = v; } rep.set(v, r); return r; };
  for (let i = 0; i < idx.length; i += 3) { const a = w(idx[i]), b = w(idx[i + 1]), c = w(idx[i + 2]); if (a !== b && b !== c && a !== c) t.push(a, b, c); }
  // Local numbering: the simplifier measures error against what it is given.
  const loc = new Map(), back = []; const T = new Uint32Array(t.map((v) => { let n = loc.get(v); if (n === undefined) { n = back.length; loc.set(v, n); back.push(v); } return n; }));
  const P = new Float32Array(back.length * 3); back.forEach((v, i) => P.set(V.subarray(v * 3, v * 3 + 3), i * 3));
  let r = T; for (const e of [0.02, 0.05, 0.12, 0.3]) { [r] = MeshoptSimplifier.simplify(T, P, 3, Math.min(want, T.length), e, []); if (r.length <= want * 1.15) break; }
  return Array.from(r, (v) => back[v]);
}
const cl = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
for (const f of readdirSync(RAW).filter((x) => x.endsWith(".json")).sort()) {
  const meta = JSON.parse(readFileSync(`${RAW}/${f}`)), rd = (k, T) => { const b = readFileSync(`${RAW}/${meta.name}.${k}`); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const V = rd("V", Float32Array), N = rd("N", Float32Array), C = rd("C", Uint8Array), K = rd("K", Uint8Array), J = rd("J", Uint8Array), W = rd("W", Float32Array), F = rd("F", Uint32Array), P = rd("P", Uint32Array), Q = rd("Q", Float32Array);
  // Each part keeps triangles by its visible size, so an eye never turns to a cube and a shirt never hogs.
  const total = F.length / 3; let o = 0; const parts = []; let area = 0;
  for (let i = 0; i < P.length; i++) { const idx = F.subarray(o * 3, (o + P[i]) * 3); let a = 0; for (let t = 0; t < idx.length; t += 3) { const [p, q, r] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3]; const ux = V[q] - V[p], uy = V[q + 1] - V[p + 1], uz = V[q + 2] - V[p + 2], vx = V[r] - V[p], vy = V[r + 1] - V[p + 1], vz = V[r + 2] - V[p + 2]; a += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; } parts.push({ idx, a: Math.sqrt(a) * Q[i], n: P[i] }); area += Math.sqrt(a) * Q[i]; o += P[i]; }
  const out = [];
  for (const p of parts) { const want = Math.min(p.n, Math.max(44, Math.round((TARGET * p.a) / area))) * 3; out.push(...shrink(p.idx, V, want)); }
  // Only the points still used, in drawing order.
  const map = new Map(), order = []; const I = new Uint16Array(out.length); out.forEach((v, i) => { let n = map.get(v); if (n === undefined) { n = order.length; map.set(v, n); order.push(v); } I[i] = n; });
  const n = order.length, S = 32767 / 3.2; const pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), jo = new Uint8Array(n * 4), we = new Uint8Array(n * 4);
  order.forEach((v, i) => { for (let k = 0; k < 3; k++) { pos[i * 4 + k] = Math.round(V[v * 3 + k] * S); nor[i * 4 + k] = cl(N[v * 3 + k]); } for (let k = 0; k < 4; k++) { col[i * 4 + k] = C[v * 4 + k]; jo[i * 4 + k] = J[v * 4 + k]; } mat[i * 4] = K[v * 2] * 85; mat[i * 4 + 1] = K[v * 2 + 1]; let s = 0; for (let k = 0; k < 4; k++) { we[i * 4 + k] = Math.round(W[v * 4 + k] * 255); s += we[i * 4 + k]; } we[i * 4] += 255 - s; });
  const u8 = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const enc = (a, stride) => MeshoptEncoder.encodeGltfBuffer(u8(a), n, stride, "ATTRIBUTES");
  index[meta.name] = { n, tris: I.length / 3, height: meta.height, hips: meta.hips, stripe: meta.stripe ?? undefined, joints: meta.joints, pos: put(enc(pos, 8)), nor: put(enc(nor, 4)), col: put(enc(col, 4)), mat: put(enc(mat, 4)), jo: put(enc(jo, 4)), we: put(enc(we, 4)), idx: put(MeshoptEncoder.encodeGltfBuffer(u8(I), I.length, 2, "TRIANGLES")), ni: I.length };
  console.log(meta.name.padEnd(12), `${total} -> ${I.length / 3} triangles, ${n} points`);
}
const all = new Uint8Array(at); let p = 0; for (const c of chunks) { all.set(c, p); p += c.length; }
writeFileSync(`${OUT}figures.bin`, all); writeFileSync(`${OUT}figures.json`, JSON.stringify(index)); console.log(`figures.bin ${(at / 1024).toFixed(0)} KB`);
