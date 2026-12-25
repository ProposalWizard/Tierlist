import {
  PREMIER_LEAGUE_CLUBS, CHAMPIONSHIP_CLUBS, LEAGUE_ONE_CLUBS,
  LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS,
  NATIONAL_LEAGUE_NORTH_CLUBS, NATIONAL_LEAGUE_SOUTH_CLUBS,
} from "./clubs";
import { leagueNameFor, type CareerDivision } from "./calendar";
import { weeklyWageFor, goalBonusFor, assistBonusFor } from "./economy";
import { clubStanding } from "./clubReputation";

/**
 * WHO COMES IN FOR YOU.
 *
 * The number the trial produced (0-100) decides which clubs were watching and
 * what they are willing to offer. This is the whole point of the trial — until
 * this existed the score was computed, shown, and then thrown away, and every
 * player arrived at the same club on the same wage however they had played.
 *
 * ── No ceiling, and no floor either ──
 *
 * A perfect trial can genuinely get you a Premier League club. That was
 * decided directly, against the obvious objection — a sixteen-year-old with
 * 40-ish stats at a top-five club is benched immediately — and the answer was
 * to fix what happens NEXT (never a reserve; a bench place or a loan; a wage
 * that follows your standing) rather than to cap the dream. The rare outcome
 * is the most interesting start in the game, not a trap.
 *
 * And a bad enough trial means NOBODY comes in. That is not a failure state
 * bolted on — it is the free-agent life, and it is the reason career creation
 * was split in two so a career can exist with no club at all.
 *
 * ── Why the bands overlap ──
 *
 * A score does not map to one division. It shifts the ODDS across the ladder,
 * so the same 62 can bring a League Two club one day and a Championship club
 * the next, and neither is a bug. A trial you can read off a table is a trial
 * with one right answer.
 */

export interface ScoutOffer {
  club: string;
  division: CareerDivision;
  /** Weekly, in stars — see money.ts. */
  wage: number;
  goalBonus: number;
  assistBonus: number;
  seasons: number;
  /** What they actually said about you. */
  pitch: string;
  /** 0-100, how good the club is — drives everything downstream. */
  strength: number;
}

const LADDER: { division: CareerDivision; clubs: readonly string[]; strength: number }[] = [
  { division: "premier", clubs: PREMIER_LEAGUE_CLUBS, strength: 80 },
  { division: "championship", clubs: CHAMPIONSHIP_CLUBS, strength: 68 },
  { division: "league_one", clubs: LEAGUE_ONE_CLUBS, strength: 58 },
  { division: "league_two", clubs: LEAGUE_TWO_CLUBS, strength: 50 },
  { division: "national_league", clubs: NATIONAL_LEAGUE_CLUBS, strength: 42 },
];

/**
 * The two regional divisions under the National League (1 Oct 2026, P62).
 * Kept out of LADDER on purpose: LADDER is what a trial SCORE is read
 * against (retrials, see generateScoutOffers), and that bell curve was tuned
 * on five rungs. The first trial now places you through
 * scoutedPlacement.ts instead, which is where these two are reached from.
 */
const REGIONAL_RUNGS: { division: CareerDivision; clubs: readonly string[]; strength: number }[] = [
  { division: "national_league_north", clubs: NATIONAL_LEAGUE_NORTH_CLUBS, strength: 36 },
  { division: "national_league_south", clubs: NATIONAL_LEAGUE_SOUTH_CLUBS, strength: 36 },
];

/** How good a club is, 0-100, from its division's middle and its own
 *  standing — the number a ScoutOffer carries. */
export function scoutedClubStrength(club: string, division: CareerDivision): number {
  const rung = [...LADDER, ...REGIONAL_RUNGS].find(r => r.division === division);
  return clubStrength(club, division, rung?.strength ?? 36);
}

