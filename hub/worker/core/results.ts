/** Results: the numbers for every live post, read from the platforms or typed in, and what they say. */
import { canRead } from "../../shared/account";
import { KINDS, PLATFORM, STAGES } from "../../shared/lists";
import { idFromLink, tubeStill } from "../../shared/link";
import { sureVideo } from "../../shared/match";
import { tidyEnd } from "../../shared/page";
import { AGES, closeUp, DIMS, LENGTHS, scores, spanOf, type Acc, type Look, type ResultRow, type Step } from "../../shared/results";
import { read, sidesOf, summary, type Given } from "../../shared/reading";
import type * as T from "../../shared/types";
import { action, newId, oops, query, z, zDay, zId, zText, zWords, type Ctx } from "./kit";
import { NO_AGES, NO_NUMBERS, sameAsLogged, wentWithout } from "./posts";
import { fillAges, keepReading, typedNumbers } from "./readings";
import { allCards } from "./cards";
import { each, posterOf, postViews, SHOWN, urlOf } from "./views";
import { addDays, dayOf } from "../../shared/time";
import { choicesOf } from "./settings";
import { clean, tidyTags } from "../../shared/words";
import { knownSwipe, lookSoon } from "./swipes";
import { label, nextNum, pushStage } from "./videos";

const DAY = 86_400_000, HOUR = 3_600_000;
const num = z.number().min(0).max(1e13).nullable().optional(), zWhole = z.number().int().min(0).max(1e12).nullable().optional();
const zNumbers = z.object({ views: num, likes: num, comments: num, shares: num, saves: num, reach: num, follows: z.number().min(-1e9).max(1e9).nullable().optional(), avgPct: num, avgSeconds: num, minutes: num, impressions: num, clickRate: num, skipRate: num }).strict();
const zPost = z.object({ externalId: z.string().min(1).max(200), link: z.string().max(1000).nullable().optional(), otherIds: z.array(z.string().max(200)).max(6).optional(), kind: z.enum(KINDS).optional(), title: z.string().max(500).optional(), caption: z.string().max(10_000).nullable().optional(), thumb: z.string().max(2000).nullable().optional(), seconds: z.number().min(0).max(1e6).nullable().optional(), at: z.number().int().optional(), numbers: zNumbers.optional(),
  /** Older readings, when a platform still has them (YouTube's day by day): all views so far at each moment. They let an old post be compared at the same age. */
  history: z.array(z.object({ at: z.number().int(), views: z.number().min(0).max(1e13) }).strict()).max(1000).optional() }).strict();
const zDayRow = z.object({ day: zDay, followers: num, views: num, reach: num, minutes: num }).strict();
const zComment = z.object({ externalId: z.string().max(200), author: z.string().max(200), text: z.string().max(5000), likes: z.number().int().min(0).default(0), at: z.number().int(), replies: z.number().int().min(0).default(0), replied: z.boolean().default(false) }).strict();

/**
 * Rows for the maths: every live post with its numbers, the newest first. `gone`: this one too, when it was taken down. `known`: what the hub knows about their videos.
 * These are thousands, and the database counts every row it looks at, also the ones it only joins. So the accounts and the videos are looked up here.
 */
