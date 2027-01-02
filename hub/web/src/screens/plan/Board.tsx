/** The plan as a board: one column per stage. Cards move with a mouse, a finger, the keyboard, or "Move to" in their menu. */
import { Ellipsis } from "lucide-react";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { STAGES, STAGE_NAMES, type Stage } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { cx, IconButton, Menu, Thumb, Who } from "../../kit";
import { upOf } from "../../../../shared/stand";
import { useSpace } from "../../lib/me";
import { many } from "../../lib/words";
import { videoHref } from "../../lib/video";
import { CodeLine, DayWords, Dot, type Edits } from "./bits";
import { useDrag } from "./drag";
import { fold, usual, type Row } from "./order";
import css from "./plan.module.css";
import { menuFor, Older } from "./Table";

/** How many cards a column starts with, and how many more it draws each time you get near its end. */
const FIRST = 6, STEP = 12;
export function Board({ rows, edits, details, open, unfolded, onFold, moved, first, side, exact, look, onSide }: {
  rows: readonly Row[]; edits: Edits; details: (v: VideoCard) => void; /** Older posted ones show too. */ open: boolean; unfolded: number; onFold: (open: boolean) => void; moved: string | null;
  /** At least this many cards in a column at the start, for Back. */ first: number; /** How far it was scrolled sideways last time. */ side: number; /** Back from a video: exactly that place again. */ exact: boolean; /** The filters, as text. */ look: string; onSide: (x: number) => void;
}) {
  const { may } = useSpace(), box = useRef<HTMLDivElement>(null), heads = useRef<HTMLDivElement>(null), at = useRef(rows); at.current = rows;
  const cols = useMemo(() => { const m = new Map<Stage, Row[]>(STAGES.map((s) => [s, []])); for (const r of rows) m.get(r.v.stage)!.push(r); for (const l of m.values()) l.sort((a, b) => usual(a, b, "stageAt")); return m; }, [rows]);
  const posted = useMemo(() => fold(cols.get("posted")!, open), [cols, open]);

  const card = useCallback((id: string) => at.current.find((r) => r.v.id === id)?.v, []), focus = useRef<string | null>(null);
  const move = useCallback((v: VideoCard, stage: Stage, keep = false) => { if (v.stage === stage) return; if (keep) focus.current = v.id; edits.set(v, { stage }); }, [edits]);
  useDrag({ box, on: may.edit, onDrop: (id, stage) => { const v = card(id); if (v) move(v, stage as Stage); }, onHold: (id) => { const v = card(id); if (v) details(v); } });
  // A card moved with the keyboard keeps the focus in its new column.
  useEffect(() => { if (!focus.current) return; const el = box.current?.querySelector<HTMLElement>(`[data-id="${focus.current}"] a`); if (!el) return; focus.current = null; el.focus({ preventScroll: true }); el.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [rows]);

  /** Brings a column into view sideways. The page itself never moves for it. */
  const across = (stage: Stage) => { const b = box.current!, c = b.querySelector(`[data-stage="${stage}"]`)?.getBoundingClientRect(), r = b.getBoundingClientRect(); if (c) b.scrollLeft += c.left < r.left ? c.left - r.left : c.right > r.right ? c.right - r.right : 0; };

  /* ---- Space picks a card up, the arrows carry it, Space puts it down ---- */
  const [held, setHeld] = useState<{ id: string; to: Stage } | null>(null), [said, setSaid] = useState("");
  const keys = (e: KeyboardEvent) => {
    const id = (e.target as Element).closest<HTMLElement>("[data-id]")?.dataset.id, v = id && card(id); if (!v || !may.edit || (e.target as Element).tagName !== "A") return; const mine = held?.id === id ? held : null;
    if (e.key === " ") { e.preventDefault(); if (!mine) { setHeld({ id: v.id, to: v.stage }); setSaid(`${v.code} picked up. Left and right move it, Space puts it down, Escape leaves it.`); } else { setHeld(null); setSaid(mine.to === v.stage ? "Left where it was." : `${v.code} is in ${STAGE_NAMES[mine.to]}.`); move(v, mine.to, true); } }
    else if (mine && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); const to = STAGES[Math.max(0, Math.min(STAGES.length - 1, STAGES.indexOf(mine.to) + (e.key === "ArrowLeft" ? -1 : 1)))]!; setHeld({ ...mine, to }); setSaid(STAGE_NAMES[to]); across(to); }
    else if (mine && e.key === "Escape") { e.preventDefault(); setHeld(null); setSaid("Left where it was."); }
    else if (mine && e.key === "Enter") { e.preventDefault(); setHeld(null); move(v, mine.to, true); }
  };

  /* On a phone one column fills the screen, and an empty one looks like an empty plan. So the board opens at the first column that has cards.
   * A search that leaves the column in view empty goes there too. Moving a card never moves the board. */
  const looked = useRef<string | null>(null);
  useLayoutEffect(() => {
    const b = box.current!, opens = looked.current === null; if (looked.current === look) return; looked.current = look; if (opens) b.scrollLeft = side;
    if (!(opens && exact) && b.scrollWidth > b.clientWidth + 1) {
      const r = b.getBoundingClientRect(), l = [...b.children].map((e) => { const c = e.getBoundingClientRect(); return { x: c.left, cards: cols.get((e as HTMLElement).dataset.stage as Stage)!.length > 0, seen: Math.min(c.right, r.right) - Math.max(c.left, r.left) >= c.width / 2 }; }), to = l.find((c) => c.cards);
      if (to && !l.some((c) => c.cards && c.seen)) b.scrollLeft = to.x - l[0]!.x;
    }
    heads.current!.scrollLeft = b.scrollLeft;
  }, [look]); // eslint-disable-line react-hooks/exhaustive-deps
  const slide = () => { const x = box.current!.scrollLeft; heads.current!.scrollLeft = x; onSide(x); };
  return (
    <div className={css.board}>
      <div className={css.bheads} ref={heads} aria-hidden="true">{STAGES.map((s) => <div key={s}><Dot stage={s} /><b>{STAGE_NAMES[s]}</b><i>{cols.get(s)!.length}</i></div>)}</div>
      <div className={css.bcols} ref={box} onScroll={slide} onKeyDown={keys}>
        {STAGES.map((s) => (
          <Column key={s} stage={s} first={first} rows={s === "posted" ? posted.shown : cols.get(s)!} over={held?.to === s} total={cols.get(s)!.length} end={s === "posted" && <Older folded={posted.folded} unfolded={unfolded} onFold={onFold} />}
            draw={(r) => <BoardCard key={r.v.id} r={r} edit={may.edit} edits={edits} details={details} move={move} moved={moved === r.v.id} held={held?.id === r.v.id} />} />
        ))}
      </div>
      <p className="sr" role="status">{said}</p>
    </div>
  );
}

