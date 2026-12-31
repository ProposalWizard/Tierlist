/**
 * THE HOME PLAYER IS THE MATCH MAN, AND HIS HANDS KEEP OFF HIM (Harry, 31 Dec 2026: "skinny and not like our models,
 * looking weird when moving arms"). On his real body, over his whole round and both celebrations: standing, his hands hang
 * close by his thighs and never in them; no hand or forearm goes into his body; no wrist folds too far; he is as broad as
 * a match man (matchBuild.ts).      npx tsx tests/star/homePose.mts [--print]
 */
import * as THREE from "three";
import { clearance, loadAll, person, snapshot } from "../../scripts/walk3d/lib.mts";
import { poseClips } from "../../lib/star/people3d";
import { homeCheerAt, homeCheerClip, homeIdleAt, HOME_IDLE_ROUND, homeRollBall } from "../../lib/star/homeIdle";
import { homePose } from "../../lib/star/homePose";
import { wearMatchBuild } from "../../lib/star/style3d/toon/matchBuild";
const problems: string[] = [], check = (ok: boolean, what: string) => { if (!ok) problems.push(what); }, print = process.argv.includes("--print");
const F = await loadAll();
for (const head of ["h1", "h2", "h3", "h4", "h5", "h6"] as const) {
  const plain = await person(F, head, "c1" as never, false), m = await person(F, head, "c1" as never, false, "home"), n0 = plain.p.body.geometry.attributes.position.count;
  wearMatchBuild(THREE, m.p); check(m.p.body.geometry.attributes.position.count === n0, `${head}: more points than before`);
  const wide = (x: typeof m) => { poseClips(x.p, [["idle", 0.5, 1]]); const s = snapshot(x); let a = 0; s.pos[0].forEach((v, i) => { if (i % 3 === 0 && x.parts[0][i / 3] !== 3 && x.parts[0][i / 3] !== 4) a = Math.max(a, Math.abs(v)); }); return a * 2; };
  const k = wide(m) / wide(plain); check(k > 1.15 && k < 1.35, `${head}: ${k.toFixed(2)} times as broad across the shoulders as the plain body`);
  const has = (c: string) => !!m.p.actions[c], len = (c: string) => m.p.actions[c]?.getClip().duration ?? 1; let gapMin = 9, gapMax = 0, worst = 0, where = "";
  const look = (st: ReturnType<typeof homeIdleAt>, t: number, name: string) => {
    poseClips(m.p, st.clips); homePose(THREE, m.p, st, t); m.p.root.updateMatrixWorld(true); const s = snapshot(m), hold = st.roll > 0.01;
    for (const arm of [3, 4]) {
      const c = clearance(m, s, [arm], hold ? [0] : [0, 1, 2]); if (c.inside > worst) { worst = c.inside; where = name; }
      check(c.inside < 0.012, `${head} ${name}: ${arm === 3 ? "left" : "right"} arm ${(c.inside * 100).toFixed(1)} cm inside him`);
      if (st.idle > 0.99) { gapMin = Math.min(gapMin, c.near); gapMax = Math.max(gapMax, c.near); }
    }
  };
  for (let t = 0; t < HOME_IDLE_ROUND; t += head === "h5" ? 0.2 : 1.1) look(homeIdleAt(t, has, len), t, `at ${t.toFixed(1)} s`);
  { // his boot on the ball: on top of it, not in it, both knees and the head where a man has them
    const top = new THREE.Vector3(), knee = new THREE.Vector3(), hip = new THREE.Vector3(); let most = 0, was: THREE.Vector3 | null = null, jump = 0;
    for (let t = 27; t < 33; t += 1 / 30) {
      const st = homeIdleAt(t, has, len); poseClips(m.p, st.clips); homePose(THREE, m.p, st, t); m.p.root.updateMatrixWorld(true);
      top.setFromMatrixPosition(m.p.bones.RightFoot.matrixWorld); knee.setFromMatrixPosition(m.p.bones.RightLeg.matrixWorld); hip.setFromMatrixPosition(m.p.bones.RightUpLeg.matrixWorld); most = Math.max(most, st.roll);
      if (was) jump = Math.max(jump, was.distanceTo(top)); was = top.clone();
      const b = homeRollBall(st), s = snapshot(m), P = s.pos[0]; let into = 0; m.p.body.skeleton.bones.length;
      for (let i = 0; i < P.length / 3; i++) if (m.parts[0][i] === 2) into = Math.max(into, 0.11 - Math.hypot(P[i * 3] - b[0], P[i * 3 + 1] - b[1], P[i * 3 + 2] - b[2]));
      check(into < 0.02, `${head} at ${t.toFixed(2)} s: his boot is ${(into * 100).toFixed(1)} cm into the ball`); check(knee.z > hip.z - 0.03, `${head} at ${t.toFixed(2)} s: his knee bends the wrong way`);
      if (st.roll > 0.99) check(top.y > 0.24, `${head} at ${t.toFixed(2)} s: his boot is not up on the ball (${top.y.toFixed(2)})`);
    }
    check(most > 0.99, `${head}: he never gets on the ball`); check(jump < 0.065, `${head}: his boot jumps ${(jump * 100).toFixed(1)} cm in one picture`);
  }
  for (const n of [0, 1]) { const c = homeCheerClip(n, has)!; for (let t = 0; t < len(c); t += head === "h5" ? 0.1 : 0.4) look(homeCheerAt(homeIdleAt(1, has, len), c, t, len(c)), t, `${c} ${t.toFixed(1)} s`); }
  check(gapMin > 0.008 && gapMin < 0.055, `${head}: standing, his nearest hand is ${(gapMin * 100).toFixed(1)} cm off him`);
  console.log(`  ${head}: ${k.toFixed(2)} times as broad; standing, his hands are ${(gapMin * 100).toFixed(1)} to ${gapMax > 1 ? "over 6" : (gapMax * 100).toFixed(1)} cm off him; deepest anywhere ${(worst * 100).toFixed(1)} cm (${where})`);
}
if (problems.length) { console.error(`homePose: ${problems.length} problem(s)\n - ${(print ? problems : problems.slice(0, 25)).join("\n - ")}`); process.exit(1); }
console.log("homePose: ok");
