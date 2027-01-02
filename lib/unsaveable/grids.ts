/**
 * UNSAVEABLE: which grid is today's, and who is in goal.
 *
 * A keeper "knows" the most obvious names in every square and saves them. He
 * gets better through the week: Monday's knows one name a square, Sunday's
 * four. The grids themselves are picked and checked by
 * tools/unsaveable/schedule.mts.
 */
export const FIRST_DAY = "2026-12-25";

export interface Keeper { id: string; name: string; knows: number }
const PUB: Keeper = { id: "pub", name: "Pub keeper", knows: 1 };
const PRO: Keeper = { id: "pro", name: "Pro keeper", knows: 2 };
const TOP: Keeper = { id: "top", name: "Top keeper", knows: 3 };
const BEST: Keeper = { id: "best", name: "World's best", knows: 4 };
/** Monday first. */
export const KEEPERS: Keeper[] = [PUB, PUB, PRO, PRO, TOP, TOP, BEST];

/** How many of the most obvious names he saves in a square with this many answers. */
export function keeperKnows(k: Keeper, answers: number, ladder = false): number {
  if (ladder && answers < 5) return 0;     // a handful of answers: he cannot have the only one
  return Math.max(1, Math.min(k.knows, Math.floor(answers / 5)));
}

/** Today in the UK as YYYY-MM-DD: the grid changes at midnight here for everyone. */
export function ukDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
const noon = (day: string) => Date.parse(`${day}T12:00:00Z`);
/** 1 for the first day. */
export function dayNumber(day = ukDay()): number {
  return Math.max(1, Math.round((noon(day) - noon(FIRST_DAY)) / 864e5) + 1);
}
export function keeperFor(n: number, daily: boolean): Keeper {
  if (!daily) return KEEPERS[(n - 1) % 7];
  return KEEPERS[(new Date(noon(FIRST_DAY) + (n - 1) * 864e5).getUTCDay() + 6) % 7];
}

export interface GridBook { daily: string[][]; practice: string[][] }
export function parseGrids(text: string): GridBook {
  const [head, ...rows] = text.trim().split("\n");
  const grids = rows.map((r) => r.split(" "));
  return { daily: grids.slice(0, Number(head)), practice: grids.slice(Number(head)) };
}
/** Six ids: three along the crossbar, then three down the post. */
export function gridFor(book: GridBook, n: number, daily: boolean): string[] {
  const l = daily ? book.daily : book.practice;
  return l[(n - 1) % l.length];
}
