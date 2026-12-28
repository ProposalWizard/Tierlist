/**
 * POST /api/beta/join  { ref?, source?, marketingOptIn? } — join the beta queue
 * with your signed-in account (Harry, 28 Nov 2026). Idempotent: joining again
 * changes nothing (except ticking the news box). A friend's ?ref=CODE gives
 * them 10 places, once, never yourself (lib/beta/queue.ts).
 *
 * → { ok: true, created } | { ok: false, reason: "signin" | "soon" | "error" }
 */
import { NextResponse } from "next/server";
import { overLimit, slowDown, LIMITS } from "@/lib/rateLimit";
import { joinQueue } from "@/lib/beta/server";
import { whoIsAsking } from "@/lib/beta/who";
import { LOCK_PAGES } from "@/lib/beta/launchMode";

export const dynamic = "force-dynamic";

const SOURCES = ["beta", "home", "discord", "tiktok", "instagram", "youtube", "invite", ...LOCK_PAGES.map((p) => p.source as string)];

export async function POST(request: Request) {
  const who = await whoIsAsking();
  if (!who) return NextResponse.json({ ok: false, reason: "signin" }, { status: 401 });
  if (await overLimit(request, LIMITS.betaJoin, who.userId)) return slowDown(LIMITS.betaJoin);
  const b = (await request.json().catch(() => ({}))) as { ref?: unknown; source?: unknown; marketingOptIn?: unknown };
  const source = SOURCES.includes(String(b.source)) ? String(b.source) : b.ref ? "invite" : "beta";
  try {
    const r = await joinQueue({ userId: who.userId, email: who.email, ref: b.ref, source, marketingOptIn: b.marketingOptIn === true });
    if (!r.ready) return NextResponse.json({ ok: false, reason: "soon" });
    return NextResponse.json({ ok: true, created: r.created });
  } catch (e) {
    console.error("[beta/join]", e);
    return NextResponse.json({ ok: false, reason: "error" }, { status: 500 });
  }
}
