/**
 * THE OPENING INTRO'S CLOCK (Harry, 28 Nov 2026, 11:55: "the opening intro needs to be better and have
 * a set time past the loading time, I don't want a 0.3 second opening intro").
 *
 *   0 … reveal          the intro plays (the crest, the ball rolling in, the title's gold sweep)
 *   then                waiting: if the game is not ready yet, the last pose keeps moving (the ball
 *                       spins, the lights breathe) for as long as it takes
 *   finale              its last beat (the ball's flash, the title settles): FINALE long, started at the
 *                       later of (minHold - finale) and the moment the game is ready
 *   fade                a clean fade into the game
 *
 * So it is on the phone at least MIN_HOLD + FADE, never a blink, and never ends before the game is
 * ready. A tap skips it once SKIP_AFTER has passed: straight to the finale (if ready) — or, if still
 * loading, to the finale the moment it is ready. Pure: app/star-dev/page.tsx's Boot runs it;
 * tests/star/loadingScreens.mts walks it. Times in ms from the page's start (performance.now()).
 */
export const INTRO = {
  /** The intro is on the phone at least this long before it starts to go (ms). */
  minHold: 2800,
  /** A tap skips only after this (ms). */
  skipAfter: 1000,
  /** Its last beat (ms). */
  finale: 600,
  /** The fade into the game (ms). */
  fade: 450,
} as const;

export type IntroStage = "intro" | "finale" | "fading" | "gone";

export interface IntroClock {
  /** When the game said its first screen is ready (ms), or null. */
  readyAt: number | null;
  /** When a tap skipped it (ms; taps before skipAfter are ignored), or null. */
  skippedAt: number | null;
}

/** When the finale starts, or null while it cannot yet (still loading). */
export function finaleAt(c: IntroClock, n = INTRO): number | null {
  if (c.readyAt === null) return null;
  const skip = c.skippedAt !== null && c.skippedAt >= n.skipAfter ? c.skippedAt : null;
  const natural = Math.max(n.minHold - n.finale, c.readyAt);
  return skip !== null ? Math.max(c.readyAt, Math.min(natural, skip)) : natural;
}

export function introStage(c: IntroClock, now: number, n = INTRO): IntroStage {
  const f = finaleAt(c, n);
  if (f === null || now < f) return "intro";
  if (now < f + n.finale) return "finale";
  if (now < f + n.finale + n.fade) return "fading";
  return "gone";
}

/** May a tap skip it now? */
export const canSkip = (now: number, n = INTRO) => now >= n.skipAfter;

/** The next moment the stage can change (ms), or null until news (ready, a tap). */
export function nextIntroChange(c: IntroClock, now: number, n = INTRO): number | null {
  const f = finaleAt(c, n);
  if (f === null) return null;
  for (const t of [f, f + n.finale, f + n.finale + n.fade]) if (now < t) return t;
  return null;
}
