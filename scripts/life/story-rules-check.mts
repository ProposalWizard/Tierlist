/**
 * THE STORY RULES REPORT (job W, 28 Nov 2026; lib/star/life/storyRules.ts). Prints, for the whole book:
 *   rule 2  stories that call back to an earlier answer (within a story, across stories), and the share
 *   rule 3  outcomes that hurt without a clue or without a decision (must be 0)
 *   rule 4  big moments carried by someone you have not met twice (a warning list)
 *   rule 5  bad endings that lead nowhere later (must be 0)
 *   npx tsx scripts/life/story-rules-check.mts          the counts and every problem
 *   npx tsx scripts/life/story-rules-check.mts --json   the same as data
 * Exit code 1 when rule 3 or rule 5 has a problem.
 */
import { ALL_ARCS } from "../../lib/star/life/arcBook";
import { storyRules } from "../../lib/star/life/storyRules";

const r = storyRules(ALL_ARCS);
const n = ALL_ARCS.length;
const pct = (a: number, b: number) => `${b ? Math.round((a / b) * 100) : 0}%`;
const withLine = r.calls.filter((c) => c.within + c.across > 0);
const withAny = r.calls.filter((c) => c.within + c.across + c.switches > 0);
const across = r.calls.filter((c) => c.across > 0);
const eligible = r.calls.filter((c) => c.eligible);
const eligibleWith = eligible.filter((c) => c.within + c.across > 0);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ stories: n, callbackLine: withLine.length, callbackAny: withAny.length, across: across.length, eligible: eligible.length, eligibleWith: eligibleWith.length, harm: r.harm, weak: r.weak, stakes: r.stakes.length, bad: r.bad.length, doors: r.doors }, null, 1));
} else {
  console.log(`Stories in the book: ${n}`);
  console.log(`\nRULE 2  REMIND, DON'T BRANCH`);
  console.log(`  a later line quotes an earlier answer:  ${withLine.length} of ${n} (${pct(withLine.length, n)})`);
  console.log(`  ...of the ${eligible.length} with the same person in a later beat: ${eligibleWith.length} (${pct(eligibleWith.length, eligible.length)})`);
  console.log(`  a line reads another story's answer:    ${across.length}`);
  console.log(`  any callback (a line or how a scene opens): ${withAny.length} (${pct(withAny.length, n)})`);
  console.log(`\nRULE 3  NOBODY GETS HURT BY A BLIND CHOICE: ${r.harm.length} problem(s)`);
  for (const h of r.harm) console.log(`  ${h.arc}/${h.where}: ${h.what}`);
  console.log(`\nRULE 4  BOND BEFORE STAKES: ${r.stakes.length} big moments, ${r.weak.length} carried by someone met fewer than twice (warning)`);
  for (const w of r.weak.sort((a, b) => Number(b.harm) - Number(a.harm) || a.before - b.before)) console.log(`  ${w.harm ? "HURT " : "     "}${w.arc}/${w.beat}: ${w.slot} (${w.role}) met in ${w.before} earlier beat(s)`);
  console.log(`\nRULE 5  A BAD OUTCOME OPENS A DOOR: ${r.bad.length} bad endings, ${r.doors.length} lead nowhere`);
  for (const d of r.doors) console.log(`  ${d.arc}/${d.where}: ${d.what}`);
}
process.exit(r.harm.length || r.doors.length ? 1 : 0);
