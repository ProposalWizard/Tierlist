/**
 * GET /api/admin/guest-ready: is guest play ready to switch on? (card C2)
 *   → { facts, guests, saved }   admins only, READ ONLY.
 * facts: lib/guest/ready.ts. guests / saved: how many guest accounts were made and
 * how many saved with Google (account_campaigns; null until guest_accounts.sql runs).
 * Asks Supabase for its public list of sign-in ways; changes nothing anywhere.
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { getLaunchMode } from "@/lib/beta/launchModeServer";
import { guestAccountsOn, turnstileSiteKey } from "@/lib/guest/config";
import type { GuestFacts } from "@/lib/guest/ready";

export const dynamic = "force-dynamic";

async function anonymousOn(): Promise<boolean | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, cache: "no-store", signal: AbortSignal.timeout(4000) });
    const v = r.ok ? ((await r.json()) as { external?: { anonymous_users?: unknown } }).external?.anonymous_users : null;
    return typeof v === "boolean" ? v : null;
  } catch { return null; }
}

async function campaigns(): Promise<{ sqlRun: boolean | null; guests: number | null; saved: number | null }> {
  try {
    const svc = createServiceClient();
    const all = await svc.from("account_campaigns").select("id", { count: "exact", head: true });
    // A head request has no error body: "not there" is the 404, whatever the words say.
    if (all.error) return { sqlRun: all.status === 404 ? false : null, guests: null, saved: null };
    const up = await svc.from("account_campaigns").select("id", { count: "exact", head: true }).not("upgraded_at", "is", null);
    return { sqlRun: true, guests: all.count ?? 0, saved: up.error ? null : up.count ?? 0 };
  } catch { return { sqlRun: null, guests: null, saved: null }; }
}

export async function GET() {
  try {
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (!user || !(await isAdmin(user.id))) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  } catch { return NextResponse.json({ error: "Admins only" }, { status: 403 }); }
  const [anon, c, mode] = await Promise.all([anonymousOn(), campaigns(), getLaunchMode()]);
  const facts: GuestFacts = { switchOn: guestAccountsOn(), siteKey: !!turnstileSiteKey(), anonymousOn: anon, sqlRun: c.sqlRun, mode };
  return NextResponse.json({ facts, guests: c.guests, saved: c.saved }, { headers: { "Cache-Control": "no-store" } });
}
