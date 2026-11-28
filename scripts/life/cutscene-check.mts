/**
 * THE CUT-SCENE CHECK (job I, 28 Nov 2026). The rule (docs/plans/CUTSCENE_MOMENTS.md):
 *   1. every story has at least 2 cut scenes (a beat's, a reply's or an outcome's "cutscene");
 *   2. every story with real choices has at least one decision where 2 or more different answers each
 *      lead to a DIFFERENT cut scene ("sometimes the options you pick will lead to different cut scenes").
 *   3. at least 1 story in 4 has a STANDALONE cut-scene beat: no talk, the scene is the beat, fired by a game
 *      moment ("cut scenes can also start outside of conversations, relating to certain stories").
 * Prints the counts (the first two must be 0), any unknown id, and how many moments use each cut scene.
 *
 *   npx tsx scripts/life/cutscene-check.mts          (exit 1 if a count is not 0 or an id is unknown)
 */
import { ALL_ARCS } from "../../lib/star/life/arcBook";
import type { ArcOutcome, LifeArc } from "../../lib/star/life/types";
import { STORY_SCENES_INFO, STORY_SCENE_IDS } from "../../lib/star/cutscene/storySceneIds";

const uses = new Map<string, number>(STORY_SCENES_INFO.map((s) => [s.id, 0]));
const unknown: string[] = [];
const note = (id: string | undefined, where: string) => {
  if (id === undefined) return 0;
  if (!STORY_SCENE_IDS.has(id)) { unknown.push(`${where}: "${id}"`); return 0; }
  uses.set(id, (uses.get(id) ?? 0) + 1);
  return 1;
};

/** Each decision of a story: per answer, the cut scenes it can lead to (empty set = none). */
function decisions(arc: LifeArc): Set<string>[][] {
  const out: Set<string>[][] = [];
  const of = (outs: ArcOutcome[], reply?: string) => new Set([...outs.map((o) => o.cutscene).filter((x): x is string => !!x), ...(reply && !outs.some((o) => o.cutscene) ? [reply] : [])]);
  for (const b of arc.beats) {
    const e = b.event;
    for (const n of Object.values(e.talk?.nodes ?? {})) {
      const byEnd = new Map<string, Set<string>>();
      for (const r of n.replies ?? []) {
        const key = r.end ?? (r.goto ? `goto:${r.goto}` : "");
        if (!key) continue;
        const s = r.end ? of(e.talk!.ends[r.end] ?? [], r.cutscene) : new Set(r.cutscene ? [r.cutscene] : []);
        byEnd.set(key, new Set([...(byEnd.get(key) ?? []), ...s]));
      }
      if (byEnd.size >= 2) out.push(Array.from(byEnd.values()));
    }
    if (e.choices.length >= 2) out.push(e.choices.map((c) => of(c.outcomes)));
  }
  return out;
}

let under2 = 0, noBranch = 0, withChoices = 0, total = 0, standalone = 0, standaloneBeats = 0;
const under: string[] = [], flat: string[] = [];
for (const arc of ALL_ARCS) {
  let n = 0;
  let alone = 0;
  for (const b of arc.beats) {
    n += note(b.cutscene, `${arc.id}/${b.id}`);
    if (b.cutscene && !b.event.talk && b.event.choices.length === 1) alone++;
    const e = b.event;
    for (const [nid, node] of Object.entries(e.talk?.nodes ?? {})) for (const r of node.replies ?? []) n += note(r.cutscene, `${arc.id}/${b.id}/${nid}/${r.id}`);
    for (const [eid, outs] of Object.entries(e.talk?.ends ?? {})) {
      // variants of one ending (an "if" each) are one moment
      const ids = new Set(outs.map((o, i) => (note(o.cutscene, `${arc.id}/${b.id}/${eid}#${i}`), o.cutscene)).filter(Boolean));
      n += ids.size;
    }
    for (const c of e.choices) { const ids = new Set(c.outcomes.map((o, i) => (note(o.cutscene, `${arc.id}/${b.id}/${c.id}#${i}`), o.cutscene)).filter(Boolean)); n += ids.size; }
  }
  for (const [pid, p] of Object.entries(arc.promises)) for (const o of [p.kept, p.broken]) if (o) n += note(o.cutscene, `${arc.id}/promise ${pid}`);
  total += n;
  if (alone) { standalone++; standaloneBeats += alone; }
  if (n < 2) { under2++; under.push(`${arc.id} (${n})`); }
  const ds = decisions(arc);
  if (ds.length) {
    withChoices++;
    const branches = ds.some((answers) => {
      // two answers that each lead to a cut scene, and to different ones
      const firsts = answers.filter((s) => s.size).map((s) => Array.from(s).sort().join("+"));
      return new Set(firsts).size >= 2;
    });
    if (!branches) { noBranch++; flat.push(arc.id); }
  }
}

console.log(`Stories: ${ALL_ARCS.length} · cut-scene moments tagged: ${total}`);
console.log(`Stories with fewer than 2 cut scenes: ${under2}${under.length ? ` (${under.slice(0, 12).join(", ")})` : ""}`);
console.log(`Stories with choices but no decision that branches into different cut scenes: ${noBranch} of ${withChoices}${flat.length ? ` (${flat.slice(0, 12).join(", ")})` : ""}`);
const quarter = Math.ceil(ALL_ARCS.length / 4);
console.log(`Stories with a standalone cut-scene beat (no talk): ${standalone} (${standaloneBeats} beats; need at least ${quarter}, 1 in 4)`);
console.log(`Unknown cut-scene ids: ${unknown.length}${unknown.length ? `\n  ${unknown.slice(0, 20).join("\n  ")}` : ""}`);
console.log("Uses per cut scene (beats, replies and outcomes; an ending's \"if\" variants each count):");
for (const s of STORY_SCENES_INFO) console.log(`  ${String(uses.get(s.id)).padStart(4)}  ${s.id.padEnd(24)} ${s.size === "big" ? "(big) " : ""}${s.name}`);
if (under2 || noBranch || unknown.length || standalone < quarter) process.exit(1);
