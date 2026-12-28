/** What goes on which day. Pure: the calendar only draws what comes out of here. */
import { STAGE_NAMES, type Kind, type Platform } from "../../../../shared/lists";
import { goalsOf, usualOf, type Goal } from "../../../../shared/post";
import { addDays, clockOf, dayOf, daysBetween, monthStart, niceDay, weekStart } from "../../../../shared/time";
import type { Account, PostView, VideoCard } from "../../../../shared/types";
import type { ResultOf } from "../../lib/hub";
import { sayPost, type Said } from "../post/say";

export type View = "week" | "month";
export type Range = ResultOf<"calendar.range">;

/* ------------------------------------------------ which days are on screen */
/** The first and last day shown. A month is shown in whole weeks, Monday first. */
export function spanOf(view: View, day: string): { from: string; to: string } {
  if (view === "week") { const from = weekStart(day); return { from, to: addDays(from, 6) }; }
  const first = monthStart(day), last = addDays(monthStart(addDays(first, 31)), -1); return { from: weekStart(first), to: addDays(weekStart(last), 6) };
}
export const daysIn = (from: string, to: string): string[] => Array.from({ length: daysBetween(from, to) + 1 }, (_, i) => addDays(from, i));
/** The day to go to for the next or the last week or month. */
export const step = (view: View, day: string, n: 1 | -1): string => (view === "week" ? addDays(weekStart(day), n * 7) : monthStart(addDays(monthStart(day), n > 0 ? 31 : -1)));
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function titleOf(view: View, day: string, today: string): string {
  if (view === "month") return `${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;
  const { from, to } = spanOf("week", day); return `${niceDay(from)} to ${niceDay(to, today)}`;
}

/* ------------------------------------------------ what is on them */
export interface Mark { id: string; platform: Platform; name: string }
/** One live post: enough to open its numbers and the post itself. */
export interface Out { id: string; accountId: string; views: number | null; link: string | null; at: number }
export interface Item {
  key: string;
  /** A post of the hub, one that went out without it, or a video that only has a day. */ is: "post" | "out" | "plan";
  day: string; clock: string | null; title: string; code: string | null; kind: Kind; poster: string | null; who: string | null; videoId: string | null;
  accounts: Mark[]; said: Said; views: number | null;
  /** The account of a by-hand job that is waiting for somebody now. */ hand: string | null;
  /** Accounts somebody still has to post to by hand. */ hands: string[];
  post: PostView | null; plan: VideoCard | null; /** What is live, one for each account. */ outs: Out[]; links: { name: string; url: string }[];
}
/** Adds up the views that are known. None known: null. */
const sum = (list: (number | null | undefined)[]): number | null => { const known = list.filter((n): n is number => n != null); return known.length ? known.reduce((a, b) => a + b, 0) : null; };

export function itemOf(p: PostView, numbers: Range["numbers"], tz: string): Item {
  const ts = p.targets.filter((t) => t.state !== "cancelled"), out = ts.filter((t) => t.state === "done"), hands = ts.filter((t) => t.account.how === "hand" && t.state !== "done" && t.state !== "failed");
  return {
    key: p.id, is: "post", day: p.at == null ? "" : dayOf(p.at, tz), clock: p.at == null ? null : clockOf(p.at, tz), title: p.video.title, code: p.video.code, kind: p.kind, poster: p.video.poster, who: p.video.who, videoId: p.videoId,
    accounts: ts.map((t) => ({ id: t.accountId, platform: t.account.platform, name: t.account.name })), said: sayPost(p), views: sum(out.map((t) => numbers[t.id]?.views)), hand: ts.find((t) => t.state === "hand")?.id ?? null, hands: hands.map((t) => t.account.name),
    post: p, plan: null, outs: out.flatMap((t) => (numbers[t.id] ? [{ id: numbers[t.id]!.id, accountId: t.accountId, views: numbers[t.id]!.views, link: t.link, at: t.doneAt ?? p.at ?? 0 }] : [])), links: out.flatMap((t) => (t.link ? [{ name: t.account.name, url: t.link }] : [])),
  };
}
/** Everything on the calendar, in the order it happens. */
export function itemsOf(r: Range, accounts: readonly Account[], firstGroup: string | undefined, tz: string, today: string): Item[] {
  const by = new Map(accounts.map((a) => [a.id, a])), mark = (id: string): Mark[] => { const a = by.get(id); return a ? [{ id, platform: a.platform, name: a.name }] : []; }, all: Item[] = r.posts.map((p) => itemOf(p, r.numbers, tz));
  // Posts that went out without the hub: one video on one day is one thing, however many accounts it went to. A video the hub doesn't know goes by its title.
  const same = new Map<string, Item>();
  for (const o of r.out) {
    const day = dayOf(o.at, tz), key = `${day} ${o.videoId ?? `${o.kind} ${o.title.trim().toLowerCase()}`}`, was = same.get(key), link = o.link ? [{ name: by.get(o.accountId)?.name ?? "the platform", url: o.link }] : [];
    if (was && (o.videoId || !was.outs.some((x) => x.accountId === o.accountId))) { was.accounts.push(...mark(o.accountId).filter((m) => !was.accounts.some((x) => x.id === m.id))); was.views = sum([was.views, o.views]); was.outs.push(o); was.links.push(...link); continue; }
    const i: Item = { key: `out ${o.id}`, is: "out", day, clock: clockOf(o.at, tz), title: o.title, code: o.code, kind: o.kind, poster: o.poster ?? o.thumb, who: o.who, videoId: o.videoId, accounts: mark(o.accountId), said: { word: "Posted", tone: "good" }, views: o.views, hand: null, hands: [], post: null, plan: null, outs: [o], links: link };
    same.set(key, i); all.push(i);
  }
  for (const v of r.plans) all.push({ key: `plan ${v.id}`, is: "plan", day: v.planDate!, clock: v.planTime, title: v.title, code: v.code, kind: v.kind, poster: v.poster, who: v.who, videoId: v.id, accounts: usualOf(v, accounts, firstGroup, true).map((a) => ({ id: a.id, platform: a.platform, name: a.name })), said: sayPlan(v, today), views: null, hand: null, hands: [], post: null, plan: v, outs: [], links: [] });
  return all.sort((a, b) => a.day.localeCompare(b.day) || (a.clock ?? "99").localeCompare(b.clock ?? "99") || a.title.localeCompare(b.title));
}
/** A video that only has a day. It does not go out by itself, so an approved one says so. */
export const sayPlan = (v: Pick<VideoCard, "stage" | "approved" | "planDate">, today: string): Said => (v.planDate && v.planDate < today ? { word: "Its day has gone by", tone: "warn" } : v.approved || v.stage === "ready" ? { word: "Not scheduled", tone: "warn" } : { word: STAGE_NAMES[v.stage], tone: "" });

export interface Want { kind: string; who: string; /** null: every account. */ acc: string[] | null }
export const fits = (i: Item, w: Want): boolean => (!w.kind || i.kind === w.kind) && (!w.who || i.who === w.who) && (!w.acc || i.accounts.some((a) => w.acc!.includes(a.id)));

/* ------------------------------------------------ how full the week is */
/** Each account's week against its target: what is out or booked, and what is only planned. */
export function goalsFor(r: Range, accounts: readonly Account[], firstGroup: string | undefined): Goal[] {
  const have = [...r.posts.filter((p) => p.state !== "draft").flatMap((p) => p.targets.filter((t) => t.state !== "cancelled" && t.state !== "failed").map((t) => ({ accountId: t.accountId, kind: p.kind }))), ...r.out.map((o) => ({ accountId: o.accountId, kind: o.kind }))];
  const soon = [...r.posts.filter((p) => p.state === "draft").flatMap((p) => p.targets.filter((t) => t.state !== "cancelled").map((t) => ({ accountId: t.accountId, kind: p.kind }))), ...r.plans.flatMap((v) => usualOf(v, accounts, firstGroup).map((a) => ({ accountId: a.id, kind: v.kind })))];
  return goalsOf(accounts, have, soon);
}
/** The days from today on when nothing is booked or out. Plans and drafts don't count: they don't go out by themselves. */
export const quietDays = (days: readonly string[], items: readonly Item[], today: string): string[] => days.filter((d) => d >= today && !items.some((i) => i.day === d && (i.is === "out" || (i.is === "post" && i.post!.state !== "draft" && i.post!.state !== "failed"))));