export function resultRows(c: Ctx, where = "1=1", args: (string | number)[] = [], gone = "", known: Map<string, Pick<T.Video, "code" | "title" | "hook" | "series" | "audience" | "who">> = new Map(), most = 4000): ResultRow[] {
  const those = `(p.goneAt IS NULL OR p.id=?) AND ${where}`, accs = new Map(c.t.accounts.where("platform<>'practice'").map((a) => [a.id, a])), read = new Map<string, Step[]>();
  // Numbers typed in by hand come at any age, so all of them go along. Close together says nothing new, and an account that was once read by the hub has very many.
  for (const s of c.db.all<{ id: string; at: number; age: number; views: number }>(`SELECT s.publishedId id, s.at, (s.at-p.at)/86400000.0 age, s.views views FROM accounts a CROSS JOIN published p ON p.accountId=a.id CROSS JOIN snaps s ON s.publishedId=p.id WHERE a.how='hand' AND s.views IS NOT NULL AND ${those}`, gone, ...args).sort((x, y) => y.at - x.at)) { const l = read.get(s.id); if (!l) read.set(s.id, [[s.age, s.views]]); else if (s.age <= l[0]![0] / 1.12) l.unshift([s.age, s.views]); }
  return c.db.all<T.Published>(`SELECT p.* FROM published p WHERE ${those} AND +p.accountId IN (SELECT id FROM accounts WHERE platform<>'practice') ORDER BY p.at DESC LIMIT ${most}`, gone, ...args).map((r) => {
    const { caption: _c, versionId: _v, targetId: _t, hitAt: _h, goneAt: _g, by: _b, externalId: _e, alone, ...rest } = r, l = read.get(r.id), v = known.get(r.videoId ?? "");
    return { ...rest, platform: accs.get(r.accountId)!.platform, code: v?.code ?? null, title: v?.title || r.title, hook: v?.hook ?? null, series: v?.series ?? null, audience: v?.audience ?? null, who: v?.who ?? null, ...(alone ? { alone: true } : {}), ...(l ? { read: l.map(([d, n]) => [Math.round(d * 1000) / 1000, n] as const) } : {}) } as ResultRow;
  });
}
/** Everything the reading is worked out from. The page and every chat get the same. */
function givenOf(c: Ctx): Given {
  return {
    name: c.space.name, tz: c.tz, now: c.now, rows: resultRows(c, "1=1", [], "", new Map(allCards(c).all.map((v) => [v.id, v]))),
    days: c.db.all<{ id: string }>("SELECT id FROM accounts").flatMap((a) => c.db.all<T.DayStat>("SELECT accountId, day, followers FROM days WHERE accountId=? AND day>=? AND followers IS NOT NULL", a.id, c.day(c.now - 400 * DAY))).sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : 0)),
    accounts: c.t.accounts.where("platform<>'practice' ORDER BY sort").map((a): Acc => ({ id: a.id, name: a.name, platform: a.platform, how: a.how, at: a.at, target: a.target, syncedAt: a.syncedAt, syncNote: a.syncNote, state: a.state, groupId: a.groupId, archivedAt: a.archivedAt, url: a.url })),
    groups: c.t.groups.where("1=1 ORDER BY sort").map((g) => ({ id: g.id, name: g.name })), people: c.t.people.where("1=1 ORDER BY name COLLATE NOCASE").map((p) => ({ id: p.id, name: p.name })), choices: choicesOf(c),
    practice: c.db.all<{ at: number }>("SELECT p.at FROM accounts a CROSS JOIN published p ON p.accountId=a.id WHERE a.platform='practice' AND p.goneAt IS NULL ORDER BY p.at DESC LIMIT 500").map((x) => x.at),
  };
}
const zAny = z.string().trim().max(80).optional();
/** The filters of the Results page, in words a chat can use: names or ids, any capitals. */
const zLook = z.object({
  accounts: z.array(z.string().trim().min(1).max(80)).max(60).optional(), kind: z.enum(KINDS).optional(), hook: zAny, series: zAny, audience: zAny, who: zAny, length: z.enum(LENGTHS).optional(), q: zAny,
  days: z.union([z.number().int().min(1).max(730), z.literal("all")]).optional(), from: zDay.optional(), to: zDay.optional(), rows: z.enum(DIMS as [(typeof DIMS)[number], ...typeof DIMS]).optional(), cols: z.enum(DIMS as [(typeof DIMS)[number], ...typeof DIMS]).optional(),
  /** How much to say: "table" is the finding and the table alone, "short" five lines. */ say: z.enum(["all", "table", "short"]).optional(),
}).strict();
function lookOf(c: Ctx, g: Given, a: z.output<typeof zLook>): Look {
  const one = (list: string[], v: string | undefined, name: string) => { if (!v) return null; const hit = list.find((x) => x.toLowerCase() === v.toLowerCase()); if (!hit) throw oops("bad", list.length ? `There is no ${name} called ${v}. There is: ${list.join(", ")}.` : `This profile has no ${name} yet.`); return hit; };
  const live = g.accounts.filter((x) => !x.archivedAt), ids = a.accounts?.flatMap((n) => {
    // Knowitball is a group and KnowItBall an account: the exact letters win, and with any other capitals the group does.
    const l = n.toLowerCase(), like = (s: string) => s.toLowerCase() === l, group = g.groups.find((x) => x.id === n || x.name === n), of = (x: { id: string }) => live.filter((a) => a.groupId === x.id), any = g.groups.find((x) => like(x.name));
    const found = [g.accounts.filter((x) => x.id === n), group ? of(group) : [], g.accounts.filter((x) => x.name === n), any ? of(any) : [], g.accounts.filter((x) => like(x.name)), live.filter((x) => x.platform === l || like(PLATFORM[x.platform].name) || (l === "facebook" && x.platform.startsWith("facebook")))].find((x) => x.length) ?? []; if (!found.length) throw oops("bad", `There is no account, group or platform called ${n} here. There is: ${[...new Set([...g.groups.map((x) => x.name), ...live.map((x) => x.name), ...live.map((x) => PLATFORM[x.platform].name)])].join(", ")}.`); return found.map((x) => x.id);
  });
  return { accounts: ids ? [...new Set(ids)] : null, kind: a.kind ?? null, hook: one(g.choices.hook, a.hook, "hook"), series: one(g.choices.series, a.series, "series"), audience: one(g.choices.audience, a.audience, "audience"), who: a.who ? c.person(a.who) : null, length: a.length ?? null, q: a.q || null };
}

/**
 * Read in the last day, old enough that an hour says nothing, and not just past an age it is compared at. Such a post is only written down again when
 * something changed: this runs every hour for every account, and all of them together were over half of the rows that may be written in a day for free.
 */
