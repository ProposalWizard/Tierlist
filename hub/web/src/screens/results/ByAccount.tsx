/** How each account is doing: its usual post, posts against its target, followers over time, and when it was last read. */
import { ArrowDown, ArrowUp, Keyboard, TriangleAlert } from "lucide-react";
import { useMemo } from "react";
import { PLATFORM } from "../../../../shared/lists";
import { fromTo, posts } from "../../../../shared/reading";
import type { AccLine } from "../../../../shared/results";
import { cx, Meter } from "../../kit";
import { useWhen } from "../../lib/me";
import { full, short } from "../../lib/words";
import { AccountName } from "./bits";
import { Spark } from "./charts";
import type { Seen } from "./look";
import css from "./results.module.css";

/** "14% better", with an arrow, or "About the same". */
export function Change({ of: t, than = "" }: { /** 1.14 is 14% better. */ of: number; than?: string }) {
  const up = t > 1, same = Math.abs(t - 1) < 0.03, I = up ? ArrowUp : ArrowDown; return <span className={cx(css.change, !same && (up ? css.up : css.down))}>{!same && <I size={15} aria-hidden />}{same ? "About the same" : `${Math.round(Math.abs(t - 1) * 100)}% ${up ? "better" : "worse"}`}{than}</span>;
}

export function ByAccount({ s: { g, r }, onOpen }: { s: Seen; onOpen: (id: string) => void }) {
  const when = useWhen(), lines = useMemo(() => [...r.lines].sort((p, q) => Number(q.posts > 0) - Number(p.posts > 0)), [r]);
  const curve = useMemo(() => { const m = new Map<string, number[]>(); for (const d of g.days) if (d.followers != null && (!r.span.fromDay || d.day >= r.span.fromDay) && d.day <= r.span.toDay) (m.get(d.accountId) ?? m.set(d.accountId, []).get(d.accountId)!).push(d.followers); return m; }, [g, r]);
  const line = (l: AccLine) => {
    const a = r.accounts.find((x) => x.id === l.id)!, hand = a.how === "hand", from = curve.get(l.id) ?? [];
    return (
      <li key={l.id}><button type="button" onClick={() => onOpen(l.id)}>
        <span className={css.aname}><AccountName a={a} />{a.archivedAt && <small>Put away</small>}</span>
        <span className={css.aview} title={l.typical ? `A usual post here had ${full(l.typical.views)} views ${l.typical.age ? `${l.typical.age === 1 ? "24 hours" : `${l.typical.age} days`} after it went out` : "so far"}` : undefined}>{l.typical ? <><b>{l.typical.views < 1e5 ? full(l.typical.views) : short(l.typical.views)}</b> <small>views {l.typical.age === 0 ? "so far" : l.typical.age === 1 ? "in a day" : `in ${l.typical.age} days`}</small></> : <small>{l.posts ? "No views known yet" : "Nothing out"}</small>}</span>
        <span className={css.aposts}>{l.want ? <><Meter at={l.posts / l.want} label={`${l.posts} of ${l.want} posts`} /><small>{l.posts} of {l.want} posts</small></> : <small>{posts(l.posts)}{l.posts ? ", no target" : ""}</small>}</span>
        <span className={css.agrow}>{l.growth != null && <Change of={l.growth} />}</span>
        {l.followers ? <span className={css.afol}><Spark values={from} w={60} h={20} /><small><b>{l.followers.n >= 0 ? "+" : "-"}{full(Math.abs(l.followers.n))}</b> to {full(l.followers.now)} followers{l.followers.since ? ` since ${fromTo(l.followers.since, l.followers.since, when.today).slice(4)}` : ""}</small></span> : null}
        <small className={cx(css.aread, !!l.followers && css.aside)}>{a.state === "lost" ? <><TriangleAlert size={14} aria-hidden />Needs connecting again</> : hand ? <><Keyboard size={14} aria-hidden />Numbers typed in</> : a.syncedAt ? `Read ${when.ago(a.syncedAt)}` : "Not connected yet"}{a.syncNote && a.state !== "lost" ? `. ${a.syncNote}` : ""}</small>
      </button></li>
    );
  };
  return <section><div className={css.h}><h2>By account</h2></div>{lines.length ? <ul className={css.accs}>{lines.map(line)}</ul> : <p className="dim">No accounts match these filters.</p>}<span className="sr">{lines.map((l) => PLATFORM[r.accounts.find((x) => x.id === l.id)!.platform].name).join(", ")}</span></section>;
}
