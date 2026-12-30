/**
 * YouTube's numbers.
 *
 * What a reading costs of the 10,000 units a day that the whole hub shares: 4. The channel, its newest 50 videos, their numbers, and the newest
 * 100 comments of the channel. Once an hour while something is young that is about 100 a day for one channel. Never one call for one video.
 * Once a day it goes on: every older video (2 units for 50 of them), and then YouTube Analytics, which has a limit of its own (one call each):
 * the channel day by day, watch time and followers for 200 videos at once, where viewers came from and when they left for a few videos, and the
 * first weeks of older ones, so those can be compared at the same age. Each part makes 8 calls at most and says where the next one goes on.
 *
 * Thumbnail views and click rate are not in Analytics. They come from the Reporting API: one file a day, which YouTube starts making once we ask
 * for it (up to 48 hours later, and 30 days back). We ask at the first reading, and take in six files a step.
 *
 * Analytics counts its days in California and is two to three days behind.
 */
import { addDays, dayOf, momentOf, niceDay } from "../../../shared/time";
import type * as T from "../../../shared/types";
import { Lost, Plain, forLog, type Step, type Syncing } from "../platform";
import { API, Google, REPORTS, Trouble, type Ask, type Login } from "./google";
import { turnedUp, underWay } from "./once";
import { isShort, linkTo, secondsOf, type Video } from "./youtube";

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, LA = "America/Los_Angeles";
/** Longest runs, so one channel can never keep the clock busy: 2,100 videos, 10 videos with their details and 64 with their first weeks, every day. */
const PAGES = 3, MOST_PAGES = 42, DETAILS = 10, EARLY = 64;
/** What is kept between readings: when the long parts were done, and what a person should know about them. */
interface Memo { all?: number; stats?: number; note?: string | null; /** The daily reach file: our order for it, the files taken in, and what a person should know. */ job?: string; seen?: string[]; since?: string; reachNote?: string | null }
const REPORTING = "https://youtubereporting.googleapis.com/v1/jobs", REACH = "channel_reach_basic_a1";
type Job = { id: string; reportTypeId: string }; type Sheet = { id: string; startTime: string; createTime: string; downloadUrl: string };
type Place =
  | { do: "pages"; list: string; token: string; n: number; left: string[]; sure: string | null; fans: number | null }
  | { do: "left"; left: string[]; sure: string | null; fans: number | null } | { do: "reach"; fans: number | null } | { do: "stats"; fans: number | null } | { do: "details" | "early"; ids: string[]; then?: string[] };
type Post = { externalId: string } & Partial<Pick<T.Published, "link" | "kind" | "title" | "caption" | "thumb" | "seconds" | "at">> & { numbers?: Partial<T.Numbers>; history?: { at: number; views: number }[] };
type Row = (string | number)[];
const count = (s: string | undefined) => { const n = Number(s ?? NaN); return Number.isFinite(n) && n >= 0 ? n : null; }, some = <V>(l: V[], n: number) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

export async function numbers(s: Syncing): Promise<void | { place: Step }> {
  const r = new Reading(s), p = s.place as Place | null; if (!p) return r.newest(); if (p.do === "pages") return r.pages(p); if (p.do === "left") return r.left(p);
  // The views are in by now. When only the statistics fail, that is a note on the account and not the end of it.
  try { return p.do === "reach" ? await r.reach(p.fans) : p.do === "stats" ? await r.stats(p.fans) : p.do === "details" ? await r.details(p.ids, p.then ?? []) : await r.early(p.ids); }
  catch (x) { if (x instanceof Lost) throw x; r.keep({ stats: s.e.now - 18 * HOUR, note: x instanceof Trouble && !(x.retry && x.reason !== "accessNotConfigured") ? x.message : r.memo.note }); if (!(x instanceof Plain)) console.warn("statistics", forLog(x)); r.save({ done: true, note: r.note }); }
}

