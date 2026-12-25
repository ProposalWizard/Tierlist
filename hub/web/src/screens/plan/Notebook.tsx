/** The notebook: pages and whiteboards that belong to no single video. Plans, lists and loose ideas live here. */
import { Archive, ArchiveRestore, Copy, Ellipsis, FileText, Shapes, SquarePen } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import type { Via } from "../../../../shared/types";
import { Answer, Button, copy, Dialog, Empty, Field, FilterBar, IconButton, Input, Menu, Pick, toast, useFilters, Who, type MenuItem } from "../../kit";
import { useAct, useQ, type ResultOf, type See } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { many } from "../../lib/words";
import css from "./plan.module.css";
import { useDraw } from "./Table";

type Note = ResultOf<"notebook.list">[number];
type Loose = "page" | "board";
/** `where`: "" is only what stands on its own, "inside" also what belongs to videos, "gone" is what was put away. */
const START = { q: "", what: "", where: "" }, NAMES: Record<Note["type"], string> = { page: "Page", board: "Whiteboard", script: "Script" };
const hrefOf = (n: Note) => (n.video && n.type !== "page" ? `/video/${n.video.id}?tab=${n.type}` : `/${n.type === "board" ? "board" : "page"}/${n.id}`);

/** `end` is the Table | Board | Notebook switch on a phone; on a computer it stands in the head of the page. */
export function Notebook({ end, first, onDrawn }: { end: ReactNode; first: number; onDrawn: (n: number) => void }) {
  const space = useSpace(), { may } = space, fl = useFilters(START), { f } = fl, inside = f.where === "inside", gone = f.where === "gone", [naming, setNaming] = useState<{ type: Loose; note?: Note; title?: string } | null>(null);
  const typed = f.q.trim(), [asked, setAsked] = useState(typed); useEffect(() => { const t = setTimeout(() => setAsked(typed), 200); return () => clearTimeout(t); }, [typed]);
  const q = useQ("notebook.list", { ...(asked ? { q: asked } : {}), ...(inside ? { inside } : {}), ...(gone ? { archived: true } : {}) }, { keep: true }), rows = useMemo(() => q.data?.filter((n) => !f.what || n.type === f.what), [q.data, f.what]), [n, more] = useDraw(first, onDrawn);

  const shelve = (see: See, a: { id: string; on?: boolean }) => see("notebook.list", (l, x) => (!!x.archived === (a.on ?? true) ? l : l.filter((r) => r.id !== a.id)));
  const { run: page } = useAct("doc.archive", { first: shelve }), { run: board } = useAct("board.archive", { first: shelve });
  const away = (note: Note, on: boolean) => { const run = note.type === "board" ? board : page; void run({ id: note.id, on }).then((r) => { if (r) toast(on ? `"${note.title}" is put away.` : `"${note.title}" is back.`, { label: "Undo", go: () => void run({ id: note.id, on: !on }) }); }); };
  const menu = (note: Note): MenuItem[] => [
    { label: "Rename", icon: SquarePen, onPick: () => setNaming({ type: note.type as Loose, note }) }, { label: "Copy its link", icon: Copy, onPick: () => void copy(`${location.origin}/${space.handle}${hrefOf(note)}`, "Link copied.") }, "line",
    { label: gone ? "Bring back" : "Put away", icon: gone ? ArchiveRestore : Archive, onPick: () => away(note, !gone) },
  ];
  const make = may.edit && <div className={css.make}><Button icon={FileText} onClick={() => setNaming({ type: "page" })}>New page</Button><Button icon={Shapes} onClick={() => setNaming({ type: "board" })}>New whiteboard</Button></div>;
  return (
    <>
      <FilterBar of={fl} search="Search the notebook" end={end || make} items={[
        { label: "Show", key: "what", show: <Pick aria-label="Show" empty="Everything" options={[{ value: "page", label: "Pages" }, ...(inside ? [{ value: "script", label: "Scripts" }] : []), { value: "board", label: "Whiteboards" }]} value={f.what} onValue={(v) => fl.set({ what: v ?? "" })} /> },
        { label: "From", key: "where", show: <Pick aria-label="From" empty="Notebook only" options={[{ value: "inside", label: "Inside videos too" }, { value: "gone", label: "Put away" }]} value={f.where} onValue={(v) => fl.set({ where: v ?? "", ...(v !== "inside" && f.what === "script" ? { what: "" } : {}) })} /> },
      ]} />
      {end && make}
      <Answer of={q.data ? { ...q, data: rows } as typeof q : q} lines={6}>{(l) => (l.length ? (
        <><ul className={css.notes} aria-label="Pages and whiteboards">{l.slice(0, n).map((r) => <NoteRow key={r.id} n={r} menu={may.edit && !r.video ? menu(r) : null} />)}</ul>{n < l.length && <div ref={more} key={n} className={css.rest} />}</>
      ) : asked || f.what ? (
        <Empty title={asked ? `Nothing matches "${asked}"` : "Nothing like that here"} action={<div className="row">{!f.where && <Button onClick={() => fl.set({ where: "inside" })}>Look inside videos too</Button>}<Button onClick={fl.clear}>Clear the filters</Button></div>}>{asked ? "Names and the words inside were searched." : "Take the filter off to see the rest."}</Empty>
      ) : gone ? <Empty title="Nothing has been put away" action={<Button onClick={fl.clear}>Back to the notebook</Button>}>What you put away can be brought back from here.</Empty>
        : <Empty title="The notebook is empty">Plans, lists and loose ideas that belong to no single video go here.</Empty>)}</Answer>
      {naming && <Naming {...naming} onClose={() => setNaming(null)} />}
    </>
  );
}

