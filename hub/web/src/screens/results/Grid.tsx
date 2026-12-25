/** Two things against each other. Colour, number and how many posts in every square; a square opens its posts, an empty one starts a new video. */
import { ArrowLeftRight, Plus } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import type { Kind, Platform } from "../../../../shared/lists";
import { choicesFor, posts, unsetSays, valueName } from "../../../../shared/reading";
import { DIM_NAMES, DIMS, grid, timesShort, valueOf, type Dim, type Idea, type Pile } from "../../../../shared/results";
import { niceDay } from "../../../../shared/time";
import { cx, IconButton, Pick, PlatformMark } from "../../kit";
import { useWhen } from "../../lib/me";
import { heat } from "./bits";
import type { Seen } from "./look";
import { shortNames } from "./names";
import css from "./results.module.css";

const SIDES = DIMS.map((d) => ({ value: d, label: DIM_NAMES[d] })).sort((a, b) => a.label.localeCompare(b.label)), MOST = 8;
/** On these a post is only ever compared with its own kind, so all of them together always come out normal and say nothing. */
const EVEN: Dim[] = ["kind", "account", "platform"];
/** A name without the part in brackets: "Morning (6 to 12)" has its hours in small letters under it. */
const parts = (s: string) => /^(.+) \((.+)\)$/.exec(s)?.slice(1) ?? [s];
const said = (p: Pile) => p.videos >= 3;
/** How many posts stand behind the number: the newest ones can't be compared yet. */
const behind = (p: Pile) => (p.scored && p.scored < p.n ? `${p.scored} of ${posts(p.n)}` : posts(p.n));

export function Grid({ s: { g, sc, r }, a, b, onSides, onOpen, onPlan }: { s: Seen; a: Dim; b: Dim; onSides: (a: Dim, b: Dim) => void; onOpen: (title: string, ids: string[]) => void; onPlan?: (i: Idea) => void }) {
  const when = useWhen(), [all, setAll] = useState(false), short = useMemo(() => shortNames(g.accounts.filter((x) => !x.archivedAt), g.name), [g]), gr = useMemo(() => grid(r.rows, sc, a, b, g.tz, choicesFor(g, a, r), choicesFor(g, b, r), r.ever), [g, sc, r, a, b]);
  const name = (d: Dim, k: string) => valueName(g, d, k), rows = all ? gr.rows : gr.rows.slice(0, MOST), across = gr.cols.length > 1 && !EVEN.includes(a), down = gr.rows.length > 1 && !EVEN.includes(b);
  const plan = (x: string, y: string): Idea | null => { const i: Idea = {}; for (const [d, k] of [[a, x], [b, y]] as const) { if (d === "hook" || d === "series" || d === "audience") i[d] = k; else if (d === "kind") i.kind = k as Kind; else return null; } return i; };
  const square = (p: Pile, title: string) => (p.n ? <button type="button" className={cx(css.sq, said(p) ? heat(p.times) : css.few)} onClick={() => onOpen(title, p.rows)} aria-label={`${title}: ${p.times == null ? "too early to say" : `${timesShort(p.times)} normal`}, ${behind(p)}. Open them`}><b>{timesShort(p.times)}</b><small>{behind(p)}</small></button> : null);
  const cell = (x: string, y: string) => {
    const k = `${x}|${y}`, title = `${name(a, x)}, ${name(b, y)}`, full = square(gr.cell[k]!, title); if (full) return full;
    const last = gr.last[k]; if (last) return <button type="button" className={cx(css.sq, css.gap)} onClick={() => onOpen(title, r.ever.filter((o) => valueOf(o, a, g.tz) === x && valueOf(o, b, g.tz) === y).map((o) => o.id))}><small>Not since {niceDay(when.dayOf(last), when.today).slice(4)}</small></button>;
    const i = onPlan && plan(x, y); return i ? <button type="button" className={cx(css.sq, css.gap)} onClick={() => onPlan!(i)} aria-label={`${title}: not tried. Plan one`}><small><Plus size={14} aria-hidden />Not tried</small></button> : <span className={cx(css.sq, css.gap)}><small>Not tried</small></span>;
  };
  const head = (d: Dim, k: string) => { const acc = d === "account" ? g.accounts.find((c) => c.id === k) : null, [t, small] = parts((acc && short.get(k)) ?? name(d, k)); return <>{(acc || d === "platform") && <PlatformMark platform={acc?.platform ?? (k as Platform)} size={16} />}<span title={name(d, k)}>{t}</span>{small && <small>{small}</small>}</>; };
  return (
    <section>
      <div className={css.h}>
        <h2>{DIM_NAMES[a]} and {DIM_NAMES[b].toLowerCase()}</h2>
        <div className={css.sides}><Pick aria-label="Down the side" value={a} options={SIDES} onValue={(v) => v && onSides(v as Dim, v === b ? a : b)} /><IconButton icon={ArrowLeftRight} label="Swap the sides" onClick={() => onSides(b, a)} /><Pick aria-label="Along the top" value={b} options={SIDES} onValue={(v) => v && onSides(v === a ? b : a, v as Dim)} /></div>
      </div>
      {!gr.rows.length || !gr.cols.length ? <p className="dim">Nothing to show: no post here says its {DIM_NAMES[gr.rows.length ? b : a].toLowerCase()} yet.</p> : (
        <div className={css.scroll} tabIndex={gr.cols.length > 4 ? 0 : undefined}>
          <table className={css.grid} data-wide={b === "account" || undefined} style={{ "--c": gr.cols.length + (across ? 1 : 0) } as CSSProperties}>
            <thead><tr><td />{gr.cols.map((y) => <th key={y} scope="col">{head(b, y)}</th>)}{across && <th scope="col">All</th>}</tr></thead>
            <tbody>
              {rows.map((x) => <tr key={x}><th scope="row">{head(a, x)}</th>{gr.cols.map((y) => <td key={y}>{cell(x, y)}</td>)}{across && <td className={css.sum}>{square(gr.across[x]!, name(a, x)) ?? <span className={css.sq}><small>None</small></span>}</td>}</tr>)}
              {down && <tr className={css.sum}><th scope="row">All</th>{gr.cols.map((y) => <td key={y}>{square(gr.down[y]!, name(b, y)) ?? <span className={css.sq}><small>None</small></span>}</td>)}{across && <td />}</tr>}
            </tbody>
          </table>
        </div>
      )}
      {gr.rows.length > MOST && <button type="button" className={css.link} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${gr.rows.length}`}</button>}
      {gr.rows.length > 0 && gr.cols.length > 0 && <><p className={css.key}><span>Weaker{[0.4, 0.6, 0.8, 1, 1.2, 1.6, 2].map((t) => <i key={t} className={heat(t)} />)}Stronger</span><span><i className={css.nil} />Fewer than 3 to go by</span></p>
      {gr.unset > 0 && <p className={css.under}>{unsetSays(gr.unset, a, b)}.</p>}</>}
    </section>
  );
}
