/** Every post behind the numbers. A table you can sort on a computer, one row for each post on a phone. A row opens the post. */
import { ArrowDown, ArrowUp } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { KIND_NAMES } from "../../../../shared/lists";
import { accountName, earlier, posts, whyNone } from "../../../../shared/reading";
import { only, type ResultRow, type Score } from "../../../../shared/results";
import { cx, Pick, SearchBox } from "../../kit";
import { useWhen } from "../../lib/me";
import { full, short } from "../../lib/words";
import { AccountName, Dash, Pic, Then, Times, useNarrow } from "./bits";
import { usePictures, type Seen } from "./look";
import { shortNames } from "./names";
import css from "./results.module.css";

type Key = "title" | "account" | "at" | "views" | "times" | "likes" | "comments" | "shares" | "avgPct" | "follows";
interface Col { key: Key; label: string; /** Best at the top when it is first picked. */ down: boolean; wide: number }
const COLS: Col[] = [{ key: "title", label: "Post", down: false, wide: 0 }, { key: "account", label: "Account", down: false, wide: 124 }, { key: "at", label: "Date", down: true, wide: 62 }, { key: "views", label: "Views", down: true, wide: 74 }, { key: "times", label: "Times normal", down: true, wide: 80 }, { key: "likes", label: "Likes", down: true, wide: 66 }, { key: "comments", label: "Comments", down: true, wide: 102 }, { key: "shares", label: "Shares", down: true, wide: 76 }, { key: "avgPct", label: "Watched", down: true, wide: 90 }, { key: "follows", label: "Followers won", down: true, wide: 94 }];
const SAYS: [string, string][] = [["times", "Best first"], ["times.up", "Weakest first"], ["at", "Newest first"], ["at.up", "Oldest first"], ["views", "Most views"], ["likes", "Most likes"], ["comments", "Most comments"], ["shares", "Most shares"], ["avgPct", "Watched longest"], ["follows", "Most followers won"]];
/** A phone shows ten first: the page is long there. */
const STEP = 20, PHONE = 10;

/** One post as a line: picture, title, account and date, and how it did. Used on phones and in every window with posts. */
export function PostLine({ r, sc, g, pictures, onOpen, end }: { r: ResultRow; sc: Score | undefined; g: Seen["g"]; pictures: Record<string, string>; onOpen: (id: string) => void; end?: ReactNode }) {
  const when = useWhen(), then = end ? null : earlier(sc, r.views); return <li className={css.pline}><Pic r={r} pictures={pictures} /><div><button type="button" className={css.open} onClick={() => onOpen(r.id)}>{r.title}</button><small><AccountName a={g.accounts.find((a) => a.id === r.accountId)} />{when.date(when.dayOf(r.at)).slice(4)}</small></div><span className={css.pend}><Times of={sc} kind={r.kind} /><Then of={sc} views={end ? null : r.views} />{end ?? <small title={full(r.views)}>{r.views == null ? <Dash why={sc?.why || "No numbers yet"} /> : `${short(r.views)} ${then ? "now" : "views"}`}</small>}</span></li>;
}

