/**
 * WHAT A 3D DRILL TRAINS (U6, 30 Dec 2026: "every drill grows its skill a
 * little, and a tired player earns no pace stars").
 *
 * Pace Sprint has always banked stars on the pace ladder. The other drills on
 * the training pitch cost the same energy and the same thing of your week,
 * and grew nothing. Now each has one skill. It banks stars on the first level
 * of that skill's own ladder you have no star on (trainingLevels.ts), two for a
 * win and one for turning up, where a perfect normal training session gives
 * three. So a drill is a real session, never a quicker way to the top, and the
 * star you miss is still there to earn in normal training.
 */
import type { CareerState, Skills } from "./types";
import type { DrillTrain } from "./play3d/drills";
import { applyLevelResult, highestUnlocked, starsOf } from "./trainingLevels";

export const DRILL_SKILL: Record<string, keyof Skills> = {
  crossbar: "freeKick", "two-touch": "technique", "free-roam": "vision", "headers-volleys": "aerial", wembley: "power", pace: "pace",
};
const SKILL_WORD: Partial<Record<keyof Skills, string>> = { pace: "Pace", power: "Power", technique: "Technique", vision: "Vision", freeKick: "Free kicks", aerial: "Aerial" };
export const drillSkillWord = (drill: string): string => SKILL_WORD[DRILL_SKILL[drill]] ?? "";

export const DRILL_STARS_WON = 2, DRILL_STARS_LOST = 1;

/** A drill's result with its training on it. `pays` false (no energy, or nothing left this week): it trains nothing. */
export function withTraining<R extends { won: boolean; line: string; train?: DrillTrain }>(career: CareerState, drill: string, r: R, pays: boolean): R {
  if (!pays) return { ...r, train: undefined, line: r.line.replace(/ (Pace \+\d+|No new stars on this level)\./, "") };
  const skill = DRILL_SKILL[drill];
  if (r.train || !skill) return r;
  const level = highestUnlocked(starsOf(career, skill)), stars = r.won ? DRILL_STARS_WON : DRILL_STARS_LOST;
  const { gained, newStars } = applyLevelResult(career, skill, level, stars);
  if (gained <= 0 && newStars <= 0) return r;
  return { ...r, train: { skill, level, stars }, line: `${r.line} ${SKILL_WORD[skill]} ${gained > 0 ? `+${gained}` : "a little better"}.` };
}
