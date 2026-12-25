/**
 * lib/star/moveSavesShown.ts — who sees the save-code box in Settings
 * (card D9, 24 Dec 2026).
 *
 * Signed in, the same saves are already on every browser, the Home Screen
 * app included. The copy-and-paste code (MoveSavesPanel.tsx) is now only for
 * a game with no account: the packed phone app, and play without Google
 * sign-in. So the website hides it until one of those is open to players.
 *
 * WHEN THE PHONE APP LAUNCHES: set PHONE_APP_OUT to true. That is the whole job.
 */
import { PACKED_APP } from "@/lib/app/packed";
import { guestAccountsOn } from "@/lib/guest/config";

export const PHONE_APP_OUT = false;

export function moveSavesShown(): boolean {
  return PACKED_APP || PHONE_APP_OUT || guestAccountsOn();
}

/** The box's name and one line, for where it is being read. */
export function moveSavesWords(where: { packed: boolean; guests: boolean } = { packed: PACKED_APP, guests: guestAccountsOn() }): { title: string; note: string } {
  if (where.packed) return {
    title: "Bring in a career",
    note: "This app keeps its saves on this phone. Copy a code from the game on the website, then paste it here.",
  };
  if (where.guests) return {
    title: "Take a career with you",
    note: "Signed in with Google? Your saves are already on every browser. This code is for the offline app, or if you play without signing in.",
  };
  return {
    title: "Take a career to the phone app",
    note: "Signed in? Your saves are already on every browser. This code is only for the offline app.",
  };
}
