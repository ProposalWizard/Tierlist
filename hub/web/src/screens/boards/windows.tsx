/** The windows of a whiteboard: a video or picture shown big, picking one of our videos, a link to paste. */
import { ArrowUpRight } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { Found } from "../../../../shared/board";
import { embedOf, linkIn, siteOf, SITE_NAMES } from "../../../../shared/link";
import type { VideoCard } from "../../../../shared/types";
import { Answer, Button, ButtonLink, Dialog, Empty, Field, Input, SearchBox, StageMark, Thumb, Wait } from "../../kit";
import { useQ } from "../../lib/hub";
import css from "./board.module.css";
import type { Thing } from "./store";
import { readable, useDesk, useOf } from "./things";

/** As big as fits, in the shape the video has. */
const sized = (ratio: number): CSSProperties => ({ width: `min(100%, calc((100dvh - 310px) * ${ratio}))`, aspectRatio: String(ratio) });
const dark = () => matchMedia("(prefers-color-scheme: dark)").matches || document.documentElement.dataset.look === "dark";
const Player = ({ src, ratio, title }: { src: string; ratio: number; title: string }) => <iframe src={src} title={title} style={sized(ratio)} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />;
const Film = ({ src, ratio, poster }: { src: string; ratio?: number; poster?: string | null }) => <video src={src} poster={poster ?? undefined} controls autoPlay playsInline style={ratio ? sized(ratio) : { maxWidth: "100%", maxHeight: "calc(100dvh - 310px)" }} />;

