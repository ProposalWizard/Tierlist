/** The small windows of a post: move it, change its accounts, change one account's words, say it is already out. */
import { useMemo, useState } from "react";
import { fullOptions, takes } from "../../../../shared/post";
import { checkTarget, stops } from "../../../../shared/checks";
import { PLATFORM } from "../../../../shared/lists";
import type { PostOptions, PostView } from "../../../../shared/types";
import { clean, fitWords } from "../../../../shared/words";
import { Button, Check, ClockInput, DayInput, Dialog, Err, Field, Input, Pick, PlatformMark, toast, useAccounts, Wait } from "../../kit";
import { useAct, useQ } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import type { VideoData } from "../video/part";
import { Editor, Shown } from "./Account";
import { usePostAct } from "./acts";
import { Cover } from "./Cover";
import css from "./post.module.css";
import { Preview } from "./Preview";
import { howSaid, linkOf, low, ready, toAccounts } from "./say";
import { useSlots } from "./times";
import { rawOf, useNow, wordsOf, type Raw } from "./typing";
import { When, type Time } from "./When";

/** Another day or time. With `retry` it is for one failed account only. `day` starts it on another day (the calendar). */
export function MoveWindow({ post: p, retry, needs, day, onClose }: { post: PostView; retry?: string; /** "needs a new yes from Harry", when it does. */ needs: string | null; day?: string; onClose: () => void }) {
  const space = useSpace(), when = useWhen(), now = useNow(), { accounts } = useAccounts(), ids = p.targets.filter((t) => (retry ? t.id === retry : t.state !== "cancelled" && t.state !== "done")).map((t) => t.accountId).join(), accs = useMemo(() => accounts.filter((a) => ids.split(",").includes(a.id)), [accounts, ids]), slots = useSlots(accs, p.kind, { n: 3, skip: p.id, from: day });
  /* What was on the page when this window opened is what a new yes is for. */ const [seen] = useState(p.print), fresh = p.at == null && !retry, [picked, setTime] = useState<Time>(() => ({ day: day ?? (p.at && p.at > Date.now() ? when.dayOf(p.at) : null), clock: p.at ? when.clock(p.at) : null })), [why, setWhy] = useState<string | null>(null), /* Only a day: the good time on it, if there is one. */ time: Time = !picked.now && picked.day && !picked.clock ? { ...picked, clock: slots.find((s) => s.day === picked.day)?.clock ?? null } : picked, said = (r: PostView) => { toast(r.state === "draft" && p.state !== "draft" ? "Moved. It needs a new yes now." : time.now ? "Going out now" : `${fresh ? "Set for" : "Moved to"} ${low(when.at(r.at!))}`); onClose(); };
  const move = usePostAct(space.id, "post.move", { failed: setWhy, done: said }), again = usePostAct(space.id, "post.retry", { failed: setWhy, done: said }), at = time.now ? now : time.day && time.clock ? when.moment(time.day, time.clock) : null, gone = at != null && at < now - 60_000, t = time.now ? { now: true as const } : { day: time.day!, time: time.clock! };
  const go = () => { if (at == null) { setWhy("Pick a day and a time."); return; } if (gone) { setWhy("That time has gone by."); return; } if (!retry && at === p.at) { setWhy("That is when it goes out already."); return; } void (retry ? again.run({ targetId: retry, seen, ...t }) : move.run({ id: p.id, ...t })); };
  return (
    <Dialog title={retry ? "Try at another time" : fresh ? "When should it go out?" : "Move this post"} onClose={onClose} onSubmit={go} foot={<><Button onClick={onClose}>Close</Button><Button go submit busy={move.busy || again.busy}>{time.now ? "Post it now" : at != null && !gone && (retry || at !== p.at) ? `${retry ? "Try it" : fresh ? "Set it for" : "Move it to"} ${low(when.at(at))}` : retry ? "Try it then" : fresh ? "Set the time" : "Move it"}</Button></>}>
      <When value={time} slots={slots} bad={gone} onValue={(x) => { setWhy(null); setTime(x); }} />
      {why && <Err>{why}</Err>}{needs && p.state !== "draft" && <p className="dim">Moving it {needs}.</p>}
    </Dialog>
  );
}

