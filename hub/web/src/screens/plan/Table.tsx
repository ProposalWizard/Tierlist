/** The plan as a table on a computer, and as a list of cards on a phone. A row is changed right where it stands. */
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, CalendarDays, Copy, Ellipsis, Plus, Rows3, SquarePen, X } from "lucide-react";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link } from "wouter";
import type { Stage } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { Button, Check, ChoicePick, copy, cx, IconButton, Input, KindMark, Menu, PersonPick, Pick, StageMark, StagePick, Thumb, Who, type MenuItem } from "../../kit";
import { usePeople, useSpace } from "../../lib/me";
import { many } from "../../lib/words";
import { CodeLine, DayWords, Dot, Month, Pop, useNew, usePress, WhenOf, type Edits } from "./bits";
import type { Start } from "./NewVideo";
import { GROUPS, type Part, type Row, type SortBy } from "./order";
import css from "./plan.module.css";

export interface ListProps {
  /** In order. */ rows: readonly Row[]; /** The same rows in groups, when a grouping is on. */ groups: readonly Part[] | null;
  edits: Edits; details: (v: VideoCard) => void;
  /** Older ones folded away under the last row, or how many of them were asked for and can fold away again. */ folded: number; unfolded: number; onFold: (open: boolean) => void;
  /** How many rows to draw at first, and where to say how many are drawn now: Back brings the same number back. */ first: number; onDrawn: (n: number) => void;
  /** What a title typed in the last row takes with it from the filters, and whether a video shows in this list. */ start: Start; shows: (v: VideoCard) => boolean;
  /** The one that just moved to another place in the list. */ moved: string | null;
}

