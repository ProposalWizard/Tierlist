/**
 * THE KICK SCREEN'S CAMERA (Harry, 28 Dec 2026: just the ball, the goal behind it), in numbers: from every spot, aim and
 * screen, seen through a real three.js camera,
 *   the whole ball is in the picture, near its middle, 36% of a phone's width across, with grass all round it;
 *   the whole goal is in the picture, above the ball, when you aim at it;
 *   a pass looks where the ball is going;
 *   your head turned as far as it goes (kickView.ts lookRound), either way: most of the ball is still there, where it lies;
 *   the lens stays off the grass and inside the ground, and the mirror spot gives the mirror picture.
 */
import * as THREE from "three";
import { kickCam, lookRound, lookMax, KICK_CAM } from "../../lib/star/style3d/kickView";
import { STADIUM_GROUND as G } from "../../lib/star/style3d/gameCam";
let n = 0, fails = 0;
const ok = (c: boolean, what: () => string) => { n++; if (!c && fails++ < 12) console.error("  ✗ " + what()); };
const R = 0.1155, screens: [string, number][] = [["360", 360 / 600], ["390", 390 / 800], ["430", 430 / 890], ["sideways", 844 / 390], ["computer", 1280 / 720]];
const balls: { x: number; y: number }[] = [];
for (const x of [18, 24, 29, 34, 39, 44, 50]) for (const y of [4, 8, 11, 14, 18, 24, 30]) balls.push({ x, y });
balls.push({ x: 0.5, y: 0.5 }, { x: 67.5, y: 0.5 }, { x: 34, y: 60 });
const cam = new THREE.PerspectiveCamera(), v = new THREE.Vector3();
let shots = 0, whole = 0, least = 1, most = 0;
for (const [name, asp] of screens) for (const b of balls) for (const to of [30.8, 34, 37.2, null, "back"] as const) {
  const dir = to === null ? { x: 10, y: -3 } : to === "back" ? { x: 4, y: 12 } : { x: to - b.x, y: -b.y }, at = () => `${name} from ${b.x},${b.y} at ${to ?? "the side"}`;
  const p = kickCam(b, dir, R, asp);
  cam.fov = p.fov; cam.aspect = asp; cam.near = 0.05; cam.far = 200; cam.position.set(...p.pos); cam.lookAt(...p.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // the ball's own edge, all the way round
  const mid = v.set(b.x, R, b.y).project(cam).clone(), right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const edge = (a: THREE.Vector3, k: number) => new THREE.Vector3(b.x, R, b.y).addScaledVector(a, k * R).project(cam);
  const w = (edge(right, 1).x - edge(right, -1).x) / 2, top = (1 - edge(up, 1).y) / 2, low = (1 - edge(up, -1).y) / 2;
  ok(Math.abs(mid.x) < 0.02, () => `${at()}: the ball is ${(mid.x * 100).toFixed(0)}% off the middle`);
  ok(top > 0.35 && low < 0.8, () => `${at()}: the ball reaches from ${(top * 100).toFixed(0)}% to ${(low * 100).toFixed(0)}% down`);
  if (asp < 1) { least = Math.min(least, w); most = Math.max(most, w); ok(w > 0.32 && w < 0.4, () => `${at()}: the ball is ${(w * 100).toFixed(0)}% of the width`); }
  ok(p.pos[1] > 0.24, () => `${at()}: lens ${p.pos[1].toFixed(2)} m up`);
  ok(p.pos[0] > G.x0 && p.pos[0] < G.x1 && p.pos[2] > G.y0 && p.pos[2] < G.y1, () => `${at()}: the lens is outside the ground`);
  if (to === null || to === "back") {
    v.set(b.x + dir.x, 0, b.y + dir.y).project(cam);
    ok(Math.abs(v.x) < 0.95 && v.z < 1, () => `${at()}: where the ball is going is ${v.x.toFixed(2)} across`);
  } else if (Math.hypot(34 - b.x, b.y) < KICK_CAM.goalFar && b.y > 3) {
    shots++;
    let out = 0; for (const x of [30.34, 37.66]) for (const u of [0.02, 2.44]) { v.set(x, u, 0).project(cam); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) out++; else if (b.y >= 8 && u < 1) ok((1 - v.y) / 2 < top, () => `${at()}: the ball hides the goal line`); }
    if (!out) whole++;
    if (b.y >= 11) ok(!out, () => `${at()}: ${out} corners of the goal are out of the picture`);
  }
  for (const yaw of [-45, -20, 20, 45]) for (const up of [-9, 0, 9]) {
    const q = lookRound(p, b, yaw, up, asp);
    cam.position.set(...q.pos); cam.lookAt(...q.look); cam.updateMatrixWorld(); v.set(b.x, R, b.y).project(cam);
    ok(Math.abs(v.x) < 0.9 && v.z < 1 && Math.abs(v.y) < 0.75, () => `${at()} head ${yaw}/${up}: the ball is at ${v.x.toFixed(2)}, ${v.y.toFixed(2)}`);
    ok(Math.abs(Math.hypot(q.pos[0] - b.x, q.pos[2] - b.y) - Math.hypot(p.pos[0] - b.x, p.pos[2] - b.y)) < 1e-6 && q.pos[1] === p.pos[1], () => `${at()} head ${yaw}: the lens left the ball`);
    ok(q.pos[0] > G.x0 && q.pos[0] < G.x1 && q.pos[2] > G.y0 && q.pos[2] < G.y1, () => `${at()} head ${yaw}: outside the ground`);
  }
  const m = kickCam({ x: 68 - b.x, y: b.y }, { x: -dir.x, y: dir.y }, R, asp);
  ok(Math.abs(m.pos[0] - (68 - p.pos[0])) < 1e-6 && Math.abs(m.fov - p.fov) < 1e-9, () => `${at()}: not the mirror of the other side`);
}
ok(lookMax(40) === 15 && lookMax(99) === 45 && lookMax(20) === 15 && Math.abs(lookMax(69.5) - 30) < 1e-9, () => "how far you look does not rise evenly from 15 to 45 with Vision");
console.log(`${fails ? "FAIL" : "PASS"} kickCam (${n} checks, ${fails} bad; the ball ${(least * 100).toFixed(0)} to ${(most * 100).toFixed(0)}% of a phone's width; the whole goal in ${((whole / shots) * 100).toFixed(0)}% of shots)`);
if (fails) process.exit(1);
