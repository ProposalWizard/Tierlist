/** One post a person makes by hand: save the file, copy the words, open the app, say it is done. Every step stays ticked on this device, so going to another app and back loses nothing. */
import { ArrowUpRight, Check, Copy, Download, Share, SkipForward } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { PLATFORM } from "../../../../shared/lists";
import type { PostView } from "../../../../shared/types";
import { Button, ButtonLink, copy, cx, Dialog, Field, Input, Notice, PlatformMark, sure, Thumb, toast } from "../../kit";
import { keep } from "../../lib/look";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { usePostAct } from "./acts";
import { canShare, fetchFiles, saveFile } from "./files";
import css from "./hand.module.css";
import { canSayYes, linkOf, low } from "./say";

type Did = { file?: 1; title?: 1; text?: 1; open?: 1; link?: string };

export function ByHand({ post: p, targetId, onClose }: { post: PostView; /** Which account of the post. */ targetId: string; onClose: () => void }) {
  const space = useSpace(), when = useWhen(), people = usePeople(), t = p.targets.find((x) => x.id === targetId), key = `hand-${targetId}`;
  const [did, setDid] = useState<Did>(() => { try { return JSON.parse(keep.get(key) ?? "{}") as Did; } catch { return {}; } }), [why, setWhy] = useState<string | null>(null), [got, setGot] = useState<number | null>(null), [news, setNews] = useState<string | null>(null), files = useRef<File[] | null>(null);
  const note = (d: Did) => setDid((was) => { const next = { ...was, ...d }; keep.set(key, JSON.stringify(next)); return next; }), end = () => { keep.set(key, null); onClose(); };
  const done = usePostAct(space.id, "post.handDone", { failed: setWhy, done: () => { toast(t?.state === "done" ? "Link saved" : `Posted on ${t?.account.name}`); end(); } }), skip = usePostAct(space.id, "post.handSkip", { says: "Skipped", done: end });
  if (!t || t.state === "cancelled" || p.state === "cancelled") return <Dialog title="Post by hand" onClose={onClose} foot={<Button onClick={onClose}>Close</Button>}><p>This one was taken out. There is nothing to post.</p></Dialog>;
  const { account: a } = t, { edit, approve } = space.may, app = a.platform === "facebook_profile" ? "Facebook" : a.platform === "other" ? a.name : PLATFORM[a.platform].name, home = /^https?:\/\//.test(a.url ?? "") ? a.url! : PLATFORM[a.platform].home, what = p.kind !== "static" ? "the video" : p.files.length > 1 ? `the ${p.files.length} pictures` : "the picture", late = p.at != null && t.state === "hand", waits = p.state === "draft", sheet = canShare(p.files);

  const save = () => { setNews(null); p.files.forEach((f, i) => setTimeout(() => saveFile(f.download, f.name), i * 400)); note({ file: 1 }); };
  const share = async () => {
    setNews(null);
    try { files.current ??= await fetchFiles(p.files, setGot); setGot(null); await navigator.share({ files: files.current }); note({ file: 1 }); }
    catch (e) { const n = (e as Error).name; if (n === "TooBig") save(); else if (n === "NotAllowedError") setNews("It's ready. Press once more."); else if (n !== "AbortError") setNews("That didn't work. Check your connection, or download it instead."); }
    finally { setGot(null); }
  };
  const finish = () => { const typed = did.link?.trim() ?? "", url = typed ? linkOf(typed) : undefined; if (url === null) { setWhy("That isn't a link. Copy it from the post itself, or leave it empty."); return; } if (t.state === "done" && !url) { setWhy("Paste the link first."); return; } void done.run({ targetId, link: url }); };
  const link = <Field label={t.state === "done" ? "Link to the post" : "Link to the post (you can add it later)"} error={why}><Input type="url" inputMode="url" placeholder="https://" value={did.link ?? ""} onValue={(v) => { setWhy(null); note({ link: v }); }} /></Field>;
  const top = <div className={css.top}><span className={css.pic} data-kind={p.kind}><Thumb src={p.video.poster} title={p.video.title} kind={p.kind} words={false} /></span><div><b>{p.video.title}</b><span className={css.acc}><PlatformMark platform={a.platform} />{a.name}</span>{t.state !== "done" && p.at != null && <span className={late ? css.late : "dim"}>{late ? "Due" : "Set for"} {low(when.at(p.at))}</span>}</div></div>;

  if (t.state === "done") return (
    <Dialog title="Post by hand" onClose={onClose} onSubmit={t.link || !edit ? undefined : finish} foot={<><Button onClick={onClose}>Close</Button>{!t.link && edit && <Button go submit busy={done.busy}>Save the link</Button>}</>}>
      {top}<Notice tone="good" action={t.link ? <ButtonLink small href={t.link} icon={ArrowUpRight}>Open it</ButtonLink> : undefined}>It's posted{t.doneAt ? `, ${low(when.at(t.doneAt))}` : ""}.</Notice>{!t.link && edit && link}
    </Dialog>
  );

  const words: { k: "title" | "text"; label: string; text: string }[] = [{ k: "title" as const, label: "Copy the title", text: t.text.title }, { k: "text" as const, label: t.text.title ? "Copy the description" : "Copy the words", text: t.text.text }].filter((x) => x.text), first = t.words.firstComment?.trim();
  const steps: { k: string; done: boolean; body: (go: boolean) => ReactNode }[] = [
    { k: "file", done: !!did.file, body: (go) => (
      <><Button go={go} icon={sheet ? Share : Download} busy={got !== null} disabled={!p.files.length} className={css.big} onClick={() => (sheet ? void share() : save())}>{got !== null ? `Getting it ready, ${Math.round(got * 100)}%` : `Save ${what}`}</Button>
        {!p.files.length && <p className={css.late}>The file is missing. Upload it again under Review.</p>}{news && <p role="status">{news}</p>}{sheet && <Button text small className={css.other} onClick={save}>Download it instead</Button>}</>) },
    ...words.map((w) => ({ k: w.k, done: !!did[w.k], body: (go: boolean) => <><Button go={go} icon={Copy} className={css.big} onClick={() => void copy(w.text).then((ok) => { if (ok) note({ [w.k]: 1 }); })}>{w.label}</Button><p className={css.words} tabIndex={0}>{w.text}</p></> })),
    ...(home ? [{ k: "open", done: !!did.open, body: (go: boolean) => <><ButtonLink go={go} icon={ArrowUpRight} className={css.big} href={home} onClick={() => note({ open: 1 })}>Open {app}</ButtonLink><p className="dim s">Make the post, paste the words, then come back here.</p></> }] : []),
  ];
  const at = steps.findIndex((s) => !s.done), may = edit && (!waits || approve);
  return (
    <Dialog title="Post by hand" onClose={onClose} className={css.win}>
      {top}
      <ol className={css.steps}>
        {steps.map((s, i) => <li key={s.k} data-done={s.done || undefined}><i><span className="sr">{s.done ? "Done: " : ""}</span>{s.done ? <Check aria-hidden /> : i + 1}</i><div>{s.body(i === at)}</div></li>)}
        {edit && <li className={css.last}><i>{steps.length + 1}</i><div>
          {waits && <p className={css.late}>{may ? "Nobody has said yes to this post yet. Pressing this is your yes." : `This post still needs a yes from ${canSayYes(people.list)}.`}</p>}
          {may && <>{first && <Button small icon={Copy} className={css.other} onClick={() => void copy(first)}>Copy the first comment</Button>}{link}<Button go={at < 0} icon={Check} busy={done.busy} className={css.big} onClick={finish}>It's posted</Button></>}
        </div></li>}
      </ol>
      {edit && <Button text small icon={SkipForward} className={cx(css.other, css.skip)} busy={skip.busy} onClick={() => void sure({ title: `Skip it on ${a.name}?`, text: "The video isn't posted there. The other accounts go on as planned.", yes: "Skip it" }).then((y) => { if (y) void skip.run({ targetId }); })}>Skip this one</Button>}
    </Dialog>
  );
}