const calm = (c: Ctx, p: T.Published) => { const age = c.now - p.at; return p.numbersAt != null && c.now - p.numbersAt < 20 * HOUR && age >= 4 * DAY && !AGES.some((a) => age >= a * DAY && p.numbersAt! < p.at + a * DAY); };
/** Meta and TikTok sign the links of their pictures anew every time they are asked, and the end stands in them. The one in here will do until its last two days. */
const lasts = (link: string | null, now: number) => { const m = /[?&](?:oe=([0-9a-f]{8})|x-expires=(\d{10}))\b/i.exec(link ?? ""); return !!m && (m[1] ? parseInt(m[1], 16) : Number(m[2])) * 1000 - now > 2 * DAY; };
/** Writes down what a reading says about a post, in one go. `said`: what it says besides the numbers. */
/** A day of thumbnail views and clicks at a time. The totals only count for a post that went out since the first day we have: for an older one they would be a part, shown as the whole. */
type Reach = { since: string; days: Record<string, [number, number]> };
function addReach(c: Ctx, p: T.Published, got: Reach) {
  const row = c.db.all<{ data: string }>("SELECT data FROM details WHERE publishedId=? AND kind='reach'", p.id)[0], old = row ? (JSON.parse(row.data) as Reach) : null;
  const all: Reach = { since: old && old.since < got.since ? old.since : got.since, days: { ...old?.days, ...got.days } };
  c.db.run("INSERT INTO details (publishedId,kind,at,data) VALUES (?,'reach',?,?) ON CONFLICT(publishedId,kind) DO UPDATE SET at=excluded.at, data=excluded.data", p.id, c.now, JSON.stringify(all));
  if (dayOf(p.at, "America/Los_Angeles") < all.since) return;
  const rows = Object.values(all.days), impressions = rows.reduce((s, [n]) => s + n, 0), clicks = rows.reduce((s, [n, r]) => s + n * r, 0);
  saveNumbers(c, p, { impressions, clickRate: impressions ? clicks / impressions : null });
}
export type Change = { n: number; at: number; by: string; said: string | null; state: "waiting" | "done" | "failed"; why?: string; want: { title?: string; description?: string; tags?: string[]; coverId?: string; oldCover?: string | null }; before?: { title: string; description: string; tags: string[]; cover: string | null } };
export const changesOf = (c: Ctx, id: string): Change[] => { const r = c.db.all<{ data: string }>("SELECT data FROM details WHERE publishedId=? AND kind='changes'", id)[0]; return r ? (JSON.parse(r.data) as Change[]) : []; };
const keepChanges = (c: Ctx, id: string, list: Change[]) => c.db.run("INSERT INTO details (publishedId,kind,at,data) VALUES (?,'changes',?,?) ON CONFLICT(publishedId,kind) DO UPDATE SET at=excluded.at, data=excluded.data", id, c.now, JSON.stringify(list.slice(-20)));
function saveNumbers(c: Ctx, p: T.Published, n: Partial<T.Numbers>, said: Partial<T.Published> = {}) {
  const set = Object.fromEntries(Object.entries(n).filter(([, v]) => v != null).map(([k, v]) => [k, ["avgPct", "avgSeconds", "minutes", "clickRate", "skipRate"].includes(k) ? v : Math.round(v as number)])) as Partial<T.Numbers>;
  const news = Object.keys(set).length > 0 && !(calm(c, p) && Object.entries(set).every(([k, v]) => p[k as keyof T.Numbers] === v));
  const q = news || Object.keys(said).length ? c.t.published.patch(p.id, { ...said, ...(news ? { ...set, numbersAt: c.now } : {}) }) : p; if (!news) return q;
  const last = c.db.all<{ at: number }>("SELECT at FROM snaps WHERE publishedId=? ORDER BY at DESC LIMIT 1", p.id)[0], age = c.now - p.at, gap = last ? c.now - last.at : Infinity;
  // Close together while a post is young, once a day later, once a week when it is old. That is all the maths needs.
  if (gap > (age < 4 * DAY ? 50 * 60_000 : age < 35 * DAY ? 20 * 3_600_000 : 6.5 * DAY)) keepReading(c, p.id, q);
  if (AGES.some((a) => q[`v${a}`] == null && age >= a * DAY && age < a * DAY * 1.5 + 2 * DAY)) fillAges(c, q);
  return c.t.published.get(p.id)!;
}
/** Tells people once when a post is far above normal. */
function hits(c: Ctx, accountId: string) {
  // This runs every hour for every account, so it only looks further when there is a post it could be. A new post is compared with the twenty of its own format just before it (shared/results.ts): the newest 150 of that format hold them.
  const could = c.t.published.where("accountId=? AND at>=? AND goneAt IS NULL AND hitAt IS NULL AND views>=500 ORDER BY at DESC", accountId, c.now - 14 * DAY); if (!could.length) return;
  const sc = scores([...new Set(could.map((p) => p.kind))].flatMap((k) => resultRows(c, "p.accountId=? AND p.kind=?", [accountId, k], "", undefined, 150)), c.now);
  for (const p of could) {
    const s = sc.get(p.id); if (!s?.times || s.times < 3 || (s.views ?? 0) < 500) continue;
    c.t.published.patch(p.id, { hitAt: c.now }); c.event("hit", { videoId: p.videoId, accountId, text: `${p.title}: ${s.times.toFixed(1)} times normal on ${c.t.accounts.get(accountId)!.name}`, data: { publishedId: p.id, times: s.times } });
  }
}

