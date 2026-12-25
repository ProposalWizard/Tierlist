/**
 * Reading and changing things in the hub.
 *   const q = useQ("videos.list", { kind: "short" })            reads, and stays up to date by itself
 *   const save = useAct("video.update"); save.run({ id, title }) changes one thing
 *   useBook("people.list", { space }) and askBook("people.set", …) are the same for people, keys and phones
 */
import { keepPreviousData, QueryClient, useQuery, type Query, type UseQueryResult } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import type { ActionName, ArgsOf, QueryName, ResultOf } from "../../../worker/core/areas";
import type { BookArgs, BookName, BookResult } from "../../../worker/core/book";
import type { Trouble } from "../../../worker/core/kit";
import { toast } from "../kit/toast";
import { call, HubError, onRefused, saying } from "./api";
import { AREAS_OF } from "./areas";
import { useSpace } from "./me";

export type { ActionName, ArgsOf, QueryName, ResultOf } from "../../../worker/core/areas";
export type { BookArgs, BookName, BookResult } from "../../../worker/core/book";
export { HubError, saying } from "./api";

/** Without a connection there is no use in asking three more times: the page says so at once, and asks again by itself when the connection is back. */
const again = (n: number, e: unknown) => n < 3 && e instanceof HubError && (e.code === "slow" || (e.code === "net" && navigator.onLine !== false));
/** The profile whose live line is open. While it is, an answer from that profile stays true until the hub says otherwise, so coming back to a tab or a screen asks nothing again. */
let live: string | null = null;
export const setLive = (space: string | null) => { live = space; };
const sure = (q: { queryKey: readonly unknown[] }) => live !== null && q.queryKey[0] === live && Object.hasOwn(AREAS_OF, String(q.queryKey[1]));
export const cache = new QueryClient({ defaultOptions: { queries: { staleTime: (q) => (sure(q) ? 5 * 60_000 : 20_000), gcTime: 30 * 60_000, retry: again, networkMode: "always", refetchOnWindowFocus: (q) => !sure(q), refetchOnReconnect: true } } });
// Taken out, or given another role, while this page could not hear it: ask who you are here, and the page closes or changes by itself.
onRefused(() => void cache.invalidateQueries({ queryKey: ["me"] }));

/* ------------------------------------------------ questions asked at the same moment travel together */
interface Waiting { do: string; with: unknown; ok: (v: unknown) => void; no: (e: unknown) => void }
const waiting = new Map<string, Waiting[]>();
export function read<N extends QueryName>(space: string, name: N, args: ArgsOf<N>): Promise<ResultOf<N>> {
  return new Promise<unknown>((ok, no) => {
    const q = waiting.get(space), w = { do: name, with: args, ok, no }; if (q) { q.push(w); return; }
    waiting.set(space, [w]); setTimeout(() => { const all = waiting.get(space)!; waiting.delete(space); for (let i = 0; i < all.length; i += 30) void send(space, all.slice(i, i + 30)); }, 0);
  }) as Promise<ResultOf<N>>;
}
async function send(space: string, q: Waiting[]) {
  try {
    if (q.length === 1) { q[0]!.ok((await call(`/api/s/${space}/run`, { do: q[0]!.do, with: q[0]!.with })).value); return; }
    const { value } = await call<({ ok: true; value: unknown } | { ok: false; code: Trouble; message: string })[]>(`/api/s/${space}/many`, { all: q.map((w) => ({ do: w.do, with: w.with })) });
    q.forEach((w, i) => { const r = value[i]; if (r?.ok) w.ok(r.value); else w.no(new HubError(r?.code ?? "bad", r?.message ?? "Something went wrong. Try again in a moment.")); });
  } catch (e) { q.forEach((w) => w.no(e)); }
}

export interface AskOpts {
  /** false: don't ask yet. */ on?: boolean;
  /** Keep showing the old answer while a new one loads (for filters). */ keep?: boolean;
  /** Ask again every so many milliseconds. */ every?: number;
}
/** Reads something and stays live. Same question in two places is asked once. */
export function useQ<N extends QueryName>(name: N, args: ArgsOf<N>, o: AskOpts = {}): UseQueryResult<ResultOf<N>, HubError> {
  const { id } = useSpace();
  return useQuery<ResultOf<N>, HubError>({ queryKey: [id, name, args], queryFn: () => read(id, name, args), enabled: o.on !== false, refetchInterval: o.every, ...(o.keep ? { placeholderData: keepPreviousData as never } : {}) });
}
/** Gets an answer ready before it is needed. */
export const warm = <N extends QueryName>(space: string, name: N, args: ArgsOf<N>) => cache.prefetchQuery({ queryKey: [space, name, args], queryFn: () => read(space, name, args) });

/**
 * Asks again for everything that depends on these areas. No areas: everything in the profile. `before`: also what was answered before that moment.
 * What a page shows in passing ("~" in areas.ts) is marked as old, and only asked for when somebody comes to look (`look`), or when it is an hour old.
 */
