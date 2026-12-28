/**
 * SKILL COUNTS IN "SIM THIS MATCH" (card L5): about 0.25 goals a match at skill
 * 30, 0.5 at 60, 0.75 at 80 and 1.0 at 99, a striker at home to Man City.
 */
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { simulateOwnMatch, simOdds } from "../../lib/star/simMatch";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { inventedSquadFor } from "../../lib/star/leagueSquads";
import type { CareerState, StarPlayer } from "../../lib/star/types";
import type { ScenarioKind } from "../../lib/star/canvasEngine";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) problems.push(what); };
const N = Number(process.env.N ?? 800);
const base = makeInitialCareer({ firstName: "Test", lastName: "Player", age: 22, skinTone: "light", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer, [...PREMIER_LEAGUE_CLUBS]);
const f = base.fixtures.find((x) => x.home && x.opponent === "Manchester City")!;
const leagueSquads = PREMIER_LEAGUE_CLUBS.map((c) => inventedSquadFor(c));
for (const [s, want] of [[30, 0.25], [60, 0.5], [80, 0.75], [99, 1.0]] as const) {
  const c = { ...base, energy: 100, leagueSquads, skills: { ...base.skills, power: s, technique: s, vision: s, pace: s } } as CareerState;
  let g = 0, r = 0;
  for (let i = 0; i < N; i++) { const m = simulateOwnMatch(c, f, { selection: { status: "1st Team", onAt: 0 }, seed: i * 977 + 13 }); g += m.goals; r += m.rating; }
  check(Math.abs(g / N - want) < 0.1, `skill ${s}: ${(g / N).toFixed(2)} goals a match (wanted ${want}), rating ${(r / N).toFixed(2)}`);
}
const at = (k: ScenarioKind, s: number) => simOdds(k, { power: s, technique: s, vision: s, pace: s });
for (const k of ["one_on_one", "tight_angle", "long_range", "free_kick", "penalty"] as ScenarioKind[]) {
  const rates = [10, 30, 50, 70, 99].map((s) => { const o = at(k, s); return o.shot ? o.goal : 0; });
  check(rates.every((x, i) => i === 0 || x >= rates[i - 1]) && rates[4] <= 0.99, `${k}: better players score more (${rates.map((x) => `${Math.round(x * 100)}%`).join(", ")})`);
}
if (problems.length) { console.log(`${problems.length} problem(s)`); process.exit(1); }
console.log("sim skill: all good");
