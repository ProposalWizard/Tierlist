/**
 * LIVE MATCH: YOUR FEET (feet.ts). One touch a stride, the ball going out and in,
 * touches that really go and are run down, harder flicks going further, the five moves.
 *   npx tsx tests/star/liveFeet.mts
 */
import { angDiff, hyp, speedOf, type State } from "../../lib/star/live/base";
import { makeLesson } from "../../lib/star/live/situations";
import { step, userShoot, userTouch, userTrick } from "../../lib/star/live/sim";
import type { Trick } from "../../lib/star/live/feet";
let bad = 0; const ok = (c: boolean, m: string) => { if (!c) { bad++; console.error("FAIL " + m); } };
const UP = -Math.PI / 2, gap = (S: State) => hyp(S.ball.x - S.men[S.you].x, S.ball.y - S.men[S.you].y);
const fresh = () => { const S = makeLesson(0, { seed: 5, style: "striker", name: "You" }), y = S.men[S.you]; y.x = 34; y.y = 80; y.face = UP; S.ball.x = 34; S.ball.y = 79.4; return S; };
const go = (S: State, n: number, f?: () => void) => { for (let i = 0; i < n; i++) { step(S, 1 / 60); S.ev = []; f?.(); } };
const run = (S: State, x: number, y: number, sprint: boolean) => { S.ctl = { mx: x, my: y, sprint, shield: false, idle: 0 }; };
// 1. the stride
for (const [name, mag, sprint, lo, hi] of [["jog", 0.9, false, 0.5, 0.95], ["sprint", 0.9, true, 0.6, 1.45]] as const) {
  const S = fresh(); S.men[S.you].y = 95; S.ball.y = 94.4; run(S, 0, -mag, sprint); go(S, 75); let near = 9, far = 0, touches = 0, t = 0, was = 9; const at: number[] = []; go(S, 240, () => { t += 1 / 60; near = Math.min(near, gap(S)); far = Math.max(far, gap(S)); const j = S.feet.job; if (j < was) { touches++; at.push(t); } was = j; });
  const every = (at[at.length - 1] - at[0]) / (at.length - 1); console.log(`${name}: ${speedOf(S.men[S.you]).toFixed(1)} m/s, ball ${near.toFixed(2)} to ${far.toFixed(2)} m, a touch every ${every.toFixed(2)}s`);
  ok(near > lo && far < hi && far > near + 0.08, `${name}: the ball goes out and in (${near.toFixed(2)} to ${far.toFixed(2)})`); ok(every > 0.45 && every < 0.8, `${name}: a touch a stride`);
}
// 2. touches go, harder ones further, and you get there and turn
const how: number[] = []; for (const v of [1.8, 3, 4.6]) { const S = fresh(); run(S, 0, -0.75, false); go(S, 60); S.ctl.mx = S.ctl.my = 0; ok(userTouch(S, 0, v, 0), "the touch is taken"); let far = 0, t = 0, back = -1; go(S, 150, () => { t += 1 / 60; far = Math.max(far, gap(S)); if (back < 0 && S.feet.on === 0 && t > 0.2) back = t; }); how.push(far); console.log(`a touch to the right at ${v}: ball got ${far.toFixed(2)} m away, back at his feet after ${back.toFixed(2)}s, facing ${(Math.abs(angDiff(S.men[S.you].face, 0)) * 57.3).toFixed(0)} degrees off it`); ok(back > 0 && back < 1.6, "he runs it down"); ok(Math.abs(angDiff(S.men[S.you].face, 0)) < 1.2, "his body turned to follow"); ok(S.owner === S.you, "still his"); }
ok(how[0] < how[1] && how[1] < how[2], "a faster flick goes further");
// and on the run, held or sprinting, at any angle: back under control within about a second
for (const sprint of [false, true]) for (const v of [2, 3.4, 4.6]) { const o: string[] = []; for (const a of [0, 0.5, 1, 1.6, 2.7]) { const S = fresh(); S.men[S.you].y = 92; S.ball.y = 91.4; run(S, 0, -0.85, sprint); go(S, 70); userTouch(S, UP + a, v, 1); let t = 0, back = -1, far = 0; go(S, 150, () => { t += 1 / 60; if (back < 0) { far = Math.max(far, gap(S)); if (S.feet.on === 0 && S.owner === S.you && t > 0.2) back = t; } }); o.push(`${Math.round(a * 57.3)} deg ${back.toFixed(2)}s ${far.toFixed(1)}m`); ok(back > 0 && back < 1.35, `${sprint ? "sprint" : "jog"} ${v} at ${a}: ${back.toFixed(2)}s`); } console.log(`${sprint ? "sprinting" : "jogging"}, touch ${v}: ${o.join(", ")}`); }
// 3. the five moves
for (const [k, side] of [["stepover", 0], ["elastico", 1], ["croqueta", 1], ["chop", 1], ["rainbow", 0]] as [Trick, number][]) for (const d of side ? [1, -1] : [1]) {
  const S = fresh(); run(S, 0, -0.75, false); go(S, 60); S.ctl.mx = S.ctl.my = 0; S.ctl.feet = true; const y = S.men[S.you], x0 = y.x; ok(userTrick(S, k, d, 1, UP), `${k} starts`); let high = 0, far = 0, back = -1, t = 0; go(S, 130, () => { t += 1 / 60; high = Math.max(high, S.ball.z); far = Math.max(far, gap(S)); if (back < 0 && t > 0.35 && S.feet.on === 0 && S.owner === S.you) { back = t; } });
  console.log(`${k}${side ? (d > 0 ? " right" : " left") : ""}: ball ${high.toFixed(1)} m high, ${far.toFixed(2)} m away at most, ${back < 0 ? "not back yet" : `back after ${back.toFixed(2)}s`}, moved ${(y.x - x0).toFixed(1)} m across`); ok(back > 0, `${k}: he gets it back`); if (side) ok((y.x - x0) * d > 0.6, `${k} goes the right way`); if (k === "rainbow") ok(high > 1.9, "over a man's head");
}
// 4. it can't be broken by a silly message, and a shot can be hit off a touch
{ const S = fresh(); ok(!userTouch(S, NaN, 3, 0) && !userTrick(S, "chop", 1, 0, Infinity), "nonsense is turned down"); ok(userTouch(S, UP, 1e9, 7) && S.feet.v < 8, "no superhuman touches"); go(S, 12); ok(userShoot(S, { kind: "auto", dx: 0, dy: -60, power: 0.6, curl: 0 }), "shoot straight off a touch"); go(S, 90); ok(S.owner !== S.you, "and it goes"); }
if (bad) { console.error(`${bad} failures`); process.exit(1); } console.log("ok: your feet");
