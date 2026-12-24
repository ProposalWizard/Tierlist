/**
 * NO FLASH (Harry, 28 Nov 2026, 11:40: "the loading screens are a start but sometimes they flash
 * up quickly"). When a loading screen may show, how long it stays, and its fade. Pure: the screen
 * (components/star/loading/LoadingCurtain.tsx) asks this with the clock; tests/star/transitions.mts
 * walks it.
 *
 *   ready within DELAY of the tap      → no screen at all (the place just opens)
 *   still loading at DELAY             → the screen comes up (opaque from its first frame)
 *   once up                            → it stays at least MIN_SHOWN, then fades out over FADE
 *
 * So a screen is never on the phone for less than MIN_SHOWN + FADE: never a blink.
 */
export const NO_FLASH = {
  /** Ready this soon after the wait began: no screen (ms). */
  delay: 400,
  /** Once up, at least this long before it starts to go (ms). */
  minShown: 1200,
  /** Its fade out (ms). */
  fade: 300,
} as const;

export type CurtainView = "none" | "on" | "fading";

export interface CurtainClock {
  /** When the wait began (ms, performance.now()). */
  t0: number;
  /** When the screen came up, or null while it has not. */
  shownAt: number | null;
  /** When the place said it was ready, or null while it is still loading. */
  readyAt: number | null;
}

/** What the screen is at `now`. */
export function curtainView(c: CurtainClock, now: number, n = NO_FLASH): CurtainView {
  const shown = c.shownAt ?? (c.readyAt === null || c.readyAt > c.t0 + n.delay ? c.t0 + n.delay : null);
  if (shown === null || now < shown) return "none";
  if (c.readyAt === null || now < c.readyAt) return "on";
  const goAt = Math.max(c.readyAt, shown + n.minShown);
  if (now < goAt) return "on";
  return now < goAt + n.fade ? "fading" : "none";
}

/** The next moment the view can change (ms), or null when nothing more will happen without news. */
export function nextChange(c: CurtainClock, now: number, n = NO_FLASH): number | null {
  // ready before the screen was due: it never shows
  if (c.shownAt === null && c.readyAt !== null && c.readyAt <= c.t0 + n.delay) return null;
  const shown = c.shownAt ?? c.t0 + n.delay;
  if (c.shownAt === null && now < shown) return shown;
  if (c.readyAt === null) return null;
  const goAt = Math.max(c.readyAt, shown + n.minShown);
  if (now < goAt) return goAt;
  if (now < goAt + n.fade) return goAt + n.fade;
  return null;
}

/**
 * One step of a screen's clock: what it is now, when it came up, and the next moment to look again (null = only
 * news can change it). What the screen (LoadingCurtain.tsx) runs on every tick.
 *
 * A screen that never came up (no `shownAt`) can only come up while the place is still loading and no transition
 * clip covers it; once the place is ready it never shows. THE STUCK SCREEN (sweep fix, 28 Nov 2026: house -> home
 * gym -> back left an invisible screen up 60 s+, holding the tips, the pop-ups and the match): a place that
 * blocked the page for longer than DELAY starves the timer that would have brought the screen up, so the first
 * look comes when it is already ready. `curtainView` then answers "fading" (it pretends the screen came up at
 * DELAY), which the old check (only "on") let through, with no next look: a see-through screen, up for good.
 */
export function curtainStep(c: CurtainClock, now: number, covered: boolean, n = NO_FLASH): { view: CurtainView; shownAt: number | null; next: number | null } {
  let view = curtainView(c, now, n);
  let shownAt = c.shownAt;
  if (view !== "none" && shownAt === null) {
    if (covered || c.readyAt !== null) view = "none";
    else shownAt = now;
  }
  const next = shownAt === null && c.readyAt !== null ? null : nextChange({ ...c, shownAt }, now, n);
  return { view, shownAt, next };
}
