import { readFileSync } from "node:fs";
import { makeInitialCareer, advanceSeason } from "../../lib/star/careerFlow";
import { leagueRecordsFrom, MIN_REAL } from "../../lib/star/leagueRecords";
import { leagueBestKey } from "../../lib/star/records";
import { linesFromFile } from "../../lib/star/world/realHistory";
import type { CareerDivision } from "../../lib/star/calendar";
import * as C from "../../lib/star/clubs";
import type { CareerState, StarPlayer } from "../../lib/star/types";

/** EVERY LEAGUE'S OWN RECORDS (V25): the holder is always a line in our sourced files or a season this career played. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const LEAGUES: [CareerDivision, readonly string[], string][] = [
  ["championship", C.CHAMPIONSHIP_CLUBS, "championship"], ["league_one", C.LEAGUE_ONE_CLUBS, "league-one"], ["league_two", C.LEAGUE_TWO_CLUBS, "league-two"],
  ["national_league", C.NATIONAL_LEAGUE_CLUBS, "national-league"], ["national_league_north", C.NATIONAL_LEAGUE_NORTH_CLUBS, "national-league-north"], ["national_league_south", C.NATIONAL_LEAGUE_SOUTH_CLUBS, "national-league-south"],
];
const start = (division: CareerDivision, clubs: readonly string[]): CareerState =>
  makeInitialCareer({ firstName: "Test", lastName: "Player", age: 18, skinTone: "light", club: clubs[3], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer, [...clubs], division);
for (const [division, clubs, slug] of LEAGUES) {
  const real = linesFromFile(JSON.parse(readFileSync(new URL(`../../data/competition-history/${slug}.json`, import.meta.url), "utf8")).seasons);
  const c = start(division, clubs), [goals, assists] = leagueRecordsFrom(c, real);
  for (const [r, field] of [[goals, "scorers"], [assists, "assisters"]] as const) {
    const rows = real.filter((l) => l[field]?.length);
    if (rows.length < MIN_REAL) { check(r.holder === null, `${division} ${r.id}: ${rows.length} real seasons are not a record`); continue; }
    const max = Math.max(...rows.flatMap((l) => l[field]!.map((x) => x.n)));
    check(r.holder?.n === max && !!rows.find((l) => l.label === r.holder!.season)?.[field]!.some((x) => x.name === r.holder!.name && x.n === max), `${division} ${r.id}: the holder is the best line in the file`);
    console.log(`  ${division} ${r.id}: ${r.holder?.n}, ${r.holder?.name}, ${r.holder?.season}`);
  }
  // A season of this career takes over only when it is higher.
  const played: CareerState = { ...c, season: 2, compHistory: [{ season: 1, comp: { championship: "Championship", league_one: "League One", league_two: "League Two", national_league: "National League", national_league_north: "National League North", national_league_south: "National League South", premier: "Premier League" }[division], winner: "X", scorers: [{ name: "A Rival", club: "Y", n: 99 }], assisters: [{ name: "B Rival", club: "Y", n: 3 }] }] };
  const after = leagueRecordsFrom(played, real);
  check(after[0].holder?.name === "A Rival" && after[0].holder.season === "2026-27", `${division}: a career season takes the record`);
  check((after[1].holder?.n ?? 0) >= 3, `${division}: there is an assist record after one season`);
  const mine = advanceSeason({ ...c, leagueSeasonStats: { goals: 70, assists: 1, appearances: 40 } as CareerState["leagueSeasonStats"] }, false).career;
  check(mine.personalBests?.[leagueBestKey(division, "goals")] === 70, `${division}: your best season is kept (${mine.personalBests?.[leagueBestKey(division, "goals")]})`);
}
if (problems.length) { console.error(`FAIL leagueRecords\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("PASS leagueRecords");
