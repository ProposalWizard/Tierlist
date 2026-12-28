/** Ready to upload: finished videos and nothing else. On top what goes out next, then every finished film that has no time yet, each with one button that gives it one. */
import { Archive, ArrowUpRight, CalendarDays, Check, ChevronDown, CircleAlert, CircleCheck, Download, Ellipsis, Hand, Plus, Send, SquarePlay, Undo2, type LucideIcon } from "lucide-react";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { POST_STATE_NAMES } from "../../../../shared/lists";
import { hasWords, noFilm, onShelf } from "../../../../shared/stand";
import type { PostView, VideoCard } from "../../../../shared/types";
import { Answer, Button, ButtonLink, cx, Dialog, Empty, FilterBar, IconButton, KindMark, KindPick, Menu, PlatformMark, Thumb, toast, Top, useFilters, Wait, Who } from "../../kit";
import { keepList } from "../../lib/back";
import { useQ } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { useNarrow } from "../../lib/narrow";
import { useTitle } from "../../lib/title";
import { useMissing } from "../../lib/upload";
import { many } from "../../lib/words";
import { download, pickFiles, useDrop } from "../library/files";
import lib from "../library/library.module.css";
import { linesOf, type LibraryFile } from "../library/list";
import { Over } from "../library/Over";
import { FilmCard, isWide, Wall } from "../library/Wall";
import { nameOf, useEdits } from "../plan/bits";
import { Approve, stopOf } from "../plan/Needs";
import { soon } from "../video/soon";
import css from "./ready.module.css";

const Upload = soon(() => import("../library/Upload").then((m) => ({ default: m.Upload }))), Composer = soon(() => import("../post/Composer").then((m) => ({ default: m.Composer }))), LogWindow = soon(() => import("../post/Windows").then((m) => ({ default: m.LogWindow })));
export default function Ready() { useTitle("Ready to upload"); const space = useSpace(); return <Page key={space.id} />; }

/** Where someone was when they opened a video. */
let left: { space: string; y: number; open: boolean } | null = null;
interface Film { id: string; r: LibraryFile; v: VideoCard }
const wide = (x: Film) => isWide(x.r), NONE: never[] = [], MANY = 12;

