/**
 * The rating for online games (Elo). Sums only: no clock, no luck, nothing stored.
 * Everybody begins on 1000. Beat somebody better and you gain more; the other one loses what the same sum gives him.
 * The first ten games move you twice as far, so you get to your real number quickly.
 */
export const START = 1000, FLOOR = 100, FIRST = 10, QUICK = 40, STEADY = 20;
export interface Standing { rating: number; games: number; won: number }
export const fresh = (): Standing => ({ rating: START, games: 0, won: 0 });
/** how likely the first is to beat the second, 0 to 1. 400 points apart is ten to one */
export const chanceOf = (mine: number, his: number) => 1 / (1 + 10 ** ((his - mine) / 400));
const reach = (games: number) => (games < FIRST ? QUICK : STEADY);
/** your new number after one game. A win is always worth at least 1, a loss always costs at least 1, and nobody falls below the floor */
export function after(me: Standing, his: number, won: boolean): number {
  const by = reach(me.games) * ((won ? 1 : 0) - chanceOf(me.rating, his)), step = won ? Math.max(1, Math.round(by)) : Math.min(-1, Math.round(by));
  return Math.max(FLOOR, me.rating + step);
}
/** both new numbers, each worked out from what the two were before the game */
export const settle = (a: Standing, b: Standing, winner: 0 | 1): [number, number] => [after(a, b.rating, winner === 0), after(b, a.rating, winner === 1)];
