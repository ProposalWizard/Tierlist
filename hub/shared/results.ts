/**
 * What is working. Pure maths, used by the Results screen and by every Claude, so both say the same thing.
 * A post is only ever compared with posts of the same kind on the same account, at the same age.
 */
import type { Kind, Platform } from "./lists";
import type { Numbers } from "./types";
import { clockOf, dayOf, weekday } from "./time";

export interface ResultRow extends Numbers {
  id: string; accountId: string; platform: Platform; kind: Kind; videoId: string | null; code: string | null; title: string; hook: string | null; series: string | null; audience: string | null; who: string | null;
  at: number; seconds: number | null; link: string | null; thumb: string | null; source: "hub" | "hand" | "found"; numbersAt: number | null; v1: number | null; v3: number | null; v7: number | null; v28: number | null;
}
const DAY = 86_400_000;
export const AGES = [28, 7, 3, 1] as const;
const at = (r: ResultRow, a: (typeof AGES)[number]) => (a === 1 ? r.v1 : a === 3 ? r.v3 : a === 7 ? r.v7 : r.v28);
export const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };

/** Views at an age, read off the numbers we saved over time. Nothing is invented: without a reading close enough it is null. */
export function viewsAtAge(snaps: { at: number; views: number | null }[], postedAt: number, days: number): number | null {
  const want = postedAt + days * DAY, ok = snaps.filter((s) => s.views != null).sort((a, b) => a.at - b.at);
  const after = ok.find((s) => s.at >= want); if (!after) return null;
  const before = [...ok].reverse().find((s) => s.at <= want) ?? { at: postedAt, views: 0 };
  if (after.at - want > Math.max(0.5 * DAY, days * DAY * 0.35)) return null;
  if (after.at === before.at) return after.views;
  return Math.round(before.views! + ((after.views! - before.views!) * (want - before.at)) / (after.at - before.at));
}

export interface Score {
  /** 2 means twice the normal for that account. null means it is too early to say. */
  times: number | null; normal: number | null; views: number | null;
  /** Compared at this many days old. 0 means total views, for old posts. */
  age: number | null; against: number; why: string;
}
export const PEERS = 20, ENOUGH = 5;
/** How each post did against the normal for its account and kind. */
export function scores(rows: ResultRow[], now: number): Map<string, Score> {
  const groups = new Map<string, ResultRow[]>(), out = new Map<string, Score>();
  for (const r of rows) { const k = `${r.accountId}/${r.kind}`; (groups.get(k) ?? groups.set(k, []).get(k)!).push(r); }
  for (const g of groups.values()) {
    const near = (r: ResultRow, val: (x: ResultRow) => number | null) => g.filter((x) => x !== r && val(x) != null).sort((a, b) => Math.abs(a.at - r.at) - Math.abs(b.at - r.at)).slice(0, PEERS).map((x) => val(x)!);
    for (const r of g) {
      let done: Score | null = null;
      for (const a of AGES) {
        const v = at(r, a); if (v == null) continue; const peers = near(r, (x) => at(x, a)); if (peers.length < ENOUGH) continue;
        const m = median(peers)!; done = { times: m > 0 ? v / m : null, normal: m, views: v, age: a, against: peers.length, why: `${a === 1 ? "24 hours" : `${a} days`} after posting, against ${peers.length} posts on the same account` }; break;
      }
      if (!done && r.views != null && now - r.at > 14 * DAY) {
        const old = (x: ResultRow) => (now - x.at > 14 * DAY ? x.views : null), peers = near(r, old);
        if (peers.length >= ENOUGH) { const m = median(peers)!; done = { times: m > 0 ? r.views / m : null, normal: m, views: r.views, age: 0, against: peers.length, why: `total views, against ${peers.length} posts on the same account` }; }
      }
      out.set(r.id, done ?? { times: null, normal: null, views: r.views, age: null, against: 0, why: r.views == null ? "No numbers yet" : now - r.at < DAY ? "Less than a day old" : `Needs ${ENOUGH} posts of the same kind to compare with` });
    }
  }
  return out;
}

export type Dim = "hook" | "series" | "audience" | "kind" | "account" | "platform" | "length" | "day" | "time" | "who";
export const DIM_NAMES: Record<Dim, string> = { hook: "Hook", series: "Series", audience: "Audience", kind: "Format", account: "Account", platform: "Platform", length: "Length", day: "Day", time: "Time of day", who: "Responsible" };
export const LENGTHS = ["Under 15 s", "15 to 30 s", "30 to 60 s", "1 to 3 min", "3 to 8 min", "Over 8 min"] as const;
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const TIMES = ["Night (0 to 6)", "Morning (6 to 12)", "Afternoon (12 to 17)", "Evening (17 to 21)", "Late (21 to 24)"] as const;
const lengthOf = (s: number) => LENGTHS[s < 15 ? 0 : s < 30 ? 1 : s < 60 ? 2 : s < 180 ? 3 : s < 480 ? 4 : 5]!;
const timeOf = (h: number) => TIMES[h < 6 ? 0 : h < 12 ? 1 : h < 17 ? 2 : h < 21 ? 3 : 4]!;
/** Which group a post is in. null means nobody has said yet. */
export function valueOf(r: ResultRow, d: Dim, tz: string): string | null {
  switch (d) {
    case "hook": return r.hook; case "series": return r.series; case "audience": return r.audience; case "kind": return r.kind; case "account": return r.accountId; case "platform": return r.platform; case "who": return r.who;
    case "length": return r.seconds ? lengthOf(r.seconds) : null; case "day": return DAY_NAMES[weekday(dayOf(r.at, tz))]!; case "time": return timeOf(Number(clockOf(r.at, tz).slice(0, 2)));
  }
}

