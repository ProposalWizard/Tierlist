/** The made-up career the talk pages, the stage sheets and the checker all play with: always the same people. */
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { NATIONAL_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { mulberry32 } from "@/lib/star/season";
import { autoPlay } from "@/lib/star/life/sim";
import type { CareerState, StarPlayer } from "@/lib/star/types";

export function sampleCareer(skinTone: StarPlayer["skinTone"] = "light" as StarPlayer["skinTone"]): CareerState {
  const player = { firstName: "Sam", lastName: "Carter", age: 22, skinTone, club: NATIONAL_LEAGUE_CLUBS[2], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const c = makeInitialCareer(player, [...NATIONAL_LEAGUE_CLUBS], "national_league");
  const squad = c.squad.map((p, i) => ({ ...p, age: p.age ?? [17, 29, 24, 31, 21, 26, 18, 33, 23, 27, 20, 25, 19, 30, 22, 28, 32, 24, 26, 21][i % 20], overall: p.overall ?? 58 + ((i * 7) % 20) }));
  const base = { ...c, squad, season: 3, week: 12, fame: 42, energy: 70, clubAppearances: 48, relationships: { ...c.relationships, boss: 58, team: 61, fans: 55 } };
  return autoPlay(base, 30, mulberry32(20261128));
}
