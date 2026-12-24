/**
 * STORY SHAPES REPORT (job L, 28 Nov 2026): how many stories have each shape, and how many have an
 * earned, years-long moment (a beat gated on how long you have known someone and how they feel).
 *
 *   npx tsx scripts/life/shape-report.mts        # the counts; fails if a story has no shape or a
 *                                                # shape covers more than about a third of the book
 */
import { ALL_ARCS } from "../../lib/star/life/arcBook";
import { SHAPES, SHAPE_SHARE_MAX, shapeProblems, shapeReport } from "../../lib/star/life/shapes";

const rep = shapeReport(ALL_ARCS);
const cap = Math.floor(SHAPE_SHARE_MAX * rep.total);
console.log(`STORY SHAPES · ${rep.total} stories · no shape may cover more than ${cap} (about a third)`);
for (const s of SHAPES) {
  const n = rep.counts.get(s.kind) ?? 0;
  const bar = "█".repeat(Math.round((n / rep.total) * 60));
  console.log(`  ${s.kind.padEnd(12)} ${String(n).padStart(3)}  ${String(Math.round((n / rep.total) * 100)).padStart(2)}%  ${bar}  ${s.name}`);
}
console.log(`  no shape     ${String(rep.none).padStart(3)}`);
const phones = ALL_ARCS.filter((a) => a.shape?.kind === "phone");
console.log(`\nphone: ${phones.filter((a) => a.shape?.ignored === "gone").length} gone if ignored, ${phones.filter((a) => a.shape?.ignored === "back-worse").length} ring back colder`);
console.log(`\nEARNED, YEARS-LONG MOMENTS: ${rep.yearsLong} stories (gate on known>=2 seasons and a bond or respect level)`);
for (const e of rep.earned) console.log(`  ${e.id.replace(/^arc-/, "").padEnd(18)} ${e.beat.padEnd(18)} ${e.needs}`);
const problems = ALL_ARCS.flatMap((a) => shapeProblems(a));
const over = [...rep.counts].filter(([, n]) => n > cap);
for (const p of problems) console.log(`PROBLEM ${p}`);
for (const [k, n] of over) console.log(`PROBLEM "${k}" covers ${n} stories (more than ${cap})`);
if (problems.length || over.length || rep.none) process.exit(1);
