/**
 * V5: the same skills rated in season 1 and in season 8 (honours are added to
 * the overall, so a decorated career reads higher on identical skills).
 *   npx tsx scripts/soak/measureRating.mts [seed]     (about a minute)
 */
import { robot, PROFILES } from "./robotCareer.mts";
import { computeStarRating, displayOverall } from "../../lib/star/rating";

const seed = Number(process.argv[2] ?? 1);
const at: Record<number, any> = {};
for (const p of PROFILES) {
  const name = (p as any).name ?? "profile";
  await robot(p, seed, 8, "England", (c, s) => { if (s === 1 || s === 8) at[s] = c; });
  for (const level of [50, 70]) {
    const read = (c: any) => {
      const skills = { pace: level, power: level, technique: level, vision: level, freeKick: level, aerial: level };
      const r = computeStarRating({ ...c, skills });
      return `${r.toFixed(2)} stars (${displayOverall(r)})`;
    };
    console.log(`${name}: all skills ${level} -> season 1 ${read(at[1])}, season 8 ${read(at[8])}; trophies at 8: ${at[8].trophies.length}`);
  }
}
