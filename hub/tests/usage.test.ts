import { describe, expect, it } from "vitest";
import { Book } from "../worker/core/book";
import { ALLOWED, take, turn, usedOf, type Meter } from "../worker/core/meter";
import { run } from "../worker/core/areas";
import { HUB } from "../worker/core/kit";
import { AREAS_OF } from "../web/src/lib/areas";
import { claude, harry, memoryDb, START, world } from "./world";

const meter = (): Meter => ({ day: "", read: 0, wrote: 0, days: [] }), at = (s: string) => Date.parse(s);
describe("the daily allowance", () => {
  it("starts again at midnight UTC and keeps the days before", () => {
    const m = meter(); expect(turn(m, at("2026-12-25T10:00:00Z"))).toBe(true); expect(m.days).toEqual([]); m.read = 900; m.wrote = 4; expect(turn(m, at("2026-12-25T23:59:59Z"))).toBe(false);
    expect(turn(m, at("2026-12-26T00:00:01Z"))).toBe(true); expect(m).toEqual({ day: "2026-12-26", read: 0, wrote: 0, days: [{ day: "2026-12-25", read: 900, wrote: 4 }] });
    for (let i = 0; i < 40; i++) { m.read = i; turn(m, at("2026-12-27T00:00:00Z") + i * 86_400_000); } expect(m.days).toHaveLength(30); expect(m.days[0]!.read).toBe(39);
  });
  it("is one count for the whole hub: every profile adds what it used since last time", () => {
    let now = at("2026-12-25T10:00:00Z"); const book = new Book(memoryDb(), () => now); book.migrate(); const one = { read: 1_500_000, wrote: 900 }, two = { read: 1_000_000, wrote: 60_000 };
    expect(usedOf(book.tally(take(one)))).toBeCloseTo(0.3); expect(one).toEqual({ read: 0, wrote: 0 }); const all = book.tally(take(two)); expect(all).toMatchObject({ day: "2026-12-25", read: 2_500_000, wrote: 60_900 }); expect(usedOf(all)).toBeCloseTo(0.609);
    // The first one was asleep and forgot everything. What it said before still counts, and once.
    expect(book.tally(take({ read: 500, wrote: 0 }))).toMatchObject({ read: 2_500_500, wrote: 60_900 }); expect(book.tally({ read: 0, wrote: 0 })).toMatchObject({ read: 2_500_500, wrote: 60_900 });
    now = at("2026-12-26T00:00:05Z"); expect(book.tally({ read: 40, wrote: 1 })).toEqual({ day: "2026-12-26", read: 40, wrote: 1, days: [{ day: "2026-12-25", read: 2_500_500, wrote: 60_900 }] });
  });
  it("counts whichever runs out first", () => { expect(usedOf({ read: ALLOWED.read / 2, wrote: 10 })).toBe(0.5); expect(usedOf({ read: 10, wrote: ALLOWED.wrote * 0.8 })).toBe(0.8); });
  it("a list of posts never goes through everything an account ever posted: with a year of posts in here, opening Today eight times would use up the whole day", () => {
    const w = world(), g = w.as(harry, "group.save", { name: "Main" }), accounts = ["One", "Two"].map((name) => ({ accountId: w.as(harry, "account.add", { groupId: g.id, platform: "practice", name }).id })), how = new Map<string, string>();
    const ids = ["First", "Second"].map((title) => { const v = w.as(harry, "video.create", { title, kind: "short" }); w.upload(harry, v.id); w.as(harry, "post.prepare", { videoId: v.id, at: START + 9 * 3600_000, accounts }); return v.id; });
    const all = w.db.all; w.db.all = (sql, ...a) => { how.set(sql, all<{ detail: string }>(`EXPLAIN QUERY PLAN ${sql}`, ...a).map((x) => x.detail).join("; ")); return all(sql, ...a); };
    w.as(harry, "today", {}); w.as(harry, "posts.list", {}); w.as(harry, "calendar.range", { from: "2026-12-20", to: "2027-01-10" }); w.as(harry, "video.get", { id: ids[0]! });
    expect(how.size).toBeGreaterThan(10); expect([...how].filter(([, x]) => x.includes("targets_account"))).toEqual([]);
  });
  it("what piles up for years is looked up, never read from end to end: with a year of the activity log in here, opening one video read all 70,000 lines of it", () => {
    const w = world(), g = w.as(harry, "group.save", { name: "Main" }), a = w.as(harry, "account.add", { groupId: g.id, platform: "youtube", name: "KnowItBall" }), v = w.as(harry, "video.create", { title: "The slip", kind: "short" }); w.upload(harry, v.id); const p = w.as(harry, "post.log", { accountId: a.id, title: "By hand", videoId: v.id });
    const all = w.db.all, how: string[] = []; w.db.all = (sql, ...x) => { how.push(...all<{ detail: string }>(`EXPLAIN QUERY PLAN ${sql}`, ...x).map((l) => l.detail)); return all(sql, ...x); };
    w.as(harry, "today", {}); w.as(harry, "video.get", { id: v.id }); w.as(harry, "videos.list", {}); w.as(harry, "library.list", {}); w.as(harry, "swipes.list", {}); w.as(harry, "comments.list", {}); w.as(harry, "asks.list", { open: true }); w.as(harry, "published.get", { id: p.id }); w.as(harry, "events.list", { kinds: ["post_failed"] }); w.as(harry, "link.find", { url: "https://www.tiktok.com/@somebody/video/700010" });
    // Every one of these was put there for a question that is asked all day long. An index nobody uses only costs written rows.
    for (const name of ["events_kind", "notes_open", "posts_state", "asks_state", "published_account", "published_link", "comments_at", "swipes_at", "versions_at"]) expect(how.some((x) => x.includes(name)), name).toBe(true);
    expect(how.filter((x) => /^SCAN (events|notes|n|asks|posts|targets|comments|m)$/.test(x))).toEqual([]);
  });
  it("where a video is already is asked of the video: asked of the account, every draft on Today read all it ever posted, once for each of its accounts", () => {
    const w = world(), g = w.as(harry, "group.save", { name: "Main" }), as = [1, 2, 3].map((n) => w.as(harry, "account.add", { groupId: g.id, platform: "youtube", name: `Channel ${n}` })), v = w.as(harry, "video.create", { title: "The slip", kind: "short" }); w.upload(harry, v.id);
    const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-29", time: "18:00", accounts: as.map((a) => ({ accountId: a.id })) }); w.as(harry, "post.log", { accountId: as[1]!.id, title: "By hand", videoId: v.id });
    const all = w.db.all, asked: string[] = []; w.db.all = (sql, ...x) => { if (/FROM published|JOIN targets|FROM targets/.test(sql)) asked.push(...all<{ detail: string }>(`EXPLAIN QUERY PLAN ${sql}`, ...x).map((l) => l.detail)); return all(sql, ...x); };
    expect(w.as(harry, "today", {}).needYes[0]!.problems.map((x) => x.text)).toContainEqual(expect.stringMatching(/already went to Channel 2/)); w.as(harry, "video.get", { id: v.id }); w.as(harry, "posts.list", {}); w.as(harry, "calendar.range", { from: "2026-12-28", to: "2027-01-03" }); w.as(harry, "post.get", { id: p.id });
    expect(asked.length).toBeGreaterThan(8); expect(asked.length).toBeLessThan(40); expect(asked.filter((x) => /\(accountId=\?\)/.test(x))).toEqual([]);
  });
  it("the pretend posts are looked up by their account, and a bot's name in the newest part of the history: both went through everything there is", () => {
    const w = world(), g = w.as(harry, "group.save", { name: "Main" }), [p, y] = (["practice", "youtube"] as const).map((platform) => w.as(harry, "account.add", { groupId: g.id, platform, name: platform })); for (const a of [p!, y!]) w.as(harry, "post.log", { accountId: a.id, title: `On ${a.name}` });
    const all = w.db.all, how: string[][] = []; w.db.all = (sql, ...x) => { how.push([sql, ...all<{ detail: string }>(`EXPLAIN QUERY PLAN ${sql}`, ...x).map((l) => l.detail)]); return all(sql, ...x); };
    expect(w.as(harry, "results.data", {}).practice).toEqual([w.clock.now]); const pretend = how.find(([sql]) => sql!.includes("platform='practice' AND"))!; expect(pretend.some((x) => x.includes("published_account"))).toBe(true); expect(pretend.filter((x) => /^SCAN p\b/.test(x))).toEqual([]);
    const grok = { ...claude, via: "bot" as const, label: "Grok" }; w.as(grok, "video.create", { kind: "short", title: "By a bot" }); expect(w.as(harry, "ask.create", { kind: "other", text: "Look at this", for: "grok" })).toMatchObject({ forId: null, forLabel: "Grok" });
    how.length = 0; expect(() => w.as(harry, "asks.list", { for: "Nobody at all" })).toThrow(/Nobody at all/); expect(how.filter(([sql]) => sql!.includes("FROM events") && !/id>\(SELECT max\(id\) FROM events\)-/.test(sql!))).toEqual([]);
  });
  it("says nothing until most of it is gone, and nothing at all on the paid plan", () => {
    const w = world(), m = meter(); w.out.meter = () => m; m.day = "2026-12-28"; m.read = ALLOWED.read * 0.5; expect(w.as(harry, "today", {}).allowance).toBeNull(); m.read = ALLOWED.read * 0.724; expect(w.as(harry, "today", {}).allowance).toBe(0.72);
    expect(w.as(harry, "usage", {})).toMatchObject({ used: 0.724, most: ALLOWED }); w.out.paid = true; expect(w.as(harry, "today", {}).allowance).toBeNull(); expect(w.as(harry, "usage", {})).toMatchObject({ used: 0, most: null });
  });
});

