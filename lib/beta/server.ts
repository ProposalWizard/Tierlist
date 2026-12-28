/**
 * lib/beta/server.ts — SERVER ONLY. The beta queue against the database
 * (Harry, 28 Nov 2026, the closed beta plan, steps 2-3).
 *
 * Every read and write uses the service key: beta_queue and beta_waves have
 * RLS on and no policies (supabase/migrations/beta_queue.sql). Nothing here
 * throws for a missing table: it answers { ready: false } and the pages say
 * "opens soon".
 */
import { LOCK_PAGES } from "./launchMode";
import { createServiceClient } from "@/lib/supabase/service";
import {
  BETA_CODE_LENGTH, DEFAULT_WAVE_SIZE, REF_CODE_LENGTH, REFERRAL_BONUS, foundingFlags, joinedAtFor, newCode,
  nextWave, normaliseCode, orderQueue, referralCounts, wavesAway, type QueueRow,
} from "./queue";

type Svc = ReturnType<typeof createServiceClient>;
type DbError = { code?: string; message?: string } | null;

export const isMissingTable = (e: DbError) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || e.code === "42703" || /schema cache|does not exist/i.test(e.message ?? ""));

export interface BetaRow extends QueueRow {
  email: string | null;
  source: string;
  ref_code: string;
  referred_by: string | null;
  wave: number | null;
  invited_at: string | null;
  invited_by: string | null;
  founding: boolean;
  marketing_opt_in: boolean;
  notice_seen_at: string | null;
}

const ROW_COLS = "user_id, email, joined_at, source, ref_code, referred_by, bonus, status, wave, invited_at, invited_by, founding, marketing_opt_in, notice_seen_at";

export async function ownRow(svc: Svc, userId: string): Promise<{ ready: boolean; row: BetaRow | null }> {
  const { data, error } = await svc.from("beta_queue").select(ROW_COLS).eq("user_id", userId).maybeSingle();
  if (error) return { ready: !isMissingTable(error), row: null };
  return { ready: true, row: (data as BetaRow | null) ?? null };
}

/** Every queued row (paged: Supabase answers at most 1000 rows a call). */
export async function queuedRows(svc: Svc): Promise<QueueRow[]> {
  const out: QueueRow[] = [];
  for (let from = 0; from < 200_000; from += 1000) {
    const { data, error } = await svc.from("beta_queue").select("user_id, joined_at, bonus, status")
      .eq("status", "queued").order("joined_at", { ascending: true }).range(from, from + 999);
    if (error || !data) break;
    out.push(...(data as QueueRow[]));
    if (data.length < 1000) break;
  }
  return out;
}

export interface BetaStatus {
  ready: boolean;
  joined: boolean;
  position: number | null;
  queued: number;
  wavesAway: number | null;
  invited: boolean;
  founding: boolean;
  refCode: string | null;
  noticeSeen: boolean;
  wave: number | null;
  friends: number;
}

export async function statusFor(userId: string): Promise<BetaStatus> {
  const empty: BetaStatus = { ready: false, joined: false, position: null, queued: 0, wavesAway: null, invited: false, founding: false, refCode: null, noticeSeen: true, wave: null, friends: 0 };
  try {
    const svc = createServiceClient();
    const own = await ownRow(svc, userId);
    if (!own.ready) return empty;
    if (!own.row) return { ...empty, ready: true };
    const r = own.row;
    const base = { ...empty, ready: true, joined: true, refCode: r.ref_code, founding: r.founding, wave: r.wave, friends: Math.round((r.bonus ?? 0) / REFERRAL_BONUS) };
    if (r.status === "invited") return { ...base, invited: true, noticeSeen: !!r.notice_seen_at };
    const rows = await queuedRows(svc);
    const pos = orderQueue(rows).findIndex((q) => q.user_id === userId) + 1 || null;
    return { ...base, position: pos, queued: rows.length, wavesAway: pos ? wavesAway(pos, DEFAULT_WAVE_SIZE) : null, noticeSeen: true };
  } catch {
    return empty;
  }
}

