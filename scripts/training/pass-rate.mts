/**
 * HOW HARD IS EACH TRAINING LEVEL? A robot plays the three kicking drills
 * (Power, Technique, Free kick) on the match's own ball physics (kicks.mts).
 *
 *   npx tsx scripts/training/pass-rate.mts                 a spread of levels
 *   npx tsx scripts/training/pass-rate.mts power 28 30 31  one drill, these levels
 *   ... --old     play them with the skill the ladder gave before 25 Dec 2026
 *
 * It looks for the best kick there is (direction, power, where on the ball),
 * then kicks it 60 times with a person's error (about 1 degree, 4% power, a
 * little off on the ball) and prints how often the try passes. Three stars =
 * passes first time. Numbers to compare levels with, not a promise about a
 * real thumb.
 */
import { findKick, type StrikeKind } from "./kicks.mts";
import { LADDER_LEVELS, skillForLevel } from "../../lib/star/trainingLevels";

const args = process.argv.slice(2);
const old = args.includes("--old");
const kinds = (["power", "technique", "freeKick"] as StrikeKind[]).filter((k) => args.includes(k));
const asked = args.map(Number).filter((n) => n >= 1 && n <= LADDER_LEVELS);
const levels = asked.length ? asked : [1, 5, 10, 15, 20, 25, 30, 31, 40, 50, 60, 61, 70, 80, 90];

for (const kind of kinds.length ? kinds : (["power", "technique", "freeKick"] as StrikeKind[])) {
  console.log(`\n${kind}   level  skill   passes a try   three stars / any star`);
  for (const n of levels) {
    const skill = old ? Math.min(100, 40 + (n - 1) * 2) : Math.round(skillForLevel(n));
    const { rate: best, good, tried } = findKick(kind, n, skill);
    const any = 1 - (1 - best) ** 3;
    console.log(`${kind.padEnd(10)}${String(n).padStart(5)}${String(skill).padStart(7)}${`${Math.round(best * 100)}%`.padStart(12)}${`${Math.round(best * 100)}% / ${Math.round(any * 100)}%`.padStart(22)}   (${good.toLocaleString()} good kicks of ${tried.toLocaleString()})`);
  }
}
