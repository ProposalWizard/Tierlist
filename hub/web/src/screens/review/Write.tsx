/** Writing a note: the words, the moment, a point or a drawing on the picture. What you see on the picture is what you send. */
import { Brackets, Circle, Clock, Crosshair, MoveUpRight, Pencil, Square, Undo2, X, type LucideIcon } from "lucide-react";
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
  const send = async () => {
    const text = d.text.trim(); if (!text) { box.current?.focus(); return; }
    const kept = d, part = !still && !d.whole ? s.part : null, now = Math.round(deck.time * 1000) / 1000;
    setDraft(video.id, NOTHING); deck.part(null); room.setTool(null); room.stop();
    const r = await add.run({ videoId: video.id, versionId: version.id, text, ...(still ? (version.urls.length > 1 ? { page } : {}) : d.whole ? {} : part ? { atS: part[0], toS: part[1] } : { atS: now }), ...(d.x !== null && d.y !== null ? { x: d.x, y: d.y } : {}), ...(d.shapes.length ? { drawing: { shapes: d.shapes } } : {}) });
    // It didn't arrive: everything goes back into the box, unless you have started on the next one.
    if (!r && !draftOf(video.id).text) { setDraft(video.id, kept); if (part) deck.part(part); }
  };
  const words = () => (still ? (version.urls.length > 1 ? `Picture ${page + 1}` : "This picture") : d.whole ? "Whole video" : s.part ? momentWords({ atS: s.part[0], toS: s.part[1] }) : clip(deck.time, true));
  const drawn = d.shapes.length > 0 || d.x !== null;
  // An empty box is one line on a computer, so the notes above it have the room. It closes a moment after you leave it: any sooner, and the list would move away under your press.
  const flat = !phone && !near && !d.text && !drawn && !tool && !d.whole && (still || !s.part), hint = () => (still ? "Write a note" : `${(box.current?.clientWidth ?? 300) < 200 ? "Note" : "Write a note"} at ${clip(deck.time, true)}`);
  useClock(deck, () => { if (when.current) when.current.textContent = words(); if (flat && box.current) box.current.placeholder = hint(); });
  useLayoutEffect(() => { if (flat && box.current) box.current.placeholder = hint(); }, [flat]); // eslint-disable-line react-hooks/exhaustive-deps
  const hold = (t: Tool) => { deck.pause(); room.setTool(tool === t ? null : t); if (phone) box.current?.blur(); }, drawing = tool && tool !== "point", dot = d.x !== null && (tool === "point" || !d.shapes.length);
  const mark = () => { if (s.part) { deck.part(null); return; } deck.pause(); const a = Math.min(deck.time, Math.max(0, s.seconds - 0.5)); setDraft(video.id, { whole: false }); deck.part([a, Math.min(s.seconds, a + Math.min(2, Math.max(0.5, s.seconds / 5)))]); };
  return (
    <form className={cx(css.write, flat && css.flat)} aria-label="Write a note" onSubmit={(e) => { e.preventDefault(); void send(); }} onFocus={() => { clearTimeout(away.current); setNear(true); }} onBlur={() => { clearTimeout(away.current); away.current = window.setTimeout(() => setNear(false), 300); }}>
      <div className={css.tools}>
        {still ? <span className={cx(css.when, "nums")}>{words()}</span> : <Button small className={css.when} icon={Clock} on={!d.whole} title={d.whole ? "About the whole video. Press to pin it to this moment" : "About this moment. Press to make it about the whole video"} onMouseDown={(e) => e.preventDefault()} onClick={() => { if (!d.whole) deck.part(null); setDraft(video.id, { whole: !d.whole }); }}><span ref={when} className="nums">{words()}</span></Button>}
        {!still && <Button small bare icon={Brackets} title="From here to there (I and O)" onMouseDown={(e) => e.preventDefault()} onClick={mark}>{s.part ? "Just one moment" : "Mark a part"}</Button>}
        {phone && <IconButton small className={css.shut} icon={X} label="Close" onClick={() => room.stop()} />}
      </div>
      <TextBox ref={box} rows={2} aria-label="Your note" placeholder={flat ? hint() : still ? "Write a note on this picture" : d.whole ? "Write a note on the whole video" : s.part ? "Write a note on this part" : "Write a note at this moment"} value={d.text} maxLength={4000} enterKeyHint={phone ? "enter" : "send"}
        onValue={(text) => { if (!d.text && text) deck.pause(); setDraft(video.id, { text }); }}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !phone && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } if (e.key === "Escape") { e.stopPropagation(); if (tool) room.setTool(null); else { e.currentTarget.blur(); if (phone) room.stop(); } } }} />
      <div className={css.tools}>
        {TOOLS.map(([t, icon, label]) => <IconButton key={t} small icon={icon} label={label} on={tool === t} onMouseDown={(e) => e.preventDefault()} onClick={() => hold(t)} />)}
        {drawn && <IconButton small icon={Undo2} label={dot ? "Take the point off" : "Undo the last line"} onMouseDown={(e) => e.preventDefault()} onClick={() => setDraft(video.id, dot ? { x: null, y: null } : { shapes: d.shapes.slice(0, -1) })} />}
        <Button small go submit className={css.send} disabled={!d.text.trim()} title={phone ? undefined : "Send (Enter)"}>Send</Button>
      </div>
      {drawing && <div role="radiogroup" aria-label="Colour" className={css.inks}>{INKS.map((c) => <button key={c} type="button" role="radio" aria-checked={ink === c} aria-label={INK_NAME[c]} title={INK_NAME[c]} onMouseDown={(e) => e.preventDefault()} onClick={() => room.setInk(c)}><Circle aria-hidden fill={INK[c]} /></button>)}</div>}
    </form>
  );
}
