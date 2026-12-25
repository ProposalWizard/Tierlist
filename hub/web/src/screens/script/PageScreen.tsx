/** One page of writing: a plan, a list, loose ideas. It stands in the Notebook, or belongs to a video. */
import { Archive, ArchiveRestore, ChevronDown, Copy, Ellipsis, History } from "lucide-react";
import { lazy, Suspense, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Redirect, useParams } from "wouter";
import type { Doc } from "../../../../shared/types";
import { Answer, Back, Button, copy, Empty, IconButton, Menu, Notice, toast, Wait, Who } from "../../kit";
import { backTo } from "../../lib/back";
import { cache, useAct, useQ } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { Title } from "../video/Title";
import { PickOne } from "./PickOne";
import css from "./script.module.css";
import { Reading } from "./ScriptTab";
import { usePhone, Writer, type Pen } from "./Writer";
const Versions = lazy(() => import("./Versions").then((m) => ({ default: m.Versions })));

/** The Notebook as it was left, whatever the plan showed last. */
const notebook = () => { const to = backTo("/plan"); return /[?&]view=notebook\b/.test(to) ? to : "/plan?view=notebook"; };
export default function PageScreen() {
  const { id = "" } = useParams<{ id: string }>(), q = useQ("doc.get", { id });
  if (q.error && !q.data) return <><Back href={notebook()} label="Notebook" />{q.error.code === "gone" ? <Empty title="This page is gone">It may have been taken off the hub.</Empty> : <Answer of={q}>{() => null}</Answer>}</>;
  return <Answer of={q} wait={<Wait lines={8} />}>{(d) => (!d ? null : d.kind === "script" && d.videoId ? <Redirect to={`/video/${d.videoId}?tab=script`} replace /> : <One key={d.id} d={d} />)}</Answer>;
}
function One({ d }: { d: Doc }) {
  const space = useSpace(), { may } = space, when = useWhen(), people = usePeople(), pen = useRef<Pen | null>(null), [old, setOld] = useState(false), [slot, setSlot] = useState<HTMLElement | null>(null), phone = usePhone(), [picking, setPicking] = useState(false); useTitle(d.title);
  const video = useQ("videos.list", {}, { on: !!d.videoId }).data?.find((v) => v.id === d.videoId), put = (x: Doc) => cache.setQueryData([space.id, "doc.get", { id: d.id }], x);
  const name = useAct("doc.save", { first: (see, a) => see("doc.get", (o) => (o && o.id === a.id && a.title ? { ...o, title: a.title } : o)) }), belong = useAct("doc.belong", { done: put }), shelf = useAct("doc.archive", { first: (see, a) => see("doc.get", (o) => (o && o.id === a.id ? { ...o, archivedAt: a.on === false ? null : Date.now() } : o)) });
  const away = async (on: boolean) => { await pen.current?.save(); if (await shelf.run({ id: d.id, on })) toast(on ? "The page is put away." : "The page is back.", { label: "Undo", go: () => void shelf.run({ id: d.id, on: !on }) }); };
  return (
    <div className={css.lone}>
      <Back {...(d.videoId ? { href: `/video/${d.videoId}?tab=script`, label: video?.code ?? "Video" } : { href: notebook(), label: "Notebook" })} />
      <header className={css.top}>
        <Title value={d.title} label="Title of this page" readOnly={!may.edit} max={120} save={(title) => name.run({ id: d.id, title })} />
        <Menu end button={(p) => <IconButton icon={Ellipsis} label="More for this page" {...p} />} items={[
          { label: "Copy link", icon: Copy, onPick: () => void copy(`${location.origin}/${space.handle}/page/${d.id}`, "Link copied.") }, { label: "Older versions", icon: History, onPick: () => void (pen.current?.save() ?? Promise.resolve()).then(() => setOld(true)) },
          may.edit && "line", may.edit && { label: d.archivedAt ? "Bring back" : "Put away", icon: d.archivedAt ? ArchiveRestore : Archive, onPick: () => void away(!d.archivedAt) },
        ]} />
      </header>
      <p className={css.about}>
        <span>Belongs to</span>{may.edit ? <button type="button" onClick={() => setPicking(true)} disabled={belong.busy}><b>{d.videoId ? (video ? `${video.code} ${video.title}` : "A video") : "The notebook"}</b><ChevronDown aria-hidden /></button> : <b>{d.videoId ? (video ? `${video.code} ${video.title}` : "A video") : "The notebook"}</b>}
        <span className={css.lastly}><Who id={d.changedBy} label={d.changedLabel ?? (d.changedVia === "claude" ? `${people.name(d.changedBy)}'s Claude` : null)} /><span title={when.at(d.changedAt)}>{when.ago(d.changedAt)}</span></span>
        {phone && may.edit && <span className={css.slotted} ref={setSlot} />}
      </p>
      {d.archivedAt && <div className={css.gone}><Notice action={may.edit && <Button small onClick={() => void away(false)}>Bring it back</Button>}>This page was put away.</Notice></div>}
      {may.edit ? <Writer key={d.id} has={d} of={{ id: d.id }} label={d.title} side={(p, status) => { pen.current = p; return phone ? slot && createPortal(status, slot) : status; }} /> : <Reading doc={d} />}
      {old && <Suspense><Versions doc={d} title={`Versions of "${d.title}"`} onClose={() => setOld(false)} /></Suspense>}
      {picking && <PickOne what="video" title="Which video does it belong to?" none="None, keep it in the notebook" now={d.videoId} onClose={() => setPicking(false)} onPick={(p) => void belong.run({ id: d.id, videoId: p?.id ?? null })} />}
    </div>
  );
}
