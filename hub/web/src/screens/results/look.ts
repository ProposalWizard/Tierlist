/** What the page is looking at: the filters in the address, the posts they leave, and what those say. Everything is worked out here in the browser, so a filter answers at once. */
import { useMemo, useRef } from "react";
import { read, type Given, type Reading } from "../../../../shared/reading";
import { KINDS, PLATFORM } from "../../../../shared/lists";
import { DIMS, LENGTHS, scores, spanOf, type Dim, type Look, type Score, type Span } from "../../../../shared/results";
import { useQ, type ResultOf } from "../../lib/hub";
import { idsOf } from "./names";

export const START = { accounts: "", when: "28", from: "", to: "", platform: "", kind: "", hook: "", series: "", audience: "", who: "", length: "", q: "", rows: "hook", cols: "kind", sort: "", post: "" };
export type F = typeof START;
/** Kept in the address and in saved views, but not filters: Clear leaves them alone. */
export const QUIET = ["q", "rows", "cols", "sort", "post"] as const;
export type Data = ResultOf<"results.data">;
/** Everything a part of the page needs. */
export interface Seen { g: Data; sc: Map<string, Score>; r: Reading; /** Opens one post. */ open: (id: string) => void }

/** Only what the page can show a control for: a word in the address that means nothing is left out. */
const oneOf = (s: string, all: readonly string[]) => (all.includes(s) ? s : null);
const lookOf = (g: Given, f: F): Look => ({ accounts: idsOf(g, f), platform: oneOf(f.platform, Object.keys(PLATFORM)), kind: oneOf(f.kind, KINDS), hook: f.hook || null, series: f.series || null, audience: f.audience || null, who: f.who || null, length: oneOf(f.length, LENGTHS) });
export const spanFor = (f: Pick<F, "when" | "from" | "to">, now: number, tz: string): Span => spanOf(f.when === "own" ? { from: f.from || null, to: f.to || null } : f.when === "all" ? "all" : Math.min(3650, Math.max(1, Math.round(Number(f.when)))) || 28, now, tz);
export const sideOf = (s: string, or: Dim): Dim => (DIMS.includes(s as Dim) ? (s as Dim) : or);

export function useSeen(f: F) {
  const q = useQ("results.data", {}, { keep: true }), g = q.data, key = JSON.stringify([f.accounts, f.when, f.from, f.to, f.platform, f.kind, f.hook, f.series, f.audience, f.who, f.length]);
  const sc = useMemo(() => (g ? scores(g.rows, g.now) : null), [g]);
  const r = useMemo(() => (g && sc ? read(g, sc, lookOf(g, f), spanFor(f, g.now, g.tz)) : null), [g, sc, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return { q, g, sc, r };
}
/** Pictures of the videos on screen. They are asked for as posts come into view, and kept. */
export function usePictures(ids: readonly (string | null)[]): Record<string, string> {
  const want = [...new Set(ids.filter((x): x is string => !!x))].sort().slice(0, 200), had = useRef<Record<string, string>>({}), { data } = useQ("results.pictures", { ids: want }, { on: want.length > 0, keep: true });
  return useMemo(() => (had.current = { ...had.current, ...data }), [data]);
}