describe("the hourly reading of numbers", () => {
  const HOUR = 3_600_000;
  it("wakes no open page, unless something else is new too", () => {
    const w = world(), g = w.as(harry, "group.save", { name: "Main" }), yt = w.as(harry, "account.add", { groupId: g.id, platform: "youtube", name: "KnowItBall" }), at = START - 24 * HOUR, read = (more: object = {}) => { w.clock.now += HOUR; return [...run(w.db, HUB, w.out, "sync.save", { accountId: yt.id, ...more } as never).changed].filter((x) => x !== "events").sort(); }, post = (more: object = {}) => ({ posts: [{ externalId: "p1", title: "The slip", kind: "short", at, ...more }] });
    expect(read(post({ numbers: { views: 100 } }))).toEqual(["numbers", "results", "videos"]);
    for (let i = 0; i < 3; i++) expect(read({ ...post({ thumb: `https://pictures.test/${i}`, numbers: { views: 200 + i, likes: i } }), days: [{ day: "2026-12-28", followers: 900 + i }], profile: { handle: "@knowitball" } })).toEqual(i ? ["numbers"] : ["accounts", "numbers"]);
    expect(w.as(harry, "results.data", {}).rows[0]).toMatchObject({ views: 202, likes: 2 });
    for (const more of [{ link: "https://www.youtube.com/shorts/p1" }, { title: "The slip, again" }, { seconds: 41 }, { at: at - HOUR }]) { expect(read(post({ link: "https://www.youtube.com/shorts/p1", ...more })), JSON.stringify(more)).toEqual(["numbers", "results"]); if (!("title" in more)) continue; read(post()); }
    expect(read({ note: "Read slowly" })).toEqual(["accounts", "numbers"]); expect(read({ note: "Read slowly" })).toEqual(["numbers"]); expect(read({ gone: ["p1"], note: "Read slowly" })).toEqual(["numbers", "results"]); expect(read({ gone: ["p1"], note: "Read slowly" })).toEqual(["numbers"]);
    const fails = () => run(w.db, HUB, w.out, "sync.failed", { accountId: yt.id, note: "YouTube is busy." }).changed; expect([fails(), fails()]).toEqual([["accounts"], []]);
    for (const q of ["today", "videos.list", "calendar.range", "library.list", "posts.list", "basics"] as const) expect(AREAS_OF[q], q).not.toContain("numbers"); for (const q of ["results.data", "published.get", "accounts.list"] as const) expect(AREAS_OF[q], q).toContain("numbers");
  });
  it("looks at the newest posts of one format, not at all an account ever posted, and finds the same hit", () => {
    const w = world(), g = w.as(harry, "group.save", { name: "Main" }), yt = w.as(harry, "account.add", { groupId: g.id, platform: "youtube", name: "KnowItBall" }), DAY = 24 * HOUR, id = (kind: string, i: number) => `${kind}${i}`;
    // A year of a short nearly every day, a long one once a month, all followed from the start. Then one of each does far better.
    const made = [...Array.from({ length: 320 }, (_, i) => ({ kind: "short" as const, i, at: START - (i + 3) * DAY })), ...Array.from({ length: 11 }, (_, i) => ({ kind: "long" as const, i, at: START - (i * 30 + 3) * DAY - HOUR }))].map((x) => ({ externalId: id(x.kind, x.i), title: `${x.kind} number ${x.i}`, kind: x.kind, at: x.at, history: [1, 2, 3].map((d) => ({ at: x.at + d * DAY, views: 100 * d + (x.i % 7) })) }));
    w.hub("sync.save", { accountId: yt.id, posts: made }); w.events.length = 0; w.clock.now += HOUR; const all = w.db.all; let rows = 0; w.db.all = (q, ...a) => { const r = all(q, ...a); if (/FROM published p WHERE/.test(q)) rows += r.length; return r as never; };
    w.hub("sync.save", { accountId: yt.id, posts: [{ externalId: id("short", 0), numbers: { views: 4000 } }, { externalId: id("long", 0), numbers: { views: 9000 } }] }); expect(rows).toBe(150 + 11); w.db.all = all;
    const hits = w.db.all<{ text: string }>("SELECT text FROM events WHERE kind='hit' ORDER BY id").map((x) => x.text); expect(hits).toHaveLength(2); for (const k of ["short", "long"]) { const p = w.db.all<{ id: string }>("SELECT id FROM published WHERE externalId=?", id(k, 0))[0]!; expect(hits).toContain(`${k} number 0: ${w.as(harry, "published.get", { id: p.id }).score!.times!.toFixed(1)} times normal on KnowItBall`); }
  });
  it("writes down only what changed: 50 posts and 100 comments read again every hour, for ten accounts, were over half of what is free in a day", () => {
    const w = world(), g = w.as(harry, "group.save", { name: "Main" }), ig = w.as(harry, "account.add", { groupId: g.id, platform: "instagram", name: "KnowItBall" }), DAY = 24 * HOUR; let round = 0;
    const wrote = (fn: () => void) => { const n = () => w.db.all<{ n: number }>("SELECT total_changes() n")[0]!.n, was = n(); fn(); return n() - was; };
    // Meta signs the links of its pictures anew at every question. The end stands in them.
    const pic = (i: number, ends: number) => `https://cdn.pictures.test/${i}.jpg?_nc_gid=${++round}&oe=${Math.floor(ends / 1000).toString(16).toUpperCase()}`, views = new Map<number, number>();
    const read = (o: { comment?: number } = {}) => w.hub("sync.save", { accountId: ig.id, posts: Array.from({ length: 50 }, (_, i) => ({ externalId: `x${i}`, title: `Post ${i}`, kind: "short" as const, at: START - (5 + i) * DAY, thumb: pic(i, w.clock.now + 4 * DAY), numbers: { views: views.get(i) ?? 900 + i, likes: 9 } })), comments: Array.from({ length: 50 }, (_, i) => ({ externalId: `x${i}`, list: [0, 1].map((n) => ({ externalId: `c${i}-${n}`, author: "@fan", text: "Great", likes: i === 0 && n === 0 ? (o.comment ?? 0) : 0, at: START - DAY })) })), days: [{ day: "2026-12-28", followers: 900 }], profile: { handle: "@knowitball", url: "https://www.instagram.com/knowitball/", pictureUrl: pic(99, w.clock.now + 4 * DAY) } });
    read(); w.as(harry, "videos.list", {}); w.clock.now += HOUR; expect(wrote(() => read())).toBe(1);
    // What did change is written: views, likes on a comment.
    views.set(3, 5000); w.clock.now += HOUR; expect(wrote(() => read({ comment: 2 }))).toBeLessThan(6); const row = (i: number) => w.db.all<{ id: string; views: number; numbersAt: number; thumb: string }>("SELECT id,views,numbersAt,thumb FROM published WHERE externalId=?", `x${i}`)[0]!; expect(row(3)).toMatchObject({ views: 5000, numbersAt: w.clock.now }); expect(w.db.all("SELECT likes FROM comments WHERE externalId='c0-0'")).toEqual([{ likes: 2 }]);
    // A post that stands still is still written down once a day, and a picture gets its new link well before the old one ends.
    const first = row(9); w.clock.now += 21 * HOUR; read(); expect(row(9).numbersAt).toBe(w.clock.now); expect(row(9).thumb).toBe(first.thumb); w.clock.now += 2 * DAY; read(); expect(row(9).thumb).not.toBe(first.thumb); expect(w.db.all<{ n: number }>("SELECT count(*) n FROM snaps WHERE publishedId=?", row(9).id)[0]!.n).toBe(3);
  });
});
