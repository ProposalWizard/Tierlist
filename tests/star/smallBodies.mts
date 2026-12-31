/**
 * SMALL MEN IN THE MATCH (lib/star/world3d/farBodies.ts smallBodies). The match, a celebration's crowd and a story
 * place share one body's geometry. Whoever adds his lighter triangles first or last:
 *   - a small man draws his own lighter body, whole and in place; a big one his full body;
 *   - after he is drawn the geometry is as every other scene expects it (the full body);
 *   - when a crowd's much coarser body was there first, the match never draws that one.
 * And everybody in a street, a compound or a seated crowd (FAR_FIT): 3,300 triangles or less with all he wears ("nothing
 * heavier than now"), and no crack opened in his head by it.
 */
import * as THREE from "three";
import { loadAll, person } from "../../scripts/walk3d/lib.mts";
import { dressCloth } from "../../lib/star/style3d/toon/clothes";
import { ALLOWED_HEADS } from "../../lib/star/people/allowedLooks";
import { FAR_FIT, farBodies, smallBodies, MATCH_FIT } from "../../lib/star/world3d/farBodies";
import { thinReady } from "../../lib/star/three3d/thinBody";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

/** A capsule man of 1.8 m on two bones (hips, Head). */
function man(): THREE.SkinnedMesh {
  const g = new THREE.CapsuleGeometry(0.25, 1.3, 24, 64).translate(0, 0.9, 0), n = g.attributes.position.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = g.attributes.position.getY(i) > 1.5 ? 1 : 0; sw[i * 4] = 1; }
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  const hips = new THREE.Bone(), head = new THREE.Bone(); hips.name = "Hips"; head.name = "Head"; hips.add(head);
  const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()); m.add(hips); m.bind(new THREE.Skeleton([hips, head]));
  m.updateMatrixWorld(true);
  return m;
}
/** What is drawn of him `far` metres away in a picture 1,500 dots high, and what is left set after. */
function drawn(m: THREE.SkinnedMesh, far: number) {
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 300); cam.position.set(0, 1, far); cam.updateMatrixWorld(true);
  const r = { getRenderTarget: () => null, getDrawingBufferSize: (v: THREE.Vector2) => v.set(700, 1500) };
  const call = (f: unknown) => (f as (...a: unknown[]) => void).call(m, r, null, cam, m.geometry, m.material, null);
  call(m.onBeforeRender); const was = { ...m.geometry.drawRange }; call(m.onAfterRender);
  return { was, left: { ...m.geometry.drawRange } };
}
/** The height, width and count of the triangles in a range. */
function shape(g: THREE.BufferGeometry, r: { start: number; count: number }) {
  const b = new THREE.Box3(), v = new THREE.Vector3(), P = g.attributes.position;
  for (let i = r.start; i < r.start + r.count; i++) b.expandByPoint(v.fromBufferAttribute(P as THREE.BufferAttribute, g.index!.getX(i)));
  return b.getSize(new THREE.Vector3());
}
const PLAIN = { off: 0.03, head: 0.03 };
const crowd = (m: THREE.SkinnedMesh, fit = PLAIN) => {
  // (the crowd's man is another mesh on the same geometry)
  const c = new THREE.SkinnedMesh(m.geometry, m.material); c.add(m.skeleton.bones[0].clone()); c.bind(m.skeleton);
  farBodies(THREE, [{ root: c, where: () => [0, 0] }], { far: 5, fit });
};

