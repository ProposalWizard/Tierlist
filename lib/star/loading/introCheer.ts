/**
 * THE OPENING'S CHEER (Harry, 28 Nov 2026: "the lifting of the trophy, celebrations and a cheer"): the game's own
 * stadium cheer (public/sfx/crowd-cheer-stadium.mp3, Settings → Sound effects rules it) swelling up under the
 * trophy lift, then easing away with the fade. Browsers only let a page make a sound after a tap, so it plays
 * only when the phone has already been tapped on this page (navigator.userActivation), or when asked from a
 * tap (the marketing page's "Play with sound"). Never throws.
 */
import { sfxOn, sfxUrl } from "../sfx";

export const CHEER = { swell: 1.2, peak: 0.6, fade: 0.5 } as const;

/** May the cheer start now (sound on, and the page already tapped)? */
export function cheerAllowed(fromTap = false): boolean {
  if (typeof window === "undefined" || !sfxOn()) return false;
  if (fromTap) return true;
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  return !!ua?.hasBeenActive;
}

/** Start the cheer (if allowed): returns stop(), which eases it away. */
export function startIntroCheer(fromTap = false): () => void {
  if (!cheerAllowed(fromTap)) return () => {};
  try {
    const a = new Audio(sfxUrl("crowd-cheer-stadium"));
    a.volume = 0;
    void a.play().catch(() => {});
    const t0 = performance.now();
    let stopAt: number | null = null, raf = 0;
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      let v = CHEER.peak * Math.min(1, t / CHEER.swell);
      if (stopAt !== null) v *= Math.max(0, 1 - (performance.now() - stopAt) / (CHEER.fade * 1000));
      a.volume = Math.max(0, Math.min(1, v));
      if (stopAt !== null && v <= 0.001) { a.pause(); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { if (stopAt === null) stopAt = performance.now(); void raf; };
  } catch { return () => {}; }
}
