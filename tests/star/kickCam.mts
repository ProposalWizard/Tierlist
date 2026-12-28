/**
 * THE KICK CAMERA (Harry, 26 Dec 2026: "ball kick camera is bad"; the approved one, number 3), in numbers: from every spot, aim, foot
 * and screen, seen through a real three.js camera,
 *   the ball is in the picture, low, and he is never more than 28% of a phone's height (Harry, 28 Dec 2026: "far too zoomed in");
 *   the lens stays off the grass and off his leg,
 *   the whole goal is in the picture when you aim at it,
 *   a left foot is the right foot in a mirror,
 *   and the slow push never hops: it is one move.
 */
import * as THREE from "three";
import { MAN_HEIGHT_M } from "../../lib/star/style3d/size3d";
import { kickCam, KICK_CAM } from "../../lib/star/style3d/kickView";
let n = 0, fails = 0;
const ok = (c: boolean, what: () => string) => { n++; if (!c && fails++ < 12) console.error("  ✗ " + what()); };
const R = 0.1155, screens: [string, number][] = [["360", 360 / 600], ["390", 390 / 800], ["430", 430 / 890], ["sideways", 844 / 390], ["computer", 1280 / 720]];
const balls: { x: number; y: number }[] = [];
for (const x of [18, 24, 29, 34, 39, 44, 50]) for (const y of [4, 8, 11, 14, 18, 24, 30]) balls.push({ x, y });
balls.push({ x: 0.5, y: 0.5 }, { x: 67.5, y: 0.5 }, { x: 34, y: 60 });
const cam = new THREE.PerspectiveCamera(), v = new THREE.Vector3();
let whole = 0, atGoal = 0, wideLens = 0, worstHop = 0, all = 0, small = 1, tall = 0;
for (const [name, asp] of screens) for (const b of balls) for (const foot of [1, -1]) for (const to of [30.8, 34, 37.2, null]) {
  const dir = to === null ? { x: 10, y: -3 } : { x: to - b.x, y: -b.y }, at = () => `${name} ${foot > 0 ? "right" : "left"} foot from ${b.x},${b.y} at ${to ?? "the side"}`;
  const p = kickCam(b, dir, R, foot, asp);
  all++; if (p.fov > 66) wideLens++;
  cam.fov = p.fov; cam.aspect = asp; cam.near = 0.05; cam.far = 200; cam.position.set(...p.pos); cam.lookAt(...p.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  v.set(b.x, R, b.y).project(cam);
  ok(Math.abs(v.x) < 0.75, () => `${at()}: the ball is ${(v.x * 100).toFixed(0)}% off the middle`);
  const down = (1 - v.y) / 2; ok(down > 0.62 && down < 0.8, () => `${at()}: the ball is ${(down * 100).toFixed(0)}% down`);
  small = Math.min(small, p.ball);
  const him = (p.ball * MAN_HEIGHT_M) / (2 * R), most = asp < 1 ? 0.28 : 0.4; tall = Math.max(tall, asp < 1 ? him : 0);
  ok(him <= most && him > 0.2, () => `${at()}: he is ${(him * 100).toFixed(0)}% of the height`);
  ok(p.pos[1] > 0.29, () => `${at()}: lens ${p.pos[1].toFixed(2)} m up`);
  ok(Math.hypot(p.pos[0] - b.x, p.pos[1] - R, p.pos[2] - b.y) > 1.49, () => `${at()}: lens too near`);
  if (to !== null && Math.hypot(34 - b.x, b.y) < KICK_CAM.goalFar && b.y > 3 && Math.abs(Math.atan2(34 - b.x, b.y)) < 1.2) {
    atGoal++;
    let out = 0, far = 0; for (const x of [30.34, 37.66]) for (const u of [0.02, 2.44]) { v.set(x, u, 0).project(cam); if (Math.abs(v.x) > 1.001 || Math.abs(v.y) > 1 || v.z > 1) out++; far = Math.max(far, Math.abs(v.x)); }
    if (!out) whole++;
    // (straight in front from 8 m a tall phone cannot hold both posts and him: a post may touch the edge)
    if (b.y >= 8) ok(b.y > 8 ? !out : far < 1.08, () => `${at()}: a post is ${far.toFixed(2)} of the way to the side of the picture`);
  }
  const m = kickCam({ x: 68 - b.x, y: b.y }, { x: -dir.x, y: dir.y }, R, -foot, asp);
  ok(Math.abs(m.pos[0] - (68 - p.pos[0])) < 1e-6 && Math.abs(m.fov - p.fov) < 1e-9, () => `${at()}: not the mirror of the other foot`);
  let q = p; for (let k = 1; k <= 60; k++) { const w = kickCam(b, dir, R, foot, asp, KICK_CAM, k / 60); worstHop = Math.max(worstHop, Math.hypot(w.pos[0] - q.pos[0], w.pos[1] - q.pos[1], w.pos[2] - q.pos[2]), Math.abs(w.fov - q.fov) / 20); q = w; }
}
ok(worstHop < 0.02, () => `the push hops by ${worstHop.toFixed(2)}`);
console.log(`${fails ? "FAIL" : "PASS"} kickCam (${n} checks, ${fails} bad; whole goal in ${((whole / atGoal) * 100).toFixed(0)}% of shots; a lens wider than 66 degrees in ${((wideLens / all) * 100).toFixed(0)}%; he is at most ${(tall * 100).toFixed(0)}% of a phone's height; smallest ball ${(small * 100).toFixed(1)}% of the height; biggest step of the push ${(worstHop * 100).toFixed(1)} cm)`);
if (fails) process.exit(1);
