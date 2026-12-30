/**
 * A longer level is a few kicks, one after another. Each kick is worked out as a little level of
 * its own that always starts the same way, so the robot can prove it, a miss can start again from
 * it, and winning every leg in order is winning the level.
 */
import { SETS } from "./sets";
import { toLocal, touch, toWorld } from "./shapes";
import { BALL_R, type Sim } from "./sim";
import { buildToys } from "./toys";
import type { Level, P3, Star, Toy } from "./types";
import { v3 } from "./vec";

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
      all.push({ ...l, id: i ? `${l.id}.${i + 1}` : l.id, then: undefined, leaves: undefined, cam: n.cam, ball: n.ball, on: n.on, reach: n.reach, loft: n.loft, ride: n.ride, target: n.target, free: i ? l.then[i - 1].free : undefined, rolls: i < legsOf(l) - 1, toys, mood: n.mood ?? l.mood, stars: l.stars.map((s) => (legOfStar(l, s) === i ? s : { ...s, need: [] })) as Level["stars"] });
    }
    made.set(l, all);
  }
  return all[k];
}
/** Is there anything solid at this spot? */
const solid = (l: Level, x: number, y: number, z: number, r: number) => { const p = v3(x, y, z), S = SETS[l.set]!; return y - (S.ground.hill?.(x, z, { h: 0, x: 0, z: 0 }).h ?? 0) < r || S.parts().some((c) => touch(c, p, r)); };
/**
 * Leg `k`, taken from where the ball really stopped at the end of the kick before (`was`, finished).
 * On something that carries the ball it is the same place on that toy. The camera goes with it.
 */
export function legFrom(l: Level, k: number, was: Sim): Level {
  const n = leg(l, k), b = was.ball.p; let p: P3 = [b.x, b.y - BALL_R, b.z];
  if (n.on) { const a = was.toy(n.on)?.deck, d = buildToys(n).find((t) => t.id === n.on)?.deck; if (a && d) { const q = toLocal(a, b), w = toWorld(d, q); p = [w.x, w.y - BALL_R, w.z]; } }
  if (n.free) return behind(n, p);
  const D = [0, 1, 2].map((i) => p[i] - n.ball[i]); return { ...n, ball: p, cam: { ...n.cam, at: n.cam.at.map((x, i) => x + D[i]) as P3 } };
}
/** It can have stopped anywhere: stand behind it, looking at the target, and let a full pull carry a bit further than that. */
function behind(l: Level, ball: P3): Level {
  const m = buildToys(l).find((t) => t.id === l.target)!.mouth()!.p, dx = m.x - ball[0], dz = m.z - ball[2], far = Math.hypot(dx, dz) || 1, ux = dx / far, uz = dz / far;
  const [lo, hi] = l.free === true || !l.free ? [0.35, 1.3] : l.free; let d = 0.15; while (d < 3.4 && !solid(l, ball[0] - ux * (d + 0.15), ball[1] + 1.4, ball[2] - uz * (d + 0.15), 0.25)) d += 0.15;
  // a wall right behind: look down from higher up instead. The ball sits low in the picture either way
  const up = 1.4 + (3.4 - d) * 0.5, at: P3 = [ball[0] - ux * d, ball[1] + up, ball[2] - uz * d], low = Math.atan2(up, d), high = Math.atan2(ball[1] + up - m.y, d + far), fov = Math.min(76, Math.max(58, ((low - high) * 1.45 * 180) / Math.PI)), tip = low - Math.atan(0.62 * Math.tan((fov * Math.PI) / 360));
  return { ...l, ball, reach: [far * lo, far * hi], cam: { at, look: [at[0] + ux * 6, at[1] - 6 * Math.tan(tip), at[2] + uz * 6], fov } };
}
/** Every leg of every level, for the robot and the tests. */
export const allLegs = (ls: Level[]) => ls.flatMap((l) => Array.from({ length: legsOf(l) }, (_, k) => ({ l, k, leg: leg(l, k) })));
