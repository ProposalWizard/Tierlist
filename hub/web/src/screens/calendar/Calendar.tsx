/** What goes out when: a week, a month, or on a phone a list by day. What you look at is in the address. */
import { ChevronDown, ChevronLeft, ChevronRight, Plus, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "wouter";
import { keepList } from "../../lib/back";
import type { Slot } from "../../../../shared/post";
import { isDay, niceDay } from "../../../../shared/time";
import type { Account, PostView } from "../../../../shared/types";
import { AccountToggles, Answer, Button, cx, Dialog, FilterBar, IconButton, KindPick, PersonPick, Seg, sure, toast, Top, useAccounts, useFilters, Wait } from "../../kit";
import { useAct, useQ, warm } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { many } from "../../lib/words";
import { NewVideo } from "../plan/NewVideo";
import { usePostAct } from "../post/acts";
import { canSayYes, low } from "../post/say";
import { useSlots } from "../post/times";
import { useNow } from "../post/typing";
import { MoveWindow } from "../post/Windows";
import { PostNumbers } from "../results/PostNumbers";
import css from "./calendar.module.css";
import { Card, type Acts } from "./Card";
import { daysIn, fits, goalsFor, itemOf, itemsOf, quietDays, spanOf, step, titleOf, type Item, type View } from "./days";
import { useDrag } from "./drag";
import { Goals } from "./Goals";
import { DayWindow, HandWindow, OutWindow, PlanWindow } from "./Windows";

/** Seven days need room: below this it is a list by day. */
const TIGHT = "(max-width: 1080px)", useTight = () => useSyncExternalStore((f) => { const m = matchMedia(TIGHT); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(TIGHT).matches);
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"], NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], WEEK_MOST = 8, MONTH_MOST = 3;
type Win = { is: "day" | "new"; day: string } | { is: "move"; post: PostView; day?: string } | { is: "plan" | "out"; item: Item } | { is: "numbers"; id: string } | null;

export default function Calendar() {
  useTitle("Calendar");
  const space = useSpace(), when = useWhen(), now = useNow(), today = when.dayOf(now), people = usePeople(), all = useAccounts(), tight = useTight(), [search, setSearch] = useSearchParams(), [win, setWin] = useState<Win>(null);
  const fl = useFilters({ view: "week", day: "", kind: "", who: "", acc: "" }, ["view", "day"]), view: View = fl.f.view === "month" ? "month" : "week", day = isDay(fl.f.day) ? fl.f.day : today, { from, to } = spanOf(view, day), q = useQ("calendar.range", { from, to }, { keep: true });
  useEffect(() => keepList("/calendar"), [search]);
  const first = all.groups[0]?.id, acc = fl.f.acc ? fl.f.acc.split(",") : null, everything = useMemo(() => (q.data ? itemsOf(q.data, all.accounts, first, when.tz, today) : []), [q.data, all.accounts, first, when.tz, today]);
  const items = useMemo(() => everything.filter((i) => fits(i, { kind: fl.f.kind, who: fl.f.who, acc })), [everything, fl.f.kind, fl.f.who, fl.f.acc]), days = useMemo(() => daysIn(from, to), [from, to]), by = useMemo(() => { const m = new Map<string, Item[]>(); for (const i of items) { const l = m.get(i.day); if (l) l.push(i); else m.set(i.day, [i]); } return m; }, [items]);
  // The weeks and months on both sides are fetched early, so a press on the arrows shows them at once.
  useEffect(() => { if (!q.data || q.isPlaceholderData) return; const t = setTimeout(() => { for (const n of [1, -1] as const) void warm(space.id, "calendar.range", spanOf(view, step(view, day, n))); }, 250); return () => clearTimeout(t); }, [space.id, view, from, !q.data || q.isPlaceholderData]); // eslint-disable-line

  /* ---- changing things */
  const needs = space.may.approve ? null : `needs a new yes from ${canSayYes(people.list)}`;
  const shift = usePostAct(space.id, "post.move", { first: (see, a) => see("calendar.range", (r) => ({ ...r, posts: r.posts.map((p) => (p.id === a.id && a.day && a.time ? { ...p, at: when.moment(a.day, a.time) } : p)) })) });
  const plan = useAct("video.update", { first: (see, a) => { see("calendar.range", (r) => ({ ...r, plans: a.planDate === null ? r.plans.filter((v) => v.id !== a.id) : r.plans.map((v) => (v.id === a.id ? { ...v, planDate: a.planDate ?? v.planDate, planTime: a.planTime === undefined ? v.planTime : a.planTime } : v)) })); see("videos.list", (l) => l.map((v) => (v.id === a.id ? { ...v, ...(a.planDate !== undefined ? { planDate: a.planDate } : {}), ...(a.planTime !== undefined ? { planTime: a.planTime } : {}) } : v))); } });
  const cancel = useAct("post.cancel", { says: "Cancelled. The words are kept with the video." });
  const place = (d: string, c: string | null) => low(`${when.day(d)}${c ? `, ${c}` : ""}`);
  const planTo = async (i: { videoId: string | null; code: string | null; day: string | null; clock: string | null }, d: string | null, c: string | null) => { const r = await plan.run({ id: i.videoId!, planDate: d, planTime: c }); if (r) toast(!d ? `${i.code} has no day now` : i.day ? `Moved to ${place(d, c)}` : `Planned for ${place(d, c)}`, { label: "Undo", go: () => void plan.run({ id: i.videoId!, planDate: i.day, planTime: i.clock }) }); };
  const postTo = async (i: Item, d: string, c: string) => {
    const p = i.post!, was = p.state; if (needs && was === "approved" && !(await sure({ title: `Move it to ${place(d, c)}?`, text: `Moving it ${needs}.`, yes: "Move it" }))) return;
    const r = await shift.run({ id: p.id, day: d, time: c }); if (!r) return;
    const back = p.at != null && p.at > Date.now() && !(needs && was === "approved"); toast(r.state === "draft" && was !== "draft" ? "Moved. It needs a new yes now." : `Moved to ${place(d, c)}`, back ? { label: "Undo", go: () => void shift.run({ id: p.id, day: i.day, time: i.clock! }) } : undefined);
  };
  const drop = useRef<(key: string, d: string, c: string | null) => void>(() => undefined);
  drop.current = (key, d, c) => {
    const i = everything.find((x) => x.key === key) ?? loose.find((x) => x.key === key); if (!i || (d === i.day && (!c || c === i.clock))) return; if (d < today) { toast.bad("That day has gone by."); return; }
    if (i.is === "plan") { void planTo(i, d, c ?? i.clock); return; } const t = c ?? i.clock; if (!t || when.moment(d, t) <= Date.now()) setWin({ is: "move", post: i.post!, day: d }); else void postTo(i, d, t);
  };
  const acts: Acts = {
    edit: space.may.edit, now, onHand: (id) => setSearch((old) => { const p = new URLSearchParams(old); p.set("hand", id); return p; }), onOut: (i) => setWin(i.outs.length === 1 ? { is: "numbers", id: i.outs[0]!.id } : { is: "out", item: i }), onMove: (i) => setWin(i.is === "plan" ? { is: "plan", item: i } : { is: "move", post: i.post! }), onOff: (i) => void planTo(i, null, null),
    onCancel: (i) => void sure({ title: i.post!.state === "draft" ? "Throw this post away?" : "Cancel this post?", text: "Nothing goes out. The words are kept with the video.", yes: i.post!.state === "draft" ? "Throw it away" : "Cancel the post", danger: true }).then((y) => { if (y) void cancel.run({ id: i.post!.id }); }),
  };
  const loose = useMemo(() => (q.data?.loose ?? []).map((p) => itemOf(p, {}, when.tz)).filter((i) => fits(i, { kind: fl.f.kind, who: fl.f.who, acc })), [q.data?.loose, fl.f.kind, fl.f.who, fl.f.acc]); // eslint-disable-line
  const box = useRef<HTMLDivElement>(null), [over, setOver] = useState<{ key: string; day: string } | null>(null), carried = over ? (everything.find((i) => i.key === over.key) ?? loose.find((i) => i.key === over.key)) : undefined;
  useDrag({ box, on: space.may.edit && !tight && !!q.data, onOver: setOver, onDrop: (k, d, c) => drop.current(k, d, c) });
  const openDay = (d: string) => setWin({ is: "day", day: d }), go = (n: 1 | -1) => fl.set({ day: step(view, day, n) }), hand = search.get("hand"), closeHand = useCallback(() => setSearch((old) => { const p = new URLSearchParams(old); p.delete("hand"); return p; }, { replace: true }), [setSearch]);
  const same = { days, by, today, acts, openDay, blank: q.isPlaceholderData }, here = today >= from && today <= to && (view === "week" || day.slice(0, 7) === today.slice(0, 7));
  return (
    <div ref={box} className={css.all}>
      <Top title="Calendar" sub={titleOf(view, day, today)}>
        <div className={css.steps}><IconButton icon={ChevronLeft} bare={false} label={view === "week" ? "The week before" : "The month before"} onClick={() => go(-1)} /><Button disabled={here} onClick={() => fl.set({ day: "" })}>Today</Button><IconButton icon={ChevronRight} bare={false} label={view === "week" ? "The week after" : "The month after"} onClick={() => go(1)} /></div>
        <Seg label="How much to show" value={view} onValue={(v) => fl.set({ view: v })} options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
      </Top>
      <div className={css.sift} data-none={fl.n ? undefined : ""}><FilterBar of={fl} views="calendar" items={[
        { label: "Format", key: "kind", show: <KindPick empty="Any format" value={(fl.f.kind || null) as never} onValue={(v) => fl.set({ kind: v ?? "" })} /> },
        { label: "Person", key: "who", show: <PersonPick empty="Anyone" value={fl.f.who || null} onValue={(v) => fl.set({ who: v ?? "" })} /> },
        { label: "Accounts", key: "acc", show: tight ? <AccountToggles practice value={acc} onValue={(v) => fl.set({ acc: v?.join() ?? "" })} /> : <AccountsButton value={acc} onValue={(v) => fl.set({ acc: v?.join() ?? "" })} /> },
      ]} /></div>
      <Answer of={q} wait={<Wait lines={8} />}>{(r) => <>
        {loose.length > 0 && <Loose items={loose} acts={acts} most={tight ? 1 : 4} />}
        {tight ? <List {...same} view={view} month={day.slice(0, 7)} /> : view === "week" ? <Week {...same} over={over?.day ?? null} carried={carried} accounts={all.accounts} /> : <Month {...same} over={over?.day ?? null} month={day.slice(0, 7)} />}
        {view === "week" && !q.isPlaceholderData && <Goals goals={goalsFor(r, all.accounts, first).filter((g) => (!acc || acc.includes(g.accountId)) && (!fl.f.kind || g.kind === fl.f.kind))} accounts={all.accounts} over={to < today} quiet={fl.n ? [] : quietDays(days, everything, today)} />}
      </>}</Answer>
      {win?.is === "day" && <DayWindow day={win.day} items={by.get(win.day) ?? []} acts={acts} onNew={() => setWin({ is: "new", day: win.day })} onPlan={(v) => { setWin(null); void planTo({ videoId: v.id, code: v.code, day: v.planDate, clock: v.planTime }, win.day, v.planTime); }} onClose={() => setWin(null)} />}
      {win?.is === "new" && <NewVideo start={{ planDate: win.day }} onClose={() => setWin(null)} onMade={(v) => toast(`${v.code} is planned for ${low(when.day(win.day))}`)} />}
      {win?.is === "move" && <MoveWindow post={everything.find((i) => i.key === win.post.id)?.post ?? win.post} day={win.day} needs={win.post.state === "approved" ? needs : null} onClose={() => setWin(null)} />}
      {win?.is === "plan" && <PlanWindow video={win.item.plan!} onSave={(d, c) => { setWin(null); if (d !== win.item.day || c !== win.item.clock) void planTo(win.item, d, c); }} onClose={() => setWin(null)} />}
      {win?.is === "out" && <OutWindow item={win.item} accounts={all.accounts} onNumbers={(id) => setWin({ is: "numbers", id })} onClose={() => setWin(null)} />}
      {win?.is === "numbers" && <PostNumbers id={win.id} onClose={() => setWin(null)} />}
      {hand && <HandWindow id={hand} onClose={closeHand} />}
    </div>
  );
}

/** Posts that wait for a yes and have no day yet. Any of them can be dragged to one. */
function Loose({ items, acts, most }: { items: Item[]; acts: Acts; most: number }) {
  const [all, setAll] = useState(false), shown = all || items.length <= most ? items : items.slice(0, Math.max(1, most - 1));
  return <section className={css.loose}><h2>Waiting for a yes, no time yet</h2><div className={css.rows}>{shown.map((i) => <Card key={i.key} item={i} look="row" acts={acts} />)}</div>{shown.length < items.length && <Button text small className={css.rest} onClick={() => setAll(true)}>+{items.length - shown.length} more</Button>}</section>;
}
function AccountsButton({ value, onValue }: { value: string[] | null; onValue: (v: string[] | null) => void }) {
  const [open, setOpen] = useState(false);
  return <><Button icon={Users} on={value ? true : undefined} onClick={() => setOpen(true)}>{value ? many(value.length, "account") : "All accounts"}</Button>{open && <Dialog title="Accounts" onClose={() => setOpen(false)} foot={<Button go onClick={() => setOpen(false)}>Show them</Button>}><AccountToggles practice value={value} onValue={onValue} /></Dialog>}</>;
}

interface Shown { days: string[]; by: Map<string, Item[]>; today: string; acts: Acts; openDay: (d: string) => void; /** Still showing the last week while this one loads. */ blank: boolean }
/** A day somebody can press to put something on it. */
const Add = ({ day, openDay }: { day: string; openDay: (d: string) => void }) => { const when = useWhen(); return <IconButton icon={Plus} small className={css.add} label={`Put something on ${when.date(day)}`} onClick={() => openDay(day)} />; };

function Week({ days, by, today, acts, openDay, blank, over, carried, accounts }: Shown & { over: string | null; carried: Item | undefined; accounts: Account[] }) {
  return (
    <div className={css.week}>{days.map((d) => { const list = by.get(d) ?? [], most = list.length > WEEK_MOST ? WEEK_MOST - 1 : WEEK_MOST, past = d < today, can = acts.edit && !past; return (
      <section key={d} data-day={d} className={css.col} data-today={d === today || undefined} data-past={past || undefined} data-over={(over === d && !past) || undefined} onClick={can ? (e) => { if (e.target === e.currentTarget) openDay(d); } : undefined}>
        <header><h2>{niceDay(d, today).split(" ").map((w, n) => <span key={n} data-part={n}>{n ? " " : ""}{w}</span>)}{d === today && <span className="sr">, today</span>}</h2>{can && <Add day={d} openDay={openDay} />}</header>
        {over === d && carried && !past && <Times day={d} item={carried} accounts={accounts} now={acts.now} />}
        {list.slice(0, most).map((i) => <Card key={i.key} item={i} look="card" acts={acts} />)}
        {list.length > most && <Button bare small onClick={() => openDay(d)}>+{list.length - most} more</Button>}
        {!list.length && !blank && (can ? <button type="button" className={css.none} onClick={() => openDay(d)}>Nothing planned</button> : <p className={css.none}>{past ? "Nothing went out" : "Nothing planned"}</p>)}
      </section>); })}</div>
  );
}
/** While a card is over a day: the times it could go to. Letting go anywhere else keeps its own time. */
function Times({ day, item: i, accounts, now }: { day: string; item: Item; accounts: Account[]; now: number }) {
  const when = useWhen(), mine = useMemo(() => accounts.filter((a) => i.accounts.some((m) => m.id === a.id)), [accounts, i]), slots = useSlots(mine, i.kind, { n: 5, from: day, skip: i.post?.id }).filter((s: Slot) => s.day === day && s.clock !== i.clock).slice(0, 3), keeps = i.clock && i.day !== day && when.moment(day, i.clock) > now;
  return <div className={css.times} aria-hidden>{keeps && <span data-clock={i.clock} data-keep="">Keep {i.clock}</span>}{slots.map((s) => <span key={s.at} data-clock={s.clock}>{s.clock}</span>)}</div>;
}

function Month({ days, by, today, acts, openDay, blank, over, month }: Shown & { over: string | null; month: string }) {
  return (
    <div className={css.month}>{NAMES.map((n) => <b key={n} className={css.dayname}>{n}</b>)}{days.map((d) => { const list = by.get(d) ?? [], most = list.length > MONTH_MOST ? MONTH_MOST - 1 : MONTH_MOST, past = d < today, can = acts.edit && !past; return (
      <section key={d} data-day={d} className={css.cell} data-today={d === today || undefined} data-past={past || undefined} data-out={d.slice(0, 7) !== month || undefined} data-over={(over === d && !past) || undefined} onClick={can ? (e) => { if (e.target === e.currentTarget) openDay(d); } : undefined}>
        <header><h2 aria-label={niceDay(d, today)}>{Number(d.slice(8))}{d.endsWith("-01") && <span> {niceDay(d).split(" ")[2]}</span>}</h2>{can && <Add day={d} openDay={openDay} />}</header>
        {!blank && list.slice(0, most).map((i) => <Card key={i.key} item={i} look="line" acts={acts} />)}
        {!blank && list.length > most && <button type="button" className={css.plus} onClick={() => openDay(d)}>+{list.length - most} more</button>}
      </section>); })}</div>
  );
}

/** On a phone: the days as a strip that stays on top, and under it what goes out, day by day. */
function List({ days, by, today, acts, openDay, blank, view, month }: Shown & { view: View; month: string }) {
  const [early, setEarly] = useState(false), inMonth = view === "week" ? days : days.filter((d) => d.slice(0, 7) === month), old = days.includes(today) && inMonth[0]! < today && !early ? inMonth.filter((d) => d < today) : [], hidden = old.reduce((n, d) => n + (by.get(d)?.length ?? 0), 0);
  const shown = inMonth.filter((d) => !old.includes(d) && (view === "week" || d === today || by.has(d))), to = (d: string) => { if (!by.has(d) && view === "month") { openDay(d); return; } if (old.includes(d)) setEarly(true); setTimeout(() => document.getElementById(`day-${d}`)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 30); };
  return (
    <>
      <div className={cx(css.strip, view === "month" && css.big)}>{LETTERS.map((l, i) => <i key={i} aria-hidden>{l}</i>)}{days.map((d) => { const n = by.get(d)?.length ?? 0; return <button type="button" key={d} data-today={d === today || undefined} data-out={(view === "month" && d.slice(0, 7) !== month) || undefined} data-past={d < today || undefined} aria-label={`${niceDay(d)}, ${n ? many(n, "video") : "nothing"}`} onClick={() => to(d)}><b className="nums">{Number(d.slice(8))}</b><span aria-hidden>{blank ? null : Array.from({ length: Math.min(3, n) }, (_, i) => <i key={i} data-tone={by.get(d)![i]!.said.tone || undefined} data-is={by.get(d)![i]!.is} />)}</span></button>; })}</div>
      {hidden > 0 && <Button text small icon={ChevronDown} className={css.early} onClick={() => setEarly(true)}>{view === "week" ? "Earlier this week" : "Earlier this month"} ({hidden})</Button>}
      <div className={css.list}>{shown.map((d) => { const list = by.get(d) ?? [], past = d < today; return (
        <section key={d} id={`day-${d}`} data-today={d === today || undefined} data-past={past || undefined}>
          <header><h2>{niceDay(d, today)}{d === today && <span> Today</span>}</h2>{!list.length && !blank && <span className="dim">{past ? "Nothing went out" : "Nothing planned"}</span>}{acts.edit && !past && <Add day={d} openDay={openDay} />}</header>
          {!blank && list.length > 0 && <div className={css.rows}>{list.map((i) => <Card key={i.key} item={i} look="row" acts={acts} />)}</div>}
        </section>); })}</div>
    </>
  );
}