/**
 * Below this, nobody signs you — at all, on any roll.
 *
 * ── Why this moved from 22 to 30, and why the bar was never the real problem ──
 *
 * Failing the trial was supposed to be a real outcome. Measured, under the
 * scoring model in trial.ts today, it was not one: 4,000 trials at every
 * quality from 10 % to 100 % produced a step function. Anything scoring under
 * the bar brought nobody, and anything scoring over it brought somebody
 * **100.0 % of the time** — at 25 % quality, at 50 %, at every level. Playing
 * a genuinely mediocre afternoon could not cost you a contract, so the whole
 * free-agent life was a substantial build that almost nobody would ever see.
 *
 * Two things caused that, and raising this number only fixes the first:
 *
 *  1. `appetite` peaked at exactly 1 — a certainty, not a chance. A score
 *     sitting on any rung's peak was signed by that rung every single time.
 *     `keenness` is the fix: how likely ANYBODY is takes a separate, rising
 *     ramp, and the bell curve below only decides WHICH rung.
 *  2. The "must not come back with nothing" fallback at the bottom of
 *     `generateScoutOffers` ran for every score above this bar, which turned
 *     any run of bad rolls back into a guaranteed signing. It is now gated on
 *     `GUARANTEED_INTEREST_ABOVE` — a genuinely good trial still cannot be
 *     left in limbo, a mediocre one genuinely can.
 *
 * Decided directly: failure should be a real possibility, not a rare safety
 * net. The target was roughly a coin flip at 50 % quality, and that is what
 * these numbers measure at — see `tests/star/scoutOffers.mts`, which asserts
 * the measured rate at 25/50/75/100 % quality rather than trusting the shape.
 */
export const NO_INTEREST_BELOW = 30;

/**
 * …and the same bar for a SECOND look, which is deliberately lower.
 *
 * The way back is downward into the leagues (see `grantTrial`, freeAgent.ts):
 * a man nobody in the Premier League wanted is being watched by a National
 * League club, and that club is not asking for 30 out of 100. A retrial score
 * that would have brought nobody first time around genuinely brings somebody
 * down the bottom of the ladder.
 */
export const RETRIAL_NO_INTEREST_BELOW = 18;

/**
 * The score at which every rung that wants you at all is genuinely coming.
 *
 * `keenness` ramps from 0 at the bar to 1 here, and multiplies the bell curve
 * below. This is the dial that makes a mediocre trial a coin flip rather than
 * a certainty: it is how seriously the watching clubs take you AT ALL, kept
 * separate from which rung of the ladder you fit on.
 */
const FULLY_KEEN_AT = 95;
const RETRIAL_FULLY_KEEN_AT = 36;

/**
 * Above this, somebody always comes.
 *
 * A trial clearly good enough to be signed must not come back with nothing
 * because every roll went against it — that reads as a bug, not as bad luck.
 * That was always the intent of the fallback at the bottom of
 * `generateScoutOffers`; what was wrong was that it applied to EVERY score
 * above `NO_INTEREST_BELOW`, which is what made a 50 %-quality trial a
 * guaranteed contract. It now only protects a trial that genuinely earned it.
 */
export const GUARANTEED_INTEREST_ABOVE = 70;
export const RETRIAL_GUARANTEED_INTEREST_ABOVE = 60;

/** What a second look changes about a club's decision. */
export interface ScoutContext {
  /**
   * This is a trial a free agent earned back, not the one his career opened
   * with. Lowers the bar and moves every rung's peak down the score range —
   * see `appetite`.
   */
  retrial?: boolean;
}

/**
 * WHAT THIS CLUB OFFERS YOU — per club, not per division.
 *
 * ── The bug this replaces ──
 *
 * There used to be one hardcoded weekly wage per DIVISION here
 * (6/2/1/0.6/0.3 × MONEY_SCALE), multiplied by a `quality` factor read off
 * the trial score. Every club in a division was therefore literally the
 * same club with a different badge: Wrexham offered exactly what Worthing
 * offered, and Leicester City — a Premier League champion inside living
 * memory, two rungs down — offered exactly what Bromley offered.
 *
 * Worse, the quality factor ran 0.8-1.3 free of any bound, so nothing in
 * the shape of the formula stopped a great trial at a small club out-paying
 * a poor one at a bigger club one rung up. Measured at the time, today's
 * five constants happened to be far enough apart that it did not actually
 * occur — but that was an accident of the numbers, not a property of the
 * code, and it would have broken the moment a per-club spread was added on
 * top of it.
 *
 * `weeklyWageFor` (economy.ts) is both fixes at once: the wage reads the
 * club's real standing in its own division, and it can never leave that
 * division's band, so "a division's best club never out-pays the division
 * above's worst" holds by construction rather than by luck. Every magnitude
 * involved lives in economy.ts, which is the one file a coherent
 * recalibration of the game's money has to touch.
 */
