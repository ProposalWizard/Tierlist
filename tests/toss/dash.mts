/** Home for Tea: the race is the same every time, it can be won outright in one go, it always ends, and the ball is never lost for good. `npx tsx tests/toss/dash.mts` */
import assert from "node:assert/strict";
import { Dash } from "../../lib/toss/dash/race";
import { dashThumb, type Thumb, THUMBS } from "../../lib/toss/dash/thumbs";
import { HOME_FOR_TEA } from "../../lib/toss/levels/dash";
import { strike, STEP } from "../../lib/toss/sim";

function run(t: Thumb, wobble = 0) {
  const d = new Dash(HOME_FOR_TEA), think = dashThumb(t); d.go(); let real = 0, n = 0, away = 0, still = 0;
  while (!d.over && n++ < 120 * 90) {
    const a = think(d); if (a.kick) { const l = d.aim(); if (l) { const s = strike(l, a.kick); d.kick(s.v, s.w, a.kick); } } d.step(a.lane + wobble * Math.sin(n / 37)); real += STEP / d.slow;
    for (const v of [d.you.x, d.you.z, d.sim.ball.p.x, d.sim.ball.p.y, d.sim.ball.p.z]) assert.ok(Number.isFinite(v)); const waits = d.mode === "stand" || d.mode === "home" || d.gap?.id === "window"; away = d.mode === "loose" ? away + STEP : 0; assert.ok(away < 2.7, `the ball was away for ${away.toFixed(1)} s`); still = !waits && d.you.v < 0.4 && d.t > 0.5 ? still + STEP : 0; assert.ok(still < 0.6, `you stood still for ${still.toFixed(1)} s at ${d.you.s.toFixed(0)} m`);
  }
  assert.ok(d.over, `never got home: ${d.mode} at ${d.you.s.toFixed(1)} m`); return { secs: d.yourHome, his: d.hisHome, real, stars: d.stars.map(Number).join("") };
}
const best = run(THUMBS.best); assert.equal(best.stars, "111", "one go wins all three"); assert.deepEqual(run(THUMBS.best), best, "the same thumb, the same race"); assert.ok(best.real > 24 && best.real < 36, `it takes ${best.real.toFixed(1)} s`);
assert.equal(run(THUMBS.asleep).stars, "100", "doing nothing gets you home, and no more"); assert.equal(run(THUMBS.wild).stars[0], "1");
let won = 0, n = 0; for (let w = 0; w <= 0.3; w += 0.03) for (const lane of [-2.4, -1, 0, 1, 2.4]) { run({ ...THUMBS.asleep }, w + Math.abs(lane)); const r = run(THUMBS.best, w); n++; if (r.stars === "111") won++; }
console.log(`dash: ok (best go ${best.secs.toFixed(1)} s of running, ${best.real.toFixed(1)} s on the clock; a shaky thumb still wins all three ${won} times in ${n})`);
