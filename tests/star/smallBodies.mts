/**
 * SMALL MEN IN THE MATCH (lib/star/world3d/farBodies.ts smallBodies). The match, a celebration's crowd and a story
 * place share one body's geometry. Whoever adds his lighter triangles first or last:
 *   - a small man draws his own lighter body, whole and in place; a big one his full body;
 *   - after he is drawn the geometry is as every other scene expects it (the full body);
 *   - when a crowd's much coarser body was there first, the match never draws that one.
 */
import * as THREE from "three";
import { farBodies, smallBodies, MATCH_FIT } from "../../lib/star/world3d/farBodies";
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
if (problems.length) { console.error("smallBodies: " + problems.length + " problem(s)\n - " + problems.join("\n - ")); process.exit(1); }
console.log("smallBodies: ok");
