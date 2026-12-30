/**
 * NOTHING ON A HEAD IS BUILT INSIDE OUT (30 Dec 2026). The locs, the curls and the swept-back hair had every strand the wrong way round: the
 * game draws one side of a surface, so you saw the inside of each lock and the hair looked shredded. A closed piece whose volume comes out
 * negative faces inwards. Every file of a person, head and hairstyle, every face bent into a head (toon/mould.ts), and hair grown to 8, 16
 * and 24 weeks (toon/hairGrow.ts). Pictures of one that fails: scripts/lookcheck/insideout.mjs. Run: npx tsx tests/star/insideOut.mts
 */
import * as THREE from "three";
import * as SK from "three/examples/jsm/utils/SkeletonUtils.js";
import { readdirSync } from "node:fs";
import { loadAll, nodeLoader } from "../../scripts/walk3d/lib.mts";
import { loadPeople3d, makePerson3d } from "../../lib/star/people3d";
import { TOON_ALL_HEADS } from "../../lib/star/style3d/toon/bodies";
import { TOON_FACE_LANDMARKS } from "../../lib/star/style3d/toon/faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "../../lib/star/style3d/toon/faceFileLandmarks";
import { wearMould } from "../../lib/star/style3d/toon/mould";
import { growHair, growHairMesh } from "../../lib/star/style3d/toon/hairGrow";
import { setToonBeard } from "../../lib/star/style3d/toon/faceIdApply";
import { FACES } from "../../lib/star/people/faces";

const PIECE = 12;
/** The closed pieces of 12 triangles or more that face inwards: how many, how many triangles, and how many pieces were looked at. */
export function insideOut(g: THREE.BufferGeometry, by: THREE.BufferGeometry = g): { bad: number; tris: number; pieces: number } {
  const P = g.getAttribute("position"), B = by.getAttribute("position"), I = g.index!, key = new Map<string, number>(), id = new Int32Array(P.count), up: number[] = [];
  const f = (a: number) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  // (joined by where the points are in the file: grown hair may bring two strands' points together, never make them one)
  for (let v = 0; v < P.count; v++) { const q = v < B.count ? v : -1, k = q < 0 ? `x${v}` : `${B.getX(q).toFixed(5)},${B.getY(q).toFixed(5)},${B.getZ(q).toFixed(5)}`; if (!key.has(k)) { key.set(k, up.length); up.push(up.length); } id[v] = key.get(k)!; }
  for (let t = 0; t < I.count; t += 3) { const a = f(id[I.getX(t)]); up[f(id[I.getX(t + 1)])] = a; up[f(id[I.getX(t + 2)])] = a; }
  const all = new Map<number, { n: number; vol: number; open: Map<string, number>; o: THREE.Vector3 }>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < I.count; t += 3) {
    const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], r = f(id[v[0]]);
    a.fromBufferAttribute(P, v[0]); let s = all.get(r); if (!s) all.set(r, (s = { n: 0, vol: 0, open: new Map(), o: a.clone() }));
    a.sub(s.o); b.fromBufferAttribute(P, v[1]).sub(s.o); c.fromBufferAttribute(P, v[2]).sub(s.o); s.n++; s.vol += a.dot(b.cross(c)) / 6;
    for (let q = 0; q < 3; q++) { const x = id[v[q]], y = id[v[(q + 1) % 3]], k = x < y ? `${x}_${y}` : `${y}_${x}`; s.open.set(k, (s.open.get(k) ?? 0) + 1); }
  }
  let bad = 0, tris = 0, pieces = 0;
  for (const s of all.values()) {
    if (s.n < PIECE) continue;
    // (closed, or closed but for the end that is rooted in the scalp)
    const loose = Array.from(s.open.values()).filter((k) => k === 1).length; if (loose > 0.25 * s.open.size) continue;
    pieces++; if (s.vol < 0) { bad++; tris += s.n; }
  }
  return { bad, tris, pieces };
}

const problems: string[] = []; let looked = 0, pieces = 0;
const check = (name: string, g: THREE.BufferGeometry, by?: THREE.BufferGeometry) => { if (!g.index) return; const r = insideOut(g, by); looked++; pieces += r.pieces; if (r.bad) problems.push(`${name}: ${r.bad} piece(s) inside out, ${r.tris} triangles`); };

// it sees one: a ball, and the same ball turned round
{ const ball = new THREE.SphereGeometry(0.05, 8, 6), out = insideOut(ball), I = ball.index!; for (let t = 0; t < I.count; t += 3) { const q = I.getX(t + 1); I.setX(t + 1, I.getX(t + 2)); I.setX(t + 2, q); } const inn = insideOut(ball);
  if (out.bad !== 0 || out.pieces !== 1 || inn.bad !== 1) problems.push("the check itself does not tell a ball from a ball turned inside out"); }

