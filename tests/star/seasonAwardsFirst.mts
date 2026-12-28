import { makeInitialCareer, simulateMissedFixture, advanceSeason, awardLeagueTrophyIfWon, seasonReviewCareer, awardsBeforeRollover } from "../../lib/star/careerFlow";
import { computeSeasonAwardStats } from "../../lib/star/seasonAwards";
import * as C from "../../lib/star/clubs";
import { nextFixtureFor } from "../../lib/star/competitions";
import { acceptOffer } from "../../lib/star/transfers";
import type { CareerState, StarPlayer, TransferOffer } from "../../lib/star/types";

/**
 * SEASON AWARDS FIRST (card K3). The awards screen now opens BEFORE the
 * rollover, so what it shows (seasonReviewCareer) has to be what the rollover
 * then writes: the same winner of every trophy and the same final tables,
 * whether you stay or sign for another club in between.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const player = (club: string): StarPlayer => ({
  firstName: "Test", lastName: "Er", position: "ST", club, nationality: "England", age: 20, startYear: 2026,
} as unknown as StarPlayer);

for (const [division, clubs, up] of [
  ["premier", C.PREMIER_LEAGUE_CLUBS, C.PREMIER_LEAGUE_CLUBS],
  ["championship", C.CHAMPIONSHIP_CLUBS, C.PREMIER_LEAGUE_CLUBS],
  ["national_league_north", C.NATIONAL_LEAGUE_NORTH_CLUBS, C.LEAGUE_TWO_CLUBS],
] as const) {
  const club = clubs[0], to = up[5];
  let c: CareerState = makeInitialCareer(player(club), [...clubs], division as never);
  for (let i = 0; i < 90; i++) {
    const f = nextFixtureFor(c);
    if (!f) break;
    c = simulateMissedFixture(c, f).career;
  }
  c = awardLeagueTrophyIfWon(c).career;
  c = { ...c, lastSeasonAwardStats: computeSeasonAwardStats(c), seasonRecords: [{ label: "A record", unlocked: "x" }] } as CareerState;
  check(awardsBeforeRollover(c), `${club}: the finished season's awards come before the rollover`);

  const before = JSON.stringify(c);
  const shown = seasonReviewCareer(c);
  check(JSON.stringify(c) === before, `${club}: looking at the awards changes nothing in the career`);
  check(!!shown.lastSeasonWinners?.league && !!shown.lastSeasonWinners?.faCup && !!shown.lastSeasonWinners?.championsLeague, `${club}: the winners are known before the window`);
  check(shown.lastWorld?.season === c.season && (shown.lastWorld?.tables.length ?? 0) >= 6, `${club}: every league's table is there`);
  check(shown.lastSeasonRecords?.length === 1, `${club}: this season's records are listed`);

  const stayed = advanceSeason(c, false).career;
  check(!awardsBeforeRollover(stayed), `${club}: after the rollover the awards are the old season's`);
  const same = (after: CareerState, how: string) => {
    for (const k of new Set([...Object.keys(shown.lastSeasonWinners!), ...Object.keys(after.lastSeasonWinners!)]) as Set<keyof NonNullable<CareerState["lastSeasonWinners"]>>) {
      const a = JSON.stringify(shown.lastSeasonWinners![k]), b = JSON.stringify(after.lastSeasonWinners![k]);
      check(a === b, `${club}, ${how}: ${k} shown as ${a}, then ${b}`);
    }
    for (const t of shown.lastWorld!.tables) {
      const u = after.lastWorld!.tables.find(x => x.name === t.name);
      check(u?.rows.map(r => r.name).join() === t.rows.map(r => r.name).join(), `${club}, ${how}: ${t.name}'s final table is the one shown`);
    }
  };
  same(stayed, "stay");
  const offer: TransferOffer = { club: to, wage: 10, goalBonus: 1, assistBonus: 1, seasons: 3, signingFee: 100 } as unknown as TransferOffer;
  same(advanceSeason(acceptOffer(c, offer), false, true).career, "move");
}

if (problems.length) { console.error(`FAIL\n  ${problems.join("\n  ")}`); process.exit(1); }
console.log("PASS — the season awards shown first are the ones the rollover writes, staying or moving");
