/**
 * HER OVERLAYS (job M): the two pieces a role needs that the clothes system has no kind for, cut by the
 * clothes system's own builder (style3d/toon/clothes/build.ts buildClothes: her body's surface cut along
 * landmark lines, pushed off the skin, skinned with her own weights, so every clip fits) and drawn with
 * its own cloth material. Nothing in the clothes files is edited.
 *
 *   tabard   the canteen: a sleeveless over-top in the club's colour, a V at the neck, to below the hips,
 *            worn over the tee (it sits 1.2 cm outside the tee's shell)
 *   scarf    a coat and scarf (mum, nan, the neighbour), a young fan's club scarf: its own piece (scarfOn), a soft
 *            loop round the neck and two flat ends laid down the front of whatever she wears
 *
 * Built once per body file and piece (cached), coloured per person.
 */
import { layOn, wearUnder, outerOf, layUnder } from "../style3d/toon/clothes/layers";
import type * as THREE from "three";
import type { Person3D } from "../people3d";
import { people3dOutline } from "../people3d";
import { buildClothes, finer, rigOf, type GarmentSpec, type Built } from "../style3d/toon/clothes/build";
import { clothMaterial, type ClothSlot } from "../style3d/toon/clothes";
import type { WomanLookResult } from "./women";

type Three = typeof import("three");
type V3 = [number, number, number];
const NONE = -1;

export interface WomanOverlays { meshes: THREE.Object3D[]; dispose(): void }

/** The body surface she had before her clothes cut it (the overlays are cut from the whole body). */
const WHOLE = new WeakMap<Person3D, THREE.BufferGeometry>();
/** Keep her uncut body (call before dressCloth; makeWoman3d does). */
export function keepWholeBody(p: Person3D) { if (!WHOLE.has(p)) WHOLE.set(p, p.body.geometry); }

const CACHE = new Map<string, Built>();
/** Her own clothes as they lie under a tabard (style3d/toon/clothes/layers.ts), by the clothes they were. */
const UNDER = new WeakMap<THREE.BufferGeometry, ReturnType<typeof wearUnder>>();

function specs(p: Person3D): GarmentSpec[] {
  const j = (n: string) => (p.meta.joints[n] ?? [0, 0, 0]) as V3;
  const neck = j("neck"), hips = j("Hips");
  const mk = p.meta.kit as Person3D["meta"]["kit"] & { collarY?: number };
  const collarY = mk.collarY ?? neck[1] - 0.03;
  // (a heavier woman's stops 2 cm higher: any lower it was cut from between her legs, and hung there in torn folds)
  const heavier = !!(p.meta as { heavier?: boolean }).heavier, drop = heavier ? 0.05 : 0.07;
  // the neck: a wide ring at the back and sides, a V down the front
  const ring = (pt: THREE.Vector3) => {
    const dx = pt.x - neck[0], dz = pt.z - (neck[2] + 0.012);
    const e = Math.hypot(dx / 0.088, dz / (dz > 0 ? 0.11 : 0.075));
    const front = Math.max(0, Math.min(1, (pt.z - neck[2]) / 0.05));
    const vY = collarY - 0.11 * front * Math.max(0, 1 - Math.abs(dx) / 0.075);
    // (the ring counts at the neckline only: under her bust the cloth comes back inside it, and the edging was painted there, a jagged patch)
    return Math.max(Math.min((1 - e) * 0.07, pt.y - (collarY - 0.025 - 0.105 * front)), pt.y - Math.min(collarY - 0.01, vY + 0.07 * (1 - front)), (pt.y - vY) * 0.7);
  };
  return [{
    name: "tabard", drape: heavier, edge: 30, offset: 0.016, lip: 0.005, relax: [3, 24],
    // it follows her own figure (31 Dec 2026: swept as a tube 5 to 17 cm wider than her clothes it had no waist, and she read as a block); what is under it is laid inside it
    shape: { torso: { knots: [[0, 1, 1], [1, 1, 1]], hang: true } },
    fields: (pt, arm) => ({ neck: ring(pt), sleeve: (arm - 0.3) * 0.1, hem: arm > 0.3 ? NONE : hips[1] - drop - pt.y, leg: NONE }),
  }];
}

