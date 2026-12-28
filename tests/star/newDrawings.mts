/**
 * THE NEW DRAWINGS (cards M18, M19, M20, M22, Dec 2026): made by Claude, waiting for
 * Harry's pick, in the game while NEW_DRAWINGS (lib/star/authoredScenarios.ts)
 * says so. Every one of them, as drawn, must be a picture nothing is wrong with:
 * nobody on top of anybody, nobody behind the keeper, nobody offside, nobody off
 * the picture; none knocks an older drawing out; and the game must serve them.
 * By eye: npx tsx scripts/chances/drawings.mts <kind> new | python3 scripts/chances/sheet.py x.jpg
 */
import { NEW_DRAWINGS, AUTHORED_SCENARIOS } from "../../lib/star/authoredScenarios";
import { authoredPool, ruleSetFor } from "../../lib/star/authoredChance";
import { outliersOf } from "../../lib/star/scenarioRules";
import { drawingOwnFaults, makeChance, PictureMemory, SAME_PICTURE_M } from "../../lib/star/chanceMaker";
import type { ScenarioKind } from "../../lib/star/canvasEngine";
import { mulberry32 } from "../../lib/star/season";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };
const fresh = Object.values(AUTHORED_SCENARIOS).filter((s) => s.source?.newFrom);
const kinds = [...new Set(fresh.map((s) => s.source!.kind))] as ScenarioKind[];
ok(fresh.every((s) => NEW_DRAWINGS[s.source!.newFrom!]), "a set that is switched off is nowhere in the game");
for (const kind of kinds) {
  const mine = fresh.filter((s) => s.source!.kind === kind);
  const wrong: string[] = [];
  for (const s of mine) {
    const f = [...drawingOwnFaults(kind, s.id, false), ...drawingOwnFaults(kind, s.id, true)];
    if (f.length) wrong.push(`${s.id}: ${f.join(", ")}`);
    const gk = s.players.find((p) => p.label === "GK")!;
    const line = Math.min(s.ball.y, s.players.filter((p) => p.side === "opponent").map((p) => p.y).sort((a, b) => a - b)[1]);
    for (const p of s.players) {
      if (p.side === "opponent" && p !== gk && p.y < gk.y) wrong.push(`${s.id}: ${p.label} is behind the keeper`);
      if (p.side === "teammate" && p.y < line) wrong.push(`${s.id}: ${p.label} is offside`);
      for (const q of s.players) if (p !== q && Math.hypot(p.x - q.x, p.y - q.y) < 1) wrong.push(`${s.id}: ${p.label} and ${q.label} on one spot`);
    }
  }
  ok(!wrong.length, `${kind}: ${mine.length} new, every one clean as drawn ${wrong.join(" | ")}`);
  ok(outliersOf(ruleSetFor(kind)!).length === 0, `${kind}: no drawing is left out by the others (${authoredPool(kind).length} in all)`);
  // At a corner everybody is in the box, so two different ones are closer on paper.
  const alike = kind === "corner" ? 1.5 : SAME_PICTURE_M;
  const memory = new PictureMemory("t", false); let same = 0, faulty = 0; const used = new Set<string>();
  for (let i = 0; i < 150; i++) {
    const c = makeChance({ source: { from: "kind", kind }, rng: mulberry32(9000 + i * 7919), memory });
    if (c.nearestRecent < alike) same++;
    if (c.faults.length) faulty++;
    used.add(c.sourceId ?? "");
  }
  ok(mine.every((s) => used.has(s.id)), `${kind}: every one of them is served`);
  ok(faulty === 0 && same <= 12, `${kind}: of 150 served, ${faulty} with a fault, ${same} like one of the last five`);
}
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log("\nall passed");
