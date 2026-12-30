/** Running with the ball in the chance itself (lib/star/carry.ts). */
import assert from "node:assert";
import { newCarry, stepCarry, stepLost, flickCarry, fillTeams, carryMates, pickMove, bowOf, CARRY } from "../../lib/star/carry";
import { servedChances } from "../../lib/star/fhr/servedChances";
import { mulberry32 } from "../../lib/star/season";
const pool = servedChances({ count: 120, seed: 29 }).filter((c) => c.sc.kind === "long_range" || c.sc.kind === "through_ball");
assert(pool.length > 8);
const fresh = (i: number) => {
  const sc = JSON.parse(JSON.stringify(pool[i % pool.length].sc)); fillTeams(sc, mulberry32(i));
  return { sc, c: newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique: 65, pace: 65, opp: 65 }, rng: mulberry32(i + 9) }) };
};
let lost = 0;
for (let i = 0; i < 30; i++) {
  const { sc, c } = fresh(i);
  assert.equal(sc.defenders.length, 10); assert(carryMates(sc).length >= 9, "everybody is there");
  let b0 = { ...c.ball };
  for (let k = 0; k < 240 && !c.end && c.p.y > 8; k++) {
    if (k % 50 === 25) flickCarry(c, { x: k % 100 === 25 ? 1 : -1, y: -0.6 });
    stepCarry(c, 1 / 60);
    const v = Math.hypot(c.v.x, c.v.y);
    assert(v <= c.burst + 0.01, `never faster than his burst: ${v}`);
    assert(Math.hypot(c.ball.x - b0.x, c.ball.y - b0.y) < 0.6, "the ball never jumps"); b0 = { ...c.ball };
    assert(Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y) < 3, "the ball stays his");
    for (const m of c.men) assert(Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) > CARRY.body - 0.12, "nobody inside you");
  }
  for (let j = 1; j < c.did.length; j++) assert(c.did[j] !== c.did[j - 1] || c.did[j] === "knock", "never the same move twice running");
  if (c.end && c.end.by >= 0) { lost++; const w = c.men[c.end.by]; for (let k = 0; k < 60; k++) stepLost(c, 1 / 60); assert(Math.hypot(c.ball.x - w.o.x, c.ball.y - w.o.y) < 1.4, "the ball goes with the winner"); }
}
assert(lost > 3, "you can lose it");
{ // aiming slows the clock, at once
  const { c } = fresh(3); for (let k = 0; k < 30; k++) stepCarry(c, 1 / 60);
  c.aiming = true; for (let k = 0; k < 6; k++) stepCarry(c, 1 / 60);
  assert(c.rate < 0.4, `slow in a tenth of a second: ${c.rate}`);
}
{ const { c } = fresh(4); c.did.push("chop"); for (let k = 0; k < 50; k++) assert.notEqual(pickMove(c, 80, 3), "chop"); }
assert.equal(bowOf([{ x: 0, y: 0 }, { x: 0, y: 30 }, { x: 0, y: 60 }, { x: 0, y: 90 }]), 0);
assert(bowOf([{ x: 0, y: 0 }, { x: 20, y: 30 }, { x: 20, y: 60 }, { x: 0, y: 90 }]) * bowOf([{ x: 0, y: 0 }, { x: -20, y: 30 }, { x: -20, y: 60 }, { x: 0, y: 90 }]) < 0);
console.log("carry: ok");