function offerWage(club: string, division: CareerDivision, score: number): number {
  return weeklyWageFor(club, division, Math.max(0, Math.min(1, score / 100)));
}

/**
 * How good this club is, 0-100 — the number the offer screen sorts on and
 * everything downstream reads.
 *
 * Was one flat figure per division (see LADDER). Now the division sets the
 * middle of the range and the club's own standing moves it within a bounded
 * spread, so "best club first" genuinely means the best club rather than
 * whichever of five identical badges the roll happened to pick. Bounded at
 * half the gap between rungs so it can never reorder two divisions.
 */
const STRENGTH_SPREAD = 4;

function clubStrength(club: string, division: CareerDivision, divisionStrength: number): number {
  const standing = clubStanding(club, division);
  return Math.round(divisionStrength + (standing - 0.5) * 2 * STRENGTH_SPREAD);
}

/** Where on the 0-100 score range each rung is most interested. */
const PEAK: Record<CareerDivision, number> = {
  premier: 96, championship: 80, league_one: 64, league_two: 48, national_league: 32,
  // Not in LADDER, so never read; here because the record is total.
  national_league_north: 16, national_league_south: 16,
};

/** How wide each rung's interest runs either side of its peak. */
const SPREAD = 22;

/**
 * Where each rung peaks on a SECOND look — every peak moved down a rung of the
 * ladder, which means up the score range.
 *
 * ── Which direction "down a rung" goes, and the exploit the other one opens ──
 *
 * The first cut of this dropped every peak by a flat 16 points of score. It
 * measured backwards: a retrial at 75 % quality reached the Premier League
 * 90.5 % of the time against a first trial's 22.4 %, because a peak at a lower
 * SCORE means a given score reaches a HIGHER division. That is a re-roll with
 * a prize on it — fail on purpose, take the second look, come out at a better
 * club — which is the exact thing the four-tap week-skip fix exists to close.
 *
 * So the peaks move the other way. Each rung now wants the score the rung
 * above it used to want, so the same afternoon that first time brought a
 * League Two club brings a National League one on the second look: the way
 * back is genuinely downward into the leagues (§3.7 of the rework, and
 * `grantTrial`'s own note in freeAgent.ts). What makes the second look EASIER
 * is the bar and the keenness ramp, not the badge on the offer.
 *
 * The National League does not move — there is no rung below it to be pushed
 * onto, and somebody has to be the club that takes a chance on a bad
 * afternoon. Its peak drops slightly instead, so it genuinely catches the
 * bottom of the range rather than leaving it empty.
 *
 * The Premier League's 110 is deliberately past the top of the range rather
 * than out of reach: a perfect retrial still lands there about two times in
 * three, so a second chance is not a ceiling — it is just no longer the
 * quickest way up.
 */
const RETRIAL_PEAK: Record<CareerDivision, number> = {
  premier: 110, championship: 94, league_one: 76, league_two: 56, national_league: 26,
  national_league_north: 10, national_league_south: 10,
};

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

/**
 * How much each rung wants you, given how you played, as a real probability.
 *
 * Two independent things, deliberately separated — conflating them is what
 * made every trial above the bar a guaranteed contract:
 *
 *  • **Which rung.** A curve per division rather than a threshold: each one
 *    has a score it is most interested at, and interest falls away either
 *    side — a National League club is not chasing the boy who tore the trial
 *    up, and a Premier League club is not watching the one who could not hit
 *    the target.
 *  • **Whether anybody at all.** `keenness`, a straight ramp from nothing at
 *    the bar to everything at `FULLY_KEEN_AT`. This used to be missing
 *    entirely, which meant the curve peaked at exactly 1 and a score sitting
 *    on a rung's peak was signed by that rung 100 % of the time.
 */
