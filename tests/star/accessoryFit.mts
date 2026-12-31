/**
 * THE ACCESSORY BENCH, THE CHECK (docs/plans/ACCESSORY_FIT.md; Harry, 3 Dec 2026: "across all accessories and
 * things that sit on people's heads/bodies you seem to struggle, why is this?").
 *
 * Every attachable item (scripts/fit3d/benchPeople.ts: the kart helmet, the cap, glasses, the watch, a phone in
 * the hand) on EVERY Style A head the game ships (12 men's head files, 3 women's bodies), in 3 poses (stand,
 * mid-stride, head and wrist turned), on the real body as the game builds it (makePerson3d, its bone scales and
 * clips). Two counts per item, head and pose:
 *   inside   the item's points more than 3 mm inside the body (a lens in the cheek, a band in the wrist, a phone
 *            in the fingers)
 *   poke     the body's points more than 3 mm outside an item that must cover them (the face out through the
 *            helmet, hair out through the cap's crown)
 * An item and head FAIL when either count reaches 3 in any pose. The test fails with the list.
 * v2 (the game way, docs/plans/ACCESSORY_FIT.md): every bench head that wears a separate hair file wears one here
 * (benchPeople.ts BENCH_HAIR: a bun, an afro, locs, a high top, a ponytail), and its visible points count as poke
 * too (hair out through a helmet or a cap's crown). And SAME SHAPE: each modelled item's fixed parts, brought back
 * to its own frame (minus the offset, over the scale), must match on every head to 0.002 (a lumpy, moulded item
 * cannot pass this).
 * Also: the fit table holds every bench body (fitData.json, from measure-bodies.mts), and hair: every head that
 * wears modelled hair fits the scalp its hair is built on, its lift is the measured crown difference, and hair on
 * a head it was not built for is refused (style3d/fit/hairMatch.ts).
 * A point counted inside must also be inside by rays (a hair flap's underside fooled the nearest-surface test).
 *
 *   npx tsx tests/star/accessoryFit.mts            the check (about a minute)
 *   npx tsx tests/star/accessoryFit.mts --json     the counts as JSON (the before/after table)
 */
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import fs from "node:fs";
import { nodeLoader } from "../../scripts/fit3d/nodeGltf";
import { BENCH_HEADS, BENCH_POSES, benchItems, makeBenchPerson, poseBench, setBenchHair, type BenchItem } from "../../scripts/fit3d/benchPeople";
import { loadPeople3d, poseRest, type Person3D } from "../../lib/star/people3d";
import { headPoints } from "../../lib/star/style3d/fit/measure";

const TOL = 0.003, FAIL_AT = 3, SHAPE_TOL = 0.002;
const json = process.argv.includes("--json");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");
setBenchHair(process.argv.find((a) => a.startsWith("--hair="))?.slice(7));
const log = (...a: unknown[]) => { if (!json) console.log(...a); };

// the game's hand props (new) or the old guessed offset (before the change: the module did not exist)
let hold: Parameters<typeof benchItems>[0] = null;
try { hold = (await import("../../lib/star/world3d/handProps")).holdProp as never; } catch { hold = null; }
const ITEMS = benchItems(hold).filter((i) => !only || only.includes(i.id));

