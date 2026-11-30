/**
 * lib/publish/library.ts — PURE (no network, no database). The words kept for a video in Marketing → Library
 * (table marketing_videos, supabase/migrations/marketing_library.sql): name, why, titles, captions and hashtags per app.
 * Used by the server routes, the Library page and the Publish page, so all three agree on what a video's words are.
 * Tested in tests/star/marketingLibrary.mts.
 */
import type { Platform } from "./types";

/** TikTok is not in the posting tool yet, but its caption is kept so it can be copied and posted by hand. */
export const WORD_APPS = ["instagram", "facebook", "youtube", "tiktok"] as const;
export type WordApp = (typeof WORD_APPS)[number];
export const APP_NAMES: Record<WordApp, string> = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok" };

export interface VideoDetails {
  name: string;
  why: string;
  series: string;
  len_label: string;
  made_on: string | null;
  titles: Partial<Record<"youtube" | "facebook", string>>;
  captions: Partial<Record<WordApp, string>>;
  tags: Partial<Record<WordApp, string>>;
}

export const EMPTY_DETAILS: VideoDetails = { name: "", why: "", series: "", len_label: "", made_on: null, titles: {}, captions: {}, tags: {} };

const text = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const dateOrNull = (v: unknown): string | null => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);

/** Anything a person or a chat sends, cleaned to the shape the table holds (lengths capped, unknown keys dropped). */
export function cleanDetails(raw: unknown): VideoDetails {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const pick = (src: unknown, keys: readonly string[], max: number) => {
    const s = (src && typeof src === "object" ? src : {}) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const k of keys) { const t = text(s[k], max); if (t) out[k] = t; }
    return out;
  };
  return {
    name: text(o.name, 140), why: text(o.why, 600), series: text(o.series, 40), len_label: text(o.len_label, 12), made_on: dateOrNull(o.made_on),
    titles: pick(o.titles, ["youtube", "facebook"], 100),
    captions: pick(o.captions, WORD_APPS, 5000),
    tags: pick(o.tags, WORD_APPS, 600),
  };
}

/** The caption with its hashtags, the way it is posted: caption, a blank line, the tags. */
export function fullCaption(d: Pick<VideoDetails, "captions" | "tags"> | null | undefined, app: WordApp): string {
  if (!d) return "";
  const c = d.captions[app] ?? "", t = d.tags[app] ?? "";
  return [c, t].filter(Boolean).join("\n\n");
}

/** The title for an app (YouTube and Facebook have one); falls back to the other one, then the video's name. */
export function titleFor(d: Pick<VideoDetails, "titles" | "name"> | null | undefined, app: "youtube" | "facebook"): string {
  if (!d) return "";
  return d.titles[app] || d.titles[app === "youtube" ? "facebook" : "youtube"] || d.name || "";
}

/** How much of a video's words are filled in: used for the "needs details" tag. */
export function isFilledIn(d: VideoDetails | null | undefined): boolean {
  if (!d) return false;
  return !!d.name && WORD_APPS.some((a) => !!d.captions[a]);
}

