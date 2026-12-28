/**
 * What the numbers say, in words. The Results page, "Copy a question for Claude" and `results.read` all use this file, so a person
 * and a Claude always hear the same thing. Pure. The sums themselves are in results.ts.
 */
import { KINDS, KIND_NAMES, PLATFORM, type Kind, type Platform } from "./lists";
import { byAccount, coin, DIM_NAMES, ENOUGH, FEW, findings, gained, gaps, grid, growth, mostViewed, only, pile, piles, spanOf, strength, sure, TRUST_NAMES, timesShort, timesWord, totals, untried, valueOf, within, type Acc, type AccLine, type Dim, type Finding, type Gaps, type Idea, type Look, type Pile, type ResultRow, type Score, type Seen, type Span, type Totals } from "./results";
import { addDays, ago, dayOf, niceDay } from "./time";
import type { DayStat, Numbers } from "./types";

/** Everything the page has. `accounts` includes ones put away, because their posts still count. */
export interface Given {
  name: string; tz: string; now: number; rows: ResultRow[]; days: DayStat[]; accounts: Acc[]; groups: { id: string; name: string }[]; people: { id: string; name: string }[];
  choices: { hook: string[]; series: string[]; audience: string[] };
  /** When something went out on a practice account. Those are pretend, so they are never counted, and whoever reads a report is told. */ practice?: number[];
}
export interface Reading {
  look: Look; span: Span;
  /** The posts these filters leave, at any time, and in these dates. */ ever: ResultRow[]; rows: ResultRow[];
  accounts: Acc[]; totals: Totals; keep: Finding[]; rethink: Finding[]; ideas: Idea[]; head: Headline; lines: AccLine[]; gaps: Gaps | null;
  followers: { n: number; /** Accounts that say, of all of them. */ of: number; all: number; before: number | null; /** The first reading, when it began inside these dates. */ since: string | null } | null;
  /** Posts nobody has said the video of. */ unsorted: number; /** Pretend posts in these dates, left out of everything above. */ practice: number;
}
export function read(g: Given, sc: Map<string, Score>, look: Look, span: Span): Reading {
  const ever = only(g.rows, look), rows = within(ever, span), before = span.before ? within(ever, span.before) : null, accounts = g.accounts.filter((a) => inLook(a, look)), found = findings(rows, sc, g.tz);
  // What has never been tried is about everything that ever went out, so the dates, the person, the length and the words don't count.
  const pool = only(g.rows, { ...look, q: null, length: null, who: null }), kinds = look.kind ? [look.kind as Kind] : KINDS.filter((k) => pool.some((r) => r.kind === k) || accounts.some((a) => a.target?.[k]));
  const ideas = untried(pool, found.keep, { hook: look.hook ? [] : g.choices.hook, series: look.series ? [] : g.choices.series, audience: look.audience ? [] : g.choices.audience }, g.tz, kinds, new Map(piles(pool, sc, "hook", g.tz).map((p) => [p.key, p.times])));
  const head = headline(g, sc, look, span, ever, rows, found);
  if ((head.state === "early" || head.state === "flat" || head.state === "none") && span.days != null) for (const days of [90, "all"] as const) {
    if (days === 90 && span.days >= 90) continue; const s = spanOf(days, g.now, g.tz), more = within(ever, s); if (more.length <= rows.length) continue;
    const h = headline(g, sc, look, s, ever, more, findings(more, sc, g.tz)); if (h.state === "found") { head.wider = { days, text: h.text }; break; }
  }
  const live = accounts.filter((a) => !a.archivedAt || rows.some((r) => r.accountId === a.id)), won = live.map((a) => { const d = g.days.filter((x) => x.accountId === a.id); return { now: gained(d, span.fromDay, span.toDay), was: span.before ? gained(d, span.before.fromDay, span.before.toDay) : null }; }), has = won.filter((w) => w.now);
  return {
    look, span, ever, rows, accounts: live, totals: totals(rows, before, sc, g.now, span.before?.shift ?? 0), keep: found.keep, rethink: found.rethink, ideas, head, lines: byAccount(live, ever, span, sc, g.days, look.kind, g.now), gaps: gaps(live, ever, span, g.tz, look.kind),
    followers: has.length ? { n: has.reduce((s, w) => s + w.now!.n, 0), of: has.length, all: live.length, before: has.every((w) => w.was && !w.was.since) ? has.reduce((s, w) => s + w.was!.n, 0) : null, since: has.map((w) => w.now!.since).filter((d): d is string => !!d).sort().at(-1) ?? null } : null,
    unsorted: rows.filter((r) => !r.videoId && !r.alone).length, practice: (g.practice ?? []).filter((at) => at >= span.from && at <= span.to).length,
  };
}
const inLook = (a: Acc, l: Look) => (!l.accounts || l.accounts.includes(a.id)) && (!l.platform || a.platform === l.platform || (l.platform === "facebook" && a.platform.startsWith("facebook")));

/** Made once: asking for it each time is slow, and a page writes hundreds of numbers. */
const THOUSANDS = new Intl.NumberFormat("en-GB");

