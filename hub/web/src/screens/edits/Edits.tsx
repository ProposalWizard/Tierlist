/** Edits: every cut that waits for somebody. Tap one to watch it, leave notes on a moment and say yes. A yes takes it to Ready to upload. */
import { Archive, ArrowUpRight, Ellipsis, ListPlus, Undo2, Upload as UploadIcon } from "lucide-react";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import type { VideoCard } from "../../../../shared/types";
import { Answer, Button, cx, Empty, FilterBar, IconButton, KindPick, Menu, toast, Top, useFilters, Who } from "../../kit";
import { keepList } from "../../lib/back";
import { useQ } from "../../lib/hub";
import { useMe, useSpace, useWhen } from "../../lib/me";
import { useNarrow } from "../../lib/narrow";
import { useTitle } from "../../lib/title";
import { useMissing } from "../../lib/upload";
import { many } from "../../lib/words";
import { pickFiles, useDrop } from "../library/files";
import { nameOf, useEdits } from "../plan/bits";
import { Over } from "../library/Over";
import { linesOf } from "../library/list";
import { FilmCard, isWide, Wall } from "../library/Wall";
import { soon } from "../video/soon";
import lib from "../library/library.module.css";
import shelf from "../ready/ready.module.css";
import css from "./edits.module.css";
import { Kids, KIDS } from "./Kids";
import { isNow, waitingOf, type Cut } from "./list";
import { endRound, useCuts } from "./walk";

const Upload = soon(() => import("../library/Upload").then((m) => ({ default: m.Upload }))), PullIn = soon(() => import("./PullIn").then((m) => ({ default: m.PullIn })));
const NAMES = { look: "Needs a look", fix: "Notes to fix" } as const;
export default function Edits() { useTitle("Edits"); const space = useSpace(); return <Page key={space.id} />; }

/** Where someone was when they opened a cut. */
let left: { space: string; y: number } | null = null;
/** "Older cuts" stays open while someone goes to a cut and back. */
let opened = false;
const wide = (c: Cut & { id: string }) => isWide(c.r), long = (v: VideoCard) => v.kind === "long";

