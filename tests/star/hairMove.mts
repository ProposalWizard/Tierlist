/**
 * HAIR THAT MOVES (toon/hairMove.ts): a man's locs, braids and long back swing as he runs and turns. Run, turned sharply and stopped here
 * on his real clip: it does move, never more than its limit, is still again within half a second, and never goes deeper into his head,
 * neck or shirt than the still hair does (RUL-3D-005: 3 mm for the measuring). A head with no loose hair is not touched, nor any head on Low.
 * Run: npx tsx tests/star/hairMove.mts
 */
import * as THREE from "three";
import * as SK from "three/examples/jsm/utils/SkeletonUtils.js";
import { loadAll, nodeLoader } from "../../scripts/walk3d/lib.mts";
import { loadPeople3d, makePerson3d, type Person3D } from "../../lib/star/people3d";
import { hairSpring, MEN_HAIR_SWING, MOVING_HAIR, swingUniforms, type SwingUniforms } from "../../lib/star/style3d/toon/hairMove";

const problems: string[] = [], V = () => new THREE.Vector3();
/** SWING_VERT, point by point. */
function swung(out: THREE.Vector3, share: number, sw: SwingUniforms): THREE.Vector3 {
  if (share <= 0) return out;
  const y0 = out.y, s = sw.uSwing.value, c = sw.uSwingC.value, o = V().set(s.x * share, 0, s.z * share); let rx = out.x - c.x, rz = out.z - c.y; const l = Math.hypot(rx, rz);
  if (l > 1e-4) { rx /= l; rz /= l; const d = o.x * rx + o.z * rz; if (d < 0) { o.x -= rx * d; o.z -= rz * d; } const f = Math.max(s.y, 0) * share; o.x += rx * f; o.z += rz * f; }
  o.y = Math.min((o.x * o.x + o.z * o.z) / (2 * c.z), sw.uSwingTop.value.y); out.add(o); if (y0 < sw.uSwingTop.value.x) out.y = Math.min(out.y, sw.uSwingTop.value.x);
  for (let k = 0; k < 2; k++) { const a = sw.uShA.value[k], b = sw.uShB.value[k]; if (b.w <= 0) continue; const A = V().set(a.x, a.y, a.z), ab = V().set(b.x, b.y, b.z).sub(A), t = Math.min(1, Math.max(0, V().copy(out).sub(A).dot(ab) / ab.lengthSq())), q = A.addScaledVector(ab, t), r = a.w + (b.w - a.w) * t, d = V().copy(out).sub(q), m = d.length(); if (m < r) out.copy(q).addScaledVector(m > 1e-4 ? d.divideScalar(m) : d.set(0, 1, 0), r); }
  return out;
}
const F = await loadAll(), made = async (head: string) => makePerson3d(THREE, SK as never, await loadPeople3d(nodeLoader as never, "player", "new", [head as never]), F.anims, { toonHead: head, outline: 0 } as never) as Person3D;
const report: string[] = [];
for (const head of Object.keys(MOVING_HAIR)) {
  const p = await made(head), g = p.body.geometry, P = g.getAttribute("position"), N = g.getAttribute("normal"), A = g.getAttribute("aSwing");
  if (!A) { problems.push(`${head}: no loose points were found in its file (was the head made again without its hair patch?)`); continue; }
  const loose: number[] = [], skin: number[] = []; let top = 0;
  const M = p.meta as { hairPatch?: number[] }, uv = g.getAttribute("uv"), [hx, hy, hw] = M.hairPatch!;
  for (let i = 0; i < P.count; i++) { const a = A.getX(i); top = Math.max(top, a); if (a > 0.15) loose.push(i); else if (P.getY(i) > 1.28 && Math.abs(P.getX(i)) < 0.3 && !(uv.getX(i) > hx - 0.003 && uv.getX(i) < hx + hw + 0.003 && uv.getY(i) > hy - 0.003 && uv.getY(i) < hy + hw + 0.003)) skin.push(i); }
  if (top < 0.5 || loose.length < 40) problems.push(`${head}: only ${loose.length} loose points, the loosest ${top.toFixed(2)}`);
  const sw = swingUniforms(THREE, p), S = { ...MEN_HAIR_SWING, max: MOVING_HAIR[head]! }, sp = hairSpring(THREE, p, sw, 0.8, S);
  const run = p.actions.sprint ?? p.actions.run ?? p.actions.Sprint_Loop ?? p.actions.jog; if (!run) { problems.push(`no run clip: ${Object.keys(p.actions)}`); break; } run.setEffectiveWeight(1); run.timeScale = 1.5;   // (his run is the jog, quicker)
  const dt = 1 / 60; let deeper = 0, where = "", most = 0, least = 9, settled = -1; const lens: number[] = [];
  const tip = V(), pt = V(), sk: THREE.Vector3[] = skin.map(V), sn: THREE.Vector3[] = skin.map(V), nm = new THREE.Matrix4(), idx = g.getAttribute("skinIndex"), wt = g.getAttribute("skinWeight");
  const inv = p.body.skeleton.boneInverses, bm = p.body.skeleton.bones;
  const world = (i: number, v: THREE.Vector3, dir = false) => { const o = V(); v.applyMatrix4(dir ? nm.identity() : p.body.bindMatrix); for (let k = 0; k < 4; k++) { const w = wt.getComponent(i, k); if (!w) continue; const b = idx.getComponent(i, k), m = nm.multiplyMatrices(bm[b].matrixWorld, inv[b]); o.addScaledVector(dir ? pt.copy(v).transformDirection(m) : pt.copy(v).applyMatrix4(m), w); } return o; };
  // 2.5 s of run at 6 m/s, a sharp half turn in 0.35 s at 1.5 s, and a dead stop at 2.5 s
  for (let f = 0; f < 60 * 3.5; f++) {
    const t = f * dt, moving = t < 2.5; if (moving) p.mixer.update(dt);
    p.root.rotation.y = Math.PI * Math.min(1, Math.max(0, (t - 1.5) / 0.35)); if (moving) p.root.position.add(V().set(Math.sin(p.root.rotation.y), 0, Math.cos(p.root.rotation.y)).multiplyScalar(6 * dt)); p.root.updateMatrixWorld(true); sp.update(dt);
    const l = sw.uSwing.value.length(); lens.push(l); if (t > 0.5 && moving) { most = Math.max(most, l); least = Math.min(least, l); }
    if (l > S.max + 1e-6) problems.push(`${head}: moved ${(l * 1000).toFixed(0)} mm, over its limit`);
    if (!moving && settled < 0 && lens.slice(-1)[0] < 0.1 * S.max) settled = t - 2.5; else if (!moving && lens.slice(-1)[0] >= 0.1 * S.max) settled = -1;
    if (f % 7 || t < 0.3 || t > 2.8) continue;
    skin.forEach((i, k) => { sk[k].copy(world(i, tip.fromBufferAttribute(P, i))); sn[k].copy(world(i, tip.fromBufferAttribute(N, i), true)).normalize(); });
    for (let q = 0; q < loose.length; q += 2) {
      const i = loose[q], deep = (v: THREE.Vector3) => {
        // (against the skin's own surface round there: the six nearest points together. One point alone jumps at a crease)
        const best: [number, number][] = []; for (let k = 0; k < sk.length; k++) { const d = v.distanceToSquared(sk[k]); if (best.length < 6 || d < best[5][0]) { best.push([d, k]); best.sort((x, y) => x[0] - y[0]); best.length = Math.min(6, best.length); } }
        if (best[0][0] > 0.0016) return 0; let h = 0, w = 0; for (const [d, k] of best) { const g_ = 1 / (d + 1e-5); w += g_; h += g_ * V().copy(v).sub(sk[k]).dot(sn[k]); } return Math.max(0, -h / w);
      };
      const a = deep(world(i, tip.fromBufferAttribute(P, i))), b = deep(world(i, swung(tip.fromBufferAttribute(P, i), A.getX(i), sw)));
      if (b - a > deeper) { deeper = b - a; where = `at ${t.toFixed(2)} s, point ${i} (${P.getX(i).toFixed(3)}, ${P.getY(i).toFixed(3)}, ${P.getZ(i).toFixed(3)})`; }
    }
  }
  report.push(`${head}: ${loose.length} loose points, tips move ${(least * 1000).toFixed(0)} to ${(most * 1000).toFixed(0)} mm in a run, still again ${settled.toFixed(2)} s after a dead stop, at worst ${(deeper * 1000).toFixed(1)} mm deeper than still`);
  if (most < 0.3 * S.max) problems.push(`${head}: it hardly moves (${(most * 1000).toFixed(1)} mm)`);
  if (settled < 0 || settled > 0.5) problems.push(`${head}: still moving ${settled < 0 ? "a second" : settled.toFixed(2) + " s"} after he stopped`);
  if (deeper > 0.003) problems.push(`${head}: goes ${(deeper * 1000).toFixed(1)} mm deeper into him than the still hair, ${where}`);
}
{ const p = await made("h14"), key = (p.body.material as THREE.Material).customProgramCacheKey?.() ?? ""; if (p.body.geometry.getAttribute("aSwing") || /-swing/.test(key)) problems.push("h14 has no loose hair, and was changed"); }
console.log(report.join("\n"));
if (problems.length) { console.log(`FAIL\n  ${problems.join("\n  ")}`); process.exit(1); }
console.log("PASS");
