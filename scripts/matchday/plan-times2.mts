/**
 * v2 film times of each goal (lib/star/goalRecreate/v2cuts.ts): each take's length and when
 * the assist, the strike and the goal land, in film seconds, plus the main take's camera cuts.
 *   npx tsx scripts/matchday/plan-times2.mts goals.json > times2.json
 */
import fs from "node:fs";
import { planGoal } from "../../lib/star/goalRecreate/plan";
import { cutsOf, SLOW2 } from "../../lib/star/goalRecreate/v2cuts";

const m = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const r3 = (x: number) => +x.toFixed(3);
const out = m.goals.map((g: any, i: number) => {
  const p = planGoal(g, { seed: 1 });
  const has = p.actors.some((a) => a.id === "assist");
  const C = cutsOf(p, has);
  const fm = (t: number) => r3(t - C.filmStart), fr = (t: number) => r3((t - C.replayFrom) / SLOW2);
  return {
    i,
    main: { dur: fm(C.end), assist: has ? fm(1.4) : null, contact: fm(p.tContact), goal: fm(p.tGoal), pro: fm(C.toPro), line: fm(C.toLine), hero: fm(C.toHero) },
    replay: { dur: fr(C.replayTo), contact: fr(p.tContact), goal: fr(p.tGoal) },
  };
});
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
