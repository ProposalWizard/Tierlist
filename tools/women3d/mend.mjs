#!/usr/bin/env node
/**
 * MENDS a woman's or kid's file in place, moving no point (30 Dec 2026, RUL-3D-036): node tools/women3d/mend.mjs --tools=… FILE.glb…
 *  1. small openings below the neck (you saw through her shirt at the shoulder and under the arm) are filled between the points round them,
 *     each in one flat colour, the new triangles after all the others; the heads made for that body are told (womenJoin.ts `join`)
 *  2. pieces of hair built inside out (scripts/lookcheck/insideout.mjs) are turned the right way
 * Nothing to mend = the file is left as it is.
 */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const args = process.argv.slice(2), files = args.filter((a) => !a.startsWith("--")), req = createRequire(path.join(path.resolve(args.find((a) => a.startsWith("--tools="))?.slice(8) ?? "."), "noop.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS, EXTMeshoptCompression } = req("@gltf-transform/extensions"), { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const save = async (doc, f) => { for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === "EXT_meshopt_compression") e.setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(f, doc); };

for (const f of files) {
  const doc = await io.read(f), scene = doc.getRoot().listScenes()[0], ex = scene.getExtras(), q = ex.quant ?? { scale: 1, offset: [0, 0, 0] };
  const prim = doc.getRoot().listNodes().find((n) => n.getName() === "Body").getMesh().listPrimitives()[0], pos = prim.getAttribute("POSITION"), n0 = pos.getCount();
  const M = Array.from({ length: n0 }, (_, i) => pos.getElement(i, []).map((v, k) => v * q.scale + q.offset[k])), I = Array.from(prim.getIndices().getArray()), tris0 = I.length / 3;
  const weld = (u) => { const m = new Map(); return M.map((p) => { const k = p.map((v) => Math.round(v / u)).join(); if (!m.has(k)) m.set(k, m.size); return m.get(k); }); };

  // ── 1. openings ──
  const holes = [], add = []; let nAdd = 0;
  if (!ex.join) {
    const w = weld(1e-3), E = new Set(), next = new Map(), top = ex.joints.neck[1], own = new Map();
    const each = (g) => { for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3]; if (w[a] !== w[b]) g(a, b); } };
    each((a, b) => E.add(`${w[a]}_${w[b]}`));
    each((a, b) => { own.set(w[a], own.get(w[a]) ?? a); if (!E.has(`${w[b]}_${w[a]}`)) next.set(w[b], [...(next.get(w[b]) ?? []), w[a]]); });
    for (const s of [...next.keys()]) {
      const L = []; let c = s; while (L.length <= 40 && next.get(c)?.length) { L.push(c); c = next.get(c).pop(); if (c === s) break; }
      if (c !== s || L.length < 3 || L.length > 40) continue;
      const at = (v) => M[own.get(v)], span = Math.max(...[0, 1, 2].map((k) => Math.max(...L.map((v) => at(v)[k])) - Math.min(...L.map((v) => at(v)[k]))));
      if (L.some((v) => at(v)[1] > top) || span > 0.14) continue;
      holes.push(`${L.length} points, ${(span * 1000).toFixed(0)} mm at ${at(L[0]).map((v) => v.toFixed(2))}`);
      const id = new Map(L.map((v, i) => [v, n0 + nAdd + i])), one = own.get(L[0]); L.forEach((v) => add.push([own.get(v), one])); nAdd += L.length;
      const d = (a, b) => Math.hypot(...[0, 1, 2].map((k) => at(a)[k] - at(b)[k])), l = [...L];
      while (l.length > 2) { let i = 0; for (let j = 1; j < l.length; j++) if (d(l[j], l[(j + 2) % l.length]) < d(l[i], l[(i + 2) % l.length])) i = j; const m = (i + 1) % l.length; I.push(id.get(l[i]), id.get(l[m]), id.get(l[(i + 2) % l.length])); l.splice(m, 1); }
    }
  }
  if (nAdd) for (const sem of prim.listSemantics()) {
    const a = prim.getAttribute(sem), z = a.getElementSize(), A = a.getArray(), B = new A.constructor((n0 + nAdd) * z); B.set(A);
    add.forEach(([v, one], i) => { const from = sem === "TEXCOORD_0" ? one : v; for (let k = 0; k < z; k++) B[(n0 + i) * z + k] = A[from * z + k]; }); a.setArray(B);
  }

  // ── 2. inside out (a closed piece whose volume is negative) ──
  const w = weld(1e-5), up = [...Array(Math.max(...w) + 1).keys()], root = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let t = 0; t < tris0 * 3; t += 3) { const a = root(w[I[t]]); up[root(w[I[t + 1]])] = a; up[root(w[I[t + 2]])] = a; }
  const mid = new Map(), vol = new Map(), num = new Map(), bad = new Set();
  M.forEach((p, i) => { const c = mid.get(root(w[i])) ?? [0, 0, 0, 0]; p.forEach((v, k) => { c[k] += v; }); c[3]++; mid.set(root(w[i]), c); });
  for (let t = 0; t < tris0 * 3; t += 3) { const r = root(w[I[t]]), c = mid.get(r), [a, b, d] = [0, 1, 2].map((e) => M[I[t + e]].map((v, k) => v - c[k] / c[3])); vol.set(r, (vol.get(r) ?? 0) + a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0])); num.set(r, (num.get(r) ?? 0) + 1); }
  for (const [r, v] of vol) if (v < 0 && num.get(r) >= 12) bad.add(r);
  let turned = 0; for (let t = 0; t < tris0 * 3; t += 3) if (bad.has(root(w[I[t]]))) { [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]]; turned++; }
  if (turned) { const N = prim.getAttribute("NORMAL"), A = N.getArray().slice(); for (let i = 0; i < n0; i++) if (bad.has(root(w[i]))) for (let k = 0; k < 3; k++) A[i * 3 + k] = -A[i * 3 + k]; N.setArray(A); }

  if (!nAdd && !turned) { console.log(path.basename(f), "nothing to mend"); continue; }
  const n = pos.getCount(); prim.getIndices().setArray(n < 65536 ? Uint16Array.from(I) : Uint32Array.from(I)); const kb = fs.statSync(f).size; await save(doc, f);
  console.log(path.basename(f), `${holes.length} openings closed (+${I.length / 3 - tris0} triangles), ${turned} of ${tris0} triangles turned, ${(kb / 1024).toFixed(0)} -> ${(fs.statSync(f).size / 1024).toFixed(0)} KB`); holes.forEach((h) => console.log("   ", h));
  // the heads that wear this body
  if (nAdd) for (const g of fs.readdirSync(path.dirname(f)).filter((x) => /^toon-w\d+\.glb$/.test(x)).map((x) => path.join(path.dirname(f), x))) {
    const d = await io.read(g), s = d.getRoot().listScenes()[0], e = structuredClone(s.getExtras()), J = e.join; if (!J || `toon-${J.body}.glb` !== path.basename(f)) continue;
    if (J.tris !== tris0) throw new Error(`${g} was made for ${J.tris} triangles, not ${tris0}`);
    const more = I.length / 3 - tris0, sum = J.runs.reduce((a, b) => a + b, 0); if (sum < tris0) J.runs.push(...(J.runs.length % 2 ? [0, tris0 - sum] : [tris0 - sum])); if (J.runs.length % 2) J.runs.push(more); else J.runs[J.runs.length - 1] += more;
    J.tris += more; s.setExtras(e); await save(d, g); console.log("   ", path.basename(g), "told");
  }
}
