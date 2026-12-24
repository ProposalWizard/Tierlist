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
 *
 * TAP TO START (Harry, 28 Nov 2026, 14:05: "that intro is great, then click to get into the main menu"):
 * with `holdForTap`, after its last beat the intro holds on its final frame (still moving) with "Tap to
 * start" until a tap (`startedAt`), then the same fade, onto the main menu (components/star/menu/). The
 * intro's own timing above is unchanged; the hold only comes after it.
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

export type IntroStage = "intro" | "finale" | "tap" | "fading" | "gone";

export interface IntroClock {
  /** When the game said its first screen is ready (ms), or null. */
  readyAt: number | null;
  /** When a tap skipped it (ms; taps before skipAfter are ignored), or null. */
  skippedAt: number | null;
  /** Hold on the final frame with "Tap to start" after the last beat (the New UI's main menu follows). */
  holdForTap?: boolean;
  /** When "Tap to start" was tapped (ms), or null. */
  startedAt?: number | null;
}

/** When the finale starts, or null while it cannot yet (still loading). */
export function finaleAt(c: IntroClock, n = INTRO): number | null {
  if (c.readyAt === null) return null;
  const skip = c.skippedAt !== null && c.skippedAt >= n.skipAfter ? c.skippedAt : null;
  const natural = Math.max(n.minHold - n.finale, c.readyAt);
  return skip !== null ? Math.max(c.readyAt, Math.min(natural, skip)) : natural;
}

/** When the fade starts, or null while it cannot yet (loading, or waiting on "Tap to start"). */
export function fadeAt(c: IntroClock, n = INTRO): number | null {
  const f = finaleAt(c, n);
  if (f === null) return null;
  const end = f + n.finale;
  if (!c.holdForTap) return end;
  return c.startedAt == null ? null : Math.max(end, c.startedAt);
}

export function introStage(c: IntroClock, now: number, n = INTRO): IntroStage {
  const f = finaleAt(c, n);
  if (f === null || now < f) return "intro";
  if (now < f + n.finale) return "finale";
  const fa = fadeAt(c, n);
  if (fa === null || now < fa) return "tap";
  if (now < fa + n.fade) return "fading";
  return "gone";
}

/** May a tap skip it now? */
export const canSkip = (now: number, n = INTRO) => now >= n.skipAfter;

/** The next moment the stage can change (ms), or null until news (ready, a tap). */
export function nextIntroChange(c: IntroClock, now: number, n = INTRO): number | null {
  const f = finaleAt(c, n);
  if (f === null) return null;
  const fa = fadeAt(c, n);
  for (const t of [f, f + n.finale, fa, fa === null ? null : fa + n.fade]) {
    if (t === null) return null;
    if (now < t) return t;
  }
  return null;
}
