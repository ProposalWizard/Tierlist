import { makeInitialCareer, checkForContractOffer, markContractOfferUsed, UNDERPAID } from "../../lib/star/careerFlow";
import { openingWage } from "../../lib/star/renewal";
import { PREMIER_LEAGUE_CLUBS, LEAGUE_TWO_CLUBS } from "../../lib/star/clubs";
import type { CareerState, StarPlayer } from "../../lib/star/types";

/** THE LOYAL PLAYER'S PAY (R10): his club puts it right in the season it goes up, once, and never as a habit. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const make = (clubs: readonly string[], division: "premier" | "league_two", wage: number, apps = 5): CareerState => {
  const c = makeInitialCareer({ firstName: "Test", lastName: "Player", age: 24, skinTone: "light", club: clubs[3], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer, [...clubs], division);
  return { ...c, season: 6, starRating: 2.5, form: [6.5, 6.5, 6.5, 6.5, 6.5], seasonStats: { ...c.seasonStats, appearances: apps }, contract: { ...c.contract, wage, seasonsRemaining: 3, signedSeason: 4 } };
};
const up = make(PREMIER_LEAGUE_CLUBS, "premier", 400);
check(checkForContractOffer(up) === "league", `on League One money in the Premier League: the club comes (${checkForContractOffer(up)})`);
check(openingWage(up, true) >= 400 * UNDERPAID, "and the offer is the league's money");
check(checkForContractOffer(markContractOfferUsed(up, "league")) === null, "say no and it does not come back this season");
check(checkForContractOffer({ ...up, contract: { ...up.contract, signedSeason: 6 } }) === null, "signed this season: nothing");
check(checkForContractOffer(make(PREMIER_LEAGUE_CLUBS, "premier", 400, 1)) === null, "not before he has played");
const fair = make(LEAGUE_TWO_CLUBS, "league_two", 1); const w = openingWage(fair, false);
check(checkForContractOffer(make(LEAGUE_TWO_CLUBS, "league_two", w)) === null, "paid what the league pays: the club stays quiet");
if (problems.length) { console.error(`FAIL underpaid\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("PASS underpaid");