export function AccountsWindow({ post: p, data, needs, onClose }: { post: PostView; data: VideoData; needs: string | null; onClose: () => void }) {
  const space = useSpace(), all = useAccounts(), first = p.targets.filter((t) => t.state !== "cancelled").map((t) => t.accountId), /* Only what was changed here, so an account somebody else adds meanwhile stays. */ [plus, setPlus] = useState<string[]>([]), [minus, setMinus] = useState<string[]>([]), on = [...first.filter((x) => !minus.includes(x)), ...plus.filter((x) => !first.includes(x))], [why, setWhy] = useState<string | null>(null), save = usePostAct(space.id, "post.accounts", { failed: setWhy, done: (r) => { toast(r.state === "draft" ? "Saved. It needs a new yes now." : "Saved"); onClose(); } });
  // A new account shows the words it gets, and those are the ones it gets.
  const added = on.filter((x) => !first.includes(x)), theirs = useQ("words.first", { videoId: p.videoId, accountIds: added }, { on: added.length > 0, keep: true }).data ?? {};
  const has = new Set(data.published.map((x) => x.accountId)), same = !added.length && on.length === first.length;
  return (
    <Dialog title="Accounts for this post" onClose={onClose} onSubmit={() => (on.length ? same ? onClose() : void save.run({ id: p.id, accountIds: on, words: Object.fromEntries(added.flatMap((x) => (theirs[x] ? [[x, theirs[x]]] : []))) }) : setWhy("Pick at least one, or cancel the post instead."))} foot={<><Button onClick={onClose}>Close</Button><Button go submit busy={save.busy}>{on.length ? `Post to ${toAccounts(all.accounts.filter((a) => on.includes(a.id)))}` : "Save"}</Button></>}>
      {!all.q.data ? <Wait /> : all.groups.map((g) => { const list = g.accounts.filter((a) => takes(a, p.kind) || on.includes(a.id)); return list.length ? <div key={g.id} className={css.picks}><h3>{g.name}</h3>{list.map((a) => { const done = p.targets.some((t) => t.accountId === a.id && t.state === "done"); return <div key={a.id}><Check checked={on.includes(a.id)} disabled={done || (!on.includes(a.id) && (!ready(a) || has.has(a.id)))} onChecked={(to) => { const [list, set] = first.includes(a.id) ? [minus, setMinus] as const : [plus, setPlus] as const, rest = list.filter((x) => x !== a.id); setWhy(null); set(to === (list === plus) ? [...rest, a.id] : rest); }}><span className={css.name}><PlatformMark platform={a.platform} />{a.name}<small className="dim">{done ? "Out already" : has.has(a.id) && !on.includes(a.id) ? "Has this video" : ready(a) ? "" : howSaid(a).word}</small></span></Check>{added.includes(a.id) && theirs[a.id] && <Shown platform={a.platform} kind={p.kind} words={theirs[a.id]!} />}</div>; })}</div> : null; })}
      {why && <Err>{why}</Err>}{needs && <p className="dim">Changing the accounts {needs}.</p>}
    </Dialog>
  );
}

