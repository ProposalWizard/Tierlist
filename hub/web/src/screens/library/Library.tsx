/** The library: every finished file, newest first. Who uploaded what, and which one is approved. */
import { useQueries } from "@tanstack/react-query";
import { Check, CheckCheck, CircleCheck, Download, Images, Link2, MoreHorizontal, SquareCheck, Type, Upload as UploadIcon, X } from "lucide-react";
import { memo, Suspense, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as Click, type TouchEvent as Touch } from "react";
import { Link, useSearch } from "wouter";
import { clip } from "../../../../shared/time";
import { Answer, Button, cx, DayInput, Empty, FilterBar, IconButton, KindPick, Menu, Pick, SavedViews, Seg, Thumb, Top, useFilters, Who } from "../../kit";
import { copy } from "../../kit/show";
import { keepList } from "../../lib/back";
import { read, useQ } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { useMissing } from "../../lib/upload";
import { bytes, many } from "../../lib/words";
import { soon } from "../video/soon";
import { ApproveMany } from "./Approve";
import { copyName, download, pickFiles, useDrop } from "./files";
import css from "./library.module.css";
import { asked, fitsFile, layOut, rowsIn, START, type LibraryFile } from "./list";
import { Over } from "./Over";

const Upload = soon(() => import("./Upload").then((m) => ({ default: m.Upload }))), PAGE = 300, OVER = 50;
export default function Library() { useTitle("Library"); const { id } = useSpace(); return <Page key={id} />; }

/** Where someone was when they opened a file, so Back lands on the same place. */
let left: { space: string; search: string; y: number; pages: string[] } | null = null;