/* ------------------------------------------------ names */
/** "24 of 27 posts", or "28 posts, goal 23" once it is past it: 28 of 23 reads like a mistake. */
export const goalSays = (n: number, want: number | null) => (!want ? posts(n) : n > want ? `${posts(n)}, goal ${want}` : `${n} of ${posts(want)}`);
/** Its name, and its platform when another account has the same name: "Knowitball" three times in one table says nothing. */
export function accountName(g: Pick<Given, "accounts">, id: string): string { const a = g.accounts.find((x) => x.id === id); return !a ? "An old account" : g.accounts.some((x) => x.id !== id && !x.archivedAt && x.platform !== a.platform && x.name.toLowerCase() === a.name.toLowerCase()) ? `${a.name} (${PLATFORM[a.platform].name})` : a.name; }
/** "TikTok" when there is only one account there, or the account's own name. */
export function place(g: Pick<Given, "accounts">, id: string): string { const a = g.accounts.find((x) => x.id === id); if (!a) return "an old account"; return !a.archivedAt && g.accounts.filter((x) => x.platform === a.platform && !x.archivedAt).length === 1 ? PLATFORM[a.platform].name : accountName(g, id); }
const personName = (g: Pick<Given, "people">, id: string) => g.people.find((p) => p.id === id)?.name ?? "Someone";
/** A value the way a person says it: "u_harry" is Harry, "short" is Short. */
export function valueName(g: Pick<Given, "accounts" | "people">, d: Dim, key: string): string { return d === "account" ? accountName(g, key) : d === "who" ? personName(g, key) : d === "kind" ? (KIND_NAMES[key as Kind] ?? key) : d === "platform" ? (PLATFORM[key as Platform]?.name ?? key) : key; }
const MANY: Record<Kind, string> = { short: "Shorts", long: "long videos", static: "statics" }, first = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "30 to 60 s" in a sentence: 30 to 60 seconds. */
const lengthSays = (k: string) => k.replace(/ s$/, " seconds").replace(/ min$/, " minutes");
/** A group of posts as the start of a sentence, and whether it takes "do" or "does". */
function thing(g: Pick<Given, "accounts" | "people">, d: Dim, key: string): [string, boolean] {
  const range = /^(.+) \((.+)\)$/.exec(key);
  switch (d) {
    case "hook": return [`${key.replace(/\s*hooks?$/i, "") || key} hooks`, true]; case "series": return [key, /[^usi]s$/i.test(key)]; case "audience": return [`Videos for ${key}`, true]; case "kind": return [cap(MANY[key as Kind] ?? key), true];
    case "length": return [`Videos ${/^\d/.test(key) ? `of ${lengthSays(key)}` : first(lengthSays(key))}`, true]; case "day": return [`${key} posts`, true]; case "time": return [range ? `${range[1]} posts (${range[2]})` : `${key} posts`, true];
    case "who": return [`${personName(g, key)}'s videos`, true]; case "account": return [accountName(g, key), false]; case "platform": return [PLATFORM[key as Platform]?.name ?? key, false];
  }
}
const inOn = (g: Pick<Given, "accounts">, w: { dim: Dim; key: string }) => (w.dim === "account" ? ` on ${place(g, w.key)}` : w.dim === "kind" ? ` in ${MANY[w.key as Kind] ?? w.key}` : ` (${w.key})`);
/** "Question hooks on TikTok" */
export const says = (g: Pick<Given, "accounts" | "people">, f: Pick<Finding, "dim" | "key" | "with">) => thing(g, f.dim, f.key)[0] + (f.with ? inOn(g, f.with) : "");
/** "Versus hooks in long videos" */
export function ideaSays(i: Idea): string {
  const t = i.hook ? `${i.hook.replace(/\s*hooks?$/i, "")} hooks` : i.series ? i.series : `Videos for ${i.audience}`; return i.kind ? `${t} in ${MANY[i.kind]}` : t;
}
const does = (many: boolean, t: number | null) => (t != null && t > 1.1) || (t != null && t >= 0.45 && t < 0.55) ? `${many ? "do" : "does"} ${timesWord(t)}` : `${many ? "are" : "is"} ${timesWord(t)}`;
export const posts = (n: number) => `${THOUSANDS.format(n)} post${n === 1 ? "" : "s"}`;
/** "15 posts of 4 videos": the same video on four accounts is one proof, not four. */
export const proof = (p: Pick<Pile, "n" | "scored" | "videos">) => (p.videos && p.videos < p.scored ? `${posts(p.n)} of ${p.videos} video${p.videos === 1 ? "" : "s"}` : posts(p.n));
/** "a Short", "a long video": one of them, after "usual". */
export const ONE: Record<Kind, string> = { short: "Short", long: "long video", static: "static" };
/** "a day", "8 days", "3 months" */
export const ageSays = (d: number) => (d < 1.5 ? "a day" : d < 59.5 ? `${Math.round(d)} days` : d < 700 ? `${Math.round(d / 30.4)} months` : `${Math.round(d / 365)} years`);
/** What an "x" is made of: "2,249 views after 8 days. The usual Short here had 9,964 by then (20 posts)." Or why there is none. */
export function scoreSays(s: Score, kind?: Kind): string {
  if (s.times == null || s.views == null) return s.why; const one = `The usual ${kind ? ONE[kind] : "post"} here`, n = `(${posts(s.against)})`;
  return s.age ? `${full(s.views)} views after ${ageSays(s.age)}. ${one} had ${full(s.normal!)} by then ${n}.` : `${full(s.views)} views in all. ${one} has ${full(s.normal!)} ${n}.`;
}
/** A post can grow a lot after the last age it can be compared at. Then the "x" and the newest number would read like a mistake side by side, so this goes between them: "2,249 after 8 days". null when they are the same number, or nearly. */
export const earlier = (s: Score | null | undefined, views: number | null): string | null => (s?.times == null || !s.age || s.views == null || views == null || Math.abs(views - s.views) <= s.views / 10 ? null : `${full(s.views)} after ${ageSays(s.age)}`);
/** "7 of 9 beat normal". Beside a count of posts, `whole` says why the two differ: "7 of the 9 that can be compared beat normal". */
export function beat(p: Pick<Pile, "beat" | "scored" | "n">, whole = false): string {
  const some = whole && p.scored < p.n, did = p.beat === p.scored;
  if (p.scored === 1) return `${some ? "the only one that can be compared" : "it"} ${did ? "beat" : "did not beat"} normal`;
  return `${did ? "all" : p.beat || "none"}${did ? "" : some ? " of the" : " of"} ${p.scored}${some ? " that can be compared" : ""} beat normal`;
}