/** The posed body: world points, triangles, normals, and which points are head. */
function posedBody(p: Person3D, head: Uint8Array) {
  const g = p.body.geometry, n = g.getAttribute("position").count;
  const P = new Float32Array(n * 3), v = new THREE.Vector3();
  p.body.updateMatrixWorld(true);
  for (let i = 0; i < n; i++) { p.body.getVertexPosition(i, v); v.applyMatrix4(p.body.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
  const idx = g.index ? (g.index.array as ArrayLike<number>) : Uint32Array.from({ length: n }, (_, i) => i);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.setIndex(Array.from(idx)); geo.computeVertexNormals();
  const N = geo.getAttribute("normal").array as Float32Array;
  // a grid of the triangles (2 cm cells)
  const C = 0.02, grid = new Map<string, number[]>();
  for (let f = 0; f < idx.length; f += 3) {
    const a = idx[f], b = idx[f + 1], c = idx[f + 2];
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(P[a * 3 + k], P[b * 3 + k], P[c * 3 + k]) / C)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(P[a * 3 + k], P[b * 3 + k], P[c * 3 + k]) / C));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = `${x},${y},${z}`; let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(f); }
  }
  return { P, N, idx, grid, C, head };
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Vector3(), _tri = new THREE.Triangle();
/** Signed distance of a point to the body near it (negative inside), or null when no body within `r`. */
function signedToBody(B: ReturnType<typeof posedBody>, x: THREE.Vector3, r = 0.04): number | null {
  const lo = [x.x, x.y, x.z].map((v) => Math.floor((v - r) / B.C)), hi = [x.x, x.y, x.z].map((v) => Math.floor((v + r) / B.C));
  let best = Infinity, sgn = 1;
  const seen = new Set<number>();
  for (let gx = lo[0]; gx <= hi[0]; gx++) for (let gy = lo[1]; gy <= hi[1]; gy++) for (let gz = lo[2]; gz <= hi[2]; gz++) {
    const l = B.grid.get(`${gx},${gy},${gz}`);
    if (!l) continue;
    for (const f of l) {
      if (seen.has(f)) continue; seen.add(f);
      const a = B.idx[f], b = B.idx[f + 1], c = B.idx[f + 2];
      _a.fromArray(B.P, a * 3); _b.fromArray(B.P, b * 3); _c.fromArray(B.P, c * 3);
      _tri.set(_a, _b, _c);
      _tri.closestPointToPoint(x, _q);
      const d = _q.distanceTo(x);
      if (d >= best) continue;
      best = d;
      // the side: the smooth normal at the closest point (the corners' normals, by nearness)
      const bc = new THREE.Vector3(); _tri.getBarycoord(_q, bc);
      const n = new THREE.Vector3(B.N[a * 3] * bc.x + B.N[b * 3] * bc.y + B.N[c * 3] * bc.z, B.N[a * 3 + 1] * bc.x + B.N[b * 3 + 1] * bc.y + B.N[c * 3 + 1] * bc.z, B.N[a * 3 + 2] * bc.x + B.N[b * 3 + 2] * bc.y + B.N[c * 3 + 2] * bc.z);
      sgn = x.clone().sub(_q).dot(n) < 0 ? -1 : 1;
    }
  }
  return best === Infinity || best > r ? null : best * sgn;
}

/**
 * A second opinion for a point the nearest-surface test calls inside: six rays out of it along the axes, each
 * crossing the body an odd number of times when it starts inside. Most must agree. (A hair flap or the underside
 * of a bun faces down: a point above it is nearest that flap's back and read as "inside" though it is in the air.)
 */
const _ray = new THREE.Ray(), _hit = new THREE.Vector3();
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((d) => new THREE.Vector3(...d));
function insideByRays(B: ReturnType<typeof posedBody>, x: THREE.Vector3): boolean {
  let odd = 0;
  for (const d of DIRS) {
    _ray.set(x, d);
    let k = 0;
    for (let f = 0; f < B.idx.length; f += 3) {
      const a = B.idx[f], b = B.idx[f + 1], c = B.idx[f + 2];
      // (a quick miss: the triangle wholly behind the ray's start on its axis)
      const ax = d.x ? 0 : d.y ? 1 : 2, s = d.x + d.y + d.z;
      if (Math.max(B.P[a * 3 + ax] * s, B.P[b * 3 + ax] * s, B.P[c * 3 + ax] * s) < x.getComponent(ax) * s) continue;
      _a.fromArray(B.P, a * 3); _b.fromArray(B.P, b * 3); _c.fromArray(B.P, c * 3);
      if (_ray.intersectTriangle(_a, _b, _c, false, _hit)) k++;
    }
    if (k % 2) odd++;
  }
  return odd >= 4;
}

/** Every visible mesh of an item: its world points and triangles. */
function itemTris(objs: THREE.Object3D[]) {
  const P: number[] = [], I: number[] = [];
  const v = new THREE.Vector3();
  for (const o of objs) {
    o.updateMatrixWorld(true);
    o.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh || !mesh.visible || mesh.userData?.ink) return;
      const g = mesh.geometry, n = g.getAttribute("position").count, base = P.length / 3;
      for (let i = 0; i < n; i++) {
        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) (mesh as THREE.SkinnedMesh).getVertexPosition(i, v); else v.fromBufferAttribute(g.getAttribute("position") as THREE.BufferAttribute, i);
        v.applyMatrix4(mesh.matrixWorld); P.push(v.x, v.y, v.z);
      }
      const ix = g.index ? Array.from(g.index.array as ArrayLike<number>) : Array.from({ length: n }, (_, i) => i);
      for (const k of ix) I.push(base + k);
    });
  }
  return { P: new Float32Array(P), I };
}

