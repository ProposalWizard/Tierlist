/** Series: every series with how far it is and what is left, shorts and long videos apart. Opening one shows its videos, in its own groups when it has them. */
import { ChevronDown, Plus } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "wouter";
import type { Kind } from "../../../../shared/lists";
import { countOf, further, PART_NAMES, partOf, PARTS, partSays, seriesOf, type Counts, type Group, type Series as One } from "../../../../shared/series";
import type { VideoCard } from "../../../../shared/types";
import { Answer, Button, cx, Empty, Seg, StageMark, Thumb, toast, Top } from "../../kit";
import { upOf } from "../../../../shared/stand";
import { keepList } from "../../lib/back";
import { useQ } from "../../lib/hub";
import { keep } from "../../lib/look";
import { useSpace, useWhen } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { many } from "../../lib/words";
import { NewVideo, type Start } from "../plan/NewVideo";
import { rowOf, signOf, usual, type Row } from "../plan/order";
import css from "./series.module.css";

const KIND = [{ value: "short", label: "Shorts" }, { value: "long", label: "Long videos" }] as const, FEW = 6;
type Shown = "short" | "long";
const at = (kind: Shown, open?: string) => `/series?${new URLSearchParams({ kind, ...(open !== undefined ? { open } : {}) })}`;
const says = (n: Counts) => PARTS.filter((p) => n[p]).map((p) => partSays(p, n[p])).join(", ");

/** How far it is, as one line of colour. The words stand under it, so the colours never have to be read. */
function Far({ n }: { n: Counts }) { return <div className={css.far} aria-hidden>{PARTS.map((p) => n[p] > 0 && <i key={p} className={css[p]} style={{ flexGrow: n[p] }} />)}</div>; }
function Key({ n }: { n: Counts }) { return <ul className={css.key}>{PARTS.map((p) => n[p] > 0 && <li key={p}><i className={css[p]} aria-hidden />{partSays(p, n[p])}</li>)}</ul>; }

export default function Series() {
  useTitle("Series"); const space = useSpace(), when = useWhen(), [look] = useSearchParams(), q = useQ("videos.list", {}), [add, setAdd] = useState<Start | null>(null);
  const open = look.get("open"), kind: Shown = (look.get("kind") ?? keep.get("series-kind")) === "long" ? "long" : "short";
  useEffect(() => { keepList("/series"); keep.set("series-kind", kind); }, [kind, open]);
  const { list, none } = useMemo(() => seriesOf(q.data ?? [], kind), [q.data, kind]), row = (v: VideoCard) => rowOf(v, space.tz, when.today);
  const one = open === null ? null : list.find((s) => s.name.toLowerCase() === open.toLowerCase()) ?? null, loose = open === "";
  const fresh = (series: string | null) => space.may.edit ? () => setAdd({ kind, series }) : undefined;
  return (
    <>
      {open === null ? <Top title="Series" /> : <Top back={{ href: at(kind), label: "Series" }} title={loose ? "In no series" : one?.name ?? open}>{one && space.may.edit && <Button icon={Plus} onClick={fresh(one.name)}>Add a video</Button>}</Top>}
      {open === null && <div className={css.pick}><Which kind={kind} /></div>}
      <Answer of={q} lines={8}>{() => (
        loose ? (none.length ? <Lines rows={none.map(row)} /> : <Empty>Every one is in a series.</Empty>)
        : open !== null ? (one ? <Inside s={one} row={row} add={fresh} /> : <Empty title={`No ${kind === "long" ? "long video" : "short"} is in this series`}>It may have been renamed.</Empty>)
        : !list.length && !none.length ? <Empty title={`No ${kind === "long" ? "long videos" : "shorts"} yet`} action={space.may.edit && <Button go icon={Plus} onClick={fresh(null)}>New video</Button>}>A video joins a series when you fill in Series.</Empty>
        : <ul className={css.grid}>
            {list.map((s) => <li key={s.name}><Card s={s} kind={kind} row={row} /></li>)}
            {none.length > 0 && <li><Link href={at(kind, "")} className={cx(css.card, css.loose)} onClick={() => scrollTo(0, 0)}><h2>In no series</h2><p>{many(none.length, "video")}</p></Link></li>}
          </ul>
      )}</Answer>
      {add && <Suspense><NewVideo start={add} onClose={() => setAdd(null)} onMade={(v) => toast(`${v.code} ${v.title} is in.`)} /></Suspense>}
    </>
  );
}
function Which({ kind }: { kind: Shown }) { const [, set] = useSearchParams(); return <Seg label="Which videos" value={kind} onValue={(k: Kind) => set({ kind: k }, { replace: true })} options={KIND} />; }