function Page() {
  const space = useSpace(), { may } = space, when = useWhen(), narrow = useNarrow(), fl = useFilters({ q: "", kind: "" }), { f } = fl, cards = useQ("videos.list", {}), q = useQ("library.list", { stage: "ready", newest: true }), edits = useEdits(), [back] = useState(() => (left?.space === space.id ? left : null));
  const [up, setUp] = useState<{ files: File[]; video?: VideoCard } | null>(null), [post, setPost] = useState<VideoCard | null>(null), [log, setLog] = useState<VideoCard | null>(null), [open, setOpen] = useState(back?.open ?? false);
  useMissing(space.id, q.data ?? NONE, { on: may.edit, most: true });
  useEffect(() => keepList("/ready"), []);
  useLayoutEffect(() => () => { left = /^\/[^/]+\/video\//.test(location.pathname) ? { space: space.id, y: scrollY, open } : null; }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (back) requestAnimationFrame(() => scrollTo(0, back.y)); }, [back]);
  useEffect(() => { if (!may.edit) return; const t = setTimeout(() => { for (const x of [Upload, Composer]) void x.get().catch(() => {}); }, 1000); return () => clearTimeout(t); }, [may.edit]);
  const over = useDrop(may.edit && !up && !post && !log ? (files) => setUp({ files }) : null), pick = useCallback(async (video?: VideoCard) => { void Upload.get().catch(() => {}); const files = await pickFiles(); if (files.length) setUp({ files, video }); }, []);

  const word = f.q.trim().toLowerCase(), fits = (v: VideoCard) => (!f.kind || v.kind === f.kind) && (!word || `${v.code} ${v.title}`.toLowerCase().includes(word));
  const { films, away, total } = useMemo(() => {
    const all = cards.data ?? [], by = new Map((q.data ?? []).map((r) => [r.videoId, r]));
    // The day it is meant for first, then what was finished last.
    const shelf = all.filter(onShelf).sort((a, b) => `${a.planDate ?? "9999"}${a.planTime ?? "99"}`.localeCompare(`${b.planDate ?? "9999"}${b.planTime ?? "99"}`) || b.stageAt - a.stageAt || b.num - a.num), none = all.filter(noFilm).sort((a, b) => a.kind.localeCompare(b.kind) || a.num - b.num);
    return { films: shelf.flatMap((v): Film[] => { const r = by.get(v.id); return r && r.id === v.latest!.id && fits(v) ? [{ id: v.id, r, v }] : []; }), away: none.filter(fits), total: shelf.length + none.length };
  }, [cards.data, q.data, f.kind, word]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Its title (three lines on a phone, see library.module.css), one line about it, and the button. */
  const under = useCallback((x: Film, w: number) => 9 + 21 * linesOf(`${x.v.code} ${x.v.title}`, w, 9, narrow ? 3 : 2) + 24 + 8 + 42, [narrow]);
  const drop = (v: VideoCard) => { edits.set(v, { stage: "review" }); toast(`${nameOf(v)} is back on Edits.`, { label: "Undo", go: () => edits.set({ ...v, stage: "review" }, { stage: "ready" }) }); };
  /** The first thing that is missing before it can go out well. One at a time: a card has room for one. */
  const lacks = (v: VideoCard) => (!hasWords(v) ? "No caption yet" : !v.coverId && v.kind !== "static" ? "No cover yet" : v.openNotes > 0 ? many(v.openNotes, "note") : "");
  return (
    <>
      <Top title="Ready to upload">{may.edit && total > 0 && <Button icon={Plus} onClick={() => void pick()} aria-label="Add a video">{narrow ? "Add" : "Add a video"}</Button>}</Top>
      <Going narrow={narrow} />
      {total > MANY && <FilterBar of={fl} search="Search videos" items={[{ label: "Format", key: "kind", show: <KindPick aria-label="Format" empty="Any format" value={(f.kind || null) as never} onValue={(v) => fl.set({ kind: v ?? "" })} /> }]} />}
      <Answer of={{ data: cards.data && q.data, error: cards.error ?? q.error, isFetching: cards.isFetching || q.isFetching, refetch: (async () => { await cards.refetch(); return q.refetch(); }) as never }} lines={8}>{() => (
        !total ? <Empty title="No finished video is waiting" action={may.edit && <Button go icon={Plus} onClick={() => void pick()}>Add a finished video</Button>}>A cut that gets a yes on Edits comes here by itself.</Empty>
        : !films.length && !away.length ? <Empty title="No finished video fits this" action={<Button onClick={fl.clear}>Show all</Button>}>{word ? "Titles and numbers were searched." : "Pick another format."}</Empty>
        : <>
          {films.length > 0 && <section className={css.group} aria-label="Not scheduled yet"><h2>Not scheduled yet <span>{films.length}</span></h2>
            <Wall rows={films} wide={wide} under={under} narrow={narrow}>{(x, at) => { const { v, r } = x, bad = lacks(v); return (
              <FilmCard key={v.id} id={v.id} at={at} tall={at.high + at.under} v={v} file={r} href={`/video/${v.id}?tab=post`} label={`${v.code} ${v.title}`}
                menu={<><span className={css.act}>{may.edit && <Button go small icon={Send} onClick={() => setPost(v)} aria-label={`Post ${v.code} ${v.title}`}>Post it</Button>}
                  <Menu end items={[
                    { label: "Watch it", icon: SquarePlay, href: `/video/${v.id}?tab=review` }, { label: "Open the video", icon: ArrowUpRight, href: `/video/${v.id}` }, { label: "Download", icon: Download, off: !r.urls.length, onPick: () => void download(r.urls) },
                    may.edit && "line", may.edit && { label: "It is out already", icon: CircleCheck, onPick: () => setLog(v) }, may.edit && { label: "Not finished yet", note: "Back to Edits", icon: Undo2, onPick: () => drop(v) }, may.edit && { label: "Put away", icon: Archive, onPick: () => void edits.away([v], true) },
                  ]} button={(p) => <IconButton {...p} small icon={Ellipsis} label={`More for ${v.code} ${v.title}`} />} /></span></>}>
                <span className={lib.state}>{bad ? <b className={css.warn}>{bad}</b> : v.planDate ? <span>For {when.day(v.planDate).replace(/^To/, "to")}</span> : <Who id={r.by} label={r.label} />}</span>
              </FilmCard>); }}</Wall></section>}
          {away.length > 0 && <section className={css.group} aria-label="Film not here yet">
            <button type="button" className={css.fold} aria-expanded={open || !!word} onClick={() => setOpen(!open)}><h2>Film not here yet <span>{away.length}</span></h2><ChevronDown aria-hidden /></button>
            {(open || !!word) && <><ul className={css.away}>{away.map((v) => <li key={v.id}><KindMark kind={v.kind} /><Link href={`/video/${v.id}`}><b>{v.code}</b> {v.title}</Link>{may.edit && <Button small icon={Plus} onClick={() => void pick(v)} aria-label={`Add the film of ${v.code} ${v.title}`}>Add film</Button>}</li>)}</ul></>}
          </section>}
        </>
      )}</Answer>
      {over && <Over />}
      {up && <Suspense><Upload ready files={up.files} video={up.video} onClose={() => setUp(null)} /></Suspense>}
      {post && <PostWindow v={post} onClose={() => setPost(null)} />}
      {log && <Log v={log} onClose={() => setLog(null)} />}
    </>
  );
}

/** Making the post without leaving the page: the same words, accounts and time as on the video's own page. */
function PostWindow({ v, onClose }: { v: VideoCard; onClose: () => void }) {
  const q = useQ("video.get", { id: v.id });
  return <Dialog wide title={`${v.code} ${v.title}`} onClose={onClose} className={css.compose}><Answer of={q} lines={6}>{(d) => <Suspense fallback={<Wait />}><Composer data={d} draft={null} onSent={onClose} /></Suspense>}</Answer></Dialog>;
}
function Log({ v, onClose }: { v: VideoCard; onClose: () => void }) { const q = useQ("video.get", { id: v.id }); return q.data ? <Suspense><LogWindow video={v} out={q.data.published} onClose={onClose} /></Suspense> : null; }

/* ------------------------------------------------ what goes out next */
interface Tile { p: PostView; say: string; tone: "good" | "warn" | "bad"; /** Nothing but a yes is missing. */ asks?: boolean }
/** The next posts as a row of pictures, in the order they go out. One that waits for a yes opens with everything the yes is for. */
function Going({ narrow }: { narrow: boolean }) {
  const { may } = useSpace(), when = useWhen(), d = useQ("today", {}).data, [yes, setYes] = useState<string | null>(null), [row, setRow] = useState(false), mine = useRef<string | null>(null);
  const tiles = useMemo(() => {
    if (!d) return []; const all = new Map<string, Tile>(), add = (l: readonly PostView[], of: (p: PostView) => Omit<Tile, "p">) => { for (const p of l) if (!all.has(p.id)) all.set(p.id, { p, ...of(p) }); };
    add(d.failed, () => ({ say: POST_STATE_NAMES.failed, tone: "bad" })); add(d.byHand, () => ({ say: "By hand", tone: "bad" })); add(d.sending, () => ({ say: POST_STATE_NAMES.sending, tone: "good" }));
    add(d.needYes, (p) => (p.missed ? { say: "Missed", tone: "bad" } : p.at == null ? { say: "Needs a time", tone: "warn" } : stopOf(p) ? { say: "Fix it", tone: "bad" } : { say: POST_STATE_NAMES.draft, tone: "warn", asks: may.approve })); add(d.next, () => ({ say: POST_STATE_NAMES.approved, tone: "good" }));
    return [...all.values()].sort((a, b) => (a.p.at ?? Infinity) - (b.p.at ?? Infinity));
  }, [d, may.approve]), asks = tiles.filter((t) => t.asks), asked = tiles.find((t) => t.p.id === yes)?.p, most = narrow ? 14 : 9, more = tiles.length - most;
  // Somebody else said yes, or cancelled it, while the window was open.
  useEffect(() => { if (!yes || !d || asks.some((t) => t.p.id === yes)) return; setYes(null); if (mine.current !== yes) toast("That post is not waiting for a yes any more."); }, [yes, asks, d]);
  if (!tiles.length) return null;
  const inside = (t: Tile, I: LucideIcon) => <>
    <span className={css.pic}><Thumb src={t.p.video.poster} title={t.p.video.title} kind={t.p.video.kind} words={false} /><i>{t.p.targets.filter((x) => x.state !== "cancelled").slice(0, 3).map((x) => <PlatformMark key={x.id} platform={x.account.platform} size={15} />)}</i></span>
    <b>{t.p.at == null ? "No time" : when.clock(t.p.at)}</b><span>{t.p.at == null ? "\u00a0" : when.day(when.dayOf(t.p.at))}</span><span className={cx(css.said, css[t.tone])}><I aria-hidden />{t.say}</span>
  </>;
  return (
    <section className={css.going} aria-label="Going out">
      <h2>Going out <span>{tiles.length}</span><i />{asks.length > 0 && <Button go small icon={Check} onClick={() => { setRow(true); setYes(asks[0]!.p.id); }} title={asks.length > 1 ? "One after the other" : undefined}>Approve{asks.length > 1 ? ` ${asks.length}` : ""}</Button>}<ButtonLink small icon={CalendarDays} href="/calendar">Calendar</ButtonLink></h2>
      <ul>{tiles.slice(0, more > 0 ? most - 1 : most).map((t) => { const { p } = t, I = t.tone === "good" ? CircleCheck : t.say === "By hand" ? Hand : CircleAlert, name = `${p.video.code} ${p.video.title}`, says = `${name}, ${p.at == null ? "no time" : when.at(p.at)}, ${t.say}`; return (
        <li key={p.id}>{t.asks ? <button type="button" title={name} aria-label={says} onClick={() => { setRow(false); setYes(p.id); }}>{inside(t, I)}</button> : <Link href={`/video/${p.video.id}?tab=post`} title={name} aria-label={says}>{inside(t, I)}</Link>}</li>); })}
        {more > 0 && <li className={css.more}><Link href="/calendar"><CalendarDays aria-hidden />{more + 1} more</Link></li>}</ul>
      {asked && <Approve key={asked.id} p={asked} onYes={() => { mine.current = asked.id; }} onClose={() => setYes(null)} onDone={() => { const l = asks.map((t) => t.p.id), i = l.indexOf(asked.id); setYes(row ? l[i + 1] ?? null : null); }} />}
    </section>
  );
}
