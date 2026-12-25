/** What works. The finding is the headline; under it the big numbers, what to keep and rethink, and every post behind them. All of it obeys the filters. */
import { ArrowDown, ArrowUp, Keyboard, Link2, Tags, Unplug } from "lucide-react";
import { memo, useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import { accountName, listOf, posts, question, says } from "../../../../shared/reading";
import { LENGTHS, timesShort, type Dim, type Finding, type Idea } from "../../../../shared/results";
import { Answer, Button, ButtonLink, ChoicePick, DayInput, Dialog, Empty, FilterBar, KindPick, PersonPick, Pick, SavedViews, Seg, Top, useFilters, Wait } from "../../kit";
import { keepList } from "../../lib/back";
import { useSpace, useWhen } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { full, many, short } from "../../lib/words";
import { NewVideo, type Start } from "../plan/NewVideo";
import { Accounts, choice, whichSays } from "./Accounts";
import { Hint, useNarrow, useSame } from "./bits";
import { ByAccount } from "./ByAccount";
import { Found } from "./Found";
import { Gaps } from "./Gaps";
import { Grid } from "./Grid";
import { QUIET, sideOf, START, useSeen, type F, type Seen } from "./look";
import { idsOf } from "./names";
import { PileWindow, type Heap } from "./Pile";
import { PostNumbers } from "./PostNumbers";
import { Posts } from "./Posts";
import css from "./results.module.css";
import { MatchWindow, TellWindow, untold } from "./Tidy";
import { dueRows, TypeWindow } from "./Type";
import { Written } from "./Written";

const DAYS = [{ value: "7", label: "7 days" }, { value: "28", label: "28 days" }, { value: "90", label: "90 days" }, { value: "all", label: "All" }, { value: "own", label: "Own" }];
type Job = "" | "match" | "tell" | "type";
// Everything under the first screen is drawn just after it, and only when it changes, so the headline and the numbers answer a filter at once.
const Low = { Grid: memo(Grid), Written: memo(Written), ByAccount: memo(ByAccount), Gaps: memo(Gaps), Posts: memo(Posts) };

export default function Results() {
  useTitle("Results"); const fl = useFilters(START, QUIET), { f } = fl, { q, g, sc, r } = useSeen(f), { may } = useSpace(), narrow = useNarrow(), [heap, setHeap] = useState<Heap | null>(null), [start, setStart] = useState<Start | null>(null), [job, setJob] = useState<Job>("");
  useEffect(() => keepList("/results"));
  const open = useSame((id: string) => fl.set({ post: id })), s = useMemo<Seen | null>(() => (g && sc && r ? { g, sc, r, open } : null), [g, sc, r, open]), low = useDeferredValue(s);
  const a = sideOf(f.rows, "hook"), b0 = sideOf(f.cols, "kind"), b = b0 === a ? (a === "kind" ? "hook" : "kind") : b0;
  const set = useSame(fl.set), planIt = useSame((i: Idea) => setStart({ kind: i.kind, hook: i.hook, series: i.series, audience: i.audience })), plan = may.edit ? planIt : undefined;
  const pileOf = useSame((x: Finding) => s && setHeap({ title: says(s.g, x), ids: x.rows, finding: x, start: startOf(x) })), show = useSame((title: string, ids: string[]) => setHeap({ title, ids })), sides = useSame((x: Dim, y: Dim) => fl.set({ rows: x, cols: y }));
  const account = useSame((id: string) => low && setHeap({ title: accountName(low.g, id), ids: low.r.rows.filter((x) => x.accountId === id).map((x) => x.id), account: id })), ask = useSame(() => (s ? question(s.g, s.sc, s.r, [a, b]) : ""));
  if (!s) return <Answer of={q} wait={<><Top title="Results" /><Wait lines={8} /></>}>{() => null}</Answer>;
  const post = f.post && <PostNumbers id={f.post} onClose={() => fl.set({ post: "" })} />;
  if (!s.g.rows.length) return <><Top title="Results" />{s.g.accounts.some((x) => !x.archivedAt) ? <Empty title="No posts yet" action={<ButtonLink go href="/plan">Open the plan</ButtonLink>}>The numbers show here after the first post.</Empty> : <Empty title="No posts yet" action={<ButtonLink go href="/accounts">Open accounts</ButtonLink>}>Connect an account and what works shows here.</Empty>}{post}</>;
  const { head } = s.r;
  return (
    <>
      <header className={css.head}>
        <h1>{head.text}</h1>
        <div className={css.note}><p>{head.note}{(head.state === "found" || head.finding) && head.rows.length > 0 && <> <button type="button" className={css.link} onClick={() => (head.finding ? pileOf(head.finding) : setHeap({ title: "The posts behind it", ids: head.rows }))}>See the posts</button></>}{narrow && head.state === "none" && fl.n > 0 && <> <button type="button" className={css.link} onClick={fl.clear}>Clear the filters</button></>}</p>{!narrow && <span className={css.tools}><SavedViews of={fl} screen="results" />{fl.n > 0 && <button type="button" className={css.link} onClick={fl.clear}>Clear the filters</button>}</span>}</div>
        {head.wider && <p>{head.wider.days === "all" ? "Over all time" : `Over ${head.wider.days} days`}: {head.wider.text}. <button type="button" className={css.link} onClick={() => fl.set({ when: String(head.wider!.days), from: "", to: "" })}>{head.wider.days === "all" ? "Look at all" : `Look at ${head.wider.days} days`}</button></p>}
        {head.state === "sort" && may.edit && <Button go onClick={() => setJob(first(s))}>Say what they are</Button>}
      </header>
      <Bar fl={fl} s={s} narrow={narrow} />
      {s.r.rows.length > 0 && <Tiles s={s} filtered={!!(f.kind || f.hook || f.series || f.audience || f.who || f.length)} narrow={narrow} />}
      <Found s={s} onOpen={pileOf} onPlan={plan} />
      {may.edit && <Todo s={s} onJob={setJob} />}
      {low && <>
        <div className={css.two}>
          <div><Low.Grid s={low} a={a} b={b} onSides={sides} onOpen={show} onPlan={plan} /><Low.Written reads={low.g.reads} question={ask} /></div>
          <Low.ByAccount s={low} onOpen={account} />
        </div>
        <Low.Gaps s={low} onOpen={show} />
        <Low.Posts s={low} q={f.q} sort={f.sort} set={set} />
      </>}
      {heap && <PileWindow s={s} of={heap} onClose={() => setHeap(null)} onPlan={may.edit ? setStart : undefined} onOnly={heap.account && idsOf(s.g, f)?.join() !== heap.account ? () => { fl.set({ accounts: heap.account!, platform: "" }); setHeap(null); scrollTo({ top: 0 }); } : undefined} />}
      {job === "match" && <MatchWindow s={s} onClose={() => setJob("")} />}{job === "tell" && <TellWindow s={s} onClose={() => setJob("")} />}{job === "type" && <TypeWindow s={s} onClose={() => setJob("")} />}
      {start && <NewVideo start={start} onClose={() => setStart(null)} />}{post}
    </>
  );
}
/** A new video like the posts of a finding: the same hook, series, audience or format. */
const startOf = (x: Finding): Start | undefined => { const s: Record<string, string> = {}; for (const d of [x, x.with]) if (d && ["hook", "series", "audience", "kind"].includes(d.dim)) s[d.dim] = d.key; return Object.keys(s).length ? (s as Start) : undefined; };

function Bar({ fl, s: { g, r }, narrow }: { fl: ReturnType<typeof useFilters<keyof F>>; s: Seen; narrow: boolean }) {
  const { f } = fl, [pick, setPick] = useState(false), when = useWhen(), accounts = <Accounts g={g} f={f} onPick={fl.set} full={narrow} />;
  const own = f.when === "own" && <span className={css.own}><DayInput aria-label="From" max={when.today} value={f.from} onValue={(v) => fl.set({ from: v ?? "" })} /><span>to</span><DayInput aria-label="To" max={when.today} value={f.to} onValue={(v) => fl.set({ to: v ?? "" })} /></span>, days = (v: string | null) => fl.set({ when: v ?? "28", /* Own dates begin as the ones on the screen. */ from: v === "own" ? r.span.fromDay ?? "" : "", to: v === "own" ? r.span.toDay : "" });
  const items = [
    { label: "Format", key: "kind" as const, show: <KindPick aria-label="Format" empty="Any format" value={(f.kind || null) as never} onValue={(v) => fl.set({ kind: v ?? "" })} /> },
    { label: "Hook", key: "hook" as const, show: <span className={css.slim}><ChoicePick aria-label="Hook" list="hook" adds={false} empty="Any hook" value={f.hook || null} onValue={(v) => fl.set({ hook: v ?? "" })} /></span> },
    { label: "Series", key: "series" as const, show: <span className={css.slim}><ChoicePick aria-label="Series" list="series" adds={false} empty="Any series" value={f.series || null} onValue={(v) => fl.set({ series: v ?? "" })} /></span> },
    { label: "Audience", key: "audience" as const, more: true, show: <ChoicePick aria-label="Audience" list="audience" adds={false} empty="Any audience" value={f.audience || null} onValue={(v) => fl.set({ audience: v ?? "" })} /> },
    { label: "Responsible", key: "who" as const, more: true, show: <PersonPick aria-label="Responsible" empty="Anyone" value={f.who || null} onValue={(v) => fl.set({ who: v ?? "" })} /> },
    { label: "Length", key: "length" as const, more: true, show: <Pick aria-label="Length" empty="Any length" value={f.length || null} options={LENGTHS.map((x) => x)} onValue={(v) => fl.set({ length: v ?? "" })} /> },
  ];
  if (!narrow) return <div className={css.bar}>{accounts}<div className={css.dates}><Seg label="Dates" value={f.when} onValue={days} options={DAYS} />{own}{/* Saved views and Clear stand in the line above, so the page doesn't jump when the first filter goes on. */}<FilterBar of={{ ...fl, n: 0 }} items={items} /></div></div>;
  return <div className={css.bar}><FilterBar of={fl} items={items} views="results">{choice(g) && <Button on={!!(f.accounts || f.platform) || undefined} onClick={() => setPick(true)}>{whichSays(g, f)}</Button>}<Pick aria-label="Dates" className={css.when} value={f.when} options={DAYS} onValue={days} /></FilterBar>{own}{pick && <Dialog title="Accounts" onClose={() => setPick(false)} foot={<Button go onClick={() => setPick(false)}>Show them</Button>}>{accounts}</Dialog>}</div>;
}

/** Four numbers, each against the time before. Pointing or tapping says exactly what it is. */
function Tiles({ s: { g, r }, filtered, narrow }: { s: Seen; filtered: boolean; narrow: boolean }) {
  const t = r.totals, b = t.before, when = useWhen(), was = r.span.toDay === when.today ? `the ${r.span.days === 1 ? "day" : `${r.span.days} days`} before` : "the same time before", vague = "There is no time before to set it against.", fol = r.followers, quiet = r.accounts.filter((a) => !r.lines.find((l) => l.id === a.id)?.followers);
  const more = (n: number) => (n === 0 ? "Same as before" : `${full(Math.abs(n))} ${n > 0 ? "more" : "fewer"}`), pcts = (x: number, up: string, down: string) => (Math.abs(x - 1) < 0.03 ? "About the same" : `${full(Math.abs(x - 1) * 100)}% ${x > 1 ? up : down}`), way = (x: number) => (Math.abs(x) < 0.03 ? 0 : x);
  const tiles: { label: string; value: string; way: number; say: string; hint: ReactNode }[] = [
    { label: "Posts out", value: full(t.posts), way: b?.posts ? t.posts - b.posts : 0, say: b?.posts ? more(t.posts - b.posts) : b ? "None before" : many(t.videos, "video"), hint: <>{posts(t.posts)} of {many(t.videos, "different video")}. {b ? `In ${was}: ${posts(b.posts)}.` : vague}</> },
    { label: "Views", value: t.views == null ? "–" : t.views < 1e7 ? full(t.views) : short(t.views), way: b?.views && t.views != null ? way(t.views / b.views - 1) : 0, say: b?.views && t.views != null ? pcts(t.views / b.views, "more", "fewer") : t.views == null ? "No numbers yet" : b ? (b.posts ? (narrow ? "No older numbers" : "No older numbers to compare") : "Nothing out before") : "So far", hint: <>All views so far on these posts.{t.blind ? ` ${posts(t.blind)} ${t.blind === 1 ? "has" : "have"} no numbers yet.` : ""} {b?.views != null ? `The posts from ${was} had ${full(b.views)} at the same point.` : b?.posts ? `To compare, the ${posts(b.posts)} from ${was} must have been read back then too, and too few were.` : b ? `Nothing went out in ${was}.` : vague}</> },
    { label: "Typical post", value: t.times == null ? "–" : timesShort(t.times), way: b?.growth != null ? way(b.growth - 1) : 0, say: b?.growth != null ? pcts(b.growth, "better", "worse") : t.times == null ? "Too early to say" : "1.0x is normal", hint: <>The post in the middle, against the usual post of its own account and format at the same age. 1.0x is normal.{b?.growth != null ? ` Like for like, posts get ${pcts(b.growth, "more views than", "fewer views than").replace("About the same", "about the same views as")} in ${was}.` : ""}</> },
    { label: "New followers", value: fol ? `${fol.n >= 0 ? "+" : "-"}${full(Math.abs(fol.n))}` : "–", way: fol?.before != null ? way((fol.n - fol.before) / Math.max(1, Math.abs(fol.before))) : 0, say: fol?.before != null ? more(fol.n - fol.before) : fol ? (fol.of < fol.all ? `On ${fol.of} of ${fol.all} accounts` : "Since the first reading") : "No account says yet", hint: <>{fol ? `On ${many(fol.of, "account")} that say${fol.of === 1 ? "s" : ""}.` : "Followers show once an account is connected and read."}{fol?.before != null ? ` In ${was}: ${fol.before >= 0 ? "+" : "-"}${full(Math.abs(fol.before))}.` : ""}{fol && quiet.length ? ` Not known: ${listOf(quiet.map((a) => a.name), 4)}.` : ""}{filtered ? " Only the accounts and dates change this one." : ""}</> },
  ];
  return <div className={css.tiles}>{tiles.map((x) => <Hint key={x.label} says={x.hint} className={css.tile}><span>{x.label}</span><b>{x.value}</b><small className={x.way > 0 ? css.up : x.way < 0 ? css.down : undefined}>{x.way !== 0 && (x.way > 0 ? <ArrowUp size={15} aria-hidden /> : <ArrowDown size={15} aria-hidden />)}{x.say || "\u00a0"}</small></Hint>)}<span className="sr">{g.name}</span></div>;
}

/** Posts without a video come first: once we know the video, we know its hook too. */
const first = (s: Seen): Job => (s.r.unsorted ? "match" : "tell");
/** What is missing, each with the button that puts it right. Nothing to do: nothing here. */
function Todo({ s, onJob }: { s: Seen; onJob: (j: Job) => void }) {
  const { g, r } = s, top = r.head.state === "sort" ? first(s) : "" /* The headline has that button already. */, told = untold(s).length, due = dueRows(s), hand = [...new Set(due.map((x) => x.accountId))], lost = r.accounts.filter((a) => a.state === "lost" && !a.archivedAt);
  const lines: { icon: typeof Tags; say: string; does: ReactNode }[] = [
    ...(lost.length ? [{ icon: Unplug, say: `${listOf(lost.map((a) => a.name), 3)} ${lost.length === 1 ? "needs" : "need"} connecting again, so new numbers are missing`, does: <ButtonLink small href="/accounts">Accounts</ButtonLink> }] : []),
    ...(r.unsorted && top !== "match" ? [{ icon: Link2, say: `${posts(r.unsorted)} ${r.unsorted === 1 ? "has" : "have"} no video here yet`, does: <Button small onClick={() => onJob("match")}>Say which</Button> }] : []),
    ...(told && top !== "tell" ? [{ icon: Tags, say: `${many(told, "video")} ${told === 1 ? "doesn't" : "don't"} say ${told === 1 ? "its" : "their"} hook`, does: <Button small onClick={() => onJob("tell")}>Fill in</Button> }] : []),
    ...(due.length ? [{ icon: Keyboard, say: `${posts(due.length)} on ${listOf(hand.map((id) => accountName(g, id)), 2)} ${due.length === 1 ? "needs" : "need"} fresh numbers`, does: <Button small onClick={() => onJob("type")}>Type in</Button> }] : []),
  ];
  return lines.length ? <ul className={css.todo} aria-label="What is missing">{lines.map((l) => <li key={l.say}><l.icon size={18} aria-hidden /><span>{l.say}</span>{l.does}</li>)}</ul> : null;
}
