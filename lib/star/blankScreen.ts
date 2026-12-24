/**
 * THE BLANK-SCREEN GUARD LEAVES A NOTE (Everything Left W29).
 *
 * app/star-dev/page.tsx sends you Home when a screen has nothing to draw. That
 * is a real bug hiding behind a safe landing, so each time it happens it is
 * reported through what the site already has: PostHog ("star_blank_screen",
 * only after Accept on cookies) and Sentry (only once a DSN is set). With
 * neither, only the browser console hears it. Never throws, and the same
 * screen is reported once per visit. No name, no save: the screen, the season
 * and the week.
 */
import { posthogClient } from "@/components/PostHogProvider";

const told = new Set<string>();

export function reportBlankScreen(phase: string, at: { season: number; week: number }): void {
  if (told.has(phase)) return;
  told.add(phase);
  const note = { screen: phase, season: at.season, week: at.week };
  console.warn("[blank screen] nothing to draw, sent Home:", note);
  void posthogClient().then((ph) => ph?.capture("star_blank_screen", note)).catch(() => {});
  if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
    void import("@sentry/nextjs").then((S) => S.captureMessage(`Blank screen: ${phase}`, { level: "warning", extra: note })).catch(() => {});
  }
}
