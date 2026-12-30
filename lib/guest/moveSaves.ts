/**
 * lib/guest/moveSaves.ts — which guest ACCOUNT's careers to bring into an older account.
 *
 * Only with guest accounts on, and only for the one case linkIdentity can't
 * handle: the player taps "Save your career", picks a Google account that
 * ALREADY has a Knowitball account, and signs in to that one instead. The
 * guest's careers are on this device (that's where they were played), so
 * before leaving for Google we note the guest's id. When the game opens on
 * the real account, lib/guest/bringIn.ts moves them in, like a guest's who
 * never had an account. The note stays until the last one is in.
 */

const MOVE_NOTE = "kib-guest-move-from-v1";

export function rememberGuestForMove(guestId: string): void {
  try { localStorage.setItem(MOVE_NOTE, guestId); } catch { /* nothing to move later */ }
}

export function guestIdToMove(): string | null {
  try { return localStorage.getItem(MOVE_NOTE); } catch { return null; }
}
export function forgetGuestToMove(): void {
  try { localStorage.removeItem(MOVE_NOTE); } catch { /* ignore */ }
}
