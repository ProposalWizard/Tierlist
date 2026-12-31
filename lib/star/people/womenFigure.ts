/**
 * THE HEAVIER WOMEN'S FIGURE (31 Dec 2026). The one body w2, w12, w13 and w17 share had shoulders as flat as a shelf, arms as thick
 * as her neck and a front in one straight line from bust to belly, so from the match and the house she read as a block with a small
 * head. Her points are moved once, when she is loaded: sloping shoulders, a neck that runs into them, slimmer upper arms, a waist
 * under the bust. Her joints, height, head, face and hands stay where they are; nobody else's body goes through here.
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

type V3 = [number, number, number];
interface Meta { quant?: { scale: number; offset: V3 }; joints: Record<string, V3>; __deq?: boolean; __figure?: boolean; heavier?: boolean; kit?: { collarY?: number } }

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hill = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2));

/** Where a point of her body goes (metres, as she stands in her file). `arm`: how much of it is upper arm, 0 to 1. */
export function heavierPoint(p: V3, arm: number, J: Record<string, V3>): V3 {
  let [x, y, z] = p; const side = x < 0 ? -1 : 1, ax = Math.abs(x);
  const body = 1 - arm;
  // the waist in from the sides and more from the front, the hips, the belly and her behind a little
  const w = hill(y, 1.105, 0.075) * body, h = hill(y, 0.86, 0.12) * body * ss(0.6, 0.72, y), b = hill(y, 0.97, 0.09) * body, under = hill(y, 0.8, 0.055) * body;
  x *= 1 - 0.09 * w - 0.08 * h; z *= z > 0 ? 1 - 0.09 * w - 0.17 * b - 0.05 * h - 0.13 * under : 1 - 0.06 * b - 0.16 * h;
  // the upper arm slimmer round its own bone
  const A = J.LeftArm, F = J.LeftForeArm;
  if (arm > 0) {
    const d = [F[0] - A[0], F[1] - A[1], F[2] - A[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = ((ax - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / L;
    const k = 0.13 * arm * ss(-0.05, 0.25, t) * (1 - ss(0.85, 1.15, t)), c = [A[0] + d[0] * t, A[1] + d[1] * t, A[2] + d[2] * t];
    x += (side * c[0] - x) * k; y += (c[1] - y) * k; z += (c[2] - z) * k;
  }
  // the shoulders slope: down and a little in towards the point, all of it at the top and none by the armpit
  const top = ss(1.2, 1.35, y), out = ss(0.055, 0.225, ax);
  y -= 0.038 * out * top; x -= side * 0.012 * out * top;
  // and the neck runs down into them
  y += 0.02 * hill(ax, 0.105, 0.035) * ss(1.3, 1.355, y) * (1 - ss(1.4, 1.43, y));
  return [x, y, z];
}

/** Long edges cut in half, twice, where `near` says; every value a point carries is halved with it. */
function split(T: typeof import("three"), g0: THREE.BufferGeometry, near: (y: number) => boolean, longest: number): THREE.BufferGeometry {
  let g = g0;
  for (let pass = 0; pass < 2; pass++) {
    const P = g.getAttribute("position"), I = g.index!.array, SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"), mid = new Map<string, number>(), pair: [number, number][] = [], idx: number[] = [];
    const half = (a: number, b: number) => {
      if (!near((P.getY(a) + P.getY(b)) / 2) || Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)) < longest) return -1;
      const k = a < b ? `${a}_${b}` : `${b}_${a}`; let m = mid.get(k); if (m === undefined) { m = P.count + pair.length; pair.push([a, b]); mid.set(k, m); } return m;
    };
    for (let t = 0; t < I.length; t += 3) {
      const v = [I[t], I[t + 1], I[t + 2]], m = [half(v[0], v[1]), half(v[1], v[2]), half(v[2], v[0])], n = m.filter((x) => x >= 0).length;
      if (!n) idx.push(v[0], v[1], v[2]);
      else if (n === 3) idx.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]);
      else { const f: number[] = []; for (let e = 0; e < 3; e++) { f.push(v[e]); if (m[e] >= 0) f.push(m[e]); } const s = f.findIndex((x) => m.includes(x)); for (let k = 1; k + 1 < f.length; k++) idx.push(f[s], f[(s + k) % f.length], f[(s + k + 1) % f.length]); }
    }
    if (!pair.length) return g;
    const N = P.count + pair.length, out = new T.BufferGeometry(), bones = pair.map(([a, b]) => {
      const w = new Map<number, number>(); for (const v of [a, b]) for (let k = 0; k < 4; k++) { const x = SW.getComponent(v, k) / 2; if (x) w.set(SI.getComponent(v, k), (w.get(SI.getComponent(v, k)) ?? 0) + x); }
      const top = Array.from(w).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((t, [, x]) => t + x, 0) || 1; return top.map(([b2, x]) => [b2, x / sum]);
    });
    for (const [name, a] of Object.entries(g.attributes)) {
      const s = a.itemSize, bone = name === "skinIndex", A = bone ? new Uint16Array(N * s) : new Float32Array(N * s);
      for (let i = 0; i < P.count; i++) for (let k = 0; k < s; k++) A[i * s + k] = a.getComponent(i, k);
      pair.forEach(([x, y], i) => { for (let k = 0; k < s; k++) A[(P.count + i) * s + k] = bone || name === "skinWeight" ? bones[i][k]?.[bone ? 0 : 1] ?? 0 : (a.getComponent(x, k) + a.getComponent(y, k)) / 2; });
      out.setAttribute(name, new T.BufferAttribute(A, s));
    }
    out.setIndex(new T.BufferAttribute(N < 65536 ? Uint16Array.from(idx) : Uint32Array.from(idx), 1)); g = out;
  }
  g.userData = g0.userData; g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}

