/**
 * CHANCES THAT FOLLOW THE MATCH (Harry, 14 Oct 2026): the drawing is put on the
 * side of the pitch the match radar says the move is on, the kind follows the
 * radar's own weights instead of the even bag, thin kinds are swapped for the
 * nearest kind with drawings, and some chances get a short build-up of passes
 * before they are yours.
 *
 * Part of the highlights rebuild, so it is the game for everyone; the Old | New
 * row went with the rebuild's switch (card M67, Dec 2026). "old" lives on for
 * measuring only: tests force it, and `?fhr=off` shows it on one page. Not a
 * three.js file. `?chances=old|new` counts only while the rebuild is off.
 */
import { fhrOn } from "./fhr/toggle";

export type ChancesMode = "old" | "new";

export const CHANCES_DEFAULT: ChancesMode = "old";
const VALUES: readonly ChancesMode[] = ["old", "new"];
export const CHANCES_NAMES: Record<ChancesMode, string> = { old: "Old", new: "New" };

export function parseChancesMode(v: string | null | undefined): ChancesMode | null {
  return v && (VALUES as readonly string[]).includes(v) ? (v as ChancesMode) : null;
}

function urlOverride(): ChancesMode | null {
  try {
    if (typeof location === "undefined") return null;
    return parseChancesMode(new URLSearchParams(location.search).get("chances"));
  } catch { return null; }
}

// The test switch lives on globalThis: tsx can load this file twice (once for
// the test's own import, once for the game file's), and both must agree.
const FORCED_KEY = "__starChancesForced";
const forcedMode = (): ChancesMode | null => (globalThis as Record<string, unknown>)[FORCED_KEY] as ChancesMode | null ?? null;

export function chancesMode(): ChancesMode {
  const forced = forcedMode();
  if (forced) return forced;
  // The rebuild (lib/star/fhr/toggle.ts) includes the new chances.
  if (fhrOn()) return "new";
  return urlOverride() ?? CHANCES_DEFAULT;
}

/** True when the new chances are switched on. */
export const newChancesOn = () => chancesMode() === "new";

/** Tests only: force a mode with no browser (null clears it). */
export function forceChancesMode(v: ChancesMode | null) {
  (globalThis as Record<string, unknown>)[FORCED_KEY] = v;
}