/** The visible separate hair's points as posed (world). */
function hairPoints(p: Person3D): Float32Array {
  const out: number[] = [], v = new THREE.Vector3();
  for (const o of p.body.parent?.children ?? []) {
    const m = o as THREE.SkinnedMesh;
    if (o.name !== "ToonHair" || !m.isSkinnedMesh || !m.visible) continue;
    m.updateMatrixWorld(true);
    const n = m.geometry.getAttribute("position").count;
    for (let i = 0; i < n; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); out.push(v.x, v.y, v.z); }
  }
  return new Float32Array(out);
}

/** Body points (and hair points) outside the item where it must cover them: a ray from the cover's centre to the point meets the item first. */
function pokes(T: typeof THREE, p: Person3D, B: ReturnType<typeof posedBody>, it: ReturnType<typeof itemTris>, cover: NonNullable<BenchItem["cover"]>, hair?: Float32Array) {
  const fn = cover(T, p);
  const ray = new THREE.Ray(), hit = new THREE.Vector3(), at = new THREE.Vector3();
  let n = 0;
  const tris: THREE.Vector3[][] = [];
  for (let f = 0; f < it.I.length; f += 3) tris.push([0, 1, 2].map((k) => new THREE.Vector3().fromArray(it.P, it.I[f + k] * 3)));
  const nb = B.P.length / 3, nh = (hair?.length ?? 0) / 3;
  for (let i = 0; i < nb + nh; i++) {
    if (i < nb && !B.head[i]) continue;
    if (i < nb) at.fromArray(B.P, i * 3); else at.fromArray(hair!, (i - nb) * 3);
    const c = fn(T, p, at, { head: 1, arm: 0 });
    if (!c) continue;
    const dist = at.distanceTo(c);
    ray.set(c, at.clone().sub(c).normalize());
    for (const [a, b, cc] of tris) {
      const h = ray.intersectTriangle(a, b, cc, false, hit);
      if (h && hit.distanceTo(c) < dist - TOL) { n++; break; }
    }
  }
  return n;
}

const anims = await loadPeople3d(nodeLoader, "anims", "new");
interface Row { item: string; head: string; inside: number[]; poke: number[]; fail: boolean; missing?: boolean; shape?: number }

