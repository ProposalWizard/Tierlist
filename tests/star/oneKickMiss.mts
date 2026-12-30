/**
 * One kick (the closed beta page) calls a miss itself, about a second after the kick, because the
 * match plays the loose ball on for up to 9 s (lib/beta/missWatch.ts). It must never call a goal a miss.
 * Run: npx tsx tests/star/oneKickMiss.mts
 */
import { buildScenario, initDefenders, launch, stepBall, stepKeeper, stepDefenders, stepReactions } from "../../lib/star/canvasEngine";
import { stageScene } from "../../lib/star/scenePicture";
import { clearForShootout, takerSkills } from "../../lib/star/penaltyTaking";
import { brainSetup, brainStrike, brainStep } from "../../lib/star/keeperBrain";
import { mulberry32 } from "../../lib/star/season";
import { newMissWatch, watchBall, missWord, STEPS_A_SECOND } from "../../lib/beta/missWatch";

let bad = 0;
const ok = (c: boolean, what: string) => { console.log(`  ${c ? "✓" : "FAIL"} ${what}`); if (!c) bad++; };
const h = 1 / STEPS_A_SECOND;
let goals = 0, goalsCalledMiss = 0, posts = 0, postsRight = 0;
const told: number[] = [], ran: number[] = [];
for (let i = 0; i < 2000; i++) {
  const rng = mulberry32(99 + i * 7919), r = mulberry32(5 + i * 104729);
  const sc = buildScenario("penalty", rng, 35, 60, 55);
  initDefenders(sc, rng); stageScene(sc, { teammates: false }); clearForShootout(sc); brainSetup(sc, i + 1, 35, {});
  const w = sc.goal.x2 - sc.goal.x1, dx = sc.goal.x1 - w * 0.12 + r() * w * 1.24 - sc.ball.x, dy = -sc.ball.y, m = Math.hypot(dx, dy);
  const ball = launch(sc, { x: dx / m, y: dy / m }, 0.12 + r() * 0.88, { cx: (r() - 0.5) * 0.8, cy: r() - 0.5 }, takerSkills(80), rng);
  brainStrike(sc, ball, i + 7);
  const mw = newMissWatch();
  let res: string | null = null, t = 0, at = 0;
  for (; !res && t < 40; t += h) {
    stepDefenders(sc, h, ball.pos, false, ball); stepKeeper(sc, h); stepReactions(sc, ball, h, rng); brainStep(sc, ball, h);
    res = stepBall(ball, sc, rng, h);
    if (watchBall(mw, { x: ball.pos.x, y: ball.pos.y, z: ball.z })) at = t;
  }
  if (res === "goal" || res === "rebound") { goals++; if (at) goalsCalledMiss++; }
  if (res === "post") { posts++; if (at && missWord(mw, sc.goal, sc.crossbar) === "post") postsRight++; told.push(at || t); ran.push(t); }
}
const mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
console.log(`2,000 penalties: ${goals} goals, ${posts} off the post (told after ${mid(told).toFixed(1)} s; the match itself takes ${mid(ran).toFixed(1)} s)`);
ok(goals > 500 && goalsCalledMiss === 0, `no goal is ever called a miss (${goalsCalledMiss} of ${goals})`);
ok(posts > 50 && postsRight / posts > 0.97, `off the post is called off the post (${postsRight} of ${posts})`);
ok(mid(told) < 2, "the player is told within 2 s");
process.exit(bad ? 1 : 0);
