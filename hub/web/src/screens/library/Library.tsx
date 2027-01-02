/** The library: every finished file, newest first. Who uploaded what, and which one is approved. */
import { useQueries } from "@tanstack/react-query";
import { Check, CheckCheck, CircleCheck, Download, Link2, MoreHorizontal, SquareCheck, Type, Upload as UploadIcon, X } from "lucide-react";
import { memo, Suspense, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearch } from "wouter";
import { Answer, Button, cx, DayInput, Empty, FilterBar, IconButton, KindPick, Menu, Pick, SavedViews, Seg, Top, useFilters, Who } from "../../kit";
import { copy } from "../../kit/show";
import { keepList } from "../../lib/back";
import { read, useQ } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { useNarrow } from "../../lib/narrow";
import { useTitle } from "../../lib/title";
import { useMissing } from "../../lib/upload";
import { bytes, many } from "../../lib/words";
import { soon } from "../video/soon";
import { ApproveMany } from "./Approve";
import { copyName, download, pickFiles, useDrop } from "./files";
import css from "./library.module.css";
import { asked, fitsFile, START, type LibraryFile } from "./list";
import { Over } from "./Over";
import { FilmCard, isWide, Wall, type Spot } from "./Wall";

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
      {!!all.data?.length && <div className={css.gone}><Seg label="Uploaded or not" value={f.gone === "up" || f.gone === "not" ? f.gone : ""} onValue={(gone) => fl.set({ gone })} options={GONE} /></div>}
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
        : !rows.length ? <Waiting /> : <Wall rows={rows} wide={isWide} under={narrow ? 127 : 106} narrow={narrow} picking={picking} more={more} further={further} busy={later.some((q) => q.isFetching && !q.data)}>{(r, p) => <Card key={r.id} r={r} {...p} narrow={narrow} picking={picking} on={ticked.has(r.id)} tick={tick} version={may.edit ? version : null} />}</Wall>
      )}</Answer>
      {over && <Over />}
      {yes && <ApproveMany rows={yes} onClose={() => setYes(null)} onDone={stop} />}
      {up && <Suspense><Upload files={up.files} video={up.video} onClose={() => setUp(null)} /></Suspense>}
    </>
  );
}
const GONE = [{ value: "", label: "All" }, { value: "not", label: "Not uploaded" }, { value: "up", label: "Uploaded" }];
const STATES = [{ value: "", label: "Newest", short: "Newest" }, { value: "wait", label: "Waiting for a yes", short: "Waiting" }, { value: "yes", label: "Approved", short: "Approved" }, { value: "all", label: "Every version", short: "All" }];
const Waiting = () => <div className={cx(css.grid, css.wait)} role="status" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <i key={i} className={css.blank} />)}</div>;
const Card = memo(function Card({ r, narrow, picking, on, tick, version, ...at }: Spot & { r: LibraryFile; narrow: boolean; picking: boolean; on: boolean; tick: (id: string, row?: boolean) => void; version: ((v: LibraryFile["video"]) => void) | null }) {
  const when = useWhen(), space = useSpace(), v = r.video, href = `/video/${v.id}?tab=review&v=${r.id}`, size = r.urls.reduce((a, u) => a + (u.bytes ?? 0), 0);
  const day = when.dayOf(r.at), word = when.day(day), short = day === when.today ? (narrow ? when.clock(r.at) : when.at(r.at)) : narrow ? word.replace(/^[A-Z][a-z]{2} (?=\d)/, "") : word;
  return (
    <FilmCard id={r.id} at={at} v={v} file={r} href={href} still={picking} chosen={on} label={`${v.code} ${v.title}, version ${r.n}${r.approved ? ", approved" : ""}`} onPress={(e) => { if (picking) { e.preventDefault(); tick(r.id, e.shiftKey); } }}
      corner={<input type="checkbox" className={css.check} checked={on} onChange={(e) => tick(r.id, (e.nativeEvent as unknown as MouseEvent).shiftKey)} aria-label={`Pick ${v.code} ${v.title}, version ${r.n}`} />}
      menu={<Menu end items={[
        { label: r.urls.length > 1 ? `Download ${r.urls.length} pictures` : "Download", icon: Download, off: !r.urls.length, onPick: () => void download(r.urls) }, { label: "Copy link", icon: Link2, onPick: () => void copy(`${location.origin}/${space.handle}${href}`, "Link copied.") }, { label: "Copy name", icon: Type, onPick: () => void copyName(v, r.n) },
        version && "line", version && { label: "Upload a new version", icon: UploadIcon, onPick: () => version(v) }, { label: "Pick several", icon: SquareCheck, onPick: () => tick(r.id) },
      ]} button={(p) => <IconButton {...p} small icon={MoreHorizontal} label={`More for ${v.code} ${v.title}`} className={css.dots} />} />}>
      <span className={css.by}><Who id={r.by} label={r.label} /><span>{short}</span></span>
      <span className={css.state}>{r.approved && <span className={css.approved}><CircleCheck aria-hidden />Approved</span>}<span>{v.isLatest ? `v${r.n}` : `v${r.n}, older`}</span>{size > 0 && <span className="nums">{bytes(size)}</span>}</span>
    </FilmCard>
  );
});
