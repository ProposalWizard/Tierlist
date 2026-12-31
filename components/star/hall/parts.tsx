"use client";

/** What all three new Halls share (card E5): the pictures, the buttons, and the parts of a legend's own page. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Legend, LegendMoment, LegendTrophy } from "@/lib/star/hall/legend";
import { count, inHisShirt, TROPHY_TALL } from "@/lib/star/hall/legend";
import { shirtPicture } from "@/lib/star/hall/shirt";
import type { KitDesign } from "@/lib/star/menu/career/look";
import { wholeYou, youLook } from "@/lib/star/youPicture/look";
import YouPicture, { useYouPicture } from "../YouPicture";

export interface HallWays {
  onBack: () => void; backLabel: string; onBoard: () => void;
  /** With one of your own in place already, or none. */
  onCompare: (id?: string) => void;
}
export interface LegendWays { onShare: () => void; onWhole: () => void; onRemove?: () => void; onGoal: (m: LegendMoment) => void; onCompare: () => void; onBack: () => void }

export const style = (o: Record<string, string | number | undefined>) => o as CSSProperties;

export function Gold({ children, onClick, small }: { children: ReactNode; onClick: () => void; small?: boolean }) {
  return <button type="button" className={`hf-gold${small ? " hf-gold-s" : ""}`} onClick={onClick}><span>{children}</span></button>;
}

const ICONS: Record<string, ReactNode> = {
  back: <path d="M15 5l-7 7 7 7" />, board: <path d="M4 20v-6h5v6M9.500 20V9h5v11M15 20v-8h5v8M12 3.200v2.600" />, compare: <path d="M12 4v16M7 20h10M5 7.500h14M5 7.500l-2.600 6h5.200zM19 7.500l-2.600 6h5.200z" />,
  more: <path d="M9.500 5.500L16 12l-6.500 6.500" />,
  share: <path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v7.500h14V12" />, book: <path d="M5 4.500h9.500a4 4 0 014 4V20H8.500A3.500 3.500 0 015 16.500zM8.500 9h6M8.500 12.500h6" />, play: <path d="M8 5.500v13l11-6.500z" fill="currentColor" />,
};
export const Icon = ({ name }: { name: keyof typeof ICONS | string }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONS[name]}</svg>;

/** The bar at the foot of every page of the Hall. */
export function Bar({ items }: { items: { icon: string; label: string; onClick: () => void }[] }) {
  return <nav className="hf-bar">{items.map((b) => <button key={b.label} type="button" onClick={b.onClick}><Icon name={b.icon} /><span>{b.label}</span></button>)}</nav>;
}
export const hallBar = (w: HallWays) => <Bar items={[{ icon: "back", label: w.backLabel, onClick: w.onBack }, { icon: "board", label: "Leaderboard", onClick: w.onBoard }, { icon: "compare", label: "Compare", onClick: () => w.onCompare() }]} />;
export const legendBar = (w: LegendWays, back = "The Hall") => <Bar items={[{ icon: "back", label: back, onClick: w.onBack }, { icon: "share", label: "Share", onClick: w.onShare }, { icon: "compare", label: "Compare", onClick: w.onCompare }, { icon: "book", label: "Whole career", onClick: w.onWhole }]} />;

/** The words that fit: a very long name gets smaller letters, never a second screen. */
export const nameSize = (n: string) => (n.length > 17 ? 0.5 : n.length > 13 ? 0.62 : n.length > 10 ? 0.84 : 1);

/** A device with no 3D: his own shirt stands where he would, never a flat drawing of him. */
const InHisPlace = ({ l, className }: { l: Legend; className: string }) => <Shirt kit={l.kit} name={l.last} number={l.number} className={`hf-instead ${className}`} />;

/** Several men are drawn one after the other here: the shirt only stands in when nobody is coming. */
const LATE_MS = 20000;

