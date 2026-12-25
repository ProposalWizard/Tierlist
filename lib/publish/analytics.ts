/**
 * lib/publish/analytics.ts — Marketing → YouTube (Harry, 25 Dec 2026: "how do I LINK you to my youtube studio for you to
 * look at analytics?"): how each video on a set's connected YouTube channel is doing. READ ONLY.
 *
 * No network and no token in this file: whatever reads Google is handed in as `ask` (lib/publish/analyticsLive.ts makes
 * the real one), so tests/star/youtubeAnalytics.mts runs all of it on made-up answers.
 *
 * Google's own rules it follows (developers.google.com/youtube/analytics, read 25 Dec 2026):
 *  - an answer is a header row plus rows, and the columns are read by name, never by place;
 *  - the numbers run 2 to 3 days behind, a day is a California day, and an answer stops at the last finished day;
 *  - the retention line is 100 points for one video at a time; a point's number is the END of its hundredth;
 *  - thumbnail impressions and click rate are not in this service. They are in YouTube Studio (CLICK_RATE below).
 */
import type { Space } from "./types";

type Json = Record<string, unknown>;
export type Num = number | null;
/** One read from Google: an address in, its answer out, or a GoogleError. */
export type Ask = (url: string) => Promise<Json>;

/* ── What the page, the button and a chat get ─────────────────────────── */

export interface Stats { views: Num; minutes: Num; avgSeconds: Num; avgPercent: Num; subs: Num; likes: Num; comments: Num; shares: Num }
export interface VideoRow {
  id: string; title: string; posted: string; seconds: number;
  /** YouTube's own counters, right now. */
  live: { views: Num; likes: Num; comments: Num };
  /** Since it was posted, up to the last finished day. null = Google has not counted it yet. */
  total: Stats | null;
  /** The same 28 days as the channel. */
  last28: Stats | null;
}
/** One point of the retention line: `watch` is the share of views still watching (above 1 = people rewatch). */
export interface Point { seconds: number; watch: number; versus: Num }
export interface Drop { from: number; to: number; before: number; after: number }
export interface Source { name: string; views: number; share: number }
export interface Channel { id: string; name: string; handle: string; subscribers: Num }

export type ProblemCode = "not-connected" | "reconnect" | "no-permission" | "wrong-channel" | "api-off" | "busy" | "setup" | "no-videos" | "no-data" | "other";
/** Something to put right, in plain words. `fix` = the button that does it. */
export interface Problem { code: ProblemCode; title: string; text: string; fix: "connect" | "reconnect" | null }

interface Report { space: Space; channel: Channel | null; problems: Problem[]; madeAt: string; dataTo: string | null; from28: string | null; text: string }
export interface ChannelReport extends Report { last28: Stats | null; videos: VideoRow[] }
export interface VideoReport extends Report { video: VideoRow | null; points: Point[]; opening: { seconds: number; watch: number } | null; drop: Drop | null; versus: Num; sources: Source[] }

/* ── Which channel is ours ────────────────────────────────────────────── */

/**
 * The team's own channel (public: youtube.com/@Knowitball). Another channel has the same letters in other capitals,
 * "KnowItBall", so a channel is matched by its id or by its name exactly as written, never with the capitals ignored.
 */
export const OUR_CHANNEL: Partial<Record<Space, { id: string; name: string; handle: string }>> = {
  kib: { id: "UCTpYXL3E7rcq9IHMwC9kF9A", name: "KNOWITBALL", handle: "@Knowitball" },
};
export function wrongChannel(space: Space, got: Pick<Channel, "id" | "name">): Problem | null {
  const ours = OUR_CHANNEL[space];
  if (!ours || got.id === ours.id || got.name === ours.name) return null;
  return {
    code: "wrong-channel", title: `This is "${got.name || got.id}", not ${ours.name}`, fix: "reconnect",
    text: `Every number below is for "${got.name || got.id}". Your channel is ${ours.name}, all capitals (${ours.handle}). Press Reconnect YouTube and pick ${ours.name} when Google asks which channel.`,
  };
}

/* ── When Google says no ──────────────────────────────────────────────── */

