import type { CareerState, Skills } from "./types";

/**
 * TRAINING LEVELS — New Star Soccer's ladder (Mikey, 25 Sep 2026), three
 * times as long since 25 Dec 2026.
 *
 * Harry, 28 Nov 2026: "Training should be a lot larger, like it should take a
 * LONG time to train — after finishing all the 3 star training I don't think
 * you should just be max, being a 99 should take years and years."
 *
 * So every skill now has 90 levels, in three sets of 30. A level is the same
 * picture every time it is played, so it can be learnt. You get three tries:
 * in on the first is three stars, the second two, the third one, none is
 * nothing. Any star on a level unlocks the next. Stars are what raise the
 * skill, and each one is worth less the better you already are (CURVE):
 *
 *   levels 1-10    40 → 60   (as fast as it always was: season 1 stays lively)
 *   levels 11-20   60 → 70
 *   levels 21-30   70 → 76   the first set, all three stars: 76, not the top
 *   levels 31-60   76 → 88   the second set
 *   levels 61-90   88 → 99   the third set
 *
 * It used to be 40 + stars × 60 / 90: thirty perfect sessions took a skill to
 * 100. Now that takes it to 76, and 99 takes ninety. Only NEW stars count —
 * replaying a level you already have three stars on can't be farmed.
 *
 * How long that is (robot careers, scripts/soak/robotCareer.mts): a man who
 * rests and trains with every thing the week gives him, three stars every
 * time, was 100 overall in season 4; now he is 99 in season 10 (661 sessions).
 * One who trains only when he is fresh ends his twenty seasons at 97, an
 * average player at 93. Real players, 25 Dec 2026: the keenest had done 32 and
 * 35 levels after one season, most 6 to 19.
 *
 * Decided with the first build: age does not change what a star is worth;
 * every skill starts at 40; matches no longer give skill points.
 *
 * Skills still fall (not training for a while, age from 30 — careerFlow.ts).
 * Stars are never taken away, and passing any unlocked level wins lost
 * points back, one per star earned on that attempt, up to what your stars
 * are worth.
 *
 * A save from before keeps every point and every star it has: what its stars
 * were worth on the old ladder over what they are worth now is written into
 * the save once (skillsBefore → career.skillKeep) and counts on top of the
 * stars for good, up to 99.
 */

/** Levels in one set, and the levels with their own saved row of numbers
 *  (trainingLevelData.ts). Sets two and three are built from those rows. */
export const TRAINING_LEVELS = 30;
export const TRAINING_SETS = 3;
/** Every level of a skill's ladder. */
export const LADDER_LEVELS = TRAINING_LEVELS * TRAINING_SETS;
export const SKILL_START = 40;
/** The most a skill can be (a save from before may hold 100). */
export const SKILL_MAX = 100;
/** The most training takes a skill to. */
export const SKILL_TOP = 99;
export const MAX_STARS = LADDER_LEVELS * 3;

/** Skill at a number of stars; straight lines in between. */
const CURVE: readonly (readonly [stars: number, skill: number])[] = [
  [0, SKILL_START], [30, 60], [60, 70], [90, 76], [MAX_STARS, SKILL_TOP],
];

/** Which set a level is in: 1, 2 or 3. */
export function setOfLevel(level: number): number {
  return Math.max(1, Math.min(TRAINING_SETS, Math.ceil(level / TRAINING_LEVELS)));
}

export type TrainingStars = Partial<Record<keyof Skills, number[]>>;

/**
 * How hard a level is, on the old 0-100 drill scale the drill builders
 * (trainingDrills.ts) already understand. Level 1 is the drill a 40 player
 * used to get; level 30 is the drill a 100 player used to get.
 */
export function levelDifficulty(level: number): number {
  const n = Math.max(1, Math.min(TRAINING_LEVELS, Math.round(level)));
  return SKILL_START + ((n - 1) * (SKILL_MAX - SKILL_START)) / (TRAINING_LEVELS - 1);
}

