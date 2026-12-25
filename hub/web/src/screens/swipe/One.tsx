/** One example, over the page: the video itself, what Claude saw in it, and what we think of it. */
import { Archive, ArchiveRestore, Download, ExternalLink, Images, MoreHorizontal, Play, RotateCw, Upload, WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { embedOf } from "../../../../shared/link";
import { clip } from "../../../../shared/time";
import type { SwipeView } from "../../../../shared/types";
import { Button, ChoicePick, cx, Dialog, Field, ForClaude, IconButton, Input, KindPick, Menu, Notice, TextBox, toast, Wait } from "../../kit";
import { change, useAct, useQ, type ArgsOf } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { cutText, short } from "../../lib/words";
import { NewVideo } from "../plan/NewVideo";
import { choose, framesOf, From, Picture, readFile, sendFile, Tags, useDraft } from "./bits";
import { beatOf, choicesIn, formatFrom, pointsOf } from "./find";
import css from "./swipe.module.css";

const web = (l: string | null | undefined) => (l && /^https:\/\//.test(l) ? l : null);
/** `first`: what a list already knew about it, so it opens at once. */
export function OneExample({ id, first, onClose, onMoved }: { id: string; first?: SwipeView; onClose: () => void; /** It was joined with another example: carry on with that one. */ onMoved?: (id: string) => void }) {
  const q = useQ("swipe.get", { id }), s = q.data ?? first, space = useSpace(), [ours, setOurs] = useState(false), [from, setFrom] = useState<number | null>(null);
  useEffect(() => { if (q.data && q.data.id !== id) onMoved?.(q.data.id); if (q.data && space.may.edit) void framesOf(space.id, q.data); }, [q.data, id]);
  if (!s) return <Dialog title="Example" wide onClose={onClose}>{q.error ? <Notice tone="bad">{q.error.message}</Notice> : <Wait lines={6} />}</Dialog>;
  const flat = !isTall(s), play = (at: number) => setFrom(at);
  return (
    <Dialog title={cutText(s.title, 120)} wide onClose={onClose} foot={<><More s={s} onClose={onClose} /><AskClaude s={s} />{space.may.edit && <Button go icon={WandSparkles} onClick={() => setOurs(true)}>Make ours</Button>}</>}>
      <div className={cx(css.one, flat && css.flat, !s.read && css.bare)}>
        <div className={css.play}><Player s={s} from={from} onPlay={play} /><About s={s} /></div>
        <Saw s={s} onBeat={canJump(s) ? play : undefined} />
        <Ours s={s} />
      </div>
      {ours && <NewVideo onClose={() => setOurs(false)} start={{ title: "", kind: s.kind ?? undefined, hook: s.hook ?? undefined, swipeId: s.id, ...(s.read?.copy ? { note: s.read.copy.slice(0, 1000) } : {}) }} />}
    </Dialog>
  );
}

/* ------------------------------------------------ the video */
const isVideo = (s: SwipeView) => !!s.file?.type.startsWith("video/"), isPicture = (s: SwipeView) => !!s.file?.type.startsWith("image/");
/** Is there something here a Claude can look at, whatever the other site says? */
const canLook = (s: SwipeView) => !!s.sheet || isPicture(s) || isVideo(s);
const isTall = (s: SwipeView) => s.kind !== "long" && (s.kind === "short" || s.kind === "static" || !!(s.url && embedOf(s.url)?.tall));
/** Only our own copy and YouTube can start at a chosen moment. */
const canJump = (s: SwipeView) => isVideo(s) || (s.platform === "youtube" && !!s.externalId);
const dark = () => document.documentElement.dataset.look === "dark" || (!document.documentElement.dataset.look && matchMedia("(prefers-color-scheme: dark)").matches);
function Player({ s, from, onPlay }: { s: SwipeView; from: number | null; onPlay: (at: number) => void }) {
  const video = useRef<HTMLVideoElement>(null), [ratio, setRatio] = useState<number | null>(null), own = isVideo(s), embed = !own && s.url ? embedOf(s.url, { dark: dark(), from: from ?? 0 }) : null;
  useEffect(() => { const v = video.current; if (v && from !== null) { v.currentTime = from; void v.play().catch(() => {}); v.scrollIntoView({ block: "nearest" }); } }, [from]);
  if (own) return <div className={css.screen} style={ratio ? { aspectRatio: ratio } : undefined}><video ref={video} src={s.file!.url} poster={s.thumb ?? undefined} controls playsInline preload="metadata" onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth) setRatio(v.videoWidth / v.videoHeight); }} /></div>;
  if (isPicture(s)) return <a className={css.shot} href={s.file!.url} target="_blank" rel="noreferrer" title="Open it full size"><img src={s.file!.url} alt={s.title} /></a>;
  if (!embed) return <span className={css.shot}><Picture of={s} /></span>;
  // Nothing is fetched from the other site until someone presses play.
  const src = from === null ? null : `${embed.src}${/youtube|tiktok|facebook/.test(embed.src) ? "&autoplay=1" : ""}`;
  return (
    <div className={css.screen}>
      {src ? <iframe key={src} src={src} title={s.title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <button type="button" onClick={() => onPlay(0)} aria-label={`Play ${s.title}`}><Picture of={s} className={css.cover} seconds={false} /><span className={css.start}><Play aria-hidden fill="currentColor" /></span></button>}
    </div>
  );
}
/** Who made it, how it did, where it is. */
function About({ s }: { s: SwipeView }) {
  const maker = web(s.authorUrl), when = useWhen(), people = usePeople();
  return (
    <div className="stack" style={{ gap: 4 }}>
      <p className={css.by}><span className={css.from}><From of={s} size={18} /></span>{s.author && (maker ? <a href={maker} target="_blank" rel="noreferrer">{s.author}</a> : <span>{s.author}</span>)}{s.views != null && <span>{short(s.views)} views</span>}{s.seconds ? <span className="nums">{clip(s.seconds)}</span> : null}</p>
      {s.url && <p className={css.by}><a href={s.url} target="_blank" rel="noreferrer" className="row" style={{ color: "var(--ink)", gap: 6, minHeight: 32 }}>Open the original<ExternalLink size={15} aria-hidden /></a></p>}
      <p className={css.by}>Saved by {people.name(s.by)}, {when.day(when.dayOf(s.at)).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}</p>
      {s.stateNote && (s.read || canLook(s)) && <Notice tone="warn">{s.stateNote}</Notice>}
    </div>
  );
}

