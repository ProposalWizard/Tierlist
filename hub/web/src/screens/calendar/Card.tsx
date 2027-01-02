/** One thing on the calendar, drawn three ways: a card in a week, a line in a month, a row in a list. */
import { ArrowUpRight, CalendarClock, CalendarX, ChartNoAxesColumn, Ellipsis, Hand, Send, X } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { PLATFORMS, type Platform } from "../../../../shared/lists";
import { Button, cx, IconButton, Menu, PlatformMark, Thumb, type MenuItem } from "../../kit";
import { short } from "../../lib/words";
import { andList, canMove } from "../post/say";
import css from "./calendar.module.css";
import type { Item, Mark } from "./days";

export interface Acts {
  edit: boolean; now: number;
  onMove: (i: Item) => void; onOff: (i: Item) => void; onCancel: (i: Item) => void; onHand: (targetId: string) => void; /** What is live: one thing's numbers, or the list of where it went. */ onOut: (i: Item) => void;
}
export const movable = (i: Item, a: Pick<Acts, "edit" | "now">) => a.edit && (i.is === "plan" || (i.is === "post" && canMove(i.post!, a.now)));

/** Each platform once, in the usual order; a Facebook page and a profile look the same, so they count as one. All the names show on hover. */
export function Marks({ of }: { of: Mark[] }) {
  if (!of.length) return null; const has = (p: Platform) => of.some((m) => m.platform === p), seen = PLATFORMS.filter((p) => has(p) && !(p === "facebook_profile" && has("facebook_page")));
  return <span className={css.marks} title={of.map((m) => m.name).join(", ")}>{seen.map((p) => <PlatformMark key={p} platform={p} size={16} />)}</span>;
}
/** Where it is, in a word or two. Once it is out, its views. */
const Word = ({ of: i }: { of: Item }) => <span className={css[i.said.tone] ?? "dim"}>{i.views != null && i.said.tone === "good" ? `${short(i.views)} views` : i.said.word}</span>;

export function Card({ item: i, look, acts: a }: { item: Item; look: "card" | "line" | "row"; acts: Acts }) {
  const post = i.is === "plan" && !i.plan!.approved ? "" : "?tab=post", href = i.videoId ? `/video/${i.videoId}${post}` : null, move = movable(i, a), handed = i.post?.targets.find((t) => t.account.how === "hand" && (t.state === "hand" || t.state === "waiting"));
  const menu: MenuItem[] = [
    i.is === "plan" && a.edit && !!i.plan!.latestVersionId && { label: "Get the post ready", icon: Send, href: `/video/${i.videoId}?tab=post` },
    i.is === "post" && { label: "Open the post", icon: Send, href: href! },
    move && { label: "Move it", icon: CalendarClock, onPick: () => a.onMove(i) },
    a.edit && !!handed && i.post!.state !== "draft" && { label: "Post it by hand", note: handed.account.name, icon: Hand, onPick: () => a.onHand(handed.id) },
    !!i.videoId && i.outs.length > 0 && { label: "Its numbers", icon: ChartNoAxesColumn, onPick: () => a.onOut(i) },
    ...(i.links.length < 6 ? i.links.map((l) => ({ label: `Open it on ${l.name}`, icon: ArrowUpRight, href: l.url })) : []),
    move && "line",
    move && i.is === "plan" && { label: "Take it off this day", icon: CalendarX, onPick: () => a.onOff(i) },
    move && i.is === "post" && { label: i.post!.state === "draft" ? "Throw this post away" : "Cancel the post", icon: X, danger: true, onPick: () => a.onCancel(i) },
  ];
  const name = <>{i.code && <span className="dim">{i.code} </span>}{i.title}</>, open = (inside: ReactNode) => (href ? <Link href={href} className={css.open} draggable={false} title={i.title}>{inside}</Link> : <button type="button" className={css.open} title={i.title} onClick={() => a.onOut(i)}>{inside}</button>);
  const more = menu.some((m) => m && m !== "line") && <span className={css.more}><Menu end items={menu} button={(b) => <IconButton icon={Ellipsis} small label={`More for ${i.title}`} {...b} />} /></span>;
  const own = { "data-item": i.key, "data-move": move || undefined, "data-is": i.is, "data-tone": i.said.tone || undefined }, hand = i.hand && a.edit ? <Button small danger icon={Hand} className={css.hand} onClick={() => a.onHand(i.hand!)}>Post by hand</Button> : null;
  if (look === "line") return <article className={css.line} {...own}>{open(<><span className="sr">{i.said.word}, </span>{i.clock && <span className="nums">{i.clock} </span>}{i.title}</>)}{more}</article>;
  const pic = <span className={css.pic} data-kind={i.kind}><Thumb up={i.is === "out" || i.post?.state === "done" ? "posted" : i.post?.state === "approved" || i.post?.state === "sending" || i.post?.state === "part" ? "booked" : null} src={i.poster} title={i.title} kind={i.kind} words={false} /></span>, time = <b className="nums">{i.clock ?? "Any time"}</b>, late = <>{i.post?.newer && <span className={css.newer}>v{i.post.newer.n} is newer</span>}{!hand && i.hands.length > 0 && <span className={css.byhand}>By hand on {andList(i.hands)}</span>}</>;
  if (look === "row") return <article className={css.row} {...own}>{i.day && <span className={css.rtime}>{time}</span>}{pic}<div>{open(name)}<span className={css.under}><Word of={i} /><Marks of={i.accounts} /></span>{late}{hand}</div>{more}</article>;
  return <article className={cx(css.card)} {...own}><div className={css.ctop}>{pic}<div data-long={i.kind === "long" || undefined}>{time}<Word of={i} /></div></div>{open(name)}<Marks of={i.accounts} />{late}{hand}{more}</article>;
}
