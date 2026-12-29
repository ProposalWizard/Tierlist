/**
 * One club, one strength (lib/star/opponentStrength.ts, 28 Dec 2026): season 1, the same careers
 * twice, with the same dice. BEFORE: cup and European games keep the numbers made before the real squads arrived. AFTER: the league
 * table's. Prints the strengths that were wrong, then the games and wins.
 *   npx tsx scripts/soak/measureOpponents.mts [careers a club, 30]
 */
import "./robotCareer.mts"; // reads .env.local and serves the real squads
import { creditMatchResult, makeInitialCareer } from "../../lib/star/careerFlow";
import * as C from "../../lib/star/clubs";
import { nextFixtureFor } from "../../lib/star/competitions";
import { selectionFor } from "../../lib/star/selection";
import { setPieceDuties } from "../../lib/star/setPieces";
import { simulateOwnMatch } from "../../lib/star/simMatch";
import { fetchLeagueSquads, syncLeagueStrengthFromSquads } from "../../lib/star/leagueSquads";
import { clubStrengthNow, withLiveOpponents } from "../../lib/star/opponentStrength";
import type { CareerState, StarPlayer } from "../../lib/star/types";

const n = Number(process.argv[2] ?? 30);
const clubs = [...C.PREMIER_LEAGUE_CLUBS];
const leagueSquads = await fetchLeagueSquads(clubs), externalSquads = await fetchLeagueSquads(C.externalClubsFor(clubs));
for (const club of ["Arsenal", "Manchester City"]) {
  const tally = { before: {} as Record<string, number>, after: {} as Record<string, number> };
  let off = 0, all = 0, worst = 0;
  for (let s = 0; s < n; s++) for (const how of ["before", "after"] as const) {
    const p = { firstName: `Opp${s}`, lastName: "Watch", age: 17, skinTone: "light", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
    let c: CareerState = makeInitialCareer(p, clubs, "premier");
    c = { ...c, leagueSquads, externalSquads, league: syncLeagueStrengthFromSquads(c.league, leagueSquads, "premier") };
    if (how === "before") for (const f of c.fixtures) if (f.opponentStrength !== undefined && f.kind !== "international") { all++; const d = Math.abs(f.opponentStrength - clubStrengthNow(c, f.opponent)); if (d >= 1) off++; worst = Math.max(worst, d); }
    if (how === "after") c = withLiveOpponents(c);
    const t = tally[how];
    for (let g = 0; g < 200; g++) {
      const next = nextFixtureFor(c);
      if (!next) break;
      // (simulateMissedFixture rolls the same dice for every career, so he plays them all: a different seed each)
      const sel = { ...selectionFor(c), status: "1st Team" } as ReturnType<typeof selectionFor>;
      const r = creditMatchResult({ ...c, energy: 90 }, next, simulateOwnMatch(c, next, { selection: sel, duties: setPieceDuties(c, sel.status), seed: s * 1000 + g, skills: { power: c.skills.power, technique: c.skills.technique } })).career;
      const f = r.fixtures.find((x, i) => x.played && !c.fixtures[i]?.played);
      if (f && f.kind !== "international") { const k = f.kind === "cup" ? (f.competition ?? "cup") : f.kind === "europe" ? "Europe" : "League"; t[`${k} games`] = (t[`${k} games`] ?? 0) + 1; if ((f.home ? f.homeScore! - f.awayScore! : f.awayScore! - f.homeScore!) > 0) t[`${k} wins`] = (t[`${k} wins`] ?? 0) + 1; }
      c = r;
    }
  }
  console.log(`\n${club}, ${n} careers: ${off} of ${all} cup and European games had the wrong strength (worst by ${worst.toFixed(0)})`);
  for (const k of Array.from(new Set([...Object.keys(tally.before), ...Object.keys(tally.after)])).sort()) console.log(`  ${k.padEnd(26)} before ${((tally.before[k] ?? 0) / n).toFixed(2)}  after ${((tally.after[k] ?? 0) / n).toFixed(2)} a season`);
}
