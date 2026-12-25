/** The Script part of a video: the script, with its examples and its pages beside it. */
import { ClipboardCopy, Ellipsis, FileText, History, Plus } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { write, type Block } from "../../../../shared/markdown";
import { refsIn, saidWords, saySeconds } from "../../../../shared/page";
import type { Doc, SwipeView } from "../../../../shared/types";
import { Answer, Button, copy, cx, ForClaude, IconButton, Menu, toast, Wait } from "../../kit";
import { Md } from "../../kit/md";
import { useAct, useQ } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { ExampleCard, PickExamples } from "../swipe/Example";
import type { VideoData, VideoPart } from "../video/part";
import { NewOne } from "./PickOne";
import { PlacedCard } from "./Placed";
import css from "./script.module.css";
import { Writer, type Pen, type Start } from "./Writer";
const Versions = lazy(() => import("./Versions").then((m) => ({ default: m.Versions })));

/** The shape their videos have. Only the headings are there; the words under them are hints, not text. */
const SHAPE: Start = {
  text: "## Hook\n\n## Beats\n\n## Payoff\n\n## Question to end on",
  under: { hook: "The first line. Why would anyone stay?", beats: "What happens, one line at a time", payoff: "The answer they waited for", "question to end on": "One that people answer in the comments" },
};

/** A static is a picture: nobody says anything out loud. */
const PICTURE: Start = { text: "## On the picture\n\n## Question to end on", under: { "on the picture": "What it shows, line by line", "question to end on": SHAPE.under["question to end on"]! } };
/** What a Claude is asked to do: write it, or make it better. */
const JOBS = {
  video: ["Write the script for this video. Look at the examples first, then save it as this video's script.", "Make this video's script better: a stronger first line, shorter sentences, nothing twice. Keep what it says and everything placed in it. Save it as this video's script."],
  picture: ["Write what goes on this picture, line by line. Look at the examples first and check every name and number, then save it as its script.", "Make the words on this picture better: fewer of them, and every name and number checked. Keep everything placed in the text. Save it as its script."],
} as const;

export default function ScriptTab({ data, go }: VideoPart) {
  const { video } = data, { may } = useSpace(), q = useQ("doc.get", { videoId: video.id });
  return (
    <div className={css.script}>
      <Answer of={q} wait={<Wait lines={8} />}>{(doc) => (may.edit
        ? <Writer key={video.id} has={doc} of={{ videoId: video.id }} label={`Script of ${video.code}`} shape={video.kind === "static" ? PICTURE : SHAPE} onVideoFile={() => go("review")} side={(pen, status) => <Side pen={pen} doc={doc} data={data}>{status}</Side>} />
        : <Reading doc={doc} />)}</Answer>
      <div className={css.beside}><Examples data={data} /><Pages data={data} /></div>
    </div>
  );
}
/** The page for somebody who may only look. */
export function Reading({ doc }: { doc: Doc | null }) {
  return <div className={css.writer}><div className={css.reading}>{doc?.body.trim() ? <Md page placed={(r) => <PlacedCard of={r} />}>{doc.body}</Md> : <p className="dim">Nothing has been written yet.</p>}</div></div>;
}

