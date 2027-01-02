/** Showing things: pictures, people, platforms, stages, empty screens, waiting. */
import type { UseQueryResult } from "@tanstack/react-query";
import { ArrowLeft, Check, CircleAlert, CircleCheck, Clapperboard, Copy, FlaskConical, Globe, Image, Info, RotateCw, Smartphone, TriangleAlert, type LucideIcon } from "lucide-react";
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "wouter";
import { KIND_NAMES, PLATFORM, STAGE_NAMES, type Kind, type Platform, type Stage } from "../../../shared/lists";
import { SITE_NAMES } from "../../../shared/link";
import { clip } from "../../../shared/time";
import { saying } from "../lib/api";
import { usePeople } from "../lib/me";
import { Button, cx } from "./controls";
import css from "./kit.module.css";
import { LOGOS } from "./logos";
import { toast } from "./toast";

/** The head of a page: title, one line under it, buttons on the right. */
export function Top({ title, sub, children, back }: { title: ReactNode; sub?: ReactNode; children?: ReactNode; back?: { href: string; label: string } }) {
  return <>{back && <Back {...back} />}<header className={css.top}><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row">{children}</div>}</header></>;
}
/** Always top left. */
export const Back = ({ href, label }: { href: string; label: string }) => <Link href={href} className={css.back}><ArrowLeft aria-hidden />{label}</Link>;

/** An empty screen says one useful line and offers the next step. */
export const Empty = ({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) => <div className={css.empty}>{title && <h3>{title}</h3>}<p>{children}</p>{action}</div>;
export const Wait = ({ lines = 4 }: { lines?: number }) => <div className={css.wait} role="status" aria-label="Loading">{Array.from({ length: lines }, (_, i) => <i key={i} style={{ width: `${[92, 74, 85, 60, 78][i % 5]}%` }} />)}</div>;
/** A line of news in a soft box: tone "good", "warn", "bad" or none. */
export function Notice({ tone, children, action, icon }: { tone?: "good" | "warn" | "bad"; children: ReactNode; action?: ReactNode; icon?: LucideIcon }) {
  const I = icon ?? (tone === "good" ? CircleCheck : tone === "warn" ? TriangleAlert : tone === "bad" ? CircleAlert : Info);
  return <div className={cx(css.note, tone && css[tone], !!action && css.acted)} role={tone === "bad" ? "alert" : undefined}><I aria-hidden /><div>{children}</div>{action}</div>;
}
/** Shows an answer when it is there: <Answer of={q}>{(list) => …}</Answer>. Waiting and trouble look the same everywhere. */
export function Answer<T>({ of: q, children, wait, lines }: { of: Pick<UseQueryResult<T, Error>, "data" | "error" | "refetch" | "isFetching">; children: (v: T) => ReactNode; wait?: ReactNode; lines?: number }) {
  if (q.data !== undefined) return <>{children(q.data)}</>;
  if (q.error) return <Notice tone="bad" action={<Button small icon={RotateCw} busy={q.isFetching} onClick={() => void q.refetch()}>Try again</Button>}>{saying(q.error)}</Notice>;
  return <>{wait ?? <Wait lines={lines} />}</>;
}

const TILES = ["#1d6b43", "#8f2f2f", "#24499a", "#94500f", "#56348a", "#16606b"], hash = (s: string) => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
export const KIND_ICON: Record<Kind, LucideIcon> = { short: Smartphone, long: Clapperboard, static: Image };
/** A video's picture. With no picture yet it is a plain tile with the title on it. Give it a size with `style` or a class. */
export function Thumb({ src, title, kind, seconds, words = true, up, className, style }: { /** Booked or out: said across the picture. */ up?: "posted" | "booked" | null; src: string | null | undefined; title: string; kind?: Kind | null; seconds?: number | null; /** false for small ones: no title on the tile. */ words?: boolean; className?: string; style?: CSSProperties }) {
  const [bad, setBad] = useState<string | null>(null), K = KIND_ICON[kind ?? "short"], c = TILES[hash(title) % TILES.length]!;
  return (
    <span className={cx(css.thumb, className)} data-small={!words || undefined} data-up={up || undefined} style={{ containerType: "inline-size", ...(src && bad !== src ? {} : { background: `linear-gradient(150deg, ${c}, color-mix(in oklab, ${c} 62%, #000))` }), ...style }}>
      {src && bad !== src ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBad(src)} /> : <><K aria-hidden />{words && <b>{title}</b>}</>}
      {seconds != null && <u>{clip(seconds)}</u>}
      {up && <em title={up === "posted" ? "Uploaded" : "Booked"}>{up === "posted" ? "✓" : "⏱"}<span> {up === "posted" ? "Uploaded" : "Booked"}</span></em>}
    </span>
  );
}

