/** One video: what it is and the one thing it needs next, then its four parts. */
import { Archive, ArchiveRestore, ChevronLeft, ChevronRight, ClipboardList, Copy, Ellipsis, Film, History as Clock, Link2, PenLine, Send, Sparkles } from "lucide-react";
import { Fragment, Suspense, useEffect, useMemo, useState } from "react";
import { useLocation, useParams, useSearchParams } from "wouter";
import { whoDid } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { Answer, Back, Button, copy, Empty, IconButton, jobText, Menu, Notice, Tabs, Wait } from "../../kit";
import { cameFrom } from "../../lib/back";
import { cache, useAct, useQ } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { pickFiles, useDrop } from "../library/files";
import { Over } from "../library/Over";
import { useWalk } from "../edits/walk";
import { useEdits, type Edits } from "../plan/bits";
import { canSayYes } from "../post/say";
import { Facts } from "./Facts";
import { Family, kinOf } from "./Family";
import { nextStep } from "./next";
import type { VideoData, VideoPart } from "./part";
import { soon } from "./soon";
import { Title } from "./Title";
import css from "./video.module.css";

const PARTS = { script: soon(() => import("../script/ScriptTab")), board: soon(() => import("../boards/VideoBoard")), review: soon(() => import("../review/Review")), post: soon(() => import("../post/PostTab")) };
const Upload = soon(() => import("../library/Upload").then((m) => ({ default: m.Upload }))), History = soon(() => import("./History").then((m) => ({ default: m.History }))), Together = soon(() => import("./Together").then((m) => ({ default: m.Together })));
type Part = keyof typeof PARTS;
/** Fetches one part ahead, or all of them. */
export const begin = (part?: string): Promise<unknown> => Promise.all(Object.entries(PARTS).filter(([k]) => !part || k === part).map(([, x]) => x.get()));
const NAMES = [{ value: "script", label: "Script", icon: PenLine }, { value: "board", label: "Whiteboard", icon: ClipboardList }, { value: "review", label: "Review", icon: Film }, { value: "post", label: "Post", icon: Send }] as const;

export default function Video() {
  const { id = "" } = useParams<{ id: string }>(), [search, setSearch] = useSearchParams(), space = useSpace(), q = useQ("video.get", { id }), edits = useEdits(), data = q.data, [files, setFiles] = useState<File[] | null>(null), [from] = useState(cameFrom);
  const part = (Object.hasOwn(PARTS, search.get("tab") ?? "") ? search.get("tab") : "script") as Part, P = PARTS[part], go: VideoPart["go"] = (p) => setSearch({ tab: p }, { replace: true });
  // Coming from the plan, the list knows this video already: its head stands there at once, the rest follows.
  const list = useMemo(() => cache.getQueryData<VideoCard[]>([space.id, "videos.list", {}]) ?? [], [space.id, id]), listed = useMemo(() => list.find((v) => v.id === id), [list, id]), v = data?.video ?? listed, ready = !!data; useTitle(v?.title); // eslint-disable-line react-hooks/exhaustive-deps
  const kin = data?.family ?? (listed ? kinOf(listed, list) : []);
  // The other parts are fetched while nothing else is going on, so a tab opens at once.
  useEffect(() => { if (!ready) return; const t = setTimeout(() => { for (const x of [...Object.values(PARTS), History]) void x.get().catch(() => {}); }, 400); return () => clearTimeout(t); }, [ready]);
  if (!data && q.error?.code === "gone") return <><Back href={from.href} label={from.label} /><Empty title="This video is gone">It may have been taken off the hub.</Empty></>;
  return (
    <>
      <div className={css.bar}><div><Back href={from.href} label={from.label} /></div>{part === "review" && from.path === "/edits" && <Round id={id} />}{v && <Step key={`step${id}`} v={v} posts={data?.posts} part={part} go={go} files={files} setFiles={setFiles} />}{v && <More key={`more${id}`} v={v} data={data} part={part} edits={edits} />}</div>
      {v && <Family key={`kin${id}`} v={v} all={kin} part={part} />}
      {v && <Title key={id} code={v.code} value={v.title} label="Title of this video" readOnly={!space.may.edit} save={(title) => edits.set(v, { title })} />}
      {v && <Facts key={`facts${id}`} v={v} edits={edits} />}
      {v?.working && !v.archivedAt && <Working v={v} is={v.working} />}
      {v?.archivedAt && <div className={css.away}><Notice action={space.may.edit && <Button small onClick={() => void edits.away([v], false)}>Bring it back</Button>}>This video is put away.</Notice></div>}
      {v && <Tabs className={css.tabs} value={part} onValue={go} label="Parts of this video" options={NAMES.map((n) => ({ ...n, count: n.value === "review" ? v.openNotes : null }))} />}
      <div className={css.part}><Answer of={q} lines={6}>{(d) => <Suspense fallback={<Wait />}><P key={id} data={d} go={go} upload={setFiles} /></Suspense>}</Answer></div>
    </>
  );
}

