/** Writing a note: the words, the moment, a point or a drawing on the picture. What you see on the picture is what you send. */
import { Brackets, Circle, Clock, Crosshair, MoveUpRight, Pencil, Play, Square, Undo2, X, type LucideIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { INKS, momentWords } from "../../../../shared/notes";
import { clip } from "../../../../shared/time";
import { Button, cx, IconButton, TextBox } from "../../kit";
import { cache, useAct } from "../../lib/hub";
import { useMe, useSpace } from "../../lib/me";
import { useClock, useDeck } from "./deck";
import { INK } from "./Marks";
import css from "./review.module.css";
import { draftOf, NOTHING, setDraft, useDraft, useRoom, type NoteRow, type Tool } from "./room";

const TOOLS: [Tool, LucideIcon, string][] = [["point", Crosshair, "Point at something"], ["pen", Pencil, "Draw"], ["box", Square, "Box"], ["arrow", MoveUpRight, "Arrow"]];
const INK_NAME = { red: "Red", yellow: "Yellow", blue: "Blue", white: "White" } as const;
export function Write({ box }: { box: RefObject<HTMLTextAreaElement | null> }) {
  const room = useRoom(), { deck, version, video, still, page, tool, ink, phone } = room, s = useDeck(deck), d = useDraft(video.id), me = useMe(), space = useSpace(), when = useRef<HTMLSpanElement>(null), [near, setNear] = useState(false), away = useRef(0);
  const add = useAct("note.add", {
    first: (see, a) => see("notes.list", (l, q) => (q.videoId !== video.id || (q.versionId && q.versionId !== version.id) ? l : [...l, { id: `new-${Date.now()}`, videoId: video.id, versionId: version.id, atS: a.atS ?? null, toS: a.toS ?? null, x: a.x ?? null, y: a.y ?? null, drawing: a.drawing ?? null, page: a.page ?? null, text: a.text, by: me.person.id, via: "site", label: null, at: Date.now(), doneBy: null, doneAt: null, parentId: null, version: version.n, answers: [] } satisfies NoteRow])),
    done: () => void cache.invalidateQueries({ predicate: (q) => q.queryKey[0] === space.id && q.queryKey[1] === "notes.list" }),
  });
  const edit = useAct("note.edit", {
    first: (see, a) => see("notes.list", (l) => l.map((x) => (x.id === a.id ? { ...x, text: a.text ?? x.text, ...(a.atS !== undefined ? { atS: a.atS, toS: a.toS ?? null } : {}), ...(a.x !== undefined ? { x: a.x, y: a.y ?? null } : {}), ...(a.drawing !== undefined ? { drawing: a.drawing as NoteRow["drawing"] } : {}) } : x))),
    done: () => void cache.invalidateQueries({ predicate: (q) => q.queryKey[0] === space.id && q.queryKey[1] === "notes.list" }),
  });
  const editing = !!d.of, ms = (t: number) => Math.round(t * 1000) / 1000;
  /** Out of changing a note: what was half written before is there again. */
  const leave = () => { setDraft(video.id, { ...NOTHING, ...d.was, of: undefined, at: undefined, was: d.was?.was }); deck.part(null); room.setTool(null); room.stop(); box.current?.blur(); };
  const send = async () => {
    const text = d.text.trim(); if (!text) { box.current?.focus(); return; }
    const kept = d, part = !still && !d.whole ? s.part : null, now = ms(deck.time);
    if (d.of) {
      const id = d.of, when = still ? {} : d.whole ? { atS: null, toS: null } : part ? { atS: ms(part[0]), toS: ms(part[1]) } : { atS: d.at ?? now, toS: null };
      leave();
      const r = await edit.run({ id, text, ...when, x: kept.x, y: kept.y, drawing: kept.shapes.length ? { shapes: kept.shapes } : null });
      if (!r && !draftOf(video.id).text) { setDraft(video.id, kept); if (part) deck.part(part); }
      return;
    }
    setDraft(video.id, NOTHING); deck.part(null); room.setTool(null); room.stop();
    const r = await add.run({ videoId: video.id, versionId: version.id, text, ...(still ? (version.urls.length > 1 ? { page } : {}) : d.whole ? {} : part ? { atS: part[0], toS: part[1] } : { atS: now }), ...(d.x !== null && d.y !== null ? { x: d.x, y: d.y } : {}), ...(d.shapes.length ? { drawing: { shapes: d.shapes } } : {}) });
    // It didn't arrive: everything goes back into the box, unless you have started on the next one.
    if (!r && !draftOf(video.id).text) { setDraft(video.id, kept); if (part) deck.part(part); }
  };
  const words = () => (still ? (version.urls.length > 1 ? `Picture ${page + 1}` : "This picture") : d.whole ? "Whole video" : s.part ? momentWords({ atS: s.part[0], toS: s.part[1] }) : clip(editing ? (d.at ?? deck.time) : deck.time, true));
  const drawn = d.shapes.length > 0 || d.x !== null;
  // An empty box is one line on a computer, so the notes above it have the room. It closes a moment after you leave it: any sooner, and the list would move away under your press.
  const flat = !phone && !near && !editing && !d.text && !drawn && !tool && !d.whole && (still || !s.part), hint = () => (still ? "Write a note" : `${(box.current?.clientWidth ?? 300) < 200 ? "Note" : "Write a note"} at ${clip(deck.time, true)}`);
  useClock(deck, () => { if (when.current) when.current.textContent = words(); if (flat && box.current) box.current.placeholder = hint(); });
  useLayoutEffect(() => { if (flat && box.current) box.current.placeholder = hint(); }, [flat]); // eslint-disable-line react-hooks/exhaustive-deps
  const hold = (t: Tool) => { deck.pause(); room.setTool(tool === t ? null : t); if (phone) box.current?.blur(); }, drawing = tool && tool !== "point", dot = d.x !== null && (tool === "point" || !d.shapes.length);
  const mark = () => { if (s.part) { if (editing) setDraft(video.id, { at: ms(s.part[0]) }); deck.part(null); return; } deck.pause(); const a = Math.min(editing && d.at != null ? d.at : deck.time, Math.max(0, s.seconds - 0.5)); setDraft(video.id, { whole: false }); deck.part([a, Math.min(s.seconds, a + Math.min(3, Math.max(0.5, s.seconds / 4)))]); };
  /** One end of the stretch goes to where the film stands now. Past the other end, the two change places. */
  const end = (which: 0 | 1) => { if (!s.part) return; const t = deck.time, other = s.part[which ? 0 : 1], a = Math.min(t, other), b = Math.max(t, other); deck.pause(); deck.part([a, Math.max(b, Math.min(s.seconds, a + 0.1))]); };
  const hear = () => { if (!s.part) return; deck.to(s.part[0]); if (!deck.state.loop) deck.loop(); void deck.play(); };
  const keep = (e: { preventDefault: () => void }) => e.preventDefault();
  return (
    <form className={cx(css.write, flat && css.flat, editing && css.changing)} aria-label={editing ? "Change your note" : "Write a note"} onSubmit={(e) => { e.preventDefault(); void send(); }} onFocus={() => { clearTimeout(away.current); setNear(true); }} onBlur={() => { clearTimeout(away.current); away.current = window.setTimeout(() => setNear(false), 300); }}>
      {editing && <p className={css.changes}>Changing your note<Button small bare onMouseDown={keep} onClick={leave}>Cancel</Button></p>}
      <div className={css.tools}>
        {still ? <span className={cx(css.when, "nums")}>{words()}</span> : <Button small className={css.when} icon={Clock} on={!d.whole} title={d.whole ? "About the whole video. Press to pin it to this moment" : "About this moment. Press to make it about the whole video"} onMouseDown={(e) => e.preventDefault()} onClick={() => { if (!d.whole) deck.part(null); setDraft(video.id, { whole: !d.whole }); }}><span ref={when} className="nums">{words()}</span></Button>}
        {!still && editing && !s.part && !d.whole && <Button small bare icon={Clock} title="The note moves to where the film stands now" onMouseDown={keep} onClick={() => setDraft(video.id, { at: ms(deck.time) })}>Move here</Button>}
        {!still && <Button small bare icon={s.part ? X : Brackets} title={s.part ? "Back to one moment" : "A stretch: from here to there (I and O)"} onMouseDown={keep} onClick={mark}>{s.part ? "One moment" : "From – to"}</Button>}
        {phone && <IconButton small className={css.shut} icon={X} label="Close" onClick={() => (editing ? leave() : room.stop())} />}
      </div>
      {!still && s.part && !d.whole && <div className={css.stretch}>
        <Button small onMouseDown={keep} onClick={() => end(0)}>Start here</Button>
        <Button small onMouseDown={keep} onClick={() => end(1)}>End here</Button>
        <Button small bare icon={Play} onMouseDown={keep} onClick={hear}>Play it</Button>
      </div>}
      <TextBox ref={box} rows={2} aria-label="Your note" placeholder={flat ? hint() : still ? "Write a note on this picture" : d.whole ? "Write a note on the whole video" : s.part ? "Write a note on this part" : "Write a note at this moment"} value={d.text} maxLength={4000} enterKeyHint={phone ? "enter" : "send"}
        onValue={(text) => { if (!d.text && text) deck.pause(); setDraft(video.id, { text }); }}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !phone && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } if (e.key === "Escape") { e.stopPropagation(); if (tool) room.setTool(null); else if (editing) leave(); else { e.currentTarget.blur(); if (phone) room.stop(); } } }} />
      <div className={css.tools}>
        {TOOLS.map(([t, icon, label]) => <IconButton key={t} small icon={icon} label={label} on={tool === t} onMouseDown={(e) => e.preventDefault()} onClick={() => hold(t)} />)}
        {drawn && <IconButton small icon={Undo2} label={dot ? "Take the point off" : "Undo the last line"} onMouseDown={(e) => e.preventDefault()} onClick={() => setDraft(video.id, dot ? { x: null, y: null } : { shapes: d.shapes.slice(0, -1) })} />}
        <Button small go submit className={css.send} disabled={!d.text.trim()} title={phone ? undefined : `${editing ? "Save" : "Send"} (Enter)`}>{editing ? "Save" : "Send"}</Button>
      </div>
      {drawing && <div role="radiogroup" aria-label="Colour" className={css.inks}>{INKS.map((c) => <button key={c} type="button" role="radio" aria-checked={ink === c} aria-label={INK_NAME[c]} title={INK_NAME[c]} onMouseDown={(e) => e.preventDefault()} onClick={() => room.setInk(c)}><Circle aria-hidden fill={INK[c]} /></button>)}</div>}
    </form>
  );
}