export function refresh(space: string, areas?: readonly string[], before = 0, look = false) {
  const on = (q: Query, mark: "" | "~") => q.queryKey[0] === space && (AREAS_OF[q.queryKey[1] as QueryName] ?? []).some((a) => areas!.some((x) => a === mark + x)), hour = Date.now() - 3_600_000;
  if (areas?.length) void cache.invalidateQueries({ predicate: (q) => on(q, "~"), refetchType: "none" });
  void cache.invalidateQueries({ predicate: (q) => q.queryKey[0] === space && (!areas || q.state.dataUpdatedAt < before || on(q, "") || (q.state.isInvalidated && (look || q.state.dataUpdatedAt < hour))) });
}

/* ------------------------------------------------ changes */
/** Changes the answers already on screen: see("videos.list", (list) => …). */
export type See = <N extends QueryName>(name: N, change: (old: ResultOf<N>, args: ArgsOf<N>) => ResultOf<N>) => void;
export interface ActOpts<N extends ActionName> {
  /** A short message when it worked. */
  says?: string | ((r: ResultOf<N>, a: ArgsOf<N>) => string | null | undefined);
  /** Show the change at once, before the server has answered. It is put back if the change fails. */
  first?: (see: See, a: ArgsOf<N>) => void;
  done?: (r: ResultOf<N>, a: ArgsOf<N>) => void;
  /** Show the reason yourself (in a form). Without this it pops up. */
  failed?: (why: string, e: HubError) => void;
}
export interface Act<N extends ActionName> { run: (a: ArgsOf<N>) => Promise<ResultOf<N> | null>; busy: boolean }

/** When this person last changed something on this page. */
export const own = { at: 0 };
/** When each area was last heard of on the live line. */
const heard = new Map<string, number>();
export const hear = (areas: Iterable<string>) => { for (const a of areas) heard.set(a, Date.now()); };
/** The live line normally brings the news of our own change. If it is down, or stays quiet, we ask again ourselves. */
function catchUp(space: string, areas: string[], since: number) {
  if (live !== space) { refresh(space, areas, 0, true); return; }
  setTimeout(() => { const missed = areas.filter((a) => (heard.get(a) ?? 0) < since); if (missed.length) refresh(space, missed, 0, true); }, 1200);
}

export async function change<N extends ActionName>(space: string, name: N, args: ArgsOf<N>, o: ActOpts<N> = {}): Promise<ResultOf<N> | null> {
  const before: [readonly unknown[], unknown][] = [], since = own.at = Date.now();
  o.first?.((n, fn) => {
    const at = { predicate: (q: { queryKey: readonly unknown[] }) => q.queryKey[0] === space && q.queryKey[1] === n };
    void cache.cancelQueries(at, { silent: true });
    for (const [key, old] of cache.getQueriesData(at)) if (old !== undefined) { before.push([key, old]); const next: unknown = fn(old as never, key[2] as never); cache.setQueryData(key, () => next); }
  }, args);
  try {
    const { value, changed } = await call<ResultOf<N>>(`/api/s/${space}/run`, { do: name, with: args });
    own.at = Date.now(); catchUp(space, changed, since);
    o.done?.(value, args); const m = typeof o.says === "function" ? o.says(value, args) : o.says; if (m) toast(m);
    return value;
  } catch (e) {
    for (const [key, old] of before.reverse()) cache.setQueryData(key, () => old);
    const err = e instanceof HubError ? e : new HubError("bad", saying(e)); if (err.code === "clash" || err.code === "gone") refresh(space);
    if (o.failed) o.failed(err.message, err); else if (err.code !== "login") toast.bad(err.message);
    return null;
  }
}
/** Changes something. `run` gives the answer, or null when it failed (the reason has then been shown). */
export function useAct<N extends ActionName>(name: N, o: ActOpts<N> = {}): Act<N> {
  const { id } = useSpace(), [n, setN] = useState(0), opts = useRef(o); opts.current = o;
  const run = useCallback(async (a: ArgsOf<N>) => { setN((x) => x + 1); try { return await change(id, name, a, opts.current); } finally { setN((x) => x - 1); } }, [id, name]);
  return { run, busy: n > 0 };
}

/* ------------------------------------------------ people, keys, phones: the address book */
export const askBook = async <N extends BookName>(name: N, args: BookArgs<N>): Promise<BookResult<N>> => (await call<BookResult<N>>("/api/hub/ask", { do: name, with: args })).value;
export const useBook = <N extends BookName>(name: N, args: BookArgs<N>, o: AskOpts = {}): UseQueryResult<BookResult<N>, HubError> => useQuery<BookResult<N>, HubError>({ queryKey: ["book", name, args], queryFn: () => askBook(name, args), enabled: o.on !== false });
/** Asks the address book again, after a change to it. */
export const refreshBook = () => { void cache.invalidateQueries({ queryKey: ["book"] }); void cache.invalidateQueries({ queryKey: ["me"] }); };
/** Changes something in the address book. Failures pop up, unless `failed` is given. */
export async function changeBook<N extends BookName>(name: N, args: BookArgs<N>, o: { says?: string; failed?: (why: string) => void } = {}): Promise<BookResult<N> | null> {
  try { const r = await askBook(name, args); refreshBook(); if (o.says) toast(o.says); return r; } catch (e) { if (o.failed) o.failed(saying(e)); else toast.bad(saying(e)); return null; }
}
