/** The notes: when, who, what, answers, and a tick when it is done. Pressing one takes the picture to its moment. */
import { Check as Tick, ChevronDown, ClipboardCopy, Clock, CornerDownRight, Ellipsis, History, Link2, ListChecks, MapPin, PenLine, Trash2 } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fixList, momentWords, readDrawing } from "../../../../shared/notes";
import { clip } from "../../../../shared/time";
import type { Note } from "../../../../shared/types";
import { Button, copy, cx, ForClaude, IconButton, Menu, Seg, sure, TextBox, toast, Wait, Who } from "../../kit";
import { useAct, type See } from "../../lib/hub";
import { useMe, usePeople, useSpace, useWhen } from "../../lib/me";
import { many } from "../../lib/words";
import css from "./review.module.css";
import { draftOf, setDraft, useDraft, useRoom, type NoteRow } from "./room";

type Show = "open" | "done" | "all";
const tickAll = (see: See, ids: readonly string[], done: boolean, me: string) => { const has = new Set(ids); see("notes.list", (l) => l.map((n) => (has.has(n.id) && !!n.doneAt !== done ? { ...n, doneAt: done ? Date.now() : null, doneBy: done ? me : null } : n))); };

export function Notes() {
  const room = useRoom(), { notes, version, video, still } = room, { may } = useSpace(), me = useMe(), people = usePeople(), [show, setShow] = useState<Show>("open"), [held, setHeld] = useState<ReadonlySet<string>>(new Set()), [older, setOlder] = useState<ReadonlyMap<number, boolean>>(new Map()), list = useRef<HTMLDivElement>(null);
  const hold = useCallback((id: string, on: boolean) => setHeld((s) => { if (s.has(id) === on) return s; const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; }), []);
  const done = useAct("note.done", { first: (see, a) => tickAll(see, a.ids, a.done !== false, me.person.id) }), run = done.run;
  // A note you tick off stays where it is for a moment, so a wrong press is put right by pressing it again.
  const tick = useCallback((ids: string[], on: boolean) => { if (on && ids.length === 1) { hold(ids[0]!, true); setTimeout(() => hold(ids[0]!, false), 4500); } void run({ ids, done: on }).then((r) => { if (r && on && ids.length > 1) toast(`${ids.length} notes ticked off.`, { label: "Undo", go: () => void run({ ids, done: false }) }); }); }, [run, hold]);
  const fits = (n: NoteRow) => held.has(n.id) || (show === "all" ? true : show === "open" ? !n.doneAt : !!n.doneAt), all = notes ?? [], here = all.filter((n) => n.versionId === version.id), open = here.filter((n) => !n.doneAt), shown = here.filter(fits);
  const before = useMemo(() => [...new Set(all.filter((n) => n.version < version.n).map((n) => n.version))].map((v) => ({ v, notes: all.filter((n) => n.version === v) })), [all, version.n]).map((g) => ({ ...g, notes: g.notes.filter(fits) })).filter((g) => g.notes.length);
  // A note picked on the picture, or by its web address, is always in sight.
  const id = room.picked?.id; useEffect(() => { if (!id) return; const n = all.find((x) => x.id === id); if (n && !fits(n)) setShow("all"); if (n && n.version < version.n) setOlder((s) => new Map(s).set(n.version, true)); const t = setTimeout(() => list.current?.querySelector(`[data-note="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" }), 30); return () => clearTimeout(t); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const text = () => fixList(open, people.name, still), nothing = !shown.length && !before.length, unfolded = (v: number) => (older.has(v) ? older.get(v)! : !shown.length && v === before[0]?.v);
  return (
    <section className={css.notes} aria-label="Notes">
      {all.length > 0 && <div className={css.nhead}>
        <Seg label="Which notes" value={show} onValue={setShow} className={css.seg} options={[{ value: "open", label: open.length ? `Open ${open.length}` : "Open" }, { value: "done", label: "Done" }, { value: "all", label: "All" }]} />
        <span className={css.nend}>
          {may.edit && open.length > 0 && <ForClaude small kind="notes" video={video} job={`Fix what the open notes on version ${version.n} ask for. Then upload the new version with a line about what changed, and tick off each note you fixed.`} more={() => `The open notes:\n${text()}`} />}
          {open.length > 0 && <Menu end items={[{ label: "Copy the fix list", note: "Times and words of the open notes", icon: ClipboardCopy, onPick: () => void copy(`${video.code} ${video.title}, version ${version.n}\n${text()}`, `${many(open.length, "note")} copied.`) }, may.edit && { label: "Tick all of them off", icon: ListChecks, onPick: () => void sure({ title: `Tick off ${many(open.length, "note")}?`, yes: "Tick them off" }).then((y) => { if (y) tick(open.map((n) => n.id), true); }) }]} button={(p) => <Button small bare icon={Ellipsis} className={css.dots} aria-label="More for these notes" title="More" {...p} />} />}
        </span>
      </div>}
      <div ref={list} className={css.list}>
        {!notes ? <Wait lines={3} /> : nothing ? <p className={css.none}>{here.length ? (show === "open" ? "All done. Nothing left to fix here." : "Nothing is ticked off yet.") : still ? "No notes yet." : "No notes yet. Stop where something should change, and write it down."}</p> : <ul>{shown.map((n) => <Item key={n.id} n={n} on={id === n.id} still={still} hold={hold} tick={tick} />)}</ul>}
        {before.map((g) => <div key={g.v} className={css.older}><button type="button" aria-expanded={unfolded(g.v)} onClick={(e) => { const o = unfolded(g.v), box = e.currentTarget.parentElement; setOlder((s) => new Map(s).set(g.v, !o)); if (!o) requestAnimationFrame(() => box?.scrollIntoView({ block: box.offsetHeight > (list.current?.offsetHeight ?? 0) ? "start" : "nearest" })); }}><ChevronDown aria-hidden />{show === "open" ? many(g.notes.filter((n) => !n.doneAt).length, "open note") : many(g.notes.length, "note")} from version {g.v}</button>{unfolded(g.v) && <ul>{g.notes.map((n) => <Item key={n.id} n={n} on={id === n.id} still={still} hold={hold} tick={tick} />)}</ul>}</div>)}
      </div>
    </section>
  );
}

const Item = memo(function Item({ n, on, still, hold, tick }: { n: NoteRow; on: boolean; still: boolean; hold: (id: string, on: boolean) => void; tick: (ids: string[], on: boolean) => void }) {
  const room = useRoom(), { may } = useSpace(), me = useMe(), people = usePeople(), when = useWhen(), [doing, setDoing] = useState<string | null>(null), /* An "answer", other words for the note ("edit"), or for one of its answers (its id). */ box = doing === "answer" || doing === "edit" || n.answers.some((a) => a.id === doing) ? doing : null, [text, setText] = useState(""), /* Where the film stood when the menu opened. */ [now, setNow] = useState(0), fresh = n.id.startsWith("new-"), mine = n.by === me.person.id && n.via === "site", marked = n.x !== null || n.drawing !== null, old = n.versionId !== room.version.id;
  const open = (b: string | null, t = "") => { setDoing(b); setText(t); hold(n.id, b !== null); }, changing = useDraft(room.video.id).of === n.id;
  /** Your own note goes back into the box it was written in: words, moment, stretch and drawing. A note on an older version only has its words changed. */
  const change = () => {
    if (old) { open("edit", n.text); return; }
    const d = draftOf(room.video.id), was = d.of ? d.was : d.text || d.shapes.length || d.x !== null ? d : undefined;
    setDraft(room.video.id, { of: n.id, at: n.atS, was, text: n.text, whole: !still && n.atS === null, x: n.x, y: n.y, shapes: readDrawing(n.drawing)?.shapes ?? [] });
    room.pick(null); room.deck.pause(); if (n.atS !== null) room.deck.to(n.atS); room.deck.part(n.atS !== null && n.toS !== null ? [n.atS, n.toS] : null); room.start();
  };
  const answer = useAct("note.add", { first: (see, a) => see("notes.list", (l) => l.map((x) => (x.id === n.id ? { ...x, doneAt: null, doneBy: null, answers: [...x.answers, { id: `new-${Date.now()}`, videoId: n.videoId, versionId: n.versionId, atS: null, toS: null, x: null, y: null, drawing: null, page: null, text: a.text, by: me.person.id, via: "site", label: null, at: Date.now(), doneBy: null, doneAt: null, parentId: n.id } satisfies Note] } : x))) });
  const edit = useAct("note.edit", { first: (see, a) => see("notes.list", (l) => l.map((x) => (x.id === a.id ? { ...x, ...(a.text !== undefined ? { text: a.text } : {}), ...(a.atS !== undefined ? { atS: a.atS, toS: a.toS ?? null } : {}) } : x.answers.some((y) => y.id === a.id) ? { ...x, answers: x.answers.map((y) => (y.id === a.id ? { ...y, text: a.text ?? y.text } : y)) } : x))) });
  const guest = n.by === "guest", hide = useAct("note.hide", { says: n.hiddenAt ? "It shows on the link again." : "Hidden from the link." });
  const remove = useAct("note.remove", { first: (see, a) => see("notes.list", (l) => l.filter((x) => x.id !== a.id).map((x) => ({ ...x, answers: x.answers.filter((y) => y.id !== a.id) }))) });
  const save = async () => { const t = text.trim(), b = box; if (!t || !b) return; open(null); const r = b === "answer" ? await answer.run({ videoId: n.videoId, parentId: n.id, text: t }) : await edit.run({ id: b === "edit" ? n.id : b, text: t }); if (!r) open(b, t); };
  const drop = (id: string, what: string) => void sure({ title: `Remove ${what}?`, text: what === "this note" && n.answers.length ? `${many(n.answers.length, "answer")} will go with it.` : undefined, yes: "Remove it", danger: true }).then((y) => { if (y) { if (on) room.pick(null); void remove.run({ id }); } });
  const go = () => room.pick(on ? null : n, { stay: false });
  return (
    <li data-note={n.id} className={cx(css.item, (on || changing) && css.now2, !!n.doneAt && css.finished)}>
      {may.edit && <button type="button" className={css.tick} role="checkbox" aria-checked={!!n.doneAt} aria-label={n.doneAt ? "Open it again" : "Tick it off"} title={n.doneAt ? "Open it again" : "Tick it off"} disabled={fresh} onClick={() => tick([n.id], !n.doneAt)}><Tick aria-hidden /></button>}
      <div className={css.body}>
        <div className={css.meta}>
          <button type="button" className={cx(css.at, "nums")} aria-pressed={on} onClick={go} title={still ? "Show it" : "Go to this moment"}>{momentWords(n, still)}{marked && <MapPin aria-label="Marked on the picture" />}</button>
          <Who id={n.by} label={n.label} /><span className="dim">{fresh ? "sending" : when.ago(n.at)}</span>
        </div>
        {box === "edit" ? <Small text={text} onText={setText} label="Change the note" yes="Save" onSave={() => void save()} onStop={() => open(null)} /> : <p className={css.words} onClick={go}>{n.text}</p>}
        {n.hiddenAt ? <p className={css.doneby}>Hidden from the link</p> : null}
        {n.doneAt && !n.hiddenAt && <p className={css.doneby}>Done by {people.name(n.doneBy)}, {when.at(n.doneAt)}</p>}
        {n.answers.map((a) => <div key={a.id} className={css.answer}><div className={css.meta}><CornerDownRight aria-hidden /><Who id={a.by} label={a.label} /><span className="dim">{a.id.startsWith("new-") ? "sending" : when.ago(a.at)}</span>{(a.by === me.person.id || may.own) && !a.id.startsWith("new-") && <Menu end items={[a.by === me.person.id && a.via === "site" && { label: "Change the words", icon: PenLine, onPick: () => open(a.id, a.text) }, { label: "Remove this answer", icon: Trash2, danger: true, onPick: () => drop(a.id, "this answer") }]} button={(p) => <IconButton small icon={Ellipsis} className={css.more} label="More for this answer" {...p} />} />}</div>
          {box === a.id ? <Small text={text} onText={setText} label="Change the answer" yes="Save" onSave={() => void save()} onStop={() => open(null)} /> : <p className={css.words}>{a.text}</p>}</div>)}
        {box === "answer" ? <Small text={text} onText={setText} label="Your answer" yes="Answer" onSave={() => void save()} onStop={() => open(null)} /> : box === null && !fresh && (
          <div className={css.acts}>
            <Button text small onClick={() => open("answer")}>Answer</Button>
            {mine && <Button text small icon={PenLine} onClick={change}>Edit</Button>}
            {guest && may.edit && <Button text small icon={PenLine} onClick={() => open("edit", n.text)}>Edit</Button>}
            {guest && may.edit && <Button text small onClick={() => void hide.run({ id: n.id, hidden: !n.hiddenAt })}>{n.hiddenAt ? "Show on the link" : "Hide"}</Button>}
            {old && <Button text small icon={History} onClick={() => { room.open(n.versionId); }}>See version {n.version}</Button>}
            <Menu end items={[mine && !still && !old && { label: `Move it to ${clip(now, true)}`, icon: Clock, onPick: () => void edit.run({ id: n.id, atS: Math.round(now * 1000) / 1000, toS: null }) }, { label: "Copy a link to this note", icon: Link2, onPick: () => void copy(room.link({ n: n.id }), "Link copied.") }, { label: "Copy the words", icon: ClipboardCopy, onPick: () => void copy(n.text, "Copied.") }, (mine || may.own || n.by === me.person.id) && "line", (mine || may.own || n.by === me.person.id) && { label: "Remove this note", icon: Trash2, danger: true, onPick: () => drop(n.id, "this note") }]} button={(p) => <Button small bare icon={Ellipsis} className={css.dots} aria-label="More for this note" title="More" {...p} onClick={() => { setNow(room.deck.time); p.onClick(); }} />} />
          </div>
        )}
      </div>
    </li>
  );
});
function Small({ text, onText, label, yes, onSave, onStop }: { text: string; onText: (t: string) => void; label: string; yes: string; onSave: () => void; onStop: () => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const b = box.current!; b.focus({ preventScroll: true }); b.setSelectionRange(b.value.length, b.value.length);
    // All of it stays in sight, the button too, also when a phone's keyboard comes up.
    const view = window.visualViewport, see = () => { if (view && view.scale > 1.01) return; b.form!.scrollIntoView({ block: "nearest" }); const over = b.form!.getBoundingClientRect().bottom + 10 - (view ? view.offsetTop + view.height : innerHeight); if (over > 0) scrollBy(0, over); };
    see(); view?.addEventListener("resize", see); return () => view?.removeEventListener("resize", see);
  }, []);
  return <form className={css.small} onSubmit={(e) => { e.preventDefault(); onSave(); }}><TextBox ref={box} rows={2} aria-label={label} placeholder={label} value={text} maxLength={4000} onValue={onText} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(hover: hover)").matches && !e.nativeEvent.isComposing) { e.preventDefault(); onSave(); } if (e.key === "Escape") { e.stopPropagation(); onStop(); } }} /><div className="row"><Button small go submit disabled={!text.trim()}>{yes}</Button><Button small bare onClick={onStop}>Cancel</Button></div></form>;
}
