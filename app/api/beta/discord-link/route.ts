/**
 * POST /api/beta/discord-link { t } — finish /link (Harry, 28 Nov 2026, step 4).
 * Signed in only. Checks the token the bot made (HMAC, 15 minutes,
 * DISCORD_LINK_SECRET), stores Discord ↔ account in discord_links, and gives
 * the Beta (+ Founding Player) role if you're already let in.
 *
 * → { ok: true, roles } | { ok: false, reason: "signin" | "expired" | "off" | "soon" | "error" }
 */
import { NextResponse } from "next/server";
import { verifyLinkToken } from "@/lib/discordInteractions";
import { linkDiscord } from "@/lib/beta/discordLinks";
import { whoIsAsking } from "@/lib/beta/who";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const who = await whoIsAsking();
  if (!who) return NextResponse.json({ ok: false, reason: "signin" }, { status: 401 });
  const secret = process.env.DISCORD_LINK_SECRET;
  if (!secret) return NextResponse.json({ ok: false, reason: "off" });
  const b = (await request.json().catch(() => ({}))) as { t?: unknown };
  const discordId = verifyLinkToken(b.t, secret);
  if (!discordId) return NextResponse.json({ ok: false, reason: "expired" }, { status: 400 });
  const r = await linkDiscord(who.userId, discordId);
  if (r.outcome !== "ok") return NextResponse.json({ ok: false, reason: r.outcome });
  return NextResponse.json({ ok: true, roles: r.roles });
}
