/** The plan: what is being made, as a table, or every video from idea to posted on a board, and the notebook beside it. */
import { BookOpen, Columns3, Image as Pictures, Plus, TableProperties, MoreHorizontal } from "lucide-react";
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Redirect, useSearch } from "wouter";
import { STAGES, STAGE_NAMES, type Kind, type Stage } from "../../../../shared/lists";
import { onEdits, onPlan } from "../../../../shared/stand";
import type { VideoCard } from "../../../../shared/types";
import { Answer, Button, ChoicePick, DayInput, Empty, FilterBar, IconButton, KindPick, Menu, Pick, SavedViews, Seg, Switch, toast, Top, useFilters } from "../../kit";
import { keepList } from "../../lib/back";
import { useQ } from "../../lib/hub";
import { keep } from "../../lib/look";
import { useBasics, usePeople, useSpace, useWhen } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { Details, nameOf, useEdits, useNarrow } from "./bits";
import { Board } from "./Board";
import { Gallery } from "./Gallery";
import { Needs } from "./Needs";
import { NewVideo, type Start } from "./NewVideo";
import { Notebook } from "./Notebook";
import { fits, fold, GROUPS, MADE, NOBODY, parts, rowOf, sorted, type Row, type SortBy } from "./order";
import { PlanCards, PlanTable } from "./Table";

const START = { q: "", stage: "", kind: "", who: "", hook: "", series: "", audience: "", from: "", to: "", away: "", view: "", sort: "", group: "", older: "", saved: "" };
const VIEWS = [{ value: "videos", label: "Videos", icon: Pictures }, { value: "table", label: "Table", icon: TableProperties }, { value: "board", label: "Board", icon: Columns3 }, { value: "notebook", label: "Notebook", icon: BookOpen }] as const;
type View = (typeof VIEWS)[number]["value"];
const SORTS: Record<SortBy, string> = { title: "Title", stage: "Stage", who: "Responsible", kind: "Format", series: "Series", date: "Date" };

/** Somebody is looking for one: then every stage is searched. */
const seeks = (f: typeof START) => !!f.q.trim() || !!f.from || !!f.to || !!f.away;
/** The board has a column for every stage, so the stage filter is not used there. */
const stageOf = (f: typeof START) => (f.view === "board" || f.stage === "all" ? "" : f.stage || (seeks(f) ? "" : MADE));
/** Where a video stands from now on, when it leaves the plan. */
const PAGE: Partial<Record<Stage, string>> = { ready: "Ready to upload", scheduled: "the Calendar", posted: "Results" };

/** The bare address opens the way of looking this device used last. */
export default function Plan() {
  useTitle("Plan"); const space = useSpace(), search = useSearch();
  const last = keep.get("plan-view");
  if (!search && (last === "board" || last === "table")) return <Redirect to={`/plan?view=${last}`} replace />;
  return <Page key={space.id} />;
}

/** Where someone was when they opened a video, so Back lands on the same rows. */
let left: { space: string; search: string; y: number; x: number; n: number } | null = null;
/** How far each profile's board is scrolled sideways, for as long as the hub is open. */
const sideways = new Map<string, number>();

