/**
 * Real moment highlights: some open-play chances are a REAL moment instead of a
 * drawn one, the ball and every man where they really stood, with the real
 * seconds of play before it as the build-up (lib/star/fhr/realMomentHighlights.ts
 * says how many, and which). Harry, 20 Oct 2026; on for everyone, with no
 * switch, since card M67 (Dec 2026). An "Off" still stored on a phone is ignored.
 *
 * To take them out of the game again: REAL_MOMENTS_DEFAULT = "off" below.
 * Tests force a mode (forceRealMomentsMode); `?realmoments=on|off|every` in a
 * page's address sets it for that page only. Nothing stores it.
 */
import { fhrOn } from "./toggle";

export type RealMomentsMode = "off" | "on";

export const REAL_MOMENTS_DEFAULT: RealMomentsMode = "on";

export function parseRealMomentsMode(v: string | null | undefined): RealMomentsMode | null {
  return v === "on" || v === "off" ? v : null;
}

function urlValue(): string | null {
  try {
    if (typeof location === "undefined") return null;
    return new URLSearchParams(location.search).get("realmoments");
  } catch { return null; }
}
function urlOverride(): RealMomentsMode | null {
  const v = urlValue();
  return v === "every" ? "on" : parseRealMomentsMode(v);
}

/**
 * Testing only: `?realmoments=every` on the page makes EVERY open-play chance
 * of a real-moment kind a real one (instead of about 1 in 10 of all chances),
 * so a tester sees one at once.
 */
export const realMomentsEvery = () => urlValue() === "every";

// On globalThis like toggle.ts: tsx can load this file twice, and a test's choice must reach the game's copy.
const FORCED_KEY = "__starRealMomentsForced";
const forced = (): RealMomentsMode | null => ((globalThis as Record<string, unknown>)[FORCED_KEY] as RealMomentsMode | null) ?? null;

export const realMomentsMode = (): RealMomentsMode => forced() ?? urlOverride() ?? REAL_MOMENTS_DEFAULT;

/** True when real moments may be served (they need the rebuild's build-ups). */
export const realMomentsOn = () => fhrOn() && realMomentsMode() === "on";

/** Tests and scripts only: force a mode for this run (null clears it). */
export function forceRealMomentsMode(v: RealMomentsMode | null) {
  (globalThis as Record<string, unknown>)[FORCED_KEY] = v;
}