export class GoogleError extends Error {
  constructor(public status: number, public reasons: string[], message: string) { super(message); }
}
/** Google's error answer → a GoogleError (its message never holds a login). */
export function googleError(status: number, answer: unknown): GoogleError {
  const e = ((answer as Json | null)?.error ?? {}) as { message?: string; status?: string; errors?: { reason?: string }[]; details?: { reason?: string }[] };
  const reasons = [e.status, ...(e.errors ?? []).map((x) => x?.reason), ...(e.details ?? []).map((x) => x?.reason)].filter((x): x is string => !!x);
  return new GoogleError(status, reasons, String(e.message ?? `error ${status}`).replace(/<[^>]*>/g, "").slice(0, 240));
}

export const notConnected = (space: Space): Problem => {
  const ours = OUR_CHANNEL[space];
  return {
    code: "not-connected", title: "YouTube is not connected here yet", fix: "connect",
    text: ours
      ? `Press Connect YouTube, pick ${ours.name} (all capitals, ${ours.handle}) and tick every box Google shows. The channel spelled "KnowItBall" is a different one.`
      : "Press Connect YouTube, pick the channel and tick every box Google shows.",
  };
};

/** Anything that went wrong on the way → one plain message and the button that fixes it. */
export function problemFor(e: unknown, space: Space): Problem {
  const err = e as Partial<GoogleError> & Error, said = String(err?.message ?? e), r = (...names: string[]) => names.some((n) => err.reasons?.includes(n));
  const again: Problem = { code: "reconnect", title: "The YouTube login has run out", text: "Google no longer takes the saved login. Press Reconnect YouTube, pick the same channel and tick every box Google shows.", fix: "reconnect" };
  if (err instanceof GoogleError) {
    if (err.status === 401) return again;
    if (r("accessNotConfigured", "SERVICE_DISABLED")) return { code: "api-off", title: "Google's number service is switched off", text: "The owner of the site's Google Cloud project has to switch on YouTube Analytics API (and YouTube Data API v3) there. Then press Check now.", fix: null };
    if (r("insufficientPermissions", "ACCESS_TOKEN_SCOPE_INSUFFICIENT") || /insufficient (authentication scopes|permission)/i.test(said))
      return { code: "no-permission", title: "Connected, but not allowed to read the numbers", text: 'Press Reconnect YouTube, pick the same channel and tick every box Google shows. The one that was missed is "View YouTube Analytics reports".', fix: "reconnect" };
    if (err.status === 429 || r("quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded", "userRateLimitExceeded", "RESOURCE_EXHAUSTED"))
      return { code: "busy", title: "Google is not taking more questions right now", text: "Wait a minute and press Check now. If it still says this, today's limit is used up: it starts again at about 8 in the morning, UK time.", fix: null };
    return { code: "other", title: "Google would not give the numbers", text: `Google said: ${said}`, fix: null };
  }
  if (/is not connected in the/i.test(said)) return notConnected(space);
  if (/has no YouTube channel/i.test(said)) return { code: "wrong-channel", title: "This Google login has no YouTube channel", text: "Press Reconnect YouTube and pick the account that owns the channel.", fix: "reconnect" };
  if (/^Google: .*(expired|revoked|invalid_grant|bad request|deleted)|connecting again|not readable|unable to authenticate data/i.test(said)) return again;
  if (/fetch failed|timeout|timed out|aborted/i.test(said)) return { code: "other", title: "Google did not answer", text: "Press Check now to try again.", fix: null };
  return { code: "setup", title: "Something is not set up on the site", text: said.slice(0, 240), fix: null };
}

/** Where the click rate is (support.google.com/youtube/answer/9314355, read 25 Dec 2026). */
export const CLICK_RATE = "Thumbnail impressions and click rate are not in these numbers: the Google service this page reads does not give them. See them in YouTube Studio: Content, the video, Insights (some screens still say Analytics), then Reach.";

/* ── The questions we ask Google ──────────────────────────────────────── */

/** Our name for a number, and Google's. */
const METRICS: [keyof Stats, string][] = [
  ["views", "views"], ["minutes", "estimatedMinutesWatched"], ["avgSeconds", "averageViewDuration"], ["avgPercent", "averageViewPercentage"],
  ["subs", "subscribersGained"], ["likes", "likes"], ["comments", "comments"], ["shares", "shares"],
];
const ALL = METRICS.map(([, google]) => google).join(",");
export const LATEST = 25;

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => isoDay(new Date(Date.parse(`${day.slice(0, 10)}T12:00:00Z`) + n * 864e5));
/** The first day to count for a video. One day early: Google's days are California's, so an evening there is already tomorrow here. */
const sincePosted = (posted: string, dataTo: string) => { const d = addDays(posted, -1); return d < dataTo ? d : dataTo; };

