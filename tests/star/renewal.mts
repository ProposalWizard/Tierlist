/**
 * YOUR OWN CLUB'S OFFER (lib/star/renewal.ts, Everything Left N4). A real raise when it comes to you, never less than
 * you earn, what a club of its size pays in the league it plays in, and the cards only a small extra on top.
 */
import { makeInitialCareer, checkForContractOffer, willingToRenegotiate, contractRunOut } from "../../lib/star/careerFlow";
import { openingWage, wageAfterCards, clubTopWage, canPushFor, renewalTerms, CARD_RAISE, CARD_MAX, CLUB_CAME_RAISE } from "../../lib/star/renewal";
import { offerWageFor, weeklyWageFor, goalBonusFor, assistBonusFor, PREMIER_WAGE_CAP } from "../../lib/star/economy";
import { reputation } from "../../lib/star/transfers";
import { CHAMPIONSHIP_CLUBS, LEAGUE_ONE_CLUBS, LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS, PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import type { CareerDivision, CareerState, StarPlayer } from "../../lib/star/types";

const bad: string[] = [];
const ok = (yes: boolean, what: string) => { if (!yes) bad.push(what); };
const DIVISIONS: [CareerDivision, readonly string[]][] = [["national_league", NATIONAL_LEAGUE_CLUBS], ["league_two", LEAGUE_TWO_CLUBS], ["league_one", LEAGUE_ONE_CLUBS], ["championship", CHAMPIONSHIP_CLUBS], ["premier", PREMIER_LEAGUE_CLUBS]];
const make = (division: CareerDivision, clubs: readonly string[], club: string, wage: number, stars = 3.5, form = 8): CareerState => {
  const player = { firstName: "Sam", lastName: "Carter", age: 22, skinTone: "medium", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2026 } as StarPlayer;
  const c = makeInitialCareer(player, [...clubs], division);
  return { ...c, season: 3, starRating: stars, form: [form, form, form, form, form], contractStarMilestones: [3, 4, 5],
    contract: { club, wage, goalBonus: goalBonusFor(wage), assistBonus: assistBonusFor(wage), seasonsRemaining: 2 } };
};

let seen = 0;
for (const [division, clubs] of DIVISIONS) for (const club of clubs) {
  const base = offerWageFor(club, division, 40, 0, 0);
  for (const wage of [Math.round(base / 10) || 1, base, base * 3]) for (const stars of [2.6, 3.5, 5]) {
    const c = make(division, clubs, club, wage, stars), at = `${club} (${division}) on £${wage}, ${stars} stars`;
    const top = clubTopWage(c), came = openingWage(c, true), asked = openingWage(c, false);
    seen++;
    ok(came >= wage && asked >= wage, `${at}: an offer is below what you earn (${came}, ${asked})`);
    ok(came <= top && top <= Math.max(wage, PREMIER_WAGE_CAP), `${at}: the offer ${came} is over the club's top ${top}`);
    ok(came >= Math.min(top, Math.ceil(wage * (1 + CLUB_CAME_RAISE))), `${at}: the club came to you with less than a ${CLUB_CAME_RAISE * 100}% raise (${came})`);
    ok(asked >= Math.min(top, weeklyWageFor(club, division, 0.3)), `${at}: an underpaid man is not offered the club's own pay (${asked})`);
    // The cards: up a little each time, five at most, and a wrong one is the first offer again.
    let last = came;
    for (let w = 0; w <= CARD_MAX + 3; w++) {
      const now = wageAfterCards(c, came, w, false);
      ok(now >= last && now <= top, `${at}: ${w} right guesses gave ${now} after ${last} (top ${top})`);
      ok(now <= Math.max(came, Math.round(came * (1 + CARD_RAISE * CARD_MAX))), `${at}: the cards went past five raises`);
      ok(wageAfterCards(c, came, w, true) === came, `${at}: a wrong card must be the first offer, nothing less`);
      last = now;
    }
    ok(canPushFor(c, top) === false, `${at}: nothing to push for at the club's top`);
    const t = renewalTerms(c, came);
    ok(t.goalBonus >= c.contract.goalBonus && t.assistBonus >= c.contract.assistBonus, `${at}: a bonus went down`);
    // "An improved deal" is one, or the club stays quiet.
    ok((checkForContractOffer(c) !== null) === (came > wage), `${at}: the club ${came > wage ? "should come" : "should stay quiet"}`);
  }
}
// The better you play, the more they offer.
{
  const poor = make("league_one", LEAGUE_ONE_CLUBS, "Reading FC", 50, 2.6, 6), good = { ...make("league_one", LEAGUE_ONE_CLUBS, "Reading FC", 50, 4.5, 8.5) };
  good.seasonStats = { ...good.seasonStats, goals: 22, appearances: 30 };
  ok(openingWage(good, false) > openingWage(poor, false) * 1.2, `a star season is worth more: £${openingWage(good, false)} against £${openingWage(poor, false)}`);
  ok(reputation(good) > reputation(poor), "…because the game thinks more of him");
}
// Once a season: ask, sign, and the next ask is next season.
{
  const c = make("league_two", LEAGUE_TWO_CLUBS, "Exeter City", 60), signed: CareerState = { ...c, contract: { ...c.contract, seasonsRemaining: 3, signedSeason: c.season } };
  ok(willingToRenegotiate(c), "a man in form can ask");
  ok(!willingToRenegotiate(signed), "…but not twice in a season");
  ok(willingToRenegotiate({ ...signed, season: signed.season + 1 }), "…and again next season");
  ok(!contractRunOut({ ...signed }), "signing never makes you leave on a free");
}
console.log(bad.length ? "FAIL\n  ✗ " + bad.slice(0, 12).join("\n  ✗ ") + (bad.length > 12 ? `\n  … ${bad.length} in all` : "") : `ok: ${seen} offers over ${DIVISIONS.length} leagues`);
process.exit(bad.length ? 1 : 0);