/* ------------------------------------------------ dates and filters */
/** "1 to 7 Dec", "28 Nov to 7 Dec". With the year when it isn't this one. */
export function fromTo(a: string, b: string, today: string): string {
  const [, m1, d1] = a.split("-"), [, m2] = b.split("-"), tail = (d: string) => niceDay(d, today).slice(4), far = a.slice(0, 4) !== b.slice(0, 4);
  return a === b ? niceDay(a, today) : `${m1 === m2 && !far ? Number(d1) : `${tail(a)}${far && !/\d{4}$/.test(tail(a)) ? ` ${a.slice(0, 4)}` : ""}`} to ${tail(b)}${far && !/\d{4}$/.test(tail(b)) ? ` ${b.slice(0, 4)}` : ""}`;
}
/** Days next to each other said together: "3 Dec", "21 to 27 Dec". */
export function runs(days: string[], today: string): string[] {
  const out: [string, string][] = []; for (const d of days) { const l = out.at(-1); if (l && addDays(l[1], 1) === d) l[1] = d; else out.push([d, d]); }
  return out.map(([a, b]) => (a === b ? niceDay(a, today).slice(4) : fromTo(a, b, today)));
}
/** "the last 28 days", "1 to 7 Dec", "all time" */
export function spanSays(s: Span, today: string): string { return s.days == null || !s.fromDay ? (s.toDay === today ? "all time" : `everything up to ${niceDay(s.toDay, today)}`) : s.toDay !== today ? fromTo(s.fromDay, s.toDay, today) : s.days === 1 ? "today" : `the last ${s.days} days`; }
/** The same after "went out" or "5 posts": "in the last 28 days", "from 1 to 7 Dec", "today", "so far". */
export function during(s: Span, today: string): string { const w = spanSays(s, today); return w === "all time" ? "so far" : !s.fromDay ? w.replace("everything ", "") : s.toDay === today ? (s.days === 1 ? w : `in ${w}`) : s.fromDay === s.toDay ? `on ${w}` : `from ${w}`; }
/** The filters in words. Empty when everything is in view. */
export function lookSays(g: Pick<Given, "accounts" | "groups" | "people">, l: Look): string[] {
  const out: string[] = [], ids = l.accounts;
  if (ids) { const live = g.accounts.filter((a) => !a.archivedAt && a.platform !== "practice"), group = g.groups.find((x) => { const of = live.filter((a) => a.groupId === x.id); return of.length > 0 && of.length === ids.length && of.every((a) => ids.includes(a.id)); }); out.push(group ? `the ${group.name} accounts` : ids.length ? listOf(ids.map((i) => accountName(g, i)), 4) : "no accounts"); }
  if (l.platform) out.push(PLATFORM[l.platform as Platform]?.name ?? cap(l.platform)); if (l.kind) out.push(MANY[l.kind as Kind] ?? l.kind); if (l.hook) out.push(`${l.hook} hooks`); if (l.series) out.push(`the series ${l.series}`); if (l.audience) out.push(`for ${l.audience}`); if (l.who) out.push(`by ${personName(g, l.who)}`); if (l.length) out.push(first(lengthSays(l.length))); if (l.q?.trim()) out.push(`"${l.q.trim()}" in the title`);
  return out;
}
/** "a, b and c", or "a, b and 3 more" */
export const listOf = (xs: string[], max = 99) => { const s = xs.length > max ? [...xs.slice(0, max - 1), `${xs.length - max + 1} more`] : xs; return s.length < 2 ? (s[0] ?? "") : `${s.slice(0, -1).join(", ")} and ${s.at(-1)}`; };

