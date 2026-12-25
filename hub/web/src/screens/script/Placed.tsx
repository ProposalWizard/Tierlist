/** An example, one of our videos, a whiteboard, a page or a file standing in the text as a card. The same card to read and to write. */
import { ArrowDown, ArrowUp, Bookmark, ChevronDown, Ellipsis, ExternalLink, ImageOff, Play, Trash2, X } from "lucide-react";
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { embedOf } from "../../../../shared/link";
import type { Placed as What, Ref } from "../../../../shared/page";
import type { SwipeRead, SwipeView } from "../../../../shared/types";
import { cx, IconButton, Menu, PlatformMark, StageMark, Thumb, type MenuItem } from "../../kit";
import { PLACED_ICON, placeOf, useFile } from "../../kit/md";
import { useQ, type HubError } from "../../lib/hub";
import { lookNow } from "../../lib/look";
import { useSpace, useWhen } from "../../lib/me";
import { many } from "../../lib/words";
import { Picture as SwipePicture } from "../swipe/bits";
import { move, takeOut } from "./moves";
import { Placed } from "./schema";
import css from "./script.module.css";

/** What it is called in a sentence. */
export const A_NAME: Record<What, string> = { swipe: "example", video: "video", board: "whiteboard", page: "page", file: "file" };
interface CardOf { of: Ref; /** At the right end: the menu, while writing. */ end?: ReactNode }

export function PlacedCard({ of: r, end }: CardOf) {
  const P = r.what === "swipe" ? Example : r.what === "video" ? Ours : r.what === "board" ? Whiteboard : r.what === "page" ? PageCard : r.picture ? Picture : FileCard; return <P key={r.id} of={r} end={end} />;
}
const isDark = () => { const l = lookNow(); return l === "dark" || (l === "auto" && matchMedia("(prefers-color-scheme: dark)").matches); };
/** It was taken off the hub, or it could not be fetched. */
const Missing = ({ of: r, end, e, broken }: CardOf & { e?: HubError | null; broken?: boolean }) => { const I = r.picture ? ImageOff : PLACED_ICON[r.what]; return <Small icon={<I aria-hidden />} end={end} title={r.name} line={!broken && (!e || e.code === "gone") ? `This ${r.picture ? "picture" : A_NAME[r.what]} is gone.` : "It can't be shown right now."} />; };
/** One line with a sign in front: whiteboards, pages, files. */
const Small = ({ icon, title, line, end, href, out }: { icon: ReactNode; title: ReactNode; line: ReactNode; end?: ReactNode; href?: string | null; out?: boolean }) => (
  <div className={cx(css.card, css.small)}><span className={css.sign}>{icon}</span><div className={css.says}>{href ? (out ? <a href={href} target="_blank" rel="noreferrer">{title}</a> : <Link href={href}>{title}</Link>) : <b>{title}</b>}<p>{line}</p></div>{end}</div>
);

