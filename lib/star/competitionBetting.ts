import type { SeasonWinners } from "./careerFlow";
import type { CareerState } from "./types";
import { tieWinner, type CupState } from "./cups";
import { anyClubRating, worldOf } from "./world";
import { calendarMonthOf, divisionOf } from "./calendar";
import { getTuning } from "./tuningStore";
import { MONEY_SIGN } from "./money";

/**
 * THE CASINO'S BOOK — BETTING ON WHO WINS THE ACTUAL COMPETITIONS.
 *
 * Requested directly: "you could bet on the winner of any competition, and
 * it would provide good odds as well based upon the team ratings for each
 * team." Not an invented mini-game — the same five competitions
 * `resolveSeasonWinners` (careerFlow.ts) already resolves every season,
 * using the same real club strengths the league table and the European
 * pools already carry. This file is the odds and the settlement; nothing
 * here decides who actually wins anything — that stays entirely
 * `resolveSeasonWinners`'s job, so a bet always settles against the exact
 * same result the trophy cabinet and the Ballon d'Or race already agree on.
 *
 * Pure, no React, no CareerState mutation — same split every other engine
 * module in this codebase keeps (dribble.ts, leagueTransfers.ts): the caller
 * reads/writes `career.competitionBets`/`career.money`, this only computes.
 */

/**
 * Betting is only open early in the season — reported directly: without a
 * cutoff, a bet placed on the last day of the season (once the title is
 * already effectively decided) is a free win, not a real bet. Gated on the
 * summer transfer window closing rather than a fixed matchweek count,
 * matching the same real calendar boundary `careerFlow.ts`'s own deadline-
 * day event fires on — `transferWindowFor` treats August and September as
 * "summer," closing the moment October arrives (see calendar.ts's own
 * note), so this closes betting at exactly that same boundary. Read
 * straight off the live calendar rather than `career.lastTransferWindowKey`
 * because season 1's own summer window is deliberately never run at all
 * (the hand-curated starting rosters aren't immediately overwritten — see
 * `runDueTransferWindow`'s own note), which would otherwise leave season 1
 * with no real "window closed" signal to key off.
 */
export function canPlaceCompetitionBet(career: CareerState): boolean {
  const month = calendarMonthOf(career.player.startYear, career.season, career.week, divisionOf(career));
  return month === 7 || month === 8; // August and September (0 = January); it was `< 7`, open January to May instead
}

/** A footballer may not bet on his own club (30 Dec 2026): the book shows it, but it takes no money. */
export const isOwnClub = (career: CareerState, club: string): boolean => club === career.player.club;

export type BetCompetition = "league" | "faCup" | "leagueCup" | "championsLeague" | "europaLeague";

export const BET_COMPETITIONS: { id: BetCompetition; label: string }[] = [
  { id: "league", label: "League Title" },
  { id: "faCup", label: "FA Cup" },
  { id: "leagueCup", label: "League Cup" },
  { id: "championsLeague", label: "Champions League" },
  { id: "europaLeague", label: "Europa League" },
];

export interface CompetitionBet {
  id: string;
  competition: BetCompetition;
  club: string;
  /** Decimal odds at the moment the bet was placed — locked in, not
   *  recomputed at settlement, exactly like a real bookmaker's price. */
  odds: number;
  stake: number;
  /** The season the bet was placed in. Settles at THAT season's rollover —
   *  the moment `resolveSeasonWinners` establishes a real, final result. */
  season: number;
}

export interface BetEntrant {
  name: string;
  odds: number;
}

/** Never a price so short it stops feeling like a bet, however dominant a
 *  favourite the strength gap makes them. */
const MIN_ODDS = 1.15;

/**
 * Strength → win-weight, the same SHAPE (and, for the two European
 * competitions, close to the same numbers) `crownEurope`/`crownWithoutYou`
 * already use in euro.ts to decide who actually lifts a trophy you didn't
 * contest — so the price on offer reflects the same model of "how likely is
 * this club to win the whole thing" the game itself resolves by. A flat
 * strength difference matters much more at the top of a field (a 92-rated
 * side is a real favourite) than at the bottom (a 55 and a 60 are both
 * miles off winning anything), which is what the exponent buys over a
 * straight linear weighting.
 *
 * `exponent` is passed in rather than always read off `betting.
 * strengthExponent` — the FA Cup and League Cup deliberately use a much
 * flatter one (`betting.cupStrengthExponent`). Reported directly: winning
 * either domestic cup only takes 6-7 straight knockout wins, a real, far
 * shorter and more upset-prone ask than the ~28+ wins a 38-game league title
 * needs, so a weaker side's genuine chance of lifting a domestic cup is much
 * better than its chance of winning the league — the odds now say so instead
 * of pricing all three competitions off the identical curve.
 *
 * 25 Dec 2026: set from who really won 218 played-out seasons
 * (scripts/soak/betPrices.mts). Backing cup favourites used to pay back £1.40
 * to £1.80 for every £1, and the Premier League favourite £2.80.
 */
function winWeight(strength: number, exponent: number): number {
  return Math.pow(Math.max(1, strength - getTuning("betting.strengthBaseline")), exponent);
}

/**
 * Turn a field of real clubs into a priced market.
 *
 * Duplicate names are folded together (a club appearing in both the pool and
 * the qualifier list, say) so the book is never longer than the actual
 * number of contenders.
 *
 * `competition` picks which exponent/ceiling this market prices off —
 * omitted (as every existing test does) defaults to the league/European
 * shape, the steeper curve and much higher ceiling a 38-game title race
 * genuinely deserves (a real Leicester-City-style rank outsider should be
 * able to reach into the thousands). The FA Cup and League Cup use their
 * own flatter, lower-ceilinged pair instead — see `winWeight`'s own note.
 */
