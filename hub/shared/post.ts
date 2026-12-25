/** Getting a post ready, the parts that are only maths: which accounts, which settings, which times, how full the week is. Pure. */
import { A_KIND } from "./checks";
import { PLATFORM, type Kind, type Platform } from "./lists";
import type { Account, PostOptions, TargetView, Video } from "./types";
import { addDays, clockOf, dayOf, momentOf, weekday } from "./time";

const MIN = 60_000, HOUR = 60 * MIN;
/** Later than this and nobody is expecting the post any more: the engine stops and asks, and trying again takes a new time. */
export const TOO_LATE = 3 * HOUR;

/** What a platform's answer ends with while the hub goes on by itself. With the moment beside it, that is said once and better. */
const TRY = / ?(?:It can go on from [^.]+\. )?The hub will try again\.$/;
/** The hub is still at this one by itself, although something went wrong. */
export const trying = (t: Pick<TargetView, "again" | "tries" | "error">) => t.again != null && (t.tries > 0 || TRY.test(t.error ?? ""));
/** What went wrong on one account, and when the hub goes on with it by itself. `soon` says a moment in words, `cut` may shorten what went wrong. */
export const wrongWords = (t: Pick<TargetView, "again" | "tries" | "error" | "state">, soon: (ms: number) => string, cut: (s: string | null) => string = (s) => s ?? "") =>
  !trying(t) ? cut(t.error) : `${cut(t.error!.replace(TRY, ""))} The hub ${t.state === "sending" || t.state === "checking" ? "looks" : "tries"} again by itself ${soon(t.again!)}.`;

/** Can this account take this kind of video, by itself or by hand? */
export const takes = (a: Pick<Account, "platform" | "how">, k: Kind) => a.how === "hand" || PLATFORM[a.platform].auto.includes(k);
/** The accounts a video goes to when nobody says: its own plan, else everything in the first group that can take it. `all` counts the ones nobody has connected yet too: a plan is for them as well. */
export function usualOf<A extends Pick<Account, "id" | "groupId" | "platform" | "how" | "state">>(v: Pick<Video, "kind" | "planAccounts">, accounts: readonly A[], firstGroup: string | null | undefined, all = false): A[] {
  const planned = accounts.filter((a) => v.planAccounts?.includes(a.id)); if (planned.length) return planned;
  return accounts.filter((a) => a.groupId === firstGroup && a.platform !== "practice" && (all || a.state !== "off") && takes(a, v.kind));
}

/* ------------------------------------------------ what a yes covers */
/** Words or settings without what is empty and always in the same order, so two of them can be compared. */
export const tidied = (o: object | null | undefined): Record<string, unknown> => (o ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null).sort(([a], [b]) => (a < b ? -1 : 1))) : {});
export const alike = (a: object | null | undefined, b: object | null | undefined) => JSON.stringify(tidied(a)) === JSON.stringify(tidied(b));

/* ------------------------------------------------ the settings each place has */
export interface Setting {
  key: keyof PostOptions; label: string; note?: string;
  /** What it is when nobody touches it. */ usual: boolean | string | null;
  /** A list to pick from. Without it: on or off, or a moment in the video for "coverAt". */ choices?: readonly { value: string; label: string }[];
}
const AI: Setting = { key: "ai", label: "Made with AI", note: "Turn it on when something that looks real didn't happen.", usual: false };
const COVER: Setting = { key: "coverAt", label: "Cover moment", note: "Used when there is no cover picture.", usual: null };
const on = (key: keyof PostOptions, label: string, note?: string): Setting => ({ key, label, note, usual: true });
export function settingsFor(p: Platform, k: Kind): Setting[] {
  if (p === "youtube") return [
    { key: "visibility", label: "Who can see it", usual: "public", choices: [{ value: "public", label: "Everyone" }, { value: "unlisted", label: "Only people with the link" }, { value: "private", label: "Only you" }] },
    { key: "category", label: "Category", usual: "17", choices: [{ value: "24", label: "Entertainment" }, { value: "20", label: "Gaming" }, { value: "17", label: "Sports" }] },
    on("notify", "Tell subscribers"), AI];
  if (p === "instagram") return k === "static" ? [AI] : [on("shareToFeed", "Show it in the feed too"), { key: "trial", label: "Trial Reel", note: "Only people who don't follow you see it at first.", usual: false }, AI, COVER];
  if (p === "tiktok") return k === "static" ? [on("comments", "Let people comment")] : [on("comments", "Let people comment"), on("duet", "Let people duet it"), on("stitch", "Let people stitch it"), AI, COVER];
  if (p === "facebook_page") return k === "short" ? [AI] : [];
  if (p === "x") return [AI];
  return [];
}
/** The settings as they will be used: what was chosen, and the usual for the rest. Null where a place has none. */
export function fullOptions(p: Platform, k: Kind, how: Account["how"], o: PostOptions | null | undefined): PostOptions | null {
  const list = how === "hand" ? [] : settingsFor(p, k); if (!list.length) return null;
  const out: Record<string, unknown> = {}; for (const s of list) { const v = o?.[s.key] ?? s.usual; if (v != null) out[s.key] = v; }
  if (p === "youtube" && o?.playlist) out.playlist = o.playlist;
  return out as PostOptions;
}

