import { buildScenario, initDefenders, stepDefenders, stepKeeper, stepReactions, stepBall, launch, setClearanceRules, SCENARIO_KINDS, type Outcome, type ScenarioKind } from "../../lib/star/canvasEngine";
import { deadBallWord, defenderCleared, clearedLine } from "../../lib/star/resultWords";
import { popupTone } from "../../lib/star/mikeyPopups";
import { POST_L, POST_R } from "../../lib/star/pitch";

/**
 * THE WORD FOR A CHANCE'S ENDING (M43). CLEARED only when a defender really was
 * the last man on a loose ball; NOBODY THERE only when nobody got to it.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const rngOf = (a: number) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

check(deadBallWord("short", { lastTouch: "attack", owner: "opponent" }) === "NOBODY THERE", "a weak pass reaches nobody");
check(deadBallWord("short", { lastTouch: "defence", cleared: true, owner: "none" }) === "CLEARED", "a defender's boot is CLEARED");
check(deadBallWord("short", { lastTouch: "defence", settling: true, owner: "opponent" }) === "CLEARED", "a defender winning the loose ball is CLEARED");
check(deadBallWord("short", null) === "NOBODY THERE" && deadBallWord("wide", null) === "WIDE" && deadBallWord("over", null) === "OVER" && deadBallWord("out", null) === "OUT OF PLAY", "the other words are unchanged");
check(!defenderCleared("tackled", { lastTouch: "defence", cleared: true, owner: "opponent" }), "an interception is never CLEARED");
check(popupTone("CAUGHT") === "save", "CAUGHT wears the save strip");
check(/defender/.test(clearedLine(() => 0.99)) && /defender/.test(clearedLine(() => 0)), "the written line names the defender");

setClearanceRules({ miscues: true });
const n: Record<string, number> = {}; let miscues = 0, chances = 0;
for (const kind of SCENARIO_KINDS.filter(k => k !== "penalty") as ScenarioKind[]) for (let s = 1; s <= 80; s++) {
  const rng = rngOf(s * 1013 + kind.length * 7919), sc = buildScenario(kind, rng, 65, 65, 65);
  initDefenders(sc, rng);
  const tx = (POST_L + POST_R) / 2 + (rng() - 0.5) * (POST_R - POST_L);
  const ball = launch(sc, { x: tx - sc.ball.x, y: -Math.max(sc.ball.y, 1) }, 0.6 + rng() * 0.3, { cx: 0, cy: -0.1 - rng() * 0.4 }, { power: 65, technique: 65 }, rng);
  let out: Outcome | null = null;
  for (let i = 0; i < 2400 && !out; i++) {
    stepDefenders(sc, 1 / 60, ball.pos, false, ball); stepKeeper(sc, 1 / 60); stepReactions(sc, ball, 1 / 60, rng);
    out = stepBall(ball, sc, rng, 1 / 60);
    if (ball.event === "miscue") miscues++;
    ball.event = null;
  }
  chances++;
  const o = out ?? "short", w = o === "caught" ? "CAUGHT" : ["short", "wide", "over", "out"].includes(o) ? deadBallWord(o, ball) : o;
  n[w] = (n[w] ?? 0) + 1;
  if (w === "CLEARED") check(ball.lastTouch === "defence", "CLEARED with nobody from the defence on it");
}
setClearanceRules();
console.log(`${chances} shots:`, n, `LOOSE BALL moments: ${miscues}`);
check((n.CLEARED ?? 0) > 0 && (n.CAUGHT ?? 0) > 0, "both new words come up in play");
if (problems.length) { console.error("FAIL\n- " + problems.join("\n- ")); process.exit(1); }
console.log("PASS result words");
