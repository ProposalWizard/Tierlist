/**
 * ROBOT CAREER (Everything Left measuring pass): one career played by a robot with the game's own
 * functions, used by the measure*.mts scripts. Matches are "Sim this match" (simMatch.ts), training is
 * applyLevelResult, call-ups periodDue/decide/applyDecision, sponsors signOffer, season end the page's order.
 *
 * What it cannot show: playing skill (a person in the real match), relationship games, shop, cans,
 * casino, horse, story beats, youth spells, loans, transfer haggling (it takes the first wage offered),
 * and it never spends a penny (only the "keen" one buys cans), so `money` = everything earned.
 *
 * Squads are the real ones when .env.local reaches Supabase (read only, public data, cached in the
 * OS temp folder); otherwise the game's invented squads.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { makeInitialCareer, creditMatchResult, advanceSeason, simulateMissedFixture, awardLeagueTrophyIfWon, behindPayOfferDue, checkForContractOffer, markContractOfferUsed } from "../../lib/star/careerFlow";
import * as C from "../../lib/star/clubs";
import { externalClubsFor } from "../../lib/star/clubs";
import { nextFixtureFor } from "../../lib/star/competitions";
import { divisionOf } from "../../lib/star/calendar";
import { withLiveOpponents } from "../../lib/star/opponentStrength";
import { simulateOwnMatch } from "../../lib/star/simMatch";
import { selectionFor } from "../../lib/star/selection";
import { setPieceDuties } from "../../lib/star/setPieces";
import { CAPTAIN_RULE } from "../../lib/star/recognition";
import { projectedEnergy, trainingLeft, spendTrainingSession } from "../../lib/star/week";
import { KIB_CANS, kibCanPrice } from "../../lib/star/shopData";
import { applyLevelResult, starsOf } from "../../lib/star/trainingLevels";
import { gymExercise, takeProtein, gymOf, gapOf } from "../../lib/star/gym/progress";
import type { GymGameKind } from "../../lib/star/gym/games";
import { computeStarRating, displayOverall } from "../../lib/star/rating";
import { periodDue, decide, applyDecision, syncIntl } from "../../lib/star/intl/career";
import { tournamentDue, openTournament, applyTournament } from "../../lib/star/tournament";
import { computeBallonDorShortlist } from "../../lib/star/ballonDor";
import { computeSeasonAwardStats } from "../../lib/star/seasonAwards";
import { windowInterest, allInterested } from "../../lib/star/transferInterest";
import { acceptOffer } from "../../lib/star/transfers";
import { brandsOf, signOffer, weeklySponsorTotal } from "../../lib/star/sponsorDeals";
import { goalBonusFor, assistBonusFor } from "../../lib/star/economy";
import { openingWage, wageAfterCards, renewalTerms } from "../../lib/star/renewal";
import { FIRST_CONTRACT_WAGE } from "../../lib/star/scoutedPlacement";
import { offerClauses } from "../../lib/star/contracts";
import { getTuning } from "../../lib/star/tuningStore";
import { sortLeague, mulberry32 } from "../../lib/star/season";
import { fetchLeagueSquads, syncLeagueStrengthFromSquads } from "../../lib/star/leagueSquads";
import { ageFetchedForCareer } from "../../lib/star/worldAgeing";
import type { CareerState, StarPlayer, CareerDivision, Skills } from "../../lib/star/types";

// ── Real squads, through the game's own API route ──
const CACHE = `${tmpdir()}/knowitball-soak-squads.json`;
const cache: Record<string, unknown> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
export let realSquads = false;
try {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, "");
  }
} catch { /* no env: invented squads */ }
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
  const url = String((input as { url?: string }).url ?? input);
  if (!url.startsWith("/api/star/league-squads")) return (realFetch as typeof fetch)(input as string, init);
  if (!cache[url]) {
    const { GET } = await import("../../app/api/star/league-squads/route");
    const { NextRequest } = await import("next/server");
    const res = await GET(new NextRequest("http://localhost" + url));
    if (!res.ok) return res;
    cache[url] = await res.json();
    writeFileSync(CACHE, JSON.stringify(cache));
  }
  realSquads = true;
  return new Response(JSON.stringify(cache[url]), { status: 200 });
}) as typeof fetch;

