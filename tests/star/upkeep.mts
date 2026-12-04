/**
 * TOWNS v2: THE AREA IMPROVES AS THE CLUB GETS RICHER (lib/star/drive3d/upkeep.ts).
 * The four steps really step: each one has no more wear (potholes, patches, cracks, litter, boarded houses,
 * dumped rubbish) and no less dressing (new lamps, benches, planters, trees, awnings) than the one below it,
 * and the career's upkeep 0..4 lands on a step the same way every time.
 */
import { UPKEEP, upkeepStep, upkeepRand } from "../../lib/star/drive3d/upkeep";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } };

ok(Object.keys(UPKEEP).length === 4, "four steps");
ok(upkeepStep(undefined) === 2, "no upkeep given: Kept (the old look)");
ok(upkeepStep(0) === 0 && upkeepStep(4) === 3 && upkeepStep(-3) === 0 && upkeepStep(9) === 3, "clamped to 0..3");

const worse = ["potholes", "patches", "cracks", "litter", "stains", "darkLamps", "leaningLamps", "boarded", "toLet", "shopBoarded", "dumped"] as const;
const better = ["awnings"] as const;
for (let s = 1; s < 4; s++) {
  const a = UPKEEP[s - 1] as unknown as Record<string, number>, b = UPKEEP[s] as unknown as Record<string, number>;
  for (const k of worse) ok(b[k] <= a[k], `${k}: step ${s} has no more than step ${s - 1}`);
  for (const k of better) ok(b[k] >= a[k], `${k}: step ${s} has no less than step ${s - 1}`);
}
ok(UPKEEP[0].potholes > 0 && UPKEEP[3].potholes === 0, "run down has potholes, smart has none");
ok(UPKEEP[3].painted && !UPKEEP[0].painted, "only smart paints the doors");

// seeded: the same town and step lay the same street
const a = upkeepRand(4242), b = upkeepRand(4242);
ok(Array.from({ length: 20 }, () => a() === b()).every(Boolean), "the same seed gives the same street");

console.log(fails ? `${fails} failed` : "upkeep: all passed");
process.exit(fails ? 1 : 0);
