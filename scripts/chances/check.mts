// Is every drawing of a kind clean, and is what the game serves from them varied?
//   npx tsx scripts/chances/check.mts <kind> [served chances]
// 1. Each NEW drawing on its own: the game's own faults (offside, overlaps, a
//    man off the picture, a man behind the keeper), and its nearest other drawing.
// 2. Served with the match's memory of 5: faults left, how many look like one
//    of the last five of that kind (under 3 m), and how often each drawing is used.
import { makeChance, drawingOwnFaults, pictureOf, pictureGap, PictureMemory, SAME_PICTURE_M } from "../../lib/star/chanceMaker";
import { playPool, ruleSetFor, randomiseAuthored, applyAuthoredShape } from "../../lib/star/authoredChance";
import { outliersOf } from "../../lib/star/scenarioRules";
import { buildScenario, type ScenarioKind } from "../../lib/star/canvasEngine";
import { mulberry32 } from "../../lib/star/season";

const kind = process.argv[2] as ScenarioKind, N = Number(process.argv[3] ?? 600);
const pool = playPool(kind), set = ruleSetFor(kind)!;
console.log(`${kind}: ${pool.length} drawings`);
for (const o of outliersOf(set)) console.log(`  OUTLIER, never served: ${o.id} (${o.breaks})`);
const pics = new Map(pool.map((ms) => {
  const sc = buildScenario(kind, mulberry32(5)); applyAuthoredShape(sc, randomiseAuthored(ms, { ...set, rules: [] }, mulberry32(1), { noNudge: true })!);
  return [ms.id, pictureOf(sc)] as const;
}));
for (const ms of pool) {
  const faults = [...new Set([...drawingOwnFaults(kind, ms.id, false), ...drawingOwnFaults(kind, ms.id, true)])];
  let near = Infinity, who = "";
  pics.forEach((p, id) => { if (id !== ms.id) { const g = pictureGap(pics.get(ms.id)!, p); if (g < near) { near = g; who = id; } } });
  console.log(`  ${ms.id.padEnd(38)} nearest ${near.toFixed(1)} m${near < 3.5 ? ` (${who})` : ""}  ${faults.length ? "OWN FAULTS: " + faults.join("; ") : "clean"}`);
}
const memory = new PictureMemory("check", false), used: Record<string, number> = {}, left: Record<string, number> = {};
let same = 0, bad = 0;
for (let i = 0; i < N; i++) {
  const c = makeChance({ source: { from: "kind", kind }, rng: mulberry32(9000 + i * 7919), memory });
  if (c.nearestRecent < SAME_PICTURE_M) same++;
  if (c.faults.length) { bad++; for (const f of c.faults) left[f] = (left[f] ?? 0) + 1; }
  const id = c.sourceId ?? "builder"; used[id] = (used[id] ?? 0) + 1;
}
console.log(`served ${N}: look like one of the last five ${(100 * same / N).toFixed(1)} in 100; still faulty ${(100 * bad / N).toFixed(1)} in 100`, left);
console.log("  used:", Object.entries(used).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k.replace(/^gallery-/, "")} ${v}`).join(", "));