export const CLUBS: Record<string, readonly string[]> = {
  premier: C.PREMIER_LEAGUE_CLUBS, championship: C.CHAMPIONSHIP_CLUBS, league_one: C.LEAGUE_ONE_CLUBS,
  league_two: C.LEAGUE_TWO_CLUBS, national_league: C.NATIONAL_LEAGUE_CLUBS,
  national_league_north: C.NATIONAL_LEAGUE_NORTH_CLUBS, national_league_south: C.NATIONAL_LEAGUE_SOUTH_CLUBS,
};
const RANK: CareerDivision[] = ["national_league_north", "national_league_south", "national_league", "league_two", "league_one", "championship", "premier"];
const level = (d: CareerDivision) => Math.max(0, RANK.indexOf(d) - 1);

export interface Profile {
  name: string;
  division: CareerDivision;
  clubIndex: number;
  /** Stars scored on every drill, and sessions used of the week's 2. */
  drillStars: 1 | 2 | 3;
  sessions: 1 | 2;
  /** biggest = goes to the best club that asks; up = only a higher division; stay = never. */
  moves: "biggest" | "up" | "stay";
  /** Buys a Basic can whenever he has no energy left for a session (rest is automatic since 24 Dec 2026, RUL-UI-016,
   *  so a can is the only way to train more). What he pays comes off his money. */
  cans?: boolean;
  /** Spends whatever the week has left in the gym, perfectly. */
  gym?: boolean;
}
// Every new career is placed in National League North or South on ★35 a week
// (scoutedPlacement.ts), so all three start there; they differ in training and moves.
export const PROFILES: Profile[] = [
  { name: "star", division: "national_league_north", clubIndex: 2, drillStars: 3, sessions: 2, moves: "biggest" },
  { name: "average", division: "national_league_south", clubIndex: 7, drillStars: 2, sessions: 2, moves: "up" },
  { name: "lower", division: "national_league_north", clubIndex: 11, drillStars: 1, sessions: 1, moves: "stay" },
  // As good as "star", but never leaves his first club: what does staying pay? (Everything Left N4)
  { name: "loyal", division: "national_league_north", clubIndex: 2, drillStars: 3, sessions: 2, moves: "stay" },
  // As good as "star", and buys a can whenever he is too tired to train: the quickest climb there is.
  { name: "keen", division: "national_league_north", clubIndex: 2, drillStars: 3, sessions: 2, moves: "biggest", cans: true },
];
/** The keen one, who also spends the week's last thing in the gym, perfectly, every week (T13; scripts/gym/keenest.mts). */
export const KEEN_GYM: Profile = { name: "keengym", division: "national_league_north", clubIndex: 2, drillStars: 3, sessions: 2, moves: "biggest", cans: true, gym: true };

export interface SeasonRow {
  season: number; division: CareerDivision; club: string; position: number; wage: number; sponsorWeekly: number;
  sponsorPaid: number; money: number; stars: number; overall: number; skills: Skills; apps: number; goals: number; played: number;
  captain: boolean; sacked: boolean; teamRel: number; bossRel: number; caps: number; trophies: number;
}
export interface Run {
  career: CareerState; rows: SeasonRow[];
  firstCallUp: number | null; firstIntlStart: number | null; firstCaptain: number | null;
  captainFails: Record<string, number>; sessions: number; /** Money spent on cans ("keen" only). */ cans?: number; maxed: Record<string, number>;
}

const ENERGY = getTuning("energy.trainingCost");
const TRAINED: (keyof Skills)[] = ["pace", "power", "technique", "vision", "freeKick"];

function train(c: CareerState, p: Profile, used: { n: number; cans?: number }): CareerState {
  let done = 2 - trainingLeft(c);
  while (trainingLeft(c) > 0 && done < p.sessions) {
    if (p.cans && c.energy - ENERGY < 55) {
      const can = KIB_CANS[0], price = kibCanPrice(can, c.contract.wage);
      if (c.money >= price) { c = { ...c, money: c.money - price, energy: Math.min(100, c.energy + can.restore) }; used.cans = (used.cans ?? 0) + price; }
    }
    if (c.energy - ENERGY < 55) break;
    const pick = [...TRAINED].sort((a, b) => c.skills[a] - c.skills[b])[0];
    const stars = starsOf(c, pick);
    const todo = stars.findIndex((s) => s < p.drillStars);
    if (todo < 0 && c.skills[pick] >= 40 + Math.round(stars.reduce((a, b) => a + b, 0) * 2 / 3)) break;
    const next = applyLevelResult(c, pick, todo < 0 ? 30 : todo + 1, p.drillStars).career;
    c = spendTrainingSession({ ...next, lastTrainedWeek: { ...next.lastTrainedWeek, [pick]: next.week }, energy: next.energy - ENERGY });
    c = { ...c, starRating: computeStarRating(c) };
    done++; used.n++;
  }
  if (p.gym) c = { ...c, gym: takeProtein(gymOf(c), gapOf(c)) };   // a shake every visit: the most the gym can give
  if (p.gym) for (const kind of GYM_WEEKS[c.week % GYM_WEEKS.length]) c = gymExercise(c, { kind, quality: 1 }).career;
  return c;
}