export function reportUrl(q: { from: string; to: string; metrics?: string; dimensions?: string; videos?: string[]; sort?: string; max?: number }): string {
  const p = new URLSearchParams({ ids: "channel==MINE", startDate: q.from, endDate: q.to, metrics: q.metrics ?? ALL });
  if (q.dimensions) p.set("dimensions", q.dimensions);
  if (q.videos?.length) p.set("filters", `video==${q.videos.join(",")}`);
  if (q.sort) p.set("sort", q.sort);
  if (q.max) p.set("maxResults", String(q.max));
  return `https://youtubeanalytics.googleapis.com/v2/reports?${p}`;
}
/** The channel day by day: only to learn the last day Google has finished counting. */
export const daysUrl = (now: Date) => reportUrl({ from: addDays(isoDay(now), -40), to: isoDay(now), dimensions: "day", sort: "day" });
export const videosUrl = (ids: string[], from: string, to: string) => reportUrl({ from, to, dimensions: "video", videos: ids, sort: "-views", max: ids.length });
export const topVideosUrl = (from: string, to: string) => reportUrl({ from, to, dimensions: "video", sort: "-views", max: 200 });
export const retentionUrl = (id: string, from: string, to: string) => reportUrl({ from, to, metrics: "audienceWatchRatio,relativeRetentionPerformance", dimensions: "elapsedVideoTimeRatio", videos: [id] });
export const sourcesUrl = (id: string, from: string, to: string) => reportUrl({ from, to, metrics: "views,estimatedMinutesWatched", dimensions: "insightTrafficSourceType", videos: [id] });

const DATA = "https://www.googleapis.com/youtube/v3";
export const CHANNEL_URL = `${DATA}/channels?part=snippet,statistics,contentDetails&mine=true`;
const uploadsUrl = (list: string) => `${DATA}/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(list)}`;
const detailsUrl = (ids: string[]) => `${DATA}/videos?part=snippet,contentDetails,statistics,status&id=${ids.map(encodeURIComponent).join(",")}`;
export const isVideoId = (s: unknown): s is string => typeof s === "string" && /^[A-Za-z0-9_-]{11}$/.test(s);

/* ── Reading the answers ──────────────────────────────────────────────── */

const num = (v: unknown): Num => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const items = (j: Json) => (Array.isArray(j.items) ? j.items : []) as Json[];

/** Google's table as rows by column name. */
export function table(answer: unknown): Record<string, string | number>[] {
  const a = (answer ?? {}) as { columnHeaders?: { name?: string }[]; rows?: (string | number)[][] };
  const names = (a.columnHeaders ?? []).map((c) => String(c?.name ?? ""));
  return (a.rows ?? []).map((row) => Object.fromEntries(names.map((name, i) => [name, row[i]])));
}
export const statsFrom = (row: Record<string, unknown> | undefined): Stats | null =>
  row ? (Object.fromEntries(METRICS.map(([ours, google]) => [ours, num(row[google])])) as unknown as Stats) : null;

/** YouTube's length code (PT3M40S) in seconds. */
export function lengthSeconds(iso: unknown): number {
  const m = String(iso ?? "").match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  return m ? Number(m[1] ?? 0) * 86400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0) : 0;
}

function videoRow(v: Json): VideoRow {
  const s = (v.snippet ?? {}) as Json, n = (v.statistics ?? {}) as Json, d = (v.contentDetails ?? {}) as Json;
  return {
    id: String(v.id ?? ""), title: String(s.title ?? "Untitled"), posted: String(s.publishedAt ?? ""), seconds: lengthSeconds(d.duration),
    live: { views: num(n.viewCount), likes: num(n.likeCount), comments: num(n.commentCount) }, total: null, last28: null,
  };
}
function channelFrom(j: Json): (Channel & { uploads: string }) | null {
  const c = items(j)[0]; if (!c) return null;
  const s = (c.snippet ?? {}) as Json, lists = ((c.contentDetails as Json | undefined)?.relatedPlaylists ?? {}) as Json;
  return { id: String(c.id ?? ""), name: String(s.title ?? ""), handle: String(s.customUrl ?? ""), subscribers: num((c.statistics as Json | undefined)?.subscriberCount), uploads: String(lists.uploads ?? "") };
}