/** What happens anyway where a place doesn't have the setting. */
const ANYWAY: { key: keyof PostOptions; is: unknown; label: string }[] = [
  { key: "visibility", is: "public", label: "Who can see it" }, { key: "ai", is: false, label: AI.label }, { key: "comments", is: true, label: "Let people comment" }, { key: "duet", is: true, label: "Let people duet it" }, { key: "stitch", is: true, label: "Let people stitch it" },
  { key: "shareToFeed", is: true, label: "Show it in the feed too" }, { key: "trial", is: false, label: "Trial Reel" }, { key: "notify", is: true, label: "Tell subscribers" }, { key: "playlist", is: undefined, label: "Playlist" }];
/** Why something that was asked for can't be set there, or null. Leaving it out without a word would be worse: "only you" would go out to everyone. */
export function cantSet(a: Pick<Account, "name" | "platform" | "how">, k: Kind, o: PostOptions | null | undefined): string | null {
  const has = (key: keyof PostOptions) => a.how !== "hand" && (settingsFor(a.platform, k).some((s) => s.key === key) || (key === "playlist" && a.platform === "youtube")), odd = ANYWAY.find((s) => o?.[s.key] != null && o[s.key] !== s.is && !has(s.key)); if (!odd) return null;
  return a.how === "hand" ? `${a.name} is posted by hand, so "${odd.label}" is set there by whoever posts it. Leave it out here.` : `${a.name} has no setting for "${odd.label}" on ${A_KIND[k]}. Leave it out, or post there by hand.`;
}

/* ------------------------------------------------ good times */
/** The name of the rulebook for a platform and format, or null when there is none. */
export function bookId(p: Platform, k: Kind): string | null {
  if (p === "youtube") return k === "static" ? null : `youtube/${k}`;
  if (p === "instagram") return k === "static" ? "instagram/static" : "instagram/reel";
  if (p === "facebook_page") return `facebook_page/${k === "short" ? "reel" : k}`;
  if (p === "tiktok") return k === "static" ? "tiktok/static" : "tiktok/short";
  return p === "x" || p === "facebook_profile" ? `${p}/any` : null;
}
/** A stretch of the day that is good on some weekdays (0 is Monday), in minutes. The same start and end means exactly then. */
export interface Stretch { days: number[]; from: number; to: number }
const ALL = [0, 1, 2, 3, 4, 5, 6], NAMES = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
/** Reads "17:00-21:00 Monday to Thursday", "Friday 16:00", "18:00". Lines without a clock time ("just after big matches") are left out. */
export function readTimes(lines: readonly string[]): Stretch[] {
  const out: Stretch[] = [];
  for (const line of lines) {
    const t = /(\d{1,2}):(\d{2})(?:\s*(?:-|–|to)\s*(\d{1,2}):(\d{2}))?/.exec(line); if (!t) continue;
    const from = Number(t[1]) * 60 + Number(t[2]); let to = t[3] ? Number(t[3]) * 60 + Number(t[4]) : from; if (to < from) to = 1440; if (from >= 1440 || to > 1440) continue;
    const said = line.toLowerCase(), days = new Set<number>(), day = "(mon|tue|wed|thu|fri|sat|sun)[a-z]*", of = (s: string) => NAMES.indexOf(s);
    if (/weekday/.test(said)) for (const d of [0, 1, 2, 3, 4]) days.add(d); if (/weekend/.test(said)) { days.add(5); days.add(6); }
    for (const m of said.matchAll(new RegExp(`\\b${day}\\s*(?:to|-|–)\\s*${day}`, "g"))) for (let d = of(m[1]!), n = 0; n < 7; d = (d + 1) % 7, n++) { days.add(d); if (d === of(m[2]!)) break; }
    for (const m of said.matchAll(new RegExp(`\\b${day}`, "g"))) days.add(of(m[1]!));
    out.push({ days: days.size ? [...days].sort() : ALL, from, to });
  }
  return out;
}
/** When nobody knows better: early evening. */
export const ANY_TIME: Stretch[] = [{ days: ALL, from: 17 * 60, to: 20 * 60 }];
export interface Slot { at: number; day: string; clock: string; /** The accounts it is a good time for. */ good: string[] }
export interface SlotsFor {
  now: number; tz: string; accounts: readonly { id: string; times: readonly Stretch[] }[];
  /** Posts already on their way to these accounts. */ taken?: readonly { at: number; accounts: readonly string[] }[];
  n?: number; /** Start looking on this day. */ from?: string;
}
const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3)), inside = (s: Stretch, m: number) => (s.from === s.to ? m === s.from : m >= s.from && m < s.to);
/**
 * The next good times, soonest first. An account's own set times are used as they are. With only the rulebook to go on it is
 * one time a day, in the hour that is good for most of the accounts. A stretch that already has a post in it is taken.
 */
