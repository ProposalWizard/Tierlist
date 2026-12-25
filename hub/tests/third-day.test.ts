/** The third round of trial days, on the real content: what Harry's phone, Mikey's Claude, Grok and the game's bot stumbled over there. Each of these once was, or could have become, a wrong post or a wrong answer. */
import { beforeEach, describe, expect, it } from "vitest";
import { door, fill, SITE, type Door } from "./door";

let d: Door, f: ReturnType<typeof fill>, me: string, plain: string, grok: string, maker: string;
beforeEach(() => { d = door(); f = fill(d, 14); me = d.key({ mayApprove: true }); plain = d.key({ label: "Plain Claude" }); grok = d.key({ kind: "bot", label: "Grok", job: "social", mayApprove: true }, [d.ids.harry, "harry"]); maker = d.key({ kind: "bot", label: "Creator", job: "maker" }); });
const say = async (key: string, name: string, args: Record<string, unknown> = {}) => { const r = await d.use(key, name, args); expect(r.error, `${name}: ${r.text}`).toBe(false); return r.text; };
const no = async (key: string, name: string, args: Record<string, unknown> = {}) => { const r = await d.use(key, name, args); expect(r.error, `${name} should have said no: ${r.text}`).toBe(true); return r.text; };
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, H = () => f.H, M = () => ({ ...f.H, personId: d.ids.mikey, name: "Mikey" });
const post = (id: string) => f.r.as(f.H, "post.get", { id }), postIn = (t: string) => /\b(s[a-hj-km-np-z2-9]{9})\b/.exec(t)![1]!, code = (t: string) => /Yes code: (\S+)/.exec(t)?.[1], first = (t: string) => t.split("\n")[0]!;
const up = (who = M(), note = "Names come in earlier") => { const r = f.r.upload(who, f.videos[0]!); f.r.as(who, "version.note", { id: r.id, note }); return r; };
const ready = async (key: string, o: object = {}) => { const t = await say(key, "prepare_post", { video: "short 1", day: "today", time: "21:30", accounts: ["Knowitball tiktok"], ...o }); return { t, id: postIn(t), seen: code(t) }; };