/* ── The retention line ───────────────────────────────────────────────── */

export function retentionPoints(answer: unknown, seconds: number): Point[] {
  return table(answer)
    .map((r) => ({ end: num(r.elapsedVideoTimeRatio), watch: num(r.audienceWatchRatio), versus: num(r.relativeRetentionPerformance) }))
    .filter((p): p is { end: number; watch: number; versus: Num } => p.end != null && p.watch != null)
    .sort((a, b) => a.end - b.end)
    .map((p) => ({ seconds: Math.max(0, p.end - 0.01) * seconds, watch: p.watch, versus: p.versus }));
}

/** The start of a video: the first 30 seconds (YouTube's own "intro"), less on a short video. */
export const openingSeconds = (seconds: number) => Math.min(30, Math.max(3, Math.round(seconds * 0.15)));
const watchingAt = (points: Point[], at: number) => [...points].reverse().find((p) => p.seconds <= at)?.watch ?? null;

const middle = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1];

/**
 * The biggest drop: the steepest fall inside about 3 seconds of the video, when it takes 3 in 100 viewers or more and stands
 * out from how this line falls and wobbles anyway. Left out, because they would be the answer every time: the start, for as
 * long as the line is still coming down from it, and the last 3%. A moment people rewatch makes a hill in the line, and coming
 * down from a hill is nobody leaving, so a fall counts from the lowest the line had just been (`low`).
 * Tried on made-up lines (300 to 100,000 views, 22 seconds to 21 minutes): from 3,000 views on, a planted sharp drop was
 * marked at the right moment at least 95 times in 100, and a line without one was given one at most 3 times in 100.
 */
export function biggestDrop(points: Point[], seconds: number): Drop | null {
  if (points.length < 20 || !(seconds > 0)) return null;
  const w = points.map((p) => p.watch), low = w.map((_, i) => Math.min(...w.slice(Math.max(0, i - 10), i + 1)));
  const span = Math.min(10, Math.max(1, Math.round(3 / (seconds / 100)))), fall = (i: number) => low[i] - w[i + span];
  const start = openingSeconds(seconds), end = seconds * 0.97, spots = points.map((_, i) => i).filter((i) => points[i].seconds >= start && points[i + span]?.seconds <= end);
  if (!spots.length) return null;
  const falls = spots.map(fall), usual = middle(falls), wobble = middle(falls.map((f) => Math.abs(f - usual)));
  // Still coming down from the start: falling, and not clearly faster than just before.
  while (spots.length && fall(spots[0]) >= 0.02 && fall(spots[0]) <= 1.5 * (w[Math.max(0, spots[0] - span)] - w[spots[0]])) spots.shift();
  const best = spots.reduce((a, b) => (fall(b) > fall(a) + 1e-9 ? b : a), spots[0]);
  if (best == null || fall(best) < Math.max(0.03, usual + 4 * wobble) - 1e-9) return null;
  // The moment itself: the steepest step in there, and the ones beside it for as long as they fall at half its speed.
  const step = (i: number) => low[i] - low[i + 1]; let i = best;
  for (let k = best; k < best + span; k++) if (step(k) > step(i) + 1e-9) i = k;
  let j = i + 1; const half = step(i) / 2 - 1e-9;
  while (points[i - 1]?.seconds >= start && step(i - 1) >= half) i--;
  while (points[j + 1]?.seconds <= end && step(j) >= half) j++;
  return { from: points[i].seconds, to: points[j].seconds, before: low[i], after: low[j] };
}

