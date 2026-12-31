import { NextResponse } from "next/server";
import { isTester } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { clean, type Row } from "@/lib/star/live/board";

/**
 * PRO CAREER, THE TABLE. POST your bests, get everyone's back. The team and
 * testers only, like the page. A best never goes down. Table:
 * supabase/migrations/pro_career_board.sql; before it runs this answers
 * `off: "notReady"` and the game says so.
 */
export const dynamic = "force-dynamic";
const TABLE = "pro_career_board";
interface Kept { user_id: string; best_cups: number; level: number; club: string | null; day: string | null; day_best: number }
const missing = (e: { code?: string } | null) => e?.code === "42P01" || e?.code === "PGRST205";

export async function POST(req: Request) {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) return NextResponse.json({ off: "signedOut" });
  if (!(await isTester(user.id))) return NextResponse.json({ off: "noAccess" }, { status: 403 });
  const today = new Date().toISOString().slice(0, 10), sent = clean(await req.json().catch(() => null), today);
  if (!sent) return NextResponse.json({ error: "Those scores don't look right." }, { status: 400 });

  const db = createServiceClient(), { data: old, error } = await db.from(TABLE).select("*").eq("user_id", user.id).maybeSingle<Kept>();
  if (error) return missing(error) ? NextResponse.json({ off: "notReady" }) : NextResponse.json({ error: "Could not read the table." }, { status: 500 });
  if (sent.cups > 0 || sent.level > 1 || sent.dayBest > 0) {
    const { error: e } = await db.from(TABLE).upsert({ user_id: user.id, best_cups: Math.max(old?.best_cups ?? 0, sent.cups), level: Math.max(old?.level ?? 1, sent.level), club: sent.club ?? old?.club ?? null, day: today, day_best: Math.max(old?.day === today ? old.day_best : 0, sent.dayBest), updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (e) return NextResponse.json({ error: "Could not save your score." }, { status: 500 });
  }
  const { data: all, error: e2 } = await db.from(TABLE).select("user_id, best_cups, level, club, day, day_best").order("best_cups", { ascending: false }).limit(100).returns<Kept[]>();
  if (e2) return NextResponse.json({ error: "Could not read the table." }, { status: 500 });
  const { data: who } = await db.from("user_profiles").select("id, username").in("id", (all ?? []).map((r) => r.user_id)), name = new Map(((who ?? []) as { id: string; username: string | null }[]).map((w) => [w.id, w.username]));
  const rows: Row[] = (all ?? []).map((r) => ({ name: name.get(r.user_id) || "Player", cups: r.best_cups, level: r.level, club: r.club, day: r.day === today ? r.day_best : 0, me: r.user_id === user.id }));
  return NextResponse.json({ rows });
}