export type Verdict = "keep" | "fine" | "rethink" | "few" | "none";
export const VERDICT_NAMES: Record<Verdict, string> = { keep: "Keep doing", fine: "About normal", rethink: "Rethink", few: "Too few to say", none: "Not tried" };
export const FEW = 3, GOOD = 1.25, WEAK = 0.75;
export const verdictOf = (n: number, times: number | null): Verdict => (n === 0 ? "none" : n < FEW || times == null ? "few" : times >= GOOD ? "keep" : times <= WEAK ? "rethink" : "fine");
export interface Pile { key: string; n: number; scored: number; times: number | null; views: number; verdict: Verdict; best: string | null; rows: string[] }
function pile(key: string, rows: ResultRow[], sc: Map<string, Score>): Pile {
  const ts = rows.map((r) => [r.id, sc.get(r.id)?.times ?? null] as const).filter((x): x is readonly [string, number] => x[1] != null), times = median(ts.map((x) => x[1]));
  return { key, n: rows.length, scored: ts.length, times, views: rows.reduce((s, r) => s + (r.views ?? 0), 0), verdict: verdictOf(rows.length ? ts.length || 1 : 0, times), best: [...ts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null, rows: rows.map((r) => r.id) };
}
/** Posts sorted into piles by one thing, best first. `all` adds choices nobody has tried. */
export function piles(rows: ResultRow[], sc: Map<string, Score>, d: Dim, tz: string, all: string[] = []): Pile[] {
  const m = new Map<string, ResultRow[]>(all.map((k) => [k, []]));
  for (const r of rows) { const k = valueOf(r, d, tz); if (k != null) (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  return [...m].map(([k, rs]) => pile(k, rs, sc)).sort((a, b) => (b.times ?? -1) - (a.times ?? -1) || b.n - a.n || a.key.localeCompare(b.key));
}
export interface Grid { rows: string[]; cols: string[]; cell: Record<string, Pile> }
/** Two things against each other: where are the gaps. */
export function grid(rows: ResultRow[], sc: Map<string, Score>, a: Dim, b: Dim, tz: string, allA: string[], allB: string[]): Grid {
  const ra = [...allA], cb = [...allB], m = new Map<string, ResultRow[]>();
  for (const r of rows) { const x = valueOf(r, a, tz), y = valueOf(r, b, tz); if (x == null || y == null) continue; if (!ra.includes(x)) ra.push(x); if (!cb.includes(y)) cb.push(y); const k = `${x}|${y}`; (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  const cell: Record<string, Pile> = {}; for (const x of ra) for (const y of cb) cell[`${x}|${y}`] = pile(`${x}|${y}`, m.get(`${x}|${y}`) ?? [], sc);
  return { rows: ra, cols: cb, cell };
}

export interface Finding { verdict: Verdict; dim: Dim; key: string; n: number; times: number | null; best: string | null }
/** The short list at the top: what to keep doing, what to rethink, what nobody has tried. */
export function findings(rows: ResultRow[], sc: Map<string, Score>, tz: string, choices: Partial<Record<Dim, string[]>>): { keep: Finding[]; rethink: Finding[]; untried: Finding[] } {
  const all: Finding[] = [], dims: Dim[] = ["hook", "series", "audience", "kind", "length", "time"];
  for (const d of dims) { const ps = piles(rows, sc, d, tz, choices[d] ?? []); if (ps.filter((p) => p.n).length < 2 && d !== "hook") continue; for (const p of ps) all.push({ verdict: p.verdict, dim: d, key: p.key, n: p.scored || p.n, times: p.times, best: p.best }); }
  return { keep: all.filter((f) => f.verdict === "keep").sort((a, b) => b.times! - a.times!), rethink: all.filter((f) => f.verdict === "rethink").sort((a, b) => a.times! - b.times!), untried: all.filter((f) => f.verdict === "none") };
}

/** Share of people who did something, against views. */
export const rate = (n: number | null, of: number | null) => (n == null || !of ? null : n / of);
export const pct = (x: number | null | undefined, digits = 1) => (x == null ? "–" : `${(x * 100).toFixed(digits)}%`);
/** "2.4 times normal", "about normal", "half of normal" */
export function timesWord(t: number | null): string { return t == null ? "too early to say" : t >= 0.9 && t <= 1.1 ? "about normal" : t >= 10 ? `${Math.round(t)} times normal` : `${t.toFixed(1)} times normal`; }
export const timesShort = (t: number | null) => (t == null ? "–" : `${t >= 10 ? Math.round(t) : t.toFixed(1)}x`);