/** Library search: every word typed must appear in the name, file name, series or why (case does not matter). */
export function matchesSearch(q: string, parts: (string | undefined)[]): boolean {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = parts.filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** A file name without its storage stamp ("20261127-135820-5b17-ex19-name.mp4" → "ex19-name.mp4"). */
export const fileLabel = (key: string): string => key.split("/").pop()?.replace(/^\d{8}-\d{6}-[a-z0-9]{4}-/, "") ?? key;

/** Total views across the apps for one post's results (Instagram/YouTube "views", Facebook "views" or "plays"). */
export function viewsOf(results: Partial<Record<Platform, { stats?: Record<string, number> }>> | undefined): number {
  if (!results) return 0;
  let n = 0;
  for (const p of ["instagram", "facebook", "youtube"] as const) {
    const s = results[p]?.stats; if (!s) continue;
    n += Number(s.views ?? s.plays ?? 0) || 0;
  }
  return n;
}

/** A video's cover picture is saved beside it in storage: the video's key with this ending (videos/football/….mp4.cover.jpg). */
export const COVER_SUFFIX = ".cover.jpg";
export const coverKeyFor = (videoKey: string): string => videoKey + COVER_SUFFIX;
export const isCoverKey = (key: string): boolean => key.endsWith(COVER_SUFFIX);

/** How many hashtags a text holds (words starting with #, counted once each). */
export function hashtagCount(text: string | undefined): number {
  if (!text) return 0;
  return new Set((text.match(/(^|\s)#[\w\u00C0-\u024F]+/g) ?? []).map((t) => t.trim().toLowerCase())).size;
}

/** The posting rules for hashtags, per app (Mikey's Brain "Rules"): Instagram 8 to 10; YouTube 3 to 4 and always #shorts; Facebook 3 to 4; TikTok 4 to 5 plus #fyp. */
export const TAG_ADVICE: Record<WordApp, { min: number; max: number; note: string }> = {
  instagram: { min: 8, max: 10, note: "8 to 10 hashtags: players, clubs, #football #footballstats #knowitball." },
  facebook: { min: 3, max: 4, note: "3 to 4 hashtags." },
  youtube: { min: 3, max: 4, note: "3 to 4 hashtags, always #shorts. A Short's title is 100 characters at most." },
  tiktok: { min: 4, max: 5, note: "4 to 5 hashtags, plus #fyp." },
};
export type TagState = "none" | "low" | "ok" | "high";
export function tagState(app: WordApp, text: string | undefined): TagState {
  const n = hashtagCount(text), a = TAG_ADVICE[app];
  return n === 0 ? "none" : n < a.min ? "low" : n > a.max ? "high" : "ok";
}

/** The parts of a queued post the Results page reads (PublishPost fits). */
export interface PostLike {
  id: string; title: string; video_key: string; status: string; scheduled_at: string; platforms: Platform[];
  results: Partial<Record<Platform, { stage?: string; error?: string; stats?: Record<string, number> }>>;
}

/** The posts that did best: posted (or partly), with at least one view, most views first. */
export function topPosts<T extends PostLike>(posts: T[], n = 5): { post: T; views: number }[] {
  return posts.filter((p) => p.status === "done" || p.status === "partial")
    .map((post) => ({ post, views: viewsOf(post.results) })).filter((x) => x.views > 0)
    .sort((a, b) => b.views - a.views).slice(0, n);
}

export interface Attention { id: string; title: string; why: string }
/**
 * Posts that need a person: failed or partly failed, stuck posting for over an hour, held as private by YouTube,
 * or posted over a day ago with numbers read and no views at all. One reason per post, the most urgent first.
 */
export function needsAttention(posts: PostLike[], now: Date): Attention[] {
  const out: Attention[] = [];
  for (const p of posts) {
    const title = p.title || fileLabel(p.video_key);
    const errs = (Object.values(p.results) as { error?: string }[]).map((r) => r?.error).filter(Boolean) as string[];
    const age = now.getTime() - Date.parse(p.scheduled_at);
    let why = "";
    if (p.status === "failed") why = errs[0] ? `Failed: ${errs[0]}` : "Failed.";
    else if (p.status === "partial") why = `Some apps posted and some did not${errs[0] ? `: ${errs[0]}` : "."}`;
    else if (p.status === "posting" && age > 60 * 60 * 1000) why = "Still posting after an hour. Press Try again on the Post or Accounts page.";
    else if (errs.some((e) => /private/i.test(e))) why = "YouTube holds this one as private. Switch it to Public in YouTube Studio.";
    else if (p.status === "done" && age > 24 * 60 * 60 * 1000) {
      const done = (Object.values(p.results) as { stage?: string; stats?: Record<string, number> }[]).filter((r) => r?.stage === "done");
      if (done.length && done.every((r) => r.stats) && viewsOf(p.results) === 0) why = "No views after a day. Worth checking the post is public and the video plays.";
    }
    if (why) out.push({ id: p.id, title, why });
  }
  return out;
}
