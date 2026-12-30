/**
 * TRAINING LEVELS (Mikey, 25 Sep 2026; three times as long since 25 Dec
 * 2026: Harry, "being a 99 should take years and years").
 *
 * 90 fixed levels per skill in three sets of 30, three tries each (★★★ / ★★ /
 * ★), any star unlocks the next, only new stars count, age doesn't matter,
 * and passing a level wins back points lost to decay or age. The first set at
 * three stars takes a skill from 40 to 76, all three sets to 99. A save from
 * when there were 30 levels keeps every point and every star.
 *
 * Run: npx tsx tests/star/trainingLevels.mts
 */
import {
  LADDER_LEVELS, MAX_STARS, SKILL_TOP, TRAINING_LEVELS, TRAINING_SETS, applyLevelResult, highestUnlocked, levelDifficulty,
  levelForSkill, levelSeed, nextPoint, setOfLevel, skillCeiling, skillForLevel, skillFromStars, skillsBefore, starsForTry, starsFromSkill, starsOf, totalStars,
} from "../../lib/star/trainingLevels";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import type { CareerState } from "../../lib/star/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

check(TRAINING_LEVELS === 30 && TRAINING_SETS === 3 && LADDER_LEVELS === 90 && MAX_STARS === 270, "three sets of 30 levels, 270 stars a skill");
check(setOfLevel(1) === 1 && setOfLevel(30) === 1 && setOfLevel(31) === 2 && setOfLevel(60) === 2 && setOfLevel(61) === 3 && setOfLevel(90) === 3, "a level knows its set");
check(levelDifficulty(1) === 40 && levelDifficulty(30) === 100, "level 1 is the old drill at 40, level 30 the old drill at 100");
for (let n = 2; n <= 30; n++) check(levelDifficulty(n) > levelDifficulty(n - 1), `level ${n} is harder than ${n - 1}`);
check(levelSeed("power", 7) === levelSeed("power", 7), "a level is the same picture every time");
check(levelSeed("power", 7) !== levelSeed("power", 8) && levelSeed("power", 7) !== levelSeed("technique", 7), "different levels and skills are different pictures");
check(starsForTry(0) === 3 && starsForTry(1) === 2 && starsForTry(2) === 1, "first try ★★★, second ★★, third ★");

// ── What a star is worth ──
check(skillFromStars(0) === 40 && skillFromStars(30) === 60, "ten perfect levels take a skill from 40 to 60, as they always did");
check(skillFromStars(90) === 76, "the whole first set is 76, not the top");
check(skillFromStars(180) === 88 && skillFromStars(270) === 99 && SKILL_TOP === 99, "two sets 88, all three 99");
check(skillFromStars(3) === 42, "three stars is +2 at the start");
for (let s = 1; s <= MAX_STARS; s++) check(skillFromStars(s) >= skillFromStars(s - 1), `more stars never lowers the skill (${s})`);
{ // each stretch of the curve is worth less a star than the one before it
  const worth = [[0, 30], [30, 60], [60, 90], [90, 180], [180, 270]].map(([a, b]) => (skillFromStars(b) - skillFromStars(a)) / (b - a));
  check(worth.every((w, i) => i === 0 || w < worth[i - 1]), `a star is worth less the better you are (${worth.map((w) => w.toFixed(2)).join(" > ")})`);
}

// ── The bar to the next point ──
for (let s = 0; s < MAX_STARS; s++) {
  const b = nextPoint(s), up = skillFromStars(s + 1) > skillFromStars(s);
  check(b >= 0 && b < 1, `the bar is between empty and full (${s})`);
  check(up ? nextPoint(s + 1) <= b || skillFromStars(s + 1) - skillFromStars(s) > 1 : nextPoint(s + 1) > b, `one more star fills the bar, or gives the point and starts it again (${s})`);
}
check(nextPoint(MAX_STARS) === 1, "at the very top the bar is full");
for (let n = 1; n <= LADDER_LEVELS; n++) check(Math.abs(levelForSkill(skillForLevel(n)) - n) < 1e-6, `level ${n}: its skill gives back the same level`);

const fresh = starsFromSkill(40);
check(totalStars(fresh) === 0 && highestUnlocked(fresh) === 1 && fresh.length === 90, "a new career has nothing, level 1 open");
const at70 = starsFromSkill(70);
check(totalStars(at70) === 60 && at70.slice(0, 20).every((s) => s === 3) && at70[20] === 0 && highestUnlocked(at70) === 21, "a save at 70 with no stars written down: levels 1-20 at ★★★, level 21 open");
check(skillFromStars(totalStars(at70)) === 70, "and that is worth exactly the 70 it had");

// ── Every skill starts at 40 ──
const base = makeInitialCareer({
  firstName: "Test", lastName: "Player", age: 18, skinTone: "light",
  club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027,
} as never, ["Arsenal", "Chelsea"]);
check(Object.values(base.skills).every((v) => v === 40), `every skill starts at 40 (${Object.values(base.skills).join("/")})`);

