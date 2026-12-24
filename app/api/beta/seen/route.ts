/** POST /api/beta/seen — the "You're in!" notice was seen; don't show it again (Harry, 28 Nov 2026). */
import { NextResponse } from "next/server";
import { markNoticeSeen } from "@/lib/beta/server";
import { whoIsAsking } from "@/lib/beta/who";

export const dynamic = "force-dynamic";

export async function POST() {
  const who = await whoIsAsking();
  if (!who) return NextResponse.json({ ok: false }, { status: 401 });
  await markNoticeSeen(who.userId);
  return NextResponse.json({ ok: true });
}
