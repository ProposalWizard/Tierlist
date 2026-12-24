/**
 * Everything Left R2 and P1: a Premier League career you watch from the stands for 10 seasons.
 * Prints the best 20 players at the clubs the career holds (your league + the foreign clubs) at the
 * start and after 10 seasons, and every season's Premier League table (top 6, bottom 3).
 *   npx tsx scripts/soak/measureWorld.mts [seed] [seasons]
 */
import "./robotCareer.mts"; // reads .env.local and serves the real squads
import { makeInitialCareer, advanceSeason, simulateMissedFixture, awardLeagueTrophyIfWon } from "../../lib/star/careerFlow";
import * as C from "../../lib/star/clubs";
import { nextFixtureFor } from "../../lib/star/competitions";
import { fetchLeagueSquads, syncLeagueStrengthFromSquads } from "../../lib/star/leagueSquads";
import { ageFetchedForCareer } from "../../lib/star/worldAgeing";
import { sortLeague } from "../../lib/star/season";
import { divisionOf } from "../../lib/star/calendar";
import type { CareerState, StarPlayer } from "../../lib/star/types";

const [seed = "1", seasons = "10"] = process.argv.slice(2);
const p = { firstName: `World${seed}`, lastName: "Watch", age: 17, skinTone: "light", club: C.PREMIER_LEAGUE_CLUBS[Number(seed) % 20], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
let c: CareerState = makeInitialCareer(p, [...C.PREMIER_LEAGUE_CLUBS], "premier");
const clubs = c.league.map((t) => t.name);
c = { ...c, leagueSquads: await fetchLeagueSquads(clubs), externalSquads: await fetchLeagueSquads(C.externalClubsFor(clubs)) };
c = { ...c, league: syncLeagueStrengthFromSquads(c.league, c.leagueSquads!, "premier") };

function top20(c: CareerState, when: string) {
  const all = [...(c.leagueSquads ?? []), ...(c.externalSquads ?? [])].flatMap((s) => s.players.map((x) => ({ ...x, club: s.club })));
  const best = all.sort((a, b) => b.overall - a.overall).slice(0, 20);
  const age = best.map((x) => (x as { age?: number }).age).filter((a): a is number => a !== undefined);
  console.log(`\n${when}: ${all.length} players, top 20 average ${(best.reduce((s, x) => s + x.overall, 0) / 20).toFixed(1)}, top 100 average ${(all.slice(0, 100).reduce((s, x) => s + x.overall, 0) / 100).toFixed(1)}, players 85+ ${all.filter((x) => x.overall >= 85).length}${age.length ? `, top 20 average age ${(age.reduce((s, a) => s + a, 0) / age.length).toFixed(1)}` : ""}`);
  console.log(best.map((x) => `${x.name} ${x.overall}${(x as { age?: number }).age ? ` (${(x as { age?: number }).age})` : ""} ${x.club}`).join("; "));
}
top20(c, "Start");
for (let s = 1; s <= Number(seasons); s++) {
  for (let g = 0; g < 200; g++) {
    const next = nextFixtureFor(c);
    if (!next) break;
    c = simulateMissedFixture(c, next).career;
  }
  c = awardLeagueTrophyIfWon(c).career;
  const t = sortLeague(c.league);
  console.log(`TABLE s${s} ${divisionOf(c)} | top: ${t.slice(0, 6).map((x) => `${x.name} ${x.points}`).join(", ")} | bottom: ${t.slice(-3).map((x) => `${x.name} ${x.points}`).join(", ")}`);
  c = advanceSeason(c, false).career;
  const have = new Set((c.leagueSquads ?? []).map((x) => x.club));
  const missing = c.league.map((x) => x.name).filter((n) => !have.has(n));
  if (missing.length) c = { ...c, leagueSquads: [...(c.leagueSquads ?? []), ...ageFetchedForCareer(c, await fetchLeagueSquads(missing))] };
}
top20(c, `After ${seasons} seasons`);
