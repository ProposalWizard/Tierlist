/**
 * A career's world map: its area type and its layout seed, so the drive and every transition clip of one career
 * show one neighbourhood, and a transfer moves you to another. Small and pure; the chunks themselves load only
 * with the drive or a clip.
 *
 * THE STREETS BELONG TO THE CLUB, NOT THE DIVISION (Harry, 3 Dec 2026). The LAYOUT (the area type and the seed)
 * is fixed for a club: its size (the club sheets) and the division it is LISTED in in the game's starting
 * tables (lib/star/clubs.ts), never the division the career is in now. So a promotion or a relegation never
 * changes your streets; only a transfer does.
 *
 * Two things are kept apart on purpose:
 *  - `area` + `seed` = the LAYOUT: fixed for the club (the town);
 *  - `upkeep` = how well kept the same streets are: it can rise as the club does (a promotion above the club's
 *    listed division) and fall with it. A hook only: nothing draws it yet (a later job will make the same
 *    streets look richer).
 * `town` is the town's id (the club's slug): every place a story builds is stored with it
 * (lib/star/life/mapMissions.ts), so a career with several towns keeps each one's places.
 */
import { profileOf } from "../data/clubProfiles";
import { divisionOf } from "../calendar";
import * as CLUBS from "../clubs";
import { areaTypeFor, DIVISION_LEVEL, type AreaTypeId } from "./areaTypes";
import { mapSeedOf } from "./worldMap";

type CareerLike = { player: { club: string }; division?: Parameters<typeof divisionOf>[0]["division"] };

/** Each division's list in the game's starting tables, with its level (0 = Premier League … 5 = regional). */
const LISTED: [readonly string[], number][] = [
  [CLUBS.PREMIER_LEAGUE_CLUBS, 0], [CLUBS.CHAMPIONSHIP_CLUBS, 1], [CLUBS.LEAGUE_ONE_CLUBS, 2], [CLUBS.LEAGUE_TWO_CLUBS, 3],
  [CLUBS.NATIONAL_LEAGUE_CLUBS, 4], [CLUBS.NATIONAL_LEAGUE_NORTH_CLUBS, 5], [CLUBS.NATIONAL_LEAGUE_SOUTH_CLUBS, 5],
  [CLUBS.STEP3_NORTH_CLUBS, 5], [CLUBS.STEP3_SOUTH_CLUBS, 5],
];

/** The level used for a club in no English list (League One's): fixed, never the career's division. */
const UNLISTED_LEVEL = 2;

/** The division a club is listed in (its level), fixed for the club. Null: a club in no English list. */
export function clubHomeLevel(club: string): number | null {
  for (const [list, level] of LISTED) if (list.includes(club)) return level;
  return null;
}

/** The town's id: the club's name as a slug (the same slug the story book uses: life/unlocks.ts clubSlug). */
export function townIdOf(club: string): string {
  return club.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** How well kept the streets are, 0 (run down) to 4: 2 = the club where it is listed; +1 a division above that, −1 below. */
export function upkeepLevel(career: CareerLike): number {
  const home = clubHomeLevel(career.player.club || "");
  const now = DIVISION_LEVEL[divisionOf(career)] ?? 2;
  return Math.max(0, Math.min(4, 2 + ((home ?? now) - now)));
}

export function mapForCareer(career: CareerLike): { area: AreaTypeId; seed: number; town: string; upkeep: number } {
  const club = career.player.club || "";
  // a club in no English list (a made-up club) has no listed division: a fixed middle level, so its streets
  // still never change with the division the career is in
  const level = clubHomeLevel(club) ?? UNLISTED_LEVEL;
  return { area: areaTypeFor(profileOf(club)?.clubSize, level), seed: mapSeedOf(club), town: townIdOf(club), upkeep: upkeepLevel(career) };
}
