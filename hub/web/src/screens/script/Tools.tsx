/** The editor's tools: the row of buttons, the "Add…" list, the same list behind "/", and links. */
import { getMarkRange, useEditorState, type Editor } from "@tiptap/react";
import { addColumnAfter, addColumnBefore, addRowAfter, addRowBefore, deleteColumn, deleteRow, deleteTable, isInTable } from "@tiptap/pm/tables";
import type { Command } from "@tiptap/pm/state";
import { Bold, Bookmark, Clapperboard, ExternalLink, FileText, Heading, Heading2, Heading3, ImagePlus, Italic, Link as LinkIcon, List, ListChecks, ListOrdered, Minus, Pencil, Plus, Quote, Redo2, Shapes, Table, Undo2, Unlink, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type RefObject } from "react";
import { Link, useLocation } from "wouter";
import { addressesIn, isWeb } from "../../../../shared/markdown";
import { readAddress } from "../../../../shared/page";
import { Button, cx, Dialog, Field, IconButton, Input, Menu, type MenuItem } from "../../kit";
import { PLACED_NAMES, placeOf } from "../../kit/md";
import { addressesOf, closeSlash, slashOf, type Desk } from "./extras";
import { putTable } from "./moves";
import { mayLink } from "./schema";
import css from "./script.module.css";