/** One account's words on a post that already has its yes. Nothing changes until "Save" is pressed. */
export function WordsWindow({ post: p, targetId, data, needs, again, onClose }: { post: PostView; targetId: string; data: VideoData; needs: string | null; /** It failed, and this person can send it once more straight after. */ again?: boolean; onClose: () => void }) {
  const space = useSpace(), { get } = useAccounts(), t = p.targets.find((x) => x.id === targetId)!, a = get(t.accountId), saved = useQ("words.get", { videoId: p.videoId }), [typed, setTyped] = useState<Partial<Raw>>({}), [opts, setOpts] = useState<PostOptions>({}), [reset, setReset] = useState(false), [moment, setMoment] = useState(false), [why, setWhy] = useState<string | null>(null);
  const retry = usePostAct(space.id, "post.retry", { failed: setWhy, says: "Trying again", done: onClose }), save = usePostAct(space.id, "post.words", { failed: setWhy, done: (r) => { if (again) { void retry.run({ targetId, seen: r.print }); return; } toast(r.state === "draft" && p.state !== "draft" ? "Saved. It needs a new yes now." : "Saved"); onClose(); } });
  if (!a || !saved.data) return <Dialog title={`Words for ${t.account.name}`} onClose={onClose}><Wait /></Dialog>;
  const usual = fitWords({ ...saved.data.words, title: saved.data.words.title || data.video.title }, a.platform, p.kind, a.words ?? {}), from = reset ? usual : t.words, words = clean({ ...from, ...wordsOf(typed) }), ver = data.versions.find((x) => x.id === p.versionId), files = (ver?.urls ?? []).map((f) => ({ bytes: f.bytes, seconds: ver!.seconds, width: ver!.width, height: ver!.height, type: f.type }));
  const problems = checkTarget({ platform: a.platform, name: a.name, kind: p.kind, how: a.how, connected: true, words, files }), bad = stops(problems).filter((x) => x.where !== "video" && x.where !== "account"), nothing = !reset && !Object.keys(typed).length && !Object.keys(opts).length;
  const some = Object.keys(typed).length > 0, sends = reset ? (some ? { words: { title: words.title ?? "", caption: words.caption ?? "", hashtags: words.hashtags ?? [], tags: words.tags ?? [], link: words.link ?? "", firstComment: words.firstComment ?? "" } } : { reset: true }) : some ? { words: wordsOf(typed) } : {};
  const go = () => { setWhy(null); if (nothing) { if (again) void retry.run({ targetId, seen: p.print }); else onClose(); } else if (bad.length) setWhy(bad[0]!.text); else void save.run({ targetId, ...(again ? { seen: p.print } : {}), ...sends, ...(Object.keys(opts).length ? { options: opts } : {}) }); };
  return (
    <Dialog wide title={`Words for ${a.name}`} onClose={onClose} foot={<><Button onClick={onClose}>Close</Button><Button go busy={save.busy || retry.busy} onClick={go}>{again ? "Save and try again" : needs ? "Save and ask for a new yes" : "Save"}</Button></>}>
      <Editor account={a} kind={p.kind} raw={{ ...rawOf(from), ...typed }} words={words} options={fullOptions(a.platform, p.kind, a.how, { ...t.options, ...opts })} problems={problems.filter((x) => x.where !== "video" && x.where !== "account")} changed={!reset && t.edited} onType={(k, v) => { setWhy(null); setTyped((x) => ({ ...x, [k]: v })); }} onOption={(k, v) => setOpts((x) => ({ ...x, [k]: v }))} onReset={() => { setReset(true); setTyped({}); }} onMoment={data.video.coverId ? null : () => setMoment(true)} preview={<Preview account={a} kind={p.kind} words={words} poster={p.video.poster} />} />
      {why && <Err>{why}</Err>}{needs && <p className="dim">Changing the words {needs}.</p>}
      {moment && <Cover video={data.video} src={ver?.urls[0]?.url ?? null} platforms={[a.platform]} at={opts.coverAt ?? t.options?.coverAt} onMoment={(s) => setOpts((x) => ({ ...x, coverAt: s }))} onClose={() => setMoment(false)} />}
    </Dialog>
  );
}

