/**
 * lib/fansFc/votes.ts — the day's vote for Fans FC (Harry, 1 Dec 2026).
 *
 * "The most-liked comment makes every decision." One question a day. The
 * followers vote in the TikTok comments or a Discord poll; an admin types the
 * question and options in /admin/fans-fc and records the winner. Pure.
 */

export const OPTIONS_MIN = 2;
export const OPTIONS_MAX = 6;
export const QUESTION_MAX = 140;
export const OPTION_MAX = 60;

export interface FansVote {
  id: string;
  day: number;
  question: string;
  options: string[];
  /** Index into options; null while the vote is still open. */
  winning_option: number | null;
  /** Where the winner came from, e.g. "TikTok, most-liked comment (4.1k likes)". */
  source_note: string | null;
  created_at: string;
  decided_at?: string | null;
}

export type VoteCheck =
  | { ok: true; question: string; options: string[] }
  | { ok: false; error: string };

const tidy = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");

/** Tidy and check a new vote (question + options typed by an admin). */
export function checkNewVote(question: unknown, options: unknown): VoteCheck {
  const q = tidy(question);
  if (!q) return { ok: false, error: "Type the question." };
  if (q.length > QUESTION_MAX) return { ok: false, error: `The question is too long (${QUESTION_MAX} characters at most).` };
  const raw = Array.isArray(options) ? options : typeof options === "string" ? options.split("\n") : [];
  const opts = raw.map(tidy).filter(Boolean);
  if (opts.length < OPTIONS_MIN) return { ok: false, error: `Give at least ${OPTIONS_MIN} options.` };
  if (opts.length > OPTIONS_MAX) return { ok: false, error: `${OPTIONS_MAX} options at most.` };
  if (opts.some((o) => o.length > OPTION_MAX)) return { ok: false, error: `Each option ${OPTION_MAX} characters at most.` };
  const seen = new Set(opts.map((o) => o.toLowerCase()));
  if (seen.size !== opts.length) return { ok: false, error: "Two options are the same." };
  return { ok: true, question: q, options: opts };
}

/** Is this a real option number for this vote? */
export function validWinner(vote: Pick<FansVote, "options">, index: unknown): index is number {
  return typeof index === "number" && Number.isInteger(index) && index >= 0 && index < vote.options.length;
}

/** The vote to show on the page: the newest for the highest day, open or not. */
export function currentVote(votes: readonly FansVote[]): FansVote | null {
  if (votes.length === 0) return null;
  return [...votes].sort((a, b) => b.day - a.day || (b.created_at > a.created_at ? 1 : b.created_at < a.created_at ? -1 : 0))[0];
}

/** The winning option's words, or null while open. */
export function winnerOf(vote: Pick<FansVote, "options" | "winning_option">): string | null {
  return vote.winning_option !== null && validWinner(vote, vote.winning_option) ? vote.options[vote.winning_option] : null;
}

/** Past decisions, newest first (the page's "What you decided" list). */
export function decided(votes: readonly FansVote[]): FansVote[] {
  return votes.filter((v) => winnerOf(v) !== null).sort((a, b) => b.day - a.day);
}
