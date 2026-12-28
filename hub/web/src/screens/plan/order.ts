/** How the plan is put in order: the day a video counts for, what the filters let through, sorting, groups, and what folds away. Pure. */
import { KIND_NAMES, POST_STATE_NAMES, STAGES, STAGE_NAMES, stageIndex, type Stage } from "../../../../shared/lists";
import { likeness } from "../../../../shared/match";
import { onPlan } from "../../../../shared/stand";
import { addDays, clockOf, dayOf, niceDay, weekStart } from "../../../../shared/time";
import type { VideoCard } from "../../../../shared/types";
import { short } from "../../lib/words";

/** A video and the day it counts for. */
export interface Row {
  v: VideoCard; day: string | null; time: string | null;
  /** Where the day comes from: it went out then, a post is set for then, or only the plan says so. */
  from: "out" | "post" | "plan";
  /** Its day has gone by and it is not out. */ late: boolean;
  /** Out for more than two weeks: these fold away. */ old: boolean;
}
/** How long something stays in view after it went out. */
export const FRESH = 14;
export const NOBODY = "none";

const seen = new WeakMap<VideoCard, Row>();
/** The same video with nothing new gives back the same row, so the screen only redraws what changed. */
export function rowOf(v: VideoCard, tz: string, today: string, now = Date.now()): Row {
  const r = work(v, tz, today, now), was = seen.get(v);
  if (was && was.day === r.day && was.time === r.time && was.from === r.from && was.late === r.late && was.old === r.old) return was;
  seen.set(v, r); return r;
}
function work(v: VideoCard, tz: string, today: string, now: number): Row {
  if (v.stage === "posted") {
    const known = v.outAt != null, day = known ? dayOf(v.outAt!, tz) : v.planDate && v.planDate <= today ? v.planDate : dayOf(v.stageAt, tz);
    return { v, day, time: known ? clockOf(v.outAt!, tz) : v.planDate === day ? v.planTime : null, from: "out", late: false, old: day < addDays(today, -FRESH) };
  }
  if (v.nextPostAt != null && v.postState && v.postState !== "done" && v.postState !== "cancelled") { const day = dayOf(v.nextPostAt, tz); return { v, day, time: clockOf(v.nextPostAt, tz), from: "post", late: day < today || (v.postState === "draft" && v.nextPostAt < now), old: false }; }
  return { v, day: v.planDate, time: v.planDate ? v.planTime : null, from: "plan", late: !!v.planDate && v.planDate < today, old: false };
}

/* ------------------------------------------------ the usual order */
const less = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const place = (r: Row) => (r.from === "out" ? 2 : r.day ? 0 : 1);
/** What is next comes first: the nearest day, then the ones without a day (newest first), then what is out (last out first). */
export function usual(a: Row, b: Row, since: "at" | "stageAt" = "at"): number {
  const p = place(a), q = place(b); if (p !== q) return p - q;
  if (p === 1) return b.v[since] - a.v[since] || b.v.num - a.v.num || less(a.v.id, b.v.id);
  const n = less(a.day!, b.day!) || less(a.time ?? "99", b.time ?? "99") || b.v.num - a.v.num || less(a.v.id, b.v.id); return p === 2 ? -n : n;
}
export type SortBy = "title" | "stage" | "who" | "kind" | "series" | "date";
const abc = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
/** `sort` is a heading ("title"), or "-title" for the other way round. Empty is the usual order. What is not filled in always comes last. */
export function sorted(rows: readonly Row[], sort: string, name: (id: string) => string): Row[] {
  const base = [...rows].sort((a, b) => usual(a, b)), down = sort.startsWith("-");
  const by: Record<SortBy, (r: Row) => string | number | null> = { title: (r) => r.v.title, stage: (r) => stageIndex(r.v.stage), who: (r) => (r.v.who ? name(r.v.who) : null), kind: (r) => KIND_NAMES[r.v.kind], series: (r) => r.v.series, date: (r) => (r.day ? `${r.day} ${r.time ?? "99"}` : null) };
  const get = by[(down ? sort.slice(1) : sort) as SortBy]; if (!get) return base;
  const val = new Map(base.map((r) => [r, get(r)]));
  return base.sort((a, b) => {
    const x = val.get(a) ?? null, y = val.get(b) ?? null; if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    const n = typeof x === "number" ? x - (y as number) : abc.compare(x, y as string); return down ? -n : n;
  });
}

/* ------------------------------------------------ filters and searching */
export interface Want { q: string; stage: string; kind: string; who: string; hook: string; series: string; audience: string; from: string; to: string }
/** Small letters, no accents: "mbappe" finds Mbappé. */
export const plain = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const text = new WeakMap<VideoCard, string>();
const wordsOf = (v: VideoCard) => { let t = text.get(v); if (t === undefined) text.set(v, (t = plain([v.code, v.title, v.series, v.hook, v.note].filter(Boolean).join(" ")))); return t; };
/** Instead of a stage: what is still being made. The rest has its own pages: Edits, Ready to upload, Calendar, Results. */
export const MADE = "being made";
/** `scripts`: videos whose script has the words in it, found by the hub a moment later. */
export function fits(r: Row, w: Want, scripts?: ReadonlySet<string> | null): boolean {
  const { v } = r;
  if ((w.stage === MADE ? !onPlan(v) : w.stage && v.stage !== w.stage) || (w.kind && v.kind !== w.kind) || (w.hook && v.hook !== w.hook) || (w.series && v.series !== w.series) || (w.audience && v.audience !== w.audience)) return false;
  if (w.who && (w.who === NOBODY ? v.who !== null : v.who !== w.who)) return false;
  if ((w.from && (!r.day || r.day < w.from)) || (w.to && (!r.day || r.day > w.to))) return false;
  const q = plain(w.q).trim(); if (!q) return true;
  const t = wordsOf(v); return q.split(/\s+/).every((x) => t.includes(x)) || !!scripts?.has(v.id);
}
/** Old ones fold away behind one line, unless someone is looking for something, or there is nothing else to show. */
export function fold(rows: readonly Row[], open: boolean): { shown: readonly Row[]; folded: number } {
  if (open) return { shown: rows, folded: 0 };
  const shown = rows.filter((r) => !r.old); return shown.length ? { shown, folded: rows.length - shown.length } : { shown: rows, folded: 0 };
}

