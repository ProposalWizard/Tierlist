/**
 * Quick check for a few stories (job W): the whole book's checker (validateArcBook, with the story
 * rules) filtered to the stories named, plus each one's callback count (rule 2).
 *   npx tsx scripts/life/check-stories.mts arc-the-van arc-the-envelope
 *   npx tsx scripts/life/check-stories.mts            (every problem in the book)
 * Much lighter than tests/star/lifeArcs.mts (no stories are played).
 */
import { ALL_ARCS } from "../../lib/star/life/arcBook";
import { EVENTS } from "../../lib/star/life/book";
import { validateArcBook } from "../../lib/star/life/validateArcs";
import { callbacksOf, storyRules } from "../../lib/star/life/storyRules";

const ids = process.argv.slice(2);
const mine = (id: string) => !ids.length || ids.some((x) => id === x || id.startsWith(`${x}/`) || id.startsWith(`${x}:`));
const probs = validateArcBook(ALL_ARCS, EVENTS).filter((p) => mine(p.id));
for (const p of probs) console.log(`PROBLEM ${p.id}: ${p.problem}`);
const r = storyRules(ALL_ARCS);
for (const w of r.weak.filter((x) => mine(x.arc))) console.log(`warn (rule 4) ${w.arc}/${w.beat}: ${w.slot} (${w.role}) met in ${w.before} earlier beat(s)${w.harm ? ", and it hurts" : ""}`);
for (const id of ids) {
  const a = ALL_ARCS.find((x) => x.id === id);
  if (!a) { console.log(`no story ${id}`); continue; }
  const c = callbacksOf(a);
  console.log(`${id}: callbacks in lines ${c.within}, from other stories ${c.across}, opening switches ${c.switches}`);
}
console.log(probs.length ? `${probs.length} problem(s)` : "no problems");
process.exit(probs.length ? 1 : 0);