class Reading {
  readonly e; readonly a; readonly yt; readonly login; memo: Memo; private readonly key;
  constructor(readonly s: Syncing) { this.e = s.e; this.a = s.account; this.login = s.login as unknown as Login; this.yt = new Google(s.e, s.account, this.login); this.key = `youtube:${s.account.id}`; this.memo = s.e.within((c) => c.meta<Memo>(this.key)) ?? {}; }
  keep(m: Memo) { this.memo = { ...this.memo, ...m }; this.e.within((c) => c.setMeta(this.key, this.memo)); }
  /** `done` also writes the note on the account, so only a whole reading says it. */
  save(o: Omit<Parameters<typeof this.e.do<"sync.save">>[1], "accountId">) { this.e.do("sync.save", { accountId: this.a.id, done: false, ...o }); }
  /** What people should know although everything works: a sign-in that ends by itself, or statistics that are turned off. */
  get note(): string | null { const l = this.e.login<Login>(this.a) ?? this.login; return l.stops ? `This sign-in ends on ${niceDay(dayOf(l.stops, this.e.space.tz))}, because the hub's Google app is still set to Testing. Set it to In production in Google Cloud, then connect once more.` : (this.memo.note ?? this.memo.reachNote ?? null); }
  private get known() { return this.s.posts.map((p) => p.externalId).filter((x): x is string => !!x); }

