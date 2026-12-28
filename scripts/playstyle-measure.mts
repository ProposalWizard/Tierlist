/**
 * PLAYSTYLES, MEASURED (card M64, Dec 2026). Whole matches on Defend, Balanced
 * and Attack, against an even, a stronger and a weaker side, with your chances
 * settled by "Sim this match"'s odds. No style may be best at everything.
 *   N=3000 SKILL=65 npx tsx scripts/playstyle-measure.mts
 */
import { newMatch, stepInvolved, resolveScenario, noteServedKind, type ScenarioResult } from "../lib/star/hiddenMatch";
import { matchInputsFor, simpleMatchSpec } from "../lib/star/matchInputs";
import { simOdds, SIM_RUN_CLEARED } from "../lib/star/simMatch";
import { playableKind, withoutSwitchedOff } from "../lib/star/switchedOffKinds";
import { mulberry32 } from "../lib/star/season";
import type { Playstyle } from "../lib/star/types";

const N = Number(process.env.N ?? 3000), SKILL = Number(process.env.SKILL ?? 65), POS = process.env.POS ?? "ST";
const NEAR = new Set(["one_on_one", "tight_angle", "cutback", "byline_cross", "header", "volley"]);

export interface StyleRow { pts: number; gf: number; ga: number; yours: number; assists: number; chances: number; near: number; win: number }
export function measureStyle(ps: Playstyle, us: number, them: number, home: boolean | undefined, n = N, skill = SKILL, pos = POS): StyleRow {
  const r: StyleRow = { pts: 0, gf: 0, ga: 0, yours: 0, assists: 0, chances: 0, near: 0, win: 0 };
  const spec = simpleMatchSpec({ teamStrength: us, oppStrength: them, home, skill, position: pos });
  const inputs = matchInputsFor({ ...spec, context: { playstyle: ps, teamRelationship: 60, fanRelationship: 50, skills: { pace: skill, power: skill, technique: skill, vision: skill } } });
  const sk = { power: skill, technique: skill, vision: skill, pace: skill };
  for (let i = 0; i < n; i++) {
    const rng = mulberry32(i * 7919 + 11);
    const st = newMatch(rng);
    while (st.minute < 93) {
      const { request } = stepInvolved(st, inputs, rng, 93);
      if (!request) continue;
      r.chances++;
      let out: ScenarioResult;
      if (request.dribble) out = rng() < SIM_RUN_CLEARED ? "delivered" : "lost";
      else {
        const list = withoutSwitchedOff(request.kinds);
        const kind = playableKind(list[Math.floor(rng() * list.length)] ?? request.kinds[0], rng);
        noteServedKind(st, kind);
        if (NEAR.has(kind)) r.near++;
        const o = simOdds(kind, sk, them);
        if (o.shot) { const u = rng(); if (u < o.goal) { r.yours++; out = "goal"; } else if (u < o.goal + o.assist) { r.assists++; out = "goal"; } else out = "saved"; }
        else if (rng() >= o.find) out = "lost";
        else if (o.score > 0) { if (rng() < o.score) { r.assists++; out = "goal"; } else out = "saved"; }
        else out = "delivered";
      }
      resolveScenario(st, out);
    }
    r.gf += st.userScore; r.ga += st.oppScore;
    if (st.userScore > st.oppScore) { r.pts += 3; r.win++; } else if (st.userScore === st.oppScore) r.pts += 1;
  }
  (Object.keys(r) as (keyof StyleRow)[]).forEach((k) => { r[k] /= n; });
  return r;
}

if (process.argv[1]?.endsWith("playstyle-measure.mts")) {
  for (const [label, us, them, home] of [["even, neutral", 75, 75, undefined], ["stronger by 14, home", 84, 70, true], ["weaker by 14, away", 70, 84, false], ["weaker by 25, away", 62, 87, false]] as const) {
    console.log(`\n${label}`);
    for (const ps of ["defensive", "balanced", "attacking"] as Playstyle[]) {
      const r = measureStyle(ps, us, them, home);
      console.log(`  ${ps.padEnd(9)} points ${r.pts.toFixed(2)} win ${(r.win * 100).toFixed(0)}% · for ${r.gf.toFixed(2)} against ${r.ga.toFixed(2)} · you: chances ${r.chances.toFixed(2)} near goal ${r.near.toFixed(2)} goals ${r.yours.toFixed(2)} assists ${r.assists.toFixed(2)}`);
    }
  }
}
