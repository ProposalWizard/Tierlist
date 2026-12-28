/** Small pieces of the Results pages. */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { PLATFORM, type Kind, type Platform } from "../../../../shared/lists";
import { earlier, scoreSays } from "../../../../shared/reading";
import { timesShort, type Acc, type ResultRow, type Score } from "../../../../shared/results";
import { cx, PlatformMark, Thumb } from "../../kit";
import css from "./results.module.css";

/** The same function for as long as the page is open, doing what the newest one does: a part that is given it isn't drawn again for nothing. */
export function useSame<A extends unknown[], R>(fn: (...a: A) => R): (...a: A) => R { const now = useRef(fn); useLayoutEffect(() => { now.current = fn; }); return useCallback((...a: A) => now.current(...a), []); }
export function useNarrow(most = 860) { const q = `(max-width: ${most}px)`, tell = useCallback((f: () => void) => { const m = matchMedia(q); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [q]); return useSyncExternalStore(tell, () => matchMedia(q).matches); }

/** The colour of a result: green above normal, amber below, grey in between, by the number as it is shown. The number always stands beside it, so colour is never the only sign. */
export const heat = (x: number | null | undefined) => { if (x == null) return css.none; const t = +x.toFixed(1); return t >= 1.9 ? css.u3 : t >= 1.4 ? css.u2 : t >= 1.2 ? css.u1 : t >= 0.9 ? css.u0 : t >= 0.8 ? css.d1 : t >= 0.6 ? css.d2 : css.d3; };
/** "1.7x" on its colour, or a dash with the reason. Point at the one of a post to see what it is made of. */
export function Times({ of: s, kind, big }: { of: Score | Pick<Score, "times" | "why"> | null | undefined; kind?: Kind; big?: boolean }) {
  const t = s?.times, says = s && "against" in s ? scoreSays(s, kind) : s?.why || undefined; return <span className={cx(css.times, big && css.big, heat(t))} title={says}>{timesShort(t)}{t == null && <span className="sr">: {says ?? "too early to say"}</span>}</span>;
}
/** The older number an "x" is about, under it, when the newest one beside it says something else: "2,249 after 8 days". */
export function Then({ of: s, views }: { of: Score | null | undefined; views: number | null }) { const t = earlier(s, views); return t && <small className={css.then}>{t.replace(/ (\S+)$/, "\u00a0$1")}</small>; }
/** A dash that says why there is no number. */
export const Dash = ({ why }: { why: string }) => <span className={css.dash} title={why}><span aria-hidden>–</span><span className="sr">Not known: {why}</span></span>;

/** Words that open when you point at something, tap it, or tab to it. */
export function Hint({ says, children, className }: { says: ReactNode; children: ReactNode; className?: string }) {
  const at = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false), id = useId();
  useEffect(() => {
    const a = at.current, b = box.current; if (!open || !a || !b) return; b.showPopover();
    const r = a.getBoundingClientRect(), left = Math.max(8, Math.min(innerWidth - b.offsetWidth - 8, r.left)), below = r.bottom + 6 + b.offsetHeight < innerHeight - 8; b.style.left = `${left}px`; b.style.top = `${below ? r.bottom + 6 : r.top - b.offsetHeight - 6}px`;
    const away = (e: Event) => { if (e.type === "scroll" || !a.contains(e.target as Node)) setOpen(false); }; document.addEventListener("pointerdown", away); document.addEventListener("scroll", away, { capture: true, passive: true }); return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("scroll", away, { capture: true }); };
  }, [open]);
  return (
    <>
      <button type="button" ref={at} className={className} aria-describedby={open ? id : undefined} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(true); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(false); }} onClick={() => setOpen((o) => !o || matchMedia("(hover: hover)").matches)} onFocus={(e) => { if (e.target.matches(":focus-visible")) setOpen(true); }} onBlur={() => setOpen(false)} onKeyDown={(e) => { if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); } }}>{children}</button>
      {open && <div ref={box} id={id} popover="manual" role="tooltip" className={css.hint}>{says}</div>}
    </>
  );
}

/** What the marks of a chart mean. A mark and its words never part. */
export const Key = ({ of, figure }: { of: (readonly [string | undefined, string] | false)[]; figure?: boolean }) => { const T = figure ? "figcaption" : "p"; return <T className={css.key}>{of.map((x) => x && <span key={x[1]}><i className={x[0]} />{x[1]}</span>)}</T>; };

/** The platform's mark and the account's name, cut short with the whole name on hover. `as`: a shorter name, for tight places. */
export const AccountName = ({ a, as }: { a: Pick<Acc, "name" | "platform"> | null | undefined; as?: string }) => <span className={css.acc} title={a ? `${a.name}, ${PLATFORM[a.platform as Platform]?.name}` : undefined}>{a && <PlatformMark platform={a.platform} size={17} />}<span>{as ?? a?.name ?? "An old account"}</span></span>;
/** The picture of a post: the video's own one from the hub, else the platform's. */
export const Pic = ({ r, pictures, className }: { r: Pick<ResultRow, "videoId" | "thumb" | "title" | "kind">; pictures: Record<string, string>; className?: string }) => <Thumb src={(r.videoId && pictures[r.videoId]) || r.thumb} title={r.title} kind={r.kind} words={false} className={cx(css.pic, className)} />;
