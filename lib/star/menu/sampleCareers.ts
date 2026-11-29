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

/**
 * Each made-up player has his own look (so the menu's player can be checked against it): skin tone, hair colour,
 * head and build (Settings → Your look), a barber's cut (lib/star/barber.ts packHair: style.texture.beard.cut.shave),
 * his shop boots and what he wears (a cap, shades, a chain: lib/star/wearables.ts).
 */
interface SampleLook { skinTone: string; hairColour: string; head3d: string; body3d: string; hair?: string; boot?: { id: string; baseId: string; level: number; name: string }; items?: { id: string; baseId: string; level: number; name: string }[]; number: number }
function make(first: string, last: string, club: string, clubs: readonly string[], division: CareerDivision, age: number, look: SampleLook): CareerState {
  const player = { firstName: first, lastName: last, age, skinTone: look.skinTone, hairColour: look.hairColour, head3d: look.head3d, body3d: look.body3d, club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as unknown as StarPlayer;
  const c = makeInitialCareer(player, [...clubs], division);
  return {
    ...c, squadNumber: look.number,
    ...(look.hair ? { hair: look.hair } : {}),
    ...(look.boot ? { currentBoot: { ...c.currentBoot, ...look.boot, matches: 30 } as CareerState["currentBoot"] } : {}),
    ...(look.items ? { ownedItems: look.items as CareerState["ownedItems"] } : {}),
  };
}

export function sampleMenuCareer(id: SampleMenuCareer): CareerState | null {
  if (id === "none") return null;
  if (id === "nonleague") {
    const c = make("Danny", "Ashworth", "Chester", NATIONAL_LEAGUE_NORTH_CLUBS, "national_league_north", 17,
      { skinTone: "fair", hairColour: "fair", head3d: "h2", body3d: "c1", hair: "crew.s.1..", number: 19 });
    return { ...c, season: 1, stars: 12 };
  }
  if (id === "championship") {
    const c = make("Kai", "Mendes", "Sheffield United", CHAMPIONSHIP_CLUBS, "championship", 20,
      { skinTone: "deep", hairColour: "black", head3d: "h5", body3d: "c2", hair: "twists.k.0..", boot: { id: "speed-l2", baseId: "speed", level: 2, name: "NS-Flash" }, items: [{ id: "cap-l2", baseId: "cap", level: 2, name: "Cap" }], number: 11 });
    return { ...c, season: 3, stars: 38, trophies: [{ season: 2, competition: "FA Cup", club: "Sheffield United" }] };
  }
  if (id === "premier") {
    const c = make("Theo", "Brennan", "Newcastle United", PREMIER_LEAGUE_CLUBS, "premier", 22,
      { skinTone: "light", hairColour: "brown", head3d: "h1", body3d: "c3", hair: "manBun.w.2..", boot: { id: "power-l3", baseId: "power", level: 3, name: "NS-Thunder" }, items: [{ id: "shades-l3", baseId: "shades", level: 3, name: "Sunglasses" }, { id: "silver-l2", baseId: "silver", level: 2, name: "Silver Chain" }], number: 7 });
    return { ...c, season: 4, stars: 57, trophies: [{ season: 3, competition: "League Cup", club: "Newcastle United" }] };
  }
  const c = make("Leon", "Hartley", "Arsenal", PREMIER_LEAGUE_CLUBS, "premier", 26,
    { skinTone: "brown", hairColour: "black", head3d: "h3", body3d: "c2", hair: "fade.c.2..", boot: { id: "elite-l5", baseId: "elite", level: 5, name: "NS-Elite" }, items: [{ id: "rolex-l4", baseId: "rolex", level: 4, name: "Diamond Rolex" }, { id: "diamond-l3", baseId: "diamond", level: 3, name: "Diamond Necklace" }], number: 10 });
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
