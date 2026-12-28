/**
 * THE KEEPER REMEMBERS YOUR PENALTIES (Harry's card M54, Dec 2026).
 *
 * Your last five penalties, shootouts included, are kept in the career. The
 * keeper facing your next one leans towards the side you use most: never every
 * time (penaltyKeeper.ts KICK_HABITS.cap), and not at all if you mix it up.
 * You are told AFTER the kick, never before: a warning would give away which
 * way he leans.
 *
 * The reading itself is penaltyKeeper.ts's `readKickHabits`, the one the
 * shootout test page has used since October. Pure: no React, no canvas.
 */
import { aimedCrossX, pastKickFrom, readKickHabits, type KickSide, type PastKick, type PenaltyReadSettings } from "./penaltyKeeper";
import type { Ball } from "./canvasEngine";

/** How many of your penalties he knows about. */
export const PENALTY_MEMORY = 5;

const SIDES: readonly string[] = ["left", "centre", "right"];

/** What a save holds, made safe: an old save has nothing, a damaged one loses only the bad entries. */
export function lastPenalties(saved: unknown): PastKick[] {
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((k): k is PastKick => !!k && typeof k === "object" && SIDES.includes((k as PastKick).side))
    .map((k): PastKick => ({ side: k.side, height: k.height === "high" ? "high" : "low" }))
    .slice(-PENALTY_MEMORY);
}

/** The memory after these kicks: oldest first, the last five. */
export const rememberPenalties = (saved: unknown, kicks: readonly PastKick[] | undefined): PastKick[] =>
  lastPenalties([...lastPenalties(saved), ...(kicks ?? [])]);

/** What the keeper brings to your next penalty, or undefined when he has nothing on you. */
export function studiedRead(memory: readonly PastKick[]): Partial<PenaltyReadSettings> | undefined {
  const habit = readKickHabits(memory);
  return habit.strength > 0 ? { habit } : undefined;
}

/** Where the ball you just struck is going, as one of your kicks. */
export function kickStruck(ball: Ball, goalMiddleX: number, g = 9.81): PastKick {
  const t = ball.vel.y < -0.01 ? ball.pos.y / -ball.vel.y : 0;
  const z = Math.max(0, ball.z + (ball.vz ?? 0) * t - 0.5 * g * t * t);
  return pastKickFrom(aimedCrossX(ball), goalMiddleX, z);
}

/** Which way he went, off where he started and where he is now (m). Under half a metre he stayed. */
export const keeperWent = (startX: number, x: number): KickSide => (x - startX < -0.5 ? "left" : x - startX > 0.5 ? "right" : "centre");

export interface StudiedCard {
  title: string;
  line: string;
  /** Your last kicks before this one, oldest first. */
  kicks: KickSide[];
  /** The side he had noticed. */
  side: KickSide;
  tip: string;
}

/**
 * The card after your kick, or null when his homework had nothing to do with
 * it. `memory` is what he knew BEFORE this kick.
 */
export function studiedCard(memory: readonly PastKick[], kick: PastKick, went: KickSide, result: "goal" | "saved" | "missed"): StudiedCard | null {
  const read = readKickHabits(memory);
  if (!read.side || read.strength <= 0 || went !== read.side) return null;
  const n = read.counts[read.side];
  const where = read.side === "centre" ? "down the middle" : read.side;
  const base = { line: `${n} of your last ${read.total} went ${where}`, kicks: memory.map((k) => k.side), side: read.side };
  if (result === "saved" && kick.side === read.side) return { ...base, title: "He had studied you", tip: "Mix it up next time." };
  if (result === "goal" && kick.side !== read.side) return { ...base, title: "He guessed wrong", tip: "He expected the same again." };
  return null;
}