describe("one version is named wherever a post waits for a yes", () => {
  const A_YES = "A yes sends version 1, the one in this post. Version 2 is newer: by Mikey, 2 min ago, \"Names come in earlier\". To send that one: change_post with version 2 first, and show them that post.", old = /by itself once|takes it by itself/;
  const waiting = async (key = me) => { const p = await ready(key); up(); d.clock.now += 2 * MIN; f.r.answers.forget(); return p; };
  it("when the post is opened, in today, in the calendar and with the video", async () => {
    const p = await waiting(); expect((await say(me, "open", { what: p.id })).split("\n")[1]).toBe(A_YES); for (const [name, args] of [["today", {}], ["calendar", {}], ["open", { what: "short 1" }]] as const) { const t = await say(me, name, args); expect(t, name).toMatch(/v1 · Mon 28 Dec 21:30 \(today\) · Knowitball \(TikTok\).* · a yes sends version 1, version 2 is newer/); expect(t, name).not.toMatch(old); }
  });
  it("when it is made ready, and after every change", async () => {
    // Version 1 has its yes from an earlier post, so a new post takes that one, although a newer one is there.
    f.r.as(H(), "version.approve", { id: f.r.as(H(), "video.get", { id: f.videos[0]! }).versions[0]!.id }); up(); d.clock.now += 2 * MIN; const p = await ready(me); expect(p.t).toContain(`version 1\n${A_YES}\n`);
    for (const change of [{ time: "22:00" }, { words: [{ caption: "Another line" }] }, { note: "Have a look" }]) expect(await say(me, "change_post", { post: p.id, ...change })).toContain(`\n${A_YES}\n`);
  });
  it("a yes sends that version and no other, through a chat and on the site", async () => {
    const a = await waiting(); expect(await no(me, "approve", { what: a.id, said: "yes send it", seen: a.seen })).toMatch(/^Nothing was approved: version 2 is newer, and this post still sends version 1\./); expect(await say(me, "approve", { what: a.id, said: "yes, the one in it", seen: a.seen, version: 1 })).toMatch(/^Yes recorded/);
    const v = f.r.as(H(), "video.get", { id: f.videos[0]! }).versions; expect(v.map((x) => [x.n, x.approved])).toEqual([[2, false], [1, true]]); expect(post(a.id)).toMatchObject({ state: "approved", version: { n: 1 }, versionId: v[1]!.id }); expect((await say(me, "open", { what: a.id })).split("\n")[1]).toMatch(/^Version 1 goes out, the one that has its yes\. Version 2 is newer: .* To send that one: change_post with version 2, and then it needs a new yes\.$/);
    f.r.as(H(), "post.cancel", { id: a.id }); f.r.answers.forget(); const b = await ready(me, { version: "1" }); f.r.as(H(), "post.approve", { id: b.id }); expect(post(b.id)).toMatchObject({ state: "approved", version: { n: 1 } }); expect(f.r.as(H(), "video.get", { id: f.videos[0]! }).versions[0]!.approved).toBe(false);
  });
  it("the newer one after change_post, and the old code doesn't count for it", async () => {
    const p = await waiting(), t = await say(me, "change_post", { post: p.id, version: "2" }); expect(t).not.toContain("is newer"); expect(t).not.toContain("A yes sends version"); expect(t).toContain(", version 2 (not approved yet: a yes to this post approves it too)"); expect(await no(me, "approve", { what: p.id, said: "yes", seen: p.seen })).toContain("This post changed after it was shown."); expect(await say(me, "approve", { what: p.id, said: "yes that one", seen: code(t) })).toMatch(/^Yes recorded/); expect(post(p.id)).toMatchObject({ state: "approved", version: { n: 2 } });
  });
  it("somebody approves the newer version meanwhile: the post moves to it, and a yes to what was shown before no longer counts", async () => {
    const p = await waiting(); f.r.as(H(), "version.approve", { id: f.r.as(H(), "video.get", { id: f.videos[0]! }).versions[0]!.id }); f.r.answers.forget(); expect(post(p.id)).toMatchObject({ state: "draft", version: { n: 2 }, newer: null }); expect(await no(me, "approve", { what: p.id, said: "yes", seen: p.seen })).toContain("This post changed after it was shown."); expect(post(p.id).state).toBe("draft");
  });
  it("a bot that can't change posts is told who can put it in", async () => { const p = await waiting(); expect((await say(maker, "open", { what: p.id })).split("\n")[1]).toBe(`${A_YES.split(" To send")[0]} Mikey can put that one in on the site first: ${SITE}/knowitball/video/${f.videos[0]}?tab=post`); });
});

