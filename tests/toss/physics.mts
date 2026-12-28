/** The ball: same kick, same flight; never through a wall; bounces like a football. `npx tsx tests/toss/physics.mts` */
import assert from "node:assert/strict";
import { BALL_R, fly, Sim, STEP } from "../../lib/toss/sim";
import { LEVELS } from "../../lib/toss/worlds";
import { allLegs } from "../../lib/toss/legs";
import { play } from "../../lib/toss/play";
import { SETS } from "../../lib/toss/sets";
import { GARDEN } from "../../lib/toss/sets/garden";
import { touch, hit } from "../../lib/toss/shapes";
import { v3 } from "../../lib/toss/vec";
import { pull, unpull } from "../../lib/toss/aim";

const kick = (power: number, yaw = 0, sx = 0, sy = 0) => ({ power, yaw, sx, sy });

// 1. the same kick gives the same flight, to the last bit, watched or not
for (const { leg: l } of allLegs(LEVELS)) {
  const k = kick(0.55, 0.05, l.spin ? 0.4 : 0, l.spin ? -0.2 : 0), a: number[] = [], b: number[] = [];
  const r1 = play(l, k, 37, (s) => a.push(...s.mark())), r2 = play(l, k, 37, (s) => b.push(...s.mark()));
  assert.deepEqual(a, b, `${l.id}: same kick, different flight`);
  assert.deepEqual(r1.sim.events, r2.sim.events);
  const q = play(l, k, 37, undefined, true); const n = Math.min(q.sim.events.length, r1.sim.events.length);
  assert.deepEqual(q.sim.events.slice(0, n), r1.sim.events.slice(0, n), `${l.id}: the robot sees a different flight from the player`);
}

// 2. nothing stiff lets the ball through, from anywhere, at twice full power
let shots = 0, worst = 0;
const base = LEVELS[0], F = GARDEN.fence, walls = SETS.garden!.parts().filter((c) => !["leaf", "soil"].includes(c.surf));
for (let i = 0; i < 900; i++) {
  const s = new Sim(base, true), a = (i * 2.399963) % (Math.PI * 2), up = ((i * 0.7548) % 1) * 0.9 - 0.12, x = ((i * 0.569) % 1) * 7 - 3.5, z = ((i * 0.3247) % 1) * 8.4 - 3.4;
  s.kick(kick(0.5)); s.ball.p = v3(x, 0.5, z); s.ball.v = v3(Math.cos(a) * 24, up * 20, Math.sin(a) * 24); s.ball.w = v3(30, 40, -20);
  if (walls.some((c) => touch(c, s.ball.p, BALL_R))) continue; // started inside something
  shots++;
  for (let t = 0; t < 3 / STEP && s.phase !== "over"; t++) {
    const was = { ...s.ball.p }; s.step(); const p = s.ball.p;
    for (const f of [F.left, F.right]) if ((was.x - f) * (p.x - f) < 0) assert.ok(p.y > F.h - 0.06, `through the fence at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`);
    if ((was.z - F.back) * (p.z - F.back) < 0) assert.ok(p.y > F.h - 0.06, "through the back fence");
    assert.ok(p.y > BALL_R - 0.02, `under the ground: ${p.y}`);
    for (const c of walls) if (touch(c, p, BALL_R)) worst = Math.max(worst, hit.d);
  }
}
assert.ok(shots > 500); assert.ok(worst < 0.03, `the ball sank ${(worst * 100).toFixed(1)} cm into something`);

// 3. bounces like a football: dropped from 2 m on grass it comes back to between 60 cm and 1 m
{
  const s = new Sim(base, true); s.kick(kick(0.5)); s.ball.p = v3(2, 2 + BALL_R, 1); s.ball.v = v3(); s.ball.w = v3();
  let low = false, top = 0; for (let i = 0; i < 260; i++) { s.step(); if (s.ball.p.y < BALL_R + 0.05) low = true; if (low) top = Math.max(top, s.ball.p.y - BALL_R); }
  assert.ok(top > 0.6 && top < 1, `bounce ${top.toFixed(2)} m`);
}
// 4. the right side of the ball bends it left, over the top dips it
{
  const fly2 = (sx: number, sy: number) => { const s = new Sim(LEVELS[7], true); s.kick(kick(0.6, 0, sx, sy)); const b = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } }; for (let i = 0; i < 90; i++) fly(b, STEP); return b.p; };
  assert.ok(fly2(1, 0).x < fly2(0, 0).x - 0.5, "right side bends left"); assert.ok(fly2(-1, 0).x > fly2(0, 0).x + 0.5, "left side bends right"); assert.ok(fly2(0, 1).y < fly2(0, 0).y - 0.3, "over the top dips");
}
// 5. a pull and back again is the same pull
for (const { leg: l } of allLegs(LEVELS)) for (const [x, y] of [[0, 0.12], [0.05, 0.16], [-0.08, 0.1]]) { const k = pull(l, x, y)!, u = unpull(l, k); assert.ok(Math.hypot(u.dx - x, u.dy - y) < 0.002, `${l.id}: ${x},${y} came back ${u.dx.toFixed(3)},${u.dy.toFixed(3)}`); }
assert.equal(pull(LEVELS[0], 0, 0.004), null, "a touch is not a kick"); assert.equal(pull(LEVELS[0], 0, -0.1), null, "pushing up is not a kick");
console.log(`physics: ok (${shots} shots at the walls, deepest ${(worst * 1000).toFixed(0)} mm)`);
