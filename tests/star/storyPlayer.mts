/**
 * THE STORY PLAYER'S RULES (lib/star/life/storyPlay.ts, job Q): every story in the book starts in its own
 * test career and plays to an ending by the dice, first answer each time, then last answer each time.
 * A story that stops with no ending, or a beat that cannot open, fails. Run: npx tsx tests/star/storyPlayer.mts
 */
import { ARCS } from "../../lib/star/life/arcBook";
import { storyCareer, playByDice, setupFor } from "../../lib/star/life/storyPlay";
import { buildMap } from "../../lib/star/life/storyMap";
import fs from "node:fs";
// @ts-expect-error a plain script (scripts/life/story-index.mjs)
import { storyIndex } from "../../scripts/life/story-index.mjs";

const only = process.argv[2];
const problems: string[] = [];
let ended = 0, runs = 0, nodes = 0, edges = 0;
for (const arc of ARCS) {
  if (only && !arc.id.includes(only)) continue;
  const m = buildMap(arc);
  nodes += m.nodes.length; edges += m.edges.length;
  if (!m.nodes.some((n) => n.kind === "ending")) problems.push(`${arc.id}: its map has no ending`);
  for (const [name, pick] of [["first", () => 0], ["last", (n: number) => n - 1]] as const) {
    runs++;
    try {
      const { career, setup } = storyCareer(arc);
      const r = playByDice(career, arc, setup.facts, pick);
      if (r.end) ended++;
      else problems.push(`${arc.id} (${name} answers): ${r.stuck ?? "no ending"} after ${r.beats.join(" > ")}`);
    } catch (e) {
      problems.push(`${arc.id} (${name} answers): crashed: ${String(e).slice(0, 160)}`);
    }
  }
  void setupFor;
}
// The grid's list (public/star/stories/index.json) is up to date with the book ("new tonight" aside).
{
  const strip = (x: { stories: Record<string, unknown>[] }) => JSON.stringify(x.stories.map(({ isNew, ...r }) => (void isNew, r)));
  const file = JSON.parse(fs.readFileSync(new URL("../../public/star/stories/index.json", import.meta.url), "utf8"));
  if (strip(file) !== strip(storyIndex())) problems.push("public/star/stories/index.json is out of date: run node scripts/life/story-index.mjs");
}
console.log(`story player: ${ended} of ${runs} runs reached an ending (${ARCS.length} stories; map ${nodes} nodes, ${edges} lines)`);
if (problems.length) { console.log(problems.slice(0, 60).join("\n")); console.log(`${problems.length} problems`); process.exit(1); }
