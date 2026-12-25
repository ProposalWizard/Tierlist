/** What a yes covers. In its own small file, because the rules and the views both need it. */
import { clean } from "../../shared/words";
import type * as T from "../../shared/types";
import { hashed } from "../lib/secret";

const tidy = (o: Record<string, unknown> | null) => (o ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null).sort(([a], [b]) => (a < b ? -1 : 1))) : {});
/** Exactly what a yes covers, as text. Compared again at the second the post is sent. */
export function printOf(p: T.Post, ts: T.Target[], cover: string | null): string {
  return JSON.stringify({ version: p.versionId, cover, at: p.at, again: p.repeatOk, to: ts.filter((t) => t.state !== "cancelled").map((t) => [t.accountId, tidy(clean(t.words) as Record<string, unknown>), tidy(t.options as Record<string, unknown> | null)]).sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1)) });
}
/** The same, short. A screen gets it with the post and gives it back with the yes (`seen`), so nobody says yes to something they weren't shown. */
export const markOf = (print: string) => hashed(print).slice(0, 16);
