/**
 * 3D THAT HEALS ITSELF (Harry, 27 Nov 2026: "it just shows like a frozen screen … we should never
 * have a feature where we have to press tap to reload. If it's a bug or one-offs, then fine, but it
 * shouldn't be a consistent thing").
 *
 * The phone can take a 3D picture away at any time (Android and iOS do it when the graphics memory
 * runs short: the WebGL context is "lost"). The canvas then stays on the page but draws nothing
 * more: a frozen picture, or Chrome's grey sad-face box. Every 3D place now rebuilds itself on a
 * fresh context, without a word, up to AUTO_REBUILDS times in a short while; only after that does
 * it show its fallback ("Tap to reload 3D", the drawn garden, the old figure).
 *
 * No three.js, and no DOM needed, so tests/star/recover3d.mts can check the rule.
 */

/** Silent rebuilds a place makes before it gives up and shows its fallback. */
export const AUTO_REBUILDS = 2;
/** Losses further apart than this are one-offs: the count starts again (a phone that keeps losing
 *  the 3D stops trying; one that lost it once an hour ago still heals). */
export const HEAL_WINDOW_MS = 60_000;
/** The wait before a rebuild: lets the browser give the context back by itself first. */
export const HEAL_DELAY_MS = 1200;

/** Losses while the page is out of sight (another app, a locked phone) are the phone tidying up, not a failing 3D: this
 *  many a minute never count towards giving up (30 Dec 2026, card E8: coming back to the game found it flat). */
export const HIDDEN_FREE = 4;

export interface HealState { times: number[]; hidden?: number[] }

export function newHealState(): HealState { return { times: [] }; }

/**
 * The 3D was lost (or failed to build) at `now`. "rebuild": try again silently (the state counts it);
 * "give-up": the fallback, with its tap to reload.
 */
export function afterLoss(s: HealState, now: number, hidden = typeof document !== "undefined" && document.hidden === true): "rebuild" | "give-up" {
  if (hidden) {
    s.hidden = (s.hidden ?? []).filter((t) => now - t < HEAL_WINDOW_MS);
    if (s.hidden.length < HIDDEN_FREE) { s.hidden.push(now); return "rebuild"; }
  }
  s.times = s.times.filter((t) => now - t < HEAL_WINDOW_MS);
  if (s.times.length >= AUTO_REBUILDS) return "give-up";
  s.times.push(now);
  return "rebuild";
}

/** The player tapped "Tap to reload 3D": a fresh start, the count forgotten. */
export function healReset(s: HealState): void { s.times = []; s.hidden = []; }

/** Run a rebuild after the wait, and only once the page is on screen again: a phone will not keep a 3D picture for a page nobody sees. Returns the way to call it off. */
export function healSoon(rebuild: () => void, wait = HEAL_DELAY_MS): () => void {
  let off = false;
  const back = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", back); if (!off) rebuild(); };
  const t = setTimeout(() => { if (typeof document === "undefined" || !document.hidden) { if (!off) rebuild(); } else document.addEventListener("visibilitychange", back); }, wait);
  return () => { off = true; clearTimeout(t); if (typeof document !== "undefined") document.removeEventListener("visibilitychange", back); };
}
