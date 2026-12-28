/** Which days (or weeks) and accounts had nothing. One square for each: filled when something went out, empty when nothing did. */
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { fromTo, listOf, place, posts, runs } from "../../../../shared/reading";
import { cx } from "../../kit";
import { useWhen } from "../../lib/me";
import { AccountName } from "./bits";
import type { Seen } from "./look";
import css from "./results.module.css";

export function Gaps({ s: { g, r }, onOpen }: { s: Seen; onOpen: (title: string, ids: string[]) => void }) {
  const when = useWhen(), [at, setAt] = useState<{ l: number; c: number } | null>(null), gs = r.gaps, box = useRef<HTMLDivElement>(null), many = gs?.cols.length ?? 0;
  // Too many weeks for the screen: it opens on the newest ones.
  useLayoutEffect(() => { const b = box.current; if (b) b.scrollLeft = b.scrollWidth; }, [many]);
  if (!gs?.of || !many) return null; // Until the first whole day is over there is nothing to say.
  const week = gs.by === "week", col = (i: number) => fromTo(gs.cols[i]!.from, gs.cols[i]!.to, when.today), name = (id: string) => place(g, id), any = gs.cols.map((_, c) => gs.lines.reduce((s, l) => s + (l.cells[c]!.n ?? 0), 0)), hit = at && gs.lines[at.l]?.cells[at.c] ? at : null, live = (i: number) => gs.cols[i]!.to >= r.span.toDay && r.span.toDay === when.today;
  const tone = (n: number | null, want: number | null) => (n == null ? css.before : n === 0 ? css.nil : week && want ? (n >= want ? css.s3 : n >= want / 2 ? css.s2 : css.s1) : n === 1 ? css.s1 : n === 2 ? css.s2 : css.s3);
  const say = (l: number, c: number) => { const { n, want } = gs.lines[l]!.cells[c]!; return `${n == null ? "Before its first post" : n ? posts(n) : live(c) && !week ? "Nothing yet" : "Nothing"}${want ? `, goal ${want}` : ""}`; };
  const open = (l: number, c: number) => { const id = gs.lines[l]!.id, { from, to } = gs.cols[c]!, ids = r.ever.filter((x) => x.accountId === id && when.dayOf(x.at) >= from && when.dayOf(x.at) <= to).map((x) => x.id); if (ids.length) onOpen(`${name(id)}, ${col(c)}`, ids); };
  // A finger covers four squares, so on a phone a tap (or a slide along them) picks one and says what it is, and a button opens it.
  const slide = (e: PointerEvent) => { if (e.pointerType === "mouse") return; const [l, c] = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-at]")?.getAttribute("data-at")?.split("/").map(Number) ?? []; if (l != null && c != null) setAt({ l, c }); }, fingers = () => !matchMedia("(hover: hover)").matches;
  const keys = (e: KeyboardEvent, l: number, c: number) => { const by = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, [number, number]>)[e.key]; if (!by) return; e.preventDefault(); const to = { l: Math.max(0, Math.min(gs.lines.length - 1, l + by[0])), c: Math.max(0, Math.min(gs.cols.length - 1, c + by[1])) }; setAt(to); (e.currentTarget.closest("[data-gaps]")?.querySelector(`[data-at="${to.l}/${to.c}"]`) as HTMLElement | null)?.focus(); };
  const marks = gs.cols.map((c, i) => (week ? (i % (gs.cols.length > 14 ? 4 : 2) === 0 ? when.date(c.from).slice(4) : "") : gs.cols.length <= 9 ? when.date(c.from).slice(0, 6) : new Date(`${c.from}T12:00:00Z`).getUTCDay() === 1 ? when.date(c.from).slice(4) : ""));
  const empties = runs(gs.empty, when.today);
  return (
    <section>
      <div className={css.h}><h2>Gaps</h2></div>
      <p className={css.lead}>{gs.empty.length ? <>Nothing went out {gs.lines.length > 1 && "anywhere "}on <b>{gs.empty.length} of {gs.of} days</b>: {listOf(empties.slice(-6).map((d) => d.replace(/ /g, "\u00a0")))}{empties.length > 6 ? ", and days before that" : ""}.</> : <>Something went out on every one of {gs.of} days.</>}</p>
      <div className={css.gscroll} ref={box}><div className={css.gaps} style={{ "--n": gs.cols.length, "--least": week ? "15px" : gs.cols.length > 9 ? "9px" : "22px" } as CSSProperties} data-gaps data-fits={many <= 28 || undefined} onPointerMove={slide} onPointerLeave={(e) => { if (e.pointerType === "mouse") setAt(null); }}>
        <div className={css.gline}><span /><div className={css.marks} aria-hidden>{marks.map((m, i) => <span key={i} data-end={i > gs.cols.length * 0.86 || undefined}>{m}</span>)}</div><span className={css.gend}>Empty days</span></div>
        {gs.lines.map((l, i) => (
          <div key={l.id} className={css.gline}>
            <AccountName a={g.accounts.find((a) => a.id === l.id)} />
            <div className={css.squares}>{l.cells.map((x, c) => <button type="button" key={c} data-at={`${i}/${c}`} tabIndex={(at ? at.l === i && at.c === c : i === 0 && c === gs.cols.length - 1) ? 0 : -1} className={cx(tone(x.n, x.want), hit?.l === i && hit.c === c && css.at)} aria-label={`${name(l.id)}, ${col(c)}: ${say(i, c)}`} onPointerEnter={() => setAt({ l: i, c })} onFocus={() => setAt({ l: i, c })} onClick={() => (fingers() ? setAt({ l: i, c }) : open(i, c))} onKeyDown={(e) => keys(e, i, c)} />)}</div>
            <span className={css.gend}><b>{l.empty}</b> of {l.of}</span>
          </div>
        ))}
        {gs.lines.length > 1 && <div className={css.gline}><span className={css.gany}>Anywhere</span><div className={css.squares} aria-hidden>{any.map((n, c) => <i key={c} className={cx(n ? css.some : css.nil, hit?.c === c && css.at)} />)}</div><span className={css.gend}><b>{gs.empty.length}</b> of {gs.of}</span></div>}
      </div></div>
      <p className={css.key} role="status">{hit ? <><b>{name(gs.lines[hit.l]!.id)}, {col(hit.c)}:</b> {say(hit.l, hit.c)}{!!gs.lines[hit.l]!.cells[hit.c]!.n && fingers() && <button type="button" className={css.link} onClick={() => open(hit.l, hit.c)}>See them</button>}</> : <><span><i className={css.nil} />Nothing</span><span><i className={css.s1} /><i className={css.s2} /><i className={css.s3} />{week ? "Closer to its goal" : "1, 2, 3 or more posts"}</span></>}</p>
    </section>
  );
}
