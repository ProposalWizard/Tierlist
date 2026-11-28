/**
 * Five made-up careers to see the main menu with (the test page /star-loading-dev → Main menu, the
 * stills, tests/star/mainMenu.mts). Invented players at real clubs; nothing is saved.
 */
import type { CareerState, StarPlayer } from "../types";
import { makeInitialCareer } from "../careerFlow";
import { CHAMPIONSHIP_CLUBS, NATIONAL_LEAGUE_NORTH_CLUBS, PREMIER_LEAGUE_CLUBS } from "../clubs";
import type { CareerDivision } from "../calendar";

export type SampleMenuCareer = "none" | "nonleague" | "championship" | "premier" | "legend";
export const SAMPLE_MENU_CAREERS: { id: SampleMenuCareer; label: string }[] = [
  { id: "none", label: "No save yet" },
  { id: "nonleague", label: "Non-league, season 1" },
  { id: "championship", label: "Championship, an FA Cup" },
  { id: "premier", label: "Premier League, a League Cup" },
  { id: "legend", label: "Premier League, Golden Ball" },
];

function make(first: string, last: string, club: string, clubs: readonly string[], division: CareerDivision, age: number): CareerState {
  const player = { firstName: first, lastName: last, age, skinTone: "medium", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as unknown as StarPlayer;
  return makeInitialCareer(player, [...clubs], division);
}

export function sampleMenuCareer(id: SampleMenuCareer): CareerState | null {
  if (id === "none") return null;
  if (id === "nonleague") {
    const c = make("Danny", "Ashworth", "Chester", NATIONAL_LEAGUE_NORTH_CLUBS, "national_league_north", 17);
    return { ...c, season: 1, stars: 12 };
  }
  if (id === "championship") {
    const c = make("Kai", "Mendes", "Sheffield United", CHAMPIONSHIP_CLUBS, "championship", 20);
    return { ...c, season: 3, stars: 38, trophies: [{ season: 2, competition: "FA Cup", club: "Sheffield United" }] };
  }
  if (id === "premier") {
    const c = make("Theo", "Brennan", "Newcastle United", PREMIER_LEAGUE_CLUBS, "premier", 22);
    return { ...c, season: 4, stars: 57, trophies: [{ season: 3, competition: "League Cup", club: "Newcastle United" }] };
  }
  const c = make("Leon", "Hartley", "Arsenal", PREMIER_LEAGUE_CLUBS, "premier", 26);
  return {
    ...c, season: 8, stars: 91, ballonDorWins: 1,
    trophies: [
      { season: 4, competition: "Premier League", club: "Arsenal" },
      { season: 5, competition: "FA Cup", club: "Arsenal" },
      { season: 6, competition: "Champions League", club: "Arsenal" },
      { season: 6, competition: "Premier League", club: "Arsenal" },
      { season: 7, competition: "League Cup", club: "Arsenal" },
    ],
    awards: [
      { season: 6, kind: "Golden Ball", detail: "" },
      { season: 6, kind: "Golden Boot", detail: "31 goals" },
    ],
  };
}

/** The saves list that goes with a sample (Load). */
export function sampleMenuSaves(id: SampleMenuCareer): { slot: number; empty: boolean; club?: string; playerName?: string; season?: number; starRating?: number; signed?: boolean }[] {
  const c = sampleMenuCareer(id);
  const slots: ReturnType<typeof sampleMenuSaves> = [1, 2, 3].map((slot) => ({ slot, empty: true }));
  if (c) slots[0] = { slot: 1, empty: false, club: c.player.club, playerName: `${c.player.firstName} ${c.player.lastName}`, season: c.season, starRating: c.stars ?? 1, signed: true };
  if (id === "legend") slots[1] = { slot: 2, empty: false, club: "Chester", playerName: "Danny Ashworth", season: 1, starRating: 12, signed: true };
  return slots;
}