// ── Banking attempts ──
let c: CareerState = { ...base };
let r = applyLevelResult(c, "power", 1, 3);
check(r.newStars === 3 && r.career.skills.power === 42, "three stars on level 1: +2 power");
c = r.career;
r = applyLevelResult(c, "power", 1, 3);
check(r.newStars === 0 && r.career.skills.power === 42, "replaying a level you already have ★★★ on gives nothing");
r = applyLevelResult(c, "power", 2, 1);
check(highestUnlocked(starsOf(r.career, "power")) === 3, "any star unlocks the next level");
c = applyLevelResult(r.career, "power", 2, 3).career;
check(totalStars(starsOf(c, "power")) === 6 && c.skills.power === 44, "improving 1★ to 3★ counts the two new stars");
const miss = applyLevelResult(c, "power", 3, 0);
check(miss.gained === 0 && highestUnlocked(starsOf(miss.career, "power")) === 3, "no stars: nothing gained, next level still locked");

// Age doesn't matter.
const old = { ...base, player: { ...base.player, age: 34 } };
check(applyLevelResult(old, "pace", 1, 3).career.skills.pace === 42, "a 34-year-old gets exactly the same for three stars");

// Lost points come back.
const decayed = { ...c, skills: { ...c.skills, power: 41 } }; // stars worth 44, three lost
const back = applyLevelResult(decayed, "power", 1, 2);
check(back.career.skills.power === 43, `passing any level wins back one lost point per star (41 → ${back.career.skills.power})`);
const back2 = applyLevelResult(back.career, "power", 1, 3);
check(back2.career.skills.power === 44, "…never past what the stars are worth");

// ── A save from when there were 30 levels ──
const asLoaded = (c: CareerState): CareerState => ({ ...c, skillKeep: skillsBefore(c) }); // storage.ts backfill
const before30 = asLoaded({ ...base, skills: { ...base.skills, technique: 66 }, trainingStars: { technique: [...Array(13).fill(3), ...Array(17).fill(0)] } } as CareerState);
const its = starsOf(before30, "technique");
check(its.length === 90 && totalStars(its) === 39 && highestUnlocked(its) === 14, "its 39 stars are kept, level 14 is still next, and the new levels are there, empty");
check(before30.skillKeep?.technique === 3 && before30.skillKeep?.power === undefined, "39 stars were worth 66 and are worth 63 now: three points kept, nothing on the others");
{ // the new stars add on top of the two it kept
  const next = applyLevelResult(before30, "technique", 14, 3).career;
  check(next.skills.technique === 66 + (skillFromStars(42) - skillFromStars(39)), `a head start is kept and grows (66 → ${next.skills.technique})`);
  const again = applyLevelResult(before30, "technique", 3, 3).career;
  check(again.skills.technique === 66, "replaying an old level neither adds nor takes away");
  const lost = applyLevelResult({ ...before30, skills: { ...before30.skills, technique: 63 } }, "technique", 1, 3).career;
  check(lost.skills.technique === 66, `points lost to decay come back up to the old 66, not the new 63 (${lost.skills.technique})`);
}
{ // a dilemma's extra point is used up as you train on, as it always was: it never piles up
  const bonus = { ...c, skills: { ...c.skills, power: 46 } }; // 6 stars are worth 44
  const on = applyLevelResult(bonus, "power", 3, 3).career;
  check(on.skills.power === 46, `+2 from a dilemma, then three stars worth 2: 46 (${on.skills.power})`);
}
const maxed30 = asLoaded({ ...base, skills: { ...base.skills, vision: 100 }, trainingStars: { vision: Array(30).fill(3) } } as CareerState);
check(skillCeiling(maxed30, "vision") === 99, "a skill finished on the old ladder can be won back to 99 after decay");
check(highestUnlocked(starsOf(maxed30, "vision")) === 31, "a skill finished on the old ladder opens level 31");
check(applyLevelResult(maxed30, "vision", 31, 3).career.skills.vision === 100, "a 100 from before stays 100: training never lowers it");
{ // all 90 levels at three stars from a new career: 99, and never more
  let top = { ...base } as CareerState;
  for (let n = 1; n <= LADDER_LEVELS; n++) top = applyLevelResult(top, "freeKick", n, 3).career;
  check(top.skills.freeKick === 99 && highestUnlocked(starsOf(top, "freeKick")) === 90, `every level at ★★★ is 99 (${top.skills.freeKick})`);
}

{ // the end card works a result out again from what it is handed: without the kept points an older save saw no gain (X48, 30 Dec 2026)
  let kept = before30, bare = { ...before30, skillKeep: undefined } as CareerState;
  for (let n = 14; n <= 16; n++) { kept = applyLevelResult(kept, "technique", n, 3).career; bare = applyLevelResult(bare, "technique", n, 3).career; }
  check(kept.skills.technique > bare.skills.technique, `three kept points show in the gain (${kept.skills.technique} with, ${bare.skills.technique} without)`);
  const { readFileSync } = await import("node:fs");
  check(/skillKeep=\{career\.skillKeep\}/.test(readFileSync("app/star-dev/page.tsx", "utf8")) && /skillKeep \} as unknown as CareerState/.test(readFileSync("components/star/TrainingMinigame.tsx", "utf8")), "the drill's end card is given the kept points");
}

// Matches no longer give skill points: that lives in careerFlow, checked by the suite's own match tests.

if (problems.length) {
  console.error("FAIL");
  for (const p of problems) console.error("  ✗ " + p);
  process.exit(1);
}
console.log("PASS — 90 levels in three sets, 3 tries, stars raise the skill 40 → 76 → 88 → 99, old saves keep everything, lost points come back");
