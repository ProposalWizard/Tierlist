/**
 * What is working. Pure maths, used by the Results screen and by every Claude, so both say the same thing.
 * A post is only ever compared with posts of the same kind on the same account, at the same age. The words for it are in reading.ts.
 */
import { KINDS, type Kind, type Platform } from "./lists";
import type { DayStat, Numbers } from "./types";
import { addDays, clockOf, dayOf, daysBetween, isDay, momentOf, weekStart } from "./time";

export interface ResultRow extends Numbers {
  id: string; accountId: string; platform: Platform; kind: Kind; videoId: string | null; code: string | null; title: string; hook: string | null; series: string | null; audience: string | null; who: string | null;
  at: number; seconds: number | null; link: string | null; thumb: string | null; source: "hub" | "hand" | "found"; numbersAt: number | null; v1: number | null; v3: number | null; v7: number | null; v28: number | null;
  /** Someone said this post has no video in the hub, so nobody needs to ask again. */ alone?: boolean;
  /** Every reading, on accounts typed in by hand: they are few and come at any age, so v1 to v28 don't tell it all. */ read?: Step[];
}
/** How many days a post had been out, and its views then. */
export type Step = readonly [age: number, views: number];
const DAY = 86_400_000;
export const AGES = [28, 7, 3, 1] as const;
const groupBy = <X,>(xs: readonly X[], key: (x: X) => string) => { const m = new Map<string, X[]>(); for (const x of xs) { const k = key(x), g = m.get(k); if (g) g.push(x); else m.set(k, [x]); } return m; };
/** The one in the middle, so one huge post can't pull it. */
export const median = (xs: readonly number[]) => { if (!xs.length) return null; const s = Float64Array.from(xs).sort(), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
/** The value a share of the way up: 0.25 is the point a quarter of them are under. */
export const quantile = (xs: readonly number[], q: number) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo]! + ((s[lo + 1] ?? s[lo]!) - s[lo]!) * (i - lo); };

/** Views only go up, so a reading that breaks the climb was a slip (50 typed for 5000). Keeps the longest climb; when two are as long, the newest and the smoothest. */
export function rising<S extends { views: number | null }>(readings: readonly S[]): S[] {
  const s = readings.filter((x) => x.views != null), v = s.map((x) => x.views!); if (v.every((x, i) => !i || x >= v[i - 1]!)) return s;
  const len = v.map(() => 1), from = v.map(() => -1); let end = 0;
  for (let i = 0; i < v.length; i++) { for (let j = 0; j < i; j++) if (v[j]! <= v[i]! && (len[j]! + 1 > len[i]! || (len[j]! + 1 === len[i] && v[j]! >= v[from[i]!]!))) { len[i] = len[j]! + 1; from[i] = j; } if (len[i]! >= len[end]!) end = i; }
  const out: S[] = []; for (let i = end; i >= 0; i = from[i]!) out.push(s[i]!); return out.reverse();
}
/** Views at an age, read off the numbers we saved over time. Nothing is invented: without a reading close enough it is null. */
export function viewsAtAge(snaps: { at: number; views: number | null }[], postedAt: number, days: number): number | null {
  const want = postedAt + days * DAY, ok = snaps.filter((s) => s.views != null).sort((a, b) => a.at - b.at);
  const after = ok.find((s) => s.at >= want); if (!after) return null;
  if (after.at - want > Math.max(0.5 * DAY, days * DAY * 0.35)) return null;
  const before = [...ok].reverse().find((s) => s.at <= want); if (before?.at === after.at) return after.views;
  // With no earlier reading we only know it began at 0. Views come fast and then slow down, so a straight line from 0 would
  // make every post that was read a day late look weak. This is half way between steady and all at once.
  if (!before) return Math.round(after.views! * Math.sqrt((want - postedAt) / (after.at - postedAt)));
  return Math.round(before.views! + ((after.views! - before.views!) * (want - before.at)) / (after.at - before.at));
}
const newest = (r: Pick<ResultRow, "at" | "views" | "numbersAt">): Step | null => (r.views == null || r.numbersAt == null ? null : [(r.numbersAt - r.at) / DAY, r.views]);
const climbs = new WeakMap<ResultRow, Step[]>();
/** Every number we have of a post's views, the oldest first and without the slips: what it had at 1, 3, 7 and 28 days, or each reading of one typed in by hand, and then the newest. */
export function steps(r: ResultRow): Step[] {
  const had = climbs.get(r); if (had) return had;
  let all: Step[] = r.read ? [...r.read] : ([[1, r.v1], [3, r.v3], [7, r.v7], [28, r.v28]] as const).flatMap(([a, v]): Step[] => (v == null ? [] : [[a, v]])); const n = newest(r); if (n && n[0] > (all.at(-1)?.[0] ?? 0) + 0.01) all.push(n);
  if (all.some((x, i) => i > 0 && x[1] < all[i - 1]![1])) all = rising(all.map(([age, views]) => ({ age, views }))).map((x): Step => [x.age, x.views]);
  climbs.set(r, all); return all;
}
/** Views at an age, read between two numbers. Views come fast and then slowly, so they follow the days doubling, not the days. null when the numbers are too far apart to say. */
function between(s: readonly Step[], age: number): number | null {
  const i = s.findIndex(([d]) => d >= age); if (i < 0) return null; const [d2, b] = s[i]!; if (d2 === age) return b; const [d1, a] = s[i - 1] ?? [0, 0];
  if (d2 > age * 1.35 + 0.5 && (d1 < 1 ? d2 > 1.5 : d2 > d1 * 6)) return null;
  return Math.round(a + (b - a) * (d1 >= 1 ? Math.log(age / d1) / Math.log(d2 / d1) : (Math.sqrt(age) - Math.sqrt(d1)) / (Math.sqrt(d2) - Math.sqrt(d1))));
}
const at = (r: ResultRow, age: number) => between(steps(r), age);
/** Views a post had at a moment gone by. null when nobody can say. */
export function viewsAt(r: ResultRow, ms: number): number | null {
  const age = (ms - r.at) / DAY; if (age <= 0) return 0; const l = steps(r).at(-1); if (!l) return null;
  return l[0] >= age ? at(r, age) : l[0] >= 14 || age <= l[0] * 1.35 + 0.5 ? l[1] : null;
}

