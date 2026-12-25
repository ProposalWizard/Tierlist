/**
 * The numbers of an Instagram account and of a Facebook Page.
 *
 * Meta takes up to fifty questions in one request and answers each by itself, so a reading is three requests: the account with its newest
 * posts, the comments where there are new ones, and the statistics of what is still moving. Meta counts the questions, not the requests: 2 to
 * 60 of them for one reading, once an hour while something is young. It allows 4,800 a day for every time somebody saw something of the
 * account that day (on a Page: for everybody who did something there), and says how much is used up. Above three quarters of it the hub only
 * reads which posts there are. Once a day it goes on: all older posts (25 to 50 in a request), the days of the account, and on a Page where
 * viewers left. Every part makes 8 requests at most, and says where the next one goes on.
 *
 * What Meta doesn't know yet is missing from its answer, it is not a zero. Statistics are up to two days behind, and its days are California's.
 */
import { addDays, dayOf, momentOf } from "../../../shared/time";
import { idFromLink } from "../../../shared/link";
import type * as T from "../../../shared/types";
import { sentText } from "../../../shared/words";
import { Lost, Plain, type Step, type Syncing } from "../platform";
import { facebookLink, timeOf, videoLink } from "./facebook";
import { isId, Meta, NotAllowed, Trouble, type Json, type Login } from "./graph";
import { ownUploads, turnedUp, underWay } from "./once";

const HOUR = 3_600_000, DAY = 24 * HOUR, LA = "America/Los_Angeles";
/** One account never keeps the clock busy: 40 times the next page a day at most. A batch takes 50 questions. */
const MOST_PAGES = 40, BATCH = 50, TALKS = 20;
interface Memo { /** When all posts were read. */ all?: number; /** When the days of the account were read. */ days?: number; note?: string | null }
type After = Record<string, string>;
type Place = { do: "pages"; after: After; n: number; left: string[]; sure: string | null } | { do: "left"; left: string[]; sure: string | null } | { do: "days" } | { do: "curves" };
type Save = { externalId: string; otherIds: string[]; at: number; link: string | null; kind: T.Published["kind"]; caption: string } & Partial<Pick<T.Published, "title" | "thumb" | "seconds">> & { numbers?: Partial<T.Numbers> };
interface Ask { path: string; q?: Record<string, string | number> }
/** One post as the platform lists it, and what else to ask about it. */
interface Seen { save: Save; asks: Ask[]; /** What the answers say, by the name of the number. */ read: (of: (name: string) => unknown) => Partial<T.Numbers>; /** When Meta doesn't take a question for this one, a smaller one. */ less?: Ask; /** Its statistics came back just now. */ fresh?: boolean }
type Talk = { externalId: string; list: { externalId: string; author: string; text: string; likes: number; at: number; replies: number; replied: boolean }[] };

