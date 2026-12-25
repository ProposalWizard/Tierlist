/** The line under the picture: how far it is, every note as a pin, and the part you marked. Press or drag anywhere on it. */
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { clip } from "../../../../shared/time";
import { cx } from "../../kit";
import { cutText } from "../../lib/words";
import { usePeople } from "../../lib/me";
import { useClock, useDeck } from "./deck";
import css from "./review.module.css";
import { useRoom } from "./room";

export function Timeline() {
  const { deck, notes, version, picked, pick } = useRoom(), s = useDeck(deck), people = usePeople(), box = useRef<HTMLDivElement>(null), done = useRef<HTMLElement>(null), dot = useRef<HTMLElement>(null), tip = useRef<HTMLSpanElement>(null), [over, setOver] = useState<{ x: number; id?: string } | null>(null), was = useRef(false), long = s.seconds || 1;
  const pct = (t: number) => `${Math.max(0, Math.min(1, t / long)) * 100}%`;
  useClock(deck, (t) => { const p = Math.max(0, Math.min(1, t / long)); if (done.current) done.current.style.transform = `scaleX(${p})`; if (dot.current) dot.current.style.left = `${p * 100}%`; const b = box.current; if (b) { b.setAttribute("aria-valuenow", t.toFixed(1)); b.setAttribute("aria-valuetext", `${clip(t, true)} of ${clip(s.seconds)}`); } });
  const at = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * long; };
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.button || !s.seconds) return; e.currentTarget.setPointerCapture(e.pointerId); was.current = s.playing; deck.pause(); if (picked) pick(null); deck.to(at(e)); };
  const move = (e: PointerEvent<HTMLDivElement>) => { if (e.pointerType === "mouse") { const r = box.current!.getBoundingClientRect(); setOver({ x: Math.max(0, Math.min(r.width, e.clientX - r.left)) }); if (tip.current) tip.current.textContent = clip(at(e), true); } if (e.currentTarget.hasPointerCapture(e.pointerId)) deck.to(at(e)); };
  const up = () => { if (was.current) { was.current = false; void deck.play(); } };
  const mine = (notes ?? []).filter((n) => n.versionId === version.id && n.atS != null), hot = mine.find((n) => n.id === over?.id);
  return (
    <div className={css.line}>
      <div ref={box} className={css.track} role="slider" tabIndex={0} aria-label="Where in the video" aria-valuemin={0} aria-valuemax={Math.round(long * 10) / 10} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setOver(null)}>
        <span className={css.rail}>{mine.filter((n) => n.toS != null).map((n) => <i key={n.id} className={cx(css.span, !!n.doneAt && css.off, picked?.id === n.id && css.sel)} style={{ left: pct(n.atS!), width: `calc(${pct(n.toS!)} - ${pct(n.atS!)})` }} />)}<b ref={done as never} /></span>
        <em ref={dot as never} />
      </div>
      {s.part && <PartBar at={at} pct={pct} />}
      {mine.map((n) => <button key={n.id} type="button" className={cx(css.pin, !!n.doneAt && css.off, picked?.id === n.id && css.sel)} style={{ left: pct(n.atS!) }} aria-label={`Note at ${clip(n.atS!, true)} by ${n.label ?? people.name(n.by)}: ${cutText(n.text, 80)}`} aria-pressed={picked?.id === n.id} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(n)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver({ x: (n.atS! / long) * (box.current?.clientWidth ?? 0), id: n.id }); }} onPointerLeave={() => setOver(null)}><i /></button>)}
      {over && <span className={cx(css.tip, "nums")} style={{ left: over.x, "--slide": `${-Math.round((over.x / (box.current?.clientWidth || 1)) * 100)}%` } as CSSProperties}>{hot ? <><b>{hot.label ?? people.name(hot.by)}</b> {cutText(hot.text, 90)}</> : <span ref={tip}>{clip((over.x / (box.current?.clientWidth || 1)) * long, true)}</span>}</span>}
    </div>
  );
}
/** The part you marked, with an end to drag on each side. */
function PartBar({ at, pct }: { at: (e: PointerEvent) => number; pct: (t: number) => string }) {
  const { deck } = useRoom(), s = useDeck(deck), [a, b] = s.part!, least = 0.1;
  const set = (end: 0 | 1, t: number) => { const c = Math.max(0, Math.min(s.seconds, t)); deck.part(end === 0 ? [Math.min(c, b - least), b] : [a, Math.max(c, a + least)]); deck.to(end === 0 ? Math.min(c, b - least) : Math.max(c, a + least)); };
  const end = (i: 0 | 1) => <button type="button" className={css.grip} style={{ left: pct(i ? b : a) }} role="slider" aria-label={i ? "End of the part" : "Start of the part"} aria-valuemin={0} aria-valuemax={s.seconds} aria-valuenow={i ? b : a} aria-valuetext={clip(i ? b : a, true)} onPointerDown={(e) => { if (e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); deck.pause(); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) set(i, at(e)); }} onKeyDown={(e: KeyboardEvent) => { const d = e.key === "ArrowLeft" ? -0.1 : e.key === "ArrowRight" ? 0.1 : 0; if (d) { e.preventDefault(); e.stopPropagation(); set(i, (i ? b : a) + d); } }}><i /></button>;
  return <><span className={css.part} style={{ left: pct(a), width: `calc(${pct(b)} - ${pct(a)})` }} />{end(0)}{end(1)}</>;
}