/** Each modelled item's fixed parts in its own frame (bind − offset, over the scale, turned back): the same on every head. */
type Unit = Map<string, Float32Array>;
function unitShapes(objs: THREE.Object3D[]): Unit {
  const out: Unit = new Map();
  for (const o of objs) {
    const r = o.userData?.rigid;
    if (!r) continue;
    const g = (o as THREE.Mesh).geometry, pa = g.getAttribute("position");
    for (const info of (Array.isArray(r) ? r : [r]) as { id: string; s: number; o: number[]; tilt: number; parts: { start: number; count: number }[]; basis?: number[] }[]) {
      const rot = new THREE.Matrix4().makeRotationX(-info.tilt);
      const bas = info.basis ? new THREE.Matrix4().set(info.basis[0], info.basis[1], info.basis[2], 0, info.basis[3], info.basis[4], info.basis[5], 0, info.basis[6], info.basis[7], info.basis[8], 0, 0, 0, 0, 1) : null;
      const v = new THREE.Vector3(), all: number[] = [];
      for (const part of info.parts) for (let i = part.start; i < part.start + part.count; i++) {
        v.set(pa.getX(i) - info.o[0], pa.getY(i) - info.o[1], pa.getZ(i) - info.o[2]).divideScalar(info.s);
        if (bas) v.applyMatrix4(bas); else v.applyMatrix4(rot);
        all.push(v.x, v.y, v.z);
      }
      out.set(info.id, new Float32Array(all));
    }
  }
  return out;
}
const firstShape = new Map<string, Float32Array>();
/** The largest difference (unit) from the first head's shape; Infinity when the point count differs. */
function shapeDiff(u: Unit): number {
  let worst = 0;
  for (const [id, a] of u) {
    const f = firstShape.get(id);
    if (!f) { firstShape.set(id, a); continue; }
    if (f.length !== a.length) return Infinity;
    for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - f[i]));
  }
  return worst;
}
const rows: Row[] = [];
const t0 = Date.now();
/** --where: also say where on him each point that is inside lies (metres, world). */
const where = process.argv.includes("--where");
const someHeads = process.argv.find((a) => a.startsWith("--heads="))?.slice(8).split(",");
for (const h of BENCH_HEADS) {
  if (someHeads && !someHeads.includes(h.id)) continue;
  const p = await makeBenchPerson(THREE, SkeletonUtils, nodeLoader, anims, h);
  // the head's points (as the measurer picks them) in the body's own geometry
  const g = p.body.geometry, n = g.getAttribute("position").count;
  const pos = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const pa = g.getAttribute("position"), sia = g.getAttribute("skinIndex"), swa = g.getAttribute("skinWeight");
  for (let i = 0; i < n; i++) { pos[i * 3] = pa.getX(i); pos[i * 3 + 1] = pa.getY(i); pos[i * 3 + 2] = pa.getZ(i); for (let k = 0; k < 4; k++) { si[i * 4 + k] = sia.getComponent(i, k); sw[i * 4 + k] = swa.getComponent(i, k); } }
  const headIdx = headPoints({ pos, si, sw, idx: [], bones: p.body.skeleton.bones.map((b) => b.name), joints: p.meta.joints as never, face: p.meta.face });
  const head = new Uint8Array(n); for (const i of headIdx) head[i] = 1;
  const bodyGeo = p.body.geometry, inkGeo = p.outline.geometry;
  for (const item of ITEMS) {
    const row: Row = { item: item.id, head: h.id, inside: [], poke: [], fail: false };
    // as the game puts it on: on the body as built (no clip yet), and nothing left from the item before
    // (a cap presses the hair in on his own copy of the mesh: put the plain one back)
    poseRest(p);
    p.body.geometry = bodyGeo; p.outline.geometry = inkGeo;
    let worn = item.perPose ? null : item.put(THREE, p);
    if (!item.perPose && !worn) { row.missing = true; row.fail = true; rows.push(row); continue; }
    if (worn) row.shape = shapeDiff(unitShapes(worn.objects));
    for (const pose of BENCH_POSES) {
      poseBench(THREE, p, pose);
      if (item.perPose) { worn?.remove(); worn = item.put(THREE, p); if (!worn) { row.missing = true; break; } }
      const B = posedBody(p, head);
      const it = itemTris(worn!.objects);
      let inside = 0;
      const spots: string[] = [];
      const x = new THREE.Vector3();
      for (let i = 0; i < it.P.length / 3; i++) { x.fromArray(it.P, i * 3); const d = signedToBody(B, x); if (d !== null && d < -TOL && insideByRays(B, x)) { inside++; if (where) spots.push(`${[0, 1, 2].map((k) => it.P[i * 3 + k].toFixed(2)).join(",")} (${(d * 1000).toFixed(0)} mm)`); } }
      if (where && spots.length) console.log("   in at", item.id, h.id, pose, [...new Set(spots)].slice(0, 12).join("  "));
      row.inside.push(inside);
      row.poke.push(item.cover ? pokes(THREE, p, B, it, item.cover, hairPoints(p)) : 0);
    }
    worn?.remove();
    row.fail = !!row.missing || row.inside.some((k) => k >= FAIL_AT) || row.poke.some((k) => k >= FAIL_AT) || (row.shape ?? 0) > SHAPE_TOL;
    rows.push(row);
    log(`${row.fail ? "✗" : "✓"} ${item.id.padEnd(10)} ${h.label.padEnd(22)} inside ${row.inside.join("/").padEnd(14)} poke ${row.poke.join("/").padEnd(12)}${row.shape !== undefined ? ` shape ${row.shape === Infinity ? "differs" : row.shape.toFixed(4)}` : ""}${row.missing ? " (not put on)" : ""}`);
  }
  p.mixer.stopAllAction();
}