  /* ---- 4 units, every time */
  async newest(): Promise<void | { place: Step }> {
    const { e, a, yt } = this, ch = (await yt.call<{ items?: { id: string; snippet?: { customUrl?: string; thumbnails?: Record<string, { url?: string } | undefined> }; statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean }; contentDetails?: { relatedPlaylists?: { uploads?: string } } }[] }>("GET", `${API}/channels`, { q: { part: "snippet,statistics,contentDetails", mine: "true" } })).items?.[0];
    if (!ch) throw new Plain("YouTube didn't say anything about this channel.", true); if (ch.id !== a.externalId) throw new Lost(`This sign-in belongs to another channel than ${a.name}. Connect ${a.name} again.`);
    const fans = ch.statistics?.hiddenSubscriberCount ? null : count(ch.statistics?.subscriberCount), list = ch.contentDetails?.relatedPlaylists?.uploads ?? "", page = await this.page(list), got = await this.videos(page.ids), comments = await this.comments(), pic = ch.snippet?.thumbnails?.medium?.url ?? ch.snippet?.thumbnails?.default?.url;
    if (!this.memo.job) await this.order();
    this.save({ posts: this.rows(got), days: [{ day: dayOf(e.now, e.space.tz), followers: fans }], comments, profile: { ...(ch.snippet?.customUrl ? { handle: ch.snippet.customUrl } : {}), ...(pic ? { pictureUrl: pic } : {}) }, note: this.note, done: true });
    // Everything else once a day, or when a person asks for it.
    const since = e.now - (this.memo.all ?? 0); if (since < (this.s.asked ? HOUR : 20 * HOUR)) return;
    const left = this.known.filter((id) => !got.some((v) => v.id === id)), sure = got.find((v) => v.status.privacyStatus === "public")?.id ?? null; return { place: page.next ? { do: "pages", list, token: page.next, n: 1, left, sure, fans } : { do: "left", left, sure, fans } } satisfies { place: Place };
  }
  /** 1 unit. The newest 50 uploads, or the next 50. */
  private async page(list: string, token?: string): Promise<{ ids: string[]; next: string | null }> {
    if (!list) return { ids: [], next: null };
    try { const r = await this.yt.call<{ items?: { contentDetails?: { videoId?: string } }[]; nextPageToken?: string }>("GET", `${API}/playlistItems`, { q: { part: "contentDetails", playlistId: list, maxResults: 50, pageToken: token } }); return { ids: (r.items ?? []).map((i) => i.contentDetails?.videoId).filter((x): x is string => !!x), next: r.nextPageToken ?? null }; }
    // A channel that never uploaded anything has no such list.
    catch (x) { if (x instanceof Trouble && x.status === 404) return { ids: [], next: null }; throw x; }
  }
  /** 1 unit for up to 50 videos. */
  private async videos(ids: string[]): Promise<Video[]> { return ids.length ? ((await this.yt.call<{ items?: Video[] }>("GET", `${API}/videos`, { q: { part: "snippet,status,contentDetails,statistics,player", id: ids.join(","), maxHeight: 1000 } })).items ?? []).filter((v) => v.id && v.snippet && v.status) : []; }
  /** Public videos are posts of this account, whoever put them up. One that isn't public only counts when the hub knows it already. */
  private rows(l: Video[]): Post[] {
    const known = new Set(this.known), busy = new Set(underWay(this.e, this.a).map((t) => t.step!.id)), out = (v: Video) => v.status.privacyStatus === "public" && v.snippet.liveBroadcastContent !== "upcoming"; turnedUp(this.e, this.a, (s) => (l.some((v) => v.id === s.id && out(v)) ? {} : null));
    return l.filter((v) => known.has(v.id) || (out(v) && !busy.has(v.id))).map((v): Post => {
      const seconds = secondsOf(v.contentDetails?.duration), short = isShort(v) ?? (seconds != null && seconds <= 60), t = v.snippet.thumbnails, at = Date.parse(v.snippet.publishedAt), n = v.statistics;
      return { externalId: v.id, link: linkTo(v.id, short), kind: short ? "short" : "long", title: v.snippet.title, caption: v.snippet.description?.slice(0, 10_000), thumb: (short ? t?.medium?.url?.replace(/\/mqdefault(?=[^/]*$)/, "/frame0") : t?.medium?.url) ?? t?.default?.url ?? null, seconds, ...(Number.isNaN(at) ? {} : { at }), ...(n ? { numbers: { views: count(n.viewCount), likes: count(n.likeCount), comments: count(n.commentCount) } } : {}) };
    });
  }
  /** 1 unit. The newest 100 of the whole channel. Never a reason to stop: the numbers matter more. */
  private async comments() {
    const { a } = this; type One = { id: string; snippet: { authorDisplayName?: string; authorChannelId?: { value?: string }; textDisplay?: string; likeCount?: number; publishedAt?: string } };
    let r: { items?: { snippet?: { videoId?: string; topLevelComment?: One; totalReplyCount?: number }; replies?: { comments?: One[] } }[] };
    try { r = await this.yt.call("GET", `${API}/commentThreads`, { q: { part: "snippet,replies", allThreadsRelatedToChannelId: a.externalId!, order: "time", maxResults: 100, textFormat: "plainText" } }); } catch (x) { if (x instanceof Trouble && x.reason !== "quotaExceeded") return []; throw x; }
    const by = new Map<string, { externalId: string; author: string; text: string; likes: number; at: number; replies: number; replied: boolean }[]>(), own = (c: One) => c.snippet?.authorChannelId?.value === a.externalId;
    for (const t of r.items ?? []) { const top = t.snippet?.topLevelComment, video = t.snippet?.videoId, at = Date.parse(top?.snippet?.publishedAt ?? ""); if (!top || !video || Number.isNaN(at) || own(top)) continue; by.set(video, [...(by.get(video) ?? []), { externalId: top.id, author: (top.snippet.authorDisplayName || "Someone").slice(0, 200), text: (top.snippet.textDisplay ?? "").slice(0, 5000), likes: top.snippet.likeCount ?? 0, at, replies: t.snippet?.totalReplyCount ?? 0, replied: !!t.replies?.comments?.some(own) }]); }
    return [...by].slice(0, 60).map(([externalId, list]) => ({ externalId, list }));
  }

  /* ---- once a day: the older videos */
  async pages(p: Extract<Place, { do: "pages" }>): Promise<{ place: Step }> {
    let { token, n, sure } = p, next: string | null = token; const left = new Set(p.left);
    for (let i = 0; i < PAGES && next && n < MOST_PAGES; i++, n++) { const page = await this.page(p.list, token), got = await this.videos(page.ids); this.save({ posts: this.rows(got) }); for (const v of got) left.delete(v.id); sure ??= got.find((v) => v.status.privacyStatus === "public")?.id ?? null; next = page.next; if (next) token = next; }
    return { place: next && n < MOST_PAGES ? { ...p, token, n, left: [...left], sure } : ({ do: "left", left: [...left], sure, fans: p.fans } satisfies Place) };
  }
  /** Posts we know that are not in the channel's list (any more). `sure` is a video that is there for certain: when YouTube leaves that one out too, its answer means nothing. */
  async left(p: Extract<Place, { do: "left" }>): Promise<{ place: Step }> {
    const now = p.left.slice(0, 7 * 49), rest = p.left.slice(7 * 49);
    for (const ids of some(now, 49)) { const got = await this.videos([...(p.sure ? [p.sure] : []), ...ids]), here = new Set(got.map((v) => v.id)); this.save({ posts: this.rows(got.filter((v) => v.id !== p.sure)), gone: p.sure && here.has(p.sure) ? ids.filter((id) => !here.has(id)) : [] }); }
    if (rest.length) return { place: { ...p, left: rest } }; this.keep({ all: this.e.now }); return { place: { do: "reach", fans: p.fans } satisfies Place };
  }

  /* ---- thumbnail views and click rate */
  private async reporting<V>(method: string, url: string, o: Ask = {}): Promise<V> { const r = await this.yt.raw(method, url, o); if (r.ok) return (await r.json()) as V; throw await this.yt.trouble(r, REPORTING); }
  /** Asks YouTube to start making the file, once. Never a reason to stop the other numbers. */
  private async order(): Promise<string | null> {
    try {
      const have = ((await this.reporting<{ jobs?: Job[] }>("GET", REPORTING)).jobs ?? []).find((j) => j.reportTypeId === REACH), job = have ?? (await this.reporting<Job>("POST", REPORTING, { json: { reportTypeId: REACH, name: "reach" } }));
      this.keep({ job: job.id, reachNote: null }); return job.id;
    } catch (x) { this.quiet(x); return null; }
  }
  private quiet(x: unknown) { if (x instanceof Lost && !/Reporting/.test(x.message)) throw x; this.keep({ reachNote: x instanceof Plain || x instanceof Trouble || x instanceof Lost ? x.message : "The click rates could not be read. The hub will try again." }); if (!(x instanceof Plain)) console.warn("reach", forLog(x)); }
  async reach(fans: number | null): Promise<{ place: Step }> {
    const on = { place: { do: "stats", fans } satisfies Place };
    try {
      const job = this.memo.job ?? (await this.order()); if (!job) return on;
      const all: Sheet[] = []; let token: string | undefined;
      for (let i = 0; i < 2; i++) { const r: { reports?: Sheet[]; nextPageToken?: string } = await this.reporting("GET", `${REPORTING}/${job}/reports`, { q: { pageToken: token } }); all.push(...(r.reports ?? [])); token = r.nextPageToken; if (!token) break; }
      const seen = new Set(this.memo.seen ?? []), left = all.filter((f) => !seen.has(f.id)).sort((a, b) => a.startTime.localeCompare(b.startTime) || a.createTime.localeCompare(b.createTime)), now = left.slice(0, 6);
      if (!now.length) return on;
      const since = [this.memo.since, ...all.map((f) => dayOf(Date.parse(f.startTime), LA))].filter((d): d is string => !!d).sort()[0]!, known = new Set(this.known), by = new Map<string, Record<string, [number, number]>>();
      for (const f of now) {
        const r = await this.yt.raw("GET", f.downloadUrl); if (!r.ok) throw await this.yt.trouble(r, REPORTING);
        const [head = "", ...lines] = (await r.text()).trim().split(/\r?\n/), cols = head.split(","), at = (n: string) => cols.indexOf(n), v = at("video_id"), n = at("video_thumbnail_impressions"), c = at("video_thumbnail_impressions_ctr"), rows = lines.map((l) => l.split(",")), day = dayOf(Date.parse(f.startTime), LA);
        if (v < 0 || n < 0 || c < 0) throw new Plain("YouTube's click rate file doesn't look as expected.", true);
        // A share (0.045) or a percentage (4.5): Google doesn't say which, so the file itself does.
        const per = rows.some((x) => Number(x[c]) > 1) ? 100 : 1;
        for (const x of rows) { const id = x[v]!, seenBy = Number(x[n]), rate = Number(x[c]) / per; if (!known.has(id) || !Number.isFinite(seenBy) || !Number.isFinite(rate)) continue; const days = by.get(id) ?? {}; days[day] = [seenBy, rate]; by.set(id, days); }
      }
      for (const part of some([...by], 300)) this.save({ details: part.map(([externalId, days]) => ({ externalId, kind: "reach" as const, data: { since, days } })) });
      this.keep({ seen: [...seen, ...now.map((f) => f.id)].slice(-400), since, reachNote: null });
      return left.length > now.length ? { place: { do: "reach", fans } satisfies Place } : on;
    } catch (x) { this.quiet(x); return on; }
  }

  /* ---- once a day: YouTube Analytics */
  private async report(q: NonNullable<Ask["q"]>): Promise<{ row: Row; of: (name: string) => number | null }[]> {
    const r = await this.yt.raw("GET", REPORTS, { q: { ids: "channel==MINE", ...q } }); if (!r.ok) { const x = await this.yt.trouble(r, REPORTS); throw x instanceof Lost && r.status === 403 ? new Trouble(x.message, "forbidden", 403) : x; }
    let b: { columnHeaders?: { name?: string }[]; rows?: Row[] } = {}; try { b = (await r.json()) as typeof b; } catch { throw new Plain("YouTube's statistics didn't come through.", true); }
    const at = new Map((b.columnHeaders ?? []).map((c, i) => [c.name, i])); return (b.rows ?? []).map((row) => ({ row, of: (name) => { const v = row[at.get(name) ?? -1]; return typeof v === "number" ? v : null; } }));
  }
  async stats(fans: number | null): Promise<void | { place: Step }> {
    const { e, a } = this, today = dayOf(e.now, LA), first = !this.memo.stats, days = await this.report({ dimensions: "day", metrics: "views,estimatedMinutesWatched,subscribersGained,subscribersLost", startDate: addDays(today, first ? -365 : -10), endDate: today, sort: "day" });
    // The first time, the followers of the past year too: today's number, minus what came and plus what left since.
    let left = first ? fans : null; const net = (d: (typeof days)[number]) => (d.of("subscribersGained") ?? 0) - (d.of("subscribersLost") ?? 0), out = days.reverse().map((d) => { const day = String(d.row[0]), followers = left; if (left != null) left = Math.max(0, left - net(d)); return { day, views: d.of("views"), minutes: d.of("estimatedMinutesWatched"), ...(followers != null && day < addDays(today, -1) ? { followers } : {}) }; }).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d.day));
    const posts: Post[] = [];
    for (const l of some(this.s.posts.filter((p) => p.externalId), 200).slice(0, 5)) for (const v of await this.report({ dimensions: "video", metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,shares,subscribersGained,subscribersLost", filters: `video==${l.map((p) => p.externalId).join(",")}`, startDate: dayOf(Math.min(...l.map((p) => p.at)), LA), endDate: today, sort: "-views", maxResults: 200 })) {
      const pct = v.of("averageViewPercentage"); posts.push({ externalId: String(v.row[0]), numbers: { minutes: v.of("estimatedMinutesWatched"), avgSeconds: v.of("averageViewDuration"), avgPct: pct == null ? null : pct / 100, shares: v.of("shares"), follows: (v.of("subscribersGained") ?? 0) - (v.of("subscribersLost") ?? 0) } });
    }
    this.save({ days: out, posts }); this.keep({ stats: e.now, note: null });
    /* Which videos are next? Where viewers came from settles in about three days, and is read again after ten days and after a month. */
    const ids = (sql: string, ...x: number[]) => e.db.all<{ id: string }>(`SELECT p.externalId id FROM published p ${sql}`, a.id, ...x).map((r) => r.id), due = `CASE WHEN ${e.now}-p.at>=${31 * DAY} THEN ${31 * DAY} WHEN ${e.now}-p.at>=${10 * DAY} THEN ${10 * DAY} ELSE ${3 * DAY} END`;
    const more = ids(`LEFT JOIN details d ON d.publishedId=p.id AND d.kind='traffic' WHERE p.accountId=? AND p.goneAt IS NULL AND p.externalId IS NOT NULL AND p.at<CASE p.kind WHEN 'long' THEN ? ELSE ? END AND coalesce(p.views,0)>=50 AND coalesce(d.at,0)<p.at+${due} ORDER BY p.at DESC LIMIT ${DETAILS}`, e.now - DAY, e.now - 3 * DAY);
    // A reading of nothing at the very moment it went out says that its first weeks were asked for.
    const early = ids(`WHERE p.accountId=? AND p.goneAt IS NULL AND p.externalId IS NOT NULL AND p.at<? AND coalesce(p.views,0)>0 AND (p.v1 IS NULL OR p.v3 IS NULL OR (p.v7 IS NULL AND p.at<?) OR (p.v28 IS NULL AND p.at<?)) AND NOT EXISTS (SELECT 1 FROM snaps s WHERE s.publishedId=p.id AND s.at=p.at) ORDER BY p.at DESC LIMIT ${EARLY}`, e.now - 6 * DAY, e.now - 10 * DAY, e.now - 31 * DAY);
    if (more.length) return { place: { do: "details", ids: more, then: early } satisfies Place }; if (early.length) return { place: { do: "early", ids: early } satisfies Place };
  }
  /** 4 calls for one video: where it lost people, where they came from, where they live and who they are. */
  async details(ids: string[], then: string[]): Promise<void | { place: Step }> {
    const e = this.e, endDate = dayOf(e.now, LA), of = new Map(this.s.posts.map((p) => [p.externalId, p])), out: { externalId: string; kind: Exclude<T.Detail["kind"], "changes">; data: Row[] }[] = [];
    for (const id of ids.slice(0, 2)) {
      const p = of.get(id); if (!p) continue; const q = { filters: `video==${id}`, startDate: dayOf(p.at, LA), endDate }, rows = async (o: NonNullable<Ask["q"]>) => (await this.report({ ...q, ...o })).map((r) => r.row);
      out.push({ externalId: id, kind: "retention", data: await rows({ dimensions: "elapsedVideoTimeRatio", metrics: "audienceWatchRatio" }) }, { externalId: id, kind: "traffic", data: await rows({ dimensions: "insightTrafficSourceType", metrics: "views", sort: "-views" }) },
        { externalId: id, kind: "countries", data: await rows({ dimensions: "country", metrics: "views", sort: "-views", maxResults: 25 }) }, { externalId: id, kind: "audience", data: await rows({ dimensions: "ageGroup,gender", metrics: "viewerPercentage" }) });
    }
    this.save({ details: out }); const left = ids.slice(2); if (left.length) return { place: { do: "details", ids: left, then } satisfies Place }; if (then.length) return { place: { do: "early", ids: then } satisfies Place };
  }
  /** 1 call for one video: its views day by day for the first six weeks, added up. The last three days are left out, they are not complete.
   *  Days end at midnight there, so the moment it was one day old lies inside a day: that one is read in between. */
  async early(ids: string[]): Promise<void | { place: Step }> {
    const e = this.e, of = new Map(this.s.posts.map((p) => [p.externalId, p])), posts: Post[] = [], till = addDays(dayOf(e.now, LA), -3);
    for (const id of ids.slice(0, 8)) {
      const p = of.get(id); if (!p) continue; const from = dayOf(p.at, LA), end = addDays(from, 42); let sum = 0;
      const days = await this.report({ filters: `video==${id}`, dimensions: "day", metrics: "views", startDate: from, endDate: end < till ? end : till, sort: "day" });
      const all = days.map((d) => ({ at: momentOf(addDays(String(d.row[0]), 1), "00:00", LA), views: (sum += d.of("views") ?? 0) })), one = p.at + DAY, i = all.findIndex((x) => x.at > one), a = all[i - 1], b = all[i];
      if (a && b && b.at - a.at <= 1.1 * DAY && a.at < one) all.splice(i, 0, { at: one, views: Math.round(a.views + ((b.views - a.views) * (one - a.at)) / (b.at - a.at)) });
      posts.push({ externalId: id, history: [{ at: p.at, views: 0 }, ...all] });
    }
    this.save({ posts }); const left = ids.slice(8); if (left.length) return { place: { do: "early", ids: left } satisfies Place };
  }
}
