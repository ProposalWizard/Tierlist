/**
 * GET /api/beta/status — your place in the beta (Harry, 28 Nov 2026).
 *
 * → { mode, signedIn, role, canPlay, ready, joined, position, queued, wavesAway,
 *     invited, founding, refCode, noticeSeen, wave, friends }
 * Read by /beta, the "You're in!" notice and the game's lock screen.
 * Signed out (or a guest): signedIn false, nothing else looked up.
 */
import { NextResponse } from "next/server";
import { getLaunchMode } from "@/lib/beta/launchModeServer";
import { canPlayGame } from "@/lib/beta/launchMode";
import { statusFor } from "@/lib/beta/server";
import { whoIsAsking } from "@/lib/beta/who";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode = await getLaunchMode();
  const who = await whoIsAsking(true);
  if (!who) {
    return NextResponse.json({ mode, signedIn: false, role: "player", canPlay: canPlayGame(mode, { signedIn: false, role: "player", invited: false }), ready: true, joined: false }, { headers: { "Cache-Control": "no-store" } });
  }
  const s = await statusFor(who.userId);
  return NextResponse.json(
    { mode, signedIn: true, role: who.role, canPlay: canPlayGame(mode, { signedIn: true, role: who.role, invited: s.invited }), ...s },
    { headers: { "Cache-Control": "no-store" } },
  );
}
