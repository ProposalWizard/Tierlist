import type { CareerState, Contract } from "./types";
import { divisionOf } from "./calendar";
import { reputation } from "./transfers";
import { offerWageFor, weeklyWageFor, goalBonusFor, assistBonusFor, PREMIER_WAGE_CAP } from "./economy";

/**
 * WHAT YOUR OWN CLUB OFFERS YOU (Everything Left N4, Harry's session, 25 Dec 2026).
 *
 * Before: the talks opened on the wage you already had, whoever you were and whatever league the club now played in.
 * "They want to lock you in with an improved deal" was the same money. The only raise came from guessing cards (+8%
 * each), and one wrong card cut your pay by 15%. Stay with a club from the National League to the Premier League and
 * you earned about £45 a week there, while the same club paid a new man as good as you about £6,000.
 *
 * Now the club opens with what a club of its size, in the league it plays in, pays a player as good as you are this
 * season: `offerWageFor`, the one function every other contract in the game is priced by (your stars, goals, form and
 * fame). Never less than you earn, and a real raise whenever the club came to you. The cards are a small extra on top:
 * +4% for each right guess, five at most; a wrong one takes you back to that first offer, never lower.
 */
export const CARD_RAISE = 0.04;
export const CARD_MAX = 5;
/** When the club comes to you, the offer is at least this much more than you earn. */
export const CLUB_CAME_RAISE = 0.05;
/** The most your own club pays anyone, against what it pays its star: room for a full run of cards on top. */
export const CLUB_TOP = 1 + CARD_RAISE * CARD_MAX;

/** The most this club pays anyone. A wage already over it (a move down, an old save) is kept, never cut. */
export function clubTopWage(career: CareerState): number {
  return Math.max(career.contract.wage, Math.min(PREMIER_WAGE_CAP, Math.round(weeklyWageFor(career.contract.club, divisionOf(career), 1, career) * CLUB_TOP)));
}

/** The club's first offer, a week. `clubCame`: it opened the talks, not you. */
export function openingWage(career: CareerState, clubCame: boolean): number {
  const now = career.contract.wage;
  const fair = offerWageFor(career.contract.club, divisionOf(career), reputation(career), 0, now, career);
  return Math.min(clubTopWage(career), Math.max(fair, clubCame ? Math.ceil(now * (1 + CLUB_CAME_RAISE)) : now));
}

/** The offer after some cards: `wins` right guesses, or back to the first offer after a wrong one. */
export function wageAfterCards(career: CareerState, opening: number, wins: number, wrong: boolean): number {
  if (wrong) return opening;
  return Math.max(opening, Math.min(clubTopWage(career), Math.round(opening * (1 + CARD_RAISE * Math.min(CARD_MAX, Math.max(0, wins))))));
}

/** Whether a right guess can still add anything: false once the club is at the most it can pay. */
export function canPushFor(career: CareerState, opening: number): boolean {
  return wageAfterCards(career, opening, 1, false) > opening;
}

/** You already signed a new deal with this club this season. Your club talks money once a season (it can still come to
 *  you). Without this, asking every week and pushing the cards each time climbs to the top of its pay in a month. */
export function signedThisSeason(career: CareerState): boolean {
  return career.contract.signedSeason === career.season;
}

/** The money in a new deal at this wage. Bonuses follow the wage and never go down. */
export function renewalTerms(career: CareerState, wage: number): Pick<Contract, "wage" | "goalBonus" | "assistBonus"> {
  return { wage, goalBonus: Math.max(career.contract.goalBonus, goalBonusFor(wage)), assistBonus: Math.max(career.contract.assistBonus, assistBonusFor(wage)) };
}