/**
 * THE SCARF (30 Dec 2026). It was cut out of the chest itself, so on a child the cut ran through the shirt in torn
 * scraps. Now it is its own piece: a soft roll round the neck where the shirt's neck is, and two flat ends hanging down
 * the front, laid on the cloth she wears and moving with it. One geometry, sized by her height.
 */
const SCARVES = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function scarfOn(T: Three, p: Person3D, cloth: THREE.BufferGeometry): THREE.BufferGeometry {
  const had = SCARVES.get(cloth); if (had) return had;
  const C = (p.meta.joints.neck ?? [0, 1.4, 0]) as V3, k = Math.max(0.62, Math.min(1, C[1] / 1.42)), NB = 64;
  const P = cloth.getAttribute("position").array, N = cloth.getAttribute("normal").array, SI = cloth.getAttribute("skinIndex").array, SW = cloth.getAttribute("skinWeight").array, n = P.length / 3;
  const ang = (b: number) => ((b + 0.5) / NB) * 2 * Math.PI;
  // where the top of her clothes is round the neck, each way round
  const top = Array.from({ length: NB }, () => ({ y: -9, r: 0 }));
  const near: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = P[i * 3] - C[0], y = P[i * 3 + 1], z = P[i * 3 + 2] - C[2], r = Math.hypot(x, z);
    if (y > C[1] - 0.42 * k && y < C[1] + 0.12 && Math.abs(x) < 0.2) near.push(i);
    if (r > 0.13 * k + 0.01 || y < C[1] - 0.09) continue;
    const b = Math.floor(((Math.atan2(x, z) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * NB) % NB; if (y > top[b].y) top[b] = { y, r };
  }
  const known = top.filter((t) => t.y > -9), mean = (f: (t: { y: number; r: number }) => number) => known.reduce((a, t) => a + f(t), 0) / (known.length || 1);
  const my = known.length ? mean((t) => t.y) : C[1], mr = known.length ? mean((t) => t.r) : 0.07 * k;
  const wave = (f: (t: { y: number; r: number }) => number, m: number) => { const v = top.map((t) => (t.y > -9 ? f(t) : m)), co = [0, 1, 2].map((h) => { let a = 0, b = 0; v.forEach((x, i) => { a += x * Math.cos(h * ang(i)); b += x * Math.sin(h * ang(i)); }); return [(a * (h ? 2 : 1)) / NB, (b * 2) / NB]; }); return v.map((_, i) => co.reduce((s, [a, b], h) => s + a * Math.cos(h * ang(i)) + (h ? b * Math.sin(h * ang(i)) : 0), 0)); };
  const Y = wave((t) => t.y, my), R = wave((t) => t.r, mr), on = layOn(P, N, SI, SW, near);
  const pos: number[] = [], rest: number[] = [], band: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = [];
  const put = (q: number[], skin: [number, number][], along: number, toEnd: number) => { pos.push(q[0], q[1], q[2]); rest.push(q[0], along, q[2]); band.push(-toEnd, -1, -1, -1); for (const [b, w] of skin) { si.push(b); sw.push(w); } return pos.length / 3 - 1; };
  const sheet = (rows: number[][], round: boolean) => { for (let a = 0; a + 1 < rows.length; a++) for (let b = 0; b + (round ? 0 : 1) < rows[a].length; b++) { const c = (b + 1) % rows[a].length; ind.push(rows[a][b], rows[a + 1][b], rows[a][c], rows[a][c], rows[a + 1][b], rows[a + 1][c]); } };
  // the loop: a soft oval roll, a little lower and fuller at the throat
  const M = 12, loop: number[][] = [];
  let run = 0; const mid = Array.from({ length: NB }, (_, b) => { const t = ang(b), f = Math.max(0, Math.cos(t)), rr = R[b] + 0.004 * k; return [C[0] + Math.sin(t) * rr, Y[b] + (0.012 - 0.016 * f * f) * k, C[2] + Math.cos(t) * rr]; });
  for (let b0 = 0; b0 <= NB; b0++) {
    const b = b0 % NB, t = ang(b), f = Math.max(0, Math.cos(t)), c = mid[b], skin = on([c[0], c[1] - 0.02 * k, c[2]], 0).skin, tw = 0.45 + 0.12 * Math.sin(3 * t), row: number[] = [];
    if (b0) { const q = mid[b0 - 1]; run += Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]); }
    for (let m = 0; m < M; m++) { const a = (m / M) * 2 * Math.PI, o = (0.012 + 0.004 * f) * k * Math.cos(a), u = (0.02 + 0.004 * f) * k * Math.sin(a), oo = o * Math.cos(tw) - u * Math.sin(tw) * 0.6 + 0.006 * k, uu = o * Math.sin(tw) + u * Math.cos(tw); row.push(put([c[0] + Math.sin(t) * oo, c[1] + uu, c[2] + Math.cos(t) * oo], skin, run, 1)); }
    loop.push(row);
  }
  sheet(loop, true);
  // (how far forward the outermost cloth reaches at a point of her front: over a coat's lapels and buttons, not on the shirt inside it)
  const I = cloth.index!.array, tri: number[] = [];
  for (let t = 0; t < I.length; t += 3) { let ok = true; for (let q = 0; q < 3; q++) { const i = I[t + q]; if (Math.abs(P[i * 3] - C[0]) > 0.16 || P[i * 3 + 1] < C[1] - 0.45 * k || P[i * 3 + 1] > C[1] + 0.1 || P[i * 3 + 2] < C[2]) ok = false; } if (ok) tri.push(I[t], I[t + 1], I[t + 2]); }
  const outer = (x: number, y: number) => {
    let z = -9;
    for (let t = 0; t < tri.length; t += 3) {
      const [a, b, c] = [tri[t] * 3, tri[t + 1] * 3, tri[t + 2] * 3], d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (Math.abs(d) < 1e-9) continue;
      const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d;
      if (u >= -0.01 && v >= -0.01 && u + v <= 1.01) z = Math.max(z, u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]);
    }
    return z;
  };
  // the two ends, out from under the loop at the throat: flat, laid on her front, falling straight past what is under them
  // (the one on the badge side hangs by the middle: the badge starts 4.8 cm out, and the scarf covered a third of it)
  const y0 = Y[0] - 0.004 * k, front = Math.max(...[0, 1, NB - 1].map((b) => mid[b][2]));
  for (const [side, len, out, up] of [[-1, 0.27, 0.06, 0], [1, 0.235, 0.005, 0.007]] as const) {
    const Q = 22, W = 0.034 * k, C7 = [-1, -0.94, -0.5, 0, 0.5, 0.94, 1], grid: { p: number[]; skin: [number, number][] }[][] = [];
    for (let q = 0; q <= Q; q++) { const f = q / Q, cx = C[0] + side * (0.014 + (out - 0.014) * Math.min(1, f * 1.5)) * k; grid.push(C7.map((c, e) => {
      const x = cx + c * W * (0.8 + 0.2 * Math.min(1, f * 4)), y = y0 - len * k * f, z = Math.max(...[-0.01, 0, 0.01].map((dx) => outer(x + dx, y))), at = on([x, y, z > -1 ? z : front], 0);
      return { p: [x, y, (z > -1 ? z : at.p[2]) + (e === 0 || e === 6 ? 0.001 : 0.01 + up)], skin: at.skin };
    })); }
    for (let e = 0; e < 7; e++) {
      for (let q = 1; q <= Q; q++) grid[q][e].p[2] = Math.max(grid[q][e].p[2], grid[q - 1][e].p[2] - 0.004 * k);
      for (let it = 0; it < 5; it++) for (let q = 1; q < Q; q++) grid[q][e].p[2] = Math.max(grid[q][e].p[2], (grid[q - 1][e].p[2] + grid[q + 1][e].p[2]) / 2);
    }
    const rows = grid.map((rw, q) => rw.map((g, e) => { const y = y0 - (len * k * q) / Q; return put([C[0] + side * (0.014 + (out - 0.014) * Math.min(1, (q / Q) * 1.5)) * k + C7[e] * W * (0.8 + 0.2 * Math.min(1, (q / Q) * 4)), y, g.p[2]], g.skin, y0 - y, (len * k * (Q - q)) / Q); }));
    sheet(rows, false);
    // (its foot has a thickness)
    const foot = rows[Q].map((v) => put([pos[v * 3], pos[v * 3 + 1] + 0.001, pos[v * 3 + 2] - 0.012], [0, 1, 2, 3].map((j) => [si[v * 4 + j], sw[v * 4 + j]] as [number, number]), len * k, 0)); sheet([rows[Q], foot], false);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new T.Float32BufferAttribute(sw, 4));
  g.setAttribute("aRest", new T.Float32BufferAttribute(rest, 3)); g.setAttribute("aBand", new T.Float32BufferAttribute(band, 4));
  g.setAttribute("aLip", new T.Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); g.setAttribute("aGarment", new T.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  g.setIndex(ind); g.computeVertexNormals();
  { const nn = g.getAttribute("normal"); for (let m = 0; m < M; m++) { const a = loop[0][m], b = loop[NB][m], v = [0, 1, 2].map((q) => nn.getComponent(a, q) + nn.getComponent(b, q)), l = Math.hypot(v[0], v[1], v[2]) || 1; for (const i of [a, b]) nn.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } }
  SCARVES.set(cloth, g);
  return g;
}

