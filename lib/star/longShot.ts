/**
 * A LONG SHOT IS A GAMBLE THAT GROWS WITH YOU (Harry, card M17, Dec 2026).
 *
 * Measured before: a shot from 27 m went in about 1 time in 5 whoever hit it
 * (20 in 100 for a new player, 23 for a top one), more often than one from a
 * tight angle. Two reasons, and this file holds both answers:
 *
 *   1. The keeper read a shot from distance WORSE than a close one
 *      (keeperBrain.ts's open-play dial). A shot from far away gives him more
 *      time, not less, so he now reads YOUR long shots properly.
 *   2. A weak shooter hit a 27 m shot almost as straight as a strong one. The
 *      further out and the lower the Technique, the wider it can go.
 *
 * Only your own shot at goal from open play, and only from distance: nothing
 * inside 18 m changes, nor a penalty, a free kick, a cross, a pass or a
 * team-mate's shot. The drawings and where players stand are untouched.
 * Measure: npx tsx scripts/chances/longShots.mts. Test: tests/star/longShotOdds.mts.
 */
import { CX, POST_L, POST_R } from "./pitch";

export const LONG_SHOT = {
  /** From this far out it starts to count (m), and from this far it counts in full. */
  from: 18,
  full: 25,
  /** How much wider it can go: added for Technique 0 and for Technique 100 (×1+). */
  wideWeak: 2,
  wideStrong: 0.2,
  /**
   * The keeper's time. A ball that takes this long to reach him (s) he reads as
   * well as `readSlow` (keeperBrain's openPlay dial: 0.55 is any other shot, 1 a
   * close one); one that takes `fast` or less he reads as `readFast`.
   */
  slow: 1.5,
  fast: 1.0,
  readSlow: 1.1,
  readFast: 0.6,
  /** The same time lets him hold it, or turn it behind, instead of spilling it: how often, at best. */
  hold: 0.85,
  /** The pace as it reaches him (m/s): this and up he cannot hold it better than usual; this and down he has it covered. */
  fierce: 24,
  gentle: 14,
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** 0 for a shot from close in, 1 for a real long shot. */
export function farOut(at: { x: number; y: number }): number {
  return clamp01((Math.hypot(at.x - CX, at.y) - LONG_SHOT.from) / (LONG_SHOT.full - LONG_SHOT.from));
}

/** Kinds that are a dead ball or a delivery: they keep their own rules. */
const NOT_A_SHOT = new Set(["penalty", "free_kick", "corner", "byline_cross", "header", "volley"]);

/**
 * How much of a long shot this strike is, 0..1. `dir` is where the arrow points:
 * a drag that is not at the goal is a pass, and never changes.
 */
export function longShotOf(kind: string, at: { x: number; y: number }, dir: { x: number; y: number }): number {
  if (NOT_A_SHOT.has(kind) || !(dir.y < -0.05)) return 0;
  const x = at.x + dir.x * (at.y / -dir.y);
  if (x < POST_L - 2.5 || x > POST_R + 2.5) return 0;
  return farOut(at);
}

/** How much wider than usual it can go: 1 = as always. */
export function longShotSpread(far: number, technique: number): number {
  const t = clamp01(technique / 100);
  return 1 + far * (LONG_SHOT.wideWeak + (LONG_SHOT.wideStrong - LONG_SHOT.wideWeak) * t);
}

/** The ball as this file needs it (canvasEngine's Ball). */
interface Struck { pos: { x: number; y: number }; vel: { x: number; y: number }; longShot?: number; shot?: boolean; youStruckAtGoal?: boolean }

/** Yours, still on its first flight, and from distance. Else 0. */
const live = (b: Struck) => (b.shot && b.youStruckAtGoal ? b.longShot ?? 0 : 0);

/** 0 = it is on him at once, 1 = he has all the time he needs. Read at the strike. */
function timeGiven(dist: number, speed: number): number {
  return clamp01((dist / Math.max(1, speed) - LONG_SHOT.fast) / (LONG_SHOT.slow - LONG_SHOT.fast));
}

/** The keeper's read of this shot, given the dial he would use for any other. */
export function longShotRead(dial: number, b: Struck): number {
  const far = live(b);
  if (far <= 0) return dial;
  const t = timeGiven(Math.hypot(b.pos.x - CX, b.pos.y), Math.hypot(b.vel.x, b.vel.y));
  const want = LONG_SHOT.readFast + (LONG_SHOT.readSlow - LONG_SHOT.readFast) * t;
  return dial + (Math.max(dial, want) - dial) * far;
}

/** How likely he is to hold it or turn it behind rather than spill it, on top of his usual, 0..1. `speed` = as it reaches him. */
export function longShotHold(b: Struck, speed: number): number {
  const far = live(b);
  if (far <= 0) return 0;
  return far * LONG_SHOT.hold * clamp01((LONG_SHOT.fierce - speed) / (LONG_SHOT.fierce - LONG_SHOT.gentle));
}
