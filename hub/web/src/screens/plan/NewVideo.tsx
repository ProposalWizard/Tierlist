/** The "New video" window. Opened from the plan, the swipe file ("Make ours"), the calendar ("Plan something") and the library. */
import { useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { KINDS, KIND_NAMES, STAGE_NAMES } from "../../../../shared/lists";
import { Button, ChoicePick, Dialog, Field, Input, KIND_ICON, PersonPick, Seg, TextBox } from "../../kit";
import { useQ, warm, type ArgsOf } from "../../lib/hub";
import { useMe, useSpace } from "../../lib/me";
import { cutText } from "../../lib/words";
import { useNew, WhenField } from "./bits";
import { alike } from "./order";
import css from "./plan.module.css";

/** What is already filled in: a day from the calendar, an example from the swipe file. */
export type Start = Partial<Pick<ArgsOf<"video.create">, "title" | "kind" | "hook" | "series" | "audience" | "who" | "planDate" | "planTime" | "note" | "swipeId" | "partOf">>;
export function NewVideo({ onClose, start = {}, onMade }: { onClose: () => void; start?: Start; /** Called with the new video. Without it the new video's page opens. */ onMade?: (v: { id: string; code: string; title: string }) => void }) {
  const space = useSpace(), { person } = useMe(), [, go] = useLocation(), box = useRef<HTMLInputElement>(null), [why, setWhy] = useState<string | null>(null), [last, setLast] = useState<{ id: string; code: string; title: string } | null>(null);
  const [f, setF] = useState({ title: start.title ?? "", kind: start.kind ?? "short", who: start.who === undefined ? person.id : start.who, hook: start.hook, series: start.series ?? null, audience: start.audience ?? null, planDate: start.planDate ?? null, planTime: start.planTime ?? null, note: start.note ?? null });
  const put = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p })), all = useQ("videos.list", {}).data ?? [], near = alike(f.title, all.filter((v) => v.id !== last?.id)), from = useQ("swipe.get", { id: start.swipeId ?? "" }, { on: !!start.swipeId }).data;
  // An example brings its own hook, until someone picks another.
  const hook = f.hook === undefined ? from?.hook ?? null : f.hook, make = useNew(setWhy);
  const save = async (more: boolean) => {
    const title = f.title.trim(); if (!title) { setWhy("Give it a title."); box.current?.focus(); return; } if (make.busy) return;
    const v = await make.run({ ...f, title, hook, ...(start.swipeId ? { swipeId: start.swipeId } : {}), ...(start.partOf && f.kind !== "long" ? { partOf: start.partOf } : {}) }); if (!v) return;
    if (more) { setLast(v); put({ title: "" }); box.current?.focus(); return; }
    onClose(); if (onMade) onMade(v); else { void warm(space.id, "video.get", { id: v.id }); go(`/video/${v.id}`); }
  };
  return (
    <Dialog title="New video" onClose={onClose} onSubmit={() => void save(false)} className={css.fresh} foot={<><Button onClick={() => void save(true)} disabled={make.busy}>Save and add another</Button><Button go submit busy={make.busy}>Save</Button></>}>
      {from && <p className="dim">From the example: {from.title}</p>}
      <Field label="Title" error={why}><Input ref={box} autoFocus value={f.title} onValue={(title) => { put({ title }); setWhy(null); }} maxLength={200} enterKeyHint="done" /></Field>
      <div role="status" className={css.near}>
        {f.title ? near.map((v) => <p key={v.id}>Nearly the same: <Link href={`/video/${v.id}`} onClick={onClose}>{v.code} {cutText(v.title, 60)}</Link>, {STAGE_NAMES[v.stage].toLowerCase()}</p>) : last && <p>Saved as <Link href={`/video/${last.id}`} onClick={onClose}>{last.code} {cutText(last.title, 60)}</Link></p>}
      </div>
      <Seg label="Format" value={f.kind} onValue={(kind) => put({ kind })} options={KINDS.map((k) => ({ value: k, label: KIND_NAMES[k], icon: KIND_ICON[k] }))} className={css.full} />
      <div className={css.two}>
        <Field label="Responsible"><PersonPick value={f.who} onValue={(who) => put({ who })} /></Field>
        <div><span className={css.lab}>Date</span><WhenField value={{ day: f.planDate, time: f.planTime }} onValue={(m) => put({ planDate: m.day, planTime: m.day ? m.time : null })} /></div>
        <Field label="Hook"><ChoicePick list="hook" value={hook} onValue={(x) => put({ hook: x })} /></Field>
        <Field label="Series"><ChoicePick list="series" value={f.series} onValue={(series) => put({ series })} /></Field>
        <Field label="Audience"><ChoicePick list="audience" value={f.audience} onValue={(audience) => put({ audience })} /></Field>
      </div>
      {start.note != null && <Field label="Note"><TextBox value={f.note ?? ""} onValue={(note) => put({ note })} maxLength={1000} /></Field>}
    </Dialog>
  );
}
