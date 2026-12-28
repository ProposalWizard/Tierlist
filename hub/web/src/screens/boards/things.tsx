/** What lies on the whiteboard, drawn. Each thing listens only to its own changes, and moving one never draws another again. */
import { ArrowUpRight, Globe, ImageOff, Maximize2, Play, RotateCw } from "lucide-react";
import { createContext, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import { around, mergeWords, near, placeIn, type BoardData, type Rect } from "../../../../shared/board";
import { idFromLink, isShortLink, siteOf, SITE_NAMES } from "../../../../shared/link";
import { cx, PlatformMark, StageMark, Thumb } from "../../kit";
import { useQ } from "../../lib/hub";
import css from "./board.module.css";
import { FIELD, type Desk } from "./desk";
import { arrowPaths, penPath, wordsAt, wordsWide } from "./geo";
import type { Thing } from "./store";

/** The file from this device, while (and after) it goes up. */
const useLocal = (desk: Desk, id: string) => useSyncExternalStore(useMemo(() => desk.store.on(id), [desk, id]), () => desk.store.local.get(id));
const DeskC = createContext<Desk | null>(null); export const DeskProvider = DeskC.Provider;
export const useDesk = () => useContext(DeskC)!;
/** Draws again when this answer changes. */
export const useOf = <V,>(desk: Desk, get: () => V): V => useSyncExternalStore(desk.on, get);
/** Is it picked, written in, pointed at, hidden? */
function useMark(desk: Desk, id: string) { const s = useSyncExternalStore(useMemo(() => desk.of(id), [desk, id]), () => desk.state(id)); return { picked: !!(s & 1), writing: !!(s & 2), over: !!(s & 4), away: !!(s & 8) }; }

const looks = (a: Thing, b: Thing) => a.kind === b.kind && a.w === b.w && a.h === b.h && (a.data === b.data || JSON.stringify(a.data) === JSON.stringify(b.data));
/** One thing. Where it lies is left out on purpose: that is put on the page directly, see usePlace. */
function useThing(desk: Desk, id: string): Thing | undefined {
  const last = useRef<Thing | undefined>(undefined), { store } = desk;
  return useSyncExternalStore(useMemo(() => store.on(id), [store, id]), () => { const t = store.shown.get(id), was = last.current; if (t && was && was.id === t.id && looks(was, t)) return was; return (last.current = t); });
}
/** Boxes lie at the back, big ones behind small ones. Then arrows, then everything else in its own order. */
const layer = (t: Thing) => (t.kind === "box" ? 50_000 - Math.round(Math.log2(Math.max(1, t.w * t.h)) * 1000) : t.kind === "arrow" ? 60_000 : 1_100_000 + Math.round(t.z));
function usePlace(desk: Desk, id: string, el: RefObject<HTMLElement | SVGSVGElement | null>) {
  useLayoutEffect(() => { const { store } = desk, put = () => { const r = store.rect(id), t = store.shown.get(id), e = el.current; if (!r || !t || !e) return; e.style.transform = `translate(${r.x}px, ${r.y}px)`; const z = String(layer(t)); if (e.style.zIndex !== z) e.style.zIndex = z; }; put(); return store.on(id)(put); }, [desk, id, el]);
}
/** Its size is watched for as long as it is on the page. (Only then: watching it anew in the middle of a measurement makes the browser complain.) */
function useSize(desk: Desk, el: RefObject<HTMLElement | null>, on: boolean) { useLayoutEffect(() => { const e = el.current, s = desk.sizer; if (!on || !e || !s) return; s.observe(e); return () => queueMicrotask(() => { if (!e.isConnected) s.unobserve(e); }); }, [desk, el, on]); }

/* ---------------------------------------------------------------- words */
/** Words, and the same place to write them in: nothing jumps when you start. */
function Words({ t, writing, hint, className, label }: { t: Thing; writing: boolean; hint?: string; className?: string; label: string }) {
  const field = FIELD[t.kind]!, text = typeof t.data[field] === "string" ? (t.data[field] as string) : "", under = useRef<HTMLParagraphElement>(null);
  if (!writing) return text ? <p className={cx(css.words, className)}>{text}{text.endsWith("\n") && "\u200b"}</p> : hint ? <p className={cx(css.words, css.hint, className)}>{hint}</p> : null;
  return <div className={cx(css.words, css.writing, className)}><p ref={under} aria-hidden>{`${text || (hint ?? "")}\u200b`}</p><Writer id={t.id} field={field} text={text} hint={hint} label={label} under={under} /></div>;
}
function Writer({ id, field, text, hint, label, under }: { id: string; field: "text" | "title"; text: string; hint?: string; label: string; under: RefObject<HTMLParagraphElement | null> }) {
  const desk = useDesk(), { store } = desk, el = useRef<HTMLTextAreaElement>(null), last = useRef(text), composing = useRef(false), busy = useRef(false);
  const put = (v: string) => { const e = el.current!, a = placeIn(e.value, v, e.selectionStart), b = placeIn(e.value, v, e.selectionEnd); e.value = v; e.setSelectionRange(a, b); };
  /** Mine and what came in from someone else, brought together. While a phone is still making a word, the box itself is left alone. */
  const sync = () => {
    const e = el.current; if (!e || busy.current) return; busy.current = true; const mine = e.value, now = store.shown.get(id)?.data[field], theirs = typeof now === "string" ? now : "", both = theirs === last.current ? mine : mergeWords(last.current, theirs, mine);
    if (both !== theirs) store.set(id, { data: { [field]: both } }); if (both !== mine && !composing.current) put(both); last.current = e.value; busy.current = false;
  };
  /** Where the next letter comes: worked out from the words underneath, which lie in exactly the same place. */
  const follow = () => {
    const e = el.current, p = under.current?.firstChild; if (!e || !p || p.nodeType !== 3 || e.value !== text || document.activeElement !== e) return; const n = p.textContent!.length, at = Math.min(e.value ? e.selectionEnd : 0, n), r = document.createRange();
    r.setStart(p, Math.max(0, at - (at === n ? 1 : 0))); r.setEnd(p, Math.min(n, at + 1)); const all = r.getClientRects(), box = all[all.length - 1]; if (box) desk.follow(box);
  };
  useLayoutEffect(() => { const e = el.current!; e.value = text; e.focus({ preventScroll: true }); e.setSelectionRange(text.length, text.length); }, []); // eslint-disable-line
  useLayoutEffect(follow, [text]); // eslint-disable-line
  useEffect(() => store.on(id)(() => { if (!composing.current) sync(); }), [store, id]); // eslint-disable-line
  useEffect(() => { const v = window.visualViewport; v?.addEventListener("resize", follow); return () => v?.removeEventListener("resize", follow); }); // the keyboard came up
  return (
    <textarea ref={el} data-live rows={1} defaultValue={text} placeholder={hint} aria-label={label} spellCheck maxLength={20_000} onInput={() => { const was = last.current; sync(); desk.grew(id, was, last.current); }} onKeyDown={desk.writeKey} onSelect={follow}
      onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; sync(); }}
      onBlur={(e) => { const to = e.relatedTarget as Element | null; if (to ? !to.closest("[data-board-tools], [popover]") : desk.touch && document.hasFocus()) desk.done(); }} />
  );
}

