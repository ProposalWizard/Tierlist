import { describe, expect, it } from "vitest";
import { Book } from "../worker/core/book";
import { ALLOWED, take, turn, usedOf, type Meter } from "../worker/core/meter";
import { run } from "../worker/core/areas";
import { HUB } from "../worker/core/kit";
import { AREAS_OF } from "../web/src/lib/areas";
import { harry, memoryDb, START, world } from "./world";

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
});