export function Posts({ s, q, sort, set }: { s: Seen; q: string; sort: string; set: (p: { q?: string; sort?: string }) => void }) {
  const { g, sc, r, open } = s, when = useWhen(), /* The whole table needs the room. */ narrow = useNarrow(1250), first = useNarrow() ? PHONE : STEP, [more, setMore] = useState(0), n = first + more, [k, up] = (sort || "times").split(".") as [Key, string?], key = COLS.some((c) => c.key === k) ? k : "times";
  const cols = useMemo(() => COLS.filter((c) => !["likes", "comments", "shares", "avgPct", "follows"].includes(c.key) || r.rows.some((x) => x[c.key as "likes"] != null)), [r]);
  const list = useMemo(() => {
    const val = (x: ResultRow): number | string | null => (key === "times" ? sc.get(x.id)?.times ?? null : key === "title" ? x.title.toLowerCase() : key === "account" ? accountName(g, x.accountId).toLowerCase() : x[key]), way = (COLS.find((c) => c.key === key)!.down ? -1 : 1) * (up ? -1 : 1);
    // Posts without the number always come last, whichever way it is sorted.
    return only(r.rows, { q }).map((x) => ({ x, v: val(x) })).sort((a, b) => (a.v == null || b.v == null ? Number(a.v == null) - Number(b.v == null) : a.v < b.v ? -way : a.v > b.v ? way : 0) || b.x.at - a.x.at).map((p) => p.x);
  }, [r, sc, g, q, key, up]), shown = list.slice(0, n), pictures = usePictures(shown.map((x) => x.videoId)), names = useMemo(() => shortNames(g.accounts.filter((a) => !a.archivedAt), g.name), [g]);
  if (!r.rows.length) return null; const thens = !narrow && shown.some((x) => earlier(sc.get(x.id), x.views));
  const how = (id: string) => g.accounts.find((a) => a.id === id)?.how, num = (x: ResultRow, c: Key) => { const v = x[c as "likes"]; return v == null ? <Dash why={whyNone(c as "likes", x, how(x.accountId), g.now)} /> : c === "avgPct" ? `${Math.round(v * 100)}%` : c === "follows" ? `${v >= 0 ? "+" : "-"}${full(Math.abs(v))}` : <span title={full(v)}>{v < 1e5 ? full(v) : short(v)}</span>; };
  const pick = (c: Col) => { set({ sort: c.key === key ? (up ? "" : `${c.key}.up`) : c.key }); setMore(0); };
  return (
    <section>
      <div className={css.h}><h2>Posts</h2><div className={css.sides}><SearchBox label={narrow ? "Search" : "Search these posts"} value={q} onValue={(v) => { set({ q: v }); setMore(0); }} />{narrow && <Pick aria-label="Sort" value={up ? `${key}.up` : key} options={SAYS.map(([value, label]) => ({ value, label }))} onValue={(v) => { set({ sort: v ?? "" }); setMore(0); }} />}</div></div>
      {!list.length ? <p className="dim">No post here has "{q.trim()}" in its title.</p> : narrow ? <ul className={css.lines}>{shown.map((x) => <PostLine key={x.id} r={x} sc={sc.get(x.id)} g={g} pictures={pictures} onOpen={open} end={key === "times" || key === "views" || key === "at" || key === "title" || key === "account" ? undefined : <small>{x[key] == null ? "–" : num(x, key)} {{ likes: "likes", comments: "comments", shares: "shares", avgPct: "watched", follows: "followers" }[key]}</small>} />)}</ul> : (
        <table className={css.posts}>
          <colgroup>{cols.map((c) => <col key={c.key} style={c.wide ? { width: c.key === "times" && thens ? 104 : c.wide } : undefined} />)}</colgroup>
          <thead><tr>{cols.map((c) => <th key={c.key} scope="col" aria-sort={c.key !== key ? undefined : c.down !== !!up ? "descending" : "ascending"} className={c.wide && c.key !== "account" ? css.right : undefined}><button type="button" onClick={() => pick(c)}>{c.label}{c.key === key && (c.down !== !!up ? <ArrowDown size={15} aria-hidden /> : <ArrowUp size={15} aria-hidden />)}</button></th>)}</tr></thead>
          <tbody>{shown.map((x) => <tr key={x.id}>{cols.map((c) => c.key === "title" ? <td key={c.key}><div className={css.post}><Pic r={x} pictures={pictures} /><div><button type="button" className={css.open} onClick={() => open(x.id)}>{x.title}</button><small>{[x.code, KIND_NAMES[x.kind]].filter(Boolean).join(" ")}{x.hook ? `, ${x.hook}` : ""}</small></div></div></td> : c.key === "account" ? <td key={c.key}><AccountName a={g.accounts.find((a) => a.id === x.accountId)} as={names.get(x.accountId)} /></td> : <td key={c.key} className={css.right}>{c.key === "at" ? <span title={when.at(x.at)}>{when.date(when.dayOf(x.at)).slice(4)}</span> : c.key === "times" ? <><Times of={sc.get(x.id)} kind={x.kind} /><Then of={sc.get(x.id)} views={x.views} /></> : num(x, c.key)}</td>)}</tr>)}</tbody>
        </table>
      )}
      <div className={cx("row", css.under)}>{list.length > n && <button type="button" className={css.link} onClick={() => setMore(more + (n < 100 ? STEP : 100))}>Show more</button>}<span>{list.length > n ? `${n} of ${posts(list.length)}` : posts(list.length)}</span></div>
    </section>
  );
}
