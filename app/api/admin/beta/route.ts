/**
 * /api/admin/beta — the beta queue for Admin → Launch (Harry, 28 Nov 2026).
 *
 * GET  → AdminSummary (queue size, invited, founding, waves, the next ten)
 * POST { action: "open-wave", size? }  → { ok, wave, invited }
 *
 * Admins only (isAdmin), service key (lib/beta/server.ts).
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { adminSummary, openWave } from "@/lib/beta/server";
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
  return NextResponse.json(await adminSummary());
}

export async function POST(request: Request) {
  const uid = await adminId();
  if (!uid) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const b = (await request.json().catch(() => ({}))) as { action?: string; size?: unknown };
  try {
    if (b.action === "open-wave") {
      const size = Number(b.size) || DEFAULT_WAVE_SIZE;
      const { wave, invited } = await openWave(size, uid);
      return NextResponse.json({ ok: true, wave, invited: invited.length });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Something went wrong" }, { status: 500 });
  }
}