/** Plays the video, or shows the picture, that is open over the whiteboard. */
export function Showing() { const desk = useDesk(), id = useOf(desk, () => desk.showing), t = id ? desk.store.shown.get(id) : undefined; return t ? <Shown key={id} t={t} onClose={() => { desk.show(null); desk.back(); }} /> : null; }
function Shown({ t, onClose }: { t: Thing; onClose: () => void }) {
  const desk = useDesk(), d = t.data as { url?: string; swipeId?: string; videoId?: string; fileId?: string; text?: string; name?: string; title?: string; ratio?: number; found?: Found }, url = d.found?.url ?? d.url, src = desk.store.local.get(t.id)?.src ?? desk.store.links[d.fileId ?? ""], under = d.text && <p>{d.text}</p>;
  if (t.kind === "image") return <Dialog wide title={d.name ?? "Picture"} onClose={onClose} foot={src && !src.startsWith("blob:") ? <a href={src} target="_blank" rel="noreferrer">Open it on its own</a> : undefined}><div className={css.play_}>{src ? <img src={src} alt={d.text || d.name || "Picture"} /> : <p>This picture can't be shown.</p>}{under}</div></Dialog>;
  if (d.swipeId) return <Example id={d.swipeId} under={under} onClose={onClose} />; if (d.videoId) return <Ours id={d.videoId} under={under} onClose={onClose} />;
  if (url) { const e = embedOf(url, { dark: dark() }), name = SITE_NAMES[siteOf(url)] ?? "the web"; return <Dialog wide title={d.title ?? d.found?.title ?? readable(url).title} onClose={onClose} foot={<ButtonLink href={url} icon={ArrowUpRight}>Open on {name}</ButtonLink>}><div className={css.play_}>{e ? <Player src={e.src} ratio={e.tall ? 9 / 16 : 16 / 9} title={name} /> : <p>This one can only be watched on its own page.</p>}{under}</div></Dialog>; }
  return <Dialog wide title={d.title ?? "Video"} onClose={onClose}><div className={css.play_}>{src ? <Film src={src} ratio={d.ratio} /> : <p>This video is still on its way up.</p>}{under}</div></Dialog>;
}
function Example({ id, under, onClose }: { id: string; under: ReactNode; onClose: () => void }) {
  const desk = useDesk(), q = useQ("swipe.many", { ids: [id] }), s = q.data?.[0], e = s?.url ? embedOf(s.url, { dark: dark() }) : null, pic = s?.thumb ?? s?.thumbUrl;
  return (
    <Dialog wide title={s?.title ?? "Example"} onClose={onClose} foot={s && <>{s.url && <ButtonLink href={s.url} icon={ArrowUpRight}>Open on {SITE_NAMES[s.platform] ?? "the web"}</ButtonLink>}<Button onClick={() => { onClose(); desk.host.open(`/swipe?open=${id}`); }}>Open in the swipe file</Button></>}>
      <Answer of={q} wait={<Wait lines={5} />}>{() => (s ? <div className={css.play_}>{s.file?.type.startsWith("video/") ? <Film src={s.file.url} poster={pic} /> : s.file ? <img src={s.file.url} alt={s.title} /> : e ? <Player src={e.src} ratio={e.tall ? 9 / 16 : 16 / 9} title={s.title} /> : pic ? <img src={pic} alt={s.title} /> : <Empty>There is no picture or video of this one yet.</Empty>}{s.read?.hook && <p><b>Hook.</b> {s.read.hook}</p>}{under}</div> : <Empty title="This example is gone">It was taken out of the swipe file.</Empty>)}</Answer>
    </Dialog>
  );
}
function Ours({ id, under, onClose }: { id: string; under: ReactNode; onClose: () => void }) {
  const desk = useDesk(), q = useQ("video.get", { id }), v = q.data?.video, n = q.data?.versions[0], f = n?.urls[0];
  return (
    <Dialog wide title={v ? `${v.code} ${v.title}` : "Our video"} onClose={onClose} foot={v && <Button onClick={() => { onClose(); desk.host.open(`/video/${id}`); }}>Open this video</Button>}>
      <Answer of={q} wait={<Wait lines={5} />}>{() => <div className={css.play_}>{!n || !f ? <Empty title="Nothing to play yet">No version of this video is in the hub.</Empty> : f.type.startsWith("video/") ? <Film src={f.url} poster={n.poster} ratio={n.width && n.height ? n.width / n.height : undefined} /> : n.urls.map((u) => <img key={u.id} src={u.url} alt={u.name} />)}{n && <p className="dim">Version {n.n}</p>}{under}</div>}</Answer>
    </Dialog>
  );
}

const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
export function PickVideo({ not, onPick, onClose }: { /** The video this whiteboard belongs to. */ not?: string | null; onPick: (v: VideoCard) => void; onClose: () => void }) {
  const q = useQ("videos.list", {}), [find, setFind] = useState(""), want = flat(find).split(/\s+/).filter(Boolean), list = (q.data ?? []).filter((v) => v.id !== not && want.every((w) => flat(`${v.code} ${v.title}`).includes(w)));
  return (
    <Dialog wide title="Pick one of our videos" onClose={onClose}>
      <SearchBox label="Search videos" value={find} onValue={setFind} autoFocus />
      <Answer of={q}>{() => list.length ? <><ul className={css.list}>{list.slice(0, 60).map((v) => <li key={v.id}><button type="button" onClick={() => onPick(v)}><Thumb src={v.poster} title={v.title} kind={v.kind} words={false} style={{ width: 50, height: 50 }} /><span><b>{v.title}</b><small><span className="nums">{v.code}</span><StageMark stage={v.stage} /></small></span></button></li>)}</ul>{list.length > 60 && <p className="dim">Search to find the other {list.length - 60}.</p>}</> : <Empty title={find ? `Nothing matches "${find}"` : "No videos yet"}>{find ? "Try fewer words, or its number." : "Make one in the plan first."}</Empty>}</Answer>
    </Dialog>
  );
}
export function AskLink({ onAdd, onClose }: { onAdd: (url: string) => void; onClose: () => void }) {
  const [v, setV] = useState(""), [bad, setBad] = useState(false), add = () => { const u = linkIn(v.trim()) ?? linkIn(`https://${v.trim()}`); if (u) onAdd(u); else setBad(true); };
  return (
    <Dialog title="Add a link" onClose={onClose} onSubmit={add} foot={<Button go submit>Put it on the whiteboard</Button>}>
      <Field label="Link" error={bad ? "That is not a web link. It looks like https://…" : null} help="A video from YouTube, TikTok, Instagram, Facebook or X plays on the whiteboard."><Input type="url" inputMode="url" value={v} onValue={(x) => { setV(x); setBad(false); }} bad={bad} placeholder="https://" autoFocus /></Field>
    </Dialog>
  );
}
