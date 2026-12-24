import { makeInitialCareer, creditMatchResult, simulateMissedFixture, resolveSeasonWinners } from "../../lib/star/careerFlow";
import { finaliseMatch } from "../../lib/star/matchStats";
import { nextFixtureFor } from "../../lib/star/competitions";
import { mulberry32 } from "../../lib/star/season";
import { NATIONAL_LEAGUE_SOUTH_CLUBS, LEAGUE_TWO_CLUBS, PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import type { CareerState, StarPlayer } from "../../lib/star/types";
import type { CareerDivision } from "../../lib/star/calendar";

/**
 * EVERY DOMESTIC CUP HAS ITS WINNER ONCE YOUR SEASON IS OVER (Everything Left Y2).
 * The FA Cup final is after the last league match, so the League page kept a
 * final with no score while Season Awards named the winner.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const CASES: [CareerDivision, readonly string[]][] = [
  ["national_league_south", NATIONAL_LEAGUE_SOUTH_CLUBS], ["league_two", LEAGUE_TWO_CLUBS], ["premier", PREMIER_LEAGUE_CLUBS],
];
for (const [division, clubs] of CASES) for (const missLast of [false, true]) {
  const player = { firstName: "Test", lastName: "Player", age: 20, skinTone: "light", club: clubs[4], clubBadge: null, position: "ST", nationality: "England", startYear: 2026 } as StarPlayer;
  let c: CareerState = makeInitialCareer(player, [...clubs], division);
  const rng = mulberry32(11);
  let pending = 0;
  for (let i = 0; i < 150; i++) {
    const f = nextFixtureFor(c);
    if (!f) break;
    if (c.cupState?.some(s => !s.winner)) pending++;
    const left = c.fixtures.filter(x => !x.played).length;
    if (missLast && left === 1) { c = simulateMissedFixture(c, f, mulberry32(3)).career; continue; }
    const [us, them] = rng() < 0.4 ? [2, 0] : [0, 1];
    c = creditMatchResult(c, f, finaliseMatch(5, us ? 1 : 0, 0, 20, 90, us, them, c, [], null, [], f)).career;
  }
  const name = `${division}${missLast ? ", last match missed" : ""}`;
  check(!nextFixtureFor(c) && pending > 10, `${name}: a full season was played`);
  for (const s of c.cupState ?? []) {
    const final = s.rounds[s.rounds.length - 1];
    check(!!s.winner, `${name}: the ${s.competition} has a winner in the save`);
    check(final.ties.length === 1 && final.ties[0].hs !== undefined, `${name}: the ${s.competition} final has a score`);
  }
  const awards = resolveSeasonWinners(c);
  const of = (n: string) => c.cupState?.find(s => s.competition === n)?.winner;
  check(awards.faCup === of("FA Cup") && (!of("League Cup") || awards.leagueCup === of("League Cup")), `${name}: Season Awards names the same winners`);
}
if (problems.length) { console.error(`cupFinalPlayed: ${problems.length} problem(s)\n  ✗ ${problems.join("\n  ✗ ")}`); process.exit(1); }
console.log("cupFinalPlayed: ok");