export function oddsFor(entrants: { name: string; strength: number }[], competition?: BetCompetition): BetEntrant[] {
  const isCup = competition === "faCup" || competition === "leagueCup";
  // The Premier League and Championship nearly always go to one of the two or
  // three best sides; lower down it is far more open. Told apart by the field.
  const topLeague = competition === "league" && Math.max(...entrants.map(e => e.strength)) >= 72;
  const exponent = getTuning(isCup ? "betting.cupStrengthExponent" : topLeague ? "betting.topLeagueStrengthExponent" : "betting.strengthExponent");
  const maxOdds = getTuning(isCup ? "betting.cupMaxOdds" : "betting.maxOdds");
  const overround = getTuning("betting.overround");
  const byName = new Map<string, number>();
  for (const e of entrants) {
    const prev = byName.get(e.name);
    if (prev === undefined || e.strength > prev) byName.set(e.name, e.strength);
  }
  const weights = Array.from(byName.entries()).map(([name, strength]) => ({ name, weight: winWeight(strength, exponent) }));
  const total = weights.reduce((s, w) => s + w.weight, 0) || 1;
  return weights
    .map(w => {
      const prob = w.weight / total;
      const fair = prob > 0 ? 1 / prob : maxOdds;
      const priced = fair / overround;
      return { name: w.name, odds: Math.max(MIN_ODDS, Math.min(maxOdds, Math.round(priced * 10) / 10)) };
    })
    .sort((a, b) => a.odds - b.odds);
}

/**
 * Who can still win a cup: the clubs in the round being played, the ones with
 * a bye, and the ones still to join. Every division, not just yours.
 */
export function stillInCup(cup: CupState): string[] {
  if (cup.winner) return [cup.winner];
  const round = cup.rounds[cup.rounds.length - 1];
  const names = round ? round.ties.flatMap(t => (t.hs === undefined ? [t.home, t.away] : [tieWinner(t) ?? t.home])) : [];
  return Array.from(new Set([...names, ...(round?.byes ?? []), ...Object.values(cup.entries ?? {}).flat()]));
}

const fields = new WeakMap<object, Partial<Record<BetCompetition, { name: string; strength: number }[]>>>();

/**
 * Who is in the field for a market right now, for pricing the book when the
 * screen opens.
 *
 * League: your own division. FA Cup and League Cup: every club still in the
 * real cup. Europe: the real 36. When you are not in a competition it is the
 * one the world season plays (lib/star/world), which is also the one a bet
 * settles on. Until 25 Dec 2026 the cups listed only your own division and
 * Europe was filled from it, so below the Premier League those bets could
 * hardly win.
 */
export function entrantsFor(competition: BetCompetition, career: CareerState): { name: string; strength: number }[] {
  const seen = fields.get(career) ?? {};
  fields.set(career, seen);
  return (seen[competition] ??= fieldOf(competition, career));
}

function fieldOf(competition: BetCompetition, career: CareerState): { name: string; strength: number }[] {
  if (competition === "league") return career.league.map(t => ({ name: t.name, strength: t.strength }));
  if (competition === "faCup" || competition === "leagueCup") {
    const id = competition === "faCup" ? "FA Cup" : "League Cup";
    const cup = career.cupState?.find(c => c.competition === id) ?? (competition === "leagueCup" ? worldOf(career).leagueCup : undefined);
    return cup ? stillInCup(cup).map(name => ({ name, strength: anyClubRating(career, name) })) : [];
  }
  const id = competition === "championsLeague" ? "Champions League" : "Europa League";
  const clubs = career.euroState?.competition === id ? career.euroState.clubs : worldOf(career).europe.find(e => e.competition === id)?.clubs ?? [];
  return clubs.map(c => ({ name: c.name, strength: c.strength }));
}

export interface BetSettlement {
  bet: CompetitionBet;
  won: boolean;
  payout: number;
}

/**
 * Settle every bet placed in `season` against that season's real winners.
 *
 * A bet from an EARLIER season that somehow never settled (a save loaded
 * mid-way through a change, say) is left exactly alone rather than resolved
 * against a result from a different year — `advanceSeason` calls this once
 * per rollover with its own current `career.season`, so under normal play
 * every bet is placed and settled inside the same call's window and this
 * guard never has anything to do.
 */
export function settleBets(
  bets: CompetitionBet[],
  winners: SeasonWinners,
  season: number,
): { settled: BetSettlement[]; stillPending: CompetitionBet[]; totalPayout: number } {
  const settled: BetSettlement[] = [];
  const stillPending: CompetitionBet[] = [];
  let totalPayout = 0;
  for (const bet of bets) {
    if (bet.season !== season) { stillPending.push(bet); continue; }
    const winner = winners[bet.competition];
    const won = winner === bet.club;
    const payout = won ? Math.round(bet.stake * bet.odds) : 0;
    settled.push({ bet, won, payout });
    totalPayout += payout;
  }
  return { settled, stillPending, totalPayout };
}

/** One line per settled bet, for the same kind of end-of-season news feed
 *  `sponsorNews` already is (careerFlow.ts) — read once on the home screen,
 *  then cleared like any other season's news. */
export function betNewsLines(settlements: BetSettlement[]): string[] {
  return settlements.map(s => {
    const comp = BET_COMPETITIONS.find(c => c.id === s.bet.competition)?.label ?? s.bet.competition;
    return s.won
      ? `${comp}: ${s.bet.club} won! ${MONEY_SIGN}${s.bet.stake} @ ${s.bet.odds.toFixed(2)} → ${MONEY_SIGN}${s.payout}`
      : `${comp}: ${s.bet.club} didn't win it — ${MONEY_SIGN}${s.bet.stake} stake lost.`;
  });
}