/* ------------------------------------------------ what Claude saw */
function Saw({ s, onBeat }: { s: SwipeView; onBeat?: (at: number) => void }) {
  const r = s.read, space = useSpace(), people = usePeople(), look = canLook(s);
  if (!r) return (
    <section className={css.saw} style={{ gap: 10 }}><h3 style={{ margin: 0 }}>What Claude saw</h3>
      <p className="dim">{look ? `Not read yet. Press For Claude: it looks at the ${isPicture(s) ? "picture" : "frames"} and writes it up.` : `Not read yet. ${s.stateNote ?? `${s.url ? "Claude often can't open a link like this, so add" : "Add"} the video or a screenshot first.`}`}</p>
      {!look && space.may.edit && <p><Button icon={Upload} onClick={() => void add(space.id, s)}>Add the video or a picture</Button></p>}
    </section>
  );
  const hook = beatOf(r.hook);
  return (
    <section className={css.saw} aria-label="What Claude saw">
      <div><h3>The hook</h3><p className={cx(css.big, hook.words.length > 110 && css.long)}>{hook.words}</p></div>
      {r.beats.length > 0 && <div><h3>Beat by beat</h3><ol className={css.beats}>{r.beats.map((b, i) => { const { from, time, words } = beatOf(b); return <li key={i}>{from === null ? <div className={css.whole}>{words}</div> : onBeat ? <button type="button" onClick={() => onBeat(from)} title={`Play from ${time.split("–")[0]}`}><b>{time}</b><span>{words}</span></button> : <div><b>{time}</b><span>{words}</span></div>}</li>; })}</ol></div>}
      <div><h3>Why it works</h3><Points text={r.why} /></div>
      <div><h3>What to copy</h3><Points text={r.copy} /></div>
      {r.sound && <div><h3>Sound</h3><Points text={r.sound} /></div>}
      {r.words && (r.words.length > 400 ? <details className={css.more}><summary>Words on screen</summary><p>{r.words}</p></details> : <div><h3>Words on screen</h3><p>{r.words}</p></div>)}
      <p className="s dim">Written by {people.get(s.readBy)?.name ?? s.readBy ?? "Claude"}</p>
    </section>
  );
}
function Points({ text }: { text: string }) { return <ul className={css.points}>{pointsOf(text).map((p, i) => <li key={i} className={p.point ? css.dot : undefined}>{p.words}</li>)}</ul>; }
async function add(space: string, s: SwipeView) {
  const [f] = await choose(); if (!f) return; void sendFile(space, s.id, f, !!s.file); toast("Sending it. You can carry on.");
  const kind = formatFrom((await readFile(f).catch(() => null))?.kind ?? null, s); if (kind) void change(space, "swipe.update", { id: s.id, kind });
}