/** Google's names for where a viewer came from, in plain words. */
const SOURCES: Record<string, string> = {
  SUBSCRIBER: "YouTube home page and subscriptions", RELATED_VIDEO: "Suggested next to other videos", YT_SEARCH: "YouTube search", SHORTS: "Shorts feed",
  EXT_URL: "Other websites and apps", NO_LINK_OTHER: "Direct or unknown", NO_LINK_EMBEDDED: "Player on another website", NOTIFICATION: "Bell and email notifications",
  PLAYLIST: "Playlists", YT_CHANNEL: "Channel pages", YT_OTHER_PAGE: "Other YouTube pages", END_SCREEN: "End screens of other videos", ANNOTATION: "Cards in other videos",
  ADVERTISING: "Adverts", CAMPAIGN_CARD: "Campaign cards", HASHTAGS: "Hashtag pages", LIVE_REDIRECT: "Sent on from a live stream", PRODUCT_PAGE: "Product pages",
  PROMOTED: "Promoted by YouTube", SHORTS_CONTENT_LINKS: "A link in a Short", SOUND_PAGE: "Shorts sound pages", VIDEO_REMIXES: "Shorts that remix it", WATCH_WITH: "Watch With streams",
};
export function sourcesFrom(answer: unknown): Source[] {
  const rows = table(answer).map((r) => ({ type: String(r.insightTrafficSourceType ?? ""), views: num(r.views) ?? 0 })).filter((r) => r.type && r.views > 0).sort((a, b) => b.views - a.views);
  const all = rows.reduce((n, r) => n + r.views, 0);
  return rows.map((r) => ({ name: SOURCES[r.type] ?? r.type.toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), views: r.views, share: r.views / all }));
}

/* ── Putting a report together ────────────────────────────────────────── */

const blank = (space: Space, now: Date): Report => ({ space, channel: null, problems: [], madeAt: now.toISOString(), dataTo: null, from28: null, text: "" });
export const emptyChannelReport = (space: Space, now: Date): ChannelReport => ({ ...blank(space, now), last28: null, videos: [] });
export const emptyVideoReport = (space: Space, now: Date): VideoReport => ({ ...blank(space, now), video: null, points: [], opening: null, drop: null, versus: null, sources: [] });

const NO_DATA: Problem = { code: "no-data", title: "No detailed numbers yet", text: "Google's numbers start 2 to 3 days after a video is posted. The view counts here are live.", fix: null };

/** Each video's numbers for some days, by id. If Google will not take a list of videos, its plain "top videos" table is read instead. */
async function perVideo(ask: Ask, ids: string[], from: string, to: string): Promise<Map<string, Stats | null>> {
  const answer = await ask(videosUrl(ids, from, to)).catch((e) => { if (e instanceof GoogleError && e.status === 400) return ask(topVideosUrl(from, to)); throw e; });
  return new Map(table(answer).map((row) => [String(row.video), statsFrom(row)]));
}
/** Which channel this login is for, checked against ours. Gives back the name of its list of uploads. */
async function start(ask: Ask, out: Report): Promise<string> {
  const c = channelFrom(await ask(CHANNEL_URL));
  if (!c) throw new Error("This Google login has no YouTube channel.");
  const { uploads, ...channel } = c;
  out.channel = channel;
  const wrong = wrongChannel(out.space, channel); if (wrong) out.problems.push(wrong);
  return uploads;
}
/** The last day Google has finished counting (null = nothing counted yet), and the first of its 28 days. */
async function days(ask: Ask, out: Report, now: Date): Promise<string | null> {
  out.dataTo = table(await ask(daysUrl(now))).map((r) => String(r.day ?? "")).filter(Boolean).sort().at(-1) ?? null;
  out.from28 = out.dataTo && addDays(out.dataTo, -27);
  if (!out.dataTo) out.problems.push(NO_DATA);
  return out.dataTo;
}

/** The channel's last 28 days, and its latest 25 videos (private ones left out). */
export async function readChannel(ask: Ask, space: Space, now: Date): Promise<ChannelReport> {
  const out = emptyChannelReport(space, now), uploads = await start(ask, out);
  const ids = uploads ? items(await ask(uploadsUrl(uploads))).map((i) => String((i.contentDetails as Json | undefined)?.videoId ?? "")).filter(isVideoId) : [];
  const found = ids.length ? items(await ask(detailsUrl(ids))) : [];
  out.videos = found.filter((v) => (v.status as Json | undefined)?.privacyStatus !== "private").map(videoRow).sort((a, b) => b.posted.localeCompare(a.posted)).slice(0, LATEST);
  if (!out.videos.length) out.problems.push({ code: "no-videos", title: "No public videos on this channel yet", text: "Videos show here once they are public.", fix: null });
  // The list above needs one permission and the numbers below another, so a login without the second still shows the list.
  try {
    const to = await days(ask, out, now), from = out.from28;
    if (to && from) {
      const list = out.videos.map((v) => v.id), oldest = out.videos.at(-1)?.posted ?? to;
      const [all, total, last28] = await Promise.all([ask(reportUrl({ from, to })), list.length ? perVideo(ask, list, sincePosted(oldest, to), to) : null, list.length ? perVideo(ask, list, from, to) : null]);
      out.last28 = statsFrom(table(all)[0]);
      for (const v of out.videos) { v.total = total?.get(v.id) ?? null; v.last28 = last28?.get(v.id) ?? null; }
    }
  } catch (e) { out.problems.push(problemFor(e, space)); }
  out.text = channelText(out);
  return out;
}

