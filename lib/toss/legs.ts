/**
 * A longer level is a few kicks, one after another. Each kick is worked out as a little level of
 * its own that always starts the same way, so the robot can prove it, a miss can start again from
 * it, and winning every leg in order is winning the level.
 */
import type { Level, Star, Toy } from "./types";

export const legsOf = (l: Level) => 1 + (l.then?.length ?? 0);
/** Which leg a star is won on. */
export const legOfStar = (l: Level, s: Star) => s.at ?? legsOf(l) - 1;

const made = new WeakMap<Level, Level[]>();
/** Leg `k` as a level. Stars that belong to another leg ask for nothing here but the ball in. */
export function leg(l: Level, k: number): Level {
  if (!l.then?.length) return l; let all = made.get(l);
  if (!all) {
    let toys = l.toys; all = [];
    for (let i = 0; i < legsOf(l); i++) {
      const n = i ? l.then[i - 1] : l;
      if (i && l.then[i - 1].toys) { const own = l.then[i - 1].toys!, ids = new Set(own.map((t: Toy) => t.id)); toys = [...toys.filter((t) => !ids.has(t.id)), ...own]; }
      all.push({ ...l, id: i ? `${l.id}.${i + 1}` : l.id, then: undefined, leaves: undefined, cam: n.cam, ball: n.ball, on: n.on, reach: n.reach, loft: n.loft, ride: n.ride, target: n.target, toys, mood: n.mood ?? l.mood, stars: l.stars.map((s) => (legOfStar(l, s) === i ? s : { ...s, need: [] })) as Level["stars"] });
    }
    made.set(l, all);
  }
  return all[k];
}
/** Every leg of every level, for the robot and the tests. */
export const allLegs = (ls: Level[]) => ls.flatMap((l) => Array.from({ length: legsOf(l) }, (_, k) => ({ l, k, leg: leg(l, k) })));