/* ------------------------------------------------ drawing rows as you get to them */
const STEP = 60;
/** Draws the first rows now and the rest as they come near the window, so 300 videos open as fast as 30. */
export function useDraw(first: number, onDrawn: (n: number) => void): [number, (el: HTMLElement | null) => void] {
  const [n, setN] = useState(Math.max(STEP, first)), eye = useRef<IntersectionObserver | null>(null), tell = useRef(onDrawn); tell.current = onDrawn;
  useEffect(() => tell.current(n), [n]);
  const end = useCallback((el: HTMLElement | null) => { eye.current?.disconnect(); if (el) (eye.current = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setN((x) => x + STEP); }, { rootMargin: "1400px 0px" })).observe(el); }, []);
  return [n, end];
}
/** Only the first `n` rows of all the groups together. */
function cut(groups: readonly Part[], n: number): Part[] { const out: Part[] = []; for (const g of groups) { if (n <= 0) break; out.push(g.rows.length > n ? { ...g, rows: g.rows.slice(0, n) } : g); n -= g.rows.length; } return out; }
/** How much fits: 2 is every column, 1 leaves out the hook, 0 the format too. */
function useRoom(box: RefObject<HTMLElement | null>): number {
  const [room, setRoom] = useState(2);
  useLayoutEffect(() => { const el = box.current!, f = () => { const w = el.clientWidth; setRoom(w >= 880 ? 2 : w >= 760 ? 1 : 0); }; f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, [box]);
  return room;
}

/** "Show 41 older" under the last row, and the way back. */
export const Older = ({ folded, unfolded, onFold }: Pick<ListProps, "folded" | "unfolded" | "onFold">) => (folded > 0 ? <Button text small onClick={() => onFold(true)}>Show {folded} older</Button> : unfolded > 0 ? <Button text small onClick={() => onFold(false)}>Hide the older ones</Button> : null);

/* ------------------------------------------------ the table */
const HEADS: { by: SortBy; name: string; room: number }[] = [{ by: "title", name: "Video", room: 0 }, { by: "stage", name: "Stage", room: 0 }, { by: "who", name: "Responsible", room: 0 }, { by: "kind", name: "Format", room: 1 }, { by: "hook", name: "Hook", room: 2 }, { by: "date", name: "Date", room: 0 }];

export function PlanTable({ rows, groups, edits, details, folded, unfolded, onFold, first, onDrawn, start, shows, moved, sort, onSort, group, onGroup, ticked, onTicked, onHold }: ListProps & {
  sort: string; onSort: (s: string) => void; group: string; onGroup: (g: string) => void; ticked: ReadonlySet<string>; onTicked: (s: ReadonlySet<string>) => void;
  /** True while a day window is open: the rows must not move under it. */ onHold: (on: boolean) => void;
}) {
  const { may } = useSpace(), box = useRef<HTMLDivElement>(null), room = useRoom(box), [n, end] = useDraw(first, onDrawn), shift = useRef(false), anchor = useRef<string | null>(null);
  const order = useMemo(() => (groups ? groups.flatMap((g) => g.rows) : rows), [groups, rows]), now = useRef({ order, ticked }); now.current = { order, ticked };
  /** Ticks one; with Shift held, everything between the last one and this one. */
  const tick = useCallback((id: string, on: boolean) => {
    const s = new Set(now.current.ticked), ids = now.current.order.map((r) => r.v.id), a = anchor.current ? ids.indexOf(anchor.current) : -1, b = ids.indexOf(id);
    for (const x of shift.current && a >= 0 && b >= 0 ? ids.slice(Math.min(a, b), Math.max(a, b) + 1) : [id]) { if (on) s.add(x); else s.delete(x); }
    anchor.current = id; onTicked(s);
  }, [onTicked]);
  const picked = useMemo(() => (ticked.size ? order.filter((r) => ticked.has(r.v.id)).map((r) => r.v) : []), [order, ticked]), every = () => onTicked(new Set(picked.length === rows.length ? [] : rows.map((r) => r.v.id))), wide = 5 + room + (may.edit ? 2 : 0), away = !!rows[0]?.v.archivedAt;
  const line = (r: Row) => <TableRow key={r.v.id} r={r} on={ticked.has(r.v.id)} edit={may.edit} room={room} edits={edits} onTick={tick} details={details} onHold={onHold} moved={moved === r.v.id} />;
  return (
    <div ref={box} onPointerDownCapture={(e) => { shift.current = e.shiftKey; }} onKeyDownCapture={(e) => { shift.current = e.shiftKey; }}>
      <table className={css.table} aria-label="Videos">
        <colgroup>{may.edit && <col style={{ width: 34 }} />}<col style={{ width: 74 }} /><col /><col style={{ width: 136 }} /><col style={{ width: 118 }} />{room > 0 && <col style={{ width: 84 }} />}{room > 1 && <col style={{ width: 116 }} />}<col style={{ width: 108 }} />{may.edit && <col style={{ width: 40 }} />}</colgroup>
        <thead>
          {picked.length > 0 ? <tr><th colSpan={wide} scope="col" className={css.bulk}><Bulk picked={picked} all={picked.length === rows.length} edits={edits} away={away} onAll={every} onNone={() => onTicked(new Set())} /></th></tr> : (
            <tr>
              {may.edit && <th scope="col"><Check checked={false} onChecked={every} label="Tick all of them" className={css.tick} /></th>}
              <th scope="col"><span className="sr">Picture</span></th>
              {HEADS.filter((h) => h.room <= room).map((h) => <Head key={h.by} by={h.by} name={h.name} sort={sort} onSort={onSort}>{!may.edit && h.by === "date" && <GroupBy value={group} onValue={onGroup} />}</Head>)}
              {may.edit && <th scope="col"><GroupBy value={group} onValue={onGroup} /></th>}
            </tr>
          )}
        </thead>
        {groups ? cut(groups, n).map((g) => <tbody key={g.key || "none"}><tr className={css.group}><th colSpan={wide} scope="rowgroup"><GroupName by={group} part={groups.find((x) => x.key === g.key)!} /></th></tr>{g.rows.map(line)}</tbody>) : <tbody>{rows.slice(0, n).map(line)}</tbody>}
        {(n < rows.length || folded + unfolded > 0) && <tbody>{n < rows.length ? <tr ref={end} key={n} className={css.rest}><td colSpan={wide} /></tr> : <tr className={css.rest}><td colSpan={wide}><Older {...{ folded, unfolded, onFold }} /></td></tr>}</tbody>}
        {may.edit && !away && <tfoot><tr><td colSpan={wide}><QuickAdd start={start} shows={shows} /></td></tr></tfoot>}
      </table>
    </div>
  );
}
const GroupName = ({ by, part }: { by: string; part: Part }) => <span className={css.gname}>{by === "stage" && <Dot stage={part.key as Stage} />}<b>{part.name}</b><i>{part.rows.length}</i></span>;

function Head({ by, name, sort, onSort, children }: { by: SortBy; name: string; sort: string; onSort: (s: string) => void; children?: ReactNode }) {
  const up = sort === by, down = sort === `-${by}`, I = up ? ArrowUp : ArrowDown;
  return <th scope="col" aria-sort={up ? "ascending" : down ? "descending" : "none"}><span className={css.head}><button type="button" title={up ? "Sort the other way" : down ? "Back to the usual order" : `Sort by ${name.toLowerCase()}`} onClick={() => onSort(up ? `-${by}` : down ? "" : by)}>{name}{(up || down) && <I aria-hidden />}</button>{children}</span></th>;
}
function GroupBy({ value, onValue }: { value: string; onValue: (g: string) => void }) {
  return <Menu end items={[{ heading: "Group by" }, { label: "Nothing", on: !value, onPick: () => onValue("") }, ...Object.entries(GROUPS).map(([k, name]) => ({ label: name, on: value === k, onPick: () => onValue(k) }))]} button={(p) => <IconButton small icon={Rows3} className={cx(value && css.lit)} label={value ? `Grouped by ${GROUPS[value as keyof typeof GROUPS]?.toLowerCase()}` : "Group the list"} {...p} />} />;
}

const NONE = "\u0000none";
/** Stands in for the headings while something is ticked. */
function Bulk({ picked, all, edits, away, onAll, onNone }: { picked: VideoCard[]; all: boolean; edits: Edits; away: boolean; onAll: () => void; onNone: () => void }) {
  const { list } = usePeople();
  return (
    <div className={css.bar}>
      <Check checked={all} some onChecked={onAll} label={all ? "Untick all of them" : "Tick all of them"} className={css.tick} /><b role="status">{picked.length} ticked</b>
      <StagePick aria-label="Stage for the ticked ones" value={null} empty="Stage" onValue={(stage) => stage && edits.all(picked, { stage })} />
      <Pick aria-label="Responsible for the ticked ones" value={null} empty="Responsible" options={[...list.map((p) => ({ value: p.id, label: p.name })), { value: NONE, label: "Nobody yet" }]} onValue={(who) => who && edits.all(picked, { who: who === NONE ? null : who })} />
      <Pop label="Date for the ticked ones" button={(p) => <Button icon={CalendarDays} {...p}>Date</Button>}>{(close) => <><Month value={null} onPick={(planDate) => { close(); edits.all(picked, { planDate }); }} /><div className={css.clock}><Button text small onClick={() => { close(); edits.all(picked, { planDate: null, planTime: null }); }}>No date</Button></div></>}</Pop>
      <Button icon={away ? ArchiveRestore : Archive} onClick={() => { onNone(); void edits.away(picked, !away); }}>{away ? "Bring back" : "Put away"}</Button>
      <IconButton icon={X} label="Untick all of them" onClick={onNone} />
    </div>
  );
}

/** What the ⋯ button offers, the same in the table and on the board. */
export function menuFor(v: VideoCard, handle: string, edits: Edits, details: (v: VideoCard) => void): MenuItem[] {
  return [
    { label: "Change details", icon: SquarePen, onPick: () => details(v) },
    { label: "Copy its link", icon: Copy, onPick: () => void copy(`${location.origin}/${handle}/video/${v.id}`, "Link copied.") }, "line",
    { label: v.archivedAt ? "Bring back" : "Put away", icon: v.archivedAt ? ArchiveRestore : Archive, onPick: () => void edits.away([v], !v.archivedAt) },
  ];
}
interface RowProps { r: Row; edit: boolean; edits: Edits; details: (v: VideoCard) => void; moved: boolean }
const TableRow = memo(function TableRow({ r, on, edit, room, edits, onTick, details, onHold, moved }: RowProps & { on: boolean; room: number; onTick: (id: string, on: boolean) => void; onHold: (on: boolean) => void }) {
  const { v } = r, { handle } = useSpace(), href = `/video/${v.id}`;
  return (
    <tr className={cx(css.line, on && css.on, moved && css.moved)} data-id={v.id}>
      {edit && <td><Check checked={on} onChecked={(x) => onTick(v.id, x)} label={`Tick ${v.code} ${v.title}`} className={css.tick} /></td>}
      <td><Link href={href} tabIndex={-1} aria-hidden="true"><Thumb src={v.poster} title={v.title} kind={v.kind} words={false} className={css.pic} /></Link></td>
      <td className={css.name}><CodeLine v={v} /><Link href={href} className={css.title}>{v.title}</Link></td>
      <td>{edit ? <span className={css.dotted}><Dot stage={v.stage} /><StagePick quiet aria-label={`Stage of ${v.code}`} value={v.stage} onValue={(stage) => stage && edits.set(v, { stage })} /></span> : <span className={css.dotted}><StageMark stage={v.stage} /></span>}</td>
      <td>{edit ? <span className={css.dotted}>{v.who && <Who id={v.who} bare />}<PersonPick quiet aria-label={`Responsible for ${v.code}`} value={v.who} onValue={(who) => edits.set(v, { who })} /></span> : <span className={css.dotted}><Who id={v.who} /></span>}</td>
      {room > 0 && <td><span className={css.dotted}><KindMark kind={v.kind} /></span></td>}
      {room > 1 && <td className={cx(edit && css.hook)}>{edit ? <ChoicePick list="hook" quiet aria-label={`Hook of ${v.code}`} value={v.hook} onValue={(hook) => edits.set(v, { hook })} /> : v.hook ?? <span className="dim">No hook</span>}</td>}
      <td><WhenOf r={r} edits={edits} onOpen={onHold} /></td>
      {edit && <td><Menu end items={menuFor(v, handle, edits, details)} button={(p) => <IconButton small icon={Ellipsis} label={`More for ${v.code}`} {...p} />} /></td>}
    </tr>
  );
});

/* ------------------------------------------------ the same list on a phone */
export function PlanCards({ rows, groups, edits, details, folded, unfolded, onFold, first, onDrawn, start, shows, moved, group }: ListProps & { group: string }) {
  const { may } = useSpace(), [n, end] = useDraw(first, onDrawn), away = !!rows[0]?.v.archivedAt;
  const line = (r: Row) => <CardRow key={r.v.id} r={r} edit={may.edit} edits={edits} details={details} moved={moved === r.v.id} />;
  return (
    <>
      {groups ? cut(groups, n).map((g) => <section key={g.key || "none"} aria-label={g.name}><h2 className={css.ghead}><GroupName by={group} part={groups.find((x) => x.key === g.key)!} /></h2><ul className={css.cards}>{g.rows.map(line)}</ul></section>) : <ul className={css.cards} aria-label="Videos">{rows.slice(0, n).map(line)}</ul>}
      {n < rows.length ? <div ref={end} key={n} className={css.rest} /> : <Older {...{ folded, unfolded, onFold }} />}
      {may.edit && !away && <QuickAdd start={start} shows={shows} />}
    </>
  );
}
const CardRow = memo(function CardRow({ r, edit, details, moved }: RowProps) {
  const { v } = r, press = usePress(edit ? () => details(v) : null);
  return (
    <li className={cx(css.card, moved && css.moved)} data-id={v.id} {...press}>
      <Thumb src={v.poster} title={v.title} kind={v.kind} words={false} className={css.pic} />
      <CodeLine v={v} stage /><Link href={`/video/${v.id}`} className={css.title}>{v.title}</Link>
      <span className={css.facts}>{v.who && <Who id={v.who} />}<DayWords r={r} line />{v.openNotes > 0 && v.stage !== "posted" && <span>{many(v.openNotes, "note")}</span>}</span>
      {edit && <IconButton icon={Ellipsis} label={`Change ${v.code}`} onClick={() => details(v)} />}
    </li>
  );
});

/* ------------------------------------------------ the last row: one idea after another */
function QuickAdd({ start, shows }: { start: Start; shows: (v: VideoCard) => boolean }) {
  const [title, setTitle] = useState(""), [last, setLast] = useState<VideoCard | null>(null), make = useNew();
  const add = async () => { const t = title.trim(); if (!t) return; setTitle(""); const v = await make.run({ ...start, title: t }); if (v) setLast(v); else setTitle((x) => x || t); };
  return (
    <form className={css.quick} onSubmit={(e) => { e.preventDefault(); void add(); }}>
      <Plus aria-hidden /><Input quiet value={title} onValue={setTitle} maxLength={200} aria-label="Add a video: type a title and press Enter" placeholder="Type a title and press Enter" enterKeyHint="done" />
      <span role="status">{last && <>{last.code} added{shows(last) ? "" : ", but the filters hide it"} · <Link href={`/video/${last.id}`}>Open it</Link></>}</span>
    </form>
  );
}
