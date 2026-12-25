/** What the page is looking at: the filters in the address, the posts they leave, and what those say. Everything is worked out here in the browser, so a filter answers at once. */
import { useDeferredValue, useMemo, useRef } from "react";
import { read, type Given, type Reading } from "../../../../shared/reading";
import { DIMS, scores, spanOf, type Dim, type Look, type Score, type Span } from "../../../../shared/results";
import { useQ, type ResultOf } from "../../lib/hub";

export const START = { accounts: "", when: "28", from: "", to: "", platform: "", kind: "", hook: "", series: "", audience: "", who: "", length: "", q: "", rows: "hook", cols: "kind", sort: "", post: "" };
export type F = typeof START;
/** Kept in the address and in saved views, but not filters: Clear leaves them alone. */
export const QUIET = ["q", "rows", "cols", "sort", "post"] as const;
export type Data = ResultOf<"results.data">;
/** Everything a part of the page needs. */
export interface Seen { g: Data; sc: Map<string, Score>; r: Reading; /** Opens one post. */ open: (id: string) => void }

const lookOf = (g: Given, f: F): Look => { const ids = f.accounts ? f.accounts.split(",").filter((id) => g.accounts.some((a) => a.id === id)) : []; return { accounts: ids.length ? ids : null, platform: f.platform || null, kind: f.kind || null, hook: f.hook || null, series: f.series || null, audience: f.audience || null, who: f.who || null, length: f.length || null }; };
export const spanFor = (f: Pick<F, "when" | "from" | "to">, now: number, tz: string): Span => spanOf(f.when === "own" ? { from: f.from || null, to: f.to || null } : f.when === "all" ? "all" : Math.max(1, Math.round(Number(f.when))) || 28, now, tz);
export const sideOf = (s: string, or: Dim): Dim => (DIMS.includes(s as Dim) ? (s as Dim) : or);

export function useSeen(f: F) {
  const q = useQ("results.data", {}, { keep: true }), g = q.data, want = useDeferredValue(f), key = JSON.stringify([want.accounts, want.when, want.from, want.to, want.platform, want.kind, want.hook, want.series, want.audience, want.who, want.length]);
  const sc = useMemo(() => (g ? scores(g.rows, g.now) : null), [g]);
  const r = useMemo(() => (g && sc ? read(g, sc, lookOf(g, want), spanFor(want, g.now, g.tz)) : null), [g, sc, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return { q, g, sc, r };
}
/** Pictures of the videos on screen. They are asked for as posts come into view, and kept. */
export function usePictures(ids: readonly (string | null)[]): Record<string, string> {
  const want = [...new Set(ids.filter((x): x is string => !!x))].sort().slice(0, 200), had = useRef<Record<string, string>>({}), { data } = useQ("results.pictures", { ids: want }, { on: want.length > 0, keep: true });
  return useMemo(() => (had.current = { ...had.current, ...data }), [data]);
}