function Page() {
  const space = useSpace(), when = useWhen(), people = usePeople(), narrow = useNarrow(), search = useSearch(), { may } = space, fl = useFilters(START, ["view", "sort", "group", "older"]), { f } = fl;
  const view: View = f.view === "board" || f.view === "notebook" || f.view === "table" ? f.view : "videos", [making, setMaking] = useState<Start | null>(null), [open, setOpen] = useState<string | null>(null), [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const q = useQ("videos.list", f.away ? { archived: true } : {}), late = useDeferredValue(f), want = useMemo(() => ({ ...late, stage: stageOf(late) }), [late]);

  /* ---- Back from a video lands on the same list and the same place ---- */
  const [back] = useState(() => (left && left.space === space.id && left.search === location.search ? left : null)), drawn = useRef(0), side = useRef(back?.x ?? sideways.get(space.id) ?? 0), at = useRef(location.search);
  useEffect(() => { at.current = location.search; keepList("/plan"); }, [search]);
  useLayoutEffect(() => () => { left = /^\/[^/]+\/(video|page|board)\//.test(location.pathname) ? { space: space.id, search: at.current, y: scrollY, x: side.current, n: drawn.current } : null; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (back) requestAnimationFrame(() => scrollTo(0, back.y)); }, [back]);

  /* ---- which videos, in which order ---- */
  const [asked, setAsked] = useState(""), typed = f.q.trim(); useEffect(() => { const t = setTimeout(() => setAsked(typed.length > 2 ? typed : ""), 250); return () => clearTimeout(t); }, [typed]);
  const found = useQ("scripts.find", { q: asked || "-" }, { on: !!asked }).data, scripts = useMemo(() => (asked && found ? new Set(found) : null), [asked, found]);
  const all = useMemo(() => (q.data ?? []).map((v) => rowOf(v, when.tz, when.today)), [q.data, when]);
  const wanted = useMemo(() => all.filter((r) => fits(r, want, scripts)), [all, want, scripts]), looking = seeks(want) || want.stage === "posted";
  const { shown, folded, unfolded } = useMemo(() => { const open = looking || want.older === "1"; return { ...fold(wanted, open), unfolded: open && !looking ? fold(wanted, false).folded : 0 }; }, [wanted, looking, want.older]);
  const fresh = useMemo(() => { const rows = sorted(shown, want.sort, people.name); return { rows, groups: parts(rows, want.group, when.today, people.name) }; }, [shown, want.sort, want.group, when, people]);
  // While a day window is open the rows stay where they are, with the new day in them.
  const [held, setHeld] = useState(false), still = useRef(fresh); if (!held) still.current = fresh;
  const { rows, groups } = useMemo(() => { if (!held) return fresh; const by = new Map(all.map((r) => [r.v.id, r])), swap = (l: readonly Row[]) => l.flatMap((r) => by.get(r.v.id) ?? []); return { rows: swap(still.current.rows), groups: still.current.groups?.map((g) => ({ ...g, rows: swap(g.rows) })) ?? null }; }, [held, fresh, all]);

  /* ---- changing them ---- */
  const now = useRef({ want, scripts, rows, when }); now.current = { want, scripts, rows, when };
  const touched = useRef<{ id: string; at: number } | null>(null), [moved, setMoved] = useState<string | null>(null);
  const edits = useEdits((v, p) => {
    const n = now.current, i = n.rows.findIndex((r) => r.v.id === v.id); touched.current = { id: v.id, at: i }; if (i < 0 || fits(rowOf({ ...v, ...p }, n.when.tz, n.when.today), n.want, n.scripts)) return;
    const w = { ...v, ...p }, place = n.want.stage !== MADE || onPlan(w) ? null : onEdits(w) ? "Edits" : PAGE[w.stage]; toast(place ? `${nameOf(v)} is on ${place} now.` : `${nameOf(v)} no longer fits these filters.`, { label: "Undo", go: () => edits.set({ ...v, ...p }, Object.fromEntries(Object.keys(p).map((k) => [k, v[k as keyof typeof p]]))) });
  });
  useEffect(() => { const t = touched.current; if (!t || held) return; const i = rows.findIndex((r) => r.v.id === t.id); touched.current = null; if (i >= 0 && t.at >= 0 && i !== t.at) setMoved(t.id); }, [rows, held]);
  useEffect(() => {
    if (!moved) return; const t = setTimeout(() => setMoved(null), 1600), el = document.querySelector<HTMLElement>(`[data-id="${moved}"]`), r = now.current.rows.find((x) => x.v.id === moved), box = el?.getBoundingClientRect();
    // It went to another place on the page: say so, or it looks gone.
    if (r && (!box || box.top < 40 || box.bottom > innerHeight - 40)) toast(`${nameOf(r.v)} is further ${box && box.top < 40 ? "up" : "down"} now.`, el ? { label: "Show it", go: () => { el.scrollIntoView({ block: "center" }); setMoved(null); requestAnimationFrame(() => setMoved(r.v.id)); } } : undefined);
    return () => clearTimeout(t);
  }, [moved]); // eslint-disable-line react-hooks/exhaustive-deps
  const details = useCallback((v: VideoCard) => setOpen(v.id), []), shows = useCallback((v: VideoCard) => fits(rowOf(v, now.current.when.tz, now.current.when.today), now.current.want), []);
  const start: Start = { ...(f.kind ? { kind: f.kind as Kind } : {}), ...(f.who ? { who: f.who === NOBODY ? null : f.who } : {}), ...(f.hook ? { hook: f.hook } : {}), ...(f.series ? { series: f.series } : {}), ...(f.audience ? { audience: f.audience } : {}) }, one = open ? all.find((r) => r.v.id === open)?.v : null, fill = useRef(start); fill.current = start;
  const look = (v: View) => { keep.set("plan-view", v === "board" || v === "table" ? v : v === "videos" ? null : keep.get("plan-view")); setTicked(new Set()); fl.set({ view: v === "videos" ? "" : v }); };
  // N opens "New video", unless someone is typing or a window is open.
  useEffect(() => { if (!may.edit) return; const k = (e: KeyboardEvent) => { if (e.key !== "n" || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest("input,textarea,select,[contenteditable],[popover]") || document.querySelector("dialog[open]")) return; e.preventDefault(); setMaking(fill.current); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [may.edit]);

  // With nothing planned yet there is nothing to search or filter either: one box says what to do.
  const none = !!q.data && !q.data.length && !f.away && view !== "notebook";
  const saves = useBasics().views.some((v) => v.screen === "plan") || (may.edit && Object.keys(fl.data).length > 0);
  const ways = narrow && view === "videos" ? <Menu end items={VIEWS.slice(1).map((w) => ({ label: w.label, icon: w.icon, onPick: () => look(w.value) }))} button={(p) => <IconButton {...p} icon={MoreHorizontal} label="Table, board or notebook" bare={false} />} /> : null;
  const seg = ways ? null : <Seg label="Way of looking" value={view} onValue={look} options={narrow ? VIEWS.map(({ value, label }) => ({ value, label })) : VIEWS} />, person = [...people.list.map((p) => ({ value: p.id, label: p.name })), { value: NOBODY, label: "Nobody yet" }];
  const list = { rows, groups, edits, details, folded, unfolded, onFold: (open: boolean) => fl.set({ older: open ? "1" : "" }), first: back?.n ?? 0, onDrawn: (n: number) => { drawn.current = n; }, start, shows, moved };
  return (
    <>
      <Top title="Plan">{!narrow && seg}{ways}{may.edit && !none && <Button go icon={Plus} onClick={() => setMaking(start)} title="New video (N)">New video</Button>}</Top>
      {view === "notebook" ? <Notebook end={narrow && seg} first={list.first} onDrawn={list.onDrawn} /> : <>
      {!!q.data?.length && !f.away && <Needs room={view === "videos" ? 1 : narrow ? 2 : 3} small={narrow} />}
      {(!none || narrow) && <FilterBar of={fl} search={none ? undefined : "Search videos"} views={narrow || none ? undefined : "plan"} end={narrow && seg} items={none ? [] : [
        // On a phone the saved views are in the Filters window, so the switch keeps its place beside the search.
        narrow && saves && { label: "Saved views", key: "saved", more: true, show: <SavedViews of={fl} screen="plan" /> },
        view !== "board" && { label: "Stage", key: "stage", show: <Pick aria-label="Stage" empty={seeks(f) ? "Every stage" : "Being made"} options={[...STAGES.map((s) => ({ value: s as string, label: STAGE_NAMES[s] })), ...(seeks(f) ? [] : [{ value: "all", label: "Every stage" }])]} value={seeks(f) && f.stage === "all" ? null : f.stage || null} onValue={(v) => fl.set({ stage: v ?? "" })} /> },
        { label: "Format", key: "kind", show: <KindPick aria-label="Format" empty="Any format" value={(f.kind || null) as never} onValue={(v) => fl.set({ kind: v ?? "" })} /> },
        { label: "Person", key: "who", show: <Pick aria-label="Person" empty="Anyone" options={person} value={f.who} onValue={(v) => fl.set({ who: v ?? "" })} /> },
        { label: "Hook", key: "hook", more: true, show: <ChoicePick list="hook" adds={false} empty="Any hook" value={f.hook} onValue={(v) => fl.set({ hook: v ?? "" })} /> },
        { label: "Series", key: "series", more: true, show: <ChoicePick list="series" adds={false} empty="Any series" value={f.series} onValue={(v) => fl.set({ series: v ?? "" })} /> },
        { label: "Audience", key: "audience", more: true, show: <ChoicePick list="audience" adds={false} empty="Any audience" value={f.audience} onValue={(v) => fl.set({ audience: v ?? "" })} /> },
        { label: "From", key: "from", more: true, show: <DayInput value={f.from} onValue={(v) => fl.set({ from: v ?? "" })} /> },
        { label: "To", key: "to", more: true, show: <DayInput value={f.to} onValue={(v) => fl.set({ to: v ?? "" })} /> },
        narrow && { label: "Sort by", key: "sort", more: true, show: <Pick empty="What is next" options={Object.entries(SORTS).sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => ({ value, label }))} value={f.sort} onValue={(v) => fl.set({ sort: v ?? "" })} /> },
        narrow && { label: "Group by", key: "group", more: true, show: <Pick empty="Nothing" options={Object.entries(GROUPS).map(([value, label]) => ({ value, label }))} value={f.group} onValue={(v) => fl.set({ group: v ?? "" })} /> },
        { label: "Put away", key: "away", more: true, show: <Switch checked={f.away === "1"} onChecked={(on) => fl.set({ away: on ? "1" : "" })}>Show what was put away</Switch> },
      ]} />}
      <Answer of={q} lines={8}>{(l) => (
        !l.length && !f.away ? <Empty title="Nothing planned yet" action={may.edit && <Button go icon={Plus} onClick={() => setMaking(start)}>New video</Button>}>{may.edit ? "Start with an idea. A title is enough." : "Videos show here as soon as someone adds one."}</Empty>
        : !rows.length && !fl.n ? <Empty title="Nothing is being made" action={<div className="row">{may.edit && <Button go icon={Plus} onClick={() => setMaking(start)}>New video</Button>}<Button onClick={() => fl.set({ stage: "all" })}>Show every video</Button></div>}>Everything on the plan is finished.</Empty>
        : !rows.length ? <Empty title={f.q ? `Nothing matches "${f.q.trim()}"` : f.away && fl.n === 1 ? "Nothing has been put away" : "No video fits these filters"} action={<div className="row"><Button onClick={fl.clear}>{f.away && fl.n === 1 ? "Back to the plan" : "Clear the filters"}</Button>{may.edit && f.q && !f.away && <Button icon={Plus} onClick={() => setMaking({ ...start, title: f.q.trim() })}>Add it as a new video</Button>}</div>}>{f.q ? "Titles, numbers, series, notes and scripts were searched." : f.away && fl.n === 1 ? "What you put away can be brought back from here." : "Take one off, or clear them all."}</Empty>
        : view === "videos" ? <Gallery rows={rows} all={all} />
        : view === "board" ? <Board rows={wanted} edits={edits} details={details} open={looking || f.older === "1"} unfolded={unfolded} onFold={list.onFold} moved={moved} first={back ? Math.ceil((back.y + innerHeight) / 120) : 0} side={side.current} exact={!!back?.search.includes("view=board")} look={JSON.stringify({ ...want, stage: "", view: "", sort: "", group: "", older: "", saved: "" })} onSide={(x) => { side.current = x; sideways.set(space.id, x); }} />
        : narrow ? <PlanCards {...list} group={f.group} name={want.stage === MADE ? "Being made" : undefined} />
        : <PlanTable {...list} sort={f.sort} onSort={(sort) => fl.set({ sort })} group={f.group} onGroup={(group) => fl.set({ group })} ticked={ticked} onTicked={setTicked} onHold={setHeld} />
      )}</Answer>
      </>}
      {making && <NewVideo start={making} onClose={() => setMaking(null)} />}
      {one && <Details v={one} edits={edits} onClose={() => setOpen(null)} />}
    </>
  );
}