function appetite(division: CareerDivision, score: number, ctx: ScoutContext = {}): number {
  const peak = (ctx.retrial ? RETRIAL_PEAK : PEAK)[division];
  const d = (score - peak) / SPREAD;
  const shape = Math.exp(-d * d);

  const bar = ctx.retrial ? RETRIAL_NO_INTEREST_BELOW : NO_INTEREST_BELOW;
  const keenAt = ctx.retrial ? RETRIAL_FULLY_KEEN_AT : FULLY_KEEN_AT;
  const keenness = clamp01((score - bar) / Math.max(1, keenAt - bar));

  return shape * keenness;
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

const PITCHES = [
  "I only came for an hour. I've been here all day. D'you want to come and play for us?",
  "You're rough. You're very rough. Come in Monday.",
  "I've been round nine of these. You're the first one I've written down.",
  "You'd have to earn it. Nobody gets given it. There's a peg, though.",
  "Sign that and we'll get you a game. Have you got a pen? I've got a pen.",
];

const BIG_PITCHES = [
  "We don't do this. I've had to ring somebody. We're doing it.",
  "I've got you down three times here. Same name. I wrote it down three times.",
  "You'd be in with the youth side to start. To start.",
];

/**
 * Who came in for you.
 *
 * Returns an empty list when nobody did, which is a real, designed outcome —
 * see NO_INTEREST_BELOW and the free-agent life.
 */
export function generateScoutOffers(
  trialScore: number, rng: () => number, ctx: ScoutContext = {},
): ScoutOffer[] {
  const score = Math.max(0, Math.min(100, Number.isFinite(trialScore) ? trialScore : 0));
  const bar = ctx.retrial ? RETRIAL_NO_INTEREST_BELOW : NO_INTEREST_BELOW;
  if (score < bar) return [];

  const offers: ScoutOffer[] = [];
  const takenClubs = new Set<string>();

  for (const rung of LADDER) {
    const want = appetite(rung.division, score, ctx);
    // Interest is a chance, not a guarantee — the same trial brings different
    // clubs on different days, which is what stops this being a lookup table.
    if (rng() > want) continue;

    let club = pick(rung.clubs, rng);
    // A club that already offered does not offer twice.
    for (let tries = 0; tries < 6 && takenClubs.has(club); tries++) club = pick(rung.clubs, rng);
    if (takenClubs.has(club)) continue;
    takenClubs.add(club);

    // A better trial earns a better deal at the SAME club, not just a better
    // club — so the number matters even when the badge does not change. That
    // is `score` inside `offerWage`, bounded by the club's own band.
    const wage = offerWage(club, rung.division, score);
    offers.push({
      club,
      division: rung.division,
      wage,
      goalBonus: goalBonusFor(wage),
      assistBonus: assistBonusFor(wage),
      // A club further up the ladder ties you down for longer.
      seasons: rung.division === "premier" || rung.division === "championship" ? 3 : 2,
      pitch: rung.division === "premier" && score > 85 ? pick(BIG_PITCHES, rng) : pick(PITCHES, rng),
      strength: clubStrength(club, rung.division, rung.strength),
    });
  }

  // ── The one thing that is still a guarantee, and the line it now sits behind ──
  //
  // A trial clearly good enough to be signed must not come back with nothing
  // because every roll went against it — that reads as a bug, not as bad luck.
  // But this used to run for ANY score above the bar, which is most of why a
  // 50 %-quality afternoon was signed 100 % of the time: however the five rolls
  // went, this put a club back on the screen. It now protects only a trial that
  // genuinely earned the protection — below `GUARANTEED_INTEREST_ABOVE` an
  // empty list is a real, designed outcome and the free-agent life is where you
  // are going.
  const guaranteedAbove = ctx.retrial
    ? RETRIAL_GUARANTEED_INTEREST_ABOVE : GUARANTEED_INTEREST_ABOVE;
  if (!offers.length && score >= guaranteedAbove) {
    const rung = LADDER.reduce((best, r) =>
      appetite(r.division, score, ctx) > appetite(best.division, score, ctx) ? r : best, LADDER[0]);
    const club = pick(rung.clubs, rng);
    const wage = offerWage(club, rung.division, score);
    offers.push({
      club,
      division: rung.division,
      wage,
      goalBonus: goalBonusFor(wage),
      assistBonus: assistBonusFor(wage),
      seasons: 2,
      pitch: pick(PITCHES, rng),
      strength: clubStrength(club, rung.division, rung.strength),
    });
  }

  // Best club first, which is the order a player reads them in anyway.
  return offers.sort((a, b) => b.strength - a.strength);
}

/** How often a trial that drew one club draws a second as well. */
export const SECOND_CLUB_CHANCE = 0.85;

/**
 * WHO CAME IN FOR YOU, AS THE GAME PLAYS IT NOW (Mikey, 1 Oct 2026).
 *
 * "You have to be given a club after the trial. You cannot leave that area
 * without choosing a club" — at least one, and most of the time two. The
 * youth team and the free-agent life are switched off as places a trial can
 * send you; their code (youth.ts, freeAgent.ts, generateScoutOffers's own
 * empty list) is kept, unused, for when they come back.
 *
 * Built on generateScoutOffers, so a good trial still draws better and more
 * clubs; this only fills in when the rolls left fewer than that. The clubs it
 * adds come from the rungs that wanted the player most, at the trial's own
 * wage for that club.
 */
export function trialOffers(trialScore: number, rng: () => number, ctx: ScoutContext = {}): ScoutOffer[] {
  const offers = generateScoutOffers(trialScore, rng, ctx);
  const score = Math.max(0, Math.min(100, Number.isFinite(trialScore) ? trialScore : 0));
  const want = offers.length === 0 ? (rng() < SECOND_CLUB_CHANCE ? 2 : 1) : offers.length === 1 && rng() < SECOND_CLUB_CHANCE ? 2 : offers.length;
  const taken = new Set(offers.map(o => o.club));
  // The rungs whose usual signing is nearest this trial come first — by how
  // close the score is to each rung's peak, not by `appetite`, which is zero
  // everywhere below the interest bar (and would then hand a poor trial a
  // Premier League club, the first rung in the list).
  const peaks = ctx.retrial ? RETRIAL_PEAK : PEAK;
  const rungs = [...LADDER].sort((a, b) => Math.abs(score - peaks[a.division]) - Math.abs(score - peaks[b.division]));
  for (let i = 0; offers.length < want && i < rungs.length * 3; i++) {
    const rung = rungs[i % rungs.length];
    const club = pick(rung.clubs, rng);
    if (taken.has(club)) continue;
    taken.add(club);
    const wage = offerWage(club, rung.division, score);
    offers.push({
      club, division: rung.division, wage,
      goalBonus: goalBonusFor(wage), assistBonus: assistBonusFor(wage),
      seasons: rung.division === "premier" || rung.division === "championship" ? 3 : 2,
      pitch: pick(PITCHES, rng),
      strength: clubStrength(club, rung.division, rung.strength),
    });
  }
  return offers.sort((a, b) => b.strength - a.strength);
}

/** Push a manager too far and he does not walk: this is what is left on the table. */
export const SOURED_OFFER_SHARE = 0.8;
export const SOURED_PITCH = "No. You've had your go. That's our final offer, take it or leave it.";

/** For the screen: which league an offer is from, in words. */
export function offerLeagueName(offer: ScoutOffer): string {
  return leagueNameFor(offer.division);
}

/** Every club in a division — what `attachClub` needs to build the league. */
export function clubsForDivision(division: CareerDivision): string[] {
  return [...([...LADDER, ...REGIONAL_RUNGS].find(r => r.division === division)?.clubs ?? PREMIER_LEAGUE_CLUBS)];
}
