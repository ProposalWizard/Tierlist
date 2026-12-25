/**
 * ONION BAG: which grid is today's, and who is in goal.
 *
 * Seven keepers, one for each day of the week, Monday the easiest. A keeper
 * "knows" the most obvious names in every square and saves them; the further
 * into the week, the more he knows. The grids themselves are picked and
 * checked by tools/onion-bag/schedule.mts.
 */
export const FIRST_DAY = "2026-12-25";

export interface Keeper {
  id: string; name: string; line: string; knows: number;
  /** what he says when he saves one, when you beat him, when you miss */
  saved: string[]; beaten: string[]; wide: string[];
}
/** Monday first. It is a greengrocer's league: every keeper is a vegetable. */
export const KEEPERS: Keeper[] = [
  { id: "butters", name: "Butterfingers", line: "Drops nearly everything", knows: 1, saved: ["I caught one!", "Did you see that?!", "It stuck!"], beaten: ["Oops.", "Slippery, that.", "Had it. Then didn't."], wide: ["Phew.", "I'll take that."] },
  { id: "spud", name: "Big Spud", line: "Big, brave, not that quick", knows: 1, saved: ["Eyes everywhere, me.", "Too easy.", "Even I knew him."], beaten: ["I've been mashed.", "Roasted.", "Where did he come from?"], wide: ["Row Z, pal.", "Not even close."] },
  { id: "sven", name: "Sven the Swede", line: "Calm. Tidy. A vegetable.", knows: 2, saved: ["Ja. Obviously.", "Everybody says him.", "I was already there."], beaten: ["That is... good.", "Hm. Rare.", "I did not have him."], wide: ["No.", "This is not correct."] },
  { id: "bean", name: "The Beanpole", line: "All arms and legs", knows: 2, saved: ["Long arms, mate.", "Reached it easy.", "Saw it coming."], beaten: ["Full stretch, that.", "Inches!", "Out of my reach."], wide: ["Leave it!", "Going wide. Knew it."] },
  { id: "savoy", name: "The Savoy", line: "Nobody gets in without a booking", knows: 3, saved: ["Not tonight, sir.", "He's on my list.", "Fully booked."], beaten: ["Do come in, sir.", "I stand corrected.", "He was not on my list."], wide: ["Wrong door, sir.", "Try next door."] },
  { id: "bonnet", name: "Scotch Bonnet", line: "In red-hot form", knows: 3, saved: ["Everyone kens him!", "Too obvious, pal.", "Away ye go."], beaten: ["Ya beauty.", "Fair play, pal.", "That one stung."], wide: ["Miles wide, pal.", "Naw."] },
  { id: "prof", name: "Prof. Aubergine", line: "Really does know his onions", knows: 4, saved: ["Elementary.", "Page one, that.", "I wrote the book on him."], beaten: ["I must write that down.", "Fascinating.", "Full marks."], wide: ["See me after class.", "Do your homework."] },
];

/** How many of the most obvious names he saves in a square with this many answers. */
export function keeperKnows(k: Keeper, answers: number): number {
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