/** Which cut of how many this is, when you came from Edits, and the way to the next one. */
function Round({ id }: { id: string }) {
  const w = useWalk(id, true), [, to] = useLocation(), open = (x: string | null) => x && to(`/video/${x}?tab=review`, { replace: true }); if (!w || w.of < 2) return null;
  return <span className={css.round}><IconButton icon={ChevronLeft} label="The cut before this one" disabled={!w.before} onClick={() => open(w.before)} /><span>{w.at} of {w.of}</span><IconButton icon={ChevronRight} label="Next cut" disabled={!w.next} onClick={() => open(w.next)} /></span>;
}

/** What somebody or their Claude is doing on it right now, in their own words, so two people don't do the same. It goes by itself after a day, or when a new version or a post comes in. */
function Working({ v, is }: { v: VideoCard; is: NonNullable<VideoCard["working"]> }) {
  const { may } = useSpace(), when = useWhen(), people = usePeople(), end = useAct("video.working");
  return <div className={css.now}><p><b>{whoDid(is, people.name)}</b> is on it: {is.text} <small>{when.ago(is.at)}</small></p>{may.edit && <Button text small busy={end.busy} onClick={() => void end.run({ id: v.id, text: null })}>Not any more</Button>}</div>;
}

/** The one thing to do next, or in plain words where it stands. In the part it belongs to it isn't said twice. */
function Step({ v, posts, part, go, files, setFiles }: { v: VideoCard; posts?: VideoData["posts"]; part: Part; go: VideoPart["go"]; files: File[] | null; setFiles: (f: File[] | null) => void }) {
  const { may } = useSpace(), when = useWhen(), people = usePeople();
  const n = nextStep(v, { edit: may.edit, approve: may.approve, yes: canSayYes(people.list), at: when.at, now: Date.now() }, posts);
  // The other parts take what is dropped on them themselves.
  const over = useDrop(part === "post" && may.edit && !files ? setFiles : null);
  // A post's own card says all of it, with the same buttons.
  const here = !n || n.part === part || (!!n.news && part === "post"), line = n && part !== "post" ? n.news ?? (n.todo || here ? null : n.say) : null;
  const act = () => { if (!n) return; go(n.part); if (n.file) { void Upload.get().catch(() => {}); void pickFiles().then((f) => { if (f.length) setFiles(f); }); } };
  return (
    <>
      {line && <p data-beside={n?.news && !here ? "" : undefined}>{line.split(/(?<=\d\d:\d\d) /).map((x, i) => <Fragment key={x}>{i ? " " : ""}<span>{x}</span></Fragment>)}</p>}
      {n?.todo && !here && <Button go onClick={act}>{n.say}</Button>}
      {over && <Over n={(v.latest?.n ?? 0) + 1} />}
      {files && <Suspense><Upload files={files} video={{ id: v.id, code: v.code, title: v.title }} onClose={() => setFiles(null)} /></Suspense>}
    </>
  );
}

function More({ v, data, part, edits }: { v: VideoCard; data?: VideoData; part: Part; edits: Edits }) {
  const space = useSpace(), [, to] = useLocation(), [past, setPast] = useState(false), [tie, setTie] = useState(false);
  return (
    <>
      <Menu end button={(p) => <IconButton icon={Ellipsis} label="More for this video" {...p} />} items={[
        { label: "Copy link", icon: Copy, onPick: () => void copy(`${location.origin}/${space.handle}/video/${v.id}${part === "script" ? "" : `?tab=${part}`}`, "Link copied.") },
        { label: "Copy it for your Claude", note: "Paste it into your own chat", icon: Sparkles, onPick: () => void copy(jobText(space, { kind: "other", video: v, job: "Read everything about this video first: its facts, script, examples, newest version, open notes and posts. Then ask me what I need." }), "Copied. Paste it into your Claude.") },
        { label: "History", icon: Clock, off: !data, onPick: () => setPast(true) },
        space.may.edit && v.kind !== "long" && !v.archivedAt && { label: v.partOf ? "Change its YouTube video" : "Link to a YouTube video", icon: Link2, onPick: () => setTie(true) },
        space.may.edit && "line", space.may.edit && { label: v.archivedAt ? "Bring back" : "Put away", icon: v.archivedAt ? ArchiveRestore : Archive, onPick: () => void edits.away([v], !v.archivedAt).then((ok) => { if (ok && !v.archivedAt) to(cameFrom().href); }) },
      ]} />
      {past && data && <Suspense><History data={data} onClose={() => setPast(false)} /></Suspense>}
      {tie && <Suspense><Together v={v} onClose={() => setTie(false)} /></Suspense>}
    </>
  );
}
