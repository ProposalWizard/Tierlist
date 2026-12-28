/**
 * FOUR ATTEMPTS AT THE CLOSED BETA PAGE (card A1; Harry, 28 Dec 2026: "I'd
 * like to see some different attempts … trying to be more creative in general").
 *
 * Seen only at /beta/locked?look=1..4 (add &mode=coming_soon for those words).
 * The live lock screen (middleware.ts) never passes `look`, so players keep
 * today's page until Harry picks. To make one the page: set LOCK_LOOK below.
 */
export type LockLook = "1" | "2" | "3" | "4";
export const LOCK_LOOKS: { id: LockLook; name: string }[] = [
  { id: "1", name: "The tunnel" },
  { id: "2", name: "The trial letter" },
  { id: "3", name: "The trailer" },
  { id: "4", name: "One kick" },
];

/** The look players get. null = today's cream page. */
export const LOCK_LOOK: LockLook | null = null;

/** What the address asks for: a look, today's page ("0"), or nothing (LOCK_LOOK). */
export function pickLockLook(v: string | string[] | undefined): LockLook | null {
  const s = Array.isArray(v) ? v[0] : v;
  if (s === "0") return null;
  return LOCK_LOOKS.find((l) => l.id === s)?.id ?? LOCK_LOOK;
}
