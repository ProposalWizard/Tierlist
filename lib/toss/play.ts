/** One whole kick, start to finish, with nothing drawn: for the robot, the tests and the replay. */
import { MAX_T, Sim, STEP } from "./sim";
import { Judge } from "./stars";
import { buildToys } from "./toys";
import type { Kick, Level } from "./types";

export interface Result { stars: [boolean, boolean, boolean]; in: boolean; t: number; sim: Sim; judge: Judge }

/** Kick `k` in level `l`, `wait` steps after the level's clock started. `quick`: stop as soon as the stars are settled. */
export function play(l: Level, k: Kick, wait = 0, each?: (s: Sim) => void, quick = false): Result {
  const s = new Sim(l, quick), j = new Judge(l);
  for (let i = 0; i < wait; i++) s.step();
  s.kick(k);
  for (let i = 0; i < ((l.lasts ?? MAX_T) + 3) / STEP && s.phase !== "over"; i++) { s.step(); j.read(s); each?.(s); if (quick && j.settled()) break; }
  return { stars: j.stars(), in: j.in, t: s.air, sim: s, judge: j };
}
/** Does anything in this level move by itself? (then the moment of the kick matters) */
export const moves = (l: Level) => buildToys(l).some((t) => t.clock);
