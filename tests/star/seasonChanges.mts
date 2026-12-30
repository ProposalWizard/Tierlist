import { makeInitialCareer, advanceSeason } from "../../lib/star/careerFlow";
import { seasonChanges } from "../../lib/star/seasonChanges";
import { divisionOf, type CareerDivision } from "../../lib/star/calendar";
import { computeSeasonAwardStats } from "../../lib/star/seasonAwards";
import * as C from "../../lib/star/clubs";
import type { CareerState, StarPlayer } from "../../lib/star/types";

/** THE UP AND DOWN CARD (P14, Q10): what it says before the season rolls over is what the rollover then does. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const LEAGUES: [CareerDivision, readonly string[], number, number][] = [
  // league, clubs, how many go up (into it, for the Premier League), how many go down
  ["premier", C.PREMIER_LEAGUE_CLUBS, 3, 3], ["championship", C.CHAMPIONSHIP_CLUBS, 3, 3], ["league_one", C.LEAGUE_ONE_CLUBS, 3, 4],
  ["league_two", C.LEAGUE_TWO_CLUBS, 4, 2], ["national_league", C.NATIONAL_LEAGUE_CLUBS, 2, 4], ["national_league_north", C.NATIONAL_LEAGUE_NORTH_CLUBS, 2, 4],
];
function at(division: CareerDivision, clubs: readonly string[], place: number, age = 22): CareerState {
  const you = clubs[7], order = clubs.filter((c) => c !== you); order.splice(place - 1, 0, you);
  const c = makeInitialCareer({ firstName: "Test", lastName: "Player", age, skinTone: "light", club: you, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer, [...clubs], division);
  const done: CareerState = {
    ...c, starRating: 4, form: [8, 8, 8, 8, 8], contract: { ...c.contract, wage: 1000, goalBonus: 100, assistBonus: 70, seasonsRemaining: 3, loyaltyBonus: 500 },
    fixtures: c.fixtures.map((f) => ({ ...f, played: true })),
    league: c.league.map((t) => ({ ...t, played: 46, points: (clubs.length - order.indexOf(t.name)) * 4, won: clubs.length - order.indexOf(t.name) })),
  };
  return { ...done, lastSeasonAwardStats: computeSeasonAwardStats(done) };
}
for (const [division, clubs, up, down] of LEAGUES) for (const place of [1, 12, clubs.length]) {
  if (division === "national_league_north" && place === clubs.length) continue; // he has to leave: below
  const c = at(division, clubs, place), what = `${division} ${place}th`, ch = seasonChanges(c), next = advanceSeason(c, false).career;
  if (!ch) { check(false, `${what}: a card`); continue; }
  check(ch.up?.clubs.length === up && ch.down?.clubs.length === down, `${what}: ${up} up, ${down} down (${ch.up?.clubs.length}, ${ch.down?.clubs.length})`);
  const row = (l: string) => ch.yours.find((y) => y.label === l);
  check((row("Wage a week")?.to ?? c.contract.wage) === next.contract.wage, `${what}: the wage is the one he gets`);
  check(!!row("League") === (divisionOf(next) !== divisionOf(c)), `${what}: the league row only when it changes`);
  check(row("Seasons on your contract")?.to === next.contract.seasonsRemaining && row("Age")?.to === 23, `${what}: contract and age`);
  check(row("Paid to you this summer")?.to === next.money - c.money, `${what}: the loyalty money`);
  check(!row("Pace"), `${what}: a young man's legs do not change`);
}
check(seasonChanges(at("league_one", C.LEAGUE_ONE_CLUBS, 24))?.yours.find((y) => y.label === "Wage a week")?.to === 750, "down: the wage falls a quarter, and the card says so");
check(!!seasonChanges(at("premier", C.PREMIER_LEAGUE_CLUBS, 8, 33))?.yours.find((y) => y.label === "Pace"), "at 34 his pace falls, and the card says so");
const out = seasonChanges(at("national_league_north", C.NATIONAL_LEAGUE_NORTH_CLUBS, 24))!;
check(out.ifYouStay === null && out.yours.every((y) => y.label !== "Wage a week" && y.label !== "League"), "he has to leave: no promise about a wage there");
check(seasonChanges({ ...at("premier", C.PREMIER_LEAGUE_CLUBS, 8), season: 9 }) === null, "an old save that had already rolled over: no card");
if (problems.length) { console.error(`FAIL seasonChanges\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("PASS seasonChanges: the card says what the rollover does, in every league");
