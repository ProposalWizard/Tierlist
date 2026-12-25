/** The one toolbar, at the bottom. On a phone it changes with what you are doing. */
import { ALargeSmall, BringToFront, Check, Clapperboard, ClipboardPaste, CloudOff, Copy, CopyPlus, Ellipsis, Film, Hand, Image, Link2, Maximize2, Minimize2, Minus, MoveUpRight, Pencil, Play, Plus, Redo2, Scan, SendToBack, Square, SquareDashedMousePointer, SquarePen, SquareStack, StickyNote, Trash2, Type, Undo2, X, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { NOTE_COLOURS, type NoteColour } from "../../../../shared/board";
import { cx, Menu, type MenuItem } from "../../kit";
import css from "./board.module.css";
import { FIELD, isLine, type Desk } from "./desk";
import type { Thing } from "./store";
import { useDesk, useOf } from "./things";

export type Ask = "example" | "ours" | "link";
export interface StripProps { phone: boolean; full: boolean; /** Not given: there is nothing to make bigger. */ onFull?: () => void; onFiles: () => void; onAsk: (what: Ask) => void; /** For Claude, on a video's page. Without its words when there is no room. */ claude?: (short: boolean) => ReactNode; claudeItems?: MenuItem[] }
const COLOUR: Record<NoteColour, string> = { yellow: "Yellow", green: "Green", blue: "Blue", pink: "Pink", orange: "Orange", grey: "Grey" }, THICK = [["Thin", 4], ["Middle", 8], ["Thick", 16]] as const;
/** How much room the parts take, in pixels. So nothing is pushed off the end, and the words under the tools don't come and go when you pick something. */
const TAKES = { ends: 24, words: 410, icons: 320, deeds: 133, says: 198, zoom: 187, rest: 120, one: 40, claude: 120, short: 44, done: 62, pens: 487 };
const MAC = /Mac|iP(hone|ad|od)/.test(navigator.platform), key = (k: string) => (MAC ? k.replace("Ctrl+", "⌘").replace("Shift+", "⇧") : k);

type BtnProps = { icon?: LucideIcon; mark?: ReactNode; label: string; /** Said when you point at it. */ says?: string; words?: boolean; on?: boolean; off?: boolean; onClick?: () => void } & Record<string, unknown>;
function Btn({ icon: I, mark, label, says, words = true, on, off, ...p }: BtnProps) {
  return <button type="button" className={cx(css.tool, !words && css.plain)} title={says ?? (words ? undefined : label)} aria-label={words ? undefined : label} aria-pressed={on} disabled={off} {...p}>{mark ?? (I && <I aria-hidden />)}{words && <span>{label}</span>}</button>;
}
/** The colours in a row, to tap. */
function Dabs({ value, onValue, none, lined }: { value: NoteColour | null | undefined; onValue: (c: NoteColour | null) => void; /** Also offer "no colour". */ none?: string; lined?: boolean }) {
  return <div className={css.dabs} role="radiogroup" aria-label="Colour">{(none ? [null, ...NOTE_COLOURS] : NOTE_COLOURS).map((c) => <button type="button" key={c ?? "none"} role="radio" aria-checked={(value ?? null) === c} aria-label={c ? COLOUR[c] : none} title={c ? COLOUR[c] : none} onClick={() => onValue(c)}><i className={cx(css.dab, lined && css.lined)} data-colour={c ?? undefined} /></button>)}</div>;
}

const colourOf = (t: Thing | undefined) => (typeof t?.data.colour === "string" ? (t.data.colour as NoteColour) : null);
/** Everything you can do with what is picked, for the "More" button and the right mouse button. */
export function useDeeds(desk: Desk, onAsk?: (w: Ask) => void): MenuItem[] {
  const l = desk.things(), one = l.length === 1 ? l[0]! : null, d = (one?.data ?? {}) as Record<string, unknown>; if (!desk.edit) return [];
  if (!l.length) return [{ label: "Note here", icon: StickyNote, onPick: () => desk.addNote(desk.asked ?? undefined, true) }, { label: "Paste", note: key("Ctrl+V"), icon: ClipboardPaste, onPick: () => void desk.paste(desk.asked) }, !!onAsk && { label: "Pick an example", icon: Clapperboard, onPick: () => onAsk("example") }, "line", { label: "Pick everything", note: key("Ctrl+A"), icon: SquareDashedMousePointer, onPick: () => desk.all() }, { label: "Show everything", note: "Shift+1", icon: Scan, onPick: () => desk.everything() }];
  return [
    !!one && !!FIELD[one.kind] && { label: one.kind === "box" || one.kind === "link" ? "Change its name" : d.text ? "Change the words" : one.kind === "image" || one.kind === "video" ? "Write under it" : "Write in it", icon: SquarePen, onPick: () => desk.write(one.id) },
    one?.kind === "image" && { label: "See it big", icon: Maximize2, onPick: () => desk.show(one.id) }, one?.kind === "video" && { label: "Play it", icon: Play, onPick: () => desk.show(one.id) },
    !!one && (one.kind === "link" || (one.kind === "video" && !d.fileId)) && { label: "Open it", icon: MoveUpRight, onPick: () => desk.act(one.id, "open") }, "line",
    { label: "Copy", note: key("Ctrl+C"), icon: Copy, onPick: () => void desk.copy() }, { label: "Duplicate", note: key("Ctrl+D"), icon: CopyPlus, onPick: () => desk.twin() },
    l.some((t) => t.kind !== "box") && { label: "Bring to the front", icon: BringToFront, onPick: () => desk.stack(1) }, l.some((t) => t.kind !== "box") && { label: "Send to the back", icon: SendToBack, onPick: () => desk.stack(-1) },
    l.some((t) => !isLine(t)) && { label: l.length > 1 ? "Put a box around them" : "Put a box around it", icon: Square, onPick: () => desk.startBox() }, "line", { label: "Delete", icon: Trash2, danger: true, onPick: () => desk.drop() },
  ];
}
function Zoom() { const desk = useDesk(), at = useSyncExternalStore(desk.view.on, () => Math.round(desk.view.k * 100)); return <Btn label={`${at}%`} says="Back to 100%" onClick={() => desk.view.zoomAt({ x: desk.view.w / 2, y: desk.view.h / 2 }, 1)} mark={<span className={css.zoom} style={{ textAlign: "center" }}>{at}%</span>} words={false} />; }

export function Strip({ phone, full, onFull, onFiles, onAsk, claude, claudeItems }: StripProps) {
  const desk = useDesk(), { store, view } = desk, box = useRef<HTMLDivElement>(null), [w, setW] = useState(1200);
  // Only what this toolbar shows, so dragging something does not draw it again.
  useOf(desk, () => [desk.edit, desk.tool, desk.writing, desk.several, desk.touch, !!desk.armed, desk.pen.colour, desk.pen.size, ...desk.things().slice(0, 60).map((t) => `${t.id}${t.kind}${String(t.data.colour)}${String(t.data.size)}${t.data.text ? 1 : 0}`), desk.picked.size].join("|"));
  useSyncExternalStore(store.onAny, () => `${store.canUndo}${store.canRedo}${store.size > 0}`);
  useLayoutEffect(() => { const e = box.current!, o = new ResizeObserver(() => setW(e.clientWidth)); setW(e.clientWidth); o.observe(e); return () => o.disconnect(); }, []);
  const writing = desk.writing;
  // On a phone it climbs on top of the keyboard while you write, so the colours and "Done" stay in reach.
  useEffect(() => {
    const v = window.visualViewport, e = box.current; if (!phone || !v || !e) return;
    const put = () => { e.style.transform = ""; const r = e.getBoundingClientRect(), up = writing ? Math.max(0, Math.round(r.bottom - v.offsetTop - v.height)) : 0; e.style.transform = up ? `translateY(${-up}px)` : ""; desk.cover = up ? r.height : 0; };
    put(); v.addEventListener("resize", put); v.addEventListener("scroll", put); return () => { v.removeEventListener("resize", put); v.removeEventListener("scroll", put); e.style.transform = ""; desk.cover = 0; };
  }, [phone, writing, desk]);

  const things = desk.things(), one = things.length === 1 ? things[0]! : null, any = things.length > 0, tool = desk.tool, inks = things.filter((t) => t.kind === "note" || t.kind === "box" || isLine(t)), lined = inks.length > 0 && inks.every(isLine), notes = inks.some((t) => t.kind === "note"), colour = inks.every((t) => colourOf(t) === colourOf(inks[0])) ? colourOf(inks[0]) : null;
  const video: MenuItem[] = [{ label: "An example", note: "From the swipe file", icon: Clapperboard, onPick: () => onAsk("example") }, { label: "One of our videos", icon: Film, onPick: () => onAsk("ours") }, { label: "A link", note: "YouTube, TikTok, Instagram", icon: Link2, onPick: () => onAsk("link") }];
  const tool_ = (t: "box" | "arrow" | "pen" | "hand") => () => { if (t === "box" && desk.picked.size) desk.startBox(); else desk.setTool(tool === t ? "pick" : t); desk.back(); };
  const paint = inks.length > 0 && <Menu items={[!notes && { label: "No colour", mark: <i className={cx(css.dab, lined && css.lined)} />, on: !colour, onPick: () => desk.colour(null) }, ...NOTE_COLOURS.map((c) => ({ label: COLOUR[c], mark: <i className={cx(css.dab, lined && css.lined)} data-colour={c} />, on: c === colour, onPick: () => desk.colour(c) }))]} button={(p) => <Btn label="Colour" words={phone} mark={<i className={cx(css.dab, lined && css.lined, !colour && !lined && css.many)} data-colour={colour ?? undefined} />} {...p} />} />;
  const size = any && things.every((t) => t.kind === "text") && <Menu items={([["s", "Small"], ["m", "Middle"], ["l", "Big"]] as const).map(([s, label]) => ({ label, on: things.every((t) => (t.data.size ?? "m") === s), onPick: () => { desk.textSize(s); desk.back(); } }))} button={(p) => <Btn label="Size" words={phone} icon={ALargeSmall} {...p} />} />;
  const deeds = useDeeds(desk), more = (first: MenuItem[] = []) => <Menu end items={[...first, ...deeds]} button={(p) => <Btn label="More" words={phone} icon={Ellipsis} {...p} />} />;
  const pens = <><Dabs lined none="Black or white" value={desk.pen.colour} onValue={(c) => { desk.pen = { ...desk.pen, colour: c }; desk.tell(); }} />{!phone && <i className={css.bar} />}<div className={css.dabs} role="radiogroup" aria-label="Thickness">{THICK.map(([n, s]) => <button type="button" key={s} role="radio" aria-checked={desk.pen.size === s} aria-label={n} title={n} onClick={() => { desk.pen = { ...desk.pen, size: s }; desk.tell(); }}><i className={css.thick} style={{ height: 1 + s * 0.65 }} /></button>)}</div></>;
  const says = tool === "box" ? (phone ? "Pull a box with your finger" : "Drag to draw the box") : tool === "arrow" ? (desk.armed ? `Now ${phone ? "tap" : "click"} where it goes` : `${phone ? "Tap" : "Click"} where it starts`) : null;
  // data-low: while these tools are at the bottom, messages show at the top of the window.
  const frame = { ref: box, "data-board-tools": true, "data-low": true, onMouseDown: (e: React.MouseEvent) => e.preventDefault(), role: "toolbar", "aria-label": "Whiteboard tools" } as const, stop = () => { desk.setTool("pick"); desk.back(); };

  if (phone) {
    const view_: MenuItem[] = [{ label: "Bigger", icon: Plus, onPick: () => view.step(1) }, { label: "Smaller", icon: Minus, onPick: () => view.step(-1) }, !!onFull && { label: full ? "Leave full screen" : "Full screen", icon: full ? Minimize2 : Maximize2, onPick: onFull }];
    if (!desk.edit) return <div {...frame} className={cx(css.strip, css.low)}><Btn label="Smaller" icon={Minus} onClick={() => view.step(-1)} /><Btn label="Bigger" icon={Plus} onClick={() => view.step(1)} /><Btn label="See all" icon={Scan} onClick={() => desk.everything()} />{onFull && <Btn label={full ? "Leave" : "Full screen"} icon={full ? Minimize2 : Maximize2} onClick={onFull} />}</div>;
    return (
      <div {...frame} className={cx(css.strip, css.low)}>
        {writing ? <>{one?.kind === "note" ? <Dabs value={colour} onValue={(c) => desk.colour(c)} /> : <span className={css.tell} />}<Btn label="Done" icon={Check} onClick={() => desk.done()} style={{ flex: "none", minWidth: 62 }} /></>
          : tool === "pen" ? <>{pens}<Btn label="Done" icon={Check} onClick={stop} style={{ flex: "none", minWidth: 50 }} /></>
          : says ? <><span className={css.tell} role="status">{says}</span><Btn label="Stop" icon={X} onClick={stop} style={{ flex: "none", minWidth: 62 }} /></>
          : any ? <>{one && FIELD[one.kind] && one.kind !== "image" && one.kind !== "video" ? <Btn label="Write" icon={SquarePen} onClick={() => desk.write(one.id)} /> : one && (one.kind === "image" || one.kind === "video") ? <Btn label={one.kind === "image" ? "See it" : "Play"} icon={one.kind === "image" ? Maximize2 : Play} onClick={() => desk.show(one.id)} /> : null}{paint}{size}<Btn label="Duplicate" icon={CopyPlus} onClick={() => desk.twin()} />{!one && <Btn label="Box" icon={Square} onClick={() => desk.startBox()} />}<Btn label="Delete" icon={Trash2} onClick={() => desk.drop()} />{more([{ label: "Pick more things", note: "Then tap each one", icon: SquareStack, on: desk.several, onPick: () => { desk.several = !desk.several; desk.tell(); } }, "line"])}<Btn label="Done" icon={Check} onClick={() => desk.pick([])} /></>
          : <><Btn label="Note" icon={StickyNote} onClick={() => desk.addNote()} /><Menu items={[{ label: "Words", icon: Type, onPick: () => desk.addWords() }, { label: "Box", note: "To keep things together", icon: Square, onPick: () => desk.setTool("box") }, { label: "Picture", icon: Image, onPick: onFiles }, "line", ...video]} button={(p) => <Btn label="Add" icon={Plus} {...p} />} /><Btn label="Arrow" icon={MoveUpRight} onClick={tool_("arrow")} /><Btn label="Pen" icon={Pencil} onClick={tool_("pen")} /><Btn label="Undo" icon={Undo2} off={!store.canUndo} onClick={() => desk.undo()} /><Btn label="See all" icon={Scan} off={!store.size} onClick={() => desk.everything()} /><Menu end items={[{ label: "Redo", icon: Redo2, off: !store.canRedo, onPick: () => desk.undo(false) }, { label: "Paste", icon: ClipboardPaste, onPick: () => void desk.paste() }, { label: "Pick everything", icon: SquareDashedMousePointer, off: !store.size, onPick: () => desk.all() }, "line", ...view_, ...(claudeItems?.length ? (["line", ...claudeItems] as MenuItem[]) : [])]} button={(p) => <Btn label="More" icon={Ellipsis} {...p} />} /></>}
      </div>
    );
  }
  // Too little room: "Duplicate" goes first (it is in "More" as well), then the words of "For Claude", the words under the tools, the zoom buttons while something is picked, and last the tools themselves.
  const T = TAKES, rest = T.ends + T.rest + (onFull ? T.one : 0), usual = rest + T.zoom + T.deeds, long = w >= usual + T.words + T.claude, ours = claude ? (long ? T.claude : T.short) : 0, words = w >= usual + T.words + ours, tools = words ? T.words : T.icons;
  const mid = says ? T.says : T.deeds, tight = w < rest + ours + T.icons + mid, twin = tight || w >= usual + tools + ours + T.one;
  const deed = any && !writing && <>{paint}{size}{twin && <Btn label="Duplicate" says={`Duplicate (${key("Ctrl+D")})`} words={false} icon={CopyPlus} onClick={() => desk.twin()} />}<Btn label="Delete" says="Delete (Delete key)" words={false} icon={Trash2} onClick={() => desk.drop()} />{more()}</>, middle = tool === "pen" ? pens : says ? <span className={css.tell} role="status">{says}</span> : writing && inks.length && !lined ? paint : deed, swap = tool === "pen" || (!!middle && tight), zoom = w >= rest + ours + T.zoom + (tool === "pen" ? T.pens : swap ? mid + T.done : tools + (middle ? mid : 0));
  return (
    <div {...frame} className={css.strip}>
      {desk.edit && !swap && <>
        <Btn label="Note" says="Note (N)" words={words} icon={StickyNote} onClick={() => desk.addNote()} /><Btn label="Words" says="Words (W)" words={words} icon={Type} onClick={() => desk.addWords()} /><Btn label="Box" says="Box, to keep things together (B)" words={words} icon={Square} on={tool === "box"} onClick={tool_("box")} />
        <Btn label="Arrow" says="Arrow (A)" words={words} icon={MoveUpRight} on={tool === "arrow"} onClick={tool_("arrow")} /><Btn label="Pen" says="Pen (P)" words={words} icon={Pencil} onClick={tool_("pen")} />
        <Btn label="Picture" says={`Picture. You can also drop or paste one (${key("Ctrl+V")})`} words={words} icon={Image} onClick={onFiles} /><Menu items={video} button={(p) => <Btn label="Video" words={words} icon={Clapperboard} {...p} />} /><Btn label="Link" says={`Link. You can also paste one (${key("Ctrl+V")})`} words={words} icon={Link2} onClick={() => onAsk("link")} />
      </>}
      {desk.edit && middle && <>{!swap && <i className={css.bar} />}{middle}{swap && <><i className={css.bar} /><Btn label="Done" icon={Check} onClick={() => { desk.done(); stop(); desk.pick([]); }} /></>}</>}
      <div className={css.far}>
        {desk.edit && <><Btn label="Undo" says={`Undo (${key("Ctrl+Z")})`} words={false} icon={Undo2} off={!store.canUndo} onClick={() => desk.undo()} /><Btn label="Redo" says={`Redo (${key("Ctrl+Shift+Z")})`} words={false} icon={Redo2} off={!store.canRedo} onClick={() => desk.undo(false)} />{zoom && <i className={css.bar} />}</>}
        {zoom && <>{desk.edit && <Btn label="Move around" says="Move around (H, or hold Space and drag)" words={false} icon={Hand} on={tool === "hand"} onClick={tool_("hand")} />}<Btn label="Smaller" words={false} icon={Minus} onClick={() => view.step(-1)} /><Zoom /><Btn label="Bigger" words={false} icon={Plus} onClick={() => view.step(1)} /></>}
        <Btn label="Show everything" says="Show everything (Shift+1)" words={false} icon={Scan} off={!store.size} onClick={() => desk.everything()} />
        {onFull && <Btn label={full ? "Leave full screen" : "Full screen"} words={false} icon={full ? Minimize2 : Maximize2} onClick={onFull} />}{claude?.(!long)}
      </div>
    </div>
  );
}
const net = (f: () => void) => { addEventListener("online", f); addEventListener("offline", f); return () => { removeEventListener("online", f); removeEventListener("offline", f); }; };
/** Words and places are kept on the device. A picture is not, so then the page has to stay open. */
export const Offline = () => { const { store } = useDesk(), on = useSyncExternalStore(net, () => navigator.onLine), off = useSyncExternalStore(store.onAny, () => store.off && store.dirty), pics = useSyncExternalStore(store.onAny, () => store.landing) && (off || !on); return off || pics ? <p className={css.waiting} role="status"><CloudOff aria-hidden />{pics ? "No connection. Keep this page open: your pictures are saved when it is back." : "No connection. Your changes are kept and sent later."}</p> : null; };
