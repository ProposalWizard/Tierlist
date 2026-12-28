/**
 * MY CAREERS: THE ONE SWITCH (card D1; Harry, 28 Dec 2026: "in general D is confusing and looks bad - think it needs a
 * big revamp"). Three looks were built for him to pick from, on /star-careers-dev.
 *
 * null = the game keeps the saves it has today (the Saves panel in Settings, the Load sheet, the bars on top).
 * A look = the My careers page opens from Load, from New career when every place is taken and from one row in Settings,
 * and the one message card takes over from the bars, the two-versions screen and "Match not finished".
 * To switch the game over, this one line changes. Nothing about how a save is kept depends on it.
 */
export type CareersLook = "grounds" | "pegs" | "colours";
export const CAREERS_LOOKS: { id: CareersLook; label: string }[] = [
  { id: "grounds", label: "Your grounds" }, { id: "pegs", label: "Dressing room" }, { id: "colours", label: "Club colours" },
];

export const MY_CAREERS_LOOK: CareersLook | null = null;

/** The team trying a look in the game itself, on this device only: set and cleared on /star-careers-dev, nowhere else. */
export const CAREERS_TRY_KEY = "star-careers-try-v1";
/** The look the game uses now; null = the saves it has today. Read in the browser (the server says null). */
export function careersLook(): CareersLook | null {
  if (MY_CAREERS_LOOK) return MY_CAREERS_LOOK;
  try { const v = localStorage.getItem(CAREERS_TRY_KEY); return CAREERS_LOOKS.find((l) => l.id === v)?.id ?? null; } catch { return null; }
}