/** His own 3D player, all of him (boots on the floor of the picture). */
export function Him({ l, className = "" }: { l: Legend; className?: string }) {
  const url = useYouPicture(wholeYou(youLook(inHisShirt(l), "leg")), LATE_MS);
  // eslint-disable-next-line @next/next/no-img-element
  if (url && url !== "wait") return <img className={`hf-him ${className}`} src={url} alt="" draggable={false} data-him="ready" />;
  if (url === "wait") return <i className={`hf-him ${className}`} data-him="wait" />;
  return <InHisPlace l={l} className={className} />;
}
/** Head to shins, on nothing. */
export function HimClose({ l, className = "" }: { l: Legend; className?: string }) {
  const url = useYouPicture(youLook(inHisShirt(l), "leg"), LATE_MS);
  // eslint-disable-next-line @next/next/no-img-element
  if (url && url !== "wait") return <img className={`hf-close ${className}`} src={url} alt="" draggable={false} data-him="ready" />;
  if (url === "wait") return <i className={`hf-close ${className}`} data-him="wait" />;
  return <InHisPlace l={l} className={className} />;
}
/** Him at the ground he reached. */
export const HimAtHome = ({ l }: { l: Legend }) => <YouPicture career={inHisShirt(l)} painted={<div className="you-pic hf-no3d" data-you="painted"><InHisPlace l={l} className="hf-instead-home" /></div>} />;

/** A shirt off his back. */
export function Shirt({ kit, name, number, className = "", high }: { kit: KitDesign; name: string; number: number | null; className?: string; high?: number }) {
  const [url, setUrl] = useState<string | null>(null), box = useRef<HTMLSpanElement>(null), key = JSON.stringify([kit, name, number, high]);
  useEffect(() => {
    let live = true;
    const font = getComputedStyle(box.current ?? document.body).getPropertyValue("--font-pitch").trim() || "Impact";
    shirtPicture({ kit, name, number, font, high }).then((u) => { if (live) setUrl(u); }).catch(() => {});
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // eslint-disable-next-line @next/next/no-img-element
  return <span ref={box} className={`hf-shirt ${className}`} data-shirt={url ? "ready" : "wait"}>{url && <img src={url} alt="" draggable={false} />}</span>;
}

// eslint-disable-next-line @next/next/no-img-element
export const Trophy = ({ t, className = "" }: { t: LegendTrophy; className?: string }) => <img className={`hf-trophy ${className}`} style={style({ "--tall": TROPHY_TALL[t.shape] })} src={t.pic} alt="" draggable={false} />;

/** Every trophy he won, each once, with how many. */
export function TrophyShelf({ l, per = 3 }: { l: Legend; per?: number }) {
  if (!l.trophies.length) return <p className="hf-none">No trophies. The next one has something to prove.</p>;
  const rows: LegendTrophy[][] = [];
  for (let i = 0; i < l.trophies.length; i += per) rows.push(l.trophies.slice(i, i + per));
  return (
    <div className="hf-shelves">{rows.map((r, i) => (
      <ul key={i} className="hf-shelf">{r.map((t) => <li key={t.name} aria-label={`${t.name}, ${t.count}`}><Trophy t={t} /><b>{t.count}</b><span>{t.name}</span></li>)}</ul>
    ))}</div>
  );
}

export function Moments({ l, onGoal }: { l: Legend; onGoal: LegendWays["onGoal"] }) {
  if (!l.moments.length) return null;
  return (
    <ul className="hf-moments">{l.moments.map((m) => {
      const inside = <><b>{m.big}</b><span>{m.line.replace(/(\d)-(\d)/g, "$1\u2011$2")}</span>{m.goal && <i><Icon name={m.goal.clipId ? "play" : "more"} /></i>}</>;
      return <li key={m.id}>{m.goal ? <button type="button" onClick={() => onGoal(m)} aria-label={`${m.big}, ${m.line}`}>{inside}</button> : <div>{inside}</div>}</li>;
    })}</ul>
  );
}

export const clubLine = (c: Legend["clubs"][number]) => `${count(c.goals, "goal")} in ${count(c.apps, "game")}`;
export const RemoveLine = ({ onRemove }: { onRemove?: () => void }) => (onRemove ? <button type="button" className="hf-remove" onClick={onRemove}>Take him out of the Hall</button> : null);

/** Reduced motion, or no wish for 3D: the pictures only. */
export function useStill(): boolean {
  const [still, setStill] = useState(true);
  useEffect(() => { const q = matchMedia("(prefers-reduced-motion: reduce)"), on = () => setStill(q.matches); on(); q.addEventListener("change", on); return () => q.removeEventListener("change", on); }, []);
  return still;
}
/** The size of a box on screen, measured; null before the first look. */
export function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null), [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const read = () => setSize((s) => { const w = el.clientWidth, h = el.clientHeight; return s && s.w === w && s.h === h ? s : { w, h }; });
    read(); const o = new ResizeObserver(read); o.observe(el); return () => o.disconnect();
  }, []);
  return [ref, size] as const;
}