/* ------------------------------------------------ one post against the normal */
/**
 * Every post is judged on its newest number: that number, against what the others on the same account and format had at that same age.
 * When fewer than 5 others are known that late, on its newest earlier number that can be compared. Then `views` is not the post's newest
 * number, and whoever shows the "x" shows this number and its age beside it (`earlier` and `scoreSays` in reading.ts).
 */
export interface Score {
  /** 2 means twice the normal for that account. null means it is too early to say. */ times: number | null;
  /** What the others had at that age. */ normal: number | null;
  /** The number that was compared. */ views: number | null;
  /** How many days old the post was then. 0 means total views, for old posts whose ages are too far apart. */ age: number | null;
  /** How many others. */ against: number; /** Why there is no number. Empty when there is one. */ why: string;
}
export const PEERS = 20, ENOUGH = 5;
/** Old enough that total views have settled, in days. */
const OLD = 14;
/** The posts nearest in time, before and after one, that have a number. `g`: one account and format, by date. */
function others(g: readonly ResultRow[], i: number, val: (r: ResultRow) => number | null): ResultRow[] {
  const out: ResultRow[] = [], t = g[i]!.at; let lo = i - 1, hi = i + 1;
  while (out.length < PEERS && (lo >= 0 || hi < g.length)) { const p = lo < 0 || (hi < g.length && g[hi]!.at - t <= t - g[lo]!.at) ? g[hi++]! : g[lo--]!; if (val(p) != null) out.push(p); }
  return out;
}
/** What a post had at an age. It must have got there: nine tenths of the way will do, because so little is added in the last tenth. */
const reached = (age: number) => (r: ResultRow) => { const l = steps(r).at(-1); return !l || l[0] < age * 0.9 ? null : l[0] <= age ? l[1] : at(r, age); };
const settled = (r: ResultRow) => { const n = newest(r); return n && n[0] >= OLD ? n[1] : null; };
/** The numbers of one post that can be compared, its newest first. */
const own = (r: ResultRow): Step[] => { const n = newest(r); return [...(n ? [n] : []), ...steps(r).filter(([d]) => !n || d < n[0] - 0.01).reverse()].filter(([d]) => d >= 1); };
function judge(g: readonly ResultRow[], i: number, now: number): Score {
  const r = g[i]!, say = (views: number, age: number, xs: number[]): Score => { const m = median(xs)!; return { times: m > 0 ? views / m : null, normal: m, views, age, against: xs.length, why: m > 0 ? "" : "The normal here is 0 views, so there is nothing to compare with" }; };
  if (g.length > ENOUGH) { for (const [age, v] of own(r)) { const xs = others(g, i, reached(age)); if (xs.length >= ENOUGH) return say(v, age, xs.map((p) => reached(age)(p)!)); } const v = settled(r), xs = v == null ? [] : others(g, i, settled); if (xs.length >= ENOUGH) return say(v!, 0, xs.map((p) => settled(p)!)); }
  return { times: null, normal: null, views: r.views, age: null, against: 0, why: r.views == null ? "No numbers yet" : now - r.at < DAY ? "Less than a day old" : g.length <= ENOUGH ? `Needs ${ENOUGH} other posts of the same format on this account` : !own(r).length ? "Only read on its first day, too early to compare" : `Fewer than ${ENOUGH} other posts were read at the same age` };
}
const byDate = (rows: readonly ResultRow[]) => [...rows].sort((a, b) => a.at - b.at);
/** How each post did against the normal for its account and kind. Give it every post there is, then filter: the normal must not change with the filters. */
export function scores(rows: ResultRow[], now: number): Map<string, Score> {
  const out = new Map<string, Score>(); for (const l of groupBy(rows, (r) => `${r.accountId}/${r.kind}`).values()) { const g = byDate(l); g.forEach((r, i) => out.set(r.id, judge(g, i, now))); } return out;
}

/* ------------------------------------------------ sorting posts into piles */
export type Dim = "hook" | "series" | "audience" | "kind" | "account" | "platform" | "length" | "day" | "time" | "who";
export const DIM_NAMES: Record<Dim, string> = { hook: "Hook", series: "Series", audience: "Audience", kind: "Format", account: "Account", platform: "Platform", length: "Length", day: "Day", time: "Time of day", who: "Responsible" };
export const DIMS = Object.keys(DIM_NAMES) as Dim[];
export const LENGTHS = ["Under 15 s", "15 to 30 s", "30 to 60 s", "1 to 3 min", "3 to 8 min", "Over 8 min"] as const;
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const TIMES = ["Night (0 to 6)", "Morning (6 to 12)", "Afternoon (12 to 17)", "Evening (17 to 21)", "Late (21 to 24)"] as const;
const lengthOf = (s: number) => LENGTHS[s < 15 ? 0 : s < 30 ? 1 : s < 60 ? 2 : s < 180 ? 3 : s < 480 ? 4 : 5]!;
const timeOf = (h: number) => TIMES[h < 6 ? 0 : h < 12 ? 1 : h < 17 ? 2 : h < 21 ? 3 : 4]!;
/** Things with an order of their own keep it. The rest go best first. */
export const ORDER: Partial<Record<Dim, readonly string[]>> = { kind: KINDS, length: LENGTHS, day: DAY_NAMES, time: TIMES };

