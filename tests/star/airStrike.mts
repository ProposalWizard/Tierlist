// Your volley and header in 3D (lib/star/style3d/airStrike.ts): he is there on time, and his boot or his head is on the ball.
import assert from "node:assert/strict";
import { AIR_HIT, AIR_LEG, AIR_MOVES, airAnkle, airClipAt, airClipFor, airHitAt, airLift, airMeet, airStand, type AirClip } from "../../lib/star/style3d/airStrike";
import { MIRROR, mirrorClip } from "../../lib/star/style3d/skillClips";
import { addClips } from "../../lib/star/three3d/footballAnims";
import { createLean } from "../../lib/star/style3d/boneLean";
import { createReach } from "../../lib/star/style3d/reachPose";
import { SIZE3D } from "../../lib/star/style3d/size3d";
import { body, THREE } from "./runBody";
const more = 0.11 * (SIZE3D.ball - 1);
let n = 0; const ok = (name: string, f: () => void) => { f(); n++; console.log("  ok", name); };
const all = Object.keys(AIR_MOVES) as AirClip[];
ok("the move the match picked is the move he makes", () => {
  assert.equal(airClipFor("volley", null, 0.9), "volley"); assert.equal(airClipFor("volley", "bicycle", 1.6), "bicycle_kick");
  assert.equal(airClipFor("header", "divingHeader", 1.8), "header_diving"); assert.equal(airClipFor("header", "jumpHeader", 1), "header_stand"); assert.equal(airClipFor("corner", null, 1), null);
});
ok("the clock only goes forward, and lands on the hit as the ball goes", () => {
  let t = -1; for (let l = 0.5; l >= -0.12; l -= 0.02) { const q = airClipAt(0.54, l); assert.ok(q >= t - 1e-9); t = q; }
  assert.ok(Math.abs(t - airHitAt(0.54, 0.2, 0.2)) < 1e-9, "no jump into the hold");
  for (let h = 0.2; h >= 0; h -= 0.02) { const q = airHitAt(0.54, h, 0.2); assert.ok(q >= t - 1e-9); t = q; }
  assert.ok(Math.abs(airHitAt(0.54, 0, 0.2) - 0.54) < 1e-9); assert.equal(airHitAt(0.54, 0, 0), 0.54);
});
ok("a header held too long: he comes down, he does not hang there", () => {
  const cc = 0.5, k = cc - AIR_HIT.lag; assert.equal(airClipAt(cc, -0.1), k);
  assert.ok(airLift("header_stand", airClipAt(cc, -0.6) - cc) === 0, "down again 0.6 s after the ball got to him");
  let t = k; for (let l = 0; l >= -1; l -= 1 / 48) { const q = airClipAt(cc, l); assert.ok(q >= t - 1e-9 && q - t < 0.022, "at a man's own pace"); t = q; }
});
ok("up and down again, never below what he may", () => {
  for (const c of all) { assert.equal(airLift(c, -1), 0); assert.equal(airLift(c, 0), 1); assert.equal(airLift(c, 1), 0); for (let z = 0; z < 4; z += 0.1) { const u = airStand(c, { x: 0, y: 0, z }, 1, 1).up; assert.ok(u <= AIR_MOVES[c].up + 1e-9 && u >= -AIR_MOVES[c].down - 1e-9); } }
  assert.equal(airMeet(0), 1); assert.equal(airMeet(-AIR_HIT.meet), 0); assert.equal(airMeet(AIR_HIT.leave), 0);
});
// on real men: the pose at the hit, from any side, both feet, balls from shin height up
for (const head of ["h1", "h4"]) {
  const B = await body(head), leans = createLean(THREE as never), reach = createReach(THREE as never, leans);
  const src = (B.fb as any).animations; for (const c of ["volley", "bicycle_kick"]) addClips(THREE as never, B.p, { ...(B.fb as any), animations: [mirrorClip(THREE as never, (B.fb as any).scene, src.find((q: any) => q.name === c), c + MIRROR)] });
  B.pose("idle", 0); const leg = B.at("LeftUpLeg").distanceTo(B.at("LeftLeg")) + B.at("LeftLeg").distanceTo(B.at("LeftFoot")), size = leg / AIR_LEG;
  const worst: Record<string, number> = {}, near: Record<string, number> = {};
  for (const left of [false, true]) for (const [clip, zs] of [["volley", [0.5, 0.7, 0.9, 1.1, 1.2]], ["bicycle_kick", [1.4, 1.7, 2]], ["header_stand", [1.75, 2, 2.3]]] as [AirClip, number[]][]) for (const z of zs) for (const yaw of [0, 2.2]) {
    if (left && clip === "header_stand") continue;
    const m = AIR_MOVES[clip], ball = { x: 3, y: 7, z }, to = airStand(clip, ball, yaw, size, left, more), S = left ? "Left" : "Right", sg = left ? -1 : 1;
    B.p.root.position.set(to.x, to.up, to.y); B.p.root.rotation.set(0, yaw, 0); leans.putBack(B.p);
    B.pose(clip + (left ? MIRROR : ""), B.info(clip).contact!);
    if (m.ankle) { const dx = ball.x - to.x, dz = ball.y - to.y, c = Math.cos(yaw), q = Math.sin(yaw); const k = airAnkle(clip, size, left, more); reach.limb(B.p, `${S}UpLeg`, `${S}Leg`, `${S}Foot`, [dx * c - dz * q + k[0], z - to.up + k[1], dx * q + dz * c + k[2]], [-0.35 * sg, 0.2, 1], 1); B.p.root.updateMatrixWorld(true); }
    const at = new THREE.Vector3(ball.x, ball.z, ball.y);
    const d = clip === "header_stand" ? B.at("Head").distanceTo(at) : Math.min(B.at(`${S}Foot`).distanceTo(at), B.at(`${S}ToeBase`).distanceTo(at));
    const key = `${clip}${left ? " left" : ""}`; worst[key] = Math.max(worst[key] ?? 0, d); near[key] = Math.min(near[key] ?? 9, d);
    leans.putBack(B.p);
  }
  console.log("   ", head, "leg", leg.toFixed(2), JSON.stringify(worst, (_, v) => (typeof v === "number" ? +v.toFixed(2) : v)));
  // (the joint is about 3 cm under the boot's skin, the ball 11 cm and `more` to its skin)
  ok(`${head}: and not inside it`, () => { for (const [k, d] of Object.entries(near)) assert.ok(d > 0.12 + more, `${k} ${d.toFixed(2)}`); });
  ok(`${head}: his boot is on the ball`, () => { for (const [k, d] of Object.entries(worst)) assert.ok(d < (k.startsWith("header") ? 0.42 : 0.26) + more, `${k} ${d.toFixed(2)}`); });
}
console.log(`airStrike: ${n} passed`);
