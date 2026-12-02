/**
 * GOAL RECREATION v2 — where each take starts and where each camera takes over
 * (plan seconds), shared by the picture (components/star/GoalRecreate3Dv2.tsx)
 * and the edit's timings (scripts/matchday/plan-times2.mts).
 */
import type { GoalPlan } from "./plan";

/** The replay's speed. */
export const SLOW2 = 0.45;
/** Seconds of celebration after the plan's own end. */
export const CELEB_EXTRA = 0.6;

/** Where the film starts and where each camera takes over (plan seconds). Shared with the composer via window.__goalPlan2. */
export function cutsOf(plan: GoalPlan, hasAssist: boolean) {
  const filmStart = Math.max(0, plan.start - 0.5);
  const toPro = hasAssist ? Math.min(plan.tContact - 0.55, Math.max(filmStart + 1.2, plan.tContact - 1.05)) : Math.max(filmStart + 1.0, plan.tContact - 1.0);
  const toLine = plan.tContact + 0.04;
  const toHero = plan.tGoal + 0.75;
  const end = plan.duration + CELEB_EXTRA;
  const replayFrom = Math.max(0, plan.tContact - 0.5); // shorter and tighter (Harry: "the speed is too slow")
  const replayTo = plan.tGoal + 0.3;
  return { filmStart, toPro, toLine, toHero, end, replayFrom, replayTo };
}

