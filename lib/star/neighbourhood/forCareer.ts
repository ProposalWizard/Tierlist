/**
 * A career's world map: its area type (the club's size and division, ./areaTypes.ts) and its layout seed
 * (the club's name), so the drive and every transition clip of one career show one neighbourhood, and a
 * transfer moves you to another. Small and pure; the chunks themselves load only with the drive or a clip.
 */
import { profileOf } from "../data/clubProfiles";
import { divisionOf } from "../calendar";
import { areaTypeFor, DIVISION_LEVEL, type AreaTypeId } from "./areaTypes";
import { mapSeedOf } from "./worldMap";

export function mapForCareer(career: { player: { club: string }; division?: Parameters<typeof divisionOf>[0]["division"] }): { area: AreaTypeId; seed: number } {
  const club = career.player.club || "";
  return { area: areaTypeFor(profileOf(club)?.clubSize, DIVISION_LEVEL[divisionOf(career)] ?? 2), seed: mapSeedOf(club) };
}