/* ---------------------------------------------------------------- the things */
export const Item = memo(function Item({ id }: { id: string }) {
  const kind = useDesk().store.shown.get(id)?.kind; return kind === "arrow" ? <ArrowThing id={id} /> : kind === "pen" ? <PenThing id={id} /> : kind ? <Plain id={id} /> : null;
});
export const NAMES = { note: "Note", text: "Words", box: "Box", image: "Picture", link: "Link", video: "Video", arrow: "Arrow", pen: "Line" } as const;
function Plain({ id }: { id: string }) {
  const desk = useDesk(), t = useThing(desk, id), el = useRef<HTMLDivElement>(null), { picked, writing, over } = useMark(desk, id), there = !!t;
  usePlace(desk, id, el); useSize(desk, el, there && t.kind !== "box"); if (!t) return null;
  const d = t.data as Record<string, unknown>, free = t.kind === "text" && !d.wrap, style: CSSProperties = { width: free ? undefined : t.w, height: t.kind === "box" ? t.h : undefined, minHeight: t.kind === "note" && typeof d.tall === "number" ? d.tall : undefined };
  return (
    <div ref={el} className={cx(css.thing, css[t.kind])} style={style} data-thing={id} data-kind={t.kind} data-colour={typeof d.colour === "string" ? d.colour : undefined} data-big={t.kind === "text" ? String(d.size ?? "m") : undefined} data-free={free || undefined} data-picked={picked || undefined} data-writing={writing || undefined} data-over={over || undefined} role="group" aria-label={NAMES[t.kind]}>
      {t.kind === "note" ? <Words t={t} writing={writing} hint={typeof d.hint === "string" ? d.hint : writing ? "Write something" : undefined} label="Note" />
        : t.kind === "text" ? <Words t={t} writing={writing} hint={writing ? "Write something" : undefined} label="Words" />
        : t.kind === "box" ? <div data-grip className={css.name}><Words t={t} writing={writing} hint={writing || picked ? "Name this box" : undefined} label="Name of this box" /></div>
        : t.kind === "image" ? <Picture t={t} writing={writing} /> : t.kind === "link" ? <LinkCard t={t} writing={writing} /> : <VideoCard t={t} writing={writing} />}
    </div>
  );
}

