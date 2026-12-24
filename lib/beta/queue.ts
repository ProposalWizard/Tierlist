/**
 * lib/beta/queue.ts — the beta queue's maths, pure (Harry, 28 Nov 2026, steps 2-3).
 * No imports: the tests load it as is, and the server code (lib/beta/server.ts)
 * feeds it rows from the beta_queue table.
 *
 * YOUR PLACE. Everyone still queued is put in the order they joined (their
 * "base" place: 1, 2, 3 …). Each friend who joins through your invite link
 * gives you REFERRAL_BONUS (10) places. Your effective place = base − bonus;
 * the queue is sorted by that (ties: who joined first). "You're number N" is
 * your index in that sorted list, and a wave lets in the first N of it. On a
 * tie the one who moved up goes first, so one friend = exactly 10 places.
 *
 * Moving up never pushes anyone out of a wave already opened: waves only take
 * people who are still queued.
 */

export const REFERRAL_BONUS = 10;
export const DEFAULT_WAVE_SIZE = 25;
export const FOUNDING_CAP = 100;

export interface QueueRow {
  user_id: string;
  joined_at: string; // ISO time
  bonus: number;
  status: "queued" | "invited";
}

const t = (iso: string) => { const n = Date.parse(iso); return Number.isFinite(n) ? n : 0; };
const byJoin = (a: QueueRow, b: QueueRow) => t(a.joined_at) - t(b.joined_at) || (a.user_id < b.user_id ? -1 : a.user_id > b.user_id ? 1 : 0);

/** The people still queued, in the order the next wave takes them. */
export function orderQueue(rows: readonly QueueRow[]): QueueRow[] {
  const queued = rows.filter((r) => r.status === "queued").slice().sort(byJoin);
  const score = new Map<string, number>();
  queued.forEach((r, i) => score.set(r.user_id, i + 1 - Math.max(0, r.bonus | 0)));
  // Same effective place: the one who moved up goes first, so +10 is exactly 10 places.
  return queued.sort((a, b) => score.get(a.user_id)! - score.get(b.user_id)! || (b.bonus | 0) - (a.bonus | 0) || byJoin(a, b));
}

/** "You're number N" (1 = next in), or null when not queued. */
export function positionOf(rows: readonly QueueRow[], userId: string): number | null {
  const i = orderQueue(rows).findIndex((r) => r.user_id === userId);
  return i < 0 ? null : i + 1;
}

/** How many waves until you're in (1 = the next wave). */
export function wavesAway(position: number, waveSize = DEFAULT_WAVE_SIZE): number {
  return Math.max(1, Math.ceil(position / Math.max(1, waveSize)));
}

/** Who the next wave lets in. */
export function nextWave(rows: readonly QueueRow[], size: number): string[] {
  return orderQueue(rows).slice(0, Math.max(0, Math.floor(size))).map((r) => r.user_id);
}

/** For each of `count` people let in now, whether they are a Founding Player (the first 100 let in overall). */
export function foundingFlags(invitedSoFar: number, count: number, cap = FOUNDING_CAP): boolean[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => invitedSoFar + i < cap);
}

/**
 * Does a new account joining through `refOwner`'s link earn `refOwner` the bonus?
 * Only for a NEW queue row (the caller only asks when the row was just made),
 * only when the link belongs to someone, and never yourself.
 */
export function referralCounts(newUserId: string, refOwnerId: string | null | undefined): boolean {
  return !!refOwnerId && refOwnerId !== newUserId;
}

/** Your early place from the email list: the earlier of the email sign-up and now. */
export function joinedAtFor(nowIso: string, emailSignupIso?: string | null): string {
  if (!emailSignupIso) return nowIso;
  return t(emailSignupIso) && t(emailSignupIso) < t(nowIso) ? emailSignupIso : nowIso;
}

// ── Codes (invite links and one-use beta codes) ────────────────────────────

/** No look-alikes (no I, L, O, 0, 1). */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const REF_CODE_LENGTH = 7;
export const BETA_CODE_LENGTH = 8;

function secureInt(n: number): number {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x1_0000_0000 / n) * n;
  do { globalThis.crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % n;
}

export function newCode(length: number, randomInt: (n: number) => number = secureInt): string {
  let s = "";
  for (let i = 0; i < length; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}

/** Typed by a person: forgive case, spaces and dashes. Null if it can't be a code. */
export function normaliseCode(raw: unknown, min = 4, max = 16): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim().toUpperCase().replace(/[\s-]+/g, "");
  if (s.length < min || s.length > max) return null;
  for (const ch of s) if (!CODE_ALPHABET.includes(ch)) return null;
  return s;
}
