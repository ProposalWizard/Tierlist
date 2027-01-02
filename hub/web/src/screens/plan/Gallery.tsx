/** The plan as pictures: YouTube videos big, each with its shorts in a row under it; shorts and statics on their own tabs. */
import { Plus } from "lucide-react";
import { Suspense, useState } from "react";
import { Link } from "wouter";
import type { Kind } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { Empty, Seg, StageMark, Thumb } from "../../kit";
import { upOf } from "../../../../shared/stand";
import { keep } from "../../lib/look";
import { useSpace } from "../../lib/me";
import { NewVideo, type Start } from "./NewVideo";
import type { Row } from "./order";
import css from "./gallery.module.css";

const TABS = [{ value: "long", label: "YouTube" }, { value: "short", label: "Shorts" }, { value: "static", label: "Pictures" }] as const;
const day = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : "No date");

function Card({ r, size }: { r: Row; size: "big" | "tall" }) {
  const v = r.v;
  return (
    <Link href={`/video/${v.id}`} className={css.card} data-id={v.id}>
      <Thumb up={upOf(v)} src={v.poster} title={v.title} kind={v.kind} words={false} className={size === "big" ? css.wide : v.kind === "static" ? css.square : css.tall} />
      <b>{v.code} {v.title}</b>
      <small><span className={r.late ? css.late : undefined}>{day(r.day)}</span><StageMark stage={v.stage} /></small>
    </Link>
  );
}

export function Gallery({ rows, all }: { rows: readonly Row[]; all: readonly Row[] }) {
  const { may } = useSpace(), [tab, setTab] = useState<Kind>(() => (keep.get("plan-tab") as Kind | null) ?? "long"), [add, setAdd] = useState<Start | null>(null);
  const list = rows.filter((r) => r.v.kind === tab), shortsOf = (v: VideoCard) => all.filter((r) => r.v.partOf === v.id && !r.v.archivedAt).sort((a, b) => a.v.num - b.v.num);
  const code = new Map(all.map((r) => [r.v.id, r.v.code]));
  return (
    <>
      <div className={css.tabs}><Seg label="Which videos" value={tab} onValue={(t: Kind) => { keep.set("plan-tab", t); setTab(t); }} options={TABS} /></div>
      {!list.length ? <Empty title={`No ${tab === "long" ? "YouTube videos" : tab === "short" ? "shorts" : "pictures"} here`}>Change the filters, or make a new one.</Empty>
      : tab === "long" ? <ul className={css.films}>{list.map((r) => { const kids = shortsOf(r.v); return (
          <li key={r.v.id}>
            <Card r={r} size="big" />
            {(kids.length > 0 || may.edit) && <div className={css.kids} role="group" aria-label={`Shorts of ${r.v.code}`}>
              {kids.map((k) => <Link key={k.v.id} href={`/video/${k.v.id}`} title={`${k.v.code} ${k.v.title}`} aria-label={`Short ${k.v.code} ${k.v.title}`}><Thumb up={upOf(k.v)} src={k.v.poster} title={k.v.title} kind="short" words={false} className={css.tall} /><small>{k.v.code}</small></Link>)}
              {may.edit && <button type="button" className={css.add} onClick={() => setAdd({ kind: "short", partOf: r.v.id, series: r.v.series, who: r.v.who, planDate: r.v.planDate })} aria-label={`New short of ${r.v.code}`}><Plus aria-hidden /></button>}
              <span>{kids.length ? "its shorts" : "no shorts yet"}</span>
            </div>}
          </li>); })}</ul>
      : <ul className={css.grid}>{list.map((r) => <li key={r.v.id}><Card r={r} size="tall" />{r.v.partOf && code.has(r.v.partOf) && <Link href={`/video/${r.v.partOf}`} className={css.of}>for {code.get(r.v.partOf)}</Link>}</li>)}</ul>}
      {add && <Suspense><NewVideo start={add} onClose={() => setAdd(null)} /></Suspense>}
    </>
  );
}
