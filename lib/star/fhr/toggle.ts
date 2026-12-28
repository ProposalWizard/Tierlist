/**
 * The Full Highlights Rebuild (Harry, 19 Oct 2026): build-ups before your
 * chances, players already moving, chances that follow the match. It is simply
 * the game: on for everyone since 22 Oct 2026, and its switch is gone since
 * card M67 (Dec 2026). An "Off" still stored on a phone is ignored.
 *
 * "Off" (the match before the rebuild) lives on for measuring only: the tests
 * and scripts force it (forceFhrMode), and `?fhr=off` in a page's address gives
 * it to that page only. Nothing stores it. Test page: /star-fhr-dev.
 */
import { useSyncExternalStore } from "react";

export type FhrMode = "off" | "on";

export const FHR_DEFAULT: FhrMode = "on";

export function parseFhrMode(v: string | null | undefined): FhrMode | null {
  return v === "on" || v === "off" ? v : null;
}

function urlOverride(): FhrMode | null {
  try {
    if (typeof location === "undefined") return null;
    return parseFhrMode(new URLSearchParams(location.search).get("fhr"));
  } catch { return null; }
}

const listeners = new Set<() => void>();
// On globalThis for the same reason as newChances.ts: tsx can load this file
// twice, and a test's choice must reach the game's copy too.
const FORCED_KEY = "__starFhrForced";
const forced = (): FhrMode | null => ((globalThis as Record<string, unknown>)[FORCED_KEY] as FhrMode | null) ?? null;

export const fhrMode = (): FhrMode => forced() ?? urlOverride() ?? FHR_DEFAULT;

/** True in every match (false only while a test or a page address asks for the old one). */
export const fhrOn = () => fhrMode() === "on";

/** Tests and scripts only: force a mode for this run (null clears it). */
export function forceFhrMode(v: FhrMode | null) {
  (globalThis as Record<string, unknown>)[FORCED_KEY] = v;
  listeners.forEach((f) => f());
}

export const onFhrMode = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useFhrMode = () => useSyncExternalStore(onFhrMode, fhrMode, () => FHR_DEFAULT);