const fails = rows.filter((r) => r.fail);
const byItem = Object.fromEntries(ITEMS.map((i) => [i.id, rows.filter((r) => r.item === i.id && r.fail).length]));
if (json) console.log(JSON.stringify({ pairs: rows.length, failed: fails.length, byItem, rows }));
else {
  console.log(`\n${rows.length} item × head pairs, 3 poses each: ${fails.length} failed (${Object.entries(byItem).map(([k, v]) => `${k} ${v}`).join(", ")}) · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// the table is up to date with the files it was measured from (a new head or a rebuilt one must be measured)
let tableOk = true;
try {
  const T = JSON.parse(fs.readFileSync(new URL("../../lib/star/style3d/fit/fitData.json", import.meta.url), "utf8"));
  for (const h of BENCH_HEADS) {
    const key = h.woman ? `toon-${h.woman}` : (await import("../../lib/star/style3d/toon/bodies")).TOON_FILES[h.head!].split("/").pop()!.replace(".glb", "");
    if (!T.bodies?.[key]) { tableOk = false; console.error(`  ✗ ${key} is not in fitData.json: run npx tsx scripts/fit3d/measure-bodies.mts`); }
  }
} catch { tableOk = !fs.existsSync(new URL("../../lib/star/style3d/fit/measure.ts", import.meta.url)); }

// hair on a scalp: every head that wears modelled hair today fits the scalp its hair is built on; a head on a
// scalp it does not match is refused; the long-face head's hair lift is the measured crown difference
let hairOk = true;
if (fs.existsSync(new URL("../../lib/star/style3d/fit/hairMatch.ts", import.meta.url))) {
  const { hairFitsScalp, hairMatchOf } = await import("../../lib/star/style3d/fit/hairMatch");
  const { TOON_HAIR_BASE, TOON_HAIR_LIFT } = await import("../../lib/star/style3d/toon/hairStyles");
  const { TOON_FILES } = await import("../../lib/star/style3d/toon/bodies");
  const SCALP_FILE: Record<string, string> = { h3: "toon-p3" };
  const fileOf = (h: string) => TOON_FILES[h as keyof typeof TOON_FILES].split("/").pop()!.replace(".glb", "");
  const lines: string[] = [];
  for (const [head, scalp] of Object.entries(TOON_HAIR_BASE)) {
    const f = hairFitsScalp(fileOf(head), scalp!);
    lines.push(`${f.ok ? "✓" : "✗"} hair ${scalp} on ${head}: in ${f.m?.inMm} mm, out ${f.m?.outMm} mm`);
    if (!f.ok) hairOk = false;
    const lift = Math.round((TOON_HAIR_LIFT[head as keyof typeof TOON_HAIR_LIFT] ?? 0) * 1000), measured = f.m?.lift ?? 0;
    if (Math.abs(lift - measured) > 5) { hairOk = false; lines.push(`✗ ${head}: hair lift ${lift} mm, the crowns differ by ${measured} mm`); }
  }
  for (const w of ["w1", "w2", "w3"]) { const f = hairFitsScalp(`toon-${w}`, w); if (!f.ok) hairOk = false; lines.push(`${f.ok ? "✓" : "✗"} hair ${w} on ${w}: in ${f.m?.inMm} mm, out ${f.m?.outMm} mm`); }
  // refused: a head that wears no modelled hair (its own scalp is not the hair's) on either scalp
  let refused = 0, tried = 0;
  for (const head of Object.keys(TOON_FILES)) {
    if (TOON_HAIR_BASE[head as keyof typeof TOON_HAIR_BASE]) continue;
    for (const s of Object.keys(SCALP_FILE)) { if (!hairMatchOf(fileOf(head), s)) continue; tried++; if (!hairFitsScalp(fileOf(head), s).ok) refused++; }
  }
  lines.push(`  hair on a head it was not built for: ${refused} of ${tried} pairs refused`);
  if (!json) console.log(lines.join("\n"));
}

if (fails.length || !tableOk || !hairOk) {
  if (!json) console.error(`FAIL: ${fails.map((r) => `${r.item} on ${r.head}`).join(", ")}`);
  process.exit(1);
}
if (!json) console.log("PASS");
