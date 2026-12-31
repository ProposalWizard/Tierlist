/**
 * THE CLOSED BETA PAGES (card A1; Harry, 30 Dec 2026: "the trailer and one kick
 * are good, the gate one could work with some changes, remove trial letter"). Which one the home shows in Coming soon and in
 * Closed beta is picked on Admin → Launch (lib/beta/launchMode.ts LOCK_PAGES);
 * nothing picked = today's cream page. Each has its own address too
 * (/beta/tunnel, /beta/trailer, /beta/kick), and all of them can
 * be looked at at any time on /beta/locked?look=1, 3 or 4 (&mode=coming_soon).
 */
import { LOCK_PAGES, rollLockPage, type LockPageId, type LockPick } from "@/lib/beta/launchMode";

export type LockLook = LockPageId;
export const LOCK_LOOKS = LOCK_PAGES;
export const lockPage = (id: LockLook) => LOCK_PAGES.find((p) => p.id === id)!;

/** What the address asks for: a look, today's page ("0"), or nothing (`saved`, the admin's pick). */
export function pickLockLook(v: string | string[] | undefined, saved: LockPick | null = null): LockLook | null {
  const s = Array.isArray(v) ? v[0] : v;
  if (s === "0") return null;
  return LOCK_LOOKS.find((l) => l.id === s)?.id ?? rollLockPage(saved);
}
