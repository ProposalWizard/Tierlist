/**
 * WHAT GOALIE MODE PAYS (Harry's card M59, Dec 2026).
 *
 * A sharp player got about £10 back per £1, as often as he liked, with stakes
 * up to £2bn. Now: ONE paid go a week. The stake is a tenth of your weekly
 * wage, so the most it can ever pay is about 1.2 weeks' wages. Every other go
 * is for fun: no stake, no money.
 *
 * Goalie Mode keeps its own ball: you ARE the keeper, which the match engine
 * does not offer (Brain RUL-ENG-009).
 */
import type { CareerState } from "./types";
import { streakMultiplier } from "./goalieMode";

/** The stake, as a share of a week's wage. */
export const GOALIE_STAKE_SHARE = 0.1;

/** Saves in a row that reach the ladder's top (12 times the stake). */
export const GOALIE_TOP_STREAK = (() => {
  let s = 1;
  while (s < 100 && streakMultiplier(s) < streakMultiplier(1000)) s++;
  return s;
})();

/** The week your one paid go belongs to. */
export const goalieWeek = (c: Pick<CareerState, "season" | "week">): string => `${c.season}-${c.week}`;

/** This week's paid go is still there. */
export const goaliePaidLeft = (c: Pick<CareerState, "season" | "week" | "goalieWeek">): boolean => c.goalieWeek !== goalieWeek(c);

/** Mark it used (the moment the run starts, so leaving half-way does not give it back). */
export const spendGoalieGo = <T extends CareerState>(c: T): T => ({ ...c, goalieWeek: goalieWeek(c) });

/** The stake for this weekly wage, whole pounds. 0 when there is no wage: then it is only for fun. */
export const goalieStake = (weeklyWage: number): number => Math.max(0, Math.round((Number.isFinite(weeklyWage) ? weeklyWage : 0) * GOALIE_STAKE_SHARE));

/** What a run of `streak` saves pays. */
export const goaliePays = (stake: number, streak: number): number => Math.round(stake * streakMultiplier(streak));