/** Has this person been let in (for the game's lock)? Never throws. */
export async function isInvited(userId: string): Promise<boolean> {
  try {
    const { row } = await ownRow(createServiceClient(), userId);
    return row?.status === "invited";
  } catch { return false; }
}

/**
 * Join the queue. Idempotent: a second call returns the row already there.
 * A new row keeps the email list's early place (beta_signups.created_at for the
 * same email) and, through ?ref=CODE, gives the link's owner REFERRAL_BONUS places once.
 */
export async function joinQueue(input: { userId: string; email: string | null; ref?: unknown; source?: string; marketingOptIn?: boolean }): Promise<{ ready: boolean; created: boolean; row: BetaRow | null }> {
  const svc = createServiceClient();
  const own = await ownRow(svc, input.userId);
  if (!own.ready) return { ready: false, created: false, row: null };
  if (own.row) {
    // Ticking the news box later still counts; unticking is done the same way.
    if (input.marketingOptIn === true && !own.row.marketing_opt_in) {
      await svc.from("beta_queue").update({ marketing_opt_in: true }).eq("user_id", input.userId);
      own.row.marketing_opt_in = true;
    }
    return { ready: true, created: false, row: own.row };
  }

  const email = input.email ? input.email.trim().toLowerCase() : null;
  const now = new Date().toISOString();
  let early: string | null = null;
  if (email) {
    const { data } = await svc.from("beta_signups").select("created_at").eq("email", email).maybeSingle();
    early = (data as { created_at?: string } | null)?.created_at ?? null;
  }

  let refOwner: { user_id: string; bonus: number } | null = null;
  const ref = normaliseCode(input.ref);
  if (ref) {
    const { data } = await svc.from("beta_queue").select("user_id, bonus").eq("ref_code", ref).maybeSingle();
    refOwner = (data as { user_id: string; bonus: number } | null) ?? null;
  }
  const counts = referralCounts(input.userId, refOwner?.user_id);

  for (let attempt = 0; attempt < 5; attempt++) {
    const row = {
      user_id: input.userId,
      email,
      joined_at: joinedAtFor(now, early),
      source: (input.source ?? "beta").slice(0, 40),
      ref_code: newCode(REF_CODE_LENGTH),
      referred_by: counts ? refOwner!.user_id : null,
      marketing_opt_in: input.marketingOptIn === true,
    };
    const { data, error } = await svc.from("beta_queue").insert(row).select(ROW_COLS).single();
    if (!error) {
      if (counts && refOwner) {
        // Read again just before adding, so two friends at once both count (near enough).
        const { data: cur } = await svc.from("beta_queue").select("bonus").eq("user_id", refOwner.user_id).maybeSingle();
        await svc.from("beta_queue").update({ bonus: ((cur as { bonus?: number } | null)?.bonus ?? refOwner.bonus) + REFERRAL_BONUS }).eq("user_id", refOwner.user_id);
      }
      return { ready: true, created: true, row: data as BetaRow };
    }
    if (error.code === "23505") {
      // Either the same account joined twice at once (return that row) or the code clashed (try another).
      const again = await ownRow(svc, input.userId);
      if (again.row) return { ready: true, created: false, row: again.row };
      continue;
    }
    if (isMissingTable(error)) return { ready: false, created: false, row: null };
    throw new Error(error.message);
  }
  throw new Error("Couldn't make an invite code. Try again.");
}

/** Mark the "You're in!" notice as seen. */
export async function markNoticeSeen(userId: string): Promise<void> {
  try { await createServiceClient().from("beta_queue").update({ notice_seen_at: new Date().toISOString() }).eq("user_id", userId).is("notice_seen_at", null); } catch { /* nothing to do */ }
}

export interface InvitedPerson { user_id: string; email: string | null; founding: boolean }

