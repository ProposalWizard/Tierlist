/** Two small jobs that make everything else on the page true: saying which video a post is, and what each video is. */
import { ExternalLink, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { KIND_NAMES } from "../../../../shared/lists";
import { guessVideo, likeness } from "../../../../shared/match";
import type { ResultRow } from "../../../../shared/results";
import type { Published, VideoCard } from "../../../../shared/types";
import { Button, ChoicePick, Dialog, SearchBox, Thumb, toast, useAccounts, Wait } from "../../kit";
import { useAct, useQ } from "../../lib/hub";
import { useWhen } from "../../lib/me";
import { many } from "../../lib/words";
import { NewVideo } from "../plan/NewVideo";
import { AccountName, Pic } from "./bits";
import { usePictures, type Seen } from "./look";
import css from "./results.module.css";

type Lost = Pick<ResultRow, "id" | "title" | "kind" | "accountId" | "at" | "thumb" | "videoId" | "link">;
/** The same video on four accounts is one question, not four. */
export function groupsOf(rows: readonly Lost[]): Lost[][] { const out: Lost[][] = []; for (const r of rows) { const g = out.find((x) => x[0]!.kind === r.kind && (x[0]!.title.toLowerCase() === r.title.toLowerCase() || likeness(x[0]!.title, r.title) >= 0.8) && !x.some((y) => y.accountId === r.accountId && y.title !== r.title)); if (g) g.push(r); else out.push([r]); } return out; }

/** Asks which video one post (or the same post on many accounts) is. */
function Which({ posts, videos, said, onDone, onUndo }: { posts: Lost[]; videos: VideoCard[]; /** Somebody else answered while this was open. */ said?: string | null; onDone: () => void; onUndo?: () => void }) {
  const first = posts[0]!, when = useWhen(), acc = useAccounts(), pictures = usePictures([]), [q, setQ] = useState(""), [fresh, setFresh] = useState(false), act = useAct("published.match", { first: (see, a) => see("results.data", (d) => ({ ...d, rows: d.rows.map((r) => (r.id === a.id || a.also?.includes(r.id) ? { ...r, videoId: a.videoId, alone: !!a.alone } : r)) })) }), ids = { id: first.id, also: posts.slice(1).map((p) => p.id) };
  const guesses = useMemo(() => guessVideo(first.title, videos).map((g) => videos.find((v) => v.id === g.id)!), [first, videos]), found = useMemo(() => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); return w.length ? videos.filter((v) => w.every((x) => `${v.code} ${v.title}`.toLowerCase().includes(x))).slice(0, 6) : []; }, [q, videos]);
  // Gone from the list at once; back again if it couldn't be saved.
  const say = async (v: { id: string; code: string; title: string; kind?: Lost["kind"] } | null) => { onDone(); if (!(await act.run({ ...ids, videoId: v?.id ?? null, ...(v ? { kind: v.kind ?? first.kind } : { alone: true }) }))) { onUndo?.(); return; } toast(v ? `That is ${v.code} ${v.title}.` : "Kept without a video.", { label: "Undo", go: () => { onUndo?.(); void act.run({ ...ids, videoId: null, kind: first.kind }); } }); };
  const card = (v: VideoCard) => <button key={v.id} type="button" className={css.guess} disabled={act.busy} onClick={() => void say(v)}><Thumb src={v.poster} title={v.title} kind={v.kind} words={false} className={css.pic} /><span><b>{v.title}</b><small>{KIND_NAMES[v.kind]} {v.code}</small></span></button>;
  if (said) return <article className={css.which}><h3>{first.title}</h3><p className="dim">{said}</p></article>;
  return (
    <article className={css.which}>
      <div className={css.post}><Pic r={first} pictures={pictures} /><div><h3>{first.title}</h3><small className={css.ons}>{posts.map((p) => <span key={p.id}><AccountName a={acc.get(p.accountId)} /> {when.date(when.dayOf(p.at)).slice(4)}{p.link && /^https?:/i.test(p.link) && <a href={p.link} target="_blank" rel="noreferrer" aria-label={`Open it on ${acc.get(p.accountId)?.name ?? "the site"}`}><ExternalLink size={14} aria-hidden /></a>}</span>)}</small></div></div>
      {(q ? found : guesses).length > 0 && <div className={css.guesses}>{(q ? found : guesses).map(card)}</div>}{q && !found.length && <p className="dim">No video like that.</p>}
      <div className="row"><SearchBox label={guesses.length ? "Another video" : "Find its video"} value={q} onValue={setQ} /><Button icon={Plus} disabled={act.busy} onClick={() => setFresh(true)}>Make a new one</Button><Button disabled={act.busy} onClick={() => void say(null)}>It has none</Button></div>
      {fresh && <NewVideo start={{ title: first.title, kind: first.kind }} onClose={() => setFresh(false)} onMade={(v) => void say(v)} />}
    </article>
  );
}
export function MatchWindow({ s, onClose }: { s: Seen; onClose: () => void }) {
  const videos = useQ("videos.list", {}).data, [groups] = useState(() => groupsOf(s.r.rows.filter((r) => !r.videoId && !r.alone))), [done, setDone] = useState<ReadonlySet<string>>(new Set()), now = useMemo(() => new Map(s.g.rows.map((r) => [r.id, r])), [s.g]);
  // One that somebody else answers stays where it is, so nothing slides under a finger.
  const said = (g: Lost[]) => { const r = now.get(g[0]!.id); return r?.videoId ? `Somebody just said: ${r.code ?? ""} ${r.title}.` : r?.alone ? "Somebody just said it has no video." : null; }, left = groups.filter((g) => !done.has(g[0]!.id)), open = left.filter((g) => !said(g)).length;
  const mark = (id: string, off: boolean) => setDone((d) => { const s = new Set(d); if (off) s.add(id); else s.delete(id); return s; });
  return <Dialog title="Which video is this?" wide onClose={onClose} foot={<Button go={!open} onClick={onClose}>Done</Button>}>{!videos ? <Wait /> : !left.length ? <p>Every post has its video now.</p> : <>{open > 1 && <p className="dim">{many(open, "post")} to go. The numbers join the video, with its hook and series.</p>}{left.slice(0, 8).map((g) => <Which key={g[0]!.id} posts={g} videos={videos} said={said(g)} onDone={() => mark(g[0]!.id, true)} onUndo={() => mark(g[0]!.id, false)} />)}</>}</Dialog>;
}
export function MatchOne({ post, onClose }: { post: Published; onClose: () => void }) { const videos = useQ("videos.list", {}).data; return <Dialog title="Which video is this?" wide onClose={onClose}>{videos ? <Which posts={[post]} videos={videos} onDone={onClose} /> : <Wait />}</Dialog>; }

