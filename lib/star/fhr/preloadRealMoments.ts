/**
 * Fetch the real moments quietly while you are on the career's screens, so the
 * first match already has them (card M67). About 1.5 MB: it waits until the
 * screen has settled and the phone is idle, and a phone on data saver is left
 * alone (its matches then use the drawn chances until one asks for them).
 */
import { loadRealMomentPool } from "./realMomentHighlights";
import { realMomentsOn } from "./realMomentToggle";

export const REAL_MOMENT_PRELOAD_MS = 6000;

/** Start the wait; the returned function stops it. */
export function preloadRealMoments(): () => void {
  if (typeof window === "undefined" || !realMomentsOn()) return () => {};
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return () => {};
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
  const t = window.setTimeout(() => {
    const go = () => { void loadRealMomentPool(); };
    if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 8000 }); else go();
  }, REAL_MOMENT_PRELOAD_MS);
  return () => window.clearTimeout(t);
}
