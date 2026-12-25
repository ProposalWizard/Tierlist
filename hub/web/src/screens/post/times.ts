/** Good times to post: the account's own set times, else the rulebook's, never two posts in one slot. */
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Kind } from "../../../../shared/lists";
import { ANY_TIME, bookId, nextSlots, readTimes, type Slot, type Stretch } from "../../../../shared/post";
import type { Account } from "../../../../shared/types";
import { useQ } from "../../lib/hub";
import { useBasics, useWhen } from "../../lib/me";

export interface Point { text: string; basis: "ours" | "study" | "official" | "judgement"; src?: number }
export interface Book { platform: string; kind: string; name: string; checked: string; inShort: string; times: { best: string[]; note: string }; sections: { title: string; points: Point[] }[]; sources: { label: string; url: string }[] }
/** The rulebooks are big, so they come on their own, once. */
export const useBooks = () => useQuery({ queryKey: ["rulebooks"], queryFn: async () => (await import("../../../../shared/rulebooks.json")).default as unknown as Book[], staleTime: Infinity, gcTime: Infinity }).data;
export const bookOf = (books: Book[] | undefined, a: Pick<Account, "platform">, k: Kind): Book | null => { const id = bookId(a.platform, k); return books?.find((b) => `${b.platform}/${b.kind}` === id) ?? null; };

const FIVE = 5 * 60_000;
/** The next good times for these accounts. `skip` leaves out the post that is being moved. */
export function useSlots(accounts: readonly Account[], kind: Kind, o: { n?: number; from?: string; skip?: string } = {}): Slot[] {
  const books = useBooks(), { rules } = useBasics(), { tz, today, moment } = useWhen(), start = moment(today, "00:00"), q = useQ("posts.list", { from: start, states: ["approved", "sending", "draft"] }, { keep: true }), tick = Math.floor(Date.now() / FIVE);
  return useMemo(() => {
    if (!books || !q.data) return [];
    const times = (a: Account): Stretch[] => { const id = bookId(a.platform, kind), own = readTimes(a.times ?? []); if (own.length) return own; const ours = readTimes((id && rules[id]?.times) || []); if (ours.length) return ours; const book = readTimes(bookOf(books, a, kind)?.times.best ?? []); return book.length ? book : ANY_TIME; };
    return nextSlots({ now: Date.now(), tz, accounts: accounts.map((a) => ({ id: a.id, times: times(a) })), taken: q.data.filter((p) => p.at != null && p.id !== o.skip).map((p) => ({ at: p.at!, accounts: p.targets.filter((t) => t.state !== "cancelled").map((t) => t.accountId) })), n: o.n ?? 3, from: o.from });
  }, [books, q.data, accounts, kind, tz, rules, tick, o.n, o.from, o.skip]);
}