/** Videos that went out and don't say their hook, the most watched first. */
export function untold(s: Seen): { id: string; title: string; code: string | null; views: number; row: ResultRow }[] { const m = new Map<string, { id: string; title: string; code: string | null; views: number; row: ResultRow }>(); for (const r of s.r.rows) if (r.videoId && !r.hook) { const x = m.get(r.videoId); if (x) x.views += r.views ?? 0; else m.set(r.videoId, { id: r.videoId, title: r.title, code: r.code, views: r.views ?? 0, row: r }); } return [...m.values()].sort((a, b) => b.views - a.views); }
export function TellWindow({ s, onClose }: { s: Seen; onClose: () => void }) {
  const [list] = useState(() => untold(s)), [n, setN] = useState(25), pictures = usePictures(list.slice(0, n).map((x) => x.id)), now = useMemo(() => new Map(s.g.rows.flatMap((r) => (r.videoId ? [[r.videoId, r] as const] : []))), [s]), left = list.filter((x) => !now.get(x.id)?.hook).length;
  const act = useAct("video.update", { first: (see, { id, hook, series, audience }) => see("results.data", (d) => ({ ...d, rows: d.rows.map((r) => (r.videoId === id ? { ...r, ...(hook !== undefined ? { hook } : {}), ...(series !== undefined ? { series } : {}), ...(audience !== undefined ? { audience } : {}) } : r)) })) });
  return (
    <Dialog title="What is each video?" wide onClose={onClose} foot={<Button go onClick={onClose}>Done</Button>}>
      <p className="dim">{left ? `${many(left, "video")} without a hook. Say how each one starts, and the page can say which starts work.` : "Every video here says its hook now."}</p>
      <ul className={css.tell}>{list.slice(0, n).map((x) => { const r = now.get(x.id) ?? x.row; return <li key={x.id}><div className={css.post}><Pic r={x.row} pictures={pictures} /><div><b>{x.title}</b><small>{KIND_NAMES[x.row.kind]} {x.code}, {many(x.views, "view")}</small></div></div><ChoicePick list="hook" aria-label={`Hook of ${x.title}`} empty="Hook" value={r.hook} onValue={(hook) => void act.run({ id: x.id, hook })} /><ChoicePick list="series" aria-label={`Series of ${x.title}`} empty="Series" value={r.series} onValue={(series) => void act.run({ id: x.id, series })} /><ChoicePick list="audience" aria-label={`Audience of ${x.title}`} empty="Audience" value={r.audience} onValue={(audience) => void act.run({ id: x.id, audience })} /></li>; })}</ul>
      {list.length > n && <button type="button" className={css.link} onClick={() => setN(n + 25)}>Show more</button>}
    </Dialog>
  );
}