const LOGO: Record<string, string> = { youtube: "youtube", instagram: "instagram", tiktok: "tiktok", facebook_page: "facebook", facebook_profile: "facebook", x: "x" };
/** The platform's own mark. `named` writes its name beside it; without that the name is read out and shows on hover. */
export function PlatformMark({ platform, named, size = 18, mono }: { platform: string; named?: boolean; size?: number; mono?: boolean }) {
  const name = PLATFORM[platform as Platform]?.name ?? SITE_NAMES[platform] ?? "Web", l = LOGOS[LOGO[platform] ?? ""], I = platform === "practice" ? FlaskConical : Globe, a = named ? { "aria-hidden": true } : { role: "img", "aria-label": name };
  const mark = l ? <svg viewBox="0 0 24 24" className={css.plat} style={{ width: size, height: size, color: mono ? undefined : l.colour ?? undefined }} {...a}>{!named && <title>{name}</title>}<path fill="currentColor" d={l.d} /></svg> : <I className={css.plat} style={{ width: size, height: size }} {...a} />;
  return named ? <span className={css.who}>{mark}{name}</span> : mark;
}

/** Each person has a club-style crest in their own colour. */
const CREST: ReactNode[] = [
  <circle key="b" cx="8" cy="8.4" r="3.6" fill="none" stroke="#fff" strokeWidth="1.5" />, <path key="s" d="m8 4 1.3 2.7 3 .4-2.2 2.1.6 3L8 10.700l-2.700 1.500.6-3L3.700 7.100l3-.4z" fill="#fff" />, <path key="c" d="m4 6.200 4 3 4-3M4 9.700l4 3 4-3" fill="none" stroke="#fff" strokeWidth="1.600" />,
  <path key="l" d="M9.200 3.500 5 9.200h2.700L6.900 13 11 7.400H8.300z" fill="#fff" />, <path key="d" d="m8 4.200 3.700 4.200L8 12.600 4.300 8.400z" fill="#fff" />, <path key="k" d="M4 11V6l2.200 2L8 5l1.800 3L12 6v5z" fill="#fff" />,
];
const KNOWN: Record<string, number> = { harry: 0, mikey: 1, leo: 2 };
export const Crest = ({ name, colour }: { name: string; colour: string }) => <svg viewBox="0 0 16 18" aria-hidden><path d="M8 .5 15 2.300V9c0 4.300-3 7-7 8.500C4 16 1 13.300 1 9V2.300z" fill={colour} />{CREST[KNOWN[name.toLowerCase()] ?? hash(name) % CREST.length]}</svg>;
/** A person: crest and name. `label` is the chat or bot that did it for them ("Mikey's Claude"). */
export function Who({ id, label, none = "Nobody yet", bare }: { id: string | null | undefined; label?: string | null; none?: string; /** Only the crest, with the name on hover. */ bare?: boolean }) {
  const p = usePeople().get(id); if (id === "guest") return <span className={css.who}>{label || "A viewer"}</span>; if (!p) return <span className="dim">{id === "hub" ? "The hub" : id ? "Someone" : none}</span>;
  const says = label || p.name; return <span className={css.who} title={bare || label ? says : undefined}><Crest name={p.name} colour={p.colour} />{bare ? <span className="sr">{says}</span> : <span className="cut">{says}</span>}</span>;
}

export const STAGE_COLOUR: Record<Stage, string> = { idea: "light-dark(#8b948c, #8b948c)", script: "light-dark(#6a4bc4, #b9a3ff)", making: "light-dark(#c46a00, #ffb454)", review: "light-dark(#1f66d1, #7fb2ff)", ready: "light-dark(#b0307c, #ff9ccf)", scheduled: "light-dark(#0f8577, #5fd6c5)", posted: "light-dark(#1b7a45, #7bd39c)" };
export const StageMark = ({ stage }: { stage: Stage }) => <span className={css.stage} style={{ "--c": STAGE_COLOUR[stage] } as CSSProperties}>{STAGE_NAMES[stage]}</span>;
export const KindMark = ({ kind }: { kind: Kind }) => { const K = KIND_ICON[kind]; return <span className={css.who}><K size={16} aria-hidden />{KIND_NAMES[kind]}</span>; };

/** How far along something real is, 0 to 1. */
export const Meter = ({ at, label }: { at: number; label?: string }) => <div className={css.meter} role="progressbar" aria-label={label} aria-valuenow={Math.round(at * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(2, Math.min(100, at * 100))}%` }} /></div>;

export async function copy(text: string, says = "Copied") { try { await navigator.clipboard.writeText(text); toast(says); return true; } catch { const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); const ok = document.execCommand("copy"); a.remove(); if (ok) toast(says); else toast.bad("Your browser didn't let us copy. Select the words and copy them yourself."); return ok; } }
/** A web address where there is little room: it goes on to the next line after a dot, a slash or a question mark, never inside a word. */
export const Breaks = ({ text }: { text: string }) => <>{text.match(/[^./?]*[./?]+|[^./?]+/g)?.map((x, i) => <Fragment key={i}>{x}<wbr /></Fragment>)}</>;
export function CopyButton({ text, children = "Copy", says, small, go }: { text: string | (() => string); children?: ReactNode; says?: string; small?: boolean; go?: boolean }) {
  const [done, setDone] = useState(false);
  return <Button small={small} go={go} icon={done ? Check : Copy} onClick={async () => { if (await copy(typeof text === "function" ? text() : text, says)) { setDone(true); setTimeout(() => setDone(false), 1800); } }}>{children}</Button>;
}