const MARK = { page: FileText, script: FileText, board: Shapes };
function NoteRow({ n, menu }: { n: Note; menu: MenuItem[] | null }) {
  const when = useWhen(), I = MARK[n.type], name = n.type === "script" && n.video ? n.video.title : n.title;
  const start = [n.video && `${NAMES[n.type]} of ${n.video.code}`, n.type === "board" && (n.things ? many(n.things, "thing") : "Nothing on it yet"), n.start || (n.type !== "board" && "Nothing written yet")].filter(Boolean).join(" · ");
  return (
    <li className={css.note}>
      <span className={css.sheet} title={NAMES[n.type]}><I role="img" aria-label={NAMES[n.type]} /></span>
      <div><Link href={hrefOf(n)} className={css.title}>{name}</Link><p>{start}</p></div>
      <span className={css.last}><Who id={n.by} label={useBy(n.by, n.via)} /><span title={when.at(n.at)}>{when.ago(n.at)}</span></span>
      {menu && <Menu end items={menu} button={(p) => <IconButton icon={Ellipsis} label={`More for ${name}`} {...p} />} />}
    </li>
  );
}
/** "Mikey's Claude" when a Claude wrote it for him. */
function useBy(id: string, via: Via): string | null { const { get } = usePeople(), p = get(id); return p && (via === "claude" || via === "bot") ? `${p.name}'s ${via === "claude" ? "Claude" : "bot"}` : null; }

/** Asks for a name: for something new, which then opens, or for one that is there already. */
function Naming({ type, note, title: start = "", onClose }: { type: Loose; note?: Note; title?: string; onClose: () => void }) {
  const [, go] = useLocation(), [title, setTitle] = useState(note?.title ?? start), [why, setWhy] = useState<string | null>(null), thing = type === "page" ? "page" : "whiteboard";
  const page = useAct("doc.save", { failed: setWhy }), board = useAct("board.create", { failed: setWhy }), again = useAct("board.rename", { failed: setWhy }), busy = page.busy || board.busy || again.busy;
  const save = async () => {
    const t = title.trim(); if (busy) return; if (!t) { setWhy("Give it a name."); return; } if (note && t === note.title) { onClose(); return; }
    const r = type === "page" ? await page.run(note ? { id: note.id, title: t } : { kind: "page", title: t }) : note ? await again.run({ id: note.id, title: t }) : await board.run({ title: t });
    if (!r) return; onClose(); if (!note) go(`/${type}/${r.id}`);
  };
  return (
    <Dialog title={note ? `Rename this ${thing}` : `New ${thing}`} onClose={onClose} onSubmit={() => void save()} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={busy}>{note ? "Save" : "Make it"}</Button></>}>
      <Field label="Name" error={why}><Input autoFocus value={title} onValue={(t) => { setTitle(t); setWhy(null); }} maxLength={120} enterKeyHint="done" /></Field>
    </Dialog>
  );
}
