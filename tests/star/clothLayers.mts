/**
 * NO LAYER OF CLOTHES COMES THROUGH THE ONE OVER IT (25 Dec 2026: the gaffer's jacket, the hoodie's hem, Dad's coat when he
 * sat, Mum's top under her tabard). Every outfit on men, women and kids, and the story's own coats: each point of an
 * inner layer that has cloth over it is put through the poses below and must still be inside.
 *   npx tsx tests/star/clothLayers.mts            (CLOTH_ROOT=<another copy of the site> measures that one)
 */
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { loadAll, nodeLoader, person } from "../../scripts/walk3d/lib.mts";
import { outerOf, pastEdge, OuterCloth } from "../../lib/star/style3d/toon/clothes/layers";
import { turnBoneInBody, type Person3D } from "../../lib/star/people3d";
import { CLOTH_BUILD_MS, dressCloth } from "../../lib/star/style3d/toon/clothes";
import { makeOwnBody3d } from "../../lib/star/people/women3d";
import { womanLook } from "../../lib/star/people/women";
import { ladLook } from "../../lib/star/people/kids";
import { wearExtras } from "../../lib/star/storyMode/storyWear";

/** [bone, axis in his own frame, degrees] (x: tips forward) */
const POSES: Record<string, [string, "x" | "y" | "z", number][]> = {
  sitting: [["LeftUpLeg", "x", -88], ["RightUpLeg", "x", -88], ["LeftLeg", "x", 85], ["RightLeg", "x", 85]],
  "sitting, bent over": [["Hips", "x", 8], ["Spine02", "x", 14], ["Spine01", "x", 16], ["Spine", "x", 12], ["LeftUpLeg", "x", -92], ["RightUpLeg", "x", -92]],
  bending: [["Spine02", "x", 22], ["Spine01", "x", 24], ["Spine", "x", 18]],
  "leaning back, turned": [["Spine02", "x", -12], ["Spine01", "y", 20], ["Spine", "y", 18], ["Spine", "z", 10]],
  "arms up": [["LeftArm", "z", 120], ["RightArm", "z", -120]],
  "arms forward": [["LeftArm", "y", -80], ["RightArm", "y", 80]],
  striding: [["LeftUpLeg", "x", -45], ["RightUpLeg", "x", 32], ["RightLeg", "x", 40]],
};
const DEEP = 0.0015;            // metres: less than this is the ink line's own width
let bad = 0, pairs = 0, worst = 0, checked = 0, through = 0;
const posed = (m: THREE.SkinnedMesh, i: number, v: THREE.Vector3) => m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld);

/** Which way the cloth faces at one of its points, posed (a sliver of a triangle has no steady face of its own). */
const way = (m: THREE.SkinnedMesh, i: number, from: THREE.Vector3) => { const P = m.geometry.getAttribute("position"), N = m.geometry.getAttribute("normal"), q = new THREE.Vector3(P.getX(i) + N.getX(i) * 0.01, P.getY(i) + N.getY(i) * 0.01, P.getZ(i) + N.getZ(i) * 0.01); m.applyBoneTransform(i, q); return q.applyMatrix4(m.matrixWorld).sub(from).normalize(); };

