// The committed drawings of one chance kind, as JSON for sheet.py.
//   npx tsx scripts/chances/drawings.mts <kind> [new|old|all] | python3 scripts/chances/sheet.py out.jpg
// ...or what the game really serves from them (nudged, checked, mirrored):
//   npx tsx scripts/chances/drawings.mts <kind> served [how many]
import { readFileSync } from "node:fs";
import { makeChance, pictureOf, PictureMemory } from "../../lib/star/chanceMaker";
import type { ScenarioKind } from "../../lib/star/canvasEngine";
import type { MatchScenario } from "../../lib/star/scenarios";
import { mulberry32 } from "../../lib/star/season";

const [kind, which = "all", n = "24"] = process.argv.slice(2);
const pictures: unknown[] = [];
if (which === "served") {
  const memory = new PictureMemory("sheet", false);
  for (let i = 0; i < Number(n); i++) {
    const c = makeChance({ source: { from: "kind", kind: kind as ScenarioKind }, rng: mulberry32(9000 + i * 7919), memory });
    const p = pictureOf(c.sc);
    pictures.push({
      name: `${c.sc.kind}`, note: `from ${c.sourceId ?? "?"}`, ball: p.ball,
      players: [
        { ...p.keeper, side: "opponent", label: "GK" }, ...p.defenders.map((d) => ({ ...d, side: "opponent" })),
        ...p.mates.map((m) => ({ ...m, side: "teammate" })), { ...p.you, side: "you", label: "YOU" },
      ],
    });
  }
} else {
  const all = JSON.parse(readFileSync(new URL("../../lib/star/authoredScenarios.json", import.meta.url), "utf8")).scenarios as Record<string, MatchScenario>;
  for (const s of Object.values(all)) {
    if (s.source?.kind !== kind) continue;
    const fresh = !!s.source.newFrom;
    if ((which === "new" && !fresh) || (which === "old" && fresh)) continue;
    pictures.push({ name: s.name, note: s.id, ball: s.ball, players: s.players });
  }
}
console.log(JSON.stringify({ title: `${kind}: ${which}`, pictures }));