/** Her arms inside her sleeves again: the tabard's side pressed the sleeve in where the arm rests against it, and the skin came out through the sleeve's end. */
const ARMS = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function armsIn(T: Three, p: Person3D, cloth: THREE.BufferGeometry): THREE.BufferGeometry {
  const g0 = p.body.geometry, had = ARMS.get(g0); if (had) return had;
  const g = new T.BufferGeometry(), arm = p.body.skeleton.bones.map((b) => /Arm|Hand/.test(b.name));
  for (const [n, a] of Object.entries(g0.attributes)) g.setAttribute(n, n === "position" || n === "skinIndex" || n === "skinWeight" ? (a as THREE.BufferAttribute).clone() : a);
  g.setIndex(g0.index); for (const q of g0.groups) g.addGroup(q.start, q.count, q.materialIndex); g.boundingBox = g0.boundingBox; g.boundingSphere = g0.boundingSphere; g.morphAttributes = g0.morphAttributes; g.morphTargetsRelative = g0.morphTargetsRelative; g.userData = g0.userData;
  const SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"), onArm = (i: number) => { let a = 0; for (let q = 0; q < 4; q++) if (arm[SI.getComponent(i, q)]) a += SW.getComponent(i, q); return a > 0.6; };
  layUnder(g, cloth, outerOf(cloth, 0), 0.004, 0.03, onArm, undefined, 0.045);
  ARMS.set(g0, g); return g;
}