function check(p: Person3D, name: string) {
  const all = p.body.parent!.children.filter((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && o.visible) as THREE.SkinnedMesh[];
  const cloth = all.find((o) => o.name === "Cloth"); if (!cloth) { console.log("  no cloth:", name); return; }
  const over = all.find((o) => o.name === "Woman-tabard" || o.name === "StoryWear");
  const G = cloth.geometry.getAttribute("aGarment"), tops = new Map<number, OuterCloth>();
  // every two layers, whichever way round they lie: in the rest pose the one further out is the outer one
  const jobs: { under: THREE.SkinnedMesh; over: THREE.SkinnedMesh; hits: { i: number; a: number; b: number; c: number; u: number; v: number; w: number; s: number }[]; tris: number[]; what: string }[] = [];
  const used = (m: THREE.SkinnedMesh) => new Set(Array.from(m.geometry.index!.array as ArrayLike<number>));
  const find = (under: THREE.SkinnedMesh, skip: (i: number) => boolean, O: OuterCloth, ov: THREE.SkinnedMesh, what: string, strict: boolean, dry = false) => {
    const P = under.geometry.getAttribute("position"), N = under.geometry.getAttribute("normal"), hits: typeof jobs[number]["hits"] = [];
    let out = 0;
    for (const i of Array.from(used(under))) { if (skip(i)) continue; const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = O.near(x, y, z, N.getX(i), N.getY(i), N.getZ(i), 0.045); if (!h || pastEdge(h, x, y, z) > 0.0015) continue; if (h.d > 0) out++; const O0 = O.pos, e = (q: number) => new THREE.Vector3(O0[q * 3], O0[q * 3 + 1], O0[q * 3 + 2]), f = e(h.b).sub(e(h.a)).cross(e(h.c).sub(e(h.a))); hits.push({ i, ...h, s: Math.sign(f.dot(new THREE.Vector3(...h.n))) || 1 }); }
    if (dry) return hits.length ? out / hits.length : 9;
    if (!hits.length) return 9;
    jobs.push({ under, over: ov, hits, what, tris: O.list() }); pairs++; return 0;
  };
  if (G && over?.name !== "StoryWear") {
    const n = Math.round(Math.max(...Array.from(G.array as ArrayLike<number>))) + 1, B = cloth.geometry.getAttribute("aBand");
    for (let k = 0; k < n; k++) tops.set(k, outerOf(cloth.geometry, k));
    const hem = (k: number) => { let y = 9; for (let i = 0; i < G.count; i++) if (Math.round(G.getX(i)) === k) y = Math.min(y, cloth.geometry.getAttribute("position").getY(i)); return y; };
    const low = Array.from({ length: n }, (_, k) => hem(k));
    // tops against trousers or shorts, a shirt against a coat (shoes and socks have their own edge)
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && low[a] > 0.3 !== low[b] > 0.3 || (a !== b && low[a] > 0.3 && low[b] > 0.3)) { if (Math.min(low[a], low[b]) < 0.03 && Math.max(low[a], low[b]) < 0.4) continue; { const not = (q: number) => (i: number) => Math.round(G.getX(i)) !== q || B.getX(i) > 0.25 || B.getW(i) > 0.25, one = find(cloth, not(a), tops.get(b)!, cloth, "", false, true), two = find(cloth, not(b), tops.get(a)!, cloth, "", false, true); if (one < 9 && (one < two || (one === two && a < b))) find(cloth, not(a), tops.get(b)!, cloth, `layer ${a} under ${b}`, false); } }
  }
  if (over) {
    const g = over.geometry; let O: OuterCloth;
    if (over.name === "StoryWear") O = new OuterCloth(g.getAttribute("position").array, g.getAttribute("normal").array, g.index?.array ?? Uint32Array.from({ length: g.getAttribute("position").count }, (_, i) => i)); else O = outerOf(g);
    find(cloth, () => false, O, over, `clothes under the ${over.name}`, true);
  }
  const v = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const rest = new Map<THREE.Object3D, THREE.Quaternion>(); p.root.traverse((o) => { rest.set(o, o.quaternion.clone()); });
  for (const [pose, turns] of [["standing", []], ...Object.entries(POSES)] as [string, (typeof POSES)[string]][]) {
    rest.forEach((q, o) => o.quaternion.copy(q));
    for (const [b, ax, deg] of turns) turnBoneInBody(THREE, p, b, ax === "x" ? [1, 0, 0] : ax === "y" ? [0, 1, 0] : [0, 0, 1], deg);
    p.root.updateMatrixWorld(true); p.body.skeleton.update();
    for (const j of jobs) {
      let n = 0, w = 0;
      // the outer cloth as it is now, and from each inner point straight out: is there still cloth over it?
      const M = j.over, cnt = M.geometry.getAttribute("position").count, Q = new Float32Array(cnt * 3), tri = j.tris, cells = new Map<string, number[]>(), S = 0.03;
      for (let i = 0; i < cnt; i++) { posed(M, i, v); Q[i * 3] = v.x; Q[i * 3 + 1] = v.y; Q[i * 3 + 2] = v.z; }
      const cell = (x: number, y: number, z: number) => `${Math.floor(x / S)},${Math.floor(y / S)},${Math.floor(z / S)}`;
      for (let t = 0; t < tri.length; t += 3) {
        const q = [0, 1, 2].map((e) => { const l = [Q[tri[t] * 3 + e], Q[tri[t + 1] * 3 + e], Q[tri[t + 2] * 3 + e]]; return [Math.floor(Math.min(...l) / S), Math.floor(Math.max(...l) / S)]; });
        for (let x = q[0][0]; x <= q[0][1]; x++) for (let y = q[1][0]; y <= q[1][1]; y++) for (let z = q[2][0]; z <= q[2][1]; z++) { const key = `${x},${y},${z}`; const l = cells.get(key); if (l) l.push(t); else cells.set(key, [t]); }
      }
      const at = (q: number, V: THREE.Vector3) => V.set(Q[q * 3], Q[q * 3 + 1], Q[q * 3 + 2]), ray = new THREE.Ray(), hit = new THREE.Vector3();
      const free = (o: THREE.Vector3, dir: THREE.Vector3) => {
        ray.origin.copy(o); ray.direction.copy(dir); const seen = new Set<number>();
        for (let s = 0; s <= 0.15; s += S / 3) for (const t of cells.get(cell(o.x + dir.x * s, o.y + dir.y * s, o.z + dir.z * s)) ?? []) { if (seen.has(t)) continue; seen.add(t); if (ray.intersectTriangle(at(tri[t], A), at(tri[t + 1], B), at(tri[t + 2], C), false, hit)) return false; }
        return true;
      };
      for (const h of j.hits) {
        posed(j.under, h.i, v); at(h.a, A); at(h.b, B); at(h.c, C);
        const nn = way(M, h.a, A).multiplyScalar(h.u).addScaledVector(way(M, h.b, B), h.v).addScaledVector(way(M, h.c, C), h.w).normalize(), c = A.clone().multiplyScalar(h.u).addScaledVector(B, h.v).addScaledVector(C, h.w), d = v.clone().sub(c).dot(nn);
        checked++; if (d > DEEP && free(v.clone().addScaledVector(nn, -DEEP), nn)) { n++; through++; w = Math.max(w, d); }
      }
      // (one or two points on a crease are not a tear)
      if (n > 3 || w > 0.013) { bad++; worst = Math.max(worst, w); if (bad <= 60) console.log(`FAIL ${name}, ${pose}: ${j.what}: ${n} of ${j.hits.length} points through, up to ${(w * 1000).toFixed(1)} mm`); }
    }
  }
  rest.forEach((q, o) => o.quaternion.copy(q));
}

