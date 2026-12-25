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