/* ------------------------------------------------ ours */
function Ours({ s }: { s: SwipeView }) {
  const { may } = useSpace(), all = useQ("swipes.list", {}, { on: may.edit }).data ?? [];
  const save = useAct("swipe.update", { first: (see, a) => { const { id: _, url: _u, ...p } = a, up = <X extends SwipeView>(x: X): X => (x.id === s.id ? ({ ...x, ...p } as X) : x); see("swipes.list", (l) => l.map(up)); see("swipe.get", up); } });
  const put = (p: Omit<ArgsOf<"swipe.update">, "id">) => save.run({ id: s.id, ...p }), note = useDraft(`${s.id} note`, s.note ?? "", (v) => put({ note: v || null }), () => toast("Someone else wrote a note at the same time. Both are kept.")), name = useDraft(`${s.id} name`, s.title, (v) => (v ? put({ title: v }) : Promise.resolve(true)));
  const used = s.usedIn.length > 0 && <div className={css.used}><h3>Used in</h3>{s.usedIn.map((v) => <Link key={v.id} href={`/video/${v.id}`}><b>{v.code}</b><span className="cut">{v.title}</span></Link>)}</div>;
  if (!may.edit) return <div className={css.mine}>{s.note && <div><h3>Our note</h3><p>{s.note}</p></div>}{!!s.tags?.length && <p className="dim">{s.tags.join(", ")}</p>}{used}</div>;
  return (
    <div className={css.mine}>
      <Field label="Our note"><TextBox {...note} maxLength={2000} rows={2} placeholder="What do you like about it?" /></Field>
      <Tags value={s.tags ?? []} known={choicesIn(all, (x) => x.tags ?? [])} onValue={(tags) => void put({ tags })} />
      <div className={css.two}><Field label="Format"><KindPick value={s.kind} empty="Not set" onValue={(kind) => void put({ kind })} /></Field><Field label="Hook"><ChoicePick list="hook" value={s.hook} empty="Not set" onValue={(hook) => void put({ hook })} /></Field></div>
      <Field label="Name"><Input {...name} maxLength={300} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /></Field>
      {used}
    </div>
  );
}

/* ------------------------------------------------ the buttons at the bottom */
const JOB = "Write up this saved example in the swipe file: what the hook is, the beats with their times, why it works, what we should copy, the sound, and the words on screen.";
function AskClaude({ s }: { s: SwipeView }) {
  const from = isPicture(s) ? "The hub has a picture of it. Look at that." : s.sheet ? "The hub has a contact sheet of it: many frames in one picture, each with its time. Look at that first." : s.url ? `There are no frames of it in the hub yet, only this link: ${s.url} . If you can't open it, say so and ask for the video or a screenshot.` : "";
  return <ForClaude kind="swipe" job={JOB} swipe={{ id: s.id, title: s.title }} more={[from, s.note && `Our own note on it: ${s.note}`].filter(Boolean).join("\n")} />;
}
function More({ s, onClose }: { s: SwipeView; onClose: () => void }) {
  const space = useSpace(), look = useAct("swipe.look", { says: "Looking again. It takes a few seconds." }), away = useAct("swipe.archive");
  const putAway = async () => { if (!(await away.run({ id: s.id, on: !s.archivedAt }))) return; if (s.archivedAt) toast("It's back in the swipe file."); else { onClose(); toast("Put away.", { label: "Undo", go: () => void away.run({ id: s.id, on: false }) }); } };
  const items = [
    s.file && { label: isVideo(s) ? "Download the video" : "Download the picture", icon: Download, href: s.file.download },
    s.sheet && !isPicture(s) && { label: "See its frames", note: "The picture Claude looks at", icon: Images, href: s.sheet },
    space.may.edit && { label: s.file ? "Change the video or picture" : "Add the video or a picture", icon: Upload, onPick: () => void add(space.id, s) },
    space.may.edit && s.url && { label: "Look at the link again", icon: RotateCw, onPick: () => void look.run({ id: s.id }) },
    space.may.edit && { label: s.archivedAt ? "Bring it back" : "Put away", icon: s.archivedAt ? ArchiveRestore : Archive, onPick: () => void putAway() },
  ].filter((x) => !!x);
  return items.length ? <Menu items={items} button={(p) => <IconButton {...p} icon={MoreHorizontal} label="More" bare={false} style={{ flex: "none", marginRight: "auto" }} />} /> : null;
}