describe("what the results always say: the posts themselves", () => {
  const out = (i: number, views: number | null, o: { account?: string; videoId?: string; days?: number } = {}) => { const x = f.r.as(H(), "post.log", { accountId: o.account ?? f.acc.yt.id, title: `Real Madrid ${2010 + i} Where Are They Now`, kind: "short", at: d.clock.now - (o.days ?? i + 1) * DAY + HOUR, ...(o.videoId ? { videoId: o.videoId } : {}) }); if (views != null) f.r.as(H(), "published.numbers", { id: x.id, views }); return x; };
  const list = (t: string) => t.slice(t.indexOf("\nPosts, most views first:\n") + 26).split("\n").filter((l) => l.startsWith("- "));
  it("\"how did this week do\", also while it is too early to compare anything", async () => {
    const a = out(1, 8_900), b = out(2, 35_700), c = out(3, null), v = out(4, 31_800, { videoId: f.videos[0]!, account: f.acc.tt.id }); f.r.answers.forget(); const t = await say(me, "results", { days: 7 }); expect(t).toContain("\nFinding: Too early to say: 4 posts so far.");
    expect(t).toMatch(new RegExp(`\\nPosts, most views first:\\n- 35,700 views: short "Real Madrid 2012 Where Are They Now" \\(${b.id}\\), YouTube, Fri 25 Dec\\n- 31,800 views: short 001 "[^"]+", Knowitball \\(TikTok\\), Wed 23 Dec\\n- 8,900 views: short "Real Madrid 2011 Where Are They Now" \\(${a.id}\\), YouTube, Sat 26 Dec\\n- no numbers yet: short "Real Madrid 2013 Where Are They Now" \\(${c.id}\\), YouTube, Thu 24 Dec\\n`)); void v;
    // Nothing can be compared, so there is no "x" to explain and nothing to keep or rethink.
    for (const x of ["times normal: a post against", "Keep doing", "Rethink", "Never tried", "Hook by format", "Newest posts"]) expect(t).not.toContain(x); expect(await say(me, "results", { accounts: ["youtube"], days: 7 })).toContain("\nPosts, most views first:\n- 35,700 views: ");
  });
  it("at most ten of them, five in the short answer, and how many more there are", async () => {
    for (let i = 0; i < 14; i++) out(i, 1_000 + i * 100, { days: (i % 6) + 1 }); f.r.answers.forget(); const t = list(await say(me, "results", { days: 7 })), s = await say(me, "results", { days: 7, short: true }); expect(t.slice(0, 11).map((l) => /^- ([\d,]+) views/.exec(l)?.[1] ?? l)).toEqual(["2,300", "2,200", "2,100", "2,000", "1,900", "1,800", "1,700", "1,600", "1,500", "1,400", "- and 4 more"]); expect(list(s).at(-1)).toBe("- and 9 more"); expect(list(s)).toHaveLength(6); expect(s.length).toBeLessThan(1_000);
  });
  it("says how many posts nobody has sorted, instead of a job that reads like a finding", async () => {
    for (let i = 0; i < 9; i++) out(i, 1_000 + i * 10, { account: i % 2 ? f.acc.yt.id : f.acc.tt.id, days: 8 + i }); for (let i = 0; i < 9; i++) out(40 + i, 2_000 + i * 10, { days: 9 + i }); f.r.answers.forget(); for (const o of [{}, { short: true }]) { const t = await say(me, "results", o); expect(t).not.toContain("Say what each post is"); expect(t).toMatch(/None of the 18 posts has a hook, series or audience yet, so kinds of videos can't be compared\./); }
    const x = f.r.as(H(), "video.create", { title: "Last To Win: 2006", series: "Last To Win" }); for (let i = 0; i < 4; i++) f.r.as(H(), "published.match", { id: out(20 + i, 9_000, { days: 10 + i }).id, videoId: x.id }); f.r.answers.forget(); const s = await say(me, "results", { short: true }); expect(s).toContain("18 of 22 posts have no hook, series or audience yet, so kinds of videos can't be compared."); expect(s).toMatch(/\nBy series, against normal: Last To Win [\d.]+x \(4\)\./); expect(s).not.toContain("could be luck");
  });
  it("a comparison that can't be made says why, and shows the posts all the same", async () => {
    for (let i = 0; i < 5; i++) out(i, 1_000 + i * 10); f.r.answers.forget(); const t = await say(me, "results", { days: 7, compare: ["series"] }); expect(t).toContain("\nNothing to compare by series yet: none of the 5 posts has one.\nPosts, most views first:\n- 1,040 views: "); const k = await say(me, "results", { days: 7, compare: ["kind"] }); expect(k).toMatch(/\nFormat \(times normal, posts\):\n- Short: too early \(5\), 5,100 views$/); expect(k).not.toContain("Posts, most views first");
  });
  it("says since when followers were counted, when that is later than the first day asked for", async () => {
    f.r.hub("sync.save", { accountId: f.acc.tt.id, posts: [], days: [{ day: "2026-12-10", followers: 1_140 }, { day: "2026-12-28", followers: 1_200 }] } as never); out(1, 900, { account: f.acc.tt.id }); f.r.answers.forget(); expect(await say(me, "results", {})).toContain("Followers +60, counted since 10 Dec"); expect(await say(me, "results", { short: true })).toContain("Followers +60, counted since 10 Dec."); expect(await say(me, "results", { from: "2026-12-11" })).not.toContain("counted since");
  });
});

describe("the number a video gets", () => {
  it("is the one that was promised elsewhere, when it is still free", async () => {
    const t = await say(me, "save_video", { title: "Real Madrid 2019 Where Are They Now", code: "218", series: "Where Are They Now" }); expect(t).toMatch(/^Made: short 218 "Real Madrid 2019 Where Are They Now" · /); expect(f.r.as(H(), "video.find", { q: "short 218" }).video).toMatchObject({ num: 218, code: "218", kind: "short" });
    // The next one without a wish goes on from there, and each format counts for itself.
    expect(await say(me, "save_video", { title: "No wish" })).toContain('short 219 "No wish"'); expect(await say(grok, "save_video", { title: "Ronaldo, the film", code: "long 25" })).toContain('long 025 "Ronaldo, the film"'); expect(await say(maker, "save_video", { title: "Table", kind: "static", code: 40 })).toContain('static 040 "Table"');
  });
  it("is refused when it is taken, with whose it is and the next free one", async () => {
    await say(me, "save_video", { title: "The first one", code: "218" }); const n = f.r.as(H(), "videos.list", {}).length, t = await no(me, "save_video", { title: "Another idea", code: "#218" }); expect(t).toBe('218 is already "The first one". The next free number is 219.'); expect(f.r.as(H(), "videos.list", {})).toHaveLength(n);
    // In another format the same number is free.
    expect(await say(me, "save_video", { title: "Another idea", code: "218", kind: "long" })).toContain('long 218 "Another idea"'); expect(await no(me, "save_video", { title: "X", code: "v18b" })).toBe('A number looks like 218 or "long 25", not "v18b".'); expect(await no(me, "save_video", { title: "X", code: "long 25", kind: "short" })).toBe("code says long and kind says short. Which one is it?");
  });
  it("stays when the video changes, also when the chat repeats it", async () => {
    expect(await say(me, "save_video", { video: "short 1", code: "001", title: "A better title" })).toMatch(/^Changed: .*short 001 "A better title"/); expect(await no(me, "save_video", { video: "short 1", code: "300" })).toContain("A video keeps its number."); await say(me, "save_video", { title: "Long and early", code: "2", kind: "long" });
    const t = await say(me, "save_video", { video: "short 2", kind: "long", code: "2" }); expect(t).toContain("\nThe number 2 was taken."); expect(t).toMatch(/^Changed: .*long 0\d\d "/);
  });
});

describe("a post that is on record already", () => {
  const LINK = "https://www.youtube.com/watch?v=abcdefghijk", outOf = (i: number) => f.r.as(H(), "video.get", { id: f.videos[i]! }), old = () => { const x = f.r.as(H(), "post.log", { accountId: f.acc.yt.id, videoId: f.videos[7]!, at: d.clock.now - 21 * DAY, link: LINK }); f.r.as(H(), "published.numbers", { id: x.id, views: 238_000 }); return x; };
  it("\"I just put short 8 on YouTube\" records nothing when it is there since three weeks, and says what is there", async () => {
    const x = old(), t = await say(grok, "mark_posted", { video: "short 8", accounts: ["youtube"], day: "today" }); expect(t).toMatch(new RegExp(`^Nothing was recorded\\. short 008 "[^"]+" is out there already:\\n- ${x.id} · Knowitball \\(YouTube\\) · out Mon 7 Dec 10:00 · 238K views · .*abcdefghijk\\n\\nIf it really went up there a second time: the same call with again: true\\.`)); expect(outOf(7).published).toHaveLength(1);
    const u = await say(grok, "mark_posted", { video: "short 8", accounts: ["youtube"], day: "today", again: true, link: "https://www.youtube.com/watch?v=zzzzzzzzzzz" }); expect(u).toMatch(/^Marked as posted: short 008/); expect(outOf(7).published.map((y) => y.link)).toEqual(["https://www.youtube.com/watch?v=zzzzzzzzzzz", LINK]);
  });
  it("never saves numbers or a link it did not know where to put", async () => {
    const x = old(); expect(first(await say(me, "mark_posted", { video: "short 8", accounts: ["youtube"], day: "today", views: 1_200 }))).toMatch(/^Nothing was recorded, no numbers either\. short 008/); expect(await say(me, "mark_posted", { video: "short 8", accounts: ["youtube"], day: "today", views: 1_200 })).toContain(`If the numbers are for the post that is there: post ${x.id}, and no day.`); expect(outOf(7).published[0]!.views).toBe(238_000);
    expect(await no(me, "mark_posted", { video: "short 8", accounts: ["youtube"], link: "https://www.tiktok.com/@x/video/7300000000000000001" })).toMatch(/^That is a link to TikTok, and .* is on YouTube\.$/); expect(outOf(7).published).toHaveLength(1);
  });
  it("records the accounts that are new and says which one already had it", async () => {
    old(); const t = await say(me, "mark_posted", { video: "short 8", accounts: ["youtube", "instagram"], day: "today" }); expect(t).toMatch(/^Marked as posted: short 008 "[^"]+"\n- p\w+ · Knowitball \(Instagram\) · out Mon 28 Dec 10:00 \(today\)/); expect(t).toContain("\n\nNothing was recorded for Knowitball (YouTube). short 008"); expect(outOf(7).published).toHaveLength(2);
  });
  it("is not made twice when the chat lost the connection and sends a post without a video again", async () => {
    const a = { title: "Live from the pub", accounts: ["knowitball tiktok"], views: 40 }; await say(me, "mark_posted", a); const t = await say(me, "mark_posted", { ...a, views: 55 }); expect(first(t)).toBe("Added to the post from Mon 28 Dec 10:00 (today)."); expect(f.r.as(H(), "out.find", { q: "live from the pub" }).map((x) => x.views)).toEqual([55]);
  });
});

describe("a record that was a mistake", () => {
  const typed = (i: number, account = f.acc.ig.id) => f.r.as(H(), "post.log", { accountId: account, videoId: f.videos[i]! });
  it("\"no, that was the wrong video, take it back\"", async () => {
    const x = typed(9); f.r.as(H(), "published.numbers", { id: x.id, views: 40 }); const t = await say(grok, "mark_posted", { video: "short 9", accounts: ["instagram"], undo: true }); expect(t).toMatch(/^Taken out: short 009 "[^"]+" on Knowitball \(Instagram\), today, 10:00\. It counts nowhere any more, and the 40 views typed in for it went with it\.\n\nIt is out nowhere now, so it is back to Making\./);
    expect(f.r.as(H(), "video.get", { id: f.videos[9]! }).video.stage).toBe("making"); expect(await say(me, "open", { what: "short 9", parts: ["history"] })).toMatch(/ · Grok · Not posted by hand after all: "/); expect(await no(me, "mark_posted", { video: "short 9", accounts: ["instagram"], undo: true })).toMatch(/^The hub has no post of short 009 "[^"]+" there, so there is nothing to take out\.$/);
  });
  it("is asked for by its id when there are two, and says where the video is still out", async () => {
    const a = typed(9), b = typed(9, f.acc.tt.id); expect(await no(me, "mark_posted", { video: "short 9", undo: true })).toMatch(new RegExp(`^Which one: (${a.id}|${b.id}) \\(.*\\) or (${a.id}|${b.id}) \\(.*\\)\\? Send it as post\\.$`)); const t = await say(maker, "mark_posted", { post: a.id, undo: true }); expect(t).toMatch(new RegExp(`\\n\\nStill out:\\n- ${b.id} · Knowitball \\(TikTok\\)`));
  });
  it("is only ever something typed in by hand: not what the platform showed, and not a post of the hub", async () => {
    f.r.hub("sync.save", { accountId: f.acc.yt.id, posts: [{ externalId: "abcdefghijk", title: "Something from the phone", at: d.clock.now - DAY, kind: "short", numbers: { views: 10 } }] } as never); const [x] = f.r.as(H(), "out.find", { q: "something from the phone" }); expect(await no(me, "mark_posted", { post: x!.id, undo: true })).toMatch(/^The hub saw that post on .* itself, so it can't be taken out\.$/);
    const { id } = await ready(me); expect(await no(me, "mark_posted", { post: id, undo: true })).toContain("To stop one: change_post with cancel."); expect(await no(me, "mark_posted", { post: x!.id, undo: true, views: 5 })).toContain("undo only takes a record out.");
  });
  it("tied to the wrong video goes to the right one, and the wrong one is not called posted any more", async () => {
    const x = typed(9); expect(await say(me, "mark_posted", { post: x.id, video: "short 10" })).toContain("It is now tied to short 010"); expect([9, 11].map((i) => f.r.as(H(), "video.get", { id: f.videos[i]! }).video.stage)).toEqual(["making", "posted"]);
  });
});