/** One video: its numbers, its retention line with the biggest drop, and where its viewers came from. */
export async function readVideo(ask: Ask, space: Space, id: string, now: Date): Promise<VideoReport> {
  const out = emptyVideoReport(space, now); await start(ask, out);
  const v = items(await ask(detailsUrl([id])))[0], owner = (v?.snippet ?? {}) as Json;
  if (!v || owner.channelId !== out.channel?.id) {
    out.problems.push({ code: "other", title: "This video is not on the connected channel", text: v ? `It belongs to "${String(owner.channelTitle ?? "another channel")}".` : "YouTube has no video with this id.", fix: null });
    out.text = videoText(out);
    return out;
  }
  const row = videoRow(v); out.video = row;
  try {
    const to = await days(ask, out, now);
    if (to && out.from28) {
      const from = sincePosted(row.posted, to);
      const [line, sources, total, last28] = await Promise.all([ask(retentionUrl(id, from, to)), ask(sourcesUrl(id, from, to)), perVideo(ask, [id], from, to), perVideo(ask, [id], out.from28, to)]);
      row.total = total.get(id) ?? null; row.last28 = last28.get(id) ?? null;
      out.points = retentionPoints(line, row.seconds); out.sources = sourcesFrom(sources); out.drop = biggestDrop(out.points, row.seconds);
      const at = openingSeconds(row.seconds), watch = watchingAt(out.points, at), beats = out.points.map((p) => p.versus).filter((x): x is number => x != null);
      out.opening = out.points.length && watch != null ? { seconds: at, watch } : null;
      out.versus = beats.length ? beats.reduce((n, x) => n + x, 0) / beats.length : null;
      if (!row.total && !out.points.length) out.problems.push(NO_DATA);
    }
  } catch (e) { out.problems.push(problemFor(e, space)); }
  out.text = videoText(out);
  return out;
}

