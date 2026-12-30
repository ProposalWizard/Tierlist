/**
 * lib/guest/deviceGuest.ts: A GUEST ON THIS DEVICE (card C1, "play first").
 *
 * Somebody who tapped Play now on the website without an account. Their careers live in this browser under the game's
 * signed-out scope (ANON_SCOPE), exactly as the phone app keeps its own, so nothing is sent anywhere. Signing in moves
 * them into the account (bringIn.ts). The phone app is not one: it has its own screens (lib/app).
 */
import { PACKED_APP } from "@/lib/app/packed";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";
import { ANON_SCOPE, MAX_SAVE_SLOTS, peekSlotCareer } from "@/lib/star/storage";
import { playFirstOn } from "./config";

const FLAG = "kib-device-guest-v1";

export function guestCareersHere(): boolean {
  for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) if (peekSlotCareer(ANON_SCOPE, slot)) return true;
  return false;
}

/** Tapped Play now here, or has a career here from before signing in. (Call it signed out.) */
export function deviceGuestHere(): boolean {
  if (!playFirstOn() || PACKED_APP) return false;
  try { if (localStorage.getItem(FLAG) === "1") return true; } catch { return false; }
  // A developer's copy keeps its test careers in the same place: only a real tap on Play now makes a guest there.
  return !offlineDevPlayEnabled() && guestCareersHere();
}

export function startDeviceGuest(): void {
  try { localStorage.setItem(FLAG, "1"); } catch { /* private window: they play, and are asked again next time */ }
}

export function endDeviceGuest(): void {
  try { localStorage.removeItem(FLAG); } catch { /* ignore */ }
}
