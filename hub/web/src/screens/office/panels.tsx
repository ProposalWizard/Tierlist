/** The office's panels: a cut that plays where you stand, notes on it, and the job list Claude reads. */
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import type { VideoCard } from "../../../../shared/types";
import { Button, Dialog, Field, Input, Wait, toast } from "../../kit";
import { jobText } from "../../kit/claude";
import { copy } from "../../kit/show";
import { useAct, useQ } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { standing } from "./facts";
import css from "./office.module.css";

/** The newest cut itself, playing here, with a link to its page and a note on it. */
function Cut({ id }: { id: string }) {
  const q = useQ("video.get", { id }), space = useSpace(), [text, setText] = useState(""), add = useAct("note.add", { says: "Note saved on that version." });
  if (!q.data) return q.error ? <p className={css.dim}>{q.error.message}</p> : <Wait lines={2} />;
  const v = q.data.versions[0], file = v?.urls[0], wide = q.data.video.kind === "long";
  return <>
    {!v || !file ? <p className={css.dim}>No cut uploaded yet.</p>
      : file.type.startsWith("video") ? <video key={file.id} className={wide ? css.wide : css.tallv} src={file.url} poster={v.poster ?? undefined} controls playsInline preload="none" />
      : <div className={css.strip}>{v.urls.map((u) => <img key={u.id} className={css.tall} src={u.url} alt="" />)}</div>}
    <p><Link className={css.open} href={`/video/${id}?tab=review`}>Open the full page →</Link></p>
    {v && space.may.edit && <form className={css.say} onSubmit={(e) => { e.preventDefault(); if (text.trim()) void add.run({ videoId: id, versionId: v.id, text: text.trim() }).then(() => setText("")); }}>
      <Field label={`Note on version ${v.n}`}><Input value={text} onValue={setText} /></Field><Button submit busy={add.busy}>Save</Button>
    </form>}
  </>;
}
const Head = ({ v }: { v: VideoCard }) => <>
  {v.working && <p className={css.doing}>● Now: {v.working.text}</p>}
  <p className={css.dim}>{standing(v)}{v.planDate ? ` · planned ${v.planDate}` : ""}</p>
</>;

export function VideoPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const v = useQ("videos.list", {}).data?.find((x) => x.id === id);
  return <Dialog title={v ? `${v.code} ${v.title}` : "Video"} wide onClose={onClose}>{v && <Head v={v} />}<Cut id={id} /></Dialog>;
}
/** One agent: only what is in hand. The first one is open; the others load when tapped, so nothing is fetched for nothing. */
export function AgentPanel({ agent, list, mine, onClose }: { agent: { name: string }; list: VideoCard[]; mine: boolean; onClose: () => void }) {
  const [at, setAt] = useState<string | null>(list[0]?.id ?? null);
  return <Dialog title={agent.name} wide onClose={onClose}>
    {!list.length && <p>{mine ? "Nothing of yours" : "Nothing of theirs"} is on the go for the next 7 days.</p>}
    {list.map((v) => <div key={v.id} className={css.row}>
      <button type="button" className={css.pick} aria-expanded={at === v.id} onClick={() => setAt(at === v.id ? null : v.id)}><b>{v.code} {v.title}</b></button>
      <Head v={v} />
      {at === v.id && <Cut id={v.id} />}
    </div>)}
  </Dialog>;
}

