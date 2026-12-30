/**
 * ONE BODY, MANY WOMEN (28 Dec 2026, RUL-3D-035: nobody ships with a reduced body). A new woman's file is her head and hair only;
 * from the neck down she is the first women's own body file, every triangle of it, joined here once when she is loaded. One mesh and
 * one picture as before, so one draw. Which triangles of the body stay is written in her file (tools/heads3d/women.py `onto`).
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

type Three = typeof THREE;
type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
export interface BodyJoin { body: "w1" | "w2"; /** How many triangles the body file has (it is the one this was made from). */ tris: number; /** Runs of triangles, in the file's order: left out, kept, left out… */ runs: number[]; /** Where the body's picture is in hers: x, y, width, height. */ uv: [number, number, number, number] }
interface Meta { quant?: { scale: number; offset: [number, number, number] }; join?: BodyJoin; __deq?: boolean; __joined?: boolean }

export function joinBody(T: Three, head: GLTF, body: GLTF): GLTF {
  const mh = head.scene.userData as Meta, mb = body.scene.userData as Meta, J = mh.join;
  if (!J || mh.__joined) return head;
  const H = head.scene.getObjectByName("Body") as THREE.SkinnedMesh, B = body.scene.getObjectByName("Body") as THREE.SkinnedMesh, gh = H.geometry, gb = B.geometry, ib = gb.index!;
  if (ib.count !== J.tris * 3) throw new Error(`${J.body}: the body file has ${ib.count / 3} triangles, her head was made for ${J.tris}`);
  const keep: number[] = []; let at = 0; J.runs.forEach((n, k) => { if (k % 2) for (let t = at; t < at + n; t++) keep.push(ib.getX(t * 3), ib.getX(t * 3 + 1), ib.getX(t * 3 + 2)); at += n; });
  const nh = gh.getAttribute("position").count, map = new Map<number, number>(), from: number[] = [];
  const idx = new Uint32Array(gh.index!.count + keep.length); for (let i = 0; i < gh.index!.count; i++) idx[i] = gh.index!.getX(i);
  keep.forEach((v, i) => { let m = map.get(v); if (m === undefined) { m = nh + from.length; map.set(v, m); from.push(v); } idx[gh.index!.count + i] = m; });
  const n = nh + from.length, g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(n < 65536 ? Uint16Array.from(idx) : idx, 1));
  // (both files keep their places as small numbers: the body's are put into the head's)
  const qb = mb.__deq || !mb.quant ? { scale: 1, offset: [0, 0, 0] } : mb.quant, qh = mh.quant ?? { scale: 1, offset: [0, 0, 0] };
  const make = (name: string, size: number, A: Float32Array | Uint16Array | Uint8Array, norm: boolean, f?: (v: number, k: number) => number) => {
    const a = gh.getAttribute(name) as Attr, b = gb.getAttribute(name) as Attr | undefined;
    for (let i = 0; i < nh; i++) for (let k = 0; k < size; k++) A[i * size + k] = a.getComponent(i, k) * (norm ? 255 : 1);
    if (b) from.forEach((v, i) => { for (let k = 0; k < size; k++) { const x = b.getComponent(v, k); A[(nh + i) * size + k] = (f ? f(x, k) : x) * (norm ? 255 : 1); } });
    g.setAttribute(name, new T.BufferAttribute(A, size, norm)); return A;
  };
  const P = make("position", 3, new Float32Array(n * 3), false, (x, k) => (x * qb.scale + qb.offset[k] - qh.offset[k]) / qh.scale) as Float32Array;
  make("normal", 3, new Float32Array(n * 3), false); make("uv", 2, new Float32Array(n * 2), false, (x, k) => J.uv[k] + x * J.uv[k + 2]);
  make("skinIndex", 4, new Uint16Array(n * 4), false); make("skinWeight", 4, new Float32Array(n * 4), false);
  if (gh.getAttribute("uv1")) make("uv1", 2, new Float32Array(n * 2), false);
  // where the two meet, her side's points go exactly onto the body's (each file rounds its own way: under a third of a millimetre)
  const C = 0.0006 / qh.scale, cells = new Map<string, number[]>(), cell = (x: number) => Math.round(x / C);
  let top = -9; for (let i = nh; i < n; i++) top = Math.max(top, P[i * 3 + 1]);
  for (let i = nh; i < n; i++) if (P[i * 3 + 1] > top - 0.12 / qh.scale) { const k = `${cell(P[i * 3])},${cell(P[i * 3 + 1])},${cell(P[i * 3 + 2])}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(i); }
  for (let i = 0; i < nh; i++) {
    if (P[i * 3 + 1] > top + C || (gh.getAttribute("uv1")?.getY(i) ?? 0) > 0.05) continue;
    let best = -1, d = 0.0004 / qh.scale; const c = [0, 1, 2].map((k) => cell(P[i * 3 + k]));
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const j of cells.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) ?? []) { const e = Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]); if (e < d) { d = e; best = j; } }
    if (best >= 0) P.copyWithin(i * 3, best * 3, best * 3 + 3);
  }
  H.geometry = g; mh.__joined = true;
  return head;
}
