/**
 * THE WORD FOR A CHANCE'S ENDING (walkthrough card M43, Harry, Dec 2026).
 * Three words said the wrong thing about who did what:
 *   the keeper HOLDS it            -> CAUGHT      (was SAVED, which now only means pushed away)
 *   a defender mis-kicks it        -> LOOSE BALL  (was MISCUED, which read as your mistake)
 *   a defender boots a loose ball  -> CLEARED     (was NOBODY THERE, which is a weak pass)
 * Words only: the engine's own result, and who gets the ball next, are untouched.
 */
import type { Ball, Outcome } from "./canvasEngine";

/** A defender got to the loose ball first and put it away (not a pass that reached nobody). */
export function defenderCleared(res: Outcome, ball: Pick<Ball, "cleared" | "settling" | "lastTouch" | "owner"> | null | undefined): boolean {
  return res === "short" && !!ball && ball.lastTouch === "defence" && (!!ball.cleared || (!!ball.settling && ball.owner === "opponent"));
}

export const MISKICK_WORD = "LOOSE BALL";
export const CAUGHT_WORD = "CAUGHT";

/** WIDE / OVER / OUT OF PLAY / NOBODY THERE / CLEARED: the endings with no save and no goal. */
export function deadBallWord(res: Outcome, ball: Parameters<typeof defenderCleared>[1]): string {
  if (res === "wide") return "WIDE";
  if (res === "over") return "OVER";
  if (res === "short") return defenderCleared(res, ball) ? "CLEARED" : "NOBODY THERE";
  return "OUT OF PLAY";
}

/** The written line that goes with CLEARED (the other endings keep their own lines). */
const CLEARED_LINES = ["A defender gets there first and boots it clear.", "Cleared. A defender wins the loose ball.", "Hacked away by a defender before anyone can reach it."];
export function clearedLine(rng: () => number): string {
  return CLEARED_LINES[Math.min(CLEARED_LINES.length - 1, Math.floor(rng() * CLEARED_LINES.length))];
}
