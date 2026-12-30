/**
 * WHEN ONE KICK KNOWS IT IS NOT A GOAL (components/home/lock/KickGame.tsx).
 * The match plays a loose ball on until it leaves the pitch: 6.6 s on average
 * after the post, over 4 s after three saves in ten (6,000 penalties, 30 Dec
 * 2026). In a match somebody may follow it in; here nobody is on the pitch. So
 * the page watches the ball (read-only) and calls the kick over as soon as the
 * ball has stopped getting nearer the goal for half a second.
 */
export interface MissWatch { near: number; x: number; z: number; since: number; steps: number; over: boolean }
/** The ball's steps the page may see in a second (the match's own fixed step). */
export const STEPS_A_SECOND = 180;
const STALL_S = 0.5;
export const newMissWatch = (): MissWatch => ({ near: Infinity, x: 0, z: 0, since: 0, steps: 0, over: false });

/** One ball step. True once: the moment the kick is over without a goal. */
export function watchBall(w: MissWatch, b: { x: number; y: number; z: number }): boolean {
  if (w.over || w.near <= 0) return false;
  w.steps++;
  if (b.y < w.near - 0.01) { w.near = b.y; w.x = b.x; w.z = b.z; w.since = 0; return false; }
  if (++w.since < STALL_S * STEPS_A_SECOND) return false;
  w.over = true;
  return true;
}
/** Off the frame, saved, or never got there: where the ball was when it turned. */
export function missWord(w: MissWatch, goal: { x1: number; x2: number }, bar: number): "post" | "saved" | "short" {
  if (w.near > 3) return "short";
  const post = Math.min(Math.abs(w.x - goal.x1), Math.abs(w.x - goal.x2)) < 0.3;
  return w.near < 0.35 && (post || Math.abs(w.z - bar) < 0.3) ? "post" : "saved";
}
