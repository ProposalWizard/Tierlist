/** Poses laid over a clip (lib/star/style3d/reachPose.ts): nothing builds up, the runner stays on his spot, the spreading keeper meets the ball. */
import { readFileSync } from "node:fs";
import { body, THREE } from "./runBody";
import { createReach, glance, READY, readyPose, SPREAD, spreadAt, spreadPose } from "../../lib/star/style3d/reachPose";
let bad = 0;
const ok = (c: boolean, m: string) => { console.log(`${c ? "✓" : "✗"} ${m}`); if (!c) bad++; };
const B = await body("h1"), R = createReach(THREE as never), leg = 0.756;
const all = () => Object.values(B.p.bones).map((b) => b.quaternion.toArray().concat(b.position.toArray()));
const off = (a: number[][], b: number[][]) => Math.max(...a.flatMap((x, i) => x.map((v, j) => Math.abs(v - b[i][j]))));
B.pose("ready_shuffle", 0.2); const still = all();
let far = 0; // ten seconds on a clip that is held: the bones are never written again
for (let i = 0; i < 600; i++) { R.undo(B.p); far = Math.max(far, off(still, all())); R.lean(B.p, "Head", [0, 1, 0], 30); readyPose(R, B.p, 0.7, i / 60, 0.5); spreadPose(R, B.p, 0.6, [0.5, 0.2, 0.27], 0); }
ok(Object.values(B.p.bones).every((b) => Math.abs(b.quaternion.length() - 1) < 0.01), "after 600 pictures on a held clip every bone is still its own size");
R.undo(B.p); ok(far < 1e-9 && off(still, all()) < 1e-9, "and the clip's own pose comes back exactly");
// every turn laid over a clip in the match goes through the same put-back
const src = readFileSync("lib/star/style3d/engineView.ts", "utf8"), lean = src.slice(src.indexOf("const lean1 = "), src.indexOf("const lean1 = ") + 900);
ok(lean.includes("reachFor.keep(p, bone)") && (src.match(/reachFor\.undo\(b\.p\)/g) ?? []).length === 2, "the match's own leans are put back too, for every man and the keeper");

B.pose("idle", 0.3); const f0 = ["LeftFoot", "RightFoot"].map((n) => R.at(B.p, n));
let move = 0, low = 9;
for (let t = 0; t < 6; t += 0.05) { R.undo(B.p); readyPose(R, B.p, 1, t, 0.6); B.p.root.updateMatrixWorld(true); ["LeftFoot", "RightFoot"].forEach((n, i) => { const p = R.at(B.p, n); move = Math.max(move, Math.hypot(p[0] - f0[i][0], p[2] - f0[i][2])); }); low = Math.min(low, R.at(B.p, "LeftToeBase")[1], R.at(B.p, "RightToeBase")[1]); }
ok(move < 0.2, `waiting to go: his boots stay within ${(move * 100).toFixed(0)} cm of where he stood`); ok(low > -0.01, "and never go into the grass");
ok(glance(0) === 0 && glance(READY.round * 0.55) > 0.99, "he looks at you, then at the space");

for (const b of [[0.7, 0.12], [-0.6, 0.12], [0.3, 0.15], [0, 0.12], [0.6, 0.9], [-0.5, 1.2], [0.1, 0.8], [-0.7, 0.4]]) {
  R.undo(B.p); B.pose("ready_shuffle", 0.2); spreadPose(R, B.p, 1, [b[0], b[1], SPREAD.back * leg], 0); B.p.root.updateMatrixWorld(true);
  // to the boot or shin (between the joints) or the hand
  const seg = (m: string, n: string) => { const p = new THREE.Vector3(...R.at(B.p, m)), q = new THREE.Vector3(...R.at(B.p, n)), x = new THREE.Vector3(b[0], b[1], SPREAD.back * leg), u = q.clone().sub(p), t = Math.max(0, Math.min(1, x.clone().sub(p).dot(u) / u.lengthSq())); return p.addScaledVector(u, t).distanceTo(x); };
  const d = Math.min(...["Left", "Right"].flatMap((s) => [seg(`${s}Leg`, `${s}Foot`), seg(`${s}Foot`, `${s}ToeBase`), seg(`${s}ForeArm`, `${s}Hand`)]));
  ok(d < 0.2, `ball ${b[0]} across, ${b[1]} up: ${(d * 100).toFixed(0)} cm from its middle to his boot, shin or arm`);
}
const him = { x: 34, y: 1 }, shot = (x: number, vx: number, y = 6) => ({ x, y, z: 0.1, vx, vy: -20, vz: 1 });
ok(!!spreadAt(shot(34, 0), him, { x: 34, y: 6 }, leg) && !spreadAt(shot(34, 0, 9), him, { x: 34, y: 9 }, leg) && !spreadAt(shot(34, 12), him, { x: 34, y: 6 }, leg), "only for a ball struck close in that comes within his reach");
if (bad) { console.error(`${bad} failed`); process.exit(1); }
