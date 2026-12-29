/**
 * DOING NOTHING IN A DRILL (M28): nothing starts behind the "How it works"
 * card, and a player who never touches the screen never scores.
 *
 * Found on film, 29 Dec 2026: Aerial level 1 left alone gave 2 stars in 12 s.
 * A cross you never went for was struck for you, at the middle of the goal.
 *
 * Run: npx tsx tests/star/doNothingDrills.mts
 */
import { readFileSync } from "node:fs";
import { newRun, stepRun } from "../../lib/star/firstPersonDribble";
import { levelConfig, levelSeedOf } from "../../lib/star/trainingLevelData";
import { LADDER_LEVELS } from "../../lib/star/trainingLevels";
import { judgeTap } from "../../lib/star/visionRound";
import { mulberry32 } from "../../lib/star/season";
import { shownSkill } from "../../lib/star/rating";

let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(`${ok ? "  ok " : "FAIL "} ${what}`); };
const src = (f: string) => readFileSync(f, "utf8");

// PACE: the run waits for a tap. Tapped and then left alone, does he get through?
const through: number[] = [];
for (let n = 1; n <= LADDER_LEVELS; n++) {
  const cfg = levelConfig("pace", n), waves: number[] = [];
  for (let left = cfg.chasers; left > 0; left -= Math.max(1, cfg.waveMax)) waves.push(Math.min(Math.max(1, cfg.waveMax), left));
  const run = newRun({ pace: cfg.runPace, oppStrength: cfg.oppStrength, waveSizes: waves, rng: mulberry32(levelSeedOf("pace", n, cfg)), knockOn: true, ...(cfg.lanes ? { lanes: cfg.lanes } : {}) });
  let out = "running";
  for (let i = 0; i < 60 * 120 && out === "running"; i++) out = stepRun(run, 1 / 60);
  if (out === "clear" || out === "running") through.push(n);
}
check(through.length === 0, `Pace: running straight with no touch never clears a level${through.length ? ` (clears ${through.join(", ")})` : ""}`);

// VISION: no tap in the time is a miss.
check(judgeTap({ best: 0, options: [{}, {}] } as never, null).ok === false, "Vision: no answer is a miss");

// AERIAL (and every header or volley in a match): never going for it is not a touch.
const lab = src("components/star/AirControlLab.tsx"), match = src("components/star/CanvasMatch.tsx"), drill = src("components/star/TrainingMinigame.tsx");
check(/dt: 9,[^\n]*untouched: true/.test(lab), "Aerial: the ball you never went for is marked untouched");
const step = match.slice(match.indexOf("const stepAirLab ="), match.indexOf("const stepAirCam ="));
const un = step.indexOf("inp.out?.untouched &&"), hit = step.indexOf("handleContactRef.current");
check(un > 0 && un < hit && /return;/.test(step.slice(un, hit)), "Aerial: an untouched ball ends the chance before anything can strike it");

// THE CARD: every drill waits for it.
check(/waiting=\{drillAuto \|\| drillHelp\}/.test(src("app/star-dev/page.tsx")), "the game tells the drill its card is open");
check((drill.match(/useContext\(DrillWaiting\)/g) ?? []).length === 3, "Strike, Pace and Vision each read it");

// ONE NUMBER: the end screen shows the skill as Training does.
check(shownSkill(40) === 58 && /shownSkill\(skills\[skill\]\)/.test(drill) && !/Math\.round\((after\.)?skills\[skill\]\)/.test(drill), "the end screen counts in the number Training shows (40 is shown as 58)");

if (bad) process.exit(1);
console.log("PASS doing nothing");
