import { createClientFor } from "@/lib/supabase/forRequest";
import { createServiceClient } from "@/lib/supabase/service";
import { isGuestUser } from "@/lib/guest/config";
import { readSaveBody } from "@/lib/star/saveBodyServer";
import { looksLikeCareer } from "@/lib/star/saveGuard";
import {
  keepAccountBackup, listAccountBackups, readAccountBackup, type HistoryDb, type HistoryWriter,
} from "@/lib/star/accountHistory";
import { NextResponse } from "next/server";

/**
 * /api/star/career/history — backups kept with the account (cards D4, D8;
 * lib/star/accountHistory.ts). Table: star_career_history.sql, PENDING.
 *
 *   GET          { on, backups } headlines only. on: false = no table yet,
 *                signed out, or a guest: backups stay on the device.
 *   GET ?id=     { career } one whole save, the player's own only.
 *   POST { slot, why, career }   { ok } true only when a copy is really kept.
 */
export const dynamic = "force-dynamic";
const NO_STORE = { headers: { "Cache-Control": "no-store" } };

export async function GET(req: Request) {
  try {
    const supabase = await createClientFor(req);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || isGuestUser(user)) return NextResponse.json({ on: false, backups: [] }, NO_STORE);
    const db = supabase as unknown as HistoryDb;
    const id = new URL(req.url).searchParams.get("id");
    if (id === null) return NextResponse.json(await listAccountBackups(db, user.id), NO_STORE);
    const career = await readAccountBackup(db, user.id, id);
    if (!career) return NextResponse.json({ career: null }, { status: 404 });
    // The server's own notes never go back to the game (app/api/star/career/route.ts forClient).
    const { serverGuard: _g, ...rest } = career as Record<string, unknown>;
    void _g;
    return NextResponse.json({ career: rest }, NO_STORE);
  } catch (e) {
    console.error("[star/career/history] read failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Couldn't read your backups" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClientFor(req);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || isGuestUser(user)) return NextResponse.json({ ok: false });
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ ok: false });
    const body = await readSaveBody(req) as { slot?: unknown; why?: unknown; career?: unknown } | null;
    const slot = Number(body?.slot);
    if (!Number.isInteger(slot) || slot < 1 || slot > 3 || !looksLikeCareer(body?.career)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const ok = await keepAccountBackup(
      createServiceClient() as unknown as HistoryWriter, supabase as unknown as HistoryDb,
      user.id, slot, typeof body?.why === "string" ? body.why : "", body.career,
    );
    return NextResponse.json({ ok });
  } catch (e) {
    console.warn("[star/career/history] not kept:", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