export const resultRules = {
  /** Everything a platform told us, saved in one go. Posts the hub did not make are added too. */
  "sync.save": action(z.object({ accountId: zId, posts: z.array(zPost).max(500).default([]), days: z.array(zDayRow).max(800).optional(), details: z.array(z.object({ externalId: z.string(), kind: z.enum(["retention", "traffic", "audience", "countries", "reach"]), data: z.unknown() })).max(300).optional(), comments: z.array(z.object({ externalId: z.string(), list: z.array(zComment).max(200) })).max(60).optional(), gone: z.array(z.string()).max(200).optional(), note: z.string().max(500).nullable().optional(), profile: z.object({ handle: z.string().max(200).optional(), url: z.string().max(500).optional(), pictureUrl: z.string().max(2000).optional() }).optional(), done: z.boolean().default(true) }).strict(), { hub: true }, (c, a) => {
    const acc = c.t.accounts.get(a.accountId); if (!acc) return { found: 0 }; let found = 0, other = false, known = false;
    const by = (ids: string[]) => { for (const id of ids) { const p = c.t.published.first("accountId=? AND externalId=?", acc.id, id); if (p) return p; } return null; };
    // Only a post nobody knew is looked for among the videos.
    let videos: { id: string; title: string; kind: string }[] | null = null;
    for (const x of a.posts) {
      let said: Partial<T.Published> = {}; const ids = [x.externalId, ...(x.otherIds ?? []), ...(x.link ? [idFromLink(x.link)] : [])].filter((i): i is string => !!i); let p = by(ids);
      if (!p) {
        const kind = x.kind ?? "short", text = x.title || (x.caption ?? "").split("\n")[0]!.slice(0, 200) || "Untitled", mine = (videos ??= allCards(c).all.filter((v) => !v.archivedAt)).filter((v) => v.kind === kind), vid = sureVideo(text, mine) ?? (x.caption ? sureVideo(x.caption.slice(0, 200), mine) : null);
        p = c.t.published.insert({ id: newId("p"), accountId: acc.id, videoId: vid, versionId: null, targetId: null, source: "found", externalId: x.externalId, link: x.link ?? null, kind, title: text, caption: x.caption ?? null, thumb: x.thumb ?? null, seconds: x.seconds ?? null, at: x.at ?? c.now, ...NO_NUMBERS, ...NO_AGES, numbersAt: null, hitAt: null, goneAt: null, by: null }); found++;
        if (vid) { known = true; const v = c.t.videos.get(vid)!; pushStage(c, v, "posted"); wentWithout(c, vid, acc.id); p = sameAsLogged(c, p); }
      } else {
        // Typed in by hand, and now the platform names it too: from here on it is a post the hub saw itself.
        const seen = p.source === "found" || (p.source === "hand" && !p.targetId); said = { ...(seen && p.source !== "found" ? { source: "found" as const } : {}), ...(x.link && !p.link ? { link: x.link } : {}), ...(x.seconds && !p.seconds ? { seconds: x.seconds } : {}), ...(p.externalId !== x.externalId && !c.t.published.first("accountId=? AND externalId=?", acc.id, x.externalId) ? { externalId: x.externalId } : {}), ...(seen && x.title && x.title !== p.title ? { title: x.title } : {}), ...(x.at && p.source !== "hub" && x.at !== p.at ? { at: x.at } : {}) };
        if (Object.keys(said).length) other = true; if (x.thumb && x.thumb !== p.thumb && !lasts(p.thumb, c.now)) said.thumb = x.thumb;
      }
      for (const h of x.history ?? []) if (h.at >= p.at && h.at <= c.now) c.db.run("INSERT OR IGNORE INTO snaps (publishedId,at,views) VALUES (?,?,?)", p.id, h.at, Math.round(h.views));
      saveNumbers(c, p, x.numbers ?? {}, said); if (x.history?.length) fillAges(c, c.t.published.get(p.id)!);
    }
    for (const id of a.gone ?? []) { const p = by([id]); if (p && !p.goneAt) { c.t.published.patch(p.id, { goneAt: c.now }); other = true; known ||= !!p.videoId; } }
    for (const d of a.days ?? []) c.db.run("INSERT INTO days (accountId,day,followers,views,reach,minutes) VALUES (?,?,?,?,?,?) ON CONFLICT(accountId,day) DO UPDATE SET followers=coalesce(excluded.followers,followers), views=coalesce(excluded.views,views), reach=coalesce(excluded.reach,reach), minutes=coalesce(excluded.minutes,minutes) WHERE excluded.followers<>coalesce(followers,-1) OR excluded.views<>coalesce(views,-1) OR excluded.reach<>coalesce(reach,-1) OR excluded.minutes<>coalesce(minutes,-1)", acc.id, d.day, d.followers ?? null, d.views ?? null, d.reach ?? null, d.minutes ?? null);
    for (const d of a.details ?? []) { const p = by([d.externalId]); if (p && d.kind === "reach") addReach(c, p, d.data as Reach); else if (p) c.db.run("INSERT INTO details (publishedId,kind,at,data) VALUES (?,?,?,?) ON CONFLICT(publishedId,kind) DO UPDATE SET at=excluded.at, data=excluded.data", p.id, d.kind, c.now, JSON.stringify(d.data)); }
    for (const g of a.comments ?? []) { const p = by([g.externalId]); if (p) for (const m of g.list) c.db.run("INSERT INTO comments (id,publishedId,externalId,author,text,likes,at,replies,replied) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(publishedId,externalId) DO UPDATE SET text=excluded.text, likes=excluded.likes, replies=excluded.replies, replied=max(replied,excluded.replied) WHERE text<>excluded.text OR likes<>excluded.likes OR replies<>excluded.replies OR replied<excluded.replied", newId("o"), p.id, m.externalId, m.author, m.text, m.likes, m.at, m.replies, m.replied ? 1 : 0); }
    const about = Object.entries(a.profile ?? {}).filter(([k, v]) => v && v !== acc[k as "handle"] && !(k === "pictureUrl" && lasts(acc.pictureUrl, c.now))); for (const [k, v] of about) c.db.run(`UPDATE accounts SET ${k}=? WHERE id=?`, v, acc.id);
    if (a.done) c.db.run("UPDATE accounts SET syncedAt=?, syncNote=? WHERE id=?", c.now, a.note ?? null, acc.id);
    if (acc.platform !== "practice" && a.posts.length) hits(c, acc.id);
    // New numbers come in every hour, for every account, and hardly any page asks again for that. Anything else wakes every open page, so it is only said when there is something else.
    c.touch("numbers"); if (a.comments?.length) c.touch("comments"); if (found) c.touch("results", "videos"); if (other) c.touch("results"); if (known) c.touch("posts"); // A draft of the same video says where it already went.
    if ((a.done && (a.note ?? null) !== acc.syncNote) || about.length) c.touch("accounts"); return { found };
  }),
  "sync.failed": action(z.object({ accountId: zId, note: z.string().max(500) }).strict(), { hub: true }, (c, a) => { if (c.t.accounts.get(a.accountId)?.syncNote !== a.note) { c.db.run("UPDATE accounts SET syncNote=? WHERE id=?", a.note, a.accountId); c.touch("accounts"); } return { ok: true }; }),

  /** Everything the Results screen needs in one go. All filters then work at once, without asking the server again. Far too big for a chat: that is what `results.read` is for. */
  "results.data": query(["results", "numbers", "accounts", "videos", "settings"], z.object({}).strict(), (c) => ({ ...givenOf(c), reads: c.t.reads.where("1=1 ORDER BY at DESC LIMIT 40") }), { site: true }),
  /** The pictures of the videos on screen: the cover, or the newest version's own. */
  "results.pictures": query(["videos"], z.object({ ids: z.array(zId).max(200) }).strict(), (c, a) => {
    const vs = [...c.t.videos.many(a.ids).values()], versions = c.t.versions.many(vs.map((v) => v.latestVersionId)), pics = c.t.files.many([...vs.map((v) => v.coverId), ...[...versions.values()].flatMap((v) => [v.posterId, v.files[0]])]);
    return Object.fromEntries(vs.flatMap((v) => { const url = urlOf(c, pics.get(v.coverId ?? "")) ?? posterOf(c, versions.get(v.latestVersionId ?? ""), pics); return url ? [[v.id, url]] : []; })) as Record<string, string>;
  }, { site: true }),
  /**
   * What works, in under 6,000 letters, for any Claude or bot: the finding, what to keep and rethink, what was never tried, the grid, the accounts, the best and
   * weakest posts, the gaps and what is missing. The same filters as the page, and the same words. Without filters: everything, the last 28 days.
   */
  "results.read": query(["results", "numbers", "accounts", "videos", "settings"], zLook, (c, a) => {
    if (a.from && a.to && a.to < a.from) throw oops("bad", "The last day is before the first day."); if (a.from && a.from > c.today) throw oops("bad", "That day hasn't happened yet.");
    const g = givenOf(c), sc = scores(g.rows, c.now), r = read(g, sc, lookOf(c, g, a), spanOf(a.from || a.to ? { from: a.from, to: a.to } : (a.days ?? 28), c.now, c.tz)), [x, y] = sidesOf(g.rows, a.rows, a.cols);
    // Asked for one thing only: by itself it says more than against the time of day.
    return { text: summary(g, sc, r, [x, a.rows && !a.cols && y === "time" ? "hook" : y], a.say) };
  }),
  /** A new title, description, tags or cover for a video that is already out on YouTube. It takes a yes: a person on the site, or their own words from a chat that may pass them on.
   *  The hub writes down what was there, so it can go back, and when it changed, so the click rate before and after can be compared. */
  "published.change": action(z.object({ id: zId, title: z.string().max(100).optional(), description: z.string().max(5000).optional(), tags: z.array(z.string().max(100)).max(40).optional(), /** Use the cover picture the video has now. */ cover: z.boolean().optional(), /** Put back what was there before this change. */ undo: z.number().int().min(1).optional(), said: z.string().max(500).optional() }).strict(), { may: "approve" }, (c, a) => {
    const p = c.t.published.get(a.id); if (!p || p.goneAt) throw oops("gone", "That post is gone."); const acc = c.t.accounts.get(p.accountId)!;
    if (acc.platform !== "youtube" || !p.externalId) throw oops("bad", "Only a video that is out on YouTube can be changed from here."); if (c.who.via !== "site" && !a.said?.trim()) throw oops("bad", "Pass on the person's own words, so the yes is on record.");
    const list = changesOf(c, p.id); if (list.some((x) => x.state === "waiting")) throw oops("clash", "A change to this video is on its way already. Wait a moment.");
    const title = a.title?.trim(); if (title !== undefined && (!title || /[<>]/.test(title))) throw oops("bad", "YouTube wants a title, without < or >."); if (a.description && /[<>]/.test(a.description)) throw oops("bad", "YouTube takes no < or > in a description.");
    let coverId: string | undefined; if (a.cover) { const v = p.videoId ? c.t.videos.get(p.videoId) : null; if (!v?.coverId) throw oops("bad", "This video has no cover picture in the hub. Put one on it first."); coverId = v.coverId; }
    const want: Change["want"] = { ...(title !== undefined ? { title } : {}), ...(a.description !== undefined ? { description: a.description } : {}), ...(a.tags !== undefined ? { tags: a.tags } : {}), ...(coverId ? { coverId } : {}) };
    if (a.undo !== undefined) { const old = list.find((x) => x.n === a.undo && x.state === "done"); if (!old?.before) throw oops("gone", "There is nothing to put back for that one."); const b = old.before;
      Object.assign(want, old.want.title !== undefined ? { title: b.title } : {}, old.want.description !== undefined ? { description: b.description } : {}, old.want.tags !== undefined ? { tags: b.tags } : {}, old.want.coverId || old.want.oldCover ? { oldCover: b.cover } : {}); }
    if (!Object.keys(want).length) throw oops("bad", "Say what to change: the title, the description, the tags or the cover.");
    const n = (list.at(-1)?.n ?? 0) + 1; keepChanges(c, p.id, [...list, { n, at: c.now, by: c.who.personId ?? "", said: a.said?.trim() || null, want, state: "waiting" }]);
    c.job("yt.change", p.id); c.touch("results"); return { n };
  }),
  "published.changed": action(z.object({ id: zId, n: z.number().int(), before: z.object({ title: z.string(), description: z.string(), tags: z.array(z.string()), cover: z.string().nullable() }).optional(), state: z.enum(["done", "failed"]).optional(), why: z.string().max(500).optional() }).strict(), { hub: true }, (c, a) => {
    const p = c.t.published.get(a.id); if (!p) return { ok: true }; const list = changesOf(c, p.id), x = list.find((i) => i.n === a.n); if (!x) return { ok: true };
    Object.assign(x, a.before ? { before: a.before } : {}, a.state ? { state: a.state, at: c.now } : {}, a.why ? { why: a.why } : {}); keepChanges(c, p.id, list);
    if (a.state === "done" && x.want.title !== undefined) c.t.published.patch(p.id, { title: x.want.title }); if (a.state === "done" && x.want.description !== undefined) c.t.published.patch(p.id, { caption: x.want.description });
    c.touch("results"); return { ok: true };
  }),
  "published.get": query(["results", "numbers", "comments", "accounts", "videos"], z.object({ id: zId }).strict(), (c, a) => {
    const p = c.t.published.get(a.id); if (!p) throw oops("gone", "That post is gone."); const account = c.t.accounts.get(p.accountId)!, same = p.videoId ? c.t.published.where("videoId=? AND id<>? AND goneAt IS NULL ORDER BY at", p.videoId, p.id) : [];
    // How it and the same video elsewhere did against their own normal, itself at each age, and the usual climb on this account and format.
    const near = (x: T.Published) => closeUp(resultRows(c, "p.accountId=? AND p.kind=?", [x.accountId, x.kind], x.id), x.id, c.now), up = near(p);
    return {
      post: p, account, video: p.videoId ? c.t.videos.get(p.videoId) : null, score: up?.score ?? null, ages: up?.ages ?? [], usual: up?.usual ?? [], snaps: c.db.all<T.Snap>("SELECT * FROM snaps WHERE publishedId=? ORDER BY at", p.id),
      details: Object.fromEntries(c.db.all<{ kind: string; data: string }>("SELECT kind,data FROM details WHERE publishedId=?", p.id).map((d) => [d.kind, JSON.parse(d.data)])) as Record<string, unknown>, comments: c.t.comments.where("publishedId=? AND hiddenAt IS NULL ORDER BY likes DESC, at DESC LIMIT 100", p.id),
      sameVideo: same.map((x) => { const s = c.t.accounts.get(x.accountId)!; return { ...x, account: { id: s.id, name: s.name, platform: s.platform, how: s.how }, score: near(x)?.score ?? null }; }),
    };
  }),
  "comments.list": query(["comments", "results"], z.object({ accountId: zId.optional(), limit: z.number().int().min(1).max(300).optional() }).strict(), (c, a) => c.db.all<Record<string, string | number | null>>(`SELECT m.*, p.title postTitle, p.link postLink, p.accountId accountId, p.videoId videoId FROM comments m JOIN published p ON p.id=m.publishedId WHERE m.hiddenAt IS NULL ${a.accountId ? "AND p.accountId=?" : ""} ORDER BY m.at DESC LIMIT ${a.limit ?? 100}`, ...(a.accountId ? [a.accountId] : [])).map((r) => ({ ...r, replied: !!r.replied })) as unknown as (T.Comment & { postTitle: string; postLink: string | null; accountId: string; videoId: string | null })[]),

  /** Many posts' numbers at once: a table typed or pasted in. All of it is saved, or none of it. */
  "numbers.save": action(z.object({ rows: z.array(z.object({ id: zId, views: zWhole, likes: zWhole, comments: zWhole, shares: zWhole, saves: zWhole }).strict()).min(1).max(300) }).strict(), {}, (c, a) => { for (const { id, ...n } of a.rows) typedNumbers(c, id, n); c.touch("results"); return { saved: a.rows.length }; }),

  /** Claude's reading of the numbers, in words, kept for everyone. */
  "read.save": action(z.object({ kind: z.enum(["week", "note"]).default("note"), title: zText(200), body: zText(20_000), from: zDay.optional(), to: zDay.optional() }).strict(), {}, (c, a) => { const r = c.t.reads.insert({ id: newId("e"), kind: a.kind, title: a.title, body: a.body, data: null, fromDay: a.from ?? null, toDay: a.to ?? null, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now }); c.event("read_written", { text: a.title }); c.touch("results"); return r; }),
  "read.remove": action(z.object({ id: zId }).strict(), { site: true }, (c, a) => { c.t.reads.remove(a.id); c.touch("results"); return { ok: true }; }),

  /**
   * Everything the calendar shows between two days: posts on their way or out (`numbers`: views, by account), posts made without the hub, videos that only have a day,
   * and drafts nobody gave a time yet (`loose`).
   */
  "calendar.range": query(["posts", "results", "numbers", "videos", "accounts"], z.object({ from: zDay, to: zDay }).strict(), (c, a) => {
    const lo = c.moment(a.from, "00:00"), hi = c.moment(addDays(a.to, 1), "00:00"); if (hi - lo > 100 * DAY) throw oops("bad", "Ask for three months at most.");
    const posts = postViews(c, c.t.posts.where(`state<>'cancelled' AND at>=? AND at<? AND (state<>'draft' OR ${SHOWN}) ORDER BY at LIMIT 500`, lo, hi)), loose = postViews(c, c.t.posts.where(`state='draft' AND at IS NULL AND ${SHOWN} ORDER BY madeAt LIMIT 60`));
    type Out = { id: string; accountId: string; videoId: string | null; targetId: string | null; kind: (typeof KINDS)[number]; title: string; at: number; link: string | null; source: string; code: string | null; who: string | null; views: number | null; thumb: string | null };
    const pub = c.db.all<Out>("SELECT p.id,p.accountId,p.videoId,p.targetId,p.kind,coalesce(v.title,p.title) title,p.at,p.link,p.source,v.code code,v.who who,p.views,p.thumb FROM published p LEFT JOIN videos v ON v.id=p.videoId WHERE p.goneAt IS NULL AND p.at>=? AND p.at<? ORDER BY p.at LIMIT 2000", lo, hi);
    const numbers = Object.fromEntries(each<{ id: string; targetId: string; views: number | null }>(c, posts.flatMap((p) => p.targets.filter((t) => t.state === "done").map((t) => t.id)), (l) => `SELECT id,targetId,views FROM published WHERE targetId IN (${l})`).map((r) => [r.targetId, { id: r.id, views: r.views }])) as Record<string, { id: string; views: number | null }>;
    // A video whose post is somewhere else in time is not a plan any more.
    const busy = new Set(c.db.all<{ videoId: string }>("SELECT DISTINCT videoId FROM posts WHERE state IN ('approved','sending') OR (state='draft' AND at IS NOT NULL)").map((p) => p.videoId));
    const booked = new Set(posts.map((p) => p.videoId)), day = (v: { planDate: string | null; planTime: string | null }) => `${v.planDate} ${v.planTime ?? "99"}`;
    const pick = allCards(c), plans = pick((v) => !v.archivedAt && !!v.planDate && v.planDate >= a.from && v.planDate <= a.to && v.stage !== "posted" && !busy.has(v.id) && !booked.has(v.id), 500).sort((x, y) => (day(x) < day(y) ? -1 : day(x) > day(y) ? 1 : 0));
    // One picture for each video that is out: the cover, or the version's own.
    const seen = pub.filter((p) => !p.targetId), shown = new Set(seen.map((p) => p.videoId)), cards = new Map(pick((v) => shown.has(v.id)).map((v) => [v.id, v.poster]));
    return { posts, out: seen.map((p) => ({ ...p, poster: cards.get(p.videoId ?? "") ?? null })), plans, loose, numbers, today: c.today };
  }),

  /** Real content from before the hub, loaded once. Safe to run again: nothing is added twice. */
  load: action(z.object({
    videos: z.array(z.object({ kind: z.enum(KINDS), num: z.number().int().min(1).optional(), key: z.string().max(80).optional(), title: zText(200), stage: z.enum(STAGES), who: z.string().nullable().optional(), hook: z.string().nullable().optional(), series: z.string().nullable().optional(), note: z.string().max(2000).nullable().optional(), planDate: zDay.nullable().optional(), planTime: z.string().nullable().optional(), at: z.number().int().optional(), script: z.string().optional(), words: zWords.optional() }).strict()).max(500).default([]),
    swipes: z.array(z.object({ url: z.string(), title: z.string(), note: z.string().nullable().optional(), tags: z.array(z.string()).optional(), hook: z.string().nullable().optional(), author: z.string().max(120).nullable().optional(), views: z.number().int().min(0).nullable().optional(), seconds: z.number().min(0).nullable().optional(), read: z.object({ hook: z.string(), beats: z.array(z.string()), why: z.string(), copy: z.string(), sound: z.string().optional(), words: z.string().optional() }).strict().optional() }).strict()).max(300).default([]),
    /** What is out already. `video`: "short 075", or "key …" for one of the videos above that has no code yet. */
    published: z.array(z.object({ account: z.string(), link: z.string(), title: z.string(), kind: z.enum(KINDS), at: z.number().int(), video: z.string().optional(), views: z.number().int().min(0).optional() }).strict()).max(500).default([]),
    pages: z.array(z.object({ title: z.string(), body: z.string() }).strict()).max(50).default([]),
    accounts: z.array(z.object({ group: z.string(), platform: z.enum(Object.keys(PLATFORM) as [T.Account["platform"], ...T.Account["platform"][]]), name: z.string(), handle: z.string().nullable().optional(), url: z.string().nullable().optional(), byHand: z.boolean().optional(), target: z.partialRecord(z.enum(KINDS), z.number()).optional(), externalId: z.string().max(200).optional(), pictureUrl: z.string().max(2000).optional() }).strict()).max(60).default([]),
    by: z.string(),
  }).strict(), { hub: true }, (c, a) => {
    const by = c.person(a.by), added = { videos: 0, swipes: 0, published: 0, pages: 0, accounts: 0 };
    for (const x of a.accounts) {
      let g = c.t.groups.first("lower(name)=lower(?)", x.group); if (!g) g = c.t.groups.insert({ id: newId("g"), name: x.group, sort: c.count("SELECT coalesce(max(sort),0)+1 n FROM groups"), at: c.now });
      if (c.t.accounts.first("platform=? AND lower(name)=lower(?) AND groupId=?", x.platform, x.name, g.id)) continue; const how = x.byHand ? "hand" : PLATFORM[x.platform].how;
      const row = c.t.accounts.insert({ id: newId("a"), groupId: g.id, platform: x.platform, name: x.name, handle: x.handle ?? null, url: x.url ?? null, pictureId: null, pictureUrl: x.pictureUrl ?? null, how, externalId: x.externalId ?? null, state: how === "hand" || how === "practice" ? "ok" : "off", stateNote: null, can: null, target: x.target ?? null, times: null, words: null, sort: c.count("SELECT coalesce(max(sort),0)+1 n FROM accounts"), by, at: c.now, connectedBy: null, connectedAt: null, syncedAt: null, syncNote: null, archivedAt: null }); added.accounts++; if (canRead(row)) c.job("account.sync", row.id);
    }
    for (const v of a.videos) {
      // A video that never had a code gets the next free one, once: its key remembers that it came in, whatever it is called later.
      const mark = v.num == null && v.key ? `loaded:${v.key}` : null; if (v.num == null && !mark) throw oops("bad", `"${v.title}" has no code and no key.`);
      if (mark ? c.db.all("SELECT 1 FROM meta WHERE key=?", mark).length : c.t.videos.first("kind=? AND num=?", v.kind, v.num!)) continue; const id = newId("v"), when = v.at ?? c.now, num = v.num ?? nextNum(c, v.kind); if (mark) c.db.run("INSERT INTO meta (key,value) VALUES (?,?)", mark, JSON.stringify(id));
      for (const [k, val] of [["hook", v.hook], ["series", v.series]] as const) if (val) c.db.run("INSERT OR IGNORE INTO lists (kind,value,sort,auto) VALUES (?,?,0,1)", k, val);
      c.t.videos.insert({ id, kind: v.kind, num, code: String(num).padStart(3, "0"), title: v.title, stage: v.stage, who: v.who ? c.person(v.who) : null, hook: v.hook ?? null, series: v.series ?? null, audience: null, note: v.note ?? null, planDate: v.planDate ?? null, planTime: v.planTime ?? null, planAccounts: null, words: v.words ? clean(v.words) : null, approvedVersionId: null, latestVersionId: null, coverId: null, swipeId: null, partOf: null, by, via: "system", at: when, changedAt: when, stageAt: when, archivedAt: null });
      if (v.script?.trim()) c.t.docs.insert({ id: newId("d"), videoId: id, kind: "script", title: "Script", body: tidyEnd(v.script), rev: 1, by, via: "system", at: when, changedBy: by, changedVia: "system", changedAt: when, archivedAt: null }); added.videos++;
    }
    for (const p of a.pages) { if (c.t.docs.first("videoId IS NULL AND title=?", p.title)) continue; c.t.docs.insert({ id: newId("d"), videoId: null, kind: "page", title: p.title, body: tidyEnd(p.body), rev: 1, by, via: "system", at: c.now, changedBy: by, changedVia: "system", changedAt: c.now, archivedAt: null }); added.pages++; }
    for (const s of a.swipes) {
      if (knownSwipe(c, s.url)) continue; const id = newId("w"), u = new URL(s.url);
      c.t.swipes.insert({ id, url: s.url, platform: /tiktok/.test(u.hostname) ? "tiktok" : /youtu/.test(u.hostname) ? "youtube" : /instagram/.test(u.hostname) ? "instagram" : /facebook|fb\./.test(u.hostname) ? "facebook_page" : /(^|\.)x\.com|twitter/.test(u.hostname) ? "x" : "web", title: s.title, author: s.author ?? null, authorUrl: null, externalId: idFromLink(s.url), thumbId: null, thumbUrl: null, fileId: null, sheetId: null, note: s.note ?? null, tags: s.tags?.length ? tidyTags(s.tags) : null, kind: null, hook: s.hook ?? null, seconds: s.seconds ?? null, views: s.views ?? null, state: s.read ? "read" : "new", stateNote: null, read: s.read ?? null, readBy: s.read ? by : null, readAt: s.read ? c.now : null, by, via: "system", at: c.now, archivedAt: null });
      lookSoon(c, id); added.swipes++;
    }
    for (const p of a.published) {
      const acc = c.t.accounts.first("lower(name)=lower(?)", p.account); if (!acc) continue; const ext = idFromLink(p.link), was = c.t.published.first("accountId=? AND (link=? OR externalId=?)", acc.id, p.link, ext);
      const m = p.video ? /^(short|long|static) (\d+)$/.exec(p.video) : null, came = p.video?.startsWith("key ") ? c.db.all<{ value: string }>("SELECT value FROM meta WHERE key=?", `loaded:${p.video.slice(4)}`)[0] : null, v = m ? c.t.videos.first("kind=? AND num=?", m[1]!, Number(m[2])) : came ? c.t.videos.get(JSON.parse(came.value) as string) : null;
      // The hub reads an open channel the moment it knows it, so the post can be here before we get to say which video it is.
      // A video that was still waiting in here is out from then on.
      if (v) pushStage(c, v, "posted"); if (was) { if (v && !was.videoId) { c.t.published.patch(was.id, { videoId: v.id }); added.published++; } continue; }
      const row = c.t.published.insert({ id: newId("p"), accountId: acc.id, videoId: v?.id ?? null, versionId: null, targetId: null, source: "hand", externalId: ext, link: p.link, kind: p.kind, title: p.title, caption: null, thumb: ext && acc.platform === "youtube" ? tubeStill(ext, p.kind === "short") : null, seconds: null, at: p.at, ...NO_NUMBERS, ...NO_AGES, numbersAt: null, hitAt: null, goneAt: null, by }); added.published++; if (p.views != null) saveNumbers(c, row, { views: p.views });
    }
    c.touch("videos", "swipes", "results", "docs", "pages", "accounts", "settings"); return added;
  }),
};
export { label };