export function nextSlots({ now, tz, accounts, taken = [], n = 3, from }: SlotsFor): Slot[] {
  const out: Slot[] = [], today = dayOf(now, tz), first = from && from > today ? from : today; if (!accounts.length) return out;
  const busy = taken.map((t) => ({ to: t.accounts, day: dayOf(t.at, tz), m: minutes(clockOf(t.at, tz)) }));
  for (let i = 0; i < 28 && out.length < n; i++) {
    const day = addDays(first, i), wd = weekday(day), open = accounts.map((a) => ({ id: a.id, s: a.times.filter((s) => s.days.includes(wd)) })), all = new Set<number>(), set = new Set<number>();
    for (const a of open) for (const s of a.s) { if (s.from === s.to) { all.add(s.from); set.add(s.from); } else for (let m = Math.ceil(s.from / 60) * 60; m < s.to; m += 60) all.add(m); }
    const there = busy.filter((b) => b.day === day), full = (m: number) => open.some((a) => there.some((b) => b.to.includes(a.id) && (Math.abs(b.m - m) < 60 || a.s.some((s) => inside(s, m) && inside(s, b.m)))));
    const at = (m: number) => momentOf(day, `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, tz), good = (m: number) => open.filter((a) => a.s.some((s) => inside(s, m))).map((a) => a.id), slot = (m: number): Slot => ({ at: at(m), day: dayOf(at(m), tz), clock: clockOf(at(m), tz), good: good(m) });
    const free = [...all].sort((a, b) => a - b).filter((m) => !full(m) && at(m) >= now + 10 * MIN); if (!free.length) continue;
    const mine = free.filter((m) => set.has(m)); if (mine.length) { out.push(...mine.map(slot)); continue; }
    // The longest run of hours that suits the most accounts, and the middle of it.
    const best = Math.max(...free.map((m) => good(m).length)), runs: number[][] = [];
    for (const m of free.filter((x) => good(x).length === best)) { const r = runs.at(-1); if (r && m - r.at(-1)! === 60) r.push(m); else runs.push([m]); }
    const run = runs.reduce((a, b) => (b.length > a.length ? b : a)); out.push(slot(run[Math.floor(run.length / 2)]!));
  }
  return out.slice(0, n);
}

/* ------------------------------------------------ how full the week is */
export interface Goal { accountId: string; kind: Kind; /** Posts a week it should get. */ want: number; /** Out, or on their way. */ have: number; /** Only planned, or waiting for a yes. */ soon: number }
export function goalsOf(accounts: readonly Pick<Account, "id" | "target">[], have: readonly { accountId: string; kind: Kind }[], soon: readonly { accountId: string; kind: Kind }[]): Goal[] {
  const n = (list: readonly { accountId: string; kind: Kind }[], id: string, k: Kind) => list.filter((x) => x.accountId === id && x.kind === k).length;
  return accounts.flatMap((a) => (Object.entries(a.target ?? {}) as [Kind, number][]).filter(([, want]) => want > 0).map(([kind, want]) => ({ accountId: a.id, kind, want, have: n(have, a.id, kind), soon: n(soon, a.id, kind) })));
}