/** The fixed seed that makes a level the same picture every time. */
export function levelSeed(skill: keyof Skills, level: number): number {
  let h = 2166136261;
  for (const ch of `${skill}:${level}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Stars for getting it on this try (0-based). */
export function starsForTry(tryIndex: number): number {
  return Math.max(0, 3 - tryIndex);
}

/** What a number of stars is worth, before rounding. */
export function skillExact(stars: number): number {
  const s = Math.max(0, Math.min(MAX_STARS, stars));
  for (let i = 1; i < CURVE.length; i++) {
    const [s0, v0] = CURVE[i - 1], [s1, v1] = CURVE[i];
    if (s <= s1) return v0 + ((s - s0) * (v1 - v0)) / (s1 - s0);
  }
  return SKILL_TOP;
}

/** How close the next point is, 0 to 1: the bar on the level page and after a drill. */
export function nextPoint(stars: number): number {
  if (stars >= MAX_STARS) return 1;
  const v = skillExact(stars) + 0.5;
  return v - Math.floor(v);
}

/** The skill of a player with three stars on every level before this one: what a level expects of you. */
export function skillForLevel(level: number): number {
  return skillExact((Math.max(1, Math.min(LADDER_LEVELS, level)) - 1) * 3);
}

/** What a number of stars was worth before 25 Dec 2026: thirty levels, 40 to 100 in a straight line. */
function oldWorth(stars: number): number {
  const all = TRAINING_LEVELS * 3;
  return Math.round(SKILL_START + (Math.max(0, Math.min(all, stars)) * (100 - SKILL_START)) / all);
}

/** The points a save from then keeps on top of its stars, for this many stars on the first set. */
export function keepFor(stars: number): number {
  const s = Math.min(TRAINING_LEVELS * 3, stars);
  return Math.max(0, oldWorth(s) - skillFromStars(s));
}

/** Written into an older save once, when it is loaded (storage.ts backfill): nobody loses a point to the longer ladder. */
export function skillsBefore(career: CareerState): Partial<Record<keyof Skills, number>> {
  const out: Partial<Record<keyof Skills, number>> = {};
  for (const k of Object.keys(career.skills ?? {}) as (keyof Skills)[]) {
    const saved = career.trainingStars?.[k];
    const keep = saved?.length === TRAINING_LEVELS ? keepFor(totalStars(saved)) : 0;
    if (keep > 0) out[k] = keep;
  }
  return out;
}

/** The most this career's stars take a skill to (and what lost points can be won back up to). */
export function skillCeiling(career: CareerState, skill: keyof Skills, stars = totalStars(starsOf(career, skill))): number {
  return Math.min(SKILL_TOP, skillFromStars(stars) + (career.skillKeep?.[skill] ?? 0));
}

/** The other way round: the level a three-star player with this skill is on (a fraction, 1 and up). */
export function levelForSkill(value: number): number {
  if (value <= SKILL_START) return 1;
  for (let i = 1; i < CURVE.length; i++) {
    const [s0, v0] = CURVE[i - 1], [s1, v1] = CURVE[i];
    if (value <= v1) return 1 + (s0 + ((value - v0) * (s1 - s0)) / (v1 - v0)) / 3;
  }
  return LADDER_LEVELS;
}

/** What a number of stars is worth as a skill value. */
export function skillFromStars(stars: number): number {
  return Math.round(skillExact(stars));
}

/**
 * The stars a save with none written down is treated as having already
 * earned, so nobody loses what they had: whole levels at three stars, then
 * whatever is left on the next one. A skill at 70 is 55 stars — levels 1-18
 * at three stars and one on level 19.
 */
export function starsFromSkill(value: number): number[] {
  let stars = 0;
  while (stars < MAX_STARS && skillExact(stars) < value - 1e-9) stars++;
  const out = Array.from({ length: LADDER_LEVELS }, () => 0);
  for (let i = 0; i < LADDER_LEVELS; i++) out[i] = Math.max(0, Math.min(3, stars - i * 3));
  return out;
}

/** This career's stars for one skill. A save from when there were 30 levels
 *  keeps its stars and gets the 60 new levels empty; one with no stars at all
 *  is filled in from its number. */
export function starsOf(career: CareerState, skill: keyof Skills): number[] {
  const saved = career.trainingStars?.[skill];
  if (saved && saved.length >= LADDER_LEVELS) return saved;
  if (saved && saved.length === TRAINING_LEVELS) {
    return [...saved, ...Array.from({ length: LADDER_LEVELS - TRAINING_LEVELS }, () => 0)];
  }
  return starsFromSkill(career.skills[skill]);
}

export function totalStars(levels: number[]): number {
  return levels.reduce((a, b) => a + b, 0);
}

/** The highest level you may play: every level up to the first with no star. */
export function highestUnlocked(levels: number[]): number {
  const firstEmpty = levels.findIndex((s) => s === 0);
  return firstEmpty < 0 ? levels.length : firstEmpty + 1;
}

/**
 * Bank one attempt at a level. Returns the updated career (skills and stars
 * only — the caller spends the action and the energy).
 */
export function applyLevelResult(
  career: CareerState,
  skill: keyof Skills,
  level: number,
  stars: number,
): { career: CareerState; gained: number; newStars: number } {
  const before = starsOf(career, skill);
  const i = Math.max(0, Math.min(LADDER_LEVELS - 1, level - 1));
  const after = [...before];
  after[i] = Math.max(before[i], Math.max(0, Math.min(3, stars)));
  const newStars = after[i] - before[i];

  const oldCeiling = skillCeiling(career, skill, totalStars(before));
  const newCeiling = skillCeiling(career, skill, totalStars(after));
  const current = career.skills[skill];
  // Points lost to decay or age come back one per star on this attempt.
  const winBack = Math.max(0, Math.min(oldCeiling - current, stars));
  const value = Math.min(newCeiling, current + winBack + (newCeiling - oldCeiling));
  const next = Math.max(current, value);

  return {
    career: {
      ...career,
      skills: { ...career.skills, [skill]: next },
      trainingStars: { ...(career.trainingStars ?? {}), [skill]: after },
    },
    gained: next - current,
    newStars,
  };
}
