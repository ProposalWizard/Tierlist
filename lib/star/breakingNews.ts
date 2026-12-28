/**
 * BREAKING NEWS — a short pop-up, a headline and one line (Harry, 1 Oct 2026,
 * P28, P50). New Star Soccer shows "a little football news" after something
 * happens; Harry: "we can have that breaking news article of 'youngster signs
 * for Brentford' or whatever, and he's looking to take charge of the league …
 * not spoon-fed too much". Instead of the old full newspaper page.
 *
 * Used after signing for a club, and after the big events: a first goal, a
 * trophy. Nothing else.
 */
import type { CareerState, Fixture } from "./types";
import { divisionOf, leagueNameFor, type CareerDivision, relegationPlaces, isRegionalDivision, divisionBelow } from "./calendar";
import { sortLeague } from "./season";
import { shortClub } from "./media/grammar";
import { MONEY_SIGN } from "./money";

/**
 * The picture is you: the page draws your own player (BreakingNews.tsx). It used
 * to carry a face, and showed another man's (Harry's playtest, 24 Dec 2026).
 */
export interface BreakingNews {
  /** What happened: picks the big word behind you and the mood of the page. */
  kind: "signing" | "firstGoal" | "trophy" | "relegated" | "rival" | "caught";
  headline: string;
  line: string;
  club?: string;
  /** The cup you won, held up beside you (trophy only). */
  trophy?: string;
}

/** The word printed big behind your player. */
export const NEWS_WORD: Record<BreakingNews["kind"], string> = {
  signing: "Signed", firstGoal: "First goal", trophy: "Winners", relegated: "Down", rival: "Rival", caught: "Caught",
};

/**
 * The strip along the bottom: this week's real results in your division, your
 * own first. Not the headline again (the old strip only repeated it).
 */
export function newsTicker(career: Pick<CareerState, "results" | "player">): string[] {
  const all = career.results ?? [];
  const week = all.reduce((w, r) => Math.max(w, r.week), 0);
  const mine = (r: { home: string; away: string }) => r.home === career.player.club || r.away === career.player.club;
  return all.filter(r => r.week === week)
    .sort((a, b) => Number(mine(b)) - Number(mine(a)))
    .slice(0, 10)
    .map(r => `${shortClub(r.home)} ${r.hs}-${r.as} ${shortClub(r.away)}`);
}

const upper = (s: string) => s.toUpperCase();

/**
 * "Youngster signs for Brentford" — a player under 21 is a youngster.
 *
 * `next` is for a summer move: the card shows over the NEW season, but the
 * career passed in is still last season's (old division, last season's age).
 * Pass the new club's division and next season's age so the card matches
 * the HUD (playtest 22 Oct 2026: "Leo Mid, 16, … the National League" for
 * a 17-year-old joining a National League North club).
 */
export function signingNews(career: CareerState, club: string, next?: { division?: CareerDivision; age?: number }): BreakingNews {
  const p = { ...career.player, age: next?.age ?? career.player.age };
  const who = p.age <= 20 ? "Youngster" : "Player";
  const league = leagueNameFor(next?.division ?? divisionOf(career));
  return {
    kind: "signing",
    headline: upper(`${who} signs for ${shortClub(club)}`),
    line: `${p.firstName} ${p.lastName}, ${p.age}, has joined ${shortClub(club)} and wants to take charge of the ${league}.`,
    club,
  };
}

/** The rival for the Golden Ball arrives, with your first Premier League season. */
export function rivalNews(career: CareerState): BreakingNews | null {
  const r = career.goldenRival;
  if (!r) return null;
  const last = r.name.split(" ").slice(1).join(" ");
  return {
    kind: "rival",
    headline: upper(`${last} signs for ${shortClub(r.club)}`),
    line: `The new star in Europe says he will win the Golden Ball before ${career.player.lastName} does.`,
    club: r.club,
  };
}

/**
 * Caught breaking the rules (lib/star/corruption.ts). Until 25 Dec 2026 nothing said so: the money went, and the next
 * line-up simply did not have you in it.
 */
export function caughtNews(career: CareerState, act: "boots" | "bribe", c: { fine: number; suspensionWeeks: number }): BreakingNews {
  const weeks = ["no", "one", "two", "three", "four"][c.suspensionWeeks] ?? String(c.suspensionWeeks);
  return {
    kind: "caught",
    headline: upper(`${career.player.lastName} caught`),
    line: `${act === "boots" ? "In boots the FA has banned." : "Paying for an FA vote."} A ${MONEY_SIGN}${c.fine.toLocaleString("en-GB")} fine, and out for ${weeks} week${c.suspensionWeeks === 1 ? "" : "s"}.`,
    club: career.player.club,
  };
}

/** The first goal of a career. */
export function firstGoalNews(career: CareerState): BreakingNews {
  return {
    kind: "firstGoal",
    headline: upper(`${career.player.lastName} opens his account`),
    line: `A first senior goal for ${shortClub(career.player.club)}.`,
    club: career.player.club,
  };
}

/** A cup won. `competition` is the fixture's label ("FA Cup"). */
export function trophyNews(career: CareerState, competition: string): BreakingNews {
  return {
    kind: "trophy",
    headline: upper(`${shortClub(career.player.club)} win the ${competition}`),
    line: `${career.player.firstName} ${career.player.lastName} lifts the trophy.`,
    club: career.player.club, trophy: competition,
  };
}

/** Which news a played match earned: a first goal, a cup. Pure — the page queues what it returns. */
export function newsForMatch(before: CareerState, after: CareerState, fixture: Fixture, competition: string | null): BreakingNews[] {
  const out: BreakingNews[] = [];
  if ((before.careerStats?.goals ?? 0) === 0 && (after.careerStats?.goals ?? 0) > 0) out.push(firstGoalNews(after));
  if (competition && after.knockoutMessage?.startsWith("🏆")) out.push(trophyNews(after, competition));
  const down = relegationNews(after, fixture);
  if (down) out.push(down);
  return out;
}

/**
 * Relegation day (Mikey, 8 Oct 2026): the last league match is played and
 * your club has finished in the drop. Null any other time.
 */
export function relegationNews(after: CareerState, fixture: Fixture): BreakingNews | null {
  if ((fixture.kind ?? "league") !== "league") return null;
  if (after.fixtures.some(f => !f.played && (f.kind ?? "league") === "league")) return null;
  const table = sortLeague(after.league);
  const division = divisionOf(after);
  const pos = table.findIndex(t => t.name === after.player.club) + 1;
  if (pos <= 0 || pos <= table.length - relegationPlaces(division)) return null;
  const club = after.player.club;
  const below = divisionBelow(division);
  const where = division === "national_league" ? "the National League North or South"
    : below ? `the ${leagueNameFor(below)}` : "the division below";
  return {
    kind: "relegated",
    headline: upper(`${shortClub(club)} relegated`),
    line: isRegionalDivision(division)
      ? `${shortClub(club)} drop out of the league system. ${after.player.lastName} needs a new club.`
      : `Down to ${where}. ${after.player.lastName}'s wage and bonuses are cut by a quarter if he stays.`,
    club,
  };
}