function Page() {
  const space = useSpace(), { may } = space, when = useWhen(), people = usePeople(), narrow = useNarrow(), search = useSearch(), fl = useFilters(START, ["state"]), { f } = fl, want = useDeferredValue(f);
  const [back] = useState(() => (left && left.space === space.id && left.search === location.search ? left : null)), at = useRef(location.search), pages = useRef<string[]>([]);
  // The server is asked once the typing stops, not at every letter: each time it reads about 3,000 rows. Everything else is asked at once.
  const [q, setQ] = useState(want.q); useEffect(() => { const t = setTimeout(() => setQ(want.q), 250); return () => clearTimeout(t); }, [want.q]);
  const all = useQ("library.list", {}), whole = !!all.data && all.data.length < PAGE, key = JSON.stringify(asked({ ...want, q }));

  /* ---- up to 300 files are here already and are filtered at once; more than that, the server looks and older ones come as you scroll ---- */
  const args = useMemo(() => JSON.parse(key) as ReturnType<typeof asked>, [key]), first = useQ("library.list", args, { on: !!all.data && !whole, keep: true }), [starts, setStarts] = useState<{ key: string; from: string[] }>({ key, from: back?.pages ?? [] }), from = starts.key === key && !whole ? starts.from : []; pages.current = from;
  const later = useQueries({ queries: from.map((before) => ({ queryKey: [space.id, "library.list", { ...args, before }], queryFn: () => read(space.id, "library.list", { ...args, before }) })) });
  // Sent in by a chat, or the page was closed right after the upload: then nobody has made its picture yet.
  useMissing(space.id, useMemo(() => all.data?.filter((r) => r.video.isLatest) ?? [], [all.data]), { on: may.edit, most: true });
  const rows = whole ? all.data!.filter((r) => fitsFile(r, want, when.dayOf)) : [...new Map([first.data ?? [], ...later.map((q) => q.data ?? [])].flat().map((r) => [r.id, r])).values()];
  const tail = later.length ? later[later.length - 1]!.data : first.data, more = !whole && !!tail && tail.length >= PAGE, further = useCallback(() => { if (tail) setStarts({ key, from: [...pages.current, tail[tail.length - 1 - OVER]!.id] }); }, [tail, key]);

  useEffect(() => { at.current = location.search; keepList("/library"); }, [search]);
  useLayoutEffect(() => () => { left = /^\/[^/]+\/video\//.test(location.pathname) ? { space: space.id, search: at.current, y: scrollY, pages: pages.current } : null; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (back) requestAnimationFrame(() => scrollTo(0, back.y)); }, [back]);

  /* ---- ticking several, uploading ---- */
  const [picking, setPicking] = useState(false), [ticked, setTicked] = useState<ReadonlySet<string>>(new Set()), [up, setUp] = useState<{ files?: File[]; video?: { id: string; code: string; title: string } } | null>(null), over = useDrop(may.edit && !up ? (files) => setUp({ files }) : null);
  /** Straight to the files: a phone has nothing to drop, so it needs no window first. */
  // The upload window is fetched ahead: it has to open at once, also when the line has just gone.
  useEffect(() => { if (!may.edit) return; const t = setTimeout(() => void Upload.get().catch(() => {}), 1200); return () => clearTimeout(t); }, [may.edit]);
  const choose = async () => { void Upload.get().catch(() => {}); const files = await pickFiles(); if (files.length) setUp({ files }); };
  // Hold Shift to tick everything from the last one to this one.
  const now = useRef(rows), last = useRef<string | null>(null); now.current = rows;
  const tick = useCallback((id: string, row = false) => { const l = now.current, a = row && last.current ? l.findIndex((r) => r.id === last.current) : -1, b = l.findIndex((r) => r.id === id); last.current = id; setPicking(true); setTicked((t) => { const n = new Set(t); if (a >= 0 && b >= 0) l.slice(Math.min(a, b), Math.max(a, b) + 1).forEach((r) => n.add(r.id)); else if (!n.delete(id)) n.add(id); return n; }); }, []);
  // Only what is on the page counts. A yes is for exactly the versions that were here when the button was pressed: `yes` keeps them.
  const stop = () => { setPicking(false); setTicked(new Set()); setYes(null); last.current = null; }, chosen = rows.filter((r) => ticked.has(r.id)), fresh = may.approve ? chosen.filter((r) => !r.approved && r.video.isLatest) : [], [yes, setYes] = useState<LibraryFile[] | null>(null), every = rows.length > 0 && chosen.length === rows.length, version = useCallback((v: LibraryFile["video"]) => setUp({ video: v }), []);
  useEffect(() => { if (!picking) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open],[popover]:popover-open")) stop(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [picking]);
  const which = !!all.data?.length && <Seg label="Which files" value={(STATES.find((x) => x.value === f.state) ?? STATES[0]!).value} onValue={(state) => fl.set({ state })} options={narrow ? STATES.map((x) => ({ value: x.value, label: x.short })) : STATES} />;
  return (
    <>
      <Top title="Library">{!narrow && which}{!!all.data?.length && !picking && <Button icon={SquareCheck} onClick={() => setPicking(true)}>Select</Button>}{may.edit && (!all.data || all.data.length > 0) && <Button go icon={UploadIcon} onClick={() => (narrow ? void choose() : setUp({}))}>Upload</Button>}</Top>
      {!!all.data?.length && <FilterBar of={fl} search="Search files" views={narrow ? undefined : "library"} end={narrow && which} items={[
        narrow && { label: "Saved views", key: "q", more: true, show: <SavedViews of={fl} screen="library" /> },
        { label: "Format", key: "kind", show: <KindPick aria-label="Format" empty="Any format" value={(f.kind || null) as never} onValue={(v) => fl.set({ kind: v ?? "" })} /> },
        { label: "Person", key: "who", show: <Pick aria-label="Person" empty="Anyone" options={people.list.map((p) => ({ value: p.id, label: p.name }))} value={f.who} onValue={(v) => fl.set({ who: v ?? "" })} /> },
        { label: "From", key: "from", more: true, show: <DayInput value={f.from} onValue={(v) => fl.set({ from: v ?? "" })} /> }, { label: "To", key: "to", more: true, show: <DayInput value={f.to} onValue={(v) => fl.set({ to: v ?? "" })} /> },
      ]} />}
      {picking && (
        <div className={css.picked} role="region" aria-label="Picked files">
          <b className="nums" aria-live="polite">{chosen.length ? `${chosen.length} picked` : "Pick files"}</b>
          <Button text icon={CheckCheck} onClick={() => setTicked(new Set(every ? [] : rows.map((r) => r.id)))}>{every ? "Pick none" : `Pick all ${rows.length}`}</Button>
          <span className={css.do}>
            {fresh.length > 0 && <Button go icon={Check} onClick={() => setYes(fresh)}>Approve {fresh.length}</Button>}
            <Button go={!fresh.length} icon={Download} disabled={!chosen.length} onClick={() => { void download(chosen.flatMap((r) => r.urls)); stop(); }}>Download{chosen.length > 0 && ` ${chosen.length}`}</Button>
          </span>
          <IconButton icon={X} label="Stop picking" onClick={stop} />
        </div>
      )}
      <Answer of={all} wait={<Waiting />}>{(l) => (
        !l.length ? <Empty title="No files yet" action={may.edit && <Button go icon={UploadIcon} onClick={() => void choose()}>Upload</Button>}>{may.edit ? "Add finished videos and pictures. The hub reads their names and puts each one on the right video." : "Finished videos and pictures show here as soon as someone uploads one."}</Empty>
        : !rows.length && (whole || first.data) ? <Empty title={f.q.trim() ? `Nothing matches "${f.q.trim()}"` : fl.n ? "No file fits these filters" : f.state === "wait" ? "Nothing is waiting" : "Nothing is approved yet"} action={<Button onClick={() => fl.set(START)}>Show all videos</Button>}>{f.q.trim() ? "Titles, numbers and the notes about versions were searched." : fl.n ? "Take one filter away, or start again." : f.state === "wait" ? "The newest version of every video is approved." : "Open a video and press Approve when it is ready to go out."}</Empty>
        : !rows.length ? <Waiting /> : <Grid rows={rows} narrow={narrow} picking={picking} ticked={ticked} tick={tick} version={may.edit ? version : null} more={more} further={further} busy={later.some((q) => q.isFetching && !q.data)} />
      )}</Answer>
      {over && <Over />}
      {yes && <ApproveMany rows={yes} onClose={() => setYes(null)} onDone={stop} />}
      {up && <Suspense><Upload files={up.files} video={up.video} onClose={() => setUp(null)} /></Suspense>}
    </>
  );
}
const STATES = [{ value: "", label: "Newest", short: "Newest" }, { value: "wait", label: "Waiting for a yes", short: "Waiting" }, { value: "yes", label: "Approved", short: "Approved" }, { value: "all", label: "Every version", short: "All" }];
const Waiting = () => <div className={cx(css.grid, css.wait)} role="status" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <i key={i} className={css.blank} />)}</div>;
function useNarrow() { const [n, set] = useState(() => matchMedia("(max-width: 860px)").matches); useEffect(() => { const m = matchMedia("(max-width: 860px)"), on = () => set(m.matches); m.addEventListener("change", on); return () => m.removeEventListener("change", on); }, []); return n; }

const isWide = (r: LibraryFile) => (r.width && r.height ? r.width > r.height * 1.15 : r.video.kind === "long");
/** The files, in rows. Only the rows near the screen are drawn, so five hundred are as quick as twenty. `under` is how high the words below a picture can be. */
function Grid({ rows, picking, ticked, tick, version, narrow, more, further, busy }: { rows: LibraryFile[]; picking: boolean; ticked: ReadonlySet<string>; tick: (id: string, row?: boolean) => void; version: ((v: LibraryFile["video"]) => void) | null; narrow: boolean; more: boolean; further: () => void; busy: boolean }) {
  const box = useRef<HTMLUListElement>(null), end = useRef<HTMLDivElement>(null), [width, setWidth] = useState(0), [held, setHeld] = useState<string | null>(null);
  const lay = useMemo(() => layOut(rows.map(isWide), width || 1000, { least: 200, under: narrow ? 127 : 106, gap: narrow ? [12, 16] : [18, 20] }), [rows, width, narrow]), [[from, to], setSeen] = useState<[number, number]>([0, 3]), now = useRef(lay); now.current = lay;
  useLayoutEffect(() => { const b = box.current!, fit = () => setWidth(b.clientWidth); fit(); const o = new ResizeObserver(fit); o.observe(b); return () => o.disconnect(); }, []);
  const look = useCallback(() => { const b = box.current; if (!b) return; const y = -b.getBoundingClientRect().top, h = innerHeight, n = rowsIn(now.current, y - h, y + h * 2); setSeen((o) => (o[0] === n[0] && o[1] === n[1] ? o : n)); }, []);
  useLayoutEffect(look, [look, lay]); useEffect(() => { let f = 0; const on = () => { f ||= requestAnimationFrame(() => { f = 0; look(); }); }; addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); return () => { cancelAnimationFrame(f); removeEventListener("scroll", on); removeEventListener("resize", on); }; }, [look]);
  useEffect(() => { const e = end.current; if (!e || !more || busy) return; const o = new IntersectionObserver((x) => { if (x.some((i) => i.isIntersecting)) further(); }, { rootMargin: "1200px" }); o.observe(e); return () => o.disconnect(); }, [more, busy, further]);
  return (
    <>
      <ul ref={box} className={cx(css.grid, picking && css.picking)} style={{ height: lay.high }} onFocus={(e) => setHeld((e.target as HTMLElement).closest("li")?.dataset.id ?? null)}>
        {width > 0 && rows.map((r, i) => { const p = lay.places[i]!; return (p.row < from || p.row > to) && r.id !== held ? null : <Card key={r.id} r={r} at={`${i + 1}/${rows.length}`} x={p.x} y={lay.tops[p.row]!} w={p.w} high={lay.pics[p.row]!} narrow={narrow} picking={picking} on={ticked.has(r.id)} tick={tick} version={version} />; })}
      </ul>
      {(more || busy) && <div ref={end} className={css.end}>{busy && "Loading older files"}</div>}
    </>
  );
}
const Card = memo(function Card({ r, at, x, y, w, high, narrow, picking, on, tick, version }: { r: LibraryFile; at: string; x: number; y: number; w: number; high: number; narrow: boolean; picking: boolean; on: boolean; tick: (id: string, row?: boolean) => void; version: ((v: LibraryFile["video"]) => void) | null }) {
  const when = useWhen(), space = useSpace(), v = r.video, href = `/video/${v.id}?tab=review&v=${r.id}`, film = r.urls[0]?.type.startsWith("video/") ? r.urls[0].url : null, [play, watch] = usePreview(!!film && !picking), size = r.urls.reduce((a, u) => a + (u.bytes ?? 0), 0), [nth, of] = at.split("/");
  const press = (e: Click) => { if (picking) { e.preventDefault(); tick(r.id, e.shiftKey); } }, day = when.dayOf(r.at), word = when.day(day), short = day === when.today ? (narrow ? when.clock(r.at) : when.at(r.at)) : narrow ? word.replace(/^[A-Z][a-z]{2} (?=\d)/, "") : word;
  return (
    <li className={cx(css.card, on && css.chosen)} style={{ left: x, top: y, width: w }} data-id={r.id} aria-setsize={Number(of)} aria-posinset={Number(nth)} onMouseEnter={watch.enter} onMouseLeave={watch.stop}>
      <Link href={href} className={css.whole} title={v.title.length > 44 ? v.title : undefined} aria-label={`${v.code} ${v.title}, version ${r.n}${r.approved ? ", approved" : ""}`} onClickCapture={(e: Click) => { if (watch.held(e)) return; press(e); }} onTouchStart={watch.down} onTouchMove={watch.move} onTouchEnd={watch.up} onTouchCancel={watch.stop} onContextMenu={(e: Click) => { if (play) e.preventDefault(); }} />
      <div className={css.pic} style={{ height: high }}>
        <Thumb src={r.poster} title={v.title} kind={v.kind} seconds={play ? null : r.seconds} />
        {play && <video src={film!} muted loop autoPlay playsInline tabIndex={-1} aria-hidden ref={(el) => { if (el) el.muted = true; }} />}
        {r.urls.length > 1 && <span className={css.count}><Images aria-hidden />{r.urls.length}</span>}
        <input type="checkbox" className={css.check} checked={on} onChange={(e) => tick(r.id, (e.nativeEvent as unknown as MouseEvent).shiftKey)} aria-label={`Pick ${v.code} ${v.title}, version ${r.n}`} />
      </div>
      <b className={css.title}><span>{v.code}</span> {v.title}</b>
      <span className={css.by}><Who id={r.by} label={r.label} /><span>{short}</span></span>
      <span className={css.state}>{r.approved && <span className={css.approved}><CircleCheck aria-hidden />Approved</span>}<span>{v.isLatest ? `v${r.n}` : `v${r.n}, older`}</span>{size > 0 && <span className="nums">{bytes(size)}</span>}</span>
      <Menu end items={[
        { label: r.urls.length > 1 ? `Download ${r.urls.length} pictures` : "Download", icon: Download, off: !r.urls.length, onPick: () => void download(r.urls) }, { label: "Copy link", icon: Link2, onPick: () => void copy(`${location.origin}/${space.handle}${href}`, "Link copied.") }, { label: "Copy name", icon: Type, onPick: () => void copyName(v, r.n) },
        version && "line", version && { label: "Upload a new version", icon: UploadIcon, onPick: () => version(v) }, { label: "Pick several", icon: SquareCheck, onPick: () => tick(r.id) },
      ]} button={(p) => <IconButton {...p} small icon={MoreHorizontal} label={`More for ${v.code} ${v.title}`} className={css.dots} />} />
    </li>
  );
});

