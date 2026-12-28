/**
 * THE KEEPER REMEMBERS YOUR PENALTIES (card M54; lib/star/penaltyMemory.ts).
 *
 * 1. What is kept: the last five, safe on an old or damaged save, carried from
 *    one match to the next by creditMatchResult.
 * 2. The card: after the kick only, and only when his homework mattered.
 * 3. Measured on the real engine with a memory of five that rolls on: the same
 *    corner every time scores clearly less, mixing it up scores as often as before.
 *
 * Run: npx tsx tests/star/penaltyMemory.mts
 */
import { buildScenario, initDefenders, launch, stepBall, stepKeeper, stepDefenders, stepReactions, type Scenario } from "../../lib/star/canvasEngine";
import { mulberry32 } from "../../lib/star/season";
import { enforceHardRules } from "../../lib/star/kindRules";
import { brainSetup, brainAim, brainStrike, brainStep, brainRunUp } from "../../lib/star/keeperBrain";
import { penaltyReadFor, type PastKick, type KickSide } from "../../lib/star/penaltyKeeper";
import { PENALTY_MEMORY, keeperWent, kickStruck, lastPenalties, rememberPenalties, studiedCard, studiedRead } from "../../lib/star/penaltyMemory";
import { creditMatchResult, makeInitialCareer } from "../../lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import type { MatchStats, StarPlayer } from "../../lib/star/types";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };
const K = (s: string): PastKick[] => [...s].map((c) => ({ side: (c === "L" ? "left" : c === "R" ? "right" : "centre") as KickSide, height: "low" }));

