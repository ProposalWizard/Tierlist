/**
 * POST /api/beta/code { code } — type a one-use beta code on /beta (Harry, 28 Nov 2026).
 * Signed in only. A good code lets you in at once, then the email, the Discord
 * DM and roles follow (lib/beta/notify.ts).
 *
 * → { ok: true, outcome: "in" | "already" } | { ok: false, outcome: "unknown" | "used" | "off" | "soon" | "bad" | "signin" }
 */
import { NextResponse } from "next/server";
import { overLimit, slowDown, LIMITS } from "@/lib/rateLimit";
import { redeemCode } from "@/lib/beta/server";
import { notifyInvited } from "@/lib/beta/notify";
import { whoIsAsking } from "@/lib/beta/who";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const who = await whoIsAsking();
  if (!who) return NextResponse.json({ ok: false, outcome: "signin" }, { status: 401 });
  if (await overLimit(request, LIMITS.betaCode, who.userId)) return slowDown(LIMITS.betaCode);
  const b = (await request.json().catch(() => ({}))) as { code?: unknown };
  try {
    const r = await redeemCode({ userId: who.userId, email: who.email, code: b.code });
    if (r.outcome === "in" && r.person) await notifyInvited([r.person]);
    return NextResponse.json({ ok: r.outcome === "in" || r.outcome === "already", outcome: r.outcome });
  } catch (e) {
    console.error("[beta/code]", e);
    return NextResponse.json({ ok: false, outcome: "unknown" }, { status: 500 });
  }
}
