/** How it will look on a phone there: the real sizes of a 390 wide screen, drawn small. Press it to see it big. */
import { Bookmark, Ellipsis, Globe, Heart, MessageCircle, MessageSquareText, Music2, Repeat2, Send, Share2, ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { PLATFORM, type Kind } from "../../../../shared/lists";
import type { Account } from "../../../../shared/types";
import { seenText, sentText, type Words } from "../../../../shared/words";
import { Button, cx, Dialog } from "../../kit";
import css from "./preview.module.css";

type Acc = Pick<Account, "name" | "platform"> & { handle?: string | null; picture?: string | null };
interface Props { account: Acc; kind: Kind; words: Words; poster: string | null }
export function Preview(p: Props) {
  const [big, setBig] = useState(false), pic = <Screen {...p} />; if (!["youtube", "instagram", "tiktok", "facebook_page", "facebook_profile", "x"].includes(p.account.platform)) return null;
  return (
    <>
      <button type="button" className={css.small} onClick={() => setBig(true)} aria-label={`See how it looks on ${PLATFORM[p.account.platform].name}`}><span aria-hidden inert>{pic}</span></button>
      <Button text small className={css.phoneonly} onClick={() => setBig(true)}>See how it looks</Button>
      {big && <Dialog title={`On ${PLATFORM[p.account.platform].name}`} onClose={() => setBig(false)} className={css.window}><div className={css.big}>{pic}</div></Dialog>}
    </>
  );
}

function Face({ a, size }: { a: Acc; size: number }) { const [gone, setGone] = useState<string | null>(null); return <span className={css.face} style={{ width: size, height: size, fontSize: size * 0.45 }}>{a.picture && a.picture !== gone ? <img src={a.picture} alt="" referrerPolicy="no-referrer" onError={() => setGone(a.picture ?? null)} /> : a.name[0]}</span>; }
const Rail = ({ of }: { of: [LucideIcon, string][] }) => <span className={css.rail}>{of.map(([I, says], i) => <span key={i}><I />{says && <small>{says}</small>}</span>)}</span>;
const handleOf = (a: Acc) => a.handle?.replace(/^@?/, "@") ?? a.name;

function Screen({ account: a, kind, words, poster }: Props) {
  const s = seenText(a.platform, kind, words), sent = sentText(a.platform, kind, words), at = a.handle?.replace(/^@/, "") ?? a.name, pic = poster ? <img src={poster} alt="" /> : null, one = sent.text.replace(/\s*\n\s*/g, " ");
  const Film = ({ children }: { children: ReactNode }) => <span className={css.film}>{pic}{children}</span>;
  if (a.platform === "youtube" && kind !== "long") return <Film><Rail of={[[ThumbsUp, "Like"], [ThumbsDown, "Dislike"], [MessageSquareText, "0"], [Share2, "Share"], [Repeat2, "Remix"]]} /><span className={css.low}><span className={css.by}><Face a={a} size={32} /><b>{handleOf(a)}</b><em className={css.white}>Subscribe</em></span><span>{s.title[0]}{s.title[1] && "…"}</span></span></Film>;
  if (a.platform === "youtube") return <span className={css.card}><span className={css.wide}>{pic}</span><span className={css.under}><Face a={a} size={36} /><span><b className={css.two}>{sent.title}</b><small>{a.name} · No views · Just now</small></span></span></span>;
  if (a.platform === "tiktok") return <Film><Rail of={[[Heart, "0"], [MessageCircle, "0"], [Bookmark, "0"], [Share2, "0"]]} /><span className={cx(css.low, css.tt)}><b>{a.name}</b><span className={cx(css.two, css.pre)}>{sent.text}</span><span className={css.by}><Music2 size={14} /><small>original sound</small></span></span></Film>;
  if (a.platform === "instagram" && kind === "short") return <Film><Rail of={[[Heart, "0"], [MessageCircle, "0"], [Repeat2, "0"], [Send, "0"], [Ellipsis, ""]]} /><span className={css.low}><span className={css.by}><Face a={a} size={32} /><b>{at}</b><em>Follow</em></span><span>{s.text[0]}{s.text[1] && <i> … more</i>}</span></span></Film>;
  if (a.platform === "instagram") return <span className={css.card}><span className={css.bar}><Face a={a} size={32} /><b>{at}</b><Ellipsis /></span><span className={css.four}>{pic}</span><span className={css.icons}><Heart /><MessageCircle /><Repeat2 /><Send /><Bookmark /></span><span className={css.said}><b>{at}</b> {s.text[0]}{s.text[1] && <i> … more</i>}</span></span>;
  if (a.platform === "x") return <span className={cx(css.card, css.x)}><Face a={a} size={40} /><span><span><b>{a.name}</b> <i>{handleOf(a)} · now</i></span><span className={css.pre}>{sent.text}</span><span className={cx(css.media, kind === "long" && css.wide, kind === "static" && css.four)}>{pic}</span></span></span>;
  if (kind === "short" && a.platform === "facebook_page") return <Film><Rail of={[[ThumbsUp, "0"], [MessageCircle, "0"], [Share2, "0"], [Ellipsis, ""]]} /><span className={css.low}><span className={css.by}><Face a={a} size={32} /><b>{a.name}</b><em>Follow</em></span><span className={css.two}>{one}</span></span></Film>;
  return <span className={css.card}><span className={css.bar}><Face a={a} size={40} /><span><b>{a.name}</b><small>Just now · <Globe /></small></span><Ellipsis /></span><span className={cx(css.said, css.pre, css.three)}>{sent.text}</span><span className={cx(kind === "long" ? css.wide : kind === "static" ? css.four : css.tall)}>{pic}</span></span>;
}
