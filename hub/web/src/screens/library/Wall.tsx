/** The wall of pictures that the Library, Edits and Ready to upload are made of: one card looks and behaves the same on all three. */
import { Images } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as Click, type ReactNode, type TouchEvent as Touch } from "react";
import { Link } from "wouter";
import type { Kind } from "../../../../shared/lists";
import { cx, Thumb } from "../../kit";
import { upOf } from "../../../../shared/stand";
import css from "./library.module.css";
import { layOut, rowsIn } from "./list";

/** Where a card goes, and which one of how many it is. */
export interface Spot { x: number; y: number; w: number; /** Of its picture, and of the words below it. */ high: number; under: number; nth: number; of: number }
/** A wide picture takes two places. */
export const isWide = (r: { width: number | null; height: number | null; video: { kind: Kind } }) => (r.width && r.height ? r.width > r.height * 1.15 : r.video.kind === "long");

/** The cards, in rows. Only the rows near the screen are drawn, so five hundred are as quick as twenty. `under` is how high the words below a picture can be, for all of them or for each (and how wide it is). */
export function Wall<R extends { id: string }>({ rows, wide, under, narrow, picking, more = false, further, busy = false, children }: { rows: readonly R[]; wide: (r: R) => boolean; under: number | ((r: R, w: number) => number); narrow: boolean; picking?: boolean; /** There are older ones to fetch when the end comes near. */ more?: boolean; further?: () => void; busy?: boolean; children: (r: R, at: Spot) => ReactNode }) {
  const box = useRef<HTMLUListElement>(null), end = useRef<HTMLDivElement>(null), [width, setWidth] = useState(0), [held, setHeld] = useState<string | null>(null);
  const lay = useMemo(() => layOut(rows.map(wide), width || 1000, { least: 200, under: typeof under === "number" ? under : (i, w) => under(rows[i]!, w), gap: narrow ? [12, 20] : [18, 24] }), [rows, wide, width, under, narrow]), [[from, to], setSeen] = useState<[number, number]>([0, 3]), now = useRef(lay); now.current = lay;
  useLayoutEffect(() => { const b = box.current!, fit = () => setWidth(b.clientWidth); fit(); const o = new ResizeObserver(fit); o.observe(b); return () => o.disconnect(); }, []);
  const look = useCallback(() => { const b = box.current; if (!b) return; const y = -b.getBoundingClientRect().top, h = innerHeight, n = rowsIn(now.current, y - h, y + h * 2); setSeen((o) => (o[0] === n[0] && o[1] === n[1] ? o : n)); }, []);
  useLayoutEffect(look, [look, lay]); useEffect(() => { let f = 0; const on = () => { f ||= requestAnimationFrame(() => { f = 0; look(); }); }; addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); return () => { cancelAnimationFrame(f); removeEventListener("scroll", on); removeEventListener("resize", on); }; }, [look]);
  useEffect(() => { const e = end.current; if (!e || !more || busy || !further) return; const o = new IntersectionObserver((x) => { if (x.some((i) => i.isIntersecting)) further(); }, { rootMargin: "1200px" }); o.observe(e); return () => o.disconnect(); }, [more, busy, further]);
  return (
    <>
      <ul ref={box} className={cx(css.grid, picking && css.picking)} style={{ height: lay.high }} onFocus={(e) => setHeld((e.target as HTMLElement).closest("li")?.dataset.id ?? null)}>
        {width > 0 && rows.map((r, i) => { const p = lay.places[i]!; return (p.row < from || p.row > to) && r.id !== held ? null : children(r, { x: p.x, y: lay.tops[p.row]!, w: p.w, high: lay.pics[p.row]!, under: lay.unders[p.row]!, nth: i + 1, of: rows.length }); })}
      </ul>
      {(more || busy) && <div ref={end} className={css.end}>{busy && "Loading older files"}</div>}
    </>
  );
}

/** One file on the wall: its picture, which plays when you rest on it, its number and title, and whatever the page says about it. A tap opens it. */
export function FilmCard({ id, at, v, file, href, label, tall, chosen, onPress, still, corner, children, menu }: {
  id: string; at: Spot; v: { code: string; title: string; kind: Kind; stage: string; postState?: string | null }; file: { urls: readonly { type: string; url: string }[]; poster: string | null; seconds: number | null }; href: string; /** Read out for the whole card. */ label: string;
  /** All of the card, picture and words. Given when something stands at its bottom edge. */ tall?: number; chosen?: boolean; /** Before the tap opens it. */ onPress?: (e: Click) => void; /** Doesn't play. */ still?: boolean; /** On the picture. */ corner?: ReactNode; children: ReactNode; menu?: ReactNode;
}) {
  const film = file.urls[0]?.type.startsWith("video/") ? file.urls[0].url : null, [play, watch] = usePreview(!!film && !still);
  return (
    <li className={cx(css.card, chosen && css.chosen)} style={{ left: at.x, top: at.y, width: at.w, height: tall }} data-id={id} aria-setsize={at.of} aria-posinset={at.nth} onMouseEnter={watch.enter} onMouseLeave={watch.stop}>
      <Link href={href} className={css.whole} title={v.title.length > 44 ? v.title : undefined} aria-label={label} onClickCapture={(e: Click) => { if (watch.held(e)) return; onPress?.(e); }} onTouchStart={watch.down} onTouchMove={watch.move} onTouchEnd={watch.up} onTouchCancel={watch.stop} onContextMenu={(e: Click) => { if (play) e.preventDefault(); }} />
      <div className={css.pic} style={{ height: at.high }}>
        <Thumb up={upOf(v)} src={file.poster} title={v.title} kind={v.kind} seconds={play ? null : file.seconds} />
        {play && <video src={film!} muted loop autoPlay playsInline tabIndex={-1} aria-hidden ref={(el) => { if (el) el.muted = true; }} />}
        {file.urls.length > 1 && <span className={css.count}><Images aria-hidden />{file.urls.length}</span>}
        {corner}
      </div>
      <b className={css.title}><span>{v.code}</span> {v.title}</b>
      {children}
      {menu}
    </li>
  );
}

/** A silent look at the video: rest the mouse on it, or hold it on a phone. Nothing is fetched before that. */
function usePreview(can: boolean) {
  const [play, setPlay] = useState(false), t = useRef(0), from = useRef<[number, number] | null>(null), was = useRef(false), on = useRef(can); on.current = can && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  useEffect(() => () => clearTimeout(t.current), []); useEffect(() => { if (!can) { clearTimeout(t.current); setPlay(false); } }, [can]);
  const watch = useMemo(() => {
    const start = (ms: number) => { clearTimeout(t.current); t.current = window.setTimeout(() => { if (on.current) { was.current = !!from.current; setPlay(true); } }, ms); }, stop = () => { clearTimeout(t.current); from.current = null; setPlay(false); };
    return { enter: () => { if (matchMedia("(hover: hover)").matches) start(220); }, stop, down: (e: Touch) => { const p = e.touches[0]!; from.current = [p.clientX, p.clientY]; was.current = false; start(380); }, move: (e: Touch) => { const p = e.touches[0]!, o = from.current; if (o && Math.hypot(p.clientX - o[0], p.clientY - o[1]) > 12) stop(); }, up: stop, /** The tap that ends a hold doesn't open the video. */ held: (e: Click) => { if (!was.current) return false; was.current = false; e.preventDefault(); e.stopPropagation(); return true; } };
  }, []);
  return [play && can, watch] as const;
}