const some = <V>(l: V[], n: number) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null), sum = (v: unknown) => (v && typeof v === "object" ? Object.values(v).reduce<number>((n, x) => n + (num(x) ?? 0), 0) : num(v));
/** `{name: …, values: [{value}]}`, or for some `{total_value: {value}}`. */
const named = (l: Json[]) => { const m = new Map<string, unknown>(); for (const r of l) for (const x of (r.data as { name?: string; values?: { value?: unknown }[]; total_value?: { value?: unknown } }[] | undefined) ?? []) { const v = x.values?.length ? x.values.at(-1)!.value : x.total_value?.value; if (x.name && v !== undefined) m.set(x.name, v); } return (name: string) => m.get(name); };
const many = (v: unknown) => num((v as { summary?: { total_count?: number } } | undefined)?.summary?.total_count), listOf = (r: Json) => (r.data as Json[] | undefined) ?? [], nextOf = (r: Json) => { const p = r.paging as { next?: string; cursors?: { after?: string } } | undefined; return p?.next ? (p.cursors?.after ?? "") : ""; };
/** Meta's days end at midnight in California: seven or eight in the morning here, on the day after. */
const dayOfEnd = (end: unknown) => { const t = typeof end === "string" ? timeOf(end) : null; return t == null ? null : dayOf(t - 12 * HOUR, LA); };
const text = (v: unknown) => (typeof v === "string" ? v : ""), link = (s: string) => (/^https:\/\//.test(s) && s.length <= 2000 ? s : /^http:\/\/127\.0\.0\.1/.test(s) ? s : null);

/** What is the same for both: when to read what, and how to keep it. */
abstract class Reading {
  readonly e; readonly a; readonly meta; memo: Memo; private readonly key; private again = true;
  constructor(readonly s: Syncing) {
    this.e = s.e; this.a = s.account; const login = s.login as unknown as Login; this.meta = new Meta(s.e, s.account, login); this.key = `${s.account.platform}:${s.account.id}`; this.memo = s.e.within((c) => c.meta<Memo>(this.key)) ?? {};
    // Somebody connected it again: what wasn't allowed before may be allowed now, and nobody waits a day to see that.
    if (!s.place && (login.since ?? 0) > (this.memo.all ?? Infinity)) this.keep({ all: undefined, note: null });
  }
  protected abstract readonly profile: Ask;
  /** The lists its posts are in. */ protected abstract readonly lists: Record<string, Ask>;
  protected abstract about(p: Json): { followers: number | null; handle: string | null; url: string | null; pictureUrl: string | null };
  protected abstract posts(lists: Record<string, Json[]>): Seen[];
  /** Which of these did the hub put there with this step? */ protected abstract which(step: Step, t: T.Target, l: Seen[]): Seen | undefined;
  protected abstract talk(id: string): Ask; protected abstract comment(c: Json): Talk["list"][number] | null;
  /** The days since `from`, or as far back as it goes. */ protected abstract days(from: number | null): Promise<void>;

  keep(m: Memo) { this.memo = { ...this.memo, ...m }; this.e.within((c) => c.setMeta(this.key, this.memo)); }
  /** `done` also writes the note on the account, so only the end of the first part says it. */
  save(o: Omit<Parameters<typeof this.e.do<"sync.save">>[1], "accountId">) { this.e.do("sync.save", { accountId: this.a.id, done: false, ...o }); }
  async run(p: Place | null): Promise<void | { place: Step }> {
    if (!p) return this.newest(); if (p.do === "pages") return this.pages(p); if (p.do === "left") return this.left(p);
    // The posts are in by now. When only this fails, it is a note on the account and not the end of it.
    try { if (p.do === "days") { await this.days(this.memo.days ?? null); this.keep({ days: this.e.now, note: null }); return { place: { do: "curves" } satisfies Place }; } return await this.curves(); }
    catch (x) { if (x instanceof Lost && !(x instanceof NotAllowed)) throw x; this.refused(x, "the statistics"); if (!(x instanceof Plain || x instanceof Lost)) console.warn("statistics", x instanceof Error ? `${x.name}: ${x.message}` : String(x)); this.save({ done: true, note: this.memo.note ?? null }); }
  }
  /** Only what a person can do something about is worth a note. */
  protected refused(x: unknown, what: string) { if (!(x instanceof NotAllowed)) return; const note = `Facebook doesn't let the hub read ${what} of ${this.a.name}. Connect it again, leave everything switched on there, and make sure you may see the Page's insights.`; if (this.memo.note !== note) this.keep({ note }); }
  protected get known() { return this.s.posts.map((p) => p.externalId).filter((x) => isId(x)); }

  /** Many questions, 50 in a request. What fails by itself is an error in the list. What Meta didn't get to is asked once more, once in a part. */
  protected async ask(l: Ask[]): Promise<(Json | Error)[]> {
    const out: (Json | Error)[] = []; for (const x of some(l, BATCH)) out.push(...(await this.meta.many(x)));
    const missed = out.flatMap((r, i) => (r instanceof Trouble && r.retry && !r.sure ? [i] : [])).slice(0, BATCH); if (missed.length && this.again) { this.again = false; const more = await this.meta.many(missed.map((i) => l[i]!)); missed.forEach((i, n) => { out[i] = more[n]!; }); } return out;
  }
  /** The one that everything hangs on. */
  protected sure(x: Json | Error | undefined): Json { if (x && !(x instanceof Error)) return x; throw x ?? new Error("no answer"); }

  /* ---- every time: 1 to 3 requests, and up to 8 once a day */
  private async newest(): Promise<void | { place: Step }> {
    const { e, a } = this, names = Object.keys(this.lists), [first, ...rest] = await this.ask([this.profile, ...Object.values(this.lists)]);
    if (first instanceof Trouble && first.code === 100 && first.sub === 33) throw new Lost(a.platform === "instagram" ? `Instagram doesn't show ${a.name} to the hub any more. See in the Instagram app that it is still a professional account and still tied to its Page (Edit profile, Page), then connect it again.` : `Facebook doesn't show ${a.name} to the hub any more. See on Facebook that the Page is still there, then connect it again.`);
    const me = this.about(this.sure(first)), got = this.read(names, rest), every = this.posts(got.lists); this.adopt(every);
    turnedUp(e, a, (s, t) => { const m = this.which(s, t, every); return m ? { asked: s.asked ?? e.now, first: s.first ?? m.save.at, ...(s.id || s.post || s.media ? {} : { [a.platform === "instagram" ? "media" : "post"]: m.save.externalId }) } : null; });
    // Out, but the hub is still busy with it: it says so itself in a moment.
    const busy = new Set(underWay(e, a).map((t) => this.which(t.step!, t, every))), l = every.filter((x) => !busy.has(x));
    const old = new Map(this.s.posts.map((p) => [p.externalId, p])), tight = this.meta.used >= 75, all = !tight && e.now - (this.memo.all ?? 0) >= (this.s.asked ? HOUR : 20 * HOUR);
    // What is young is still moving, and so is something old that people are talking about again.
    const age = (x: Seen) => e.now - x.save.at, said = (x: Seen) => (x.save.numbers?.comments ?? 0) > 0 && (!this.memo.all || x.save.numbers!.comments !== (old.get(x.save.externalId)?.comments ?? null)), moving = tight ? [] : l.filter((x) => age(x) < 3 * DAY || said(x)); let talks: Talk[] = [];
    try { talks = await this.talks(moving.filter((x) => said(x) || ((x.save.numbers?.comments ?? 0) > 0 && age(x) < DAY)).slice(0, TALKS)); await this.stats(all ? l.filter((x) => moving.includes(x) || this.due(x)) : moving); }
    // Whatever happens to the rest, what came back already is kept.
    finally { this.keepPosts(l); this.save({ comments: talks, days: [{ day: dayOf(e.now, e.space.tz), followers: me.followers }], profile: { ...(me.handle ? { handle: me.handle } : {}), ...(me.url ? { url: me.url } : {}), ...(me.pictureUrl ? { pictureUrl: me.pictureUrl } : {}) } }); }
    this.save({ done: true, note: this.memo.note ?? null });
    // Everything else once a day, or when a person asks for it.
    if (!all) return; const here = new Set(l.flatMap((x) => [x.save.externalId, ...x.save.otherIds])), left = this.known.filter((id) => !here.has(id)), sure = l[0]?.save.externalId ?? null; return { place: Object.keys(got.after).length ? { do: "pages", after: got.after, n: 1, left, sure } : { do: "left", left, sure } } satisfies { place: Place };
  }
  /** What came back for each list, and where each goes on. The first list has to be there, the others are allowed to fail. */
  private read(names: string[], answers: (Json | Error)[]) {
    const lists: Record<string, Json[]> = {}, after: After = {}; names.forEach((name, i) => { const r = answers[i]; if (r instanceof Error || !r) { if (name === Object.keys(this.lists)[0]) this.sure(r); return; } lists[name] = listOf(r); const n = nextOf(r); if (n) after[name] = n; }); return { lists, after };
  }
  /** Views are drawn as a line, so a post whose views were not read this time keeps all of its numbers from before. */
  private keepPosts(l: Seen[]) { const had = new Set(this.s.posts.filter((p) => p.views != null).map((p) => p.externalId)); this.save({ posts: l.map(({ save, fresh }) => (!fresh && had.has(save.externalId) ? { ...save, numbers: undefined } : save)) }); }
  /** The first month every day. After that once a week, each post on a day of its own. */
  private due(x: Seen) { const age = this.e.now - x.save.at; return !this.memo.all || age < 35 * DAY || Math.floor(this.e.now / DAY) % 7 === Number(/\d$/.exec(x.save.externalId)?.[0] ?? 0) % 7; }
  /** The statistics of these, put with what the list said already. */
  private async stats(l: Seen[]): Promise<void> {
    if (!l.length) return; const put = (x: Seen, got: (Json | Error)[]) => { for (const r of got) this.refused(r, "the statistics"); const ok = got.filter((r): r is Json => !(r instanceof Error)); if (!ok.length) return; const n = x.read(named(ok)); if (n.views != null) x.fresh = true; x.save.numbers = { ...x.save.numbers, ...Object.fromEntries(Object.entries(n).filter(([, v]) => v != null)) }; };
    const answers = await this.ask(l.flatMap((x) => x.asks)); let i = 0; const again: Seen[] = [];
    for (const x of l) { const got = answers.slice(i, (i += x.asks.length)); put(x, got); if (x.less && got.some((r) => r instanceof Trouble && r.code === 100 && r.sub !== 33 && r.sub !== 2108006)) again.push(x); }
    if (again.length) { const more = await this.ask(again.map((x) => x.less!)); again.forEach((x, n) => put(x, [more[n]!])); }
  }
  private async talks(l: Seen[]): Promise<Talk[]> {
    if (!l.length) return []; const out: Talk[] = [], answers = await this.ask(l.map((x) => this.talk(x.save.externalId)));
    l.forEach((x, i) => { const r = answers[i]!; if (r instanceof Error) return this.refused(r, "the comments"); const list = listOf(r).map((c) => this.comment(c)).filter((c): c is Talk["list"][number] => !!c); if (list.length) out.push({ externalId: x.save.externalId, list }); }); return out;
  }
  /** The same words, the same kind, and about then. */
  protected alike(l: Seen[], kind: T.Published["kind"], t: T.Target | null, words: string | null, from: number, to: number, not: Set<string>) { const same = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim(), all = t ? sentText(this.a.platform, kind, t.words).text : words; return l.find(({ save: x }) => !not.has(x.externalId) && x.kind === kind && x.at > from && x.at < to && same(x.caption) === same(all)); }
  /** The hub asked for this one and never heard its number. Not one that belongs to another post of the hub. */
  protected unnamed(t: T.Target, s: { first?: number; asked?: number }, l: Seen[]) { const p = this.e.t.posts.get(t.postId); return p && s.asked ? this.alike(l, p.kind, t, null, (s.first ?? s.asked) - 60_000, s.asked + HOUR, new Set(this.s.posts.filter((x) => x.targetId && x.targetId !== t.id).map((x) => x.externalId ?? ""))) : undefined; }
  /** Instagram doesn't always say what a post of ours is called. Then this is the moment it is found. */
  private adopt(l: Seen[]) {
    const known = new Set(this.known);
    for (const p of this.s.posts.filter((x) => !x.externalId && x.source === "hub")) {
      const t = p.targetId ? this.e.t.targets.get(p.targetId) : null, m = this.alike(l, p.kind, t, p.caption, p.at - 5 * 60_000, p.at + 5 * 60_000, known); if (!m) continue; known.add(m.save.externalId);
      this.e.within((c) => { const to = { externalId: m.save.externalId, link: p.link ?? m.save.link }; c.t.published.patch(p.id, to); if (t) c.t.targets.patch(t.id, to); });
    }
  }

  /* ---- once a day: the older posts */
  private async pages(p: Extract<Place, { do: "pages" }>): Promise<{ place: Step }> {
    const names = Object.keys(p.after).filter((k) => this.lists[k]), got = this.read(names, await this.ask(names.map((k) => ({ path: this.lists[k]!.path, q: { ...this.lists[k]!.q, after: p.after[k]! } })))), l = this.posts(got.lists); await this.stats(l.filter((x) => this.due(x))); this.keepPosts(l);
    const here = new Set(l.flatMap((x) => [x.save.externalId, ...x.save.otherIds])), left = p.left.filter((id) => !here.has(id)), n = p.n + 1; return { place: Object.keys(got.after).length && n < MOST_PAGES ? ({ ...p, after: got.after, n, left } satisfies Place) : ({ do: "left", left, sure: p.sure } satisfies Place) };
  }
  /** Posts we know that are not in the lists (any more), asked for one by one. `sure` is one that is there for certain: when Meta can't find that one either, its answer means nothing. */
  private async left(p: Extract<Place, { do: "left" }>): Promise<{ place: Step }> {
    const now = p.left.slice(0, 4 * (BATCH - 1)), rest = p.left.slice(now.length); if (p.sure) for (const ids of some(now, BATCH - 1)) { const [sure, ...l] = await this.ask([p.sure, ...ids].map((path) => ({ path, q: { fields: "id" } }))); if (sure instanceof Error) break; this.save({ gone: ids.filter((_, i) => { const r = l[i]; return r instanceof Trouble && r.code === 100 && r.sub === 33; }) }); }
    if (rest.length) return { place: { ...p, left: rest } }; this.keep({ all: this.e.now }); return { place: { do: "days" } satisfies Place };
  }
  protected async curves(): Promise<void> { /* Instagram has none. */ }
}

/** How many days to read: the ones since last time and two more, because Meta still changes those. */
const again = (since: number, least: number, most: number) => Math.min(most, Math.max(least, Math.ceil(since / DAY) + 3));

/* ------------------------------------------------------------ Instagram */
/** Meta doesn't say in what it counts watch time. Everybody finds milliseconds; nobody watches a Reel for a quarter of an hour on average, and nobody for less than a second. */
const seconds = (v: unknown) => { const n = num(v); return n == null ? null : n > 900 ? n / 1000 : n; };
class Insta extends Reading {
  protected readonly profile = { path: this.meta.me, q: { fields: "username,name,profile_picture_url,followers_count" } };
  protected readonly lists: Record<string, Ask> = { media: { path: `${this.meta.me}/media`, q: { fields: "id,caption,media_type,media_product_type,permalink,timestamp,thumbnail_url,media_url,like_count,comments_count", limit: 50 } } };
  protected about(p: Json) { const name = text(p.username); return { followers: num(p.followers_count), handle: name ? `@${name}` : null, url: /^[\w.]{1,40}$/.test(name) ? `https://www.instagram.com/${name}/` : null, pictureUrl: link(text(p.profile_picture_url)) }; }
  protected posts(l: Record<string, Json[]>): Seen[] {
    const lengths = new Map(this.s.posts.map((p) => [p.externalId, p.seconds])); return (l.media ?? []).flatMap((m): Seen[] => {
      const id = text(m.id), at = timeOf(text(m.timestamp)), what = text(m.media_product_type), to = text(m.permalink); if (!isId(id) || at == null || what === "STORY" || what === "AD") return [];
      const reel = what === "REELS", url = /^https:\/\/(www\.)?instagram\.com\//.test(to) ? to : null, code = url ? idFromLink(url) : null, base = "views,reach,saved,shares";
      return [{
        save: { externalId: id, otherIds: code ? [code] : [], at, link: url, kind: reel || m.media_type === "VIDEO" ? "short" : "static", caption: text(m.caption).slice(0, 10_000), thumb: link(text(m.thumbnail_url)) ?? (m.media_type === "VIDEO" ? null : link(text(m.media_url))), numbers: { likes: num(m.like_count), comments: num(m.comments_count) } },
        asks: [{ path: `${id}/insights`, q: { metric: `${base},${reel ? "ig_reels_avg_watch_time,reels_skip_rate" : "follows"}` } }], less: { path: `${id}/insights`, q: { metric: base } },
        // Instagram never says how long a Reel is. The hub knows it of the ones it posted, and then it also knows how much of it people watch.
        read: (of) => { const skip = num(of("reels_skip_rate")), avg = seconds(of("ig_reels_avg_watch_time")), long = lengths.get(id); return { views: num(of("views")), reach: num(of("reach")), saves: num(of("saved")), shares: num(of("shares")), follows: num(of("follows")), avgSeconds: avg, avgPct: avg != null && long ? Math.min(1, avg / long) : null, skipRate: skip == null ? null : skip > 1 ? skip / 100 : skip }; },
      }];
    });
  }
  /** Its container doesn't say what the post is called. */
  protected which(s: Step, t: T.Target, l: Seen[]) { return s.media ? l.find((x) => x.save.externalId === s.media) : this.unnamed(t, s, l); }
  protected talk(id: string): Ask { return { path: `${id}/comments`, q: { fields: "id,text,timestamp,username,from,like_count,replies{id,from,username}", limit: 50 } }; }
  protected comment(c: Json) {
    const by = (x: Json) => ({ id: text((x.from as Json | undefined)?.id), name: text((x.from as Json | undefined)?.username) || text(x.username) }), own = (x: Json) => { const w = by(x); return w.id === this.a.externalId || (!!w.name && `@${w.name}` === this.a.handle); }, at = timeOf(text(c.timestamp)), replies = listOf((c.replies as Json | undefined) ?? {});
    return !isId(text(c.id)) || at == null || own(c) ? null : { externalId: text(c.id), author: (by(c).name || "Someone").slice(0, 200), text: text(c.text).slice(0, 5000), likes: num(c.like_count) ?? 0, at, replies: replies.length, replied: replies.some(own) };
  }
  /** One request with up to 31 questions: views are only told as a sum, so every day is a question of its own. Four weeks the first time, and after that what is new, with the last days once more. */
  protected async days(from: number | null) {
    const today = dayOf(this.e.now, LA), n = from == null ? 29 : again(this.e.now - from, 4, 29), at = (day: string) => Math.floor(momentOf(day, "00:00", LA) / 1000), days = Array.from({ length: n }, (_, i) => addDays(today, i - n)), path = `${this.meta.me}/insights`, range = { since: at(days[0]!), until: at(today) };
    const [reach, fans, ...views] = await this.ask([{ path, q: { metric: "reach", period: "day", metric_type: "time_series", ...range } }, { path, q: { metric: "active_follower_count", period: "day", metric_type: "time_series", ...range } }, ...days.map((d) => ({ path, q: { metric: "views", period: "day", metric_type: "total_value", since: at(d), until: at(addDays(d, 1)) - 1 } }))]);
    const row = new Map(days.map((day) => [day, { day } as { day: string; reach?: number; followers?: number; views?: number }])); if (reach instanceof Error) throw reach;
    // Under a hundred followers Instagram leaves out how many there were each day. Then they are only known from the day the hub came.
    for (const [r, k] of [[reach, "reach"], [fans, "followers"]] as const) if (r && !(r instanceof Error)) for (const v of ((listOf(r)[0]?.values as { value?: unknown; end_time?: string }[] | undefined) ?? [])) { const d = row.get(dayOfEnd(v.end_time) ?? ""), x = num(v.value); if (d && x != null) d[k] = x; }
    views.forEach((r, i) => { const x = r instanceof Error ? null : num(named([r])("views")); if (x != null) row.get(days[i]!)!.views = x; }); this.save({ days: [...row.values()].filter((d) => Object.keys(d).length > 1) });
  }
}

/* ------------------------------------------------------------ a Page */
const COUNTS = "comments.limit(0).summary(true)", CLIP = `id,title,description,created_time,length,permalink_url,picture,status,likes.limit(0).summary(true),${COUNTS}`;
const REEL = "fb_reels_total_plays,blue_reels_play_count,post_video_avg_time_watched,post_video_view_time,post_video_followers,post_video_likes_by_reaction_type,post_video_social_actions", LONG = "total_video_views,total_video_avg_time_watched,total_video_view_total_time,total_video_reactions_by_type_total,total_video_stories_by_action_type";
const isReel = (p: { link: string | null }) => /\/reel\//.test(p.link ?? "");
/** Whether a video is out, when Facebook says so. About old ones it may have nothing to say. */
const saysOut = (v: Json): boolean | null => { const s = v.status as { video_status?: string; publishing_phase?: { status?: string; publish_status?: string } } | undefined, o = s?.publishing_phase, is = o?.publish_status ?? o?.status; return is ? /^(published|completed?)$/.test(is) : ["uploading", "upload_complete", "upload_failed", "error", "expired"].includes(s?.video_status ?? "") ? false : null; };
class Page extends Reading {
  protected readonly profile = { path: this.meta.me, q: { fields: "name,username,link,followers_count,fan_count,picture{url}" } };
  /** A video is in two lists, as a post and as a video. It counts as the video: that is the number the hub gets when it puts one out. */
  protected readonly lists: Record<string, Ask> = {
    published_posts: { path: `${this.meta.me}/published_posts`, q: { fields: `id,message,created_time,permalink_url,full_picture,shares,reactions.limit(0).summary(true),${COUNTS},attachments{media_type,target{id}}`, limit: 25 } },
    video_reels: { path: `${this.meta.me}/video_reels`, q: { fields: CLIP, limit: 25 } }, videos: { path: `${this.meta.me}/videos`, q: { fields: CLIP, limit: 25 } },
  };
  protected about(p: Json) { const name = text(p.username); return { followers: num(p.followers_count) ?? num(p.fan_count), handle: name ? `@${name}` : null, url: facebookLink(text(p.link)), pictureUrl: link(text(((p.picture as Json | undefined)?.data as Json | undefined)?.url)) }; }
  protected posts(l: Record<string, Json[]>): Seen[] {
    const reels = new Set((l.video_reels ?? []).map((v) => v.id)), clips = new Map([...(l.videos ?? []), ...(l.video_reels ?? [])].map((v) => [text(v.id), v])), used = new Set<string>(), out: Seen[] = [], known = new Map(this.s.posts.map((p) => [p.externalId, p]));
    const one = (post: Json | null, clip: Json | null, id: string): Seen | null => {
      const x = clip ?? post!, at = timeOf(text(x.created_time)), postId = text(post?.id); if (!isId(id) || at == null || used.has(id)) return null; used.add(id); const url = facebookLink(text(clip?.permalink_url)) ?? facebookLink(text(post?.permalink_url)), video = !!clip || id !== postId, reel = video && (reels.has(id) || isReel({ link: url }) || known.get(id)?.kind === "short");
      const length = num(clip?.length), title = text(clip?.title).trim(), words = text(post?.message) || text(clip?.description), reach = isId(postId) ? [{ path: `${postId}/insights`, q: { metric: video ? "post_total_media_view_unique" : "post_media_view,post_total_media_view_unique" } }] : [];
      return {
        save: { externalId: id, otherIds: video && isId(postId) ? [postId, postId.split("_").at(-1)!] : postId.includes("_") ? [postId.split("_").at(-1)!] : [], at, link: url ?? (video ? videoLink(id, reel) : `https://www.facebook.com/${id}`), kind: !video ? "static" : reel ? "short" : "long", ...(title ? { title: title.slice(0, 500) } : {}), caption: words.slice(0, 10_000), thumb: link(text(clip?.picture)) ?? link(text(post?.full_picture)), ...(length ? { seconds: length } : {}), numbers: { likes: many(post?.reactions) ?? many(clip?.likes), comments: many(post?.comments) ?? many(clip?.comments), shares: num((post?.shares as { count?: number } | undefined)?.count) } },
        asks: video ? [{ path: `${id}/video_insights`, q: { metric: reel ? REEL : LONG } }, ...reach] : reach, ...(video ? { less: { path: `${id}/video_insights`, q: { metric: reel ? "blue_reels_play_count" : "total_video_views" } } } : {}),
        read: (of) => {
          const avg = num(of(reel ? "post_video_avg_time_watched" : "total_video_avg_time_watched")), time = num(of(reel ? "post_video_view_time" : "total_video_view_total_time")), did = (of(reel ? "post_video_social_actions" : "total_video_stories_by_action_type") ?? {}) as Record<string, unknown>, liked = sum(of(reel ? "post_video_likes_by_reaction_type" : "total_video_reactions_by_type_total")), long = length ?? known.get(id)?.seconds ?? null;
          return { reach: num(of("post_total_media_view_unique")), ...(!video ? { views: num(of("post_media_view")) } : { views: reel ? (num(of("fb_reels_total_plays")) ?? num(of("blue_reels_play_count"))) : num(of("total_video_views")), avgSeconds: avg == null ? null : avg / 1000, minutes: time == null ? null : time / 60_000, avgPct: avg != null && long ? Math.min(1, avg / 1000 / long) : null, follows: num(of("post_video_followers")), ...(post ? {} : { likes: many(clip?.likes) ?? liked, shares: num(did.SHARE ?? did.share) }) }) };
        },
      };
    };
    for (const p of l.published_posts ?? []) { const file = ((p.attachments as Json | undefined)?.data as { media_type?: string; target?: { id?: string } }[] | undefined)?.[0], to = file?.media_type === "video" ? text(file.target?.id) : "", id = isId(to) ? to : text(p.id), x = one(p, clips.get(id) ?? null, id); if (x) out.push(x); }
    // It is written nowhere that the lists of videos only have what is out. An upload that is waiting for its time is not a post.
    const ours = ownUploads(this.e, this.a); for (const [id, v] of clips) { const x = known.has(id) || (saysOut(v) ?? !ours.has(id)) ? one(null, v, id) : null; if (x) out.push(x); } return out.sort((x, y) => y.save.at - x.save.at);
  }
  /** Only a post that was made and shown in one go has no number, when the answer to that got lost. */
  protected which(s: Step, t: T.Target, l: Seen[]) { const id = s.id ?? s.post; return id ? l.find((x) => x.save.externalId === id || x.save.otherIds.includes(id as string)) : this.unnamed(t, s, l); }
  protected talk(id: string): Ask { return { path: `${id}/comments`, q: { fields: "id,message,from,created_time,like_count,comment_count,comments.limit(5){from}", filter: "toplevel", order: "reverse_chronological", limit: 50 } }; }
  protected comment(c: Json) {
    const id = (x: Json) => text((x.from as Json | undefined)?.id), own = (x: Json) => id(x) === this.a.externalId, at = timeOf(text(c.created_time)); if (!/^\d+(_\d+)?$/.test(text(c.id)) || at == null || own(c)) return null;
    return { externalId: text(c.id), author: (text((c.from as Json | undefined)?.name) || "Someone").slice(0, 200), text: text(c.message).slice(0, 5000), likes: num(c.like_count) ?? 0, at, replies: num(c.comment_count) ?? 0, replied: listOf((c.comments as Json | undefined) ?? {}).some(own) };
  }
  /** 1 request. The first time a whole year, 90 days in a question at most (one of them can have an hour more). Only for Pages that at least a hundred people like. */
  protected async days(from: number | null) {
    const today = dayOf(this.e.now, LA), at = (d: string) => Math.floor(momentOf(d, "00:00", LA) / 1000), spans = from == null ? [0, 1, 2, 3].map((i) => [addDays(today, -89 * (i + 1)), addDays(today, -89 * i)] as const) : [[addDays(today, -again(this.e.now - from, 10, 89)), today] as const], row = new Map<string, { day: string; followers?: number; views?: number; reach?: number; minutes?: number }>();
    const got = await this.ask(spans.map(([a, b]) => ({ path: `${this.meta.me}/insights`, q: { metric: "page_media_view,page_total_media_view_unique,page_follows,page_video_view_time", period: "day", since: at(a), until: at(b) } }))); if (got[0] instanceof Error) throw got[0];
    for (const r of got) if (!(r instanceof Error)) for (const x of listOf(r) as { name?: string; values?: { value?: unknown; end_time?: string }[] }[]) for (const v of x.values ?? []) { const day = dayOfEnd(v.end_time), n = num(v.value); if (!day || n == null) continue; const d = row.get(day) ?? { day }; row.set(day, d); if (x.name === "page_follows") d.followers = n; else if (x.name === "page_media_view") d.views = n; else if (x.name === "page_total_media_view_unique") d.reach = n; else if (x.name === "page_video_view_time") d.minutes = n / 60_000; }
    if (row.size) this.save({ days: [...row.values()].slice(0, 800) });
  }
  /** 1 request: where viewers left, for videos of three days, ten days and a month old. */
  protected override async curves() {
    const { e, a } = this, due = `CASE WHEN ${e.now}-p.at>=${31 * DAY} THEN ${31 * DAY} WHEN ${e.now}-p.at>=${10 * DAY} THEN ${10 * DAY} ELSE ${3 * DAY} END`;
    const l = e.db.all<{ id: string; kind: string }>(`SELECT p.externalId id, p.kind FROM published p LEFT JOIN details d ON d.publishedId=p.id AND d.kind='retention' WHERE p.accountId=? AND p.goneAt IS NULL AND p.externalId IS NOT NULL AND p.kind IN ('short','long') AND p.at<? AND coalesce(p.views,0)>=50 AND coalesce(d.at,0)<p.at+${due} ORDER BY p.at DESC LIMIT 40`, a.id, e.now - 3 * DAY).filter((x) => isId(x.id)); if (!l.length) return;
    const name = (x: { kind: string }) => (x.kind === "short" ? "post_video_retention_graph" : "total_video_retention_graph"), got = await this.ask(l.map((x) => ({ path: `${x.id}/video_insights`, q: { metric: name(x) } })));
    // {"0": 1, "1": 0.93, …}: the share of viewers that is still there, in forty steps. Kept the way YouTube's is: how far into the video, and how many.
    this.save({ details: l.flatMap((x, i) => { const r = got[i]!; if (r instanceof Error) return []; const v = named([r])(name(x)), points = v && typeof v === "object" ? Object.entries(v).map(([k, n]) => [Number(k), num(n)] as const).filter((p): p is readonly [number, number] => Number.isFinite(p[0]) && p[1] != null).sort((p, q) => p[0] - q[0]) : [], end = points.at(-1)?.[0]; return points.length > 2 && end ? [{ externalId: x.id, kind: "retention" as const, data: points.map(([k, n]) => [k / end, n]) }] : []; }) });
  }
}

export const instagramNumbers = (s: Syncing) => new Insta(s).run(s.place as Place | null), pageNumbers = (s: Syncing) => new Page(s).run(s.place as Place | null);
