/**
 * TRAINING'S FREE KICKS CAN BE PASSED, at every stage of the climb (25 Dec 2026).
 *
 * From 26 Oct 2026 (Power 40 became a slower kick) to 25 Dec 2026 the drill's keeper had time to reach every corner:
 * levels 2 to 30 could not be passed at all, and nobody saw it because the one test on that keeper kicked with the old
 * speeds. So this one plays the real drill with a robot (scripts/training/kicks.mts): it finds the best kick a level
 * has and takes it 60 times with a person's error. And it plays it again with your Power and Technique still at 40,
 * because the keeper must not get harder to beat just because you kick softly.
 */
import { findKick } from "../../scripts/training/kicks.mts";

let bad = 0;
const ok = (c: boolean, what: string) => { console.log(c ? `  ✓ ${what}` : `  ✗ ${what}`); if (!c) bad++; };

for (const [level, least] of [[1, 0.8], [10, 0.6], [20, 0.4], [30, 0.25], [31, 0.5], [60, 0.35], [61, 0.4], [90, 0.35]] as const) {
  const r = findKick("freeKick", level);
  ok(r.rate >= least, `level ${level}: the best kick goes in ${Math.round(r.rate * 100)}% of the time (at least ${Math.round(least * 100)}%)`);
}
for (const [level, least] of [[5, 0.55], [30, 0.2]] as const) {
  const r = findKick("freeKick", level, undefined, { power: 40, technique: 40 });
  ok(r.rate >= least, `level ${level} with Power and Technique still 40: ${Math.round(r.rate * 100)}% (at least ${Math.round(least * 100)}%)`);
}
if (bad) { console.log(`FAIL — ${bad}`); process.exit(1); }
console.log("PASS — training's free kicks can be passed at every stage");