/** Holes of a few millimetres in the cloth, left where the body's smallest triangles were cut: the white tee showed through them as specks. Each small ring is closed. */
function closePinholes(g: THREE.BufferGeometry) {
  const P = g.getAttribute("position"), I = Array.from(g.index!.array), at = new Map<string, number>(), id: number[] = [];
  for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; if (!at.has(k)) at.set(k, i); id[i] = at.get(k)!; }
  const seen = new Set<string>(), next = new Map<number, number>(), flat = (t: number) => id[I[t]] === id[I[t + 1]] || id[I[t + 1]] === id[I[t + 2]] || id[I[t]] === id[I[t + 2]];
  for (let t = 0; t < I.length; t += 3) if (!flat(t)) for (let e = 0; e < 3; e++) seen.add(`${id[I[t + e]]}>${id[I[t + (e + 1) % 3]]}`);
  for (let t = 0; t < I.length; t += 3) if (!flat(t)) for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3]; if (!seen.has(`${id[b]}>${id[a]}`)) next.set(id[b], a); }
  const far = (a: number, b: number) => Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)), done = new Set<number>();
  for (const from of Array.from(next.keys())) {
    if (done.has(from)) continue;
    const ring = [from]; let len = 0, closed = false;
    for (let k = from; ring.length < 24 && len < 0.05;) { const n = next.get(k); if (n === undefined) break; len += far(k, n); k = id[n]; if (k === from) { closed = true; break; } ring.push(n); }
    if (!closed || ring.length < 3 || len >= 0.05) continue;
    ring.forEach((i) => done.add(id[i])); for (let k = 1; k + 1 < ring.length; k++) I.push(ring[0], ring[k], ring[k + 1]);
  }
  g.setIndex(I);
}

