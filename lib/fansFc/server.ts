/**
 * lib/fansFc/server.ts — SERVER ONLY. Fans FC against the database (Harry,
 * 1 Dec 2026; tables in supabase/migrations/fans_fc.sql).
 *
 * Reads for the public page use the public-read client (service key when set,
 * else the anon key: the tables are public-read by RLS). Admin reads and every
 * write use the service key. Nothing here throws for a missing table: it
 * answers { ready: false } and the pages say "coming soon" / "not set up".
 */
import { createServiceClient } from "@/lib/supabase/service";
import { createPublicReadClient } from "@/lib/supabase/publicRead";
import { DEFAULT_CLUB, type FansClub, type FansMatch, type FansPlayer } from "./types";
import type { FansVote } from "./votes";

type DbError = { code?: string; message?: string } | null;
export const isMissingTable = (e: DbError) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || e.code === "42703" || /schema cache|does not exist/i.test(e.message ?? ""));

export interface FansState {
  ready: boolean;
  club: FansClub;
  squad: FansPlayer[];
  votes: FansVote[];
  matches: FansMatch[];
}

const SQUAD_PUBLIC = "id, display_name, position, joined_at, shirt_number, status";
const MATCH_COLS = "id, day, opponent, home, goals_for, goals_against, scorers, events, played_at";

const NOT_READY: FansState = { ready: false, club: DEFAULT_CLUB, squad: [], votes: [], matches: [] };

function clubFrom(row: Partial<FansClub> | null | undefined): FansClub {
  if (!row) return DEFAULT_CLUB;
  return { ...DEFAULT_CLUB, ...row, squad_strength: Number(row.squad_strength ?? DEFAULT_CLUB.squad_strength), day: Number(row.day ?? 1) };
}

/** Everything the public page shows. Approved names only; never a Discord id. */
export async function publicState(): Promise<FansState> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return NOT_READY;
  try {
    const db = createPublicReadClient();
    const [club, squad, votes, matches] = await Promise.all([
      db.from("fans_fc_club").select("name, kit_primary, kit_secondary, crest, league_name, day, squad_strength, tiktok_url, updated_at").eq("id", 1).maybeSingle(),
      db.from("fans_fc_squad").select(SQUAD_PUBLIC).eq("status", "approved").order("shirt_number", { ascending: true, nullsFirst: false }).order("joined_at"),
      db.from("fans_fc_votes").select("*").order("day", { ascending: false }).order("created_at", { ascending: false }).limit(60),
      db.from("fans_fc_matches").select(MATCH_COLS).order("day"),
    ]);
    if (club.error || squad.error || votes.error || matches.error) return NOT_READY;
    return {
      ready: true,
      club: clubFrom(club.data as Partial<FansClub> | null),
      squad: (squad.data ?? []) as FansPlayer[],
      votes: (votes.data ?? []) as FansVote[],
      matches: (matches.data ?? []) as FansMatch[],
    };
  } catch {
    return NOT_READY;
  }
}

export interface AdminPlayer extends FansPlayer { discord: boolean }

/** Everything for /admin/fans-fc, pending and removed names included. */
export async function adminState(): Promise<FansState & { squadAll: AdminPlayer[] }> {
  try {
    const db = createServiceClient();
    const [club, squad, votes, matches] = await Promise.all([
      db.from("fans_fc_club").select("*").eq("id", 1).maybeSingle(),
      db.from("fans_fc_squad").select(`${SQUAD_PUBLIC}, discord_user_id`).order("joined_at"),
      db.from("fans_fc_votes").select("*").order("day", { ascending: false }).order("created_at", { ascending: false }).limit(60),
      db.from("fans_fc_matches").select(MATCH_COLS).order("day"),
    ]);
    if (club.error || squad.error || votes.error || matches.error) return { ...NOT_READY, squadAll: [] };
    const all = ((squad.data ?? []) as (FansPlayer & { discord_user_id: string | null })[])
      .map(({ discord_user_id, ...p }) => ({ ...p, discord: !!discord_user_id }));
    return {
      ready: true,
      club: clubFrom(club.data as Partial<FansClub> | null),
      squad: all.filter((p) => p.status === "approved"),
      squadAll: all,
      votes: (votes.data ?? []) as FansVote[],
      matches: (matches.data ?? []) as FansMatch[],
    };
  } catch {
    return { ...NOT_READY, squadAll: [] };
  }
}

export type JoinOutcome = "added" | "already-pending" | "already-in" | "soon" | "error";

/** /join-squad: a pending name for this Discord account (one live name each). */
export async function requestSquadPlace(input: { discordUserId: string; name: string; position: string }): Promise<{ outcome: JoinOutcome; name?: string }> {
  try {
    const db = createServiceClient();
    const have = await db.from("fans_fc_squad").select("display_name, status").eq("discord_user_id", input.discordUserId).neq("status", "removed").maybeSingle();
    if (have.error) return { outcome: isMissingTable(have.error) ? "soon" : "error" };
    const row = have.data as { display_name: string; status: string } | null;
    if (row?.status === "approved") return { outcome: "already-in", name: row.display_name };
    if (row?.status === "pending") return { outcome: "already-pending", name: row.display_name };
    const ins = await db.from("fans_fc_squad").insert({ display_name: input.name, position: input.position, discord_user_id: input.discordUserId, consent: true, status: "pending" });
    if (ins.error) return { outcome: isMissingTable(ins.error) ? "soon" : ins.error.code === "23505" ? "already-pending" : "error" };
    return { outcome: "added", name: input.name };
  } catch {
    return { outcome: "error" };
  }
}
