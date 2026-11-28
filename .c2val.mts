import { ALL_ARCS } from "./lib/star/life/arcBook";
import { validateArcBook } from "./lib/star/life/validateArcs";
import { EVENTS } from "./lib/star/life/book";
const mine = new Set(process.argv.slice(2));
const probs = validateArcBook(ALL_ARCS as any, EVENTS as any);
for (const p of probs) console.log(mine.size && !mine.has(p.id) ? "(other) " : "", p.id, "::", p.problem);
console.log("problems:", probs.length, "arcs:", ALL_ARCS.length);