/** What comes next: the nearest day first, then whatever is furthest along. */
const nextOf = (rows: readonly Row[]) => rows.filter((r) => r.v.stage !== "posted").sort((a, b) => (a.day || b.day ? usual(a, b) : further(a.v, b.v) || a.v.num - b.v.num))[0];
function Day({ r }: { r: Row }) { const when = useWhen(); return r.day ? <span className={r.late ? css.late : undefined}>{when.day(r.day)}{r.time ? `, ${r.time}` : ""}</span> : <span>No date</span>; }

function Card({ s, kind, row }: { s: One<VideoCard>; kind: Shown; row: (v: VideoCard) => Row }) {
  const n = countOf(s.videos), next = nextOf(s.videos.map(row)), groups = s.groups.filter((g) => g.name);
  return (
    <Link href={at(kind, s.name)} className={css.card} onClick={() => scrollTo(0, 0)}>
      <h2>{s.name}</h2><strong className={n.left ? undefined : css.done}>{n.left ? `${n.left} left` : "All out"}</strong>
      <Far n={n} /><p>{says(n)}</p>
      {next && <p className={css.next}><b>Next:</b> {next.v.code} {next.v.title}{next.day && <>, <Day r={next} /></>}</p>}
      {groups.length > 0 && <ul className={css.groups}>{groups.map((g) => { const c = countOf(g.videos); return <li key={g.name}><span>{g.name}</span><span>{c.posted} of {c.all} out</span></li>; })}</ul>}
    </Link>
  );
}

function Inside({ s, row, add }: { s: One<VideoCard>; row: (v: VideoCard) => Row; add: (series: string) => (() => void) | undefined }) {
  const n = countOf(s.videos), own = s.groups.some((g) => g.name), order = (l: readonly VideoCard[]) => l.map(row).sort((a, b) => usual(a, b));
  return (
    <>
      <div className={css.sum}><p><b>{n.left ? `${n.left} left` : "All out"}</b> of {n.all}</p><Far n={n} /><Key n={n} /></div>
      {own ? s.groups.map((g) => <Part key={g.name ?? ""} g={g} row={row} add={add(g.series)} />)
        : (["booked", "works", "ideas", "posted"] as const).map((p) => { const l = s.videos.filter((v) => partOf(v.stage) === p); return l.length > 0 && <section key={p} className={css.part}><h2>{PART_NAMES[p]} <span>{l.length}</span></h2><Lines rows={p === "works" ? l.map(row).sort((a, b) => (a.day || b.day ? usual(a, b) : further(a.v, b.v))) : order(l)} few={p === "posted"} /></section>; })}
    </>
  );
}
function Part({ g, row, add }: { g: Group<VideoCard>; row: (v: VideoCard) => Row; add?: () => void }) {
  const n = countOf(g.videos), rows = g.videos.map(row), order = PARTS.indexOf.bind(PARTS), left = rows.filter((r) => r.v.stage !== "posted").sort((a, b) => order(partOf(a.v.stage)) - order(partOf(b.v.stage)) || usual(a, b)), out = rows.filter((r) => r.v.stage === "posted").sort((a, b) => usual(a, b));
  return (
    <section className={css.part}>
      <header><h2>{g.name ?? "In no group"} <span>{n.posted} of {n.all} out</span></h2>{add && <Button small icon={Plus} onClick={add} aria-label={`Add a video to ${g.name ?? "the series"}`}>Add</Button>}</header>
      <Far n={n} />
      <Lines rows={left} />{out.length > 0 && <Lines rows={out} few />}
    </section>
  );
}
/** One line a video. `few`: a long list of what is out shows the last ones, and the rest on a tap. */
function Lines({ rows, few }: { rows: readonly Row[]; few?: boolean }) {
  const [all, setAll] = useState(false), shown = few && !all && rows.length > FEW + 1 ? rows.slice(0, FEW) : rows;
  return (
    <>
      <ul className={css.lines}>{shown.map((r) => { const s = signOf(r.v); return (
        <li key={r.v.id}><Link href={`/video/${r.v.id}`}>
          <Thumb up={upOf(r.v)} src={r.v.poster} title={r.v.title} kind={r.v.kind} words={false} className={r.v.kind === "long" ? css.wide : css.tall} />
          <span><b>{r.v.code}</b> <span>{r.v.title}</span><small><StageMark stage={r.v.stage} /><Day r={r} />{s && <span className={s.tone && css[s.tone]}>{s.text}</span>}</small></span>
        </Link></li>); })}</ul>
      {shown.length < rows.length && <Button small icon={ChevronDown} onClick={() => setAll(true)}>Show {rows.length - shown.length} more</Button>}
    </>
  );
}