/** How many have been let in so far (Founding Player goes to the first 100). */
async function invitedCount(svc: Svc): Promise<number> {
  const { count } = await svc.from("beta_queue").select("user_id", { count: "exact", head: true }).eq("status", "invited");
  return count ?? 0;
}

/** Let these accounts in now. Returns who was let in (already-invited ones are skipped). */
export async function inviteUsers(svc: Svc, userIds: string[], how: { by: "wave" | "code"; wave: number | null }): Promise<InvitedPerson[]> {
  if (userIds.length === 0) return [];
  const sofar = await invitedCount(svc);
  const flags = foundingFlags(sofar, userIds.length);
  const now = new Date().toISOString();
  const out: InvitedPerson[] = [];
  for (let i = 0; i < userIds.length; i++) {
    const { data, error } = await svc.from("beta_queue")
      .update({ status: "invited", invited_at: now, invited_by: how.by, wave: how.wave, founding: flags[i] })
      .eq("user_id", userIds[i]).eq("status", "queued")
      .select("user_id, email, founding").maybeSingle();
    if (!error && data) out.push(data as InvitedPerson);
  }
  return out;
}

/** "Open next wave (N)": the next N in the queue are let in; one audit row. */
export async function openWave(size: number, adminId: string): Promise<{ wave: number; invited: InvitedPerson[] }> {
  const svc = createServiceClient();
  const n = Math.max(1, Math.min(500, Math.floor(size) || DEFAULT_WAVE_SIZE));
  const { data: last } = await svc.from("beta_waves").select("wave").order("wave", { ascending: false }).limit(1).maybeSingle();
  const wave = ((last as { wave?: number } | null)?.wave ?? 0) + 1;
  const ids = nextWave(await queuedRows(svc), n);
  const invited = await inviteUsers(svc, ids, { by: "wave", wave });
  const { error } = await svc.from("beta_waves").insert({ wave, size: n, invited: invited.length, opened_by: adminId });
  if (error) throw new Error(isMissingTable(error) ? "The beta tables aren't set up yet. Run supabase/migrations/beta_queue.sql first." : error.message);
  return { wave, invited };
}

export interface AdminSummary {
  ready: boolean;
  queued: number;
  invited: number;
  founding: number;
  optIn: number;
  emailList: number | null;
  /** Joins by the page they came from (beta_queue.source): the home, /beta, each closed beta page. */
  pages: { source: string; joined: number }[];
  waves: { wave: number; size: number; invited: number; opened_at: string }[];
  next: { email: string | null; joined_at: string; bonus: number }[];
}

export async function adminSummary(): Promise<AdminSummary> {
  const empty: AdminSummary = { ready: false, queued: 0, invited: 0, founding: 0, optIn: 0, emailList: null, pages: [], waves: [], next: [] };
  try {
    const svc = createServiceClient();
    const count = (col: string, val: string | boolean) =>
      svc.from("beta_queue").select("user_id", { count: "exact", head: true }).eq(col, val);
    const q = await count("status", "queued");
    if (q.error) return { ...empty, ready: !isMissingTable(q.error) };
    const inv = await count("status", "invited");
    const fnd = await count("founding", true);
    const opt = await count("marketing_opt_in", true);
    const el = await svc.from("beta_signups").select("id", { count: "exact", head: true });
    const { data: waves } = await svc.from("beta_waves").select("wave, size, invited, opened_at").order("wave", { ascending: false }).limit(50);
    const pages = await Promise.all(["home", "beta", ...LOCK_PAGES.map((p) => p.source)].map(async (source) => ({ source, joined: (await count("source", source)).count ?? 0 })));
    // The next ten in line, so the admin sees who a wave would let in.
    const rows = await queuedRows(svc);
    const nextIds = orderQueue(rows).slice(0, 10).map((r) => r.user_id);
    let next: AdminSummary["next"] = [];
    if (nextIds.length) {
      const { data } = await svc.from("beta_queue").select("user_id, email, joined_at, bonus").in("user_id", nextIds);
      const by = new Map(((data ?? []) as { user_id: string; email: string | null; joined_at: string; bonus: number }[]).map((r) => [r.user_id, r]));
      next = nextIds.map((id) => by.get(id)).filter(Boolean).map((r) => ({ email: r!.email, joined_at: r!.joined_at, bonus: r!.bonus }));
    }
    return {
      ready: true, queued: q.count ?? 0, invited: inv.count ?? 0, founding: fnd.count ?? 0, optIn: opt.count ?? 0,
      emailList: el.error ? null : el.count ?? 0, pages,
      waves: (waves ?? []) as AdminSummary["waves"], next,
    };
  } catch {
    return empty;
  }
}