// the files
for (const dir of ["people3d", "people3d/hair", "women3d", "women3d/hair", "kids3d", "kids3d/hair"]) for (const file of readdirSync(`public/star/${dir}`).filter((x) => /\.glb$/.test(x) && !/ktx2|anims/.test(x))) {
  let g: { scene: THREE.Object3D }; try { g = (await nodeLoader.loadAsync(`/star/${dir}/${file}`)) as never; } catch (e) { if (/DRACO/i.test(String(e))) continue; throw e; }
  g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) check(file, m.geometry); });
  // a hairstyle, grown out
  if (/^hair-/.test(file)) g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry.getAttribute("normal")) return; const geo = m.geometry.clone(), read = (n: string) => { const at = geo.getAttribute(n), v = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) v.set([at.getX(i), at.getY(i), at.getZ(i)], i * 3); return v; };
    const base = { pos: read("position"), nor: read("normal") }; geo.setAttribute("position", new THREE.BufferAttribute(base.pos.slice(), 3)); geo.computeBoundingBox(); const bb = geo.boundingBox!;
    for (const w of [8, 16, 24]) { growHairMesh(geo, base, w, 0.5, (bb.min.z + bb.max.z) / 2, bb.min.y); check(`${file} at ${w} weeks`, geo, m.geometry); } });
}

// every head, with each face bent into it, and its own hair grown. (Node has no pictures: every point of the scalp is taken as hair, the hardest case.)
(globalThis as { document?: unknown }).document = { createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4).fill(255) }) }) }) };
const F = await loadAll();
for (const head of TOON_ALL_HEADS) {
  const model = await loadPeople3d(nodeLoader as never, "player", "new", [head as never]);
  const make = () => makePerson3d(THREE, SK as never, model, F.anims, { toonHead: head, outline: 0 } as never), p0 = make(), lm = TOON_FACE_FILE_LANDMARKS[String((p0.meta as { file?: string }).file ?? "")] ?? TOON_FACE_LANDMARKS[head], file = p0.body.geometry;
  if (!/^m/.test(head)) for (const m of FACES) for (const old of [0, 1]) { const p = make(); wearMould(THREE, p, m.id, old); if (p.body.geometry !== file) check(`${head} with the face ${m.id}${old ? ", old" : ""}`, p.body.geometry, file); }
  if (!lm) continue;
  const p = make(), u = p.u as Record<string, { value: unknown }>; u.uMask = { value: { image: { width: 1, height: 1 } } }; (p.body.material as THREE.MeshStandardMaterial).map ??= new THREE.Texture();
  for (const w of [8, 16, 24]) { growHair(THREE, p, lm, w, 0.5); if (p.body.geometry === file) problems.push(`${head}: its hair did not grow in this test`); check(`${head} at ${w} weeks`, p.body.geometry, file); }
}
// the beard sewn on in code: a sheet over the jaw, so every part of it faces away from the middle of the head
let beards = 0;
for (const head of TOON_ALL_HEADS) for (const len of [0.3, 0.9]) {
  const model = await loadPeople3d(nodeLoader as never, "player", "new", [head as never]), p = makePerson3d(THREE, SK as never, model, F.anims, { toonHead: head, outline: 0 } as never);
  try { setToonBeard(THREE, p, { beardStyle: "blend", beardCheek: 1, beardChin: 1, beardMous: 1, beardDensity: 1, beardLen: len, beardLine: 0.75, beardStrap: 0, beardSoul: 1 } as never); } catch { continue; }
  const g = p.body.geometry, b = (g.userData as { beard?: { tris: number } }).beard; if (!b) continue; beards++;
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), I = g.index!, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3(); let back = 0, all = 0;
  for (let t = b.tris; t < I.count; t += 3) { const v = [0, 1, 2].map((q) => I.getX(t + q)); A.fromBufferAttribute(P, v[0]); B.fromBufferAttribute(P, v[1]).sub(A); C.fromBufferAttribute(P, v[2]).sub(A); B.cross(C); const area = B.length(); if (area < 1e-9) continue; n.set(0, 0, 0); for (const q of v) n.add(C.fromBufferAttribute(N, q)); all += area; if (B.dot(n) < 0) back += area; }
  if (process.env.SHOW) console.log(head, len, (back / all).toFixed(3)); if (back > 0.05 * all) problems.push(`${head}: ${Math.round((100 * back) / all)}% of its sewn beard faces inwards`);
}
if (!beards) problems.push("no beard was looked at");
if (problems.length) { console.log(`insideOut: ${problems.length} problem(s)`); for (const p of problems.slice(0, 60)) console.log(" - " + p); process.exit(1); }
console.log(`insideOut OK: ${looked} models, ${pieces} closed pieces and ${beards} beards, all facing out`);
