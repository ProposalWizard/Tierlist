/** A static: one or several pictures. Swipe between them, zoom in, point at something. */
import { ChevronLeft, ChevronRight, Maximize, MessageSquarePlus, Minimize, PanelRight, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { readDrawing, type Shape } from "../../../../shared/notes";
import { cx } from "../../kit";
import { Drawn, Hand, useSize } from "./Marks";
import { Quick, shapeOf, steady, type Screen } from "./Player";
import css from "./review.module.css";
import { setDraft, useDraft, useRoom } from "./room";

const MOST = 6;
export function Stills({ screen, children }: { screen: Screen; children?: ReactNode }) {
  const { version: v, video, page, turn, picked, tool, ink, notes, phone, start } = useRoom(), draft = useDraft(video.id), n = v.urls.length, file = v.urls[page] ?? v.urls[0]!, [ratio, setRatio] = useState(shapeOf(v, "static")), [fit, room] = useSize<HTMLDivElement>(), [view, setView] = useState({ z: 1, x: 0, y: 0 }), [drag, setDrag] = useState(0), [bad, setBad] = useState(false);
  const w = Math.min(room.w, room.h * ratio), h = w / ratio, fingers = useRef(new Map<number, { x: number; y: number }>()), from = useRef<{ z: number; x: number; y: number; far: number; cx: number; cy: number; page: boolean } | null>(null), tap = useRef(0);
  /** Keeps the picture from sliding out of sight. */
  const hold = useCallback((z: number, x: number, y: number) => { const k = Math.max(1, Math.min(MOST, z)), mx = Math.max(0, (w * k - room.w) / 2), my = Math.max(0, (h * k - room.h) / 2); return { z: k, x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) }; }, [w, h, room.w, room.h]);
  /** Zooms, keeping the spot under the finger or pointer where it is. */
  const zoom = useCallback((z: number, px = 0, py = 0) => setView((o) => { const k = Math.max(1, Math.min(MOST, z)) / o.z; return hold(o.z * k, px - (px - o.x) * k, py - (py - o.y) * k); }), [hold]);
  useEffect(() => { setView({ z: 1, x: 0, y: 0 }); setBad(false); }, [file.id]);
  // The wheel must be able to stop the page from moving, which React's own listener can't.
  const now = useRef(view); now.current = view; useEffect(() => { const el = fit.current; if (!el) return; const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey && now.current.z === 1 && phone) return; e.preventDefault(); const r = el.getBoundingClientRect(); zoom(now.current.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }; el.addEventListener("wheel", wheel, { passive: false }); return () => el.removeEventListener("wheel", wheel); }, [zoom, fit, phone]);
  const spot = (e: PointerEvent) => { const r = fit.current!.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }; };
  const begin = () => { const p = [...fingers.current.values()], a = p[0]!, b = p[1] ?? a; from.current = { ...now.current, far: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, page: p.length === 1 && now.current.z === 1 }; };
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, spot(e)); begin(); };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!fingers.current.has(e.pointerId) || !from.current) return; fingers.current.set(e.pointerId, spot(e)); const p = [...fingers.current.values()], a = p[0]!, b = p[1] ?? a, f = from.current, cx2 = (a.x + b.x) / 2, cy2 = (a.y + b.y) / 2;
    if (f.page) { const d = cx2 - f.cx; setDrag(n > 1 ? ((page === 0 && d > 0) || (page === n - 1 && d < 0) ? d / 4 : d) : 0); return; }
    const k = p.length > 1 && f.far > 10 ? Math.max(1, Math.min(MOST, f.z * (Math.hypot(a.x - b.x, a.y - b.y) / f.far))) / f.z : 1; setView(hold(f.z * k, cx2 - (f.cx - f.x) * k, cy2 - (f.cy - f.y) * k));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const p = fingers.current.get(e.pointerId); if (!p) return; fingers.current.delete(e.pointerId); const f = from.current;
    if (f?.page) { const d = p.x - f.cx; setDrag(0); if (n > 1 && Math.abs(d) > Math.min(90, room.w * 0.15) && e.type === "pointerup") turn(Math.max(0, Math.min(n - 1, page + (d < 0 ? 1 : -1)))); }
    if (f && Math.hypot(p.x - f.cx, p.y - f.cy) < 6 && e.type === "pointerup") { if (e.timeStamp - tap.current < 320) { tap.current = 0; if (now.current.z > 1) zoom(1); else zoom(2.5, p.x, p.y); } else tap.current = e.timeStamp; }
    if (fingers.current.size) begin(); else from.current = null;
  };
  const mine = draft.shapes.length > 0 || draft.x !== null, own: { shapes: readonly Shape[]; x: number | null; y: number | null } = mine ? draft : picked && (picked.page === null || picked.page === page) ? { shapes: readDrawing(picked.drawing)?.shapes ?? [], x: picked.x, y: picked.y } : { shapes: [], x: null, y: null };
  const on = (i: number) => (notes ?? []).filter((x) => x.versionId === v.id && !x.doneAt && x.page === i).length;
  return (
    <section className={css.player} aria-label={n > 1 ? "Pictures" : "Picture"} data-low>
      <div className={css.face} data-dark>
        <div className={css.stage}>
          <div className={css.half}><div ref={fit} className={cx(css.fit, css.still, view.z > 1 && css.zoomed)} onPointerDown={tool ? undefined : down} onPointerMove={tool ? undefined : move} onPointerUp={tool ? undefined : up} onPointerCancel={tool ? undefined : up}>
            {bad ? <div className={css.broken}><p>This picture can't be shown here.</p></div> : <div className={css.picture} style={{ "--ratio": ratio, transform: `translate(${view.x + drag}px, ${view.y}px) scale(${view.z})` } as CSSProperties}>
              <img key={file.id} src={steady(file)} alt={`${video.title}${n > 1 ? `, picture ${page + 1} of ${n}` : ""}`} draggable={false} onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth) setRatio(i.naturalWidth / i.naturalHeight); }} onError={() => setBad(true)} />
              {(own.shapes.length > 0 || own.x !== null) && <Drawn {...own} w={w} h={h} />}
              {tool && <Hand tool={tool} ink={ink} draft={draft} onDraft={(p) => setDraft(video.id, p)} w={w} h={h} />}
            </div>}
          </div></div>
        </div>
        <div className={css.under}>
        {n > 1 && <div className={css.strip} role="group" aria-label="All pictures">{v.urls.map((f, i) => <button key={f.id} type="button" aria-label={`Picture ${i + 1}${on(i) ? `, ${on(i)} open notes` : ""}`} aria-current={i === page || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => turn(i)}><img src={steady(f)} alt="" loading="lazy" />{on(i) > 0 && <i>{on(i)}</i>}</button>)}</div>}
        <div className={css.bar}>
          <span className={css.keys}>{n > 1 && <><Quick icon={ChevronLeft} label="The one before" disabled={page === 0} onClick={() => turn(page - 1)} /><span className={cx(css.now, "nums")}><b>Picture {page + 1}</b> of {n}</span><Quick icon={ChevronRight} label="The next one" disabled={page === n - 1} onClick={() => turn(page + 1)} /></>}</span>
          <span className={css.keys}><Quick icon={ZoomOut} label="Smaller" disabled={view.z <= 1} onClick={() => zoom(view.z / 1.6)} /><span className={cx(css.now, "nums")}>{Math.round(view.z * 100)}%</span><Quick icon={ZoomIn} label="Bigger" disabled={view.z >= MOST} onClick={() => zoom(view.z * 1.6)} />{screen.full && phone && <Quick icon={MessageSquarePlus} label="Write a note" onClick={start} />}{screen.full && !phone && <Quick icon={PanelRight} label={screen.side ? "Hide the notes" : "Show the notes"} on={screen.side} onClick={screen.onSide} />}<Quick icon={screen.full ? Minimize : Maximize} label={screen.full ? "Leave full screen (F)" : "Full screen (F)"} onClick={screen.onFull} /></span>
        </div>
        {children}
        </div>
      </div>
    </section>
  );
}
