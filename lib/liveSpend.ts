/**
 * lib/liveSpend.ts — who may use the quick voice AI, and the month's running
 * total (server only). Shared by Talk back (/api/admin/live-share/talk) and
 * the secret game (/api/admin/secret-game): one limit for both, TALK.capGbp.
 */
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";
import { PASS_MS, makePass } from "@/lib/livePass";
import { TALK } from "@/lib/liveTalk";
import { CLAUDE_BOT, gbp, monthOf, pounds } from "@/lib/teamRoom/claudeBot";
import { keyFor } from "@/lib/teamRoom/claudeClient";

export const bad = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function denied(): Promise<NextResponse | null> {
  if (offlineDevPlayEnabled()) return null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user && (await isAdmin(user.id))) return null;
  } catch { /* fall through */ }
  return bad("Admins only.", 403);
}

type Total = { month: string; usd: number; replies: number };
let local: Total | null = null; // a local dev copy with no storage key counts in memory
/** The newest total this running copy knows, on top of what the pass says. */
let known: Total | null = null;

const db = (): SupabaseClient | null => (process.env.SUPABASE_SERVICE_ROLE_KEY ? createServiceClient() : null);

export async function readTotal(): Promise<Total> {
  const month = monthOf(Date.now()), none = { month, usd: 0, replies: 0 };
  const sb = db();
  if (!sb) {
    if (!offlineDevPlayEnabled()) throw new Error("no storage key");
    return local?.month === month ? local : none;
  }
  const { data, error } = await sb.from("team_bot_posts").select("meta").eq("bot", TALK.tallyBot).order("id", { ascending: false }).limit(1);
  if (error) throw new Error(error.message);
  const m = data?.[0]?.meta as Partial<Total> | undefined;
  return m?.month === month ? { month, usd: Number(m.usd) || 0, replies: Number(m.replies) || 0 } : none;
}

export async function addToTotal(usd: number): Promise<void> {
  const t = await readTotal();
  const next = { month: t.month, usd: Math.round((t.usd + usd) * 1e6) / 1e6, replies: t.replies + 1 };
  known = next;
  const sb = db();
  if (!sb) { local = next; return; }
  const { data, error } = await sb.from("team_bot_posts").insert({
    bot: TALK.tallyBot, channel: CLAUDE_BOT.settingsChannel, title: `Live share talk ${next.month}`, body: "", url: null, everyone: false, meta: { kind: "tally", ...next },
  }).select("id").single();
  if (error) throw new Error(error.message);
  await sb.from("team_bot_posts").delete().eq("bot", TALK.tallyBot).lt("id", (data as { id: number }).id);
}

/**
 * The limit is checked before every call: from the pass (at most four minutes
 * old, plus what this copy has added since), or read now. If it can't be read,
 * no call is made. null = go ahead.
 */
export async function overLimit(pass: { month: string; usd: number | null } | null): Promise<NextResponse | null> {
  let usd = pass?.usd ?? null;
  if (usd == null || pass?.month !== monthOf(Date.now())) {
    try { usd = (await readTotal()).usd; } catch { return bad("Couldn't check this month's limit, so I didn't ask. Try again.", 503); }
  }
  if (known?.month === monthOf(Date.now())) usd = Math.max(usd, known.usd);
  return gbp(usd) >= TALK.capGbp ? bad(`This month's talk back limit is reached (${pounds(TALK.capGbp)}). It starts again on the 1st.`, 429) : null;
}

/** For an admin already checked: is it switched on, this month's spend, and a pass (lib/livePass.ts). */
export async function passAnswer(): Promise<NextResponse> {
  const t = await readTotal().catch(() => null);
  return NextResponse.json({
    on: !!keyFor("claude").key, spent: t ? `${pounds(gbp(t.usd))} of ${pounds(TALK.capGbp)} this month` : null,
    pass: makePass(monthOf(Date.now()), t ? t.usd : null), passMs: PASS_MS,
  }, { headers: { "cache-control": "no-store" } });
}