function piece(T: Three, p: Person3D, kind: "tabard" | "scarf", slot: ClothSlot): THREE.Object3D[] {
  const whole = WHOLE.get(p) ?? p.body.geometry, own = (n: string) => p.body.parent!.children.find((o) => o.name === n) as THREE.SkinnedMesh | undefined;
  const key = `${String(p.meta.file)}|${kind}`;
  let built: { cloth: THREE.BufferGeometry; ink: THREE.BufferGeometry } | undefined = kind === "tabard" ? CACHE.get(key) : undefined;
  if (kind === "scarf") { const g = scarfOn(T, p, own("Cloth")?.geometry ?? whole); built = { cloth: g, ink: g }; }
  if (!built) {
    const src = { geometry: whole, skeleton: p.body.skeleton } as unknown as THREE.SkinnedMesh;
    // (her neck and shoulders in smaller triangles first, so the V and the armholes are lines)
    const nk = p.meta.joints.neck ?? [0, 1.4, 0]; src.geometry = finer(T, finer(T, whole, (_x, y) => y > nk[1] - 0.75 && y < nk[1] - 0.15, 0.035), (x, y) => y > nk[1] - 0.2 && y < nk[1] + 0.06 && Math.abs(x) < 0.3);
    built = buildClothes(T, src, rigOf(T, p.body, p.meta.joints as Record<string, V3>), specs(p));
    closePinholes(built.cloth);
    CACHE.set(key, built as Built);
  }
  if (kind === "tabard") {
    const cloth = own("Cloth"), line = own("ClothInk");
    if (cloth && line) { let u = UNDER.get(cloth.geometry); if (!u) UNDER.set(cloth.geometry, (u = wearUnder(T, cloth.geometry, line.geometry, built.cloth, 0.009, undefined, (p.meta as { heavier?: boolean }).heavier ? 0.2 : 0))); cloth.geometry = u.cloth; line.geometry = u.ink; p.body.geometry = p.outline.geometry = armsIn(T, p, u.cloth); }
  }
  const mat = clothMaterial(T, [slot], []);
  const m = new T.SkinnedMesh(built.cloth, mat);
  m.name = `Woman-${kind}`; m.frustumCulled = false; m.castShadow = p.body.castShadow;
  const ink = new T.SkinnedMesh(built.ink, people3dOutline(T, 0.0055 * 1.3));
  ink.name = `Woman-${kind}-ink`; ink.frustumCulled = false; ink.visible = p.outline.visible;
  p.body.parent!.add(m); p.body.parent!.add(ink);
  m.bind(p.body.skeleton, p.body.bindMatrix); ink.bind(p.body.skeleton, p.body.bindMatrix);
  return [m, ink];
}

/** Her tabard and scarf, if her look has them. */
export function addWomanOverlays(T: Three, p: Person3D, look: Pick<WomanLookResult, "tabard" | "scarf"> & { cloth?: string }): WomanOverlays | null {
  const meshes: THREE.Object3D[] = [];
  const C = (h: string) => new T.Color(h);
  if (look.tabard) meshes.push(...piece(T, p, "tabard", { color: C(look.tabard.color), trim: C(look.tabard.trim), fabric: "poly", bands: [0.012, 0, 0, 0] }));
  // (a fan's scarf over the club's own shirt: a darker shade of it, or its bars vanished and only the white ones were seen)
  if (look.scarf) meshes.push(...piece(T, p, "scarf", { color: look.cloth === "fan" || look.cloth === "kit" ? C(look.scarf.color).multiplyScalar(0.42) : C(look.scarf.color), trim: C(look.scarf.color2), fabric: "wool", bands: [0.022, 0, 0, 0],
    // (a fan's is knitted in bars of the club's two colours, along its length)
    pattern: look.cloth === "fan" || look.cloth === "kit" ? { kind: 2, color: C(look.scarf.color2), width: 0.026, centre: 0 } : undefined }));
  if (!meshes.length) return null;
  return {
    meshes,
    dispose() { for (const m of meshes) { m.removeFromParent(); ((m as THREE.Mesh).material as THREE.Material)?.dispose?.(); } },
  };
}