function Picture({ t, writing }: { t: Thing; writing: boolean }) {
  const desk = useDesk(), d = t.data as Partial<BoardData["image"]>, local = useLocal(desk, t.id), src = local?.src ?? desk.store.links[d.fileId ?? ""], [bad, setBad] = useState<string | null>(null), gone = !src || bad === src;
  return (
    <>
      <div className={css.still} style={{ aspectRatio: String(d.ratio || 1.5) }}>
        {gone ? <span className={css.none}><ImageOff aria-hidden />This picture can't be shown</span> : <img src={src} alt={d.text || d.name || "Picture"} draggable={false} decoding="async" onError={() => { setBad(src); if (!local) desk.host.stale(); }} />}
        <Upload t={t} />
      </div>
      <Words t={t} writing={writing} hint={writing ? "Write under it" : undefined} className={css.under} label="Words under the picture" />
    </>
  );
}
/** What is said over a file that is still going up, or that did not arrive. */
function Upload({ t }: { t: Thing }) {
  const desk = useDesk(), local = useLocal(desk, t.id); if (!local || !desk.store.isEarly(t.id)) return null;
  return local.bad ? <div className={css.failed}><p>{local.bad}</p>{local.again && <button type="button" data-live onClick={local.again}><RotateCw aria-hidden />Try again</button>}</div> : <span className={css.going} role="status">Saving</span>;
}

const word = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
/** A web address as something you can read: the words in it, or the site's name. */
export function readable(url: string): { title: string; site: string } {
  try {
    const u = new URL(url), site = u.hostname.replace(/^www\./, ""), known = siteOf(url), who = /\/(@[\w.-]+)/.exec(u.pathname)?.[1];
    if (known !== "web") { const name = SITE_NAMES[known] ?? "Web"; return { title: who ? `${who} on ${name}` : idFromLink(url) || isShortLink(url) ? `${name} ${/\/shorts\//.test(url) ? "Short" : /\/reels?\//.test(url) ? "reel" : known === "x" || /\/p\//.test(url) ? "post" : "video"}` : name, site }; }
    const last = word(u.pathname.split("/").filter(Boolean).pop() ?? "").replace(/\.\w{2,5}$/, "").replace(/[-_+]+/g, " ").trim(), words = last.split(" ").filter((w) => /[a-z]{2}/i.test(w)); return { title: words.length > 1 ? last[0]!.toUpperCase() + last.slice(1) : site, site };
  } catch { return { title: url, site: "" }; }
}
/** A button on a thing. A tap is worked out by the whiteboard itself, so you can still drag the thing by it; the click here is only for the keyboard. */
function Press({ id, what, label, className, children }: { id: string; what: "show" | "open"; label: string; className?: string; children: ReactNode }) { const desk = useDesk(); return <button type="button" data-press={what} className={className} title={label} aria-label={label} onClick={(e) => { if (e.detail === 0) desk.act(id, what); }}>{children}</button>; }
/** Where a link really leads, and the picture the hub found for it. */
const leads = (t: Thing) => { const d = t.data as Partial<BoardData["link"]>; return d.found?.url ?? d.url ?? ""; };
const foundPic = (desk: Desk, t: Thing) => desk.store.links[(t.data as Partial<BoardData["link"]>).found?.picId ?? ""];
function LinkCard({ t, writing }: { t: Thing; writing: boolean }) {
  const d = t.data as Partial<BoardData["link"]>, r = readable(leads(t)), site = siteOf(leads(t)), title = d.found?.title ?? r.title, pic = foundPic(useDesk(), t), [bad, setBad] = useState<string | null>(null);
  return <div className={css.card}><span className={cx(css.mark, pic && bad !== pic && css.pic)}>{pic && bad !== pic ? <img src={pic} alt="" draggable={false} decoding="async" onError={() => setBad(pic)} /> : site === "web" ? <Globe aria-hidden /> : <PlatformMark platform={site} size={20} />}</span><div>{writing || d.title ? <Words t={t} writing={writing} hint={title} className={css.title} label="Name of this link" /> : <b className={css.title}>{title}</b>}<span className={css.sub}><span className="cut">{r.site}</span></span></div><Press id={t.id} what="open" label={`Open ${r.site}`} className={css.open}><ArrowUpRight aria-hidden /></Press></div>;
}

/** The picture YouTube itself makes for each of its videos, until the hub has its own. */
const still = (url: string) => { const id = siteOf(url) === "youtube" ? idFromLink(url) : null; return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null; };
type Shape = "short" | "long" | "static";
const ratioOf = (t: Thing, kind: Shape) => (typeof t.data.ratio === "number" && t.data.ratio > 0.2 ? t.data.ratio : kind === "long" ? 16 / 9 : kind === "static" ? 1 : 9 / 16);
function VideoCard({ t, writing }: { t: Thing; writing: boolean }) {
  const d = t.data as Partial<BoardData["video"]>; return d.swipeId ? <Example t={t} id={d.swipeId} writing={writing} /> : d.videoId ? <OurVideo t={t} id={d.videoId} writing={writing} /> : d.fileId || !d.url ? <FileVideo t={t} writing={writing} /> : <LinkVideo t={t} writing={writing} />;
}
interface CardProps { t: Thing; writing: boolean; title: string; pic?: string | null; /** Its own first picture is shown. */ video?: string | null; kind: Shape; mark: ReactNode; foot?: ReactNode; open?: string }
function Card({ t, writing, title, pic, kind, mark, foot, open, video }: CardProps) {
  return (
    <>
      <div className={css.still} style={{ aspectRatio: String(ratioOf(t, kind)) }}>
        {video ? <video src={`${video}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden /> : <Thumb src={pic} title={title} kind={kind} words={false} style={{ width: "100%", height: "100%", borderRadius: 0 }} />}
        <Press id={t.id} what="show" label={kind === "static" ? `Show ${title}` : `Play ${title}`} className={css.play}>{kind === "static" ? <Maximize2 aria-hidden /> : <Play aria-hidden />}</Press><Upload t={t} />
      </div>
      <div className={css.card}><div><b className={css.title}>{title}</b><span className={css.sub}>{mark}{foot}</span></div>{open && <Press id={t.id} what="open" label={open} className={css.open}><ArrowUpRight aria-hidden /></Press>}</div>
      <Words t={t} writing={writing} hint={writing ? "Write under it" : undefined} className={css.under} label="Words under the video" />
    </>
  );
}
function Example({ t, id, writing }: { t: Thing; id: string; writing: boolean }) {
  const q = useQ("swipe.many", { ids: [id] }), s = q.data?.[0]; if (!s) return <Card t={t} writing={writing} title={q.data ? "This example is gone" : "Example"} kind="short" mark="From the swipe file" />;
  return <Card t={t} writing={writing} title={s.title} pic={s.thumb ?? s.thumbUrl} kind={s.kind ?? "short"} mark={<PlatformMark platform={s.platform} size={15} />} foot={<span className="cut">{s.author ?? "Example"}</span>} open="Open it in the swipe file" />;
}
function OurVideo({ t, id, writing }: { t: Thing; id: string; writing: boolean }) {
  const q = useQ("videos.list", {}), v = q.data?.find((x) => x.id === id); if (!v) return <Card t={t} writing={writing} title={q.data ? "This video was put away" : "Our video"} kind="short" mark="Our video" open="Open this video" />;
  return <Card t={t} writing={writing} title={v.title} pic={v.poster} kind={v.kind} mark={<span className="nums">{v.code}</span>} foot={<StageMark stage={v.stage} />} open="Open this video" />;
}
function LinkVideo({ t, writing }: { t: Thing; writing: boolean }) { const url = leads(t), r = readable(url), site = siteOf(url), d = t.data as Partial<BoardData["video"]>; return <Card t={t} writing={writing} title={d.title ?? d.found?.title ?? r.title} pic={foundPic(useDesk(), t) ?? still(url)} kind={ratioOf(t, "long") > 1 ? "long" : "short"} mark={<PlatformMark platform={site} size={15} />} foot={<span className="cut">{d.found?.by ?? r.site}</span>} open={`Open on ${SITE_NAMES[site] ?? r.site}`} />; }
function FileVideo({ t, writing }: { t: Thing; writing: boolean }) { const desk = useDesk(), local = useLocal(desk, t.id), d = t.data as Partial<BoardData["video"]>; return <Card t={t} writing={writing} title={d.title ?? "Video"} video={local?.src ?? desk.store.links[d.fileId ?? ""]} kind={ratioOf(t, "long") > 1 ? "long" : "short"} mark="Dropped here" />; }

function PenThing({ id }: { id: string }) {
  const desk = useDesk(), t = useThing(desk, id), el = useRef<SVGSVGElement>(null), { picked } = useMark(desk, id); usePlace(desk, id, el); const d = t?.data as Partial<BoardData["pen"]> | undefined, path = useMemo(() => penPath(d?.points ?? []), [d?.points]), wide = d?.size ?? 4; if (!t) return null;
  return <svg ref={el} className={cx(css.thing, css.ink)} data-kind="pen" data-colour={d?.colour} data-picked={picked || undefined} role="img" aria-label="Drawn line"><path d={path} className={css.halo} strokeWidth={wide + 7} /><path d={path} strokeWidth={wide} /><path d={path} data-thing={id} className={css.hit} strokeWidth={Math.max(18, wide + 12)} /></svg>;
}
function ArrowThing({ id }: { id: string }) {
  const desk = useDesk(), t = useThing(desk, id), el = useRef<HTMLDivElement>(null), says = useRef<HTMLDivElement>(null), { picked, writing, away } = useMark(desk, id), words = writing || !!t?.data.text, there = !!t;
  useLayoutEffect(() => {
    const { store } = desk, big = { w: 0, h: 0 }, draw = () => { const now = store.shown.get(id), e = el.current; if (now?.kind !== "arrow" || !e) return; const c = store.arrow(now), { line, head } = arrowPaths(c, { x: 0, y: 0 }); e.querySelectorAll("[data-line]").forEach((p) => p.setAttribute("d", line)); e.querySelector("[data-head]")!.setAttribute("d", head); if (says.current) { const m = wordsAt(c, big.w, big.h); says.current.style.maxWidth = `${wordsWide(c)}px`; says.current.style.transform = `translate(${m.x}px, ${m.y}px) translate(-50%, -50%)`; } };
    draw(); const off = store.on(id)(draw), e = says.current; if (!e) return off;
    const grown = new ResizeObserver(() => { big.w = e.offsetWidth; big.h = e.offsetHeight; draw(); }); grown.observe(e); return () => { off(); grown.disconnect(); };
  }, [desk, id, words, there]);
  if (!t) return null;
  return (
    <div ref={el} className={css.arrow} data-kind="arrow" data-colour={typeof t.data.colour === "string" ? t.data.colour : undefined} data-picked={picked || undefined} hidden={away}>
      <svg className={css.ink} role="img" aria-label="Arrow"><path data-line className={css.halo} strokeWidth={9} /><path data-line strokeWidth={2.5} /><path data-head className={css.head} /><path data-line data-thing={id} className={css.hit} strokeWidth={22} /></svg>
      {words && <div ref={says} className={css.says} data-thing={id}><Words t={t} writing={writing} hint={writing ? "Words" : undefined} label="Words on the arrow" /></div>}
    </div>
  );
}

/* ---------------------------------------------------------------- only what is in sight */
const within = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h, FEW = 80;
export function Things() {
  const desk = useDesk(), { store, view } = desk, [ids, setIds] = useState<string[]>([]), sheet = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let wait = 0, last = 0, now: string[] = [], zone: { r: Rect; k: number } | null = null, under: Rect | null = null;
    // One sheet you can't see lies under everything. Without it the browser gives things that lie far apart a layer each (84 for 500 things), and every move costs six times as much.
    const lay = (r: Rect | null) => { const e = sheet.current; if (!e || !r || (under && within(r, under))) return; under = { x: r.x - 900, y: r.y - 900, w: r.w + 1800, h: r.h + 1800 }; Object.assign(e.style, { left: `${under.x}px`, top: `${under.y}px`, width: `${under.w}px`, height: `${under.h}px` }); };
    const look = () => {
      wait = 0; last = performance.now(); const all = store.size <= FEW, r = view.sight(0.5); zone = { r, k: view.k }; const lie = [...store.shown.keys()].map((id) => [id, store.rect(id)!] as const); lay(around(lie.map(([, b]) => b)));
      const next = lie.filter(([id, b]) => all || id === desk.writing || (desk.busy && desk.picked.has(id)) || near(b, r)).map(([id]) => id).sort(); if (next.length !== now.length || next.some((x, i) => x !== now[i])) setIds((now = next));
    };
    const soon = () => { wait ||= requestAnimationFrame(look); };
    const moved = () => { if (store.size > FEW && (!zone || !within(view.sight(0.05), zone.r) || view.k > zone.k * 1.7)) soon(); };
    const changed = () => { if (performance.now() - last > 300) soon(); }; look();
    // A new thing you write in is there before the press ends, so the first letter lands in it.
    const write = () => { if (desk.writing && !now.includes(desk.writing)) look(); };
    const off = [store.on("list")(soon), store.on("any")(changed), view.on(moved), desk.on(write)]; return () => { off.forEach((f) => f()); cancelAnimationFrame(wait); };
  }, [desk, store, view]);
  return <><div ref={sheet} className={css.sheet} aria-hidden />{ids.map((id) => <Item key={id} id={id} />)}</>;
}
