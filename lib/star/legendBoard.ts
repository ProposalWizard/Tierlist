/**
 * THE LEADERBOARD OF RETIRED CAREERS (Harry, 24 Dec 2026: "everything that has
 * been proposed can now be built" — the playtest report's "let people
 * compare: a leaderboard of retirement scores"). Leo's rule from 6 Oct 2026
 * still holds: "a public board only with cheat checks".
 *
 * How a career gets on it:
 *   1. The player taps "Join the leaderboard" on a retired career. Nobody is
 *      put on it without asking: a shared link alone is not on the board.
 *   2. The server reads that career from the player's own shared copy
 *      (star_legend_shares) and works the score out itself (boardLine). The
 *      phone sends only which career.
 *   3. It must pass `boardProblem` (numbers no real career reaches) and the
 *      account must have no "cheat" flag from the save guard.
 * One career per account: joining with another swaps it.
 *
 * Pure: no storage, no network. Routes: /api/star/legend/board. Table:
 * supabase/migrations/star_legend_board.sql. Test: tests/star/legendBoard.mts.
 */
import type { CareerState } from "./types";
import { careerVerdict, CAREER_SEASONS } from "./retirement";
import { hallCardFor } from "./hallOfFame";

/** One line of the board, as the screen gets it. */
export interface BoardRow {
  rank: number;
  /** The share code: tap the row to see that career beside yours. */
  code: string;
  name: string;
  club: string;
  title: string;
  /** 0 to 1000: the retirement score, in tenths. */
  score: number;
  goals: number;
  trophies: number;
  goldenBalls: number;
  mine?: boolean;
}

export type BoardLine = Omit<BoardRow, "rank" | "code" | "mine">;

export const BOARD_SIZE = 50;

/** The numbers the board keeps for a career, worked out from the career. */
export function boardLine(career: CareerState): BoardLine {
  const v = careerVerdict(career);
  const c = hallCardFor(career);
  return {
    name: c.name.trim().slice(0, 40), club: c.mainClub, title: v.title,
    score: Math.round(v.score * 10), goals: c.goals, trophies: c.trophies, goldenBalls: c.ballonDors,
  };
}

const whole = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;

/**
 * What stops a career going on the board, or null. The limits sit well above
 * anything the career soak has produced (its best: 61 goals in a season, six
 * trophies), so an honest career never meets them.
 */
export function boardProblem(career: CareerState): "not-retired" | "not-real" | "name" | null {
  if (!career?.retired) return "not-retired";
  const s = career.careerStats;
  const seasons = career.season;
  if (!s || !whole(s.goals) || !whole(s.assists) || !whole(s.appearances)) return "not-real";
  if (!whole(seasons) || seasons < 1 || seasons > (CAREER_SEASONS ?? 20) + 1) return "not-real";
  if (s.appearances > seasons * 75) return "not-real";
  if (s.goals > s.appearances * 2.5 || s.assists > s.appearances * 2.5) return "not-real";
  const trophies = Array.isArray(career.trophies) ? career.trophies : [];
  if (trophies.length > seasons * 9) return "not-real";
  // The same trophy twice in one season cannot happen.
  if (new Set(trophies.map((t) => `${t.season}:${t.competition}`)).size !== trophies.length) return "not-real";
  if (!whole(career.ballonDorWins) || career.ballonDorWins > seasons) return "not-real";
  if ((career.caps ?? 0) > seasons * 20) return "not-real";
  return publicNameOk(`${career.player.firstName} ${career.player.lastName}`) ? null : "name";
}

/** Word starts that never go on a public board. Deliberately short: it is a
 *  first gate, and Admin can take any row off (delete it in the table). */
const BLOCKED = [
  "fuck", "shit", "cunt", "bitch", "nigg", "fagg", "wank", "twat", "slut", "whore", "rape", "rapist",
  "nazi", "hitler", "paki", "spastic", "retard", "porn", "penis", "vagina", "dildo", "arsehole", "asshole",
];
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

/** A name fit to show to everyone: letters, spaces, dots, dashes and apostrophes, and none of the words above. */
export function publicNameOk(name: string): boolean {
  const n = name.trim();
  if (n.length < 2 || n.length > 40) return false;
  if (!new RegExp("^[\\p{L}\\p{M}0-9 .'’-]+$", "u").test(n)) return false;
  // Phone numbers, years of birth and the like stay off it.
  if ((n.match(/\d/g) ?? []).length > 2) return false;
  const words = n.toLowerCase().normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").replace(/[0134579@$!]/g, (c) => LEET[c] ?? c).split(/[^a-z]+/).filter(Boolean);
  return ![...words, words.join("")].some((w) => BLOCKED.some((b) => w.startsWith(b)));
}

/** Best first: score, then Golden Balls, trophies, goals. */
export function rankBoard<T extends BoardLine>(rows: readonly T[]): (T & { rank: number })[] {
  return [...rows]
    .sort((a, b) => b.score - a.score || b.goldenBalls - a.goldenBalls || b.trophies - a.trophies || b.goals - a.goals)
    .map((r, k) => ({ ...r, rank: k + 1 }));
}

// ── The calls ───────────────────────────────────────────────────────────────

export type BoardAnswer =
  | { ok: true; rows: BoardRow[]; mine: BoardRow | null }
  | { ok: false; why: "not-set-up" | "offline" };

export async function fetchBoard(): Promise<BoardAnswer> {
  try {
    const res = await fetch("/api/star/legend/board", { cache: "no-store" });
    const b = await res.json().catch(() => ({}));
    if (b?.migrationMissing) return { ok: false, why: "not-set-up" };
    if (!res.ok || !Array.isArray(b?.rows)) return { ok: false, why: "offline" };
    return { ok: true, rows: b.rows as BoardRow[], mine: (b.mine ?? null) as BoardRow | null };
  } catch { return { ok: false, why: "offline" }; }
}

/** Put a career on the board (it must have a share code already). */
export async function joinBoard(code: string): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch("/api/star/legend/board", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    const b = await res.json().catch(() => ({}));
    if (res.ok && b?.ok) return { ok: true, message: "You're on the leaderboard." };
    return { ok: false, message: typeof b?.error === "string" ? b.error : "Couldn't join the leaderboard. Try again." };
  } catch { return { ok: false, message: "No connection. Try again." }; }
}

/** Take your career off the board. The share link keeps working. */
export async function leaveBoard(): Promise<boolean> {
  try { return (await fetch("/api/star/legend/board", { method: "DELETE" })).ok; } catch { return false; }
}