const zones = new Map<string, Map<number, number | null>>(), names = new Map<number, string>();
/** The day (counted from 1970) and the hour in a time zone. Asking for a zone's rules is slow, so it is done once for each day, not once for each post. */
function dayHour(ms: number, tz: string): { n: number; hour: number } {
  let z = zones.get(tz); if (!z) zones.set(tz, (z = new Map())); const d = Math.floor(ms / DAY); let s = z.get(d);
  if (s === undefined) { const off = (t: number) => Date.parse(`${dayOf(t, tz)}T${clockOf(t, tz)}:00Z`) - t, a = off(d * DAY); s = a === off((d + 1) * DAY - 60_000) ? a : null; z.set(d, s); }
  // The clocks change on this day: ask for this very moment.
  const t = s === null ? Date.parse(`${dayOf(ms, tz)}T${clockOf(ms, tz)}:00Z`) : ms + s, n = Math.floor(t / DAY); return { n, hour: Math.floor((t - n * DAY) / 3_600_000) };
}
const nameOf = (n: number) => { let s = names.get(n); if (!s) names.set(n, (s = new Date(n * DAY).toISOString().slice(0, 10))); return s; };
export function localOf(ms: number, tz: string): { day: string; hour: number } { const { n, hour } = dayHour(ms, tz); return { day: nameOf(n), hour }; }
/** Which group a post is in. null means nobody has said yet. */
export function valueOf(r: ResultRow, d: Dim, tz: string): string | null {
  switch (d) {
    case "hook": return r.hook; case "series": return r.series; case "audience": return r.audience; case "kind": return r.kind; case "account": return r.accountId; case "platform": return r.platform; case "who": return r.who;
    case "length": return r.seconds ? lengthOf(r.seconds) : null; case "day": /* 1 Jan 1970 was a Thursday. */ return DAY_NAMES[(((dayHour(r.at, tz).n + 3) % 7) + 7) % 7]!; case "time": return timeOf(dayHour(r.at, tz).hour);
  }
}

