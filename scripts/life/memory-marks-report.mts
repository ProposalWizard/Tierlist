/**
 * "X WILL REMEMBER THAT" REPORT (job V, 28 Nov 2026). Run:
 *   npx tsx scripts/life/memory-marks-report.mts            (60 careers x 15 seasons, the soak's careers)
 *   npx tsx scripts/life/memory-marks-report.mts 200 15     (more careers)
 *   STATIC=1 npx tsx scripts/life/memory-marks-report.mts   (the book only, no careers)
 *
 * Prints, from the book: every story's marks (memories that show "X will remember that."), how many
 * of them some line reads later, and how many are read in a DIFFERENT story.
 * Then, from real careers (scripts/soak/lifeSoak.mts, every reply by the dice): marks a season, how
 * many marks paid off ("Den remembered: …"), how many seasons later on average, and how many paid
 * off in a different story. Nothing is changed. Marks and words: lib/star/life/marks.ts and
 * lib/star/life/book/memoryWords.json.
 */
import { ALL_ARCS } from "../../lib/star/life/arcBook";
import { EVENTS } from "../../lib/star/life/book";
import { MARK_LOG, MEMORY_WORDS, isMarked, markReaders, type MarkEvent } from "../../lib/star/life/marks";
import type { Remember } from "../../lib/star/life/types";

const CAREERS = Number(process.argv[2] ?? 60);
const SEASONS = Number(process.argv[3] ?? 15);
const log = console.log.bind(console);

// ── 1. The book ──
const readers = markReaders(ALL_ARCS, EVENTS);
const rows: { id: string; marks: number; paid: number; other: number; tags: string[] }[] = [];
const writes = (o: unknown, out: Remember[]) => {
  if (Array.isArray(o)) { for (const x of o) writes(x, out); return; }
  if (!o || typeof o !== "object") return;
  const r = (o as { remember?: Remember[] }).remember;
  if (Array.isArray(r)) out.push(...r);
  for (const v of Object.values(o)) writes(v, out);
};
for (const a of ALL_ARCS) {
  const list: Remember[] = [];
  writes(a.beats, list);
  writes((a as { shape?: unknown }).shape, list);
  const marked = Array.from(new Set(list.filter(isMarked).map((r) => r.tag)));
  if (!marked.length) continue;
  const paid = marked.filter((t) => (readers.get(t)?.size ?? 0) > 0);
  const other = marked.filter((t) => Array.from(readers.get(t) ?? []).some((x) => x !== a.id));
  rows.push({ id: a.id, marks: marked.length, paid: paid.length, other: other.length, tags: marked });
}
rows.sort((a, b) => b.marks - a.marks || a.id.localeCompare(b.id));
log(`\nTHE BOOK: ${Object.keys(MEMORY_WORDS).length} memories have words; ${rows.length} of ${ALL_ARCS.length} stories leave a "will remember that" mark.`);
log("story".padEnd(34), "marks", "read later", "read in another story");
for (const r of rows) log(r.id.padEnd(34), String(r.marks).padStart(5), String(r.paid).padStart(10), String(r.other).padStart(21));
const tm = rows.reduce((s, r) => s + r.marks, 0), tp = rows.reduce((s, r) => s + r.paid, 0), to = rows.reduce((s, r) => s + r.other, 0);
log(`TOTAL marks ${tm} · read later ${tp} (${Math.round((100 * tp) / Math.max(1, tm))}%) · read in another story ${to} (${Math.round((100 * to) / Math.max(1, tm))}%)`);

if (process.env.STATIC === "1") process.exit(0);

// ── 2. Real careers ──
interface Mark { pid: string; tag: string; arc: string; week: number; paid?: { arc: string; week: number } }
const careers: Mark[][] = [[]];
let last = -1;
const payWeeks: number[] = [];
let paidOther = 0;
const seenPay = new Set<string>();
MARK_LOG.on = (e: MarkEvent) => {
  // the soak plays careers one after another: the week going back a long way is the next career
  if (last >= 0 && e.week < last - 200) careers.push([]);
  last = e.week;
  const cur = careers[careers.length - 1];
  if (e.k === "mark") { cur.push({ pid: e.pid, tag: e.tag, arc: e.arc, week: e.week }); return; }
  const key = `${careers.length}|${e.pid}|${e.tag}|${e.arc}|${e.week}`;
  if (seenPay.has(key)) return;
  seenPay.add(key);
  // the latest mark of this memory on this person, from before this moment, not yet paid
  const m = [...cur].reverse().find((x) => x.pid === e.pid && x.tag === e.tag && !x.paid && (x.week < e.week || x.arc !== e.arc));
  if (!m) return;
  m.paid = { arc: e.arc, week: e.week };
};

const arcOf = (id: string) => id.replace(/--.*$/, "");
process.on("exit", () => {
  console.log = log;
  const all = careers.flat();
  for (const m of all) if (m.paid) { payWeeks.push(m.paid.week - m.week); if (arcOf(m.paid.arc) !== arcOf(m.arc)) paidOther++; }
  const n = all.length, p = all.filter((m) => m.paid).length;
  const seasons = CAREERS * SEASONS;
  const avg = payWeeks.length ? payWeeks.reduce((s, x) => s + x, 0) / payWeeks.length / 50 : 0;
  const perCareer = careers.map((c) => c.length).sort((a, b) => a - b);
  log(`\nREAL CAREERS: ${CAREERS} careers x ${SEASONS} seasons (the life soak, replies by the dice, no reach pass)`);
  log(`marks shown: ${n} · ${(n / seasons).toFixed(2)} a season · a career: median ${perCareer[Math.floor(perCareer.length / 2)] ?? 0}, most ${perCareer[perCareer.length - 1] ?? 0}`);
  log(`paid off later: ${p} of ${n} (${Math.round((100 * p) / Math.max(1, n))}%) · on average ${avg.toFixed(1)} seasons later · in a different story: ${paidOther} (${Math.round((100 * paidOther) / Math.max(1, p))}% of payoffs)`);
  const byTag = new Map<string, [number, number]>();
  for (const m of all) { const x = byTag.get(m.tag) ?? [0, 0]; x[0]++; if (m.paid) x[1]++; byTag.set(m.tag, x); }
  log("most shown marks (shown / paid off):", Array.from(byTag).sort((a, b) => b[1][0] - a[1][0]).slice(0, 12).map(([t, [a, b]]) => `${t} ${a}/${b}`).join(" · "));
});

process.argv = [process.argv[0], process.argv[1], String(CAREERS), String(SEASONS)];
process.env.REACH = "0";
console.log = () => {};
await import("../soak/lifeSoak.mts");