/* ------------------------------------------------ above the text */
function Side({ pen, doc, data: { video, examples }, children }: { pen: Pen; doc: Doc | null; data: VideoData; children: ReactNode }) {
  const [old, setOld] = useState(false), named = useQ("swipe.many", { ids: examples.slice(0, 60) }, { on: examples.length > 0 }).data;
  /** What a Claude should look at first: the examples beside the script, and the ones in it. */
  const look = () => { const l = new Map<string, string>([...(named ?? []).map((s): [string, string] => [s.id, s.title]), ...refsIn(pen.text()).filter((r) => r.what === "swipe").map((r): [string, string] => [r.id, r.name])]); return l.size ? `Examples to look at first:\n${[...l].map(([id, t]) => `- ${t} (${id})`).join("\n")}` : ""; };
  return (
    <>
      {pen.clear ? <Button text small onClick={pen.clear}>Start blank</Button> : <Say pen={pen} kind={video.kind} />}{children}
      <ForClaude small kind="script" video={video} more={look} job={JOBS[video.kind === "static" ? "picture" : "video"][pen.blank ? 0 : 1]}>{pen.blank ? "Let Claude write it" : "For Claude"}</ForClaude>
      <Menu end button={(p) => <IconButton small icon={Ellipsis} label="More for this script" {...p} />} items={[
        { label: "Copy the words", note: video.kind === "static" ? undefined : "Only what is said out loud", icon: ClipboardCopy, off: pen.blank, onPick: () => { const w = saidWords(pen.text()); if (w) void copy(w, "The words are copied."); else toast.bad("There are no words to say yet."); } },
        { label: "Older versions", icon: History, off: !doc, onPick: () => void pen.save().then(() => setOld(true)) },
      ]} />
      {old && doc && <Suspense><Versions doc={doc} title={`Script of ${video.code}`} onClose={() => setOld(false)} /></Suspense>}
    </>
  );
}
/** "38 s", "1m 20s", "9 min". Over a minute it is a guess to the nearest five seconds, over five minutes to the minute. */
const long = (s: number) => { if (s < 60) return `${s} s`; if (s >= 300) return `${Math.round(s / 60)} min`; const r = Math.round(s / 5) * 5; return `${Math.floor(r / 60)}m${r % 60 ? ` ${r % 60}s` : ""}`; };
/** How long it takes to say. With words picked: how long those take. */
function Say({ pen, kind }: { pen: Pen; kind: VideoData["video"]["kind"] }) {
  const { editor } = pen, now = useRef(pen), [t, setT] = useState<{ all: number; part: number | null }>({ all: 0, part: null }); now.current = pen;
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined; const count = () => { const { from, to, empty } = editor.state.selection; setT({ all: saySeconds(now.current.text(true)), part: empty ? null : saySeconds(write(editor.state.doc.cut(from, to).toJSON() as Block)) }); }, soon = () => { clearTimeout(wait); wait = setTimeout(count, 200); };
    count(); editor.on("transaction", soon); return () => { clearTimeout(wait); editor.off("transaction", soon); };
  }, [editor]);
  if (kind === "static" || !t.all) return <span />; const over = kind === "short" && t.all > 60;
  return t.part ? <span title="How long the words you picked take to say">{long(t.part)} of {long(t.all)}</span> : <span className={cx(over && css.over60)} title={over ? "Shorts do best under a minute" : "How long it takes to say"}>About {long(t.all)}{over ? ", long for a short" : ""}</span>;
}

/* ------------------------------------------------ beside the text */
function Examples({ data: { video, examples } }: { data: VideoData }) {
  const { may } = useSpace(), [pick, setPick] = useState(false), q = useQ("swipe.many", { ids: examples.slice(0, 60) }, { on: examples.length > 0, keep: true });
  const act = useAct("video.example", { first: (see, a) => see("video.get", (d) => (d.video.id !== a.id ? d : { ...d, examples: a.on === false ? d.examples.filter((x) => x !== a.swipeId) : d.examples.includes(a.swipeId) ? d.examples : [...d.examples, a.swipeId] })) }), set = (swipeId: string, on: boolean) => void act.run({ id: video.id, swipeId, on });
  if (!examples.length && !may.edit) return null; const by = new Map((examples.length ? q.data ?? [] : []).map((s) => [s.id, s])), shown = examples.map((id) => by.get(id)).filter((s): s is SwipeView => !!s);
  return (
    <section aria-label="Examples">
      <header><h2>Examples</h2>{may.edit && examples.length > 0 && <Button small icon={Plus} onClick={() => setPick(true)}>Add</Button>}</header>
      {examples.length ? <Answer of={q} lines={3}>{() => <div className={css.examples}>{shown.map((s) => <ExampleCard key={s.id} swipe={s} onRemove={may.edit ? () => set(s.id, false) : undefined} />)}</div>}</Answer> : <Button icon={Plus} onClick={() => setPick(true)}>Add an example</Button>}
      {pick && <PickExamples picked={examples} onPick={set} onClose={() => setPick(false)} />}
    </section>
  );
}
function Pages({ data: { video, docs } }: { data: VideoData }) {
  const { may } = useSpace(), when = useWhen(), pages = docs.filter((d) => d.kind === "page"), [, go] = useLocation(), [making, setMaking] = useState(false); if (!pages.length && !may.edit) return null;
  return (
    <section aria-label="Pages">
      <header><h2>Pages</h2>{may.edit && <Button small icon={Plus} onClick={() => setMaking(true)}>New</Button>}</header>
      {pages.length > 0 && <ul className={css.list}>{pages.map((d) => <li key={d.id}><Link href={`/page/${d.id}`} className={css.go}><FileText aria-hidden /><span className={css.says}><b>{d.title}</b><span className={css.meta}>{when.ago(d.changedAt)}</span></span></Link></li>)}</ul>}
      {making && <NewOne what="page" videoId={video.id} onClose={() => setMaking(false)} onMade={(p) => go(`/page/${p.id}`)} />}
    </section>
  );
}
