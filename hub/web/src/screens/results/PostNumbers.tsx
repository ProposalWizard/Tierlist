/** One post and everything known about it: its views against a usual post here, all its numbers, where viewers left, where they came from, and the same video elsewhere. Other pages open it too. */
import { Reply } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { KIND_NAMES } from "../../../../shared/lists";
import { ageSays, cap, earlier, listOf, NUMBER_NAMES, ONE, scoreSays, whyNone } from "../../../../shared/reading";
import { biggestDrop, ENOUGH, pct, rate, readLeft, rising, timesShort, timesWord } from "../../../../shared/results";
import { clip } from "../../../../shared/time";
import type { Numbers } from "../../../../shared/types";
import { Answer, Button, ButtonLink, cx, Dialog, Notice, Seg, sure } from "../../kit";
import { HubError, useAct, useQ, type ResultOf } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { full, many, short } from "../../lib/words";
import { AccountName, Dash, Key, Pic, Then, Times, useNarrow } from "./bits";
import { Bars, Climb, Watching } from "./charts";
import { countrySays, fromSays, shares, whoSays } from "../../../../shared/viewers";
import { onSite } from "./names";
import { usePictures } from "./look";
import css from "./results.module.css";
import { MatchOne } from "./Tidy";
import { TypeOne } from "./Type";

