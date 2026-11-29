/**
 * /api/admin/launch — the launch switch, for Admin → Launch (Harry, 28 Nov 2026).
 *
 * GET  → { mode, dbMode, envMode, migrationMissing }
 * POST { mode }  → { ok, mode }   (live | coming_soon | closed_beta | open_beta)
 *
 * Admins only (isAdmin). Writes the one site_settings row with the service key
 * (supabase/migrations/site_settings.sql), then clears the cached mode so the
 * home page and the game's lock follow within about a minute.
 * Before the SQL is run: GET says migrationMissing, POST answers 503.
 */
import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { parseMode, resolveMode } from "@/lib/beta/launchMode";
import { forgetLaunchMode, LAUNCH_MODE_TAG } from "@/lib/beta/launchModeServer";

export const dynamic = "force-dynamic";

const NOT_READY = "The launch switch isn't set up yet. Run supabase/migrations/site_settings.sql in the Supabase SQL Editor first.";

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

const isMissing = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /site_settings|schema cache|does not exist/i.test(e.message ?? ""));

export async function GET() {
  if (!(await adminId())) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const envMode = parseMode(process.env.NEXT_PUBLIC_LAUNCH_MODE);
  try {
    const { data, error } = await createServiceClient().from("site_settings").select("value, updated_at").eq("key", "launch_mode").maybeSingle();
    if (error) return NextResponse.json({ mode: resolveMode(null, envMode), dbMode: null, envMode, migrationMissing: isMissing(error), updatedAt: null });
    const dbMode = parseMode(data?.value);
    return NextResponse.json({ mode: resolveMode(dbMode, envMode), dbMode, envMode, migrationMissing: false, updatedAt: data?.updated_at ?? null });
  } catch {
    return NextResponse.json({ mode: resolveMode(null, envMode), dbMode: null, envMode, migrationMissing: true, updatedAt: null });
  }
}

export async function POST(request: Request) {
  const uid = await adminId();
  if (!uid) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { mode?: unknown };
  const mode = parseMode(body.mode);
  if (!mode) return NextResponse.json({ error: "Pick one of the four positions." }, { status: 400 });
  const { error } = await createServiceClient()
    .from("site_settings")
    .upsert({ key: "launch_mode", value: mode, updated_at: new Date().toISOString(), updated_by: uid }, { onConflict: "key" });
  if (error) {
    if (isMissing(error)) return NextResponse.json({ error: NOT_READY }, { status: 503 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  forgetLaunchMode();
  try { revalidateTag(LAUNCH_MODE_TAG); revalidatePath("/"); } catch { /* the cache clears itself within a minute anyway */ }
  return NextResponse.json({ ok: true, mode });
}
