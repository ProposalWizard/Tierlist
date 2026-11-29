/**
 * /api/admin/beta — the beta queue for Admin → Launch (Harry, 28 Nov 2026).
 *
 * GET  → AdminSummary (queue size, invited, founding, waves, the next ten) + { codesReady, codes }
 * POST { action: "open-wave", size? }              → { ok, wave, invited, notes }
 *      (then: emails, Discord DMs and roles, and "Wave N is open" in #announcements)
 * POST { action: "make-codes", count, note, maxUses? } → { ok, codes }
 * POST { action: "set-code-active", code, active } → { ok }
 *
 * Admins only (isAdmin), service key (lib/beta/server.ts).
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { adminSummary, listCodes, makeCodes, openWave, setCodeActive } from "@/lib/beta/server";
import { announceWave, notifyInvited } from "@/lib/beta/notify";
import { DEFAULT_WAVE_SIZE } from "@/lib/beta/queue";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function adminId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !(await isAdmin(user.id))) return null;
    return user.id;
  } catch {
    return null;
  }
}

export async function GET() {
  if (!(await adminId())) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const [summary, codes] = await Promise.all([adminSummary(), listCodes()]);
  return NextResponse.json({ ...summary, codesReady: codes.ready, codes: codes.codes });
}

export async function POST(request: Request) {
  const uid = await adminId();
  if (!uid) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const b = (await request.json().catch(() => ({}))) as { action?: string; size?: unknown };
  try {
    if (b.action === "open-wave") {
      const size = Number(b.size) || DEFAULT_WAVE_SIZE;
      const { wave, invited } = await openWave(size, uid);
      const told = await notifyInvited(invited);
      const posted = await announceWave(wave, invited.length);
      return NextResponse.json({ ok: true, wave, invited: invited.length, notes: [told, posted].filter(Boolean).join(" ") });
    }
    if (b.action === "make-codes") {
      const x = b as { count?: unknown; note?: unknown; maxUses?: unknown };
      const codes = await makeCodes(Number(x.count) || 1, typeof x.note === "string" ? x.note : "", uid, Number(x.maxUses) || 1);
      return NextResponse.json({ ok: true, codes });
    }
    if (b.action === "set-code-active") {
      const x = b as { code?: unknown; active?: unknown };
      if (typeof x.code !== "string") return NextResponse.json({ error: "Which code?" }, { status: 400 });
      await setCodeActive(x.code, x.active === true);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Something went wrong" }, { status: 500 });
  }
}
