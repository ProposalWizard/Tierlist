/**
 * A race: a rival with a ball of their own plays the same course beside you. Their kicks were made
 * once, in the same physics, and written down (tools/toss/race.mts), so they play the same every
 * time and every race is fair. The stars are the clock's (Level.clock): finish, finish before they
 * do, finish before they have even taken their last kick. No level uses it just now: the race is the run home (dash/).
 */
import RACES from "./race.json";

/** `at`: where their ball is, twenty times a second. `legs`: when each leg was won. `last`: when they took the kick that won it. */
export interface Race { at: [number, number, number][]; legs: number[]; last: number }
export const RACE_RATE = 20;
export const raceOf = (id: string): Race | null => (RACES as unknown as Record<string, Race>)[id] ?? null;
export const raceClock = (id: string): [number, number] => { const r = raceOf(id); return r ? [r.legs[r.legs.length - 1], r.last] : [18, 15]; };
export function rivalAt(r: Race, t: number) {
  const f = Math.min(r.at.length - 1, Math.max(0, t * RACE_RATE)), i = Math.floor(f), a = r.at[i], b = r.at[Math.min(r.at.length - 1, i + 1)], k = f - i;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k };
}