const F = await loadAll();
const heads = (process.env.HEADS ?? "h1,h2,h3,h4,h5,h6,h7,h8,h9,m1,m2,m3").split(",");
for (const h of heads) for (const kind of ["kit", "gym", "tracksuit", "press", "suit", "polo", "fan", "tee", "shirt", "hoodie"] as const) {
  const m = await person(F, h as never, "c2" as never, false, `layers-${kind}`); dressCloth(THREE, m.p, kind, "t"); check(m.p, `${h} ${kind}`);
}
for (const h of heads.filter((x) => /m|h6|h8/.test(x))) for (const [nm, e] of [["long coat", { kind: "coat", color: "#2b3341" }], ["coat, sits", { kind: "coat", color: "#2b3341", sits: true }], ["padded", { kind: "coat", color: "#2b3341", padded: true, zipped: true, long: 0.2 }], ["open coat", { kind: "coat", color: "#2b3341", open: true }]] as const) {
  const m = await person(F, h as never, "c2" as never, false, `layers-${nm}`); dressCloth(THREE, m.p, "suit", "t");
  const on = wearExtras([e as never])(THREE as never, m.p as never); if (!on) { bad++; console.log("FAIL no coat on", h); continue; } check(m.p, `${h} ${nm}`);
}
for (const body of ["w1", "w2", "w3"]) for (const outfit of ["tabard", "casual", "hoodie", "fan", "smart", "work", "physio"]) {
  const look = womanLook(`layers-${body}`, "partner", { age: 40, outfit: outfit as never }); (look as { woman: string }).woman = body;
  const w = await makeOwnBody3d(THREE, SkeletonUtils as never, nodeLoader as never, F.anims, look as never, { outline: 0.005 }); check(w.person, `${body} ${outfit}`);
}
for (const kid of ["boy", "teen"]) { const w = await makeOwnBody3d(THREE, SkeletonUtils as never, nodeLoader as never, F.anims, ladLook(`layers-${kid}`, kid as never, { outfit: "casual" } as never) as never, { outline: 0.005 }); check(w.person, kid); }
{ const ms = Object.values(CLOTH_BUILD_MS).sort((a, b) => a - b); console.log(`  an outfit is cut in ${ms[ms.length >> 1]} ms (the slowest ${ms[ms.length - 1]})`); }
console.log(`clothLayers: ${pairs} pairs of layers, ${checked} points in ${Object.keys(POSES).length + 1} poses, ${through} through, worst ${(worst * 1000).toFixed(1)} mm`);
console.log(bad ? `FAIL: ${bad}` : "PASS"); process.exit(bad ? 1 : 0);
