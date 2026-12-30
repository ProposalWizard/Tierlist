import { makeInitialCareer, advanceSeason, contractRunOut } from "../../lib/star/careerFlow";
import { mustMove, forcedMoveOffers } from "../../lib/star/relegationOffers";
import { windowInterest, allInterested, markWalkedAway } from "../../lib/star/transferInterest";
import { acceptOffer } from "../../lib/star/transfers";
import { NATIONAL_LEAGUE_SOUTH_CLUBS, NATIONAL_LEAGUE_NORTH_CLUBS } from "../../lib/star/clubs";
import type { CareerState, StarPlayer } from "../../lib/star/types";

/**
 * A CONTRACT THAT RUNS OUT ALWAYS LEADS SOMEWHERE (Everything Left Q11), and a
 * club up from the level below says Promoted, not "Finished 24th" (Y3).
 *
 * It used to be a dead end: "Not interested in renegotiating right now. Back",
 * then another season on 0 seasons left, then -1.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const you = NATIONAL_LEAGUE_SOUTH_CLUBS[8];
const player = { firstName: "Test", lastName: "Player", age: 20, skinTone: "light", club: you, clubBadge: null, position: "ST", nationality: "England", startYear: 2026 } as StarPlayer;

/** The end of a season: `rating` every week, finishing 9th (or `place`). */
function seasonEnd(season: number, star: number, rating: number, goals: number, seasonsLeft: number, place = 9): CareerState {
  const c = makeInitialCareer(player, [...NATIONAL_LEAGUE_SOUTH_CLUBS], "national_league_south");
  const order = c.league.map(t => t.name).filter(n => n !== you);
  order.splice(place - 1, 0, you);
  return {
    ...c, season, starRating: star, form: Array(5).fill(rating),
    contract: { ...c.contract, seasonsRemaining: seasonsLeft },
    seasonStats: { ...c.seasonStats, appearances: 30, goals, totalRating: 30 * rating, ratingCount: 30 },
    league: c.league.map(t => ({ ...t, played: 46, points: (24 - order.indexOf(t.name)) * 4, won: 24 - order.indexOf(t.name) })),
  };
}

// Who is let go: only a deal in its last season that the club won't renew.
check(contractRunOut(seasonEnd(2, 2.2, 6.2, 2, 1)), "a poor player on his last season is let go");
check(!contractRunOut(seasonEnd(2, 2.2, 6.2, 2, 2)), "…not with a season left");
check(!contractRunOut(seasonEnd(2, 3.2, 6.2, 2, 1)), "…not a 3-star player");
check(!contractRunOut(seasonEnd(2, 2.2, 7.8, 20, 1)), "…not one in form");
check(!contractRunOut({ ...seasonEnd(2, 2.2, 6.2, 2, 1), placement: { kind: "youth" } as CareerState["placement"] }), "…never on a youth spell");
check(mustMove(seasonEnd(2, 2.2, 6.2, 2, 1)) === "contract", "his reason is the contract");
check(mustMove(seasonEnd(2, 2.2, 6.2, 2, 1, 22)) === "relegated", "bottom four: the reason is relegation");
check(mustMove(seasonEnd(2, 3.5, 7.8, 20, 3)) === null, "a wanted player may stay");

// Always a next club, even with nobody in the window or when they all walked away.
let empty = 0;
for (let s = 1; s <= 20; s++) {
  let c = seasonEnd(s, 2, 6, 1, 1);
  if (allInterested(windowInterest(c, "summer")).length === 0) empty++;
  const first = forcedMoveOffers(c);
  for (const o of [...allInterested(windowInterest(c, "summer")), ...first]) c = markWalkedAway(c, "summer", o.club);
  check(allInterested(windowInterest(c, "summer")).length === 0, `season ${s}: every club has walked away`);
  const offers = forcedMoveOffers(c);
  check(offers.length > 0 && offers.every(o => o.club !== you), `season ${s}: there is still a club to join`);
  check(offers.every(o => !/relegat/i.test(o.pitch)), `season ${s}: nobody talks about a relegation that did not happen`);
  // …and the season after is a real one there, with a deal still running.
  const next = advanceSeason(acceptOffer(c, offers[0]), false, true).career;
  check(next.player.club === offers[0].club && next.fixtures.length > 0, `season ${s}: he plays on at the new club`);
  check(next.contract.seasonsRemaining === offers[0].seasons, `season ${s}: signed for ${offers[0].seasons}, starts with ${next.contract.seasonsRemaining}`);
  check(advanceSeason(next, false).career.contract.seasonsRemaining === offers[0].seasons - 1, `season ${s}: then one goes a season`);
}
check(empty > 0, "the case is real: some summers no club wants him");

// Staying still uses a season up.
check(advanceSeason(seasonEnd(2, 3.5, 7.8, 20, 3), false).career.contract.seasonsRemaining === 2, "staying uses one season of the deal");

// Y3: clubs up from Step 3 are Promoted, and no two clubs in a league share a finish.
{
  const c = seasonEnd(3, 3.4, 7.6, 25, 2);
  const before = new Set<string>([...NATIONAL_LEAGUE_SOUTH_CLUBS, ...NATIONAL_LEAGUE_NORTH_CLUBS]);
  const all = allInterested(windowInterest(c, "summer", { step3Promoted: true }));
  const up = all.filter(x => x.division.startsWith("national_league_") && !before.has(x.club) && x.moved !== "relegated");
  check(up.length > 0 && up.every(x => x.moved === "promoted"), `clubs up from the level below say Promoted (${up.map(x => `${x.club}: ${x.moved}`).join(", ")})`);
  const seen = new Map<string, string>();
  for (const x of all.filter(y => !y.moved)) {
    const key = `${x.division} ${x.position}`;
    check(!seen.has(key), `${x.club} and ${seen.get(key)} both finished ${x.position} in ${x.division}`);
    seen.set(key, x.club);
  }
}

if (problems.length) { console.error(`contractRunsOut: ${problems.length} problem(s)\n  ✗ ${problems.join("\n  ✗ ")}`); process.exit(1); }
console.log(`contractRunsOut: ok (no club wanted him in ${empty} of 20 summers; he always had one to join)`);