/** Something that can be added. `pick`: a window opens to choose which one. */
export interface Thing { key: string; label: string; icon: LucideIcon; /** Other words it is found by. */ also?: string; pick?: "swipe" | "video" | "board" | "page" | "picture"; go?: (e: Editor) => void }
const chain = (f: (c: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) => (e: Editor) => void f(e.chain().focus()).run();
const heading = (level: number) => chain((c) => c.toggleNode("heading", "paragraph", { level }));
const PUT: Thing[] = [
  { key: "swipe", label: "Example from the swipe file", icon: Bookmark, also: "tiktok reel short", pick: "swipe" }, { key: "picture", label: "Picture", icon: ImagePlus, also: "photo image upload file", pick: "picture" },
  { key: "video", label: "One of our videos", icon: Clapperboard, pick: "video" }, { key: "board", label: "Whiteboard", icon: Shapes, pick: "board" }, { key: "page", label: "Page", icon: FileText, also: "link note", pick: "page" },
  { key: "table", label: "Table", icon: Table, also: "grid", go: (e) => { e.view.dispatch(putTable(e.state.tr)); e.view.focus(); } }, { key: "line", label: "Line", icon: Minus, also: "divider", go: chain((c) => c.setHorizontalRule()) },
];
const WRITE: Thing[] = [
  { key: "h2", label: "Heading", icon: Heading2, also: "title big", go: heading(2) }, { key: "h3", label: "Small heading", icon: Heading3, also: "title", go: heading(3) }, { key: "ul", label: "List", icon: List, also: "bullets dots points", go: chain((c) => c.toggleBulletList()) },
  { key: "ol", label: "Numbered list", icon: ListOrdered, also: "1 2 3 steps", go: chain((c) => c.toggleOrderedList()) }, { key: "todo", label: "Tick list", icon: ListChecks, also: "todo check boxes tasks", go: chain((c) => c.toggleTaskList()) }, { key: "quote", label: "Quote", icon: Quote, go: chain((c) => c.toggleBlockquote()) },
];
export const THINGS = [...PUT, ...WRITE];
/** The things that fit what was typed: every word of it is the start of one of theirs. */
export function found(words: string): Thing[] { const w = words.toLowerCase().split(" ").filter(Boolean); return THINGS.filter((t) => { const all = `${t.label} ${t.also ?? ""}`.toLowerCase().split(" "); return w.every((x) => all.some((y) => y.startsWith(x))); }); }

/** The editor keeps the cursor (and a phone its keyboard) when a button is pressed. */
const stay = { onMouseDown: (e: MouseEvent) => e.preventDefault() };

/* ------------------------------------------------ the row of buttons */
export function Tools({ editor, phone, onStart, onLink, onThing, onAdd }: { editor: Editor; phone: boolean; /** Before the first tool does anything. */ onStart?: () => void; onLink: () => void; onThing: (t: Thing) => void; /** On a phone the list is a page of its own. */ onAdd: () => void }) {
  const s = useEditorState({ editor, selector: ({ editor: e }) => { const is = (w: string) => e.isFocused && e.isActive(w); return { h: is("heading"), b: is("bold"), i: is("italic"), ul: is("bulletList"), todo: is("taskList"), q: is("blockquote"), a: is("link"), table: e.isFocused && isInTable(e.state), undo: e.can().undo(), redo: e.can().redo() }; } });
  const b = (icon: LucideIcon, label: string, on: boolean, go: (e: Editor) => void) => <IconButton small icon={icon} label={label} on={on} onClick={() => go(editor)} {...stay} />;
  const cmd = (c: Command) => () => { c(editor.state, editor.view.dispatch); editor.view.focus(); };
  const table: MenuItem[] = [{ label: "Row above", onPick: cmd(addRowBefore) }, { label: "Row below", onPick: cmd(addRowAfter) }, { label: "Column to the left", onPick: cmd(addColumnBefore) }, { label: "Column to the right", onPick: cmd(addColumnAfter) }, "line", { label: "Take out this row", onPick: cmd(deleteRow) }, { label: "Take out this column", onPick: cmd(deleteColumn) }, { label: "Take out the table", danger: true, onPick: cmd(deleteTable) }];
  const things: MenuItem[] = [{ heading: "Put in" }, ...PUT.map((t): MenuItem => ({ label: t.label, icon: t.icon, onPick: () => onThing(t) })), "line", { heading: "Write" }, ...WRITE.map((t): MenuItem => ({ label: t.label, icon: t.icon, onPick: () => onThing(t) }))];
  return (
    <div className={css.tools} role="toolbar" aria-label="Writing tools" onPointerDownCapture={onStart} onKeyDownCapture={onStart}>
      <div className={css.slide}>
        {phone && s.undo && b(Undo2, "Undo", false, chain((c) => c.undo()))}
        {b(Heading, "Heading", s.h, heading(2))}{b(Bold, "Bold", s.b, chain((c) => c.toggleBold()))}{b(Italic, "Italic", s.i, chain((c) => c.toggleItalic()))}
        {b(List, "List", s.ul, chain((c) => c.toggleBulletList()))}{b(ListChecks, "Tick list", s.todo, chain((c) => c.toggleTaskList()))}{b(Quote, "Quote", s.q, chain((c) => c.toggleBlockquote()))}{b(LinkIcon, "Link", s.a, onLink)}
        {phone && s.redo && b(Redo2, "Redo", false, chain((c) => c.redo()))}
        {s.table && <Menu items={table} button={(p) => <Button small bare icon={Table} {...p}>Table</Button>} />}
      </div>
      {phone ? <Button small icon={Plus} onClick={onAdd} {...stay}>Add…</Button> : <Menu items={things} button={(p) => <Button small bare icon={Plus} {...p}>Add…</Button>} />}
    </div>
  );
}
/** Everything that can be added, as a page of its own on a phone. */
export function AddPage({ onThing, onClose }: { onThing: (t: Thing) => void; onClose: () => void }) {
  const part = (name: string, l: Thing[]) => <section><h3>{name}</h3><ul className={css.list}>{l.map((t) => <li key={t.key}><button type="button" onClick={() => { onClose(); onThing(t); }}><t.icon aria-hidden />{t.label}</button></li>)}</ul></section>;
  return <Dialog wide title="Add" onClose={onClose}>{part("Put in", PUT)}{part("Write", WRITE)}</Dialog>;
}

/* ------------------------------------------------ the list behind "/" */
export function SlashList({ editor, desk, box, phone, onThing }: { editor: Editor; desk: Desk; box: RefObject<HTMLElement | null>; phone: boolean; onThing: (t: Thing) => void }) {
  const s = useEditorState({ editor, selector: ({ editor: e }) => slashOf(e.state) }), items = useMemo(() => (s ? found(s.words) : []), [s]), [on, setOn] = useState(0), at = Math.min(on, items.length - 1), ref = useRef<HTMLUListElement>(null), open = items.length > 0;
  useEffect(() => setOn(0), [s?.words, open]);
  const pick = (t: Thing) => { const x = slashOf(editor.state); if (x) editor.view.dispatch(editor.state.tr.delete(x.at, editor.state.selection.from)); onThing(t); };
  desk.list = open ? (key) => { if (key === "ArrowDown" || key === "ArrowUp") setOn((at + (key === "ArrowDown" ? 1 : -1) + items.length) % items.length); else if (key === "Enter" || key === "Tab") pick(items[at]!); else if (key === "Escape") closeSlash(editor); else return false; return true; } : null;
  useEffect(() => () => { desk.list = null; }, [desk]);
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !s) return; if (phone) { const over = editor.view.coordsAtPos(s.at).bottom + 14 - el.getBoundingClientRect().top; if (over > 0) scrollBy({ top: over }); return; } const c = editor.view.coordsAtPos(s.at), b = box.current!.getBoundingClientRect(), h = el.offsetHeight, below = c.bottom + 6 + h < innerHeight - 8 || c.top < h + 60;
    el.style.left = `${Math.max(0, Math.min(b.width - el.offsetWidth, c.left - b.left - 6))}px`; el.style.top = `${below ? c.bottom - b.top + 6 : c.top - b.top - h - 6}px`;
  }, [s, items.length, phone, editor, box]);
  useLayoutEffect(() => { ref.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }); }, [at]);
  if (!open) return null;
  return <ul ref={ref} className={cx(css.list, css.slash)} role="listbox" aria-label="Add">{items.map((t, i) => <li key={t.key} role="option" aria-selected={i === at}><button type="button" tabIndex={-1} {...stay} onPointerMove={() => setOn(i)} onClick={() => pick(t)}><t.icon aria-hidden />{t.label}</button></li>)}</ul>;
}

