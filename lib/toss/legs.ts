/**
 * A longer level is a few kicks, one after another. Each kick is worked out as a little level of
 * its own that always starts the same way, so the robot can prove it, a miss can start again from
 * it, and winning every leg in order is winning the level.
 */
import { toLocal, toWorld } from "./shapes";
import { BALL_R, type Sim } from "./sim";
import { buildToys } from "./toys";
import type { Level, P3, Star, Toy } from "./types";
import { v3 } from "./vec";
import { viewFrom } from "./view";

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
      all.push({ ...l, id: i ? `${l.id}.${i + 1}` : l.id, then: undefined, leaves: undefined, cam: n.cam, ball: n.ball, on: n.on, reach: n.reach, loft: n.loft, ride: n.ride, chase: n.chase, target: n.target, aim: n.aim, free: i ? l.then[i - 1].free : undefined, rolls: i < legsOf(l) - 1, toys, mood: n.mood ?? l.mood, stars: l.stars.map((s) => (legOfStar(l, s) === i ? s : { ...s, need: [] })) as Level["stars"] });
    }
    made.set(l, all);
  }
  return all[k];
}
/**
 * Leg `k`, taken from where the ball really stopped at the end of the kick before (`was`, finished).
 * On something that carries the ball it is the same place on that toy. The camera goes with it.
 */
export function legFrom(l: Level, k: number, was: Sim): Level {
  const n = leg(l, k), b = was.ball.p; let p: P3 = [b.x, b.y - BALL_R, b.z];
  if (n.on) { const a = was.toy(n.on)?.deck, d = buildToys(n).find((t) => t.id === n.on)?.deck; if (a && d) { const q = toLocal(a, b), w = toWorld(d, q); p = [w.x, w.y - BALL_R, w.z]; } }
  const D = [0, 1, 2].map((i) => p[i] - n.ball[i]), mid = v3(p[0], p[1] + BALL_R, p[2]), same = n.free ? undefined : { ...n.cam, at: n.cam.at.map((x, i) => x + D[i]) as P3 };
  // stand where the level says if that works from here; if not (or it can have stopped anywhere) find the nearest place that does
  const cam = viewFrom(n, mid, same); if (!n.free) return { ...n, ball: p, cam };
  // and let a full pull carry a bit further than the target
  const m = buildToys(n).find((t) => t.id === n.target)!.mouth()!.p, far = Math.hypot(m.x - p[0], m.z - p[2]) || 1, [lo, hi] = n.free === true ? [0.35, 1.3] : n.free; return { ...n, ball: p, reach: [far * lo, far * hi], cam };
}
/** Every leg of every level, for the robot and the tests. */
export const allLegs = (ls: Level[]) => ls.flatMap((l) => Array.from({ length: legsOf(l) }, (_, k) => ({ l, k, leg: leg(l, k) })));