/* ------------------------------------------------ the finding at the top of the page */
export interface Headline {
  text: string; /** One line of proof, or what is missing. */ note: string;
  /** found: a finding with posts behind it. early: not enough posts. flat: enough posts, but nothing that luck would not do. sort: posts need their video first. none: no posts in view. */
  state: "found" | "early" | "flat" | "sort" | "none"; /** The posts behind it. */ rows: string[]; finding: Finding | null;
  /** Nothing to say about these dates, but there is about more of them. */ wider?: { days: 90 | "all"; text: string };
}
/** The filters as the subject of a sentence: "Question hooks in Shorts on TikTok". null when only accounts, formats or dates are picked. */
function asked(g: Given, l: Look): [string, boolean] | null {
  const dims = (["hook", "series", "audience", "length", "who"] as const).filter((d) => l[d]), q = l.q?.trim(); if (!dims.length && !q) return null;
  const lead = dims[0], [text, many] = lead ? thing(g, lead, l[lead]!) : [`Posts with "${q}" in the title`, true];
  const rest = dims.slice(1).map((d) => (d === "series" ? ` in ${l[d]}` : d === "audience" ? ` for ${l[d]}` : d === "who" ? ` by ${personName(g, l[d]!)}` : ` ${/^\d/.test(l[d]!) ? `of ${lengthSays(l[d]!)}` : first(lengthSays(l[d]!))}`));
  const on = l.accounts?.length === 1 ? ` on ${place(g, l.accounts[0]!)}` : l.platform ? ` on ${PLATFORM[l.platform as Platform]?.name ?? cap(l.platform)}` : "";
  return [`${text}${rest.join("")}${lead && q ? ` with "${q}" in the title` : ""}${l.kind ? ` in ${MANY[l.kind as Kind] ?? l.kind}` : ""}${on}`, many || rest.length > 0];
}
function headline(g: Given, sc: Map<string, Score>, look: Look, span: Span, ever: ResultRow[], rows: ResultRow[], found: ReturnType<typeof findings>): Headline {
  const today = dayOf(g.now, g.tz), when = spanSays(span, today), dur = during(span, today), ids = rows.map((r) => r.id), all = pile("", rows, sc), base = { rows: ids, finding: null }, last = ever.reduce((m, r) => Math.max(m, r.at), 0);
  if (!rows.length) return { ...base, state: "none", text: !g.rows.length ? "No posts yet" : !ever.length ? "No posts match these filters" : `Nothing like this went out ${dur}`, note: last ? `The last one was ${niceDay(dayOf(last, g.tz), today)}.` : g.rows.length ? "Take one off, or clear them all." : "Numbers appear here after the first post." };
  const why = () => { const m = new Map<string, number>(); for (const r of rows) { const w = sc.get(r.id)?.why; if (w && sc.get(r.id)!.times == null) m.set(w, (m.get(w) ?? 0) + 1); } return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No numbers yet"; };
  const early = (n: number, of = ""): Headline => ({ ...base, state: "early", text: `Too early to say${of}: ${posts(n)}, it takes ${ENOUGH}`, note: n < rows.length ? `${posts(rows.length)} ${dur}, ${rows.length - n} of them can't be compared yet. ${why()}.` : `${cap(when)}. Pick more days, or look again after the next few posts.` });
  if (all.views == null) { const hand = [...new Set(rows.map((r) => r.accountId))].filter((id) => g.accounts.find((a) => a.id === id)?.how === "hand"); return { ...base, state: "early", text: "No numbers yet", note: `${posts(rows.length)} ${dur}${hand.length ? `. The numbers on ${listOf(hand.map((id) => accountName(g, id)), 2)} are typed in by hand` : ", not read yet"}.` }; }
  if (!all.scored) return { ...base, state: "early", text: `Too early to say: ${posts(rows.length)} so far`, note: why().startsWith("Needs ") ? `It takes ${ENOUGH + 1} posts of the same format on the same account to compare them.` : `${why()}.` };
  const ask = asked(g, look); if (ask) return all.scored < ENOUGH ? early(all.scored) : { ...base, state: "found", text: `${ask[0]} ${does(ask[1], all.times)}`, note: `${proof(all)} ${dur}, ${beat(all, true)}.${all.times! > 1.1 || all.times! < 0.9 ? (all.videos < FEW ? ` Only ${all.videos} different video${all.videos === 1 ? "" : "s"}, so it could be luck.` : coin(rows, sc) > 35 ? " That could still be luck." : "") : ""}` };
  // What works is better news than what doesn't, so a weak spot has to be a good deal stronger to take the top line.
  const worth = (f: Finding) => (f.trust === "clear" ? 100 : 0) + strength(f) * (f.verdict === "keep" ? 1.5 : 1), best = [...found.keep, ...found.rethink].filter(sure).sort((a, b) => worth(b) - worth(a))[0];
  if (best) { const [, many] = thing(g, best.dim, best.key); return { state: "found", rows: best.rows, finding: best, text: `${says(g, best)} ${does(many, best.times)}`, note: `${proof(best)} ${dur}, ${beat(best, true)}.${best.trust === "likely" ? " Likely, not certain yet." : ""}` }; }
  const said = rows.filter((r) => r.hook || r.series || r.audience).length; if (said < rows.length / 2) return { ...base, state: "sort", text: "Say what each post is, and this page can say what works", note: said ? `${rows.length - said} of ${posts(rows.length)} have no hook, series or audience yet.` : `${rows.length === 1 ? "The one post here" : `None of the ${posts(rows.length)}`} has ${rows.length === 1 ? "no" : "a"} hook, series or audience yet.` };
  if (all.scored < ENOUGH) return early(all.scored);
  const m = found.most; if (!m || m.scored < ENOUGH) return { ...base, state: "early", text: m ? `Too early to say: ${says(g, m)} ${thing(g, m.dim, m.key)[1] ? "have" : "has"} ${posts(m.scored)}, it takes ${ENOUGH}` : `Too early to say: ${posts(all.scored)} so far`, note: `${cap(when)}, ${posts(rows.length)}. No hook, series or audience has more.` };
  const lead = [...found.keep, ...found.rethink].filter((f) => f.scored >= ENOUGH).sort((a, b) => a.luck - b.luck)[0];
  return { ...base, state: "flat", text: "Nothing is clear yet", note: lead ? `Closest: ${first(says(g, lead)).replace(/^(\S+ hooks)/, (w) => cap(w))}, ${timesWord(lead.times)} on ${proof(lead)}. That could still be luck.` : `${posts(rows.length)} ${dur}, and every hook, series and audience is close to normal.`, rows: lead?.rows ?? ids, finding: lead ?? null };
}

/* ------------------------------------------------ why a number is missing */
type Num = keyof Numbers;
export const NUMBER_NAMES: Record<Num, string> = { views: "Views", likes: "Likes", comments: "Comments", shares: "Shares", saves: "Saves", reach: "People reached", follows: "Followers won", avgPct: "Watched", avgSeconds: "Average watch", minutes: "Time watched", impressions: "Times shown", clickRate: "Clicked when shown", skipRate: "Left in the first 3 seconds" };
/** What each platform never says, from docs/providers-youtube-meta.md and docs/providers-zernio.md. */
const NEVER: Partial<Record<Platform, readonly Num[]>> = {
  youtube: ["reach", "skipRate"], instagram: ["avgPct", "minutes", "impressions", "clickRate"], facebook_page: ["saves", "skipRate", "clickRate"], tiktok: ["impressions", "clickRate", "skipRate"], x: ["follows", "avgPct", "avgSeconds", "minutes", "reach", "clickRate", "skipRate"],
};
/** One short reason for the dash. Never a 0 that nobody measured. */
export function whyNone(field: Num, r: Pick<ResultRow, "platform" | "at" | "kind" | "numbersAt">, how: string | undefined, now: number): string {
  const p = PLATFORM[r.platform]?.name ?? "This site"; if (r.kind === "static" && (field === "avgPct" || field === "avgSeconds" || field === "minutes" || field === "skipRate")) return "A picture has no watch time";
  if (how === "hand" || r.platform === "other" || r.platform === "facebook_profile") return field === "avgPct" || field === "avgSeconds" || field === "minutes" || field === "skipRate" || field === "impressions" || field === "clickRate" ? "Not asked for on accounts typed in by hand" : "Typed in by hand, and nobody has yet";
  if (NEVER[r.platform]?.includes(field)) return `${p} doesn't say`; if (r.numbersAt == null) return "Not read yet";
  return now - r.at < 3 * 86_400_000 && field !== "views" && field !== "likes" && field !== "comments" ? `${p} says this after 2 or 3 days` : `${p} hasn't said`;
}

/** What stands down the side of the table until somebody chooses: the hook once half of the posts say theirs, else what most of them do say. */
export function sideFor(rows: readonly ResultRow[]): Dim {
  const say = (["hook", "series", "audience"] as const).map((d) => ({ d, n: rows.filter((r) => r[d]).length })), most = say.reduce((a, b) => (b.n > a.n ? b : a));
  return !rows.length || say[0]!.n * 2 >= rows.length ? "hook" : most.n > 2 ? most.d : "time";
}
/** Both sides, the chosen ones first. */
export const sidesOf = (rows: readonly ResultRow[], a?: Dim | null, b?: Dim | null): [Dim, Dim] => { const x = a ?? (b && b === sideFor(rows) ? "kind" : sideFor(rows)), y = b ?? "kind"; return [x, y === x ? (x === "kind" ? sideFor(rows) : "kind") : y]; };

/* ------------------------------------------------ the short text for a Claude */
/** Titles and names come from outside, so they are kept to one line and can't pretend to be part of the report. */
const clean = (s: string, max: number) => { const t = s.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").replace(/"/g, "'").replace(/\s+/g, " ").trim(); return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t; };
const full = (n: number) => THOUSANDS.format(Math.round(n)), signed = (n: number) => `${n >= 0 ? "+" : "-"}${full(Math.abs(n))}`, better = (t: number) => (Math.abs(t - 1) < 0.03 ? "about the same as" : t > 1 ? `${Math.round((t - 1) * 100)}% better than` : `${Math.round((1 - t) * 100)}% worse than`);
export const MOST = 5900;
/** How much of it to say: everything, the finding with only the table that was asked for, or the five lines that matter. */
export type Say = "all" | "table" | "short";
/** Everything on the page in a few thousand letters: exact numbers, no sums left to do. Lists get shorter before it goes over. */
export function summary(g: Given, sc: Map<string, Score>, r: Reading, sides: [Dim, Dim] = ["hook", "kind"], say: Say = "all"): string {
  if (say === "short") return brief(g, sc, r); for (let cut = 0; cut < 7; cut++) { const s = write(g, sc, r, sides, cut, say === "table"); if (s.length <= MOST) return s; }
  return `${write(g, sc, r, sides, 6, say === "table").slice(0, MOST - 40).replace(/\n[^\n]*$/, "")}\nThe rest is left out to keep this short.`;
}
/** "Just the numbers that matter": what stands out, the totals, what to keep and rethink, the series, the best and the weakest post, the empty days: a line each. Then the posts themselves. */
function brief(g: Given, sc: Map<string, Score>, r: Reading): string {
  // What could be luck is noise in five lines. The whole report has it.
  const today = dayOf(g.now, g.tz), t = r.totals, solid = (fs: Finding[]) => fs.filter((f) => f.trust !== "luck").slice(0, 2), some = (fs: Finding[]) => solid(fs).map((f) => `${clean(says(g, f), 60)} (${timesShort(f.times)})`).join(" and "), keep = some(r.keep), rethink = some(r.rethink), series = piles(r.rows, sc, "series", g.tz).filter((p) => p.times != null);
  const head = headSays(r), first = `${clean(g.name, 60)}, ${spanSays(r.span, today)}: ${clean(head.text, 200)}.${widerSays(r.head)}`; if (!r.rows.length) return first;
  const sorted = r.rows.flatMap((x) => { const s = sc.get(x.id); return s?.times == null ? [] : [{ x, s }]; }).sort((p, q) => q.s.times! - p.s.times!), best = sorted[0], worst = sorted.length > 1 ? sorted.at(-1) : undefined, post = ({ x, s }: (typeof sorted)[number]) => `${x.code ? `${x.kind} ${x.code} ` : ""}"${clean(x.title, 45)}" on ${clean(place(g, x.accountId), 40)}, ${timesShort(s.times)} normal${x.views == null ? "" : `, ${full(x.views)} views`}`, e = r.gaps?.empty ?? [], days = runs(e, today), most = mostViewed(r.rows)[0];
  return [first, `Totals: ${posts(t.posts)}, ${t.views == null ? "no views known yet" : `${full(t.views)} views so far`}${t.before ? ` (the time before: ${posts(t.before.posts)}${t.before.views != null ? `, ${full(t.before.views)} views at the same age${stands(t.before)}` : ""})` : ""}. A typical post: ${t.times == null ? "can't be compared yet" : `${timesShort(t.times)} normal`}.${r.followers ? ` Followers ${signed(r.followers.n)}${counted(r, today)}.` : ""}`,
    (keep || rethink) && [keep && `Keep doing: ${keep}.`, rethink && `Rethink: ${rethink}.`].filter(Boolean).join(" "), series.length > 0 && `By series, against normal: ${series.slice(0, 4).map((p) => `${clean(p.key, 40)} ${timesShort(p.times)} (${p.n})`).join(", ")}${series.length > 4 ? ` and ${series.length - 4} more` : ""}.`,
    (most || best) && [most && most.on > 1 && `Most viewed over all accounts: ${seenSays(g, most, 45)}.`, best && `Best against normal: ${post(best)}.`, best && worst && `Weakest: ${post(worst)}.`].filter(Boolean).join(" "),
    r.gaps && r.gaps.of > 0 && `Days with nothing out${r.span.toDay === today ? ", without today" : ""}: ${e.length ? `${e.length} of ${r.gaps.of} (${days.length > 4 ? "the last ones " : ""}${listOf(days.slice(-4))})` : "none"}.${r.practice ? ` ${PRETEND}` : ""}`, ...listed(g, r, 5, 60)].filter(Boolean).join("\n");
}
/** The finding for somebody in a chat. "Say what each post is" is a job for whoever has the page open and no finding, so a chat hears why nothing can be said instead. */
function headSays(r: Reading): { text: string; note: string } {
  if (r.head.state !== "sort") return r.head; const n = r.rows.length, bare = r.rows.filter((x) => !x.hook && !x.series && !x.audience).length;
  return { text: `${n === 1 ? "The one post here has no" : bare === n ? `None of the ${posts(n)} has a` : `${bare} of ${posts(n)} have no`} hook, series or audience yet, so kinds of videos can't be compared`, note: "" };
}
const widerSays = (h: Headline) => (h.wider ? ` ${h.wider.days === "all" ? "Over all time" : `Over the last ${h.wider.days} days`}: ${first(clean(h.wider.text, 200))}.` : "");
/** Followers that were not counted from the first day on say since when, or two answers about the same weeks look like a mistake. */
const counted = (r: Reading, today: string) => (r.followers?.since ? `, counted since ${niceDay(r.followers.since, today).slice(4)}` : "");
/** The posts themselves, most views first. Always there, also when it is too early to say what works: "how did this week go" is about them. */
function listed(g: Given, r: Reading, most: number, title: number): string[] {
  const today = dayOf(g.now, g.tz), all = [...r.rows].sort((a, b) => (b.views ?? -1) - (a.views ?? -1) || b.at - a.at), show = all.slice(0, most);
  return ["Posts, most views first:", ...show.map((x) => `- ${x.views == null ? "no numbers yet" : `${full(x.views)} views`}: ${x.kind} ${x.code ? `${x.code} ` : ""}"${clean(x.title, title)}"${x.code ? "" : ` (${x.id})`}, ${clean(place(g, x.accountId), 40)}, ${niceDay(dayOf(x.at, g.tz), today)}`), ...(all.length > show.length ? [`- and ${all.length - show.length} more`] : [])];
}
const PRETEND = "Posts on the practice account are pretend, so they are not counted.";
/** The posts before are counted at the same age as the ones now. Asked about on their own they say more, and without this the two numbers look like a mistake. */
const stands = (b: NonNullable<Totals["before"]>) => (b.now != null && b.now !== b.views ? `; today they stand at ${full(b.now)}` : "");
const seenSays = (g: Given, s: Seen, most: number) => `${s.row.code ? `${s.row.kind} ${s.row.code} ` : ""}"${clean(s.row.title, most)}", ${full(s.views)} views ${s.on > 1 ? `on ${s.on} accounts` : `on ${clean(place(g, s.row.accountId), 40)}`}`;
/** One platform or account in numbers that can be added up. They stand beside the x, because the x can't say which one is bigger. */
function bulk(g: Given, r: Reading, d: "platform" | "account", key: string): string {
  const same = (accountId: string, platform: string) => (d === "account" ? accountId : platform) === key, rows = r.rows.filter((x) => same(x.accountId, x.platform)), was = r.span.before ? within(r.ever, r.span.before).filter((x) => same(x.accountId, x.platform)) : [], some = rows.filter((x) => x.views != null), up = growth(rows, was)?.times;
  const won = r.lines.filter((l) => l.followers && r.accounts.some((a) => a.id === l.id && same(a.id, a.platform))); return [posts(rows.length), some.length ? `${full(some.reduce((s, x) => s + x.views!, 0))} views` : "no views known", won.length > 0 && `followers ${signed(won.reduce((s, l) => s + l.followers!.n, 0))}`, up != null && `${better(up)} before`].filter(Boolean).join(", ");
}
function write(g: Given, sc: Map<string, Score>, r: Reading, [a, b]: [Dim, Dim], cut: number, tableOnly = false): string {
  const at = (...xs: number[]) => xs[Math.min(cut, xs.length - 1)]!, today = dayOf(g.now, g.tz), when = spanSays(r.span, today), before = r.span.before ? (r.span.toDay === today ? `the ${r.span.days} days before` : `the time before`) : "", t = r.totals, out: string[] = [], look = lookSays(g, r.look), head = headSays(r), name = (s: string) => clean(s, at(60, 50, 40, 30));
  const dates = r.span.fromDay && when.startsWith("the last") ? ` (${fromTo(r.span.fromDay, r.span.toDay, "0000")})` : "";
  out.push(`${name(g.name)} results, ${when}${dates}.${look.length ? ` Only ${look.map((x) => clean(x, 80)).join(", ")}.` : ""}`, ...(t.scored ? [`"x" means times normal: a post against the usual post of the same format on the same account at the same age. 1.0x is normal. "None of 14" counts the posts that can be compared. "Could be luck": random shuffles of the same results often look this strong.`] : []), `Finding: ${clean(head.text, 200)}.${head.note ? ` ${clean(head.note, 200)}` : ""}${widerSays(r.head)}`);
  const posted = () => out.push(...listed(g, r, at(10, 10, 8, 6, 5, 4, 3), at(70, 60, 45, 35, 30)));
  if (!r.rows.length) return out.join("\n"); if (tableOnly) { if (!table()) posted(); return out.join("\n"); }
  out.push(`Totals: ${posts(t.posts)}${t.before ? ` (${full(t.before.posts)} in ${before})` : ""}. ${t.views == null ? "No views known yet" : `${full(t.views)} views so far${t.before?.views != null ? ` (${before}, counted at the same age: ${full(t.before.views)}${stands(t.before)})` : ""}`}. Typical post ${t.times == null ? "can't be compared yet" : timesShort(t.times)}${t.before?.growth != null ? `, ${better(t.before.growth)} in ${before}` : ""}. Followers ${r.followers ? `${signed(r.followers.n)}${r.followers.before != null ? ` (${signed(r.followers.before)} before)` : ""}${counted(r, today)}${r.followers.of < r.followers.all ? `, on ${r.followers.of} of ${r.followers.all} accounts` : ""}` : "not known"}.`); posted();
  const line = (f: Finding) => `- ${clean(says(g, f), 90)}: ${timesShort(f.times)}, ${proof(f)}, ${beat(f)} (${first(TRUST_NAMES[f.trust])})`, few = at(6, 5, 4, 3, 2, 1);
  // The sure ones come first. Of the ones that could be luck two are enough: a chat pays for every line.
  const list = (title: string, xs: Finding[], none: string) => { const solid = xs.filter((f) => f.trust !== "luck").slice(0, few), show = [...solid, ...xs.filter((f) => f.trust === "luck").slice(0, Math.min(2, few - solid.length))], left = xs.filter((f) => !show.includes(f)); out.push(xs.length ? `${title}:` : `${title}: ${none}`, ...show.map(line)); if (left.length) out.push(`- and ${left.length} more${left.every((f) => f.trust === "luck") ? " that could be luck" : ""}`); };
  if (r.keep.length + r.rethink.length) { list("Keep doing", r.keep, "nothing sure yet"); list("Rethink", r.rethink, "nothing stands out as weak"); } else if (t.scored) out.push("Keep doing, or rethink: nothing sure yet"); const news = r.ideas.slice(0, few - 1 || 1).map((i) => `- ${clean(ideaSays(i), 90)}${i.from ? ` (${timesShort(i.from.times)} in ${listOf([...new Set(r.ever.filter((x) => i.from!.rows.includes(x.id)).map((x) => MANY[x.kind]))])})` : ""}`); if (news.length) out.push("Never tried:", ...news); if (r.ideas.length > news.length) out.push(`- and ${r.ideas.length - news.length} more`);
  if (t.scored) table();
  /** False when there was nothing to put in it. Then it says why. */
  function table(): boolean {
    const gr = grid(r.rows, sc, a, b, g.tz, choicesFor(g, a, r), choicesFor(g, b, r), r.ever), rows = gr.rows.filter((x) => gr.across[x]!.n || r.ever.length).slice(0, at(12, 10, 8, 6, 4, 3)), cols = gr.cols.slice(0, at(7, 6, 5, 4, 3));
    const own = a === "platform" || a === "account" ? a : null, some = rows.filter((x) => gr.across[x]!.n), none = r.rows.filter((x) => valueOf(x, a, g.tz) == null).length;
    if (!some.length) { if (tableOnly) out.push(`Nothing to compare by ${DIM_NAMES[a].toLowerCase()} yet: ${r.rows.length === 1 ? "the one post here has none" : `none of the ${posts(r.rows.length)} has one`}.`); return false; }
    // Nobody has said the other side of any post. Then the one side alone still says something.
    if (!cols.length) { out.push(`${DIM_NAMES[a]} (times normal, posts):`, ...(own ? ["The x is against each account's own normal, so it doesn't say which one is bigger."] : []), ...some.map((x) => { const p = gr.across[x]!, t = p.times == null ? "too early" : timesShort(p.times); return `- ${clean(valueName(g, a, x), 40)}: ${t}${own ? `, ${bulk(g, r, own, x)}` : ` (${p.n})${p.views == null ? "" : `, ${full(p.views)} views`}`}`; }), ...(none ? [`- ${unsetSays(none, a, a)}`] : [])); return true; }
    if (rows.length && cols.length) { out.push(`${DIM_NAMES[a]} by ${DIM_NAMES[b].toLowerCase()} (times normal, posts):`); if (own || b === "platform" || b === "account") out.push("The x is against each account's own normal, so it doesn't say which one is bigger."); for (const x of rows) out.push(`- ${clean(valueName(g, a, x), 40)}: ${own ? `${gr.across[x]!.times == null ? "" : `${timesShort(gr.across[x]!.times)}, `}${bulk(g, r, own, x)}; ` : ""}${cols.map((y) => { const p = gr.cell[`${x}|${y}`]!, l = gr.last[`${x}|${y}`]; return `${clean(valueName(g, b, y), 30)} ${p.n ? `${p.times == null ? "too early" : timesShort(p.times)} (${p.n})` : l ? `none since ${niceDay(dayOf(l, g.tz), today).slice(4)}` : "never"}`; }).join(", ")}`); if (gr.unset) out.push(`- ${unsetSays(gr.unset, a, b)}`); } return true;
  }
  if (r.lines.length > 0) { out.push("Accounts:"); for (const l of r.lines.slice(0, at(12, 10, 8, 6, 5, 4))) { const c = r.accounts.find((x) => x.id === l.id)!; out.push(`- ${name(c.name)} (${PLATFORM[c.platform].name}): ${posts(l.posts)}${l.want ? `, goal ${l.want}` : ""}${l.views != null ? `, ${full(l.views)} views` : ""}${l.typical ? `; usual post ${full(l.typical.views)} views ${l.typical.age ? `after ${l.typical.age === 1 ? "a day" : `${l.typical.age} days`}` : "so far"}` : "; no views known"}${l.growth != null ? `, ${better(l.growth)} before` : ""}${l.followers ? `; ${full(l.followers.now)} followers (${signed(l.followers.n)})` : ""}; ${c.how === "hand" ? "numbers typed in" : c.syncedAt ? `read ${ago(c.syncedAt, g.now)}` : "never read"}`); } if (r.lines.length > at(12, 10, 8, 6, 5, 4)) out.push(`- and ${r.lines.length - at(12, 10, 8, 6, 5, 4)} more`); }
  const sorted = r.rows.flatMap((x) => { const s = sc.get(x.id); return s?.times == null ? [] : [{ x, s }]; }).sort((p, q) => q.s.times! - p.s.times!), n = at(5, 5, 4, 3, 2, 1), best = sorted.slice(0, n), worst = sorted.slice(best.length).slice(-Math.min(n, 4)).reverse();
  const post = ({ x, s }: (typeof sorted)[number]) => { const then = earlier(s, x.views); return `- ${timesShort(s.times)}, ${x.views == null ? "views unknown" : then ? `${then.replace(" after", " views after")}, ${full(x.views)} now` : `${full(x.views)} views`}: ${x.code ? `${x.kind} ${x.code} ` : ""}"${clean(x.title, at(70, 60, 45, 35, 30))}"${x.hook ? `, ${clean(x.hook, 30)} hook` : ""}, ${name(place(g, x.accountId))}, ${niceDay(dayOf(x.at, g.tz), today)}${x.link && cut < 4 ? `, ${clean(x.link, 120)}` : ""}`; };
  const seen = mostViewed(r.rows), top = seen.some((x) => x.on > 1) ? seen.slice(0, n) : []; if (top.length) out.push("Most viewed videos, all accounts added up:", ...top.map((x) => `- ${seenSays(g, x, at(70, 60, 45, 35, 30))}, ${x.on > 1 ? "first out " : ""}${niceDay(dayOf(x.row.at, g.tz), today)}`));
  if (best.length) out.push("Best posts, against normal:", ...best.map(post)); if (worst.length) out.push("Weakest posts:", ...worst.map(post));
  if (r.gaps) { const e = r.gaps.empty, all = runs(e, today), days = all.slice(-at(8, 6, 4, 3)); out.push(`Gaps: ${e.length ? `nothing went out on ${e.length} of ${r.gaps.of} days${r.span.toDay === today ? " before today" : ""} (${all.length > days.length ? "the last ones: " : ""}${listOf(days)})` : r.gaps.of ? `something went out on every one of ${r.gaps.of} days` : "the first day isn't over yet"}.${r.gaps.lines.length > 1 ? ` Days with nothing by account: ${r.gaps.lines.slice(0, at(12, 10, 8, 6, 5, 4)).map((l) => `${name(place(g, l.id))} ${l.empty} of ${l.of}`).join(", ")}.` : ""}`); }
  const miss = missing(g, sc, r); if (miss.length) out.push(`Missing: ${miss.join(" ")}`);
  return out.join("\n");
}
/** The choices to show as empty rows or columns. Only once most posts say what they are, or "never" would not be true. */
export function choicesFor(g: Given, d: Dim, r: Reading): string[] {
  if (d === "kind") return r.look.kind ? [r.look.kind] : KINDS.filter((k) => r.ever.some((x) => x.kind === k)); if (d !== "hook" && d !== "series" && d !== "audience") return [];
  if (r.look[d]) return [r.look[d]!]; const known = r.ever.filter((x) => valueOf(x, d, g.tz) != null).length; return r.ever.length && known >= 0.8 * r.ever.length ? g.choices[d] : [];
}
/** "12 posts left out: nobody has said their hook" */
export function unsetSays(n: number, a: Dim, b: Dim): string { const can = [...new Set([a, b])].filter((d) => d === "hook" || d === "series" || d === "audience" || d === "who" || d === "length").map((d) => (d === "who" ? "who made them" : `their ${DIM_NAMES[d].toLowerCase()}`)); return `${posts(n)} left out: nobody has said ${can.join(" or ")}`; }
/** What the numbers can't say, and why. Short sentences. */
export function missing(g: Given, sc: Map<string, Score>, r: Reading): string[] {
  const out: string[] = [], n = (k: number, one: string, many: string) => `${posts(k)} ${k === 1 ? one : many}`, blind = r.rows.filter((x) => x.views == null), hand = blind.filter((x) => g.accounts.find((a) => a.id === x.accountId)?.how === "hand").length, young = r.rows.filter((x) => x.views != null && sc.get(x.id)?.times == null && g.now - x.at < 86_400_000).length, lone = r.rows.filter((x) => x.views != null && sc.get(x.id)?.times == null && g.now - x.at >= 86_400_000).length;
  if (r.unsorted) out.push(`${n(r.unsorted, "has", "have")} no video in the hub yet, so the hook, series and audience aren't known.`);
  if (blind.length) out.push(`${n(blind.length, "has", "have")} no views yet${hand ? ` (${hand === blind.length ? "" : `${hand} of them `}on accounts where numbers are typed in by hand)` : ""}.`);
  if (young) out.push(`${n(young, "is", "are")} less than a day old, too early to compare.`); if (lone) out.push(`${n(lone, "has", "have")} too little to be compared with: it takes ${ENOUGH} others of the same format on the same account, read at the same age.`);
  const off = r.accounts.filter((a) => a.state === "lost" && !a.archivedAt); if (off.length) out.push(`${listOf(off.map((a) => clean(a.name, 40)), 4)} ${off.length === 1 ? "needs" : "need"} connecting again, so the newest numbers are missing.`);
  if (r.followers && r.followers.of < r.followers.all) out.push(`Followers are known on ${r.followers.of} of ${r.followers.all} accounts.`); if (r.practice) out.push(PRETEND);
  return out;
}
/** What to paste into any chat: the question, then the figures in view. */
export const question = (g: Given, sc: Map<string, Score>, r: Reading, sides: [Dim, Dim]) => `What should we make next? Use the numbers below, which come from our own posts. Give me three video ideas, each with a title, a hook, a format and a length, and say in one line which number made you pick it. Then tell me one thing to stop doing. If a number is based on few posts, say so.\n\n${summary(g, sc, r, sides)}`;
