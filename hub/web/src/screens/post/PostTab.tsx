/** The Post part of a video: what is on its way, what is out, and getting the next one ready. */
import { ArrowUpRight, Plus } from "lucide-react";
import { useState } from "react";
import { Button, ButtonLink, Empty, PlatformMark, useAccounts } from "../../kit";
import { useSpace, useWhen } from "../../lib/me";
import { PostNumbers } from "../results/PostNumbers";
import type { VideoPart } from "../video/part";
import { Composer } from "./Composer";
import css from "./post.module.css";
import { PostCard, Views } from "./PostCard";
import { LogWindow } from "./Windows";

export default function PostTab({ data }: VideoPart) {
  const { may } = useSpace(), when = useWhen(), { get, accounts } = useAccounts(), [fresh, setFresh] = useState(false), [log, setLog] = useState(false), [id, setId] = useState<string | null>(null), [numbers, setNumbers] = useState<string | null>(null);
  const posts = data.posts.filter((p) => p.state !== "cancelled"), going = posts.filter((p) => p.state !== "draft" && p.state !== "done").sort((a, b) => (a.at ?? 0) - (b.at ?? 0)), drafts = posts.filter((p) => p.state === "draft").sort((a, b) => (a.at ?? 9e15) - (b.at ?? 9e15)), done = posts.filter((p) => p.state === "done");
  const known = new Set(posts.flatMap((p) => p.targets.map((t) => t.id))), also = data.published.filter((p) => !p.targetId || !known.has(p.targetId)), out = done.length + also.length > 0, draft = drafts.find((d) => d.id === id) ?? drafts[0] ?? null, writing = may.edit && (!!draft || fresh || (!going.length && !out));
  return (
    <div className={css.all}>
      {going.map((p) => <PostCard key={p.id} post={p} data={data} />)}
      {writing && <Composer key={fresh && !draft ? "fresh" : draft?.id ?? "first"} data={data} draft={fresh ? null : draft} onSent={() => { setFresh(false); setId(null); }} onClose={fresh ? () => setFresh(false) : undefined} />}
      {drafts.filter((d) => fresh || !may.edit || d.id !== draft?.id).map((d) => (may.edit ? <p key={d.id} className={css.from}><span><b>{d.at ? when.at(d.at) : "No time yet"}</b> <span className={css.warn}>{d.missed ? "Missed its time" : "Needs a yes"}</span> <span className="dim">{d.targets.filter((t) => t.state !== "cancelled").map((t) => t.account.name).join(", ")}</span></span><Button small onClick={() => { setFresh(false); setId(d.id); }}>Open it</Button></p> : <PostCard key={d.id} post={d} data={data} />))}
      {done.map((p) => <PostCard key={p.id} post={p} data={data} />)}
      {also.length > 0 && (
        <section className={css.post}><h2>{posts.length ? "Also out" : "Out"}</h2><ul>{also.map((p) => { const a = get(p.accountId); return (
          <li key={p.id} className={css.acc}><div className={css.head} data-out><span className={css.name}>{a && <PlatformMark platform={a.platform} />}<b>{a?.name ?? "An account that was removed"}</b></span><span className={css.facts}><span className="dim s">{when.at(p.at)}</span><Views of={p} onOpen={setNumbers} />{p.link && <ButtonLink small bare href={p.link} icon={ArrowUpRight} aria-label={`Open it on ${a?.name ?? "the platform"}`}>Open</ButtonLink>}</span></div></li>); })}</ul></section>
      )}
      {!posts.length && !also.length && !may.edit && <Empty>Nothing is set for this video yet.</Empty>}
      {may.edit && <div className="row">{!writing && <Button icon={Plus} onClick={() => setFresh(true)}>{out ? "Post it again" : "Post it to more accounts"}</Button>}{accounts.length > 0 && <Button text small className={writing ? css.link : css.also} onClick={() => setLog(true)}>Already posted it somewhere?</Button>}</div>}
      {log && <LogWindow video={data.video} out={data.published} onClose={() => setLog(false)} />}
      {numbers && <PostNumbers id={numbers} onClose={() => setNumbers(null)} />}
    </div>
  );
}