const DAY = 86_400_000;
type One = ResultOf<"published.get">;
const web = (s: string | null | undefined) => (s && /^https?:\/\//i.test(s) ? s : null);

export function PostNumbers({ id, onClose }: { /** The id of the published post. */ id: string; onClose: () => void }) {
  const [at, setAt] = useState(id), q = useQ("published.get", { id: at }, { keep: true }), { may } = useSpace(), [job, setJob] = useState<"" | "type" | "match">(""), out = useAct("published.remove", { says: "Taken out", done: onClose }); useEffect(() => setAt(id), [id]);
  const d = q.data, link = web(d?.post.link), hand = d?.account.how === "hand" && !d.post.goneAt && may.edit;
  /** Only what somebody typed in can be a mistake. What the platform showed us, or what went out from here, really happened. */
  const typed = (x: One) => may.edit && x.post.source === "hand" && !x.post.targetId, takeOut = async (x: One) => { if (await sure({ title: "Take this record out?", text: `It leaves the numbers and the calendar. ${x.account.platform === "other" ? "The post itself stays where it is." : `Nothing changes on ${onSite(x.account.platform)}.`}`, yes: "Take it out", danger: true })) void out.run({ id: x.post.id }); };
  return (
    <Dialog title="How it did" wide onClose={onClose} foot={d && !q.error && (link || d.video) ? <>{d.video && <Link href={`/video/${d.video.id}`} className={css.flink} onClick={onClose}>Open the video</Link>}{link && <ButtonLink href={link}>See it on {onSite(d.account.platform)}</ButtonLink>}</> : undefined}>
      {q.error instanceof HubError && q.error.code === "gone" ? <Notice tone="warn">{q.error.message}</Notice> : <Answer of={q.error ? { ...q, data: undefined } : q} lines={7}>{(x) => <Body key={x.post.id} d={x} onSwitch={setAt} bar={(hand || typed(x) || (may.edit && !x.post.videoId && !x.post.alone)) && <div className="row">{hand && job !== "type" && <Button small go={x.post.views == null} onClick={() => setJob("type")}>{x.post.views == null ? "Type in its numbers" : "Type in new numbers"}</Button>}{may.edit && !x.post.videoId && !x.post.alone && <Button small onClick={() => setJob("match")}>Which video is this?</Button>}{typed(x) && <button type="button" className={css.link} disabled={out.busy} onClick={() => void takeOut(x)}>Written down by mistake?</button>}</div>}>{job === "type" && <TypeOne post={x.post} onDone={() => setJob("")} />}</Body>}</Answer>}
      {job === "match" && d && <MatchOne post={d.post} onClose={() => setJob("")} />}
    </Dialog>
  );
}

function Body({ d, onSwitch, bar, children }: { d: One; onSwitch: (id: string) => void; bar?: ReactNode; children?: ReactNode }) {
  const { post: p, account: a, score, usual } = d, when = useWhen(), pictures = usePictures([p.videoId]), age = (Date.now() - p.at) / DAY, title = d.video?.title ?? p.title;
  const mine = useMemo(() => { const r = rising(d.snaps).map((s) => ({ day: Math.max(0, (s.at - p.at) / DAY), views: s.views! })), last = r.at(-1); if (p.views != null && p.numbersAt != null) { const day = (p.numbersAt - p.at) / DAY; /* Read again within half an hour: the newest takes the place of the one before, so the picture says the same as the number over it. */ if (!last || p.views >= last.views) { if (last && day <= last.day + 0.02) r.pop(); r.push({ day, views: p.views }); } } return r; }, [d]);
  const early = mine.some((m) => m.day <= 28.5), long = mine.some((m) => m.day > 28.5), [whole, setWhole] = useState(!early), to = whole && long ? Math.ceil(Math.max(...mine.map((m) => m.day))) : ([3, 7, 14, 28].find((x) => age <= x) ?? 28);
  const kind = <>{KIND_NAMES[p.kind]}{p.seconds ? `, ${clip(p.seconds)}` : ""}</>;
  return (
    <>
      <div className={css.one}><Pic r={{ videoId: p.videoId, thumb: web(p.thumb), title, kind: p.kind }} pictures={pictures} className={css.big} />
        <div className={css.told}><h3>{title}</h3><p className={css.meta}><AccountName a={a} /><span>{when.at(p.at)}</span><span>{kind}</span></p></div>
        <div className={css.judged}><p className={css.verdict}><Times of={score} kind={p.kind} big /><span><b>{p.views == null ? "No numbers yet" : score?.times == null ? "Too early to say" : cap(timesWord(score.times))}</b><small>{p.views == null ? (a.how === "hand" ? "On this account they are typed in by hand." : a.state === "ok" ? "They are read a few times a day." : "This account isn't connected.") : score && scoreSays(score, p.kind)}{earlier(score, p.views) && ` This one has ${full(p.views)} now, but fewer than ${ENOUGH} others were read that late.`}</small></span></p>{bar}</div></div>
      {p.goneAt && <Notice tone="warn">This post was taken down. These are its last numbers.</Notice>}
      {a.platform === "youtube" && !p.goneAt && <Changes d={d} />}
      {children}
      {mine.length > 0 && <section className={css.part}><div className={css.h}><h3>{full(p.views)} views{p.numbersAt ? <small className={css.aside1}>{a.how === "hand" ? "typed in" : "read"} {when.ago(p.numbersAt)}</small> : null}</h3>{early && long && <Seg label="Days to show" value={whole ? "all" : "28"} onValue={(v) => setWhole(v === "all")} options={[{ value: "28", label: "First 28 days" }, { value: "all", label: "All" }]} />}</div>
        <Climb mine={mine} usual={usual} to={to} /><Key of={[[css.kmine, "This post"], usual.length > 0 && [css.kusual, `The usual ${ONE[p.kind]} here`], usual.length > 0 && [css.kband, "Half of them land in here"]]} /><Ages d={d} young={age < 1} /></section>}
      <All d={d} /><Left d={d} /><From d={d} /><Same d={d} onSwitch={onSwitch} /><Comments d={d} />
    </>
  );
}

/** The title or the cover of a video that is out, changed on YouTube from here, with what was there kept so it can go back. */
function Changes({ d }: { d: One }) {
  const { may } = useSpace(), when = useWhen(), change = useAct("published.change", { says: "On its way to YouTube" }), [open, setOpen] = useState(false), [title, setTitle] = useState(d.post.title), [cover, setCover] = useState(false);
  const list = ((d.details as Record<string, unknown>).changes ?? []) as { n: number; at: number; state: "waiting" | "done" | "failed"; why?: string; want: { title?: string }; before?: { title: string } }[], waiting = list.some((x) => x.state === "waiting");
  if (!may.approve && !list.length) return null;
  const go = async () => { const t = title.trim(), r = await change.run({ id: d.post.id, ...(t && t !== d.post.title ? { title: t } : {}), ...(cover ? { cover: true } : {}) }); if (r) { setOpen(false); setCover(false); } };
  return (
    <section className={css.part}>
      <div className={css.h}><h3>Title and cover</h3>{may.approve && !open && <Button small disabled={waiting} onClick={() => { setTitle(d.post.title); setOpen(true); }}>{waiting ? "On its way" : "Change"}</Button>}</div>
      {open && <div className="stack">
        <input aria-label="New title" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
        {d.video?.coverId ? <label className="row"><input type="checkbox" checked={cover} onChange={(e) => setCover(e.target.checked)} /> Use the video's cover picture in the hub</label> : <p className="dim s">To change the picture, put a cover on the video first.</p>}
        <div className="row"><Button go busy={change.busy} disabled={!cover && title.trim() === d.post.title} onClick={() => void go()}>Change it on YouTube</Button><Button onClick={() => setOpen(false)}>Cancel</Button></div>
      </div>}
      {list.slice().reverse().map((x) => <p key={x.n} className="s">{when.at(x.at)} · {x.state === "waiting" ? "on its way" : x.state === "failed" ? `did not work: ${x.why ?? ""}` : "changed"}{x.state === "done" && x.before && x.want.title !== undefined ? `. Before: "${x.before.title}"` : ""}{x.state === "done" && may.approve && !waiting && <> · <Button text small onClick={() => void change.run({ id: d.post.id, undo: x.n })}>Put the old one back</Button></>}</p>)}
    </section>
  );
}
/** The fair comparison, written out: this post and the usual one at each age this one was read. */
function Ages({ d: { ages, score }, young }: { d: One; young: boolean }) {
  const narrow = useNarrow(), most = narrow ? 4 : 6, big = (n: number) => (narrow && n >= 1e5 ? short(n) : full(n)); if (!ages.length) return young ? <p className="dim s">The first fair comparison comes 24 hours after it went out.</p> : null;
  /* More than fit: the ages that can be compared, and the newest. */ const cols = (ages.length > most ? ages.filter((x, k) => x.usual != null || k === ages.length - 1) : ages).slice(-most), head = (d: number) => (d < 1.05 ? "24 hours" : d < 1.5 ? `${Math.round(d * 24)} hours` : ageSays(d)), none = <Dash why={`Fewer than ${ENOUGH} other posts were read at this age`} />;
  return <div className={css.scroll}><table className={css.ages}><thead><tr><td />{cols.map((x) => <th key={x.age} scope="col">{head(x.age)}</th>)}</tr></thead><tbody><tr><th scope="row">This post</th>{cols.map((x) => <td key={x.age}>{big(x.views)}</td>)}</tr><tr><th scope="row">The usual one</th>{cols.map((x) => <td key={x.age}>{x.usual == null ? none : big(x.usual)}</td>)}</tr><tr><th scope="row">Times normal</th>{cols.map((x) => <td key={x.age} className={x.age === score?.age ? css.used : undefined}>{!x.usual ? none : timesShort(x.views / x.usual)}</td>)}</tr></tbody></table></div>;
}

/** Only what could be known: a person types in these four by hand, and a picture isn't watched. */
const TYPED: (keyof Numbers)[] = ["likes", "comments", "shares", "saves"], WATCH: (keyof Numbers)[] = ["avgPct", "avgSeconds", "minutes", "skipRate"];
const LIST: (keyof Numbers)[] = ["likes", "comments", "shares", "saves", "follows", "reach", "avgPct", "avgSeconds", "minutes", "impressions", "clickRate", "skipRate"];
/** Every number there is. The missing ones are named together, each with its reason, never as a 0. */
function All({ d: { post: p, account: a } }: { d: One }) {
  const says = (k: keyof Numbers, v: number) => (k === "avgPct" || k === "clickRate" || k === "skipRate" ? pct(v, v < 0.1 ? 1 : 0) : k === "avgSeconds" ? clip(v) : k === "minutes" ? (v >= 120 ? `${full(v / 60)} hours` : many(Math.round(v), "minute")) : k === "follows" ? `${v >= 0 ? "+" : "-"}${full(Math.abs(v))}` : full(v));
  const has = LIST.filter((k) => p[k] != null), why = new Map<string, string[]>(); for (const k of LIST) if (p[k] == null && (a.how !== "hand" || TYPED.includes(k)) && !(p.kind === "static" && WATCH.includes(k))) { const w = whyNone(k, { ...p, platform: a.platform }, a.how, Date.now()); (why.get(w) ?? why.set(w, []).get(w)!).push(NUMBER_NAMES[k]); }
  return p.views == null && !has.length ? null : <section className={css.part}><h3>All numbers</h3>{has.length > 0 && <dl className={css.all12}>{has.map((k) => { const of = k === "likes" || k === "comments" || k === "shares" || k === "saves" ? rate(p[k], p.views) : null; return <div key={k}><dt>{NUMBER_NAMES[k]}</dt><dd>{says(k, p[k]!)}</dd>{!!of && <small>{of < 0.001 ? "under 0.1" : (of * 100).toFixed(1)}% of views</small>}</div>; })}</dl>}{[...why].map(([w, ks]) => <p key={w} className={css.under}><b>{w}:</b> {listOf(ks.map((k) => k.charAt(0).toLowerCase() + k.slice(1)))}.</p>)}</section>;
}

function Left({ d: { post: p, details } }: { d: One }) {
  const left = useMemo(() => readLeft(details.retention), [details]); if (!left.length) return null;
  const s = p.seconds, says = (at: number) => (s ? clip(at * s) : `${Math.round(at * 100)}% in`), drop = biggestDrop(left, s), near = (at: number) => left.reduce((b, x) => (Math.abs(x.at - at) < Math.abs(b.at - at) ? x : b)).left, half = left.find((x) => x.at > 0.02 && x.left < 0.5);
  return <section className={css.part}><h3>Where they left</h3><p className={css.lead}>{drop ? <>The biggest drop is at <b>{says(drop.at)}</b>, where {Math.round(drop.lost * 100)} of every 100 left.</> : <>No single moment lost many.</>} {half ? <>Half were gone by <b>{says(half.at)}</b>.</> : <>More than half stayed to the end.</>}</p><Watching left={left} seconds={s} drop={drop} says={says} /><p className={css.under}>Still watching: {[0.25, 0.5, 0.75].map((x) => `${Math.round(near(x) * 100)}% at ${says(x)}`).join(", ")} and {Math.round(near(1) * 100)}% at the end.</p></section>;
}
/** Where viewers came from, who they are and where they live: only what the platform told us. */
function From({ d: { details } }: { d: One }) {
  const three = [["Where they came from", shares(details.traffic, fromSays)], ["Who watched", shares(details.audience, whoSays)], ["Where they live", shares(details.countries, countrySays)]] as const, has = three.filter(([, p]) => p.length); if (!has.length) return null;
  return <div className={cx(css.part, css.from)}>{has.map(([t, p]) => <section key={t}><h3>{t}</h3><Bars parts={p} /></section>)}</div>;
}
/** The same video on the other accounts, side by side. */
function Same({ d, onSwitch }: { d: One; onSwitch: (id: string) => void }) {
  const when = useWhen(), narrow = useNarrow(); if (!d.sameVideo.length) return null; const rows = [{ ...d.post, account: d.account, score: d.score }, ...d.sameVideo].sort((a, b) => (b.score?.times ?? -1) - (a.score?.times ?? -1));
  if (narrow) return <section className={css.part}><h3>The same video elsewhere</h3><ul className={css.lines}>{rows.map((x) => <li key={x.id} className={cx(css.sline, x.id === d.post.id && css.here)}><div>{x.id === d.post.id ? <AccountName a={x.account} /> : <button type="button" className={css.open} onClick={() => onSwitch(x.id)}><AccountName a={x.account} /></button>}<small>{x.id === d.post.id ? "This one, " : ""}{when.date(when.dayOf(x.at)).slice(4)}</small></div><span className={css.pend}><Times of={x.score} kind={x.kind} /><Then of={x.score} views={x.views} /><small>{x.views == null ? "No views known" : `${full(x.views)} ${earlier(x.score, x.views) ? "now" : "views"}`}</small></span></li>)}</ul></section>;
  return <section className={css.part}><h3>The same video elsewhere</h3><div className={css.scroll}><table className={css.same}><thead><tr><th scope="col">Account</th><th scope="col">Out</th><th scope="col">Views</th><th scope="col">Times normal</th><th scope="col">Watched</th></tr></thead><tbody>{rows.map((x) => <tr key={x.id} className={x.id === d.post.id ? css.here : undefined}><td>{x.id === d.post.id ? <span className={css.acc}><AccountName a={x.account} /><small>This one</small></span> : <button type="button" className={css.open} onClick={() => onSwitch(x.id)}><AccountName a={x.account} /></button>}</td><td>{when.date(when.dayOf(x.at)).slice(4)}</td><td>{x.views == null ? <Dash why={x.score?.why || "No numbers yet"} /> : full(x.views)}</td><td><Times of={x.score} kind={x.kind} /><Then of={x.score} views={x.views} /></td><td>{x.avgPct == null ? <Dash why={whyNone("avgPct", { ...x, platform: x.account.platform }, x.account.how, Date.now())} /> : pct(x.avgPct, 0)}</td></tr>)}</tbody></table></div></section>;
}
/** What people wrote. It comes from outside, so it is only ever shown as plain letters. */
function Comments({ d: { comments, post: p } }: { d: One }) {
  const when = useWhen(), [all, setAll] = useState(false); if (!comments.length) return null; const n = 4;
  return <section className={css.part}><h3>Comments{p.comments != null && p.comments > comments.length ? <small className={css.aside1}>{comments.length} of {full(p.comments)}</small> : null}</h3><ul className={css.talk}>{(all ? comments : comments.slice(0, n)).map((c) => <li key={c.id}><p>{c.text}</p><small>{c.author}, {when.ago(c.at)}{c.likes ? `, ${many(c.likes, "like")}` : ""}{c.replied ? <span className={css.trust}><Reply size={14} aria-hidden />Answered</span> : null}</small></li>)}</ul>{comments.length > n && <button type="button" className={css.link} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${comments.length}`}</button>}</section>;
}