/* ------------------------------------------------ links */
/** What somebody typed as an address, made whole: "bbc.co.uk" is https://bbc.co.uk. Null when it isn't one. */
export function wholeAddress(s: string): string | null {
  const t = s.trim(); if (!t || /\s/.test(t)) return null; if (/^[^@/:]+@[^@/:]+\.[a-z]{2,}$/i.test(t)) return `mailto:${t}`; const h = /^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[\w.-]+:\d/.test(t) ? t : `https://${t}`;
  try { const u = new URL(h); return isWeb(h) && (/^mailto:/i.test(h) || u.hostname.includes(".") || u.hostname === "localhost") ? h : null; } catch { return null; }
}
interface LinkAt { from: number; to: number; href: string; /** A plain address, not a link somebody made. */ bare: boolean }
/** The link the cursor is in. */
function linkAt(e: Editor): LinkAt | null {
  const { $from, empty } = e.state.selection; if (!$from.parent.isTextblock) return null; const start = $from.start(), off = $from.parentOffset;
  if (empty) { const a = addressesOf($from.parent).find((x) => x.from <= off && off <= x.to); if (a) return { from: start + a.from, to: start + a.to, href: a.href, bare: true }; }
  const type = e.schema.marks.link!, r = getMarkRange($from, type), m = r && type.isInSet(e.state.doc.nodeAt(r.from)?.marks ?? []); return m ? { ...r, href: String(m.attrs.href), bare: false } : null;
}
/** Asks for the address, and for the words when none were picked. */
export function LinkBox({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [was] = useState(() => { const l = linkAt(editor), s = editor.state.selection; return l && !l.bare ? { ...l, words: "" } : { from: s.from, to: s.to, href: l?.href ?? "", bare: false, words: null as string | null }; }), fresh = was.words === null, none = fresh && was.from === was.to;
  const [href, setHref] = useState(was.href), [words, setWords] = useState(""), [why, setWhy] = useState<string | null>(null);
  const save = () => {
    const to = readAddress(href) ? href : wholeAddress(href); if (!to) { setWhy(href.trim() ? "That isn't a web address." : "Paste or type the address."); return; }
    const { state, view } = editor, mark = state.schema.marks.link!.create({ href: to }), tr = state.tr; if (none) { const text = words.trim() || href.trim(); tr.insertText(text, was.from); if (words.trim() || !addressesIn(text).length) tr.addMark(was.from, was.from + text.length, mark); } else tr.removeMark(was.from, was.to, state.schema.marks.link!).addMark(was.from, was.to, mark);
    onClose(); view.dispatch(tr); setTimeout(() => view.focus());
  };
  return (
    <Dialog title="Link" onClose={onClose} onSubmit={save} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit>Save</Button></>}>
      <Field label="Address" error={why}><Input value={href} onValue={(v) => { setHref(v); setWhy(null); }} data-first autoFocus inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="https://" /></Field>
      {none && <Field label="Words to show"><Input value={words} onValue={setWords} placeholder="The address itself" /></Field>}
    </Dialog>
  );
}
/** Beside a link the cursor is in: where it goes, change it, take it out. */
export function LinkBar({ editor, box, onChange }: { editor: Editor; box: RefObject<HTMLElement | null>; onChange: () => void }) {
  const l = useEditorState({ editor, selector: ({ editor: e }) => (e.isFocused && e.state.selection.empty ? linkAt(e) : null) }), ref = useRef<HTMLDivElement>(null), [, go] = useLocation(), to = l && readAddress(l.href);
  useLayoutEffect(() => { const el = ref.current; if (!el || !l) return; const c = editor.view.coordsAtPos(l.from), e = editor.view.coordsAtPos(l.to), b = box.current!.getBoundingClientRect(); el.style.left = `${Math.max(0, Math.min(b.width - el.offsetWidth, (e.top > c.bottom ? b.left + 16 : c.left) - b.left - 8))}px`; el.style.top = `${e.bottom - b.top + 6}px`; }, [l, editor, box]);
  if (!l) return null; const place = to && placeOf(to.what, to.id), says = to ? PLACED_NAMES[to.what] : l.href.replace(/^(https?:\/\/(www\.)?|mailto:)/, "").replace(/\/$/, "");
  return (
    <div ref={ref} className={css.linkbar} {...stay}>
      {place ? <Link href={place} onClick={(e) => { e.preventDefault(); go(place); }}><span>{says}</span></Link> : mayLink(l.href) ? <a href={l.href} target="_blank" rel="noreferrer nofollow"><span>{says}</span><ExternalLink aria-hidden /></a> : <span className={css.dead}>{says}</span>}
      {!l.bare && !to && <IconButton small icon={Pencil} label="Change the link" onClick={onChange} />}
      {!l.bare && <IconButton small icon={Unlink} label="Take the link off" onClick={() => { editor.view.dispatch(editor.state.tr.removeMark(l.from, l.to, editor.schema.marks.link!)); editor.view.focus(); }} />}
    </div>
  );
}