/** A silent look at the video: rest the mouse on it, or hold it on a phone. Nothing is fetched before that. */
function usePreview(can: boolean) {
  const [play, setPlay] = useState(false), t = useRef(0), from = useRef<[number, number] | null>(null), was = useRef(false), on = useRef(can); on.current = can && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  useEffect(() => () => clearTimeout(t.current), []); useEffect(() => { if (!can) { clearTimeout(t.current); setPlay(false); } }, [can]);
  const watch = useMemo(() => {
    const start = (ms: number) => { clearTimeout(t.current); t.current = window.setTimeout(() => { if (on.current) { was.current = !!from.current; setPlay(true); } }, ms); }, stop = () => { clearTimeout(t.current); from.current = null; setPlay(false); };
    return { enter: () => { if (matchMedia("(hover: hover)").matches) start(220); }, stop, down: (e: Touch) => { const p = e.touches[0]!; from.current = [p.clientX, p.clientY]; was.current = false; start(380); }, move: (e: Touch) => { const p = e.touches[0]!, o = from.current; if (o && Math.hypot(p.clientX - o[0], p.clientY - o[1]) > 12) stop(); }, up: stop, /** The tap that ends a hold doesn't open the video. */ held: (e: Click) => { if (!was.current) return false; was.current = false; e.preventDefault(); e.stopPropagation(); return true; } };
  }, []);
  return [play && can, watch] as const;
}