console.log("\n1. WHAT IS KEPT");
ok(lastPenalties(undefined).length === 0 && lastPenalties("x").length === 0 && lastPenalties([null, { side: "up" }, { side: "left" }]).length === 1, "an old or damaged save is safe");
ok(rememberPenalties(K("LLRL"), K("RC")).map((k) => k.side[0]).join("") === "lrlrc", `the last ${PENALTY_MEMORY}, oldest first`);
ok(studiedRead([]) === undefined && studiedRead(K("L")) === undefined && studiedRead(K("LRCLR")) === undefined, "nothing on a new or mixed-up taker");
ok((studiedRead(K("LLRLL"))?.habit?.strength ?? 1) <= 0.6, "never every time");
{
  const player = { firstName: "Test", lastName: "Player", age: 24, skinTone: "light", club: "Liverpool", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const stats = (penalties?: PastKick[]) => ({ chances: 5, goals: 0, assists: 0, passes: 12, rating: 7, starMan: false, bossChange: 0, teamChange: 0, fansChange: 0, wage: 0, goalBonus: 0, sponsorPay: 0, totalCash: 0, homeScore: 0, awayScore: 0, ...(penalties ? { penalties } : {}) }) as MatchStats;
  let car = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
  ok(car.lastPenalties === undefined, "a new career has none");
  const play = (p?: PastKick[]) => { const f = car.fixtures.find((x) => !x.played)!; car = creditMatchResult(car, f, stats(p)).career; };
  play(K("LL")); play(); play(K("RLLL"));
  ok(car.lastPenalties?.map((k) => k.side[0]).join("") === "lrlll", "matches add theirs to the career, a match without one changes nothing");
}

console.log("\n2. THE CARD");
const c = studiedCard(K("LLRLL"), K("L")[0], "left", "saved");
ok(c?.title === "He had studied you" && c.line === "4 of your last 5 went left" && c.kicks.length === 5, `saved on your side: "${c?.title}: ${c?.line}"`);
ok(studiedCard(K("LLRLL"), K("R")[0], "left", "goal")?.title === "He guessed wrong", "scored the other way: he guessed wrong");
ok(!studiedCard(K("LLRLL"), K("L")[0], "right", "goal") && !studiedCard(K("LRLR"), K("L")[0], "left", "saved") && !studiedCard([], K("L")[0], "left", "saved"), "no card when his homework had nothing to do with it");
ok(keeperWent(33.7, 32) === "left" && keeperWent(33.7, 35) === "right" && keeperWent(33.7, 33.9) === "centre", "which way he went");

console.log("\n3. MEASURED ON THE REAL ENGINE (keeper 62)");
/** One kick: `aim` in the taker's own eyes. Returns the result and the kick as the match would remember it. */
function kick(seed: number, side: -1 | 0 | 1, memory: PastKick[]): { scored: boolean; k: PastKick } {
  const rng = mulberry32(seed);
  const sc: Scenario = buildScenario("penalty", rng, 62, 60, 55);
  enforceHardRules(sc); initDefenders(sc, rng);
  brainSetup(sc, (seed ^ 0x4b7e) >>> 0, 62, { penalty: penaltyReadFor(62, studiedRead(memory)) });
  const g = mulberry32((seed ^ 0xa11ce) >>> 0);
  const off = side === 0 ? (g() - 0.5) * 0.8 : side * (1.4 + 2.15 * Math.sqrt(g()));
  const power = 0.6 + g() * 0.3, cy = -1 + g() * 1.25;
  const cx = (sc.goal.x1 + sc.goal.x2) / 2;
  for (let t = 0; t < 2.0; t += 1 / 60) { stepKeeper(sc, 1 / 60); brainAim(sc, 1 / 60); brainRunUp(sc, 1 / 60, t, cx + off); }
  const dx = cx + off - sc.ball.x, dy = -sc.ball.y, L = Math.hypot(dx, dy);
  const ball = launch(sc, { x: dx / L, y: dy / L }, power, { cx: 0, cy }, { power: 60, technique: 60 }, rng);
  const k = kickStruck(ball, cx);
  brainStrike(sc, ball, (seed ^ 0x5eed) >>> 0);
  let res: string | null = null;
  for (let t = 0; !res && t < 8; t += 1 / 180) { const h = 1 / 180; stepDefenders(sc, h, ball.pos, false, ball); stepKeeper(sc, h); stepReactions(sc, ball, h, rng); brainStep(sc, ball, h); res = stepBall(ball, sc, rng, h); }
  return { scored: (res === "goal" || res === "rebound") && !sc.follower.shot, k };
}
const N = 3000;
function career(remembers: boolean, pick: (r: () => number, mem: PastKick[]) => -1 | 0 | 1): number {
  const r = mulberry32(4242);
  let mem: PastKick[] = [], n = 0;
  for (let i = 0; i < N; i++) {
    const { scored, k } = kick(310000 + i * 7919, pick(r, mem), remembers ? mem : []);
    if (scored) n++;
    mem = rememberPenalties(mem, [k]);
  }
  return n / N;
}
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const same = [career(false, () => -1), career(true, () => -1)];
const mixed = (r: () => number): -1 | 0 | 1 => { const u = r(); return u < 0.45 ? -1 : u < 0.9 ? 1 : 0; };
const mix = [career(false, mixed), career(true, mixed)];
const alt = [career(false, (_r, m) => (m[m.length - 1]?.side === "left" ? 1 : -1)), career(true, (_r, m) => (m[m.length - 1]?.side === "left" ? 1 : -1))];
console.log(`  same corner every time: scores ${pct(same[0])} without the memory, ${pct(same[1])} with it`);
console.log(`  mixing it up at random: ${pct(mix[0])} → ${pct(mix[1])}`);
console.log(`  one side then the other: ${pct(alt[0])} → ${pct(alt[1])}`);
ok(same[0] - same[1] > 0.08 && same[1] > 0.5, "the same corner scores clearly less, and is still no wall");
ok(Math.abs(mix[1] - mix[0]) < 0.03, "mixing it up scores as often as before");
ok(Math.abs(alt[1] - alt[0]) < 0.03, "so does taking turns");

console.log(failed ? `\n${failed} FAILED` : "\nall passed");
process.exit(failed ? 1 : 0);
