/**
 * THE CASINO IS FOR A COMPUTER ONLY (Harry's ruling, built 30 Dec 2026).
 *
 * The packed phone app has had no casino since 5 Nov 2026 (lib/app/packed.ts);
 * a phone's web browser still opened it. Now a phone or a tablet never does.
 * Every way in asks `casinoShut` (unlocks.ts), which asks this first, so a
 * new door cannot forget it.
 *
 * A computer is a device whose main pointer is a mouse or a trackpad (a
 * laptop with a touch screen is still a computer). With no window (the
 * server, a test) the answer is yes, so nothing is decided there.
 */
export const COMPUTER_ONLY = "On a computer only";

export function casinoHere(w: Pick<Window, "matchMedia" | "navigator"> | undefined = typeof window === "undefined" ? undefined : window): boolean {
  if (!w) return true;
  try {
    if (/iPhone|iPod|Android/i.test(w.navigator?.userAgent ?? "")) return false;
    return !w.matchMedia("(hover: none) and (pointer: coarse)").matches;
  } catch { return true; }
}
