/**
 * WHAT A SHARED CAREER'S LINK SAYS (X30, Harry 30 Dec 2026: "One share picture for a career link").
 * The words and numbers of the picture a chat app shows for knowitball.co.uk/legend/CODE, and its title.
 * Pure: the drawing is legendPicture.tsx, the reading is app/legend/[code]/readShare.ts.
 */
import type { HallCard } from "../hallOfFame";
import { CLUB_SHORT_NAMES } from "../clubs";

export interface LegendFacts { name: string; line: string; title: string; numbers: { label: string; value: string }[]; words: string }

const whole = (n: unknown): number => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
const one = (n: number, a: string, b: string) => (n === 1 ? a : b);

/** Null when the card is not one: the link then shows the game's own picture. */
export function legendFacts(card: Partial<HallCard> | null | undefined): LegendFacts | null {
  const name = typeof card?.name === "string" ? card.name.trim().slice(0, 40) : "";
  if (!card || !name) return null;
  const apps = whole(card.apps), goals = whole(card.goals), assists = whole(card.assists), trophies = whole(card.trophies), balls = whole(card.ballonDors), seasons = whole(card.seasons), from = whole(card.firstYear);
  const club = typeof card.mainClub === "string" ? CLUB_SHORT_NAMES[card.mainClub] ?? card.mainClub : "";
  const numbers = [
    { label: one(apps, "Game", "Games"), value: String(apps) },
    { label: one(goals, "Goal", "Goals"), value: String(goals) },
    { label: one(assists, "Assist", "Assists"), value: String(assists) },
    { label: one(trophies, "Trophy", "Trophies"), value: String(trophies) },
    // The award is the Golden Ball in the game. Only shown when he won one.
    ...(balls ? [{ label: one(balls, "Golden Ball", "Golden Balls"), value: String(balls) }] : []),
  ];
  return {
    name,
    line: [club, seasons ? `${seasons} ${one(seasons, "season", "seasons")}` : "", from && seasons ? `${from} to ${from + seasons}` : ""].filter(Boolean).join("  ·  "),
    title: (typeof card.title === "string" ? card.title : "").replace(/Ballon d['’]Or/gi, "Golden Ball").slice(0, 48),
    numbers,
    words: `${goals} ${one(goals, "goal", "goals")}, ${trophies} ${one(trophies, "trophy", "trophies")}${club ? `, a ${club} career` : ""}. Compare it with yours in Road to the Golden Ball.`,
  };
}