export type Verdict = "keep" | "fine" | "rethink" | "few" | "none";
export const FEW = 3, GOOD = 1.25, WEAK = 0.75;
/** `n`: how many different videos. The same video on four accounts is one proof, not four. */
export const verdictOf = (n: number, times: number | null): Verdict => (n === 0 ? "none" : n < FEW || times == null ? "few" : times >= GOOD ? "keep" : times <= WEAK ? "rethink" : "fine");
export interface Pile {
  key: string; /** Posts in it. */ n: number; /** Posts that can be compared. */ scored: number; /** Different videos among those. */ videos: number;
  /** The middle post, in times normal. */ times: number | null; /** How many did better than normal. */ beat: number; /** All views together. null when no post in it has any. */ views: number | null; verdict: Verdict; best: string | null; rows: string[];
}
export function pile(key: string, rows: ResultRow[], sc: Map<string, Score>): Pile {
  const ts: number[] = [], vids = new Set<string>(); let beat = 0, views: number | null = null, best: string | null = null, top = -1;
  for (const r of rows) { if (r.views != null) views = (views ?? 0) + r.views; const t = sc.get(r.id)?.times; if (t == null) continue; ts.push(t); vids.add(r.videoId ?? r.id); if (t > 1) beat++; if (t > top) { top = t; best = r.id; } }
  const times = median(ts); return { key, n: rows.length, scored: ts.length, videos: vids.size, times, beat, views, verdict: rows.length ? verdictOf(Math.max(1, vids.size), times) : "none", best, rows: rows.map((r) => r.id) };
}
const inOrder = (d: Dim) => { const o = ORDER[d]; return (a: Pile, b: Pile) => (o ? o.indexOf(a.key) - o.indexOf(b.key) : (b.times ?? -1) - (a.times ?? -1) || b.n - a.n || a.key.localeCompare(b.key)); };
/** Posts sorted into piles by one thing, best first. `all` adds choices nobody has tried. */
export function piles(rows: ResultRow[], sc: Map<string, Score>, d: Dim, tz: string, all: readonly string[] = []): Pile[] {
  const m = new Map<string, ResultRow[]>(all.map((k) => [k, []]));
  for (const r of rows) { const k = valueOf(r, d, tz); if (k != null) (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  return [...m].map(([k, rs]) => pile(k, rs, sc)).sort((a, b) => (b.times ?? -1) - (a.times ?? -1) || b.n - a.n || a.key.localeCompare(b.key));
}
export interface Grid {
  rows: string[]; cols: string[]; /** By `${row}|${col}`. */ cell: Record<string, Pile>;
  /** Each row and each column all together. */ across: Record<string, Pile>; down: Record<string, Pile>;
  /** Posts that are in neither, because nobody has said what they are. */ unset: number;
  /** When a pair was last posted, at any time, for the ones empty in these dates. "Not tried" is only true without it. */ last: Record<string, number>;
}
/** Two things against each other: where are the gaps. `ever`: the same posts without the dates. */
export function grid(rows: ResultRow[], sc: Map<string, Score>, a: Dim, b: Dim, tz: string, allA: readonly string[] = [], allB: readonly string[] = [], ever: ResultRow[] = rows): Grid {
  const pa = piles(rows, sc, a, tz, allA).sort(inOrder(a)), pb = piles(rows, sc, b, tz, allB).sort(inOrder(b)), m = new Map<string, ResultRow[]>(), last: Record<string, number> = {}; let unset = 0;
  for (const r of rows) { const x = valueOf(r, a, tz), y = valueOf(r, b, tz); if (x == null || y == null) { unset++; continue; } const k = `${x}|${y}`; (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  if (ever !== rows) for (const r of ever) { const k = `${valueOf(r, a, tz)}|${valueOf(r, b, tz)}`; if (!m.has(k)) last[k] = Math.max(last[k] ?? 0, r.at); }
  const cell: Record<string, Pile> = {}; for (const { key: x } of pa) for (const { key: y } of pb) cell[`${x}|${y}`] = pile(`${x}|${y}`, m.get(`${x}|${y}`) ?? [], sc);
  return { rows: pa.map((p) => p.key), cols: pb.map((p) => p.key), cell, across: Object.fromEntries(pa.map((p) => [p.key, p])), down: Object.fromEntries(pb.map((p) => [p.key, p])), unset, last };
}

/* ------------------------------------------------ what stands out */
/** clear: dealing the same results out at random gives something this strong at most 1 time in 10. likely: about 1 in 3. luck: more often than that. */
export type Trust = "clear" | "likely" | "luck";
export const TRUST_NAMES: Record<Trust, string> = { clear: "Clear", likely: "Likely", luck: "Could be luck" };
export interface Finding extends Pile { dim: Dim; /** Only together with this: Question hooks, on TikTok. */ with?: { dim: Dim; key: string }; trust: Trust; /** Of 100 random deals, how many look this strong. */ luck: number }
export interface Idea { hook?: string; series?: string; audience?: string; kind?: Kind; /** The proof behind it: this already works in another format. */ from?: Finding }
// Formats and accounts are missing on purpose: a post is compared with its own format and account, so on their own they always come out normal.
const WHAT: Dim[] = ["hook", "series", "audience"], HOW: Dim[] = ["length", "time", "day"], PAIRS: [Dim, Dim][] = [["hook", "account"], ["hook", "kind"], ["series", "account"]];
/** How much a finding deserves to be said: how far from normal, and on how many videos. */
export const strength = (f: Pick<Pile, "times" | "videos">) => (f.times == null ? 0 : Math.abs(Math.log(Math.max(f.times, 0.01))) * Math.sqrt(f.videos));
/** Enough to say out loud: five posts from three different videos, and luck is not the likely reason. */
export const sure = (f: Pick<Finding, "scored" | "videos" | "trust">) => f.scored >= ENOUGH && f.videos >= FEW && f.trust !== "luck";
/** Two findings about the same posts are one finding. */
function same(a: Pile, b: Pile) { if (Math.min(a.n, b.n) < 0.9 * Math.max(a.n, b.n)) return false; const s = new Set(a.rows), both = b.rows.filter((x) => s.has(x)).length; return both >= 0.9 * (a.n + b.n - both); }

const DEALS = 200, cut = (t: number) => Math.max(-2, Math.min(2, Math.log2(Math.max(t, 0.01))));
/**
 * With thirty things to look at, something always looks good. So the same results are dealt out again at random, 200 times, video by video (a video keeps its
 * results on every account together), and each finding is set against the BEST one of every deal. Returns, for each, how many of 100 deals beat it. The dealing
 * always starts the same way, so the same posts always give the same words.
 */
export function deal(rows: ResultRow[], sc: Map<string, Score>, tested: (Pile & { with?: { dim: Dim; key: string } })[]): number[] {
  const vid = new Map<string, number>(), of = new Map<string, number>(), sums = new Map<string, { s: Float64Array; n: Float64Array }>(), scored = rows.filter((r) => sc.get(r.id)?.times != null);
  for (const r of scored) { const k = r.videoId ?? r.id; let i = vid.get(k); if (i === undefined) vid.set(k, (i = vid.size)); of.set(r.id, i); } const V = vid.size; if (V < FEW) return tested.map(() => 100);
  const add = (k: string, i: number, x: number) => { let a = sums.get(k); if (!a) sums.set(k, (a = { s: new Float64Array(V), n: new Float64Array(V) })); a.s[i]! += x; a.n[i]! += 1; };
  for (const r of scored) { const x = cut(sc.get(r.id)!.times!), i = of.get(r.id)!; add("", i, x); add(`account/${r.accountId}`, i, x); add(`kind/${r.kind}`, i, x); }
  const pools = new Map([...sums].map(([k, a]) => { const v = Float64Array.from(a.s, (x, i) => (a.n[i] ? x / a.n[i]! : NaN)), has = v.filter((x) => x === x), mid = has.reduce((p, x) => p + x, 0) / has.length, sd = Math.sqrt(has.reduce((p, x) => p + (x - mid) ** 2, 0) / Math.max(1, has.length - 1)); return [k, { v, mid, sd: Math.max(sd, 0.1) }]; }));
  const all = tested.map((t) => { const vs = new Set<number>(); for (const id of t.rows) { const i = of.get(id); if (i !== undefined) vs.add(i); } return { pool: pools.get(t.with ? `${t.with.dim}/${t.with.key}` : ""), vs: Int32Array.from(vs) }; });
  const size = ({ pool, vs }: (typeof all)[number], to: Int32Array) => { if (!pool) return 0; const v = pool.v, far = vs.length; let s = 0, k = 0; for (let i = 0; i < far; i++) { const x = v[to[vs[i]!]!]!; if (x === x) { s += x; k++; } } return k < FEW ? 0 : (Math.abs(s / k - pool.mid) * Math.sqrt(k)) / pool.sd; };
  const to = Int32Array.from({ length: V }, (_, i) => i), real = all.map((c) => size(c, to)), wins = real.map(() => 0); let seed = 20261228;
  const next = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let d = 0; d < DEALS; d++) { for (let i = V - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)), x = to[i]!; to[i] = to[j]!; to[j] = x; } let best = 0; for (const c of all) { const z = size(c, to); if (z > best) best = z; } for (let i = 0; i < real.length; i++) if (best >= real[i]! - 1e-9) wins[i]!++; }
  return wins.map((w) => (100 * w) / DEALS);
}
const trustOf = (luck: number): Trust => (luck <= 10 ? "clear" : luck <= 35 ? "likely" : "luck"), RANK: Record<Trust, number> = { clear: 0, likely: 1, luck: 2 };
/** What to keep doing and what to rethink: the clear ones first, the ones that could be luck last. Pass the posts in view and every post's score. */
export function findings(rows: ResultRow[], sc: Map<string, Score>, tz: string): { keep: Finding[]; rethink: Finding[]; /** The most posts any one hook, series or audience has, for "too early". */ most: (Pile & { dim: Dim }) | null } {
  type Test = Pile & { dim: Dim; with?: { dim: Dim; key: string } }; const one = new Map<string, Pile>(), said: Finding[] = [], most: Test[] = [], made = new Map<Dim, Pile[]>(), all = (d: Dim) => { let p = made.get(d); if (!p) made.set(d, (p = piles(rows, sc, d, tz))); return p; };
  const judge = (tested: Test[], worth: (t: Test) => boolean) => { const luck = deal(rows, sc, tested); tested.forEach((t, i) => { if ((t.verdict === "keep" || t.verdict === "rethink") && worth(t)) said.push({ ...t, luck: luck[i]!, trust: t.scored < ENOUGH ? "luck" : trustOf(luck[i]!) }); }); };
  const alone = (dims: Dim[]) => dims.flatMap((dim) => { const ps = all(dim); for (const p of ps) { one.set(`${dim}/${p.key}`, p); if (WHAT.includes(dim)) most.push({ ...p, dim }); } return ps.length > 1 ? ps.filter((p) => p.videos >= FEW).map((p): Test => ({ ...p, dim })) : []; });
  const what = alone(WHAT); for (const [dim, by] of PAIRS) {
    const cols = [...all(by)].sort(inOrder(by)); if (cols.length < 2) continue;
    const m = new Map<string, ResultRow[]>(); for (const r of rows) { const x = valueOf(r, dim, tz), y = valueOf(r, by, tz); if (x == null || y == null) continue; const k = `${x}|${y}`, l = m.get(k); if (l) l.push(r); else m.set(k, [r]); }
    for (const { key } of all(dim)) for (const y of cols) { const rs = m.get(`${key}|${y.key}`); if (!rs || rs.length < FEW) continue; const p = pile(key, rs, sc); if (p.videos >= FEW) what.push({ ...p, dim, with: { dim: by, key: y.key } }); }
  }
  // A pair is only worth saying with enough posts, and when it says more than the hook alone does.
  judge(what, (t) => { if (!t.with) return true; const w = one.get(`${t.dim}/${t.key}`)?.times ?? 1; return t.scored >= ENOUGH && (t.verdict === "keep" ? t.times! >= Math.max(1, w) * 1.3 : t.times! <= Math.min(1, w) / 1.3); }); judge(alone(HOW), () => true);
  const pick = (v: Verdict) => said.filter((f) => f.verdict === v).sort((a, b) => RANK[a.trust] - RANK[b.trust] || strength(b) - strength(a)).reduce<Finding[]>((out, f) => (out.some((o) => same(o, f)) ? out : [...out, f]), []);
  return { keep: pick("keep"), rethink: pick("rethink"), most: most.sort((a, b) => b.scored - a.scored || b.n - a.n)[0] ?? null };
}
/** How often a coin would land this one-sided: 9 of 10 beat normal is 2 in 100. For one group of posts on its own, with nothing to deal against. */
export function coin(rows: ResultRow[], sc: Map<string, Score>): number {
  const by = groupBy(rows.filter((r) => sc.get(r.id)?.times != null), (r) => r.videoId ?? r.id), n = by.size, k = [...by.values()].filter((g) => g.reduce((s, r) => s + cut(sc.get(r.id)!.times!), 0) > 0).length, far = Math.abs(k - n / 2) - 1e-9;
  let p = 0, log = -n * Math.LN2; for (let i = 0; i <= n; i++) { if (Math.abs(i - n / 2) >= far) p += Math.exp(log); log += Math.log((n - i) / (i + 1)); } return n ? 100 * Math.min(1, p) : 100;
}
/** "Not tried" can only be said when nearly every post says what it is. */
export const told = (rows: ResultRow[], d: Dim, tz: string) => rows.length > 0 && rows.filter((r) => valueOf(r, d, tz) != null).length >= 0.8 * rows.length;
/** What nobody has tried. `ever` is every post on these accounts, at any time. Something that works in one format and was never tried in another goes first, then hooks nobody used, hooks in a new format (`rank`: how each hook does, the best first), audiences, series. */
export function untried(ever: ResultRow[], keep: Finding[], choices: { hook: string[]; series: string[]; audience: string[] }, tz: string, kinds: readonly Kind[] = KINDS, rank: Map<string, number | null> = new Map()): Idea[] {
  const out: Idea[] = []; if (!ever.length) return out;
  const never = (d: Dim, key: string, kind: Kind) => !ever.some((r) => r.kind === kind && valueOf(r, d, tz) === key);
  for (const f of keep) if (!f.with && sure(f) && (f.dim === "hook" || f.dim === "series") && told(ever, f.dim, tz)) for (const kind of kinds) if (never(f.dim, f.key, kind)) out.push({ [f.dim]: f.key, kind, from: f });
  const unused = (d: "hook" | "series" | "audience") => { if (!told(ever, d, tz)) return; const used = new Set(ever.map((r) => valueOf(r, d, tz)?.toLowerCase())); for (const c of choices[d]) if (!used.has(c.toLowerCase())) out.push({ [d]: c, ...(kinds.length === 1 ? { kind: kinds[0]! } : {}) }); };
  unused("hook"); const at = (h: string) => rank.get(h) ?? 0;
  if (kinds.length > 1 && told(ever, "hook", tz)) for (const c of [...choices.hook].sort((a, b) => at(b) - at(a))) if (!out.some((i) => i.hook === c) && ever.some((r) => r.hook === c) && !(at(c) > 0 && at(c) <= WEAK)) for (const kind of kinds) if (never("hook", c, kind)) out.push({ hook: c, kind });
  unused("audience"); unused("series"); return out;
}

/* ------------------------------------------------ filters and dates */
/** What is being looked at. Anything left out means "any". */
export interface Look { accounts?: readonly string[] | null; platform?: string | null; kind?: string | null; hook?: string | null; series?: string | null; audience?: string | null; who?: string | null; length?: string | null; /** Words in the title, or a code. */ q?: string | null }
export function only(rows: ResultRow[], l: Look): ResultRow[] {
  const ids = l.accounts ? new Set(l.accounts) : null, words = (l.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((r) => (!ids || ids.has(r.accountId)) && (!l.platform || r.platform === l.platform || (l.platform === "facebook" && r.platform.startsWith("facebook"))) && (!l.kind || r.kind === l.kind) && (!l.hook || r.hook === l.hook) && (!l.series || r.series === l.series) && (!l.audience || r.audience === l.audience) && (!l.who || r.who === l.who)
    && (!l.length || (!!r.seconds && lengthOf(r.seconds) === l.length)) && (!words.length || words.every((w) => `${r.code ?? ""} ${r.title}`.toLowerCase().includes(w))));
}
/** Some of the dates, and the same length of time just before them. */
export interface Span {
  /** Days, both included. from is null for "all". */ fromDay: string | null; toDay: string; from: number; to: number; days: number | null;
  /** `shift`: how far back. The posts before are read as they stood that long ago, so both have had the same time. */
  before: { fromDay: string; toDay: string; from: number; to: number; shift: number } | null;
}
/** Typing a year into a date box goes through 0002, 0020 and 0202 on the way to 2026: those aren't dates yet. */
const known = (d: string | null | undefined) => (isDay(d) && d >= "2000-01-01" ? d : null);
export function spanOf(when: number | "all" | { from?: string | null; to?: string | null }, now: number, tz: string): Span {
  const today = dayOf(now, tz); let a: string | null = null, b = today;
  if (typeof when === "number") a = addDays(today, 1 - when); else if (when !== "all") { const f = known(when.from), t = known(when.to); a = f; b = t && t < today ? t : today; if (f && t && t < f) { a = t; b = f < today ? f : today; } if (a && a > today) a = today; }
  const to = b === today ? now : momentOf(addDays(b, 1), "00:00", tz) - 1; if (!a) return { fromDay: null, toDay: b, from: 0, to, days: null, before: null };
  const days = daysBetween(a, b) + 1, fromDay = addDays(a, -days);
  return { fromDay: a, toDay: b, from: momentOf(a, "00:00", tz), to, days, before: { fromDay, toDay: addDays(b, -days), from: momentOf(fromDay, "00:00", tz), to: b === today ? now - days * DAY : momentOf(a, "00:00", tz) - 1, shift: days * DAY } };
}
export const within = (rows: ResultRow[], s: { from: number; to: number }) => rows.filter((r) => r.at >= s.from && r.at <= s.to);

/** How the posts did against the ones just before them: same account, same format, same age. 1.14 means 14% better. */
export function growth(rows: ResultRow[], before: ResultRow[]): { times: number; n: number } | null {
  const was = new Map<string, number[]>(); for (const r of before) for (const a of AGES) { const v = at(r, a); if (v != null) { const k = `${r.accountId}/${r.kind}/${a}`; (was.get(k) ?? was.set(k, []).get(k)!).push(v); } }
  const mid = new Map([...was].filter(([, v]) => v.length >= FEW).map(([k, v]) => [k, median(v)!])), ts: number[] = [];
  for (const r of rows) for (const a of AGES) { const v = at(r, a), m = mid.get(`${r.accountId}/${r.kind}/${a}`); if (v == null || !m) continue; ts.push(v / m); break; }
  return ts.length >= ENOUGH ? { times: median(ts)!, n: ts.length } : null;
}
/** What a usual post gets, at one age for all of them. age 0 is "so far". */
export function typicalViews(rows: ResultRow[]): { views: number; age: number; n: number } | null {
  const has = rows.filter((r) => r.views != null); if (!has.length) return null;
  for (const a of [7, 3, 1] as const) { const v = has.flatMap((r) => at(r, a) ?? []); if (v.length >= FEW && v.length >= has.length / 2) return { views: median(v)!, age: a, n: v.length }; }
  return { views: median(has.map((r) => r.views!))!, age: 0, n: has.length };
}
/** Followers won between two days, from the readings of one account. `since`: the first reading, when there is none from before the start. */
export function gained(days: DayStat[], fromDay: string | null, toDay: string): { n: number; now: number; since: string | null } | null {
  const has = days.filter((d) => d.followers != null && d.day <= toDay).sort((a, b) => (a.day < b.day ? -1 : 1)), last = has.at(-1); if (!last || (fromDay && last.day < fromDay)) return null;
  const before = fromDay ? has.filter((d) => d.day < fromDay && d.day >= addDays(fromDay, -7)).at(-1) : undefined, first = before ?? has.find((d) => !fromDay || d.day >= fromDay)!; if (first.day === last.day) return null;
  return { n: last.followers! - first.followers!, now: last.followers!, since: before || !fromDay || first.day <= addDays(fromDay, 1) ? null : first.day };
}

export interface Totals {
  posts: number; videos: number; /** Views so far. null when no post has any. */ views: number | null; /** Posts without a number. */ blind: number; times: number | null; scored: number;
  before: { posts: number; /** What the posts before had at the same point. null when it can't be read. */ views: number | null; /** What they stand at today. */ now: number | null; growth: number | null } | null;
}
export function totals(rows: ResultRow[], before: ResultRow[] | null, sc: Map<string, Score>, now: number, shift: number): Totals {
  const p = pile("", rows, sc), seen = rows.filter((r) => r.views != null).length; let was: Totals["before"] = null;
  if (before) { const has = before.filter((r) => r.views != null), then = has.map((r) => viewsAt(r, now - shift)).filter((v) => v != null); was = { posts: before.length, views: has.length >= FEW && then.length >= 0.9 * has.length ? then.reduce((a, b) => a + b, 0) : null, now: has.length ? has.reduce((a, r) => a + r.views!, 0) : null, growth: growth(rows, before)?.times ?? null }; }
  return { posts: rows.length, videos: new Set(rows.map((r) => r.videoId ?? r.id)).size, views: p.views, blind: rows.length - seen, times: p.times, scored: p.scored, before: was };
}

/** A video on five accounts is five posts and one video. Its views added up, the most first: what "our best short ever" means to a person. */
export interface Seen { /** Its first post. */ row: ResultRow; views: number; /** How many accounts. */ on: number }
export function mostViewed(rows: readonly ResultRow[]): Seen[] {
  return [...groupBy(rows.filter((r) => r.views != null), (r) => r.videoId ?? r.id).values()].map((g) => ({ row: byDate(g)[0]!, views: g.reduce((s, r) => s + r.views!, 0), on: new Set(g.map((r) => r.accountId)).size })).sort((a, b) => b.views - a.views);
}

/** What we need to know about an account here. */
export interface Acc { id: string; name: string; platform: Platform; how: string; at: number; target: Partial<Record<Kind, number>> | null; syncedAt?: number | null; syncNote?: string | null; state?: string; groupId?: string; archivedAt?: number | null; url?: string | null }
/** How many posts an account wants in some days, from its weekly target. null: it has none. */
export function wanted(a: Acc, kind: string | null | undefined, days: number): number | null { const t = a.target; if (!t) return null; const w = KINDS.reduce((s, k) => s + (!kind || k === kind ? (t[k] ?? 0) : 0), 0); return w ? Math.max(1, Math.round((w * days) / 7)) : null; }
export interface AccLine { id: string; posts: number; want: number | null; views: number | null; typical: { views: number; age: number; n: number } | null; growth: number | null; times: number | null; scored: number; last: number | null; followers: { n: number; now: number; since: string | null } | null }
export function byAccount(accs: Acc[], ever: ResultRow[], span: Span, sc: Map<string, Score>, days: DayStat[], kind: string | null | undefined, now: number): AccLine[] {
  const by = groupBy(ever, (r) => r.accountId), ds = groupBy(days, (d) => d.accountId);
  return accs.map((a) => {
    const all = by.get(a.id) ?? [], rows = within(all, span), first = Math.min(a.at, ...all.map((r) => r.at)), p = pile(a.id, rows, sc), from = Math.max(span.from, first);
    return { id: a.id, posts: rows.length, want: wanted(a, kind, Math.max(1, Math.round((span.to - from) / DAY))), views: p.views, typical: typicalViews(rows), growth: span.before ? growth(rows, within(all, span.before))?.times ?? null : null, times: p.times, scored: p.scored, last: all.reduce<number | null>((m, r) => (r.at <= now && r.at > (m ?? 0) ? r.at : m), null), followers: gained(ds.get(a.id) ?? [], span.fromDay, span.toDay) };
  });
}

/* ------------------------------------------------ gaps */
export interface Gaps {
  by: "day" | "week"; cols: { from: string; to: string }[];
  /** One line for each account. `n` is null before the account had its first post. */
  lines: { id: string; cells: { n: number | null; want: number | null }[]; /** Days it posted nothing. */ empty: number; of: number }[];
  /** Days with nothing on any of them. Today is left out: it isn't over. */ empty: string[]; of: number;
}
const WEEKS = 26;
export function gaps(accs: Acc[], ever: ResultRow[], span: Span, tz: string, kind: string | null | undefined): Gaps | null {
  const mine = groupBy(ever, (r) => r.accountId), have = accs.filter((a) => mine.has(a.id)); if (!have.length) return null;
  const today = span.toDay, first = localOf(Math.min(...ever.filter((r) => mine.has(r.accountId)).map((r) => r.at)), tz).day, a = span.fromDay && span.fromDay > first ? span.fromDay : first; if (a > today) return null;
  const long = daysBetween(a, today) + 1 > 35, from = long ? [weekStart(a), addDays(weekStart(today), -7 * (WEEKS - 1))].sort().at(-1)! : a, cols: Gaps["cols"] = [];
  for (let d = from; d <= today; d = addDays(d, long ? 7 : 1)) cols.push({ from: d, to: long ? [addDays(d, 6), today].sort()[0]! : d });
  const days = Array.from({ length: daysBetween(from, today) + 1 }, (_, i) => addDays(from, i)), full = span.to >= momentOf(addDays(today, 1), "00:00", tz) - 1, done = (full ? days : days.slice(0, -1)).filter((d) => d >= a), any = new Set<string>();
  const lines = have.map((acc) => {
    const n = new Map<string, number>(); let start = "9"; for (const r of mine.get(acc.id)!) { const d = localOf(r.at, tz).day; if (d < start) start = d; if (r.at <= span.to) { n.set(d, (n.get(d) ?? 0) + 1); any.add(d); } }
    const live = done.filter((d) => d >= start), week = wanted(acc, kind, 7);
    return { id: acc.id, cells: cols.map((c) => { if (c.to < start) return { n: null, want: null }; let s = 0; for (let d = c.from; d <= c.to; d = addDays(d, 1)) s += n.get(d) ?? 0; return { n: s, want: long ? week : null }; }), empty: live.filter((d) => !n.has(d)).length, of: live.length };
  });
  return { by: long ? "week" : "day", cols, lines, empty: done.filter((d) => !any.has(d)), of: done.length };
}

/* ------------------------------------------------ what `details` keeps, the same for every platform */
/** Share still watching at a share of the way through (0 to 1). It can be over 1 when people watch a part again. */
export interface Left { at: number; left: number }
/** Where viewers came from, who they are, where they live. `share` is 0 to 1; views are given when the platform does. */
export interface Part { name: string; share: number; views?: number }
const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : typeof x === "string" && x.trim() && Number.isFinite(Number(x)) ? Number(x) : null);
const listOf = (d: unknown): unknown[] => (Array.isArray(d) ? d : d && typeof d === "object" ? (Array.isArray((d as { rows?: unknown }).rows) ? (d as { rows: unknown[] }).rows : Object.entries(d)) : []);
/** Reads a saved viewing curve: [{ at, left }], or pairs of numbers as the platforms send them. */
export function readLeft(d: unknown): Left[] {
  const out = listOf(d).flatMap((x) => { const [a, l] = Array.isArray(x) ? [num(x[0]), num(x[1])] : x && typeof x === "object" ? [num((x as Left).at), num((x as Left).left)] : [null, null]; return a == null || l == null || a < 0 || l < 0 ? [] : [{ at: a, left: l }]; }).sort((a, b) => a.at - b.at);
  const far = out.at(-1)?.at ?? 0, high = Math.max(0, ...out.map((x) => x.left)); return out.length < 3 ? [] : out.map((x) => ({ at: far > 1.01 ? x.at / far : x.at, left: high > 3 ? x.left / 100 : x.left }));
}
/** Reads saved parts: [{ name, share or views }], or pairs of a name and a number. Biggest first. */
export function readParts(d: unknown): Part[] {
  const all = listOf(d).flatMap((x): { name: string; n: number; views?: number }[] => {
    if (Array.isArray(x)) { const n = x.slice(1).map(num).find((v) => v != null), name = x.filter((v) => typeof v === "string" && num(v) == null).join(", "); return n == null || !name ? [] : [{ name, n }]; }
    const o = (x ?? {}) as Record<string, unknown>, name = [o.name, o.from, o.source, o.country, o.who].find((v): v is string => typeof v === "string"), n = num(o.views) ?? num(o.share) ?? num(o.value); return !name || n == null ? [] : [{ name, n, views: num(o.views) ?? undefined }];
  }).filter((x) => x.n > 0), sum = all.reduce((s, x) => s + x.n, 0);
  return all.map((x): Part => ({ name: x.name, share: x.n / sum, ...(x.views != null ? { views: x.views } : {}) })).sort((a, b) => b.share - a.share);
}
/** The moment most people left at once, after the first second or two when everyone who swiped is gone. */
export function biggestDrop(c: Left[], seconds: number | null): { at: number; lost: number } | null {
  const w = 0.05, from = seconds ? Math.min(0.2, 1.5 / seconds) : 0.05; let best: { at: number; lost: number } | null = null;
  for (const p of c) { if (p.at < from) continue; const q = c.find((x) => x.at >= p.at + w - 1e-9); if (!q) break; const lost = p.left - q.left; if (lost > (best?.lost ?? 0.03)) best = { at: p.at, lost }; }
  return best;
}
/** What a post here usually has at each age: the middle post, and the middle half of them. */
export interface Usual { age: number; low: number; mid: number; high: number; n: number }
/** One post at one age, beside the usual post at that age. null: fewer than 5 others are known there. */
export interface Rung { age: number; views: number; usual: number | null }
const CURVE = [1, 2, 3, 4, 5, 6, 7, 10, 14, 21, 28, 45, 60, 90, 120, 180, 270, 365, 545, 730];
/** One post up close: its score, the usual climb here, and itself beside it at each age it was read. All three use the same normal. `rows`: every post on its account and format, with it. */
export function closeUp(rows: readonly ResultRow[], id: string, now: number): { score: Score; ages: Rung[]; usual: Usual[] } | null {
  const g = byDate(rows), i = g.findIndex((r) => r.id === id); if (i < 0) return null; const mine = own(g[i]!).reverse(), far = Math.max(28, mine.at(-1)?.[0] ?? 0), score = judge(g, i, now), used = score.times == null ? 0 : score.age!, same = used ? others(g, i, reached(used)) : [];
  // The same posts all the way up to the age that was compared, so the usual one is one group. After that the ones that got further.
  const usual = [...new Set([...CURVE.filter((a) => a <= far), ...mine.map(([d]) => d)])].sort((a, b) => a - b).flatMap((age): Usual[] => { const at = reached(age), all = (ps: ResultRow[]) => ps.flatMap((p) => at(p) ?? []); let xs = age <= used ? all(same) : []; if (xs.length < ENOUGH) xs = all(others(g, i, at)); return xs.length < ENOUGH ? [] : [{ age, low: quantile(xs, 0.25)!, mid: median(xs)!, high: quantile(xs, 0.75)!, n: xs.length }]; });
  // Views only go up. Where another group would make the line dip, it stays level: the age that was compared is never touched.
  const at = Math.max(0, usual.findIndex((u) => u.age === used)), hold = (u: Usual, by: Usual, f: (...n: number[]) => number) => { u.low = f(u.low, by.low); u.mid = f(u.mid, by.mid); u.high = f(u.high, by.high); };
  for (let k = at - 1; k >= 0; k--) hold(usual[k]!, usual[k + 1]!, Math.min); for (let k = at + 1; k < usual.length; k++) hold(usual[k]!, usual[k - 1]!, Math.max);
  // Two numbers of the same day are one: the newer, unless only the older one can be compared.
  const all = mine.map(([age, views]): Rung => ({ age, views, usual: usual.find((u) => u.age === age)?.mid ?? null })), twin = (x: Rung, y?: Rung) => !!y && Math.round(y.age) === Math.round(x.age);
  return { score, usual, ages: all.filter((x, k) => !(twin(x, all[k + 1]) && (all[k + 1]!.usual != null || x.usual == null)) && !(twin(x, all[k - 1]) && x.usual == null && all[k - 1]!.usual != null)) };
}

/** Share of people who did something, against views. */
export const rate = (n: number | null, of: number | null) => (n == null || !of ? null : n / of);
export const pct = (x: number | null | undefined, digits = 1) => (x == null ? "–" : `${(x * 100).toFixed(digits)}%`);
/** "2.4 times normal", "about normal", "half of normal", "30% below normal" */
export function timesWord(t: number | null): string { return t == null ? "too early to say" : t >= 0.9 && t <= 1.1 ? "about normal" : t >= 10 ? `${Math.round(t)} times normal` : t > 1 ? `${t.toFixed(1)} times normal` : t >= 0.45 && t < 0.55 ? "half of normal" : `${Math.round((1 - t) * 100)}% below normal`; }
export const timesShort = (t: number | null | undefined) => (t == null ? "–" : `${t >= 10 ? Math.round(t) : t.toFixed(1)}x`);