function Column({ stage, rows, first, total, over, draw, end }: { stage: Stage; rows: readonly Row[]; first: number; total: number; over: boolean; draw: (r: Row) => ReactNode; end: ReactNode }) {
  const [n, setN] = useState(Math.max(FIRST, first)), eye = useRef<IntersectionObserver | null>(null);
  const last = useCallback((el: HTMLElement | null) => { eye.current?.disconnect(); if (el) (eye.current = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setN((x) => x + STEP); }, { rootMargin: "1000px 500px" })).observe(el); }, []);
  return (
    <section data-stage={stage} data-over={over ? "" : undefined} aria-label={`${STAGE_NAMES[stage]}, ${many(total, "video")}`} className={css.col}>
      <ul>{rows.slice(0, n).map(draw)}</ul>{n < rows.length ? <div ref={last} key={n} className={css.rest} /> : end}
    </section>
  );
}

const BoardCard = memo(function BoardCard({ r, edit, edits, details, move, moved, held }: { r: Row; edit: boolean; edits: Edits; details: (v: VideoCard) => void; move: (v: VideoCard, s: Stage, keep?: boolean) => void; moved: boolean; held: boolean }) {
  const { v } = r, { handle } = useSpace();
  return (
    <li className={cx(css.bcard, moved && css.moved, held && css.held)} data-id={v.id}>
      <Link href={videoHref(v)} className={css.face} draggable={false} title={v.title} aria-description={edit ? "Space picks it up to move it" : undefined}><Thumb up={upOf(v)} src={v.poster} title={v.title} kind={v.kind} className={css.tile} />{v.poster && <b>{v.title}</b>}</Link>
      <CodeLine v={v} />
      <span className={css.bfacts}>{r.day ? <DayWords r={r} line /> : <span>No date</span>}<Who id={v.who} bare none="" /></span>
      {edit && <Menu end items={[{ heading: "Move to" }, ...STAGES.map((s) => ({ label: STAGE_NAMES[s], mark: <span className={css.mdot}><Dot stage={s} /></span>, on: s === v.stage, onPick: () => move(v, s, true) })), "line", ...menuFor(v, handle, edits, details)]} button={(p) => <IconButton small icon={Ellipsis} label={`Move or change ${v.code}`} className={css.corner} {...p} />} />}
    </li>
  );
});