/* ------------------------------------------------ groups */
export const GROUPS = { stage: "Stage", who: "Person", week: "Week", series: "Series" } as const;
export type GroupBy = keyof typeof GROUPS;
export interface Part { key: string; name: string; rows: Row[] }
export function parts(rows: readonly Row[], by: string, today: string, name: (id: string) => string): Part[] | null {
  if (!Object.hasOwn(GROUPS, by)) return null;
  const now = weekStart(today), m = new Map<string, Part>();
  const week = (d: string) => (d === now ? "This week" : d === addDays(now, 7) ? "Next week" : d === addDays(now, -7) ? "Last week" : `Week of ${niceDay(d, today)}`);
  const of = (r: Row): [string, string] => {
    if (by === "stage") return [r.v.stage, STAGE_NAMES[r.v.stage]];
    if (by === "who") return r.v.who ? [r.v.who, name(r.v.who)] : ["", "Nobody yet"];
    if (by === "series") return r.v.series ? [r.v.series, r.v.series] : ["", "No series"];
    if (r.late) return ["late", "Late"];
    if (!r.day) return ["", "No date"]; const d = weekStart(r.day); return [d, week(d)];
  };
  for (const r of rows) { const [key, n] = of(r), p = m.get(key); if (p) p.rows.push(r); else m.set(key, { key, name: n, rows: [r] }); }
  // Weeks: what is late, this week and on, no date, then the weeks gone by, last one first.
  const rank = (k: string) => (k === "late" ? 0 : k === "" ? 2 : k >= now ? 1 : 3);
  return [...m.values()].sort((a, b) => (by === "stage" ? STAGES.indexOf(a.key as Stage) - STAGES.indexOf(b.key as Stage) : by === "week" ? rank(a.key) - rank(b.key) || (rank(a.key) === 3 ? -1 : 1) * less(a.key, b.key) : a.key && b.key ? abc.compare(a.name, b.name) : a.key ? -1 : 1));
}

/* ------------------------------------------------ what to say about one */
export interface Sign { text: string; tone?: "good" | "warn" | "bad" }
/** The one thing worth knowing about a video at a glance. */
export function signOf(v: VideoCard): Sign | null {
  const p = v.postState; if (p === "failed" || p === "part") return { text: POST_STATE_NAMES[p], tone: "bad" };
  if (v.stage === "posted") return v.views != null ? { text: `${short(v.views)} views` } : null;
  if (p === "draft") return { text: POST_STATE_NAMES.draft, tone: "warn" };
  if (p === "sending") return { text: POST_STATE_NAMES.sending, tone: "good" };
  if (v.latest && !v.latest.approved && v.stage !== "ready") return { text: `v${v.latest.n} to review`, tone: "warn" };
  return v.approved ? { text: `v${v.approved.n} approved`, tone: "good" } : null;
}
/** The number in "no. 7", "part 2", "#3" or at the end. The next one in a series is not the same video. */
const nth = (t: string) => /(?:\b(?:no|part|ep|episode|vol)\.?\s*|#)(\d+)|\s(\d+)$/.exec(t)?.slice(1).find(Boolean) ?? null;
/** How many letter pairs two titles share, 0 to 1: catches a typo or an extra "s", which comparing whole words does not. */
function spelt(a: string, b: string): number {
  if (a.length < 8 || b.length < 8) return 0; const left = new Map<string, number>(); let both = 0;
  for (let i = 1; i < a.length; i++) { const p = a.slice(i - 1, i + 1); left.set(p, (left.get(p) ?? 0) + 1); }
  for (let i = 1; i < b.length; i++) { const p = b.slice(i - 1, i + 1), n = left.get(p) ?? 0; if (n) { both++; left.set(p, n - 1); } }
  return (2 * both) / (a.length + b.length - 2);
}
/** Videos with nearly the same title, closest first. */
export function alike(title: string, videos: readonly VideoCard[], most = 2): VideoCard[] {
  const a = plain(title).trim(), n = nth(a); if (a.length < 4) return [];
  const near = (b: string) => { if (a === b) return 2; const m = nth(b); if (n && m && n !== m) return 0; const s = spelt(a, b); return Math.max(likeness(a, b), s >= 0.86 ? s : 0); };
  return videos.map((v) => ({ v, n: near(plain(v.title).trim()) })).filter((x) => x.n >= 0.75).sort((x, y) => y.n - x.n || y.v.at - x.v.at).slice(0, most).map((x) => x.v);
}
