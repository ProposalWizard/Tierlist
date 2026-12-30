/**
 * THE DAILY GIFT, THE BALLS AND THE TWO HELPS. (Harry, 30 Dec 2026: "make sure the reward gets better every day …
 * classic 7 day daily login things, when first starting the game you should just be playing though as to not
 * overstimulate".)
 *
 * Seven gifts in a row, each worth more than the one before, the seventh far more. The classic shape, with two kinder
 * choices: missing a day never sends you back to the start (the next gift just waits), and nothing pops up by itself.
 * On the day somebody first plays there is no gift at all: `giftsOn`.
 * Three weeks bring nine new balls; after that the same week comes round with helps in place of balls.
 * Every pick is fixed. Nothing is random and nothing here is for sale.
 */
export type LookId = "classic" | "street" | "beach" | "gold" | "leather" | "melon" | "disco" | "tennis" | "eight" | "galaxy";
/** In the order the shader knows them (components/toss/scene/ballLook.ts): never move one, only add at the end. `worth` only orders the gifts. */
export const LOOKS: { id: LookId; name: string; worth: number; /** leaves something behind it as it flies */ trail?: [number, number, number][] }[] = [
  { id: "classic", name: "The Old One", worth: 0 },
  { id: "street", name: "Wrong Sport", worth: 12 }, { id: "beach", name: "Beach Ball", worth: 20 }, { id: "gold", name: "Solid Gold", worth: 40, trail: [[2.6, 1.5, 0.3], [1.6, 0.8, 0.12], [3, 2.4, 1.2]] },
  { id: "tennis", name: "Tennis Ball", worth: 12 }, { id: "melon", name: "Watermelon", worth: 20 }, { id: "disco", name: "Disco", worth: 40, trail: [[2.6, 0.5, 1.6], [0.4, 1.7, 2.7], [2.6, 2.2, 0.6]] },
  { id: "leather", name: "1930", worth: 12 }, { id: "eight", name: "Eight Ball", worth: 20 }, { id: "galaxy", name: "Galaxy", worth: 40, trail: [[0.9, 0.5, 2.6], [2.4, 0.7, 2], [1.6, 2, 2.8]] },
];
export const lookAt = (id: string) => Math.max(0, LOOKS.findIndex((l) => l.id === id));

/** `line`: the dots show the whole kick, for one level. `magnet`: the next kick is drawn to the target. */
export interface Gift { line: number; magnet: number; ball?: LookId }
const WORTH = { line: 1, magnet: 2 };
export const worth = (g: Gift) => g.line * WORTH.line + g.magnet * WORTH.magnet + (g.ball ? LOOKS[lookAt(g.ball)].worth : 0);
const WEEKS: [LookId, LookId, LookId][] = [["street", "beach", "gold"], ["tennis", "melon", "disco"], ["leather", "eight", "galaxy"]];
/** The gift for the nth day you have come back for one (0 = the first). */
export function gift(n: number): Gift {
  const day = n % 7, balls = WEEKS[Math.floor(n / 7)];
  return ([
    { line: 1, magnet: 0 }, { line: 0, magnet: 1 }, { line: 2, magnet: 1 }, { line: 2, magnet: 3 },
    balls ? { line: 0, magnet: 0, ball: balls[0] } : { line: 4, magnet: 4 }, balls ? { line: 0, magnet: 0, ball: balls[1] } : { line: 6, magnet: 7 }, balls ? { line: 3, magnet: 3, ball: balls[2] } : { line: 12, magnet: 14 },
  ] as Gift[])[day];
}
/** Levels to have done before gifts begin: enough to know what a help is for. */
export const FIRST = 3;
export interface Gifted { /** the day the game was first played */ since: string; /** the last day a gift was taken */ last: string; /** how many have been taken */ taken: number }
/** Is there a gift to have at all yet? Never on the first day: that day is only for playing. */
export const giftsOn = (g: Gifted, today: string, done: number) => g.taken > 0 || (!!g.since && today > g.since && done >= FIRST);
/** Is today's still there? Days are compared as words, so putting the phone's clock back wins nothing. */
export const giftDue = (g: Gifted, today: string, done: number) => giftsOn(g, today, done) && today > g.last;
/** A day as the player sees it, midnight to midnight where they are. */
export const dayOf = (t: Date, ahead = 0) => { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + ahead), p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
