/** A YouTube video and the shorts that belong to it, beside each other above the title. One tap goes from one to the other and stays in the same part, so they are watched and noted as one edit. */
import { Plus } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { STAGE_NAMES } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { Button, cx, StageMark, Thumb } from "../../kit";
import { useSpace } from "../../lib/me";
import { many } from "../../lib/words";
import css from "./family.module.css";
import { soon } from "./soon";

const Together = soon(() => import("./Together").then((m) => ({ default: m.Together }))), NewVideo = soon(() => import("../plan/NewVideo").then((m) => ({ default: m.NewVideo })));
/** The long one first, then what belongs to it by number: what `video.get` answers, worked out from the list that is here already. */
export function kinOf(v: VideoCard, all: readonly VideoCard[]): VideoCard[] {
  const top = v.kind === "long" ? v : all.find((x) => x.id === v.partOf && !x.archivedAt); if (!top) return [];
  return [top, ...all.filter((x) => x.partOf === top.id && (!x.archivedAt || x.id === v.id)).sort((a, b) => b.kind.localeCompare(a.kind) || a.num - b.num)];
}

export function Family({ v, all, part }: { v: VideoCard; all: readonly VideoCard[]; part: string }) {
  const { may } = useSpace(), [open, setOpen] = useState<"pick" | "new" | null>(null), mine = v.kind === "long" && may.edit && !v.archivedAt, close = () => setOpen(null), row = useRef<HTMLElement>(null);
  // On a phone the row is wider than the screen: the one that is open is always in sight.
  useEffect(() => { const el = row.current, on = el?.querySelector<HTMLElement>("[aria-current]"); if (el && on) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2; }, [v.id, all.length]);
  if (all.length < 2 && !mine) return null;
  return (
    <>
      <nav ref={row} className={css.kin} aria-label="This YouTube video and its shorts">
        {all.length > 1 && all.map((x) => { const on = x.id === v.id; return (
          <Link key={x.id} href={`/video/${x.id}?tab=${part}`} replace className={cx(css.one, on && css.on)} aria-current={on ? "page" : undefined} title={`${x.code} ${x.title}`} aria-label={`${x.kind === "long" ? "YouTube video" : "Short"} ${x.code} ${x.title}, ${STAGE_NAMES[x.stage]}${x.openNotes ? `, ${many(x.openNotes, "open note")}` : ""}`}>
            <Thumb src={x.poster} title={x.title} kind={x.kind} words={false} className={cx(css.pic, x.kind === "long" && css.flat)} />
            <span><b>{x.code} <i>{x.title}</i></b><small><StageMark stage={x.stage} />{x.openNotes > 0 && <em>{many(x.openNotes, "note")}</em>}</small></span>
          </Link>); })}
        {mine && <Button text small icon={Plus} onClick={() => setOpen("pick")}>Add a short</Button>}
      </nav>
      {open && <Suspense>{open === "pick" ? <Together v={v} onClose={close} onNew={() => setOpen("new")} /> : <NewVideo onClose={close} start={{ kind: "short", partOf: v.id, series: v.series, who: v.who, planDate: v.stage === "posted" ? null : v.planDate }} />}</Suspense>}
    </>
  );
}