const GYM_WEEKS: GymGameKind[][] = [["pullup", "treadmill", "nordic"], ["squat", "ladder", "copenhagen"], ["bench", "boxjump", "mobility"]];

async function squads(c: CareerState): Promise<CareerState> {
  const have = new Set((c.leagueSquads ?? []).map((s) => s.club));
  const missing = c.league.map((t) => t.name).filter((n) => !have.has(n));
  if (missing.length) {
    const fresh = ageFetchedForCareer(c, await fetchLeagueSquads(missing));
    const leagueSquads = [...(c.leagueSquads ?? []), ...fresh];
    c = { ...c, leagueSquads, league: syncLeagueStrengthFromSquads(c.league, leagueSquads, divisionOf(c)) };
  }
  if (!c.externalSquads?.length) {
    c = { ...c, externalSquads: ageFetchedForCareer(c, await fetchLeagueSquads(externalClubsFor(c.league.map((t) => t.name)))) };
  }
  return withLiveOpponents(c); // as the page does whenever the squads change
}

export async function robot(p: Profile, seed: number, seasons = 20, nation = "England", onSeason?: (c: CareerState, s: number) => void,
  /** The career as it stands when a season's last game is played, before the rollover. */ onEnd?: (c: CareerState, s: number) => void): Promise<Run> {
  const clubs = CLUBS[p.division];
  const player = { firstName: `Robot${seed}`, lastName: p.name, age: 17, skinTone: "light", club: clubs[(p.clubIndex + seed * 5) % clubs.length], clubBadge: null, position: "ST", nationality: nation, startYear: 2027 } as StarPlayer;
  let c = makeInitialCareer(player, [...clubs], p.division);
  // The first contract as the trial writes it today.
  c = await squads({ ...c, contract: { ...c.contract, wage: FIRST_CONTRACT_WAGE, goalBonus: goalBonusFor(FIRST_CONTRACT_WAGE), assistBonus: assistBonusFor(FIRST_CONTRACT_WAGE), seasonsRemaining: 2 } });
  const run: Run = { career: c, rows: [], firstCallUp: null, firstIntlStart: null, firstCaptain: null, captainFails: { team: 0, boss: 0, stars: 0, apps: 0 }, sessions: 0, maxed: {} };
  const used: { n: number; cans?: number } = { n: 0 };
  for (let s = 1; s <= seasons; s++) {
    let g = 0, played = 0, sponsorPaid = 0;
    while (g++ < 300) {
      const due = periodDue(c);
      if (due) {
        const d = decide(c, due);
        if (d.called) run.firstCallUp ??= s;
        c = applyDecision(c, d);
        continue;
      }
      if (tournamentDue(c)) { const t = openTournament(c); if (t) { c = applyTournament(c, t); continue; } }
      if (Object.values(c.intl?.periods ?? {}).some((x) => x.called)) run.firstCallUp ??= s;
      const next = nextFixtureFor(c);
      if (!next) break;
      c = train(c, p, used);
      const readied: CareerState = { ...c, weekActions: 0, energy: projectedEnergy(c) };
      const sel = selectionFor(readied);
      const before = c.money;
      if (sel.status === "1st Team" || sel.status === "Substitute") {
        const bootOn = readied.currentBoot.matches > 0;
        const stats = simulateOwnMatch(readied, next, { selection: sel, duties: setPieceDuties(readied, sel.status), seed: seed * 100000 + s * 1000 + g,
          skills: { power: Math.min(100, readied.skills.power + (bootOn ? readied.currentBoot.power : 0)), technique: Math.min(100, readied.skills.technique + (bootOn ? readied.currentBoot.technique : 0)) } });
        if (next.kind === "international" && sel.status === "1st Team" && (stats.minutes ?? 0) > 0) run.firstIntlStart ??= s;
        c = creditMatchResult(readied, next, stats).career;
        played++;
        sponsorPaid += stats.sponsorPay ?? 0;
      } else {
        c = simulateMissedFixture(c, next).career;
        if (c.money > before) sponsorPaid += Math.min(c.money - before, weeklySponsorTotal(c));
      }
      // Sponsors: sign whatever is on the table (a poach only if it pays more).
      for (const o of brandsOf(c).offers) {
        const old = o.replaces ? brandsOf(c).deals.find((d) => d.id === o.replaces) : undefined;
        if (old && o.weekly <= old.weekly) continue;
        const r = signOffer(c, o.id);
        if (r.ok) c = r.career;
      }
      if (c.captain) run.firstCaptain ??= s;
      else {
        const apps = c.clubAppearances ?? c.careerStats.appearances;
        if (c.relationships.team < CAPTAIN_RULE.team) run.captainFails.team++;
        if (c.relationships.boss < CAPTAIN_RULE.boss) run.captainFails.boss++;
        if (c.starRating < CAPTAIN_RULE.stars) run.captainFails.stars++;
        if (apps < CAPTAIN_RULE.apps) run.captainFails.apps++;
      }
      const offer = behindPayOfferDue(c) ? "league" as const : checkForContractOffer(c);
      if (offer) c = renew(markContractOfferUsed(c, offer), true);
      for (const k of TRAINED) if (c.skills[k] >= 100) run.maxed[k] ??= s;
    }
    // ── Season end, in the page's order ──
    onEnd?.(c, s);
    const awarded = awardLeagueTrophyIfWon(c).career;
    let from: CareerState = { ...awarded, lastSeasonAwardStats: computeSeasonAwardStats(awarded) };
    const bdor = computeBallonDorShortlist(from).playerRank === 1;
    const row: SeasonRow = {
      season: s, division: divisionOf(from), club: from.player.club, position: sortLeague(from.league).findIndex((t) => t.name === from.player.club) + 1,
      wage: from.contract.wage, sponsorWeekly: weeklySponsorTotal(from), sponsorPaid, money: from.money, stars: from.starRating, overall: displayOverall(from.starRating),
      skills: { ...from.skills }, apps: from.seasonStats?.appearances ?? 0, goals: from.seasonStats?.goals ?? 0, played, captain: !!from.captain, sacked: false,
      teamRel: Math.round(from.relationships.team), bossRel: Math.round(from.relationships.boss), caps: from.caps ?? 0, trophies: from.trophies.length,
    };
    let moved = false;
    if (p.moves !== "stay" && s < seasons) {
      const offers = allInterested(windowInterest(from, "summer"));
      const here = level(divisionOf(from));
      const own = from.league.find((t) => t.name === from.player.club)?.strength ?? 60;
      const strength = (i: (typeof offers)[number]) => level(i.offer.division ?? i.division) * 1000 + i.offer.wage / 1000;
      const best = [...offers].sort((a, b) => strength(b) - strength(a))[0];
      if (best) {
        const up = level(best.offer.division ?? best.division) > here;
        const richer = p.moves === "biggest" && level(best.offer.division ?? best.division) === here && best.offer.wage > from.contract.wage * 1.3 && own < 90;
        if (up || richer) { from = acceptOffer(from, best.offer); moved = true; }
      }
    }
    const rolled = advanceSeason(from, bdor, moved).career;
    row.sacked = !!rolled.managerNews && /sacked/.test(rolled.managerNews);
    run.rows.push(row);
    c = await squads(rolled);
    if (c.contract.seasonsRemaining <= 0) c = renew(c);
    c = syncIntl(c);
    onSeason?.(c, s);
  }
  run.career = c;
  run.sessions = used.n; run.cans = used.cans ?? 0;
  return run;
}

/** A renewal with one right guess in the talks (+4%), three years, as ContractRenewal writes it. */
function renew(c: CareerState, clubCame = false): CareerState {
  const wage = wageAfterCards(c, openingWage(c, clubCame), 1, false);
  return { ...c, contract: { club: c.contract.club, ...renewalTerms(c, wage), seasonsRemaining: 3, signedSeason: c.season, ...(clubCame ? { countsAfter: c.season } : {}), ...offerClauses(c, wage, mulberry32(c.season * 71 + 13)) } };
}
