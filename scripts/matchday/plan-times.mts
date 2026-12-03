/**
 * The film times of each goal's recreation (lib/star/goalRecreate/plan.ts), for the
 * edit: how long each take runs, and when the strike, the goal and the assist land.
 *   npx tsx scripts/matchday/plan-times.mts goals.json > times.json
 */
import fs from "node:fs";
import { planGoal } from "../../lib/star/goalRecreate/plan";

const m = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const SLOW = 0.5;
const out = m.goals.map((g: any, i: number) => {
  const p = planGoal(g, { seed: 1 });
  const netIn = (t: number) => t; // the ball crosses the line at tGoal; the net bulges a beat later
  const assistT = p.actors.some((a) => a.id === "assist") ? 1.4 : null;
  return {
    i,
    main: { dur: +(p.duration - p.start).toFixed(3), contact: +(p.tContact - p.start).toFixed(3), goal: +(netIn(p.tGoal) - p.start).toFixed(3), assist: assistT === null ? null : +(assistT - p.start).toFixed(3) },
    replay: { dur: +((p.replay[1] - p.replay[0]) / SLOW).toFixed(3), contact: +((p.tContact - p.replay[0]) / SLOW).toFixed(3), goal: +((p.tGoal - p.replay[0]) / SLOW).toFixed(3) },
    notes: p.notes,
  };
});
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