/** A failed or by-hand account somebody posted themselves: its link, when there is one. */
export function PostedWindow({ post: p, targetId, onClose }: { post: PostView; targetId: string; onClose: () => void }) {
  const space = useSpace(), t = p.targets.find((x) => x.id === targetId)!, [link, setLink] = useState(t.link ?? ""), [why, setWhy] = useState<string | null>(null), done = usePostAct(space.id, "post.handDone", { failed: setWhy, done: () => { toast(t.state === "done" ? "Link saved" : `Posted on ${t.account.name}`); onClose(); } });
  const go = () => { const url = link.trim() ? linkOf(link) : undefined; if (url === null) { setWhy("That isn't a link. Copy it from the post itself."); return; } if (t.state === "done" && !url) { setWhy("Paste the link first."); return; } void done.run({ targetId, link: url }); };
  return <Dialog title={t.state === "done" ? "Add its link" : `Posted on ${t.account.name} yourself`} onClose={onClose} onSubmit={go} foot={<><Button onClick={onClose}>Close</Button><Button go submit busy={done.busy}>{t.state === "done" ? "Save the link" : "It's posted"}</Button></>}><Field label={t.state === "done" ? "Link to the post" : "Link to the post (you can add it later)"} error={why}><Input autoFocus type="url" inputMode="url" placeholder="https://" value={link} onValue={(v) => { setLink(v); setWhy(null); }} /></Field></Dialog>;
}

/** "Already posted it somewhere?": keeps the calendar and the numbers true for posts made without the hub. */
export function LogWindow({ video: v, out, onClose }: { video: { id: string; title: string; kind: VideoData["video"]["kind"] }; out: VideoData["published"]; onClose: () => void }) {
  const when = useWhen(), all = useAccounts(), [acc, setAcc] = useState<string | null>(null), [link, setLink] = useState(""), [day, setDay] = useState<string | null>(when.today), [clock, setClock] = useState<string | null>(null), [again, setAgain] = useState(false), [why, setWhy] = useState<string | null>(null), there = out.filter((p) => p.accountId === acc).sort((x, y) => y.at - x.at)[0];
  const log = useAct("post.log", { failed: setWhy, done: () => { toast("Written down"); onClose(); } }), opts = all.groups.flatMap((g) => g.accounts.filter((a) => a.platform !== "practice").map((a) => ({ value: a.id, label: `${a.name} (${PLATFORM[a.platform].name})`, group: all.groups.length > 1 ? g.name : undefined })));
  const go = () => {
    const url = link.trim() ? linkOf(link) : undefined; if (!acc) { setWhy("Pick the account."); return; } if (url === null) { setWhy("That isn't a link. Copy it from the post itself."); return; }
    const at = day && (day !== when.today || clock) ? when.moment(day, clock ?? "12:00") : undefined; if (at && at > Date.now() + 60_000) { setWhy("That time hasn't happened yet."); return; } void log.run({ videoId: v.id, accountId: acc, link: url, at, ...(there && again ? { again } : {}) });
  };
  return (
    <Dialog title="Already posted it?" onClose={onClose} onSubmit={go} foot={<><Button onClick={onClose}>Close</Button><Button go submit busy={log.busy}>Write it down</Button></>}>
      <Field label="Where"><Pick value={acc} options={opts} onValue={(x) => { setAcc(x); setAgain(false); setWhy(null); }} /></Field>
      {there && <Check checked={again} onChecked={(x) => { setAgain(x); setWhy(null); }}>It went up a second time. The first was {when.at(there.at)}</Check>}
      <Field label="Link (you can leave it out)"><Input type="url" inputMode="url" placeholder="https://" value={link} onValue={(x) => { setLink(x); setWhy(null); }} /></Field>
      <div className={css.dayclock}><Field label="Day"><DayInput value={day} max={when.today} onValue={setDay} /></Field><Field label="Time, if you know it"><ClockInput value={clock} onValue={setClock} /></Field></div>
      {why && <Err>{why}</Err>}
    </Dialog>
  );
}