await thinReady;
for (const [name, before, after] of [["alone", false, false], ["a celebration after", false, true], ["a celebration first", true, false]] as [string, boolean, boolean][]) {
  const m = man(), full = m.geometry.index!.count, size = shape(m.geometry, { start: 0, count: full });
  if (before) crowd(m, { off: 0.005, head: 0.0025 });
  smallBodies(THREE, m, { under: 150, fit: MATCH_FIT });
  if (after) crowd(m, { off: 0.005, head: 0.0025 });
  const big = drawn(m, 6), small = drawn(m, 60), s = shape(m.geometry, small.was);
  check(big.was.start === 0 && big.was.count === full, `${name}: a big man is not drawn whole (${JSON.stringify(big.was)} of ${full})`);
  check(small.was.start > 0 && small.was.count < full * 0.7, `${name}: a small man is not lighter (${JSON.stringify(small.was)} of ${full})`);
  check(small.was.start + small.was.count <= m.geometry.index!.count, `${name}: the lighter body runs past the end`);
  check(s.distanceTo(size) < 0.05, `${name}: the lighter body is another size (${s.toArray().map((x) => x.toFixed(2))} not ${size.toArray().map((x) => x.toFixed(2))})`);
  for (const d of [big, small]) check(d.left.start === 0 && d.left.count === full, `${name}: the geometry is left changed for the next scene (${JSON.stringify(d.left)})`);
}
{ // a plain crowd (no finer head) used the same store first: its body is far too coarse for the match
  const m = man(), full = m.geometry.index!.count;
  crowd(m);
  smallBodies(THREE, m, { under: 150, fit: MATCH_FIT });
  const small = drawn(m, 60);
  // (each has its own list now, so the match draws its own finer one, not none: its shape says which)
  const own = man(); smallBodies(THREE, own, { under: 150, fit: MATCH_FIT }); const want = drawn(own, 60);
  check(small.was.count === want.was.count && small.was.start > full, `a plain crowd first: the match draws the crowd's coarse man (${JSON.stringify(small.was)})`);
}
{ // real people, every head men wear, in each kind of clothes
  const F = await loadAll(), kinds = ["kit", "suit", "hoodie", "tracksuit"] as const; let most = 0, n = 0;
  /** Open edges on his head (points in one place count as one). */
  const open = (g: THREE.BufferGeometry, from: number, count: number, top: number): number => {
    const P = g.attributes.position, key = (i: number) => `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`, e = new Map<string, number>();
    for (let t = from; t < from + count; t += 3) { const v = [0, 1, 2].map((k) => g.index!.getX(t + k)); if (v.some((i) => P.getY(i) < top)) continue; const q = v.map(key); for (let k = 0; k < 3; k++) { const a = q[k], b = q[(k + 1) % 3]; if (a !== b) { const id = a < b ? a + "|" + b : b + "|" + a; e.set(id, (e.get(id) ?? 0) + 1); } } }
    return Array.from(e.values()).filter((x) => x === 1).length;
  };
  for (const [k, head] of Object.keys(ALLOWED_HEADS).entries()) {
    const kind = kinds[k % 4], m = await person(F as never, head as never, "c1" as never, false, `far-${head}`); if (kind !== "kit") dressCloth(THREE, m.p, kind, "t");
    const worn: THREE.SkinnedMesh[] = []; m.p.root.traverse((o: THREE.Object3D) => { const q = o as THREE.SkinnedMesh; if (q.isMesh && q.visible) { q.geometry = q.geometry.clone(); q.onBeforeRender = () => {}; worn.push(q); } });
    const full = worn.map((q) => q.geometry.index!.count), f = farBodies(THREE, [{ root: m.p.root, where: () => [0, 0] }], { far: 5, fit: FAR_FIT }); f.update({ x: 0, y: 1, z: 9 });
    let sum = 0; worn.forEach((q, j) => {
      (q.onBeforeRender as unknown as () => void)(); const r = q.geometry.drawRange; sum += Math.min(r.count, full[j]) / 3;
      if (q !== m.p.body || r.start === 0) return; const b = q.geometry.boundingBox!, top = b.max.y - (b.max.y - b.min.y) * 0.13, was = open(q.geometry, 0, full[j], top), now = open(q.geometry, r.start, r.count, top);
      check(now <= was + 8, `${head}: ${now} open edges on his head far away, ${was} close up`);
    });
    most = Math.max(most, sum); n++; check(sum <= FAR_FIT.max!, `${head} in a ${kind}: ${sum} triangles far away, more than ${FAR_FIT.max}`);
  }
  console.log(`  ${n} men far away: ${most} triangles at the most`);
}
if (problems.length) { console.error("smallBodies: " + problems.length + " problem(s)\n - " + problems.join("\n - ")); process.exit(1); }
console.log("smallBodies: ok");
