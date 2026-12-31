import { createClient } from "@/lib/supabase/server";
import { isGuestUser } from "@/lib/guest/config";
import { cleanName } from "@/lib/gaffers/net/room";
import { merge, share, tidy } from "@/lib/mb/save";
import { NextResponse } from "next/server";
/**
 * /api/mb/save — Mo and Barry's worlds on the player's account (table mb_saves, supabase/migrations/mb_saves.sql).
 * GET gives the save; PUT puts what is sent together with what is there, so nothing done on another device is lost.
 * Signed out, a guest, or no table yet: { mode: "device" } and the game keeps everything on the device.
 */
export const dynamic = "force-dynamic";
const MOST = 200_000, device = () => NextResponse.json({ mode: "device" }), no = { headers: { "Cache-Control": "no-store" } };
const noTable = (e: { code?: string }) => e.code === "42P01" || e.code === "PGRST205";
async function who() { const db = await createClient(), { data: { user } } = await db.auth.getUser(); return user && !isGuestUser(user) ? { db, user } : null; }
export async function GET() {
  const w = await who(); if (!w) return device(); const { data, error } = await w.db.from("mb_saves").select("save").eq("user_id", w.user.id).maybeSingle();
  if (error) { if (noTable(error)) return device(); console.error("[mb/save] read:", error.message); return NextResponse.json({ error: "Couldn't read" }, { status: 500 }); }
  return NextResponse.json({ mode: "account", by: w.user.id, name: cleanName((w.user.user_metadata as { username?: unknown } | undefined)?.username), save: data?.save ?? null }, no);
}
export async function PUT(req: Request) {
  const w = await who(); if (!w) return device(); const t = await req.text(); if (t.length > MOST) return NextResponse.json({ error: "Too big" }, { status: 413 }); let sent; try { sent = tidy(JSON.parse(t)); } catch { return NextResponse.json({ error: "Not a save" }, { status: 400 }); }
  const { data, error } = await w.db.from("mb_saves").select("save").eq("user_id", w.user.id).maybeSingle(); if (error) { if (noTable(error)) return device(); console.error("[mb/save] read:", error.message); return NextResponse.json({ error: "Couldn't read" }, { status: 500 }); }
  const save = share(data?.save ? merge(sent, tidy(data.save)) : sent), put = await w.db.from("mb_saves").upsert({ user_id: w.user.id, save, updated_at: new Date().toISOString() }); if (put.error) { console.error("[mb/save] write:", put.error.message); return NextResponse.json({ error: "Couldn't save" }, { status: 500 }); }
  return NextResponse.json({ mode: "account", by: w.user.id }, no);
}
