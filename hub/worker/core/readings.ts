/** Numbers at a moment. Every reading of a post is kept, so posts can be compared at the same age and drawn day by day. */
import { AGES, rising, viewsAtAge } from "../../shared/results";
import type * as T from "../../shared/types";
import { oops, type Ctx } from "./kit";

const DAY = 86_400_000, HOUR = 3_600_000;
type Reading = Omit<T.Snap, "publishedId" | "at">;
export const readingsOf = (c: Ctx, id: string) => c.db.all<{ at: number; views: number | null }>("SELECT at, views FROM snaps WHERE publishedId=? ORDER BY at", id);
export function keepReading(c: Ctx, id: string, n: Partial<Reading>, at = c.now): void {
  c.db.run("INSERT OR REPLACE INTO snaps (publishedId,at,views,likes,comments,shares,saves,reach,avgPct) VALUES (?,?,?,?,?,?,?,?,?)", id, at, n.views ?? null, n.likes ?? null, n.comments ?? null, n.shares ?? null, n.saves ?? null, n.reach ?? null, n.avgPct ?? null);
}
/** Views at 1, 3, 7 and 28 days, worked out from the readings. `again`: also the ones already filled in, after a correction. */
export function fillAges(c: Ctx, p: T.Published, again = false): void {
  const age = c.now - p.at, need = AGES.filter((a) => age >= a * DAY && (again || p[`v${a}`] == null)); if (!need.length) return;
  const all = rising(readingsOf(c, p.id)), set: Partial<T.Published> = {}; for (const a of need) { const v = viewsAtAge(all, p.at, a); if (v != null && v !== p[`v${a}`]) set[`v${a}`] = v; }
  if (Object.keys(set).length) c.t.published.patch(p.id, set);
}
type Typed = Partial<Pick<T.Numbers, "views" | "likes" | "comments" | "shares" | "saves" | "reach" | "follows">>;
/** Numbers a person typed in. One put right within a few hours takes the place of the slip, and what was worked out from it is done again. */
export function typedNumbers(c: Ctx, id: string, n: Typed, at = c.now): T.Published {
  const p = c.t.published.get(id); if (!p) throw oops("gone", "That post is gone."); if (at > c.now + 60_000) throw oops("bad", "That time hasn't happened yet."); if (at < p.at) throw oops("bad", "That is before the post went out.");
  const set = Object.fromEntries(Object.entries(n).filter(([, v]) => v !== undefined)) as Typed; if (!Object.keys(set).length) return p;
  const newest = p.numbersAt == null || at >= p.numbersAt, q = newest ? c.t.published.patch(id, { ...set, numbersAt: at }) : null;
  c.db.run("DELETE FROM snaps WHERE publishedId=? AND at>? AND at<=?", id, at - 6 * HOUR, at);
  keepReading(c, id, q ?? set, at); fillAges(c, c.t.published.get(id)!, true); return c.t.published.get(id)!;
}