// ── One-use codes (step 3: supabase/migrations/beta_codes.sql) ─────────────

export interface CodeRow { code: string; note: string | null; created_at: string; used_by: string | null; used_at: string | null; max_uses: number; uses: number; active: boolean }

export async function listCodes(): Promise<{ ready: boolean; codes: CodeRow[] }> {
  try {
    const { data, error } = await createServiceClient().from("beta_codes")
      .select("code, note, created_at, used_by, used_at, max_uses, uses, active").order("created_at", { ascending: false }).limit(300);
    if (error) return { ready: !isMissingTable(error), codes: [] };
    return { ready: true, codes: (data ?? []) as CodeRow[] };
  } catch { return { ready: false, codes: [] }; }
}

export async function makeCodes(count: number, note: string, adminId: string, maxUses = 1): Promise<string[]> {
  const svc = createServiceClient();
  const n = Math.max(1, Math.min(200, Math.floor(count) || 1));
  const rows = Array.from({ length: n }, () => ({ code: newCode(BETA_CODE_LENGTH), note: note.trim().slice(0, 120) || null, created_by: adminId, max_uses: Math.max(1, Math.min(10000, Math.floor(maxUses) || 1)) }));
  const { error } = await svc.from("beta_codes").insert(rows);
  if (error) throw new Error(isMissingTable(error) ? "Codes aren't set up yet. Run supabase/migrations/beta_codes.sql first." : error.code === "23505" ? "Two codes clashed. Press again." : error.message);
  return rows.map((r) => r.code);
}

export async function setCodeActive(code: string, active: boolean): Promise<void> {
  const { error } = await createServiceClient().from("beta_codes").update({ active }).eq("code", code);
  if (error) throw new Error(error.message);
}

export type RedeemOutcome = "in" | "already" | "unknown" | "used" | "off" | "soon" | "bad";

/**
 * Type a code → let in at once. Joins the queue first if needed (so the
 * account has a row and an invite link). An account already let in keeps its
 * code unused ("already").
 */
export async function redeemCode(input: { userId: string; email: string | null; code: unknown; source?: string }): Promise<{ outcome: RedeemOutcome; person: InvitedPerson | null }> {
  const code = normaliseCode(input.code);
  if (!code) return { outcome: "bad", person: null };
  const svc = createServiceClient();
  const joined = await joinQueue({ userId: input.userId, email: input.email, source: input.source ?? "code" });
  if (!joined.ready || !joined.row) return { outcome: "soon", person: null };
  if (joined.row.status === "invited") return { outcome: "already", person: null };
  const { data, error } = await svc.rpc("redeem_beta_code", { p_code: code, p_user: input.userId });
  if (error) return { outcome: isMissingTable(error) || error.code === "PGRST202" ? "soon" : "unknown", person: null };
  const res = String(data);
  if (res !== "ok") return { outcome: (["unknown", "used", "off"].includes(res) ? res : "unknown") as RedeemOutcome, person: null };
  const [person] = await inviteUsers(svc, [input.userId], { by: "code", wave: null });
  return { outcome: "in", person: person ?? null };
}