/* ── Words and numbers ────────────────────────────────────────────────── */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** 2026-12-07… → "7 Dec", or "7 Dec 2026" with the year. */
export function dayName(iso: string, year = false): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ""}` : "no date";
}
/** Seconds as a video player shows them: 2:24, 1:02:05. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds + 1e-6)), two = (n: number) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
export const full = (n: Num | undefined) => (n == null ? "–" : Math.round(n).toLocaleString("en-GB"));
export const short = (n: Num | undefined) => (n == null ? "–" : n >= 999_500 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : full(n));
/** A share (0.52) or Google's own percent (52.3, whole = true) → "52%". A little is never shown as nothing. */
export const percent = (n: Num | undefined, whole = false) => { if (n == null) return "–"; const p = Math.round(whole ? n : n * 100); return n > 0 && !p ? "under 1%" : `${p}%`; };
export const plus = (n: Num | undefined, f = full) => (n == null ? "–" : n > 0 ? `+${f(n)}` : f(n));
export const dropWords = (d: Drop) => `${percent(d.before)} to ${percent(d.after)} in ${Math.max(1, Math.round(d.to - d.from))} s`;
/** Posted before the 28 days began, so the two sets of numbers differ. */
export const isOlder = (v: Pick<VideoRow, "posted">, from28: string | null) => !!from28 && v.posted.slice(0, 10) < from28;
export const openingWords = (o: { seconds: number; watch: number }) =>
  Math.round(o.watch * 100) > 100 ? `At ${clock(o.seconds)} it is at ${percent(o.watch)}, because people watch that part again.` : `At ${clock(o.seconds)}, ${percent(o.watch)} were still watching.`;
/** Under about 500 views a few people move the line by themselves: of made-up lines with no drop, up to 1 in 6 was given one at 500 views, 1 in 4 at 300. */
export const caution = (v: VideoRow) => { const n = v.total?.views ?? 0; return n < 500 ? `Only ${full(n)} views are counted so far, so a few people can make a drop.` : ""; };
/** Views, likes and comments since it was posted: the live counter first, else Google's slower one. */
export const sinceNumbers = (v: VideoRow): Stats => ({
  minutes: null, avgSeconds: null, avgPercent: null, subs: null, shares: null, ...v.total,
  views: v.live.views ?? v.total?.views ?? null, likes: v.live.likes ?? v.total?.likes ?? null, comments: v.live.comments ?? v.total?.comments ?? null,
});

const words = (s: Stats) => [`${full(s.views)} views`, `${percent(s.avgPercent, true)} watched on average${s.avgSeconds != null ? ` (${clock(s.avgSeconds)})` : ""}`, `${plus(s.subs)} subscribers`,
  `${full(s.minutes)} minutes watched`, `${full(s.likes)} likes`, `${full(s.comments)} comments`, `${full(s.shares)} shares`].join(", ");
const top = (r: Report) => [
  `${r.channel ? `${r.channel.name} on YouTube${r.channel.subscribers != null ? `, ${full(r.channel.subscribers)} subscribers` : ""}` : "YouTube numbers"}. Read ${dayName(r.madeAt, true)} at ${r.madeAt.slice(11, 16)} UTC.`,
  ...(r.dataTo ? [`Views, likes and comments since posting are live. The rest is counted up to ${dayName(r.dataTo, true)}.`] : []),
  ...r.problems.map((p) => `PROBLEM: ${p.title}. ${p.text}`),
];

/** The channel as short plain text, to paste into a chat. */
export function channelText(r: ChannelReport): string {
  return [
    ...top(r), "",
    ...(r.last28 && r.from28 && r.dataTo ? [`WHOLE CHANNEL, 28 days (${dayName(r.from28)} to ${dayName(r.dataTo)}): ${words(r.last28)}.`, ""] : []),
    ...(r.videos.length ? [`LATEST ${r.videos.length} VIDEOS, newest first, each since it was posted:`] : []),
    ...r.videos.map((v, i) => `${i + 1}. "${v.title}" (${dayName(v.posted, true)}, ${clock(v.seconds)} long, id ${v.id}): ${v.total ? words(sinceNumbers(v)) : `${full(v.live.views)} views, no detailed numbers yet`}.${
      isOlder(v, r.from28) && v.last28 ? ` In the 28 days: ${full(v.last28.views)} views, ${plus(v.last28.subs)} subscribers.` : ""}`),
    "", CLICK_RATE,
  ].join("\n").trim();
}

/** One video as short plain text: the numbers, the line every 2%, the biggest drop and where viewers came from. */
export function videoText(r: VideoReport): string {
  const v = r.video;
  if (!v) return top(r).join("\n");
  return [
    `"${v.title}" (posted ${dayName(v.posted, true)}, ${clock(v.seconds)} long, id ${v.id})`, ...top(r), "",
    `SINCE POSTED: ${v.total ? words(sinceNumbers(v)) : `${full(v.live.views)} views, no detailed numbers yet`}.`,
    ...(isOlder(v, r.from28) && v.last28 && r.from28 && r.dataTo ? [`LAST 28 DAYS (${dayName(r.from28)} to ${dayName(r.dataTo)}): ${words(v.last28)}.`] : []),
    ...(r.points.length ? [
      "", "WHO IS STILL WATCHING (share of views at each time; it goes up when people rewatch):", r.points.filter((_, i) => i % 2 === 0).map((p) => `${clock(p.seconds)} ${percent(p.watch)}`).join(", "),
      ...(r.opening ? [openingWords(r.opening)] : []),
      r.drop ? `Biggest drop after the start: at ${clock(r.drop.from)}, ${dropWords(r.drop)}.` : "No single big drop after the start.",
      ...(r.versus != null ? [`Holds viewers better than ${Math.round(r.versus * 100)} in 100 YouTube videos of the same length, on average.`] : []),
      ...(caution(v) ? [caution(v)] : []),
    ] : []),
    ...(r.sources.length ? ["", `WHERE VIEWERS CAME FROM: ${r.sources.map((s) => `${s.name} ${percent(s.share)} (${full(s.views)})`).join(", ")}.`] : []),
    "", CLICK_RATE,
  ].join("\n").trim();
}
