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
import { faceOrFake } from "./fakeFaces";
import { skinToneHex } from "./playerIdentity";

/**
 * `club` and `face` are the picture on the full-screen page: the club's crest
 * and the player's face (his own photo, else his stable fake face). Both are
 * optional — a news item with neither still shows.
 */
export interface BreakingNews { headline: string; line: string; club?: string; face?: string; /** Your skin, for the drawn head. */ skin?: string }

const faceOf = (career: CareerState) =>
  faceOrFake(career.player.portrait, `${career.player.firstName} ${career.player.lastName}`);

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
    headline: upper(`${who} signs for ${shortClub(club)}`),
    line: `${p.firstName} ${p.lastName}, ${p.age}, has joined ${shortClub(club)} and wants to take charge of the ${league}.`,
    club, face: faceOf(career), skin: skinToneHex(career.player.skinTone),
  };
}

/** The first goal of a career. */
export function firstGoalNews(career: CareerState): BreakingNews {
  return {
    headline: upper(`${career.player.lastName} opens his account`),
    line: `A first senior goal for ${shortClub(career.player.club)}.`,
    club: career.player.club, face: faceOf(career), skin: skinToneHex(career.player.skinTone),
  };
}

/** A cup won. `competition` is the fixture's label ("FA Cup"). */
export function trophyNews(career: CareerState, competition: string): BreakingNews {
  return {
    headline: upper(`${shortClub(career.player.club)} win the ${competition}`),
    line: `${career.player.firstName} ${career.player.lastName} lifts the trophy.`,
    club: career.player.club, face: faceOf(career), skin: skinToneHex(career.player.skinTone),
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
    headline: upper(`${shortClub(club)} relegated`),
    line: isRegionalDivision(division)
      ? `${shortClub(club)} drop out of the league system. ${after.player.lastName} needs a new club.`
      : `Down to ${where}. ${after.player.lastName}'s wage and bonuses are cut by a quarter if he stays.`,
    club, face: faceOf(after), skin: skinToneHex(after.player.skinTone),
  };
}
