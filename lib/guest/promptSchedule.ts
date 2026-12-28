/**
 * lib/guest/promptSchedule.ts — WHEN a guest is asked to sign in, and which reason the card gives.
 * Pure, so tests/star/guestCampaign.mts can check it without a browser.
 *
 * Harry, 28 Dec 2026: "we can give the option without forcing it - and give incentives once in game to sign in". That
 * replaces the older rule (25 Oct 2026: from day 7, asked every day). Now, on Home only and at most once a session:
 *
 *  - after the first win: once ever;
 *  - after the first season: once ever;
 *  - after scoring Today's goal: at most once a week.
 *
 * "That Google account is taken" always shows straight away (handled by the card itself, not here), and Settings and
 * the main menu always have a way to sign in. Never a lock-out, a countdown or a warning.
 */
import type { CareerState } from "@/lib/star/types";

export type GuestMoment = "first-win" | "first-season" | "daily-goal";

/** Days between two cards after Today's goal. */
export const DAILY_GOAL_EVERY_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The good moments this career is at now. `today` is the goal's own day (UTC, "2026-11-02"). */
export function guestMoments(career: Pick<CareerState, "headToHead" | "seasonHistory" | "dailyGoalDay" | "retired"> | null, today: string): GuestMoment[] {
  if (!career) return [];
  const out: GuestMoment[] = [];
  if ((career.seasonHistory?.length ?? 0) >= 1) out.push("first-season");
  else if (Object.values(career.headToHead ?? {}).some((h) => h.wins > 0)) out.push("first-win");
  if (career.dailyGoalDay === today) out.push("daily-goal");
  return out;
}

/**
 * Which card, if any.
 * @param moments      guestMoments
 * @param seen         the once-ever ones already shown
 * @param lastDailyGoal  when the Today's goal card last showed (ms), or null
 * @param askedThisSession  one card a session, whichever it was
 */
export function pickGuestPrompt(o: {
  moments: readonly GuestMoment[];
  seen: readonly string[];
  lastDailyGoal: number | null;
  askedThisSession: boolean;
  now: number;
}): GuestMoment | null {
  if (o.askedThisSession) return null;
  const once = o.moments.find((m) => m !== "daily-goal" && !o.seen.includes(m));
  if (once) return once;
  if (!o.moments.includes("daily-goal")) return null;
  // (a clock turned back reads as "just asked": it waits)
  return o.lastDailyGoal === null || o.now - o.lastDailyGoal >= DAILY_GOAL_EVERY_DAYS * DAY_MS ? "daily-goal" : null;
}