/* ------------------------------------------------ an example from the swipe file: it plays, and shows what Claude saw */
/** "TikTok, @name". A file from somebody's own device has neither. */
export const madeBy = (s: SwipeView) => <><PlatformMark platform={s.platform} size={16} named={!s.author} />{s.author && <span>{s.author}</span>}</>;
function Example({ of: r, end }: CardOf) {
  const q = useQ("swipe.get", { id: r.id }), s = q.data, [play, setPlay] = useState<{ src: string; beside: boolean } | null>(null), [open, setOpen] = useState(false); if (q.error && !s) return <Missing of={r} end={end} e={q.error} />;
  const embed = s?.url && !s.file ? embedOf(s.url, { dark: isDark() }) : null, title = s?.title ?? r.name, tall = s?.file ? s.kind !== "long" : embed ? embed.tall : s?.kind !== "long", still = !!s?.file && s.file.type.startsWith("image/");
  // A tall one leaves room beside it on a computer: what Claude saw stands there, to watch and read at once. Addresses change once a day: the one it started with is kept, or it would begin again in the middle.
  const start = () => setPlay({ src: s?.file?.url ?? embed!.src, beside: tall && matchMedia("(min-width: 861px)").matches }), all = open || !!play?.beside;
  return (
    <div className={cx(css.card, play && css.playing)}>
      {play ? (
        <div className={cx(css.screen, tall && css.tall)}>
          {still ? <img src={play.src} alt={title} /> : s?.file ? <video src={play.src} poster={s.thumb ?? undefined} controls autoPlay playsInline /> : <iframe src={play.src} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
          <IconButton small bare={false} icon={X} label="Close the video" onClick={() => setPlay(null)} />
        </div>
      ) : (
        <button type="button" className={cx(css.thumb, !tall && css.wide)} disabled={!s?.file && !embed} onClick={start} aria-label={`${still ? "Look at" : "Play"} ${title}`}>
          {s ? <SwipePicture of={s} /> : <span className={css.hold} />}{(s?.file || embed) && !still && <span className={css.play}><Play aria-hidden /></span>}
        </button>
      )}
      <div className={css.says}>
        <b>{title}</b>{s && (s.url || s.author) && <p className={css.meta}>{madeBy(s)}{s.url && !s.file && !embed && <a href={s.url} target="_blank" rel="noreferrer nofollow">Open it<ExternalLink aria-hidden /></a>}</p>}
        {s && !all && s.read && <p className={css.first}>{s.read.hook}</p>}
        {s && (s.read ? !play?.beside && <button type="button" className={css.saw} aria-expanded={open} onClick={() => setOpen(!open)}>What Claude saw<ChevronDown aria-hidden /></button> : s.state === "new" && <p className="dim">Claude hasn't looked at it yet.</p>)}
        {all && s?.read && <Saw of={s.read} />}
      </div>
      {end}
    </div>
  );
}
/** Claude's write-up of an example. */
function Saw({ of: r }: { of: SwipeRead }) {
  const part = (name: string, body: ReactNode) => <div><dt>{name}</dt><dd>{body}</dd></div>;
  return <dl className={css.write}>{part("Hook", r.hook)}{r.beats.length > 0 && part("Beats", <ol>{r.beats.map((b, i) => <li key={i}>{b}</li>)}</ol>)}{part("Why it works", r.why)}{part("What to copy", r.copy)}{r.sound && part("Sound", r.sound)}{r.words && part("Words on screen", r.words)}</dl>;
}

/* ------------------------------------------------ our own things */
function Ours({ of: r, end }: CardOf) {
  const list = useQ("videos.list", {}), near = list.data?.find((v) => v.id === r.id), far = useQ("video.get", { id: r.id }, { on: !!list.data && !near }), when = useWhen(), v = near ?? far.data?.video;
  if (far.error && !v) return <Missing of={r} end={end} e={far.error} />;
  return (
    <div className={css.card}>
      <Link href={placeOf("video", r.id)!} className={cx(css.thumb, v?.kind === "long" && css.wide)} tabIndex={-1} aria-hidden><Thumb src={v?.poster} title={v?.title ?? r.name} kind={v?.kind} words={false} /></Link>
      <div className={css.says}><Link href={placeOf("video", r.id)!}>{v?.title ?? r.name}</Link>{v && <p className={css.meta}><span className="nums">{v.code}</span><StageMark stage={v.stage} />{v.planDate && <span>{when.date(v.planDate)}</span>}</p>}</div>{end}
    </div>
  );
}
function Whiteboard({ of: r, end }: CardOf) {
  const q = useQ("boards.list", { all: true }), b = q.data?.find((x) => x.id === r.id), I = PLACED_ICON.board; if (q.data && !b) return <Missing of={r} end={end} />;
  return <Small icon={<I aria-hidden />} end={end} href={placeOf("board", r.id)} title={b?.title ?? r.name} line={b ? `Whiteboard, ${b.items ? many(b.items, "thing") : "nothing on it yet"}` : "Whiteboard"} />;
}
function PageCard({ of: r, end }: CardOf) {
  const q = useQ("doc.get", { id: r.id }), when = useWhen(), d = q.data, I = PLACED_ICON.page; if (q.error && !d) return <Missing of={r} end={end} e={q.error} />;
  return <Small icon={<I aria-hidden />} end={end} href={placeOf("page", r.id)} title={d?.title ?? r.name} line={d ? `Page, changed ${when.ago(d.changedAt)}` : "Page"} />;
}

/* ------------------------------------------------ files */
function Picture({ of: r, end }: CardOf) {
  const { url, gone, broken, again } = useFile(r.id); if (gone || broken) return <Missing of={r} end={end} broken={broken} />;
  return <figure className={css.picture}>{url ? <img src={url} alt={r.name} draggable={false} onError={again} /> : <span className={css.hold} />}{end}</figure>;
}
function FileCard({ of: r, end }: CardOf) { const { url, gone } = useFile(r.id), I = PLACED_ICON.file; return gone ? <Missing of={r} end={end} /> : <Small icon={<I aria-hidden />} end={end} href={url} out title={r.name} line="File" />; }

/* ------------------------------------------------ the card while writing */
function Live({ node, editor, getPos, selected }: NodeViewProps) {
  const r = node.attrs as Ref, space = useSpace(), [, go] = useLocation(), name = r.picture ? "picture" : A_NAME[r.what], swipe = r.what === "swipe";
  const step = (by: -1 | 1) => () => { const p = getPos(), tr = p === undefined ? null : move(editor.state, p, by); if (tr) { editor.view.dispatch(tr); editor.view.focus(); } }, out = () => { const p = getPos(); if (p !== undefined) { editor.view.dispatch(takeOut(editor.state, p)); editor.view.focus(); } };
  const items: MenuItem[] = [swipe && { label: "Open it in the swipe file", icon: Bookmark, onPick: () => go(placeOf("swipe", r.id)!) }, swipe && "line", { label: "Move up", icon: ArrowUp, onPick: step(-1) }, { label: "Move down", icon: ArrowDown, onPick: step(1) }, "line", { label: `Take the ${name} out`, icon: Trash2, onPick: out }];
  return <NodeViewWrapper className={cx(css.slot, selected && css.picked)} data-what={r.what}><PlacedCard of={r} end={space.may.edit && editor.isEditable && <span className={css.more}><Menu end items={items} button={(p) => <IconButton small icon={Ellipsis} label={`More for this ${name}`} {...p} />} /></span>} /></NodeViewWrapper>;
}
/** Presses and keys inside a card belong to the card. Everything else (picking it up, selecting it) belongs to the page. */
const inside = (e: Event) => !!(e.target as Element | null)?.closest?.("button, a, input, video, iframe, [popover], dialog");
export const PlacedLive = Placed.extend({ addNodeView: () => ReactNodeViewRenderer(Live, { stopEvent: ({ event }) => inside(event) }) });
