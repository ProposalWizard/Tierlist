/**
 * lib/star/accountHistory.ts — the server half of "backups kept with your
 * account" (cards D4 and D8, 24 Dec 2026), without the route, so it is tested
 * with a fake database. Table: supabase/migrations/star_career_history.sql
 * (PENDING). Until it has run, everything here answers "not on" or an empty
 * list, and the game behaves as before.
 *
 * One kind of account copy needs no table: a deleted slot keeps its last
 * career inside its tombstone (app/api/star/career/route.ts DELETE) until a
 * new career is saved there. It is listed too, as "deleted".
 */
export const HISTORY_KEEP_MS = 30 * 24 * 3600_000;

/** One backup's headline: never the save itself (that is asked for by id). */
export interface AccountBackup {
  /** "h-12" in the table, "t-1" a deleted slot's own last career. */
  id: string;
  slot: number;
  at: number;
  why: string;
  firstName: string;
  lastName: string;
  startYear: number | null;
  club: string | null;
  /** hasClub (calendar.ts): a club AND a league. */
  signed: boolean;
  season: number;
  week: number;
  age: number | null;
  goals: number;
}

type Answer = PromiseLike<{ data: unknown; error: unknown }>;
/** The bit of a Supabase client this needs. Every read is by the player's own login. */
export interface HistoryDb {
  from(table: string): {
    select(cols: string): {
      eq(col: string, v: unknown): Answer & {
        eq(col: string, v: unknown): Answer & { maybeSingle(): Answer };
      };
    };
  };
}
/** Writing is the server's own login only (the table refuses the browser). */
export interface HistoryWriter {
  from(table: string): { insert(row: Record<string, unknown>): { select(cols: string): Answer } };
}

const picks = (at: string) => [
  `first:${at}->player->>firstName`, `last:${at}->player->>lastName`, `start:${at}->player->>startYear`,
  `club:${at}->player->>club`, `league0:${at}->league->0->>name`, `season:${at}->>season`, `week:${at}->>week`,
  `age:${at}->player->>age`, `goals:${at}->careerStats->>goals`, `version:${at}->>version`,
].join(", ");

const num = (v: unknown): number | null => { const n = typeof v === "string" && v !== "" ? Number(v) : v; return typeof n === "number" && Number.isFinite(n) ? n : null; };
const str = (v: unknown): string => (typeof v === "string" ? v : "");

function rowOf(r: Record<string, unknown>, id: string, slot: number, at: number, why: string): AccountBackup | null {
  if (str(r.version) !== "2" || !str(r.first) || !Number.isFinite(at)) return null;
  return {
    id, slot, at, why, firstName: str(r.first), lastName: str(r.last), startYear: num(r.start),
    club: str(r.club) || null, signed: !!str(r.club) && !!str(r.league0),
    season: num(r.season) ?? 1, week: num(r.week) ?? 0, age: num(r.age), goals: num(r.goals) ?? 0,
  };
}

/** `on`: the table is there, so the account really keeps copies. */
export async function listAccountBackups(db: HistoryDb, userId: string, now = Date.now()): Promise<{ on: boolean; backups: AccountBackup[] }> {
  const out: AccountBackup[] = [];
  const kept = await db.from("star_career_history").select(`id, slot, kept_at, why, ${picks("career")}`).eq("user_id", userId);
  const on = !kept.error && Array.isArray(kept.data);
  if (on) for (const r of kept.data as Record<string, unknown>[]) {
    const b = rowOf(r, `h-${r.id}`, num(r.slot) ?? 1, new Date(str(r.kept_at)).getTime(), str(r.why));
    if (b) out.push(b);
  }
  const gone = await db.from("star_careers").select(`slot, updated_at, tomb:career->>tombstone, ${picks("career->last")}`).eq("user_id", userId);
  if (!gone.error && Array.isArray(gone.data)) for (const r of gone.data as Record<string, unknown>[]) {
    if (str(r.tomb) !== "true") continue;
    const b = rowOf(r, `t-${r.slot}`, num(r.slot) ?? 1, new Date(str(r.updated_at)).getTime(), "deleted");
    if (b && !out.some((x) => x.why === "deleted" && sameHeadline(x, b))) out.push(b);
  }
  return { on, backups: out.filter((b) => now - b.at < HISTORY_KEEP_MS).sort((a, b) => b.at - a.at) };
}

export function sameHeadline(a: AccountBackup, b: AccountBackup): boolean {
  return a.slot === b.slot && a.firstName === b.firstName && a.lastName === b.lastName && a.startYear === b.startYear
    && a.season === b.season && a.week === b.week && a.club === b.club && a.goals === b.goals;
}

/** One whole save, only if it is this player's own. */
export async function readAccountBackup(db: HistoryDb, userId: string, id: string): Promise<unknown | null> {
  const m = /^([ht])-(\d{1,15})$/.exec(id);
  if (!m) return null;
  const { data, error } = m[1] === "h"
    ? await db.from("star_career_history").select("career").eq("user_id", userId).eq("id", Number(m[2])).maybeSingle()
    : await db.from("star_careers").select("career").eq("user_id", userId).eq("slot", Number(m[2])).maybeSingle();
  if (error || !data) return null;
  let career = (data as { career?: unknown }).career;
  if (m[1] === "t") career = (career as { tombstone?: unknown; last?: unknown } | null)?.tombstone === true ? (career as { last?: unknown }).last : null;
  return career && typeof career === "object" ? career : null;
}

/** Keep one copy. False when it was not kept: no table yet, or the table is full. A copy
 *  already kept counts as kept. */
export async function keepAccountBackup(writer: HistoryWriter, reader: HistoryDb, userId: string, slot: number, why: string, career: unknown): Promise<boolean> {
  const { data, error } = await writer.from("star_career_history")
    .insert({ user_id: userId, slot, why: why.slice(0, 60), career }).select("id");
  if (error) return false;
  if (Array.isArray(data) && data.length > 0) return true;
  // Nothing went in: it is there already, or the table is full. Which one?
  const c = career as { season?: number; week?: number; player?: { firstName?: string; lastName?: string; startYear?: number; club?: string }; careerStats?: { goals?: number } };
  const { backups } = await listAccountBackups(reader, userId);
  return backups.some((b) => b.id.startsWith("h-") && b.slot === slot && b.season === c.season && b.week === (c.week ?? 0)
    && b.firstName === c.player?.firstName && b.lastName === (c.player?.lastName ?? "") && b.goals === (c.careerStats?.goals ?? 0));
}