function Page() {
  const space = useSpace(), { may } = space, when = useWhen(), narrow = useNarrow(), fl = useFilters({ q: "", kind: "" }), { f } = fl, q = useQ("library.list", { edits: true }), cards = useQ("videos.list", {}), cuts = useCuts(), edits = useEdits(), [up, setUp] = useState<{ files: File[]; video?: VideoCard } | null>(null), [pull, setPull] = useState(false), [older, setOlder] = useState(opened), me = useMe().person.id, [back] = useState(() => (left?.space === space.id ? left : null));
  useMissing(space.id, q.data ?? NONE, { on: may.edit, most: true });
  useEffect(() => { keepList("/edits"); endRound(); }, []);
  useLayoutEffect(() => () => { left = /^\/[^/]+\/video\//.test(location.pathname) ? { space: space.id, y: scrollY } : null; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (back) requestAnimationFrame(() => scrollTo(0, back.y)); }, [back]);
  useEffect(() => { if (!may.edit) return; const t = setTimeout(() => void PullIn.get().catch(() => {}), 1000); return () => clearTimeout(t); }, [may.edit]);
  const over = useDrop(may.edit && !up && !pull ? (files) => setUp({ files }) : null), pick = useCallback(async (video?: VideoCard) => { void Upload.get().catch(() => {}); const files = await pickFiles(); if (files.length) setUp({ files, video }); }, []);
  const word = f.q.trim().toLowerCase(), fits = (v: VideoCard) => (!f.kind || v.kind === f.kind) && (!word || `${v.code} ${v.title}`.toLowerCase().includes(word)), rows = (cuts ?? []).filter((c) => fits(c.v)).map((c) => ({ ...c, id: c.r.id }));
  /** Pulled in from the plan, with no cut yet. */
  const waiting = useMemo(() => waitingOf(cards.data ?? NONE), [cards.data]), wait = waiting.filter(fits), total = (cuts?.length ?? 0) + waiting.length;
  /** The shorts of each YouTube video, and the number of the one a short goes with. */
  const kids = useMemo(() => { const m = new Map<string, VideoCard[]>(); for (const v of cards.data ?? NONE as VideoCard[]) if (v.partOf && !v.archivedAt) (m.get(v.partOf) ?? m.set(v.partOf, []).get(v.partOf)!).push(v); for (const l of m.values()) l.sort((a, b) => a.num - b.num); return m; }, [cards.data]), codes = useMemo(() => new Map((cards.data ?? NONE as VideoCard[]).filter((v) => kids.has(v.id)).map((v) => [v.id, v.code])), [cards.data, kids]);
  /** On top: what matters today. With a search, or nothing new, there is one list as before. */
  const top = (v: VideoCard, r: Cut["r"] | null) => isNow(v, r, me, when.today, Date.now()), now = rows.filter((c) => top(c.v, c.r)), soonWait = wait.filter((v) => top(v, null));
  const split = !word && !f.kind && now.length + soonWait.length > 0, rest = split ? rows.filter((c) => !top(c.v, c.r)) : rows, restWait = split ? wait.filter((v) => !top(v, null)) : wait, hidden = rest.length + restWait.length;
  const drop = (v: VideoCard) => { edits.set(v, { stage: "making" }); toast(`${nameOf(v)} is back in the plan.`, { label: "Undo", go: () => edits.set({ ...v, stage: "making" }, { stage: "review" }) }); };
  /** When it is for. A cut that came in after the yes says what goes out in the meantime. */
  const due = useCallback((c: Cut): { say: string; warn: boolean } | null => {
    const { v } = c, low = (s: string) => s.replace(/^(To|Yes)/, (x) => x.toLowerCase()), soon = Date.now() + 86_400_000; if (v.stage === "posted") return { say: "An older one is out", warn: true };
    if (v.nextPostAt != null && v.postState) return { say: v.postState === "draft" ? `For ${low(when.at(v.nextPostAt))}` : `An older one goes out ${low(when.at(v.nextPostAt))}`, warn: v.nextPostAt < soon };
    return v.planDate ? { say: `${v.planDate < when.today ? "Was for" : "For"} ${low(when.day(v.planDate))}`, warn: v.planDate <= when.today } : null;
  }, [when]);
  const under = useCallback((c: Cut, w: number) => 9 + 21 * linesOf(`${c.v.code} ${c.v.title}`, w, 9, narrow ? 3 : 2) + 27 + 22 * linesOf([`Version ${c.r.n}`, c.v.latest!.notes && many(c.v.latest!.notes, "note"), due(c)?.say, c.v.partOf && codes.has(c.v.partOf) && "Short of 000"].filter(Boolean).join("   "), w, 7.4) + (kids.has(c.v.id) ? KIDS : 0), [due, narrow, kids, codes]);
  const below = useCallback((v: VideoCard, w: number) => 9 + 21 * linesOf(`${v.code} ${v.title}`, w, 9, narrow ? 3 : 2) + 24 + 8 + 42, [narrow]);
  const cutWall = (l: typeof rows) => (
    <Wall rows={l} wide={wide} under={under} narrow={narrow}>{(c, at) => { const d = due(c), { v, r } = c; return (
      <FilmCard key={r.id} id={r.id} at={at} v={v} file={r} href={`/video/${v.id}?tab=review`} label={`${v.code} ${v.title}, version ${r.n}${v.latest!.notes ? `, ${many(v.latest!.notes, "note")}` : ""}`}>
        <span className={lib.by}><Who id={r.by} label={r.label} /><span>{when.dayOf(r.at) === when.today ? when.clock(r.at) : when.day(when.dayOf(r.at))}</span></span>
        <span className={css.about}><span>Version {r.n}</span>{v.latest!.notes > 0 && <b className={css.warn}>{many(v.latest!.notes, "note")}</b>}{d && <span className={cx(d.warn && css.warn)}>{d.say}</span>}{v.partOf && codes.has(v.partOf) && <span>Short of {codes.get(v.partOf)}</span>}</span>
        {kids.has(v.id) && <Kids of={v} all={kids.get(v.id)!} w={at.w} />}
      </FilmCard>); }}</Wall>
  );
  const waitWall = (l: VideoCard[]) => (
    <Wall rows={l} wide={long} under={below} narrow={narrow}>{(v, at) => (
      <FilmCard key={v.id} id={v.id} at={at} tall={at.high + at.under} v={v} file={{ urls: NONE, poster: v.poster, seconds: null }} href={`/video/${v.id}`} label={`${v.code} ${v.title}, no cut yet`}
        menu={may.edit && <span className={shelf.act}><Button small icon={UploadIcon} onClick={() => void pick(v)} aria-label={`Add a cut of ${v.code} ${v.title}`}>Add a cut</Button>
          <Menu end items={[{ label: "Open the video", icon: ArrowUpRight, href: `/video/${v.id}` }, "line", { label: "Back to the plan", icon: Undo2, onPick: () => drop(v) }, { label: "Put away", icon: Archive, onPick: () => void edits.away([v], true) }]} button={(p) => <IconButton {...p} small icon={Ellipsis} label={`More for ${v.code} ${v.title}`} />} /></span>}>
        <span className={lib.state}>{v.planDate ? <span className={cx(v.planDate <= when.today && css.warn)}>{v.planDate < when.today ? "Was for" : "For"} {when.day(v.planDate).replace(/^To/, "to")}</span> : <Who id={v.who} />}</span>
      </FilmCard>)}</Wall>
  );
  const both = <><Button icon={ListPlus} onClick={() => setPull(true)}>Pull in</Button><Button go icon={UploadIcon} onClick={() => void pick()}>Add a cut</Button></>;
  return (
    <>
      <Top title="Edits">{may.edit && total > 0 && both}</Top>
      {total > 12 && <FilterBar of={fl} search="Search cuts" items={[{ label: "Format", key: "kind", show: <KindPick aria-label="Format" empty="Any format" value={(f.kind || null) as never} onValue={(v) => fl.set({ kind: v ?? "" })} /> }]} />}
      <Answer of={{ ...q, data: cuts ?? undefined, error: q.error ?? cards.error, refetch: (async () => { await cards.refetch(); return q.refetch(); }) as never }} lines={8}>{(all) => (
        !all.length && !waiting.length ? <Empty title="Nothing to look at" action={may.edit && both}>A new cut shows here by itself. Watch it, leave notes, say yes.</Empty>
        : !rows.length && !wait.length ? <Empty title="No cut fits this" action={<Button onClick={fl.clear}>Show all</Button>}>{word ? "Titles and numbers were searched." : "Pick another format."}</Empty>
        : <>
          {split && now.length > 0 && <section className={css.group} aria-label="Latest cuts"><h2>Latest cuts <span>{now.length}</span></h2>{cutWall(now)}</section>}
          {split && soonWait.length > 0 && <section className={css.group} aria-label="Waiting for an edit"><h2>Waiting for an edit <span>{soonWait.length}</span></h2>{waitWall(soonWait)}</section>}
          {split && hidden > 0 && <div className={css.older}><Button aria-expanded={older} onClick={() => setOlder((opened = !older))}>{older ? "Hide older cuts" : `Older cuts (${hidden})`}</Button></div>}
          {(!split || older) && <>{(["look", "fix"] as const).map((k) => { const l = rest.filter((c) => c.does === k); return l.length > 0 && (
            <section key={k} className={css.group} aria-label={NAMES[k]}><h2>{NAMES[k]} <span>{l.length}</span></h2>{cutWall(l)}</section>); })}
          {restWait.length > 0 && <section className={css.group} aria-label="No cut yet"><h2>No cut yet <span>{restWait.length}</span></h2>{waitWall(restWait)}</section>}</>}
        </>
      )}</Answer>
      {over && <Over />}
      {up && <Suspense><Upload files={up.files} video={up.video} onClose={() => setUp(null)} /></Suspense>}
      {pull && <Suspense><PullIn onClose={() => setPull(false)} /></Suspense>}
    </>
  );
}
const NONE: never[] = [];