export function heavierFigure(T: typeof import("three"), g: GLTF): GLTF {
  const u = g.scene.userData as Meta; if (u.__figure) return g;
  const B = g.scene.getObjectByName("Body") as THREE.SkinnedMesh, g0 = B.geometry, P = g0.getAttribute("position"), N = g0.getAttribute("normal"), SI = g0.getAttribute("skinIndex"), SW = g0.getAttribute("skinWeight");
  const q = u.__deq || !u.quant ? { scale: 1, offset: [0, 0, 0] as V3 } : u.quant, arm = B.skeleton.bones.map((b) => /Arm/.test(b.name) && !/Shoulder/.test(b.name));
  const out = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3), E = 0.001, n = new T.Vector3(), M = new T.Matrix3();
  for (let i = 0; i < P.count; i++) {
    const p: V3 = [P.getX(i) * q.scale + q.offset[0], P.getY(i) * q.scale + q.offset[1], P.getZ(i) * q.scale + q.offset[2]];
    let a = 0; for (let k = 0; k < 4; k++) if (arm[SI.getComponent(i, k)]) a += SW.getComponent(i, k);
    a = Math.min(1, a);
    const c = heavierPoint(p, a, u.joints), d = [0, 1, 2].map((k) => { const s = p.slice() as V3; s[k] += E; const r = heavierPoint(s, a, u.joints); return [(r[0] - c[0]) / E, (r[1] - c[1]) / E, (r[2] - c[2]) / E]; });
    M.set(d[0][0], d[1][0], d[2][0], d[0][1], d[1][1], d[2][1], d[0][2], d[1][2], d[2][2]).invert().transpose();
    n.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(M).normalize();
    for (let k = 0; k < 3; k++) { out[i * 3 + k] = (c[k] - q.offset[k]) / q.scale; nor[i * 3 + k] = n.getComponent(k); }
  }
  const ng = g0.clone(); ng.setAttribute("position", new T.BufferAttribute(out, 3)); ng.setAttribute("normal", new T.BufferAttribute(nor, 3)); ng.computeBoundingBox(); ng.computeBoundingSphere();
  // (her ankles were drawn in triangles of up to 9 cm: a trouser leg cut from them stood out in a spur)
  const at = (y: number) => y * q.scale + q.offset[1], fine = split(T, ng, (y) => at(y) > 0.12 && at(y) < 0.3, 0.025 / q.scale);
  B.geometry = fine; u.__figure = true; u.heavier = true;
  // (a collar sits where her neck leaves her shoulders; the file's line was 3 cm lower, where she is 25 cm wide, and every collar was a shelf)
  if (u.kit) u.kit = { ...u.kit, collarY: 1.407 }; return g;
}