/** Who a job is for. The hub has no Claude of its own: the job waits on the list until a chat picks it up. */
const FOR = ["Any Claude", "YouTube chat", "Shorts + statics chat", "Marketing studio chat"];
function Hand({ text, done }: { text: string; done: () => void }) {
  const space = useSpace(), [who, setWho] = useState(FOR[0]!), ask = useAct("ask.create", { says: "On the list. The next Claude that looks will see it." });
  const job = who === FOR[0] ? text : `For the ${who}: ${text}`;
  return <>
    <div className={css.chips}>{FOR.map((f) => <Button key={f} small on={f === who} onClick={() => setWho(f)}>{f}</Button>)}</div>
    <div className={css.chips}>
      <Button go disabled={!text.trim() || !space.may.edit} busy={ask.busy} onClick={() => void ask.run({ kind: "other", text: job.slice(0, 3000) }).then(done)}>Leave it on the list</Button>
      <Button disabled={!text.trim()} onClick={() => void copy(jobText(space, { kind: "other", job }), "Copied. Paste it into that chat to start it now.")}>Copy it for the chat</Button>
    </div>
  </>;
}
function List() {
  const q = useQ("asks.list", {}), when = useWhen(), { name } = usePeople();
  if (!q.data?.length) return null;
  return <><h3 className={css.h}>On the list</h3>{q.data.filter((a) => a.state !== "dropped").slice(0, 8).map((a) => <div key={a.id} className={css.row}>
    <p className={css.note}>{a.text}</p>
    <p className={css.dim}>{name(a.by)} · {when.at(a.at)} · {a.state === "done" ? "Done" : a.state === "taken" ? `${a.takenBy} is on it` : "Waiting"}</p>
    {a.answer && <p className={css.them}>{a.answer}</p>}
  </div>)}</>;
}
export function Jobs({ room, onClose }: { room: string; onClose: () => void }) {
  const [text, setText] = useState("");
  return <Dialog title={`${room}: free computer`} wide onClose={onClose}>
    <p className={css.dim}>Write a job for Claude. It answers here when a chat has done it.</p>
    <Field label="The job"><Input value={text} onValue={setText} /></Field>
    <Hand text={text} done={() => setText("")} />
    <List />
  </Dialog>;
}

type Heard = { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
interface Ear { lang: string; continuous: boolean; interimResults: boolean; onresult: (e: Heard) => void; onend: () => void; onerror: () => void; start(): void; stop(): void }
export function Meeting({ onClose }: { onClose: () => void }) {
  const [lines, setLines] = useState<string[]>([]), [text, setText] = useState(""), [part, setPart] = useState(""), [on, setOn] = useState(false), ear = useRef<Ear | null>(null);
  useEffect(() => () => ear.current?.stop(), []);
  const add = (t: string) => { if (t.trim()) setLines((l) => [...l, t.trim()]); };
  const speak = () => {
    if (on) { ear.current?.stop(); return; }
    const w = window as unknown as { SpeechRecognition?: new () => Ear; webkitSpeechRecognition?: new () => Ear }, Make = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Make) { toast.bad("This browser can't listen. Type the notes instead."); return; }
    const e = new Make(); e.lang = "en-GB"; e.continuous = true; e.interimResults = true;
    e.onresult = (r) => { let now = ""; for (let i = r.resultIndex; i < r.results.length; i++) { const x = r.results[i]!; if (x.isFinal) add(x[0]!.transcript); else now += x[0]!.transcript; } setPart(now); };
    e.onend = () => { setOn(false); setPart(""); }; e.onerror = () => { setOn(false); toast.bad("The microphone didn't work. Type instead."); };
    ear.current = e; e.start(); setOn(true);
  };
  return <Dialog title="Meeting room" wide onClose={onClose}>
    <div className={css.chips}><Button go={!on} on={on} onClick={speak}>{on ? "● Stop" : "Start talking"}</Button></div>
    {lines.map((l, i) => <p key={i} className={css.row}>{l} <button type="button" className={css.x} aria-label="Remove" onClick={() => setLines((x) => x.filter((_, n) => n !== i))}>×</button></p>)}
    {part && <p className={css.dim}>{part}</p>}
    <form className={css.say} onSubmit={(e) => { e.preventDefault(); add(text); setText(""); }}><Field label="Or type a note"><Input value={text} onValue={setText} /></Field><Button submit>Add</Button></form>
    <Hand text={lines.length ? `Notes from the studio meeting:\n${lines.map((l) => `- ${l}`).join("\n")}` : ""} done={() => setLines([])} />
    <List />
  </Dialog>;
}
