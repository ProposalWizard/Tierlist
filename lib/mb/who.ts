/** lib/mb/who.ts — the four you can be. Mo and Pip are the round ones, Barry and Dilly the tall ones: what one of a build can wear, the other can too. */
export type Hero = 0 | 1 | 2 | 3;
export const HEROES: Hero[] = [0, 1, 2, 3], NAMES = ["Mo", "Barry", "Pip", "Dilly"] as const;
/** Their colour, for marks, puffs and sparks: deep and light. */
export const TINT: readonly (readonly [string, string])[] = [["#4f9a34", "#c4ff9a"], ["#a02a90", "#ffb4dc"], ["#c8501a", "#ffd08a"], ["#1c62c8", "#a8dcff"]];
export const isHero = (v: unknown): v is Hero => v === 0 || v === 1 || v === 2 || v === 3;
/** Nobody has this one yet. */
export const spare = (taken: readonly number[]): Hero => HEROES.find((h) => !taken.includes(h)) ?? 0;
