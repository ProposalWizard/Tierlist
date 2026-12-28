/** The calendar's own windows: one day, moving a video that has no post yet, and posting by hand from a phone message. */
import { ArrowUpRight, ChevronRight, Plus, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { STAGE_NAMES, stageIndex } from "../../../../shared/lists";
import { onShelf } from "../../../../shared/stand";
import { isDay } from "../../../../shared/time";
import type { Account, VideoCard } from "../../../../shared/types";
import { Button, ButtonLink, ClockInput, DayInput, Dialog, Empty, Err, Field, Notice, PlatformMark, Thumb, Wait } from "../../kit";
import { saying, useAct, useQ } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { ByHand } from "../post/ByHand";
import { Views } from "../post/PostCard";
import { Card, type Acts } from "./Card";
import css from "./calendar.module.css";
import type { Item } from "./days";

const FEW = 4;
/** Everything on one day, and what could still go on it. */
export function DayWindow({ day, items, acts, onNew, onPlan, onClose }: { day: string; items: Item[]; acts: Acts; onNew: () => void; /** A video from the plan gets this day. */ onPlan: (v: VideoCard) => void; onClose: () => void }) {
  const when = useWhen(), { may } = useSpace(), [, go] = useLocation(), past = day < when.dayOf(acts.now), can = may.edit && !past, list = useQ("videos.list", {}, { on: can }), save = useAct("video.update"), [busy, setBusy] = useState<string | null>(null), [all, setAll] = useState(false);
  const free = (list.data ?? []).filter((v) => !v.postState && !v.out && v.stage !== "posted" && !items.some((i) => i.videoId === v.id)), byTitle = (a: VideoCard, b: VideoCard) => a.title.localeCompare(b.title);
  // What stands on Ready to upload. Then what is in the plan without a day, the furthest along first.
  const done = (v: VideoCard) => onShelf(v) || !!v.approved, ready = free.filter(done).sort(byTitle), open = free.filter((v) => !done(v) && !v.planDate).sort((a, b) => stageIndex(b.stage) - stageIndex(a.stage) || byTitle(a, b));
  const pick = async (v: VideoCard) => { setBusy(v.id); const r = v.planDate === day ? v : await save.run({ id: v.id, planDate: day, planTime: null }); setBusy(null); if (r) go(`/video/${v.id}?tab=post`); };
  const row = (v: VideoCard, say: string, Mark: LucideIcon, press: () => void) => <li key={v.id}><button type="button" disabled={busy !== null} onClick={press}><span className={css.pic} data-kind={v.kind}><Thumb src={v.poster} title={v.title} kind={v.kind} words={false} /></span><span><b>{v.title}</b><small>{say}</small></span><Mark aria-hidden /></button></li>;
  return (
    <Dialog title={when.day(day)} onClose={onClose} className={css.daywin} foot={<><Button onClick={onClose}>Close</Button>{can && <Button go icon={Plus} onClick={onNew}>Plan a new video</Button>}</>}>
      {items.length > 0 ? <div className={css.rows}>{items.map((i) => <Card key={i.key} item={i} look="row" acts={acts} />)}</div> : <p className="dim">{past ? "Nothing went out this day." : "Nothing on this day yet."}</p>}
      {can && !list.data && <Wait lines={2} />}
      {ready.length > 0 && <section><h3>Ready to upload</h3><ul className={css.ready}>{ready.map((v) => row(v, v.planDate && v.planDate !== day ? `Planned for ${when.date(v.planDate)}` : `${v.code}, version ${(v.approved ?? v.latest!).n}`, ChevronRight, () => void pick(v)))}</ul></section>}
      {open.length > 0 && <section><h3>In the plan, no day yet</h3><ul className={css.ready}>{(all ? open : open.slice(0, FEW)).map((v) => row(v, `${v.code}, ${STAGE_NAMES[v.stage].toLowerCase()}`, Plus, () => onPlan(v)))}</ul>{open.length > FEW && !all && <Button text small onClick={() => setAll(true)}>Show all {open.length}</Button>}</section>}
    </Dialog>
  );
}

/** One video that is live on several accounts: how each did, and the post itself. */
export function OutWindow({ item: i, accounts, onNumbers, onClose }: { item: Item; accounts: readonly Account[]; onNumbers: (id: string) => void; onClose: () => void }) {
  const when = useWhen(), by = new Map(accounts.map((a) => [a.id, a]));
  return (
    <Dialog title={i.title} onClose={onClose} foot={<Button onClick={onClose}>Close</Button>}>
      <p className="dim">Posted {when.at(i.outs[0]!.at)}</p>
      <ul className={css.outs}>{i.outs.map((o) => { const a = by.get(o.accountId); return <li key={o.id}><span className={css.gname}>{a && <PlatformMark platform={a.platform} />}<b>{a?.name ?? "An account that was removed"}</b></span><Views of={o} onOpen={onNumbers} />{o.link && <ButtonLink small bare href={o.link} icon={ArrowUpRight} aria-label={`Open it on ${a?.name ?? "the platform"}`}>Open</ButtonLink>}</li>; })}</ul>
    </Dialog>
  );
}

/** Another day for a video that has no post yet. The time can stay open. */
export function PlanWindow({ video: v, onSave, onClose }: { video: VideoCard; onSave: (day: string, clock: string | null) => void; onClose: () => void }) {
  const [day, setDay] = useState(v.planDate), [clock, setClock] = useState(v.planTime), [why, setWhy] = useState<string | null>(null);
  return (
    <Dialog title="Move this video" onClose={onClose} onSubmit={() => (isDay(day) && day > "2020" ? onSave(day, clock) : setWhy("Pick a day."))} foot={<><Button onClick={onClose}>Close</Button><Button go submit>Move it</Button></>}>
      <div className={css.two}><Field label="Day"><DayInput value={day} onValue={(d) => { setDay(d); setWhy(null); }} data-first /></Field><Field label="Time, if you know it"><ClockInput value={clock} onValue={setClock} /></Field></div>
      {why && <Err>{why}</Err>}
    </Dialog>
  );
}

/** Opened by a phone message: /calendar?hand=<the account's part of the post>. */
export function HandWindow({ id, onClose }: { id: string; onClose: () => void }) {
  const q = useQ("post.get", { id }); if (q.data) return <ByHand key={id} post={q.data} targetId={id} onClose={onClose} />;
  return <Dialog title="Post by hand" onClose={onClose} foot={<Button onClick={onClose}>Close</Button>}>{q.error ? q.error.code === "gone" ? <Empty>This one was taken out. There is nothing to post.</Empty> : <Notice tone="bad" action={<Button small busy={q.isFetching} onClick={() => void q.refetch()}>Try again</Button>}>{saying(q.error)}</Notice> : <Wait />}</Dialog>;
}
