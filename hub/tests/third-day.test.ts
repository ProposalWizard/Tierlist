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

describe("a post that is stopped after its yes", () => {
  const booked = async (o: { by?: string; said?: string; from?: string } = {}) => { const p = await ready(me); await say(o.by ?? me, "approve", { what: p.id, said: o.said ?? "yes send it", seen: p.seen, ...(o.from ? { from: o.from } : {}) }); d.clock.now += 5 * MIN; f.r.answers.forget(); return p.id; };
  it("says whose yes it had, when and in which words, so they can be told", async () => {
    const t = await say(plain, "change_post", { post: await booked(), cancel: true }); expect(t).toMatch(/^Cancelled: s\w+ · short 001 .*\n\nNothing of it goes out\. The video, its words and its versions are all still there\.\n\nIt had Mikey's yes \(today, 10:00, passed on by Mikey's Claude: "yes send it"\)\.$/);
    // Grok works for everybody, so Harry hears that somebody else stopped what he had said yes to.
    const id = await booked({ by: grok, said: "yes, send that one", from: "Harry" }); expect(await say(grok, "change_post", { post: id, cancel: true })).toMatch(/\n\nIt had Harry's yes \(today, 10:05, passed on by Grok: "yes, send that one"\)\. Tell them\.$/);
    const { id: site } = await ready(me); f.r.as(H(), "post.approve", { id: site }); f.r.answers.forget(); expect(await say(me, "change_post", { post: site, cancel: true })).toMatch(/\n\nIt had Harry's yes \(today, 10:10, on the site\)\. Tell them\.$/);
  });
  it("says so for the rest, when a part is out", async () => {
    const { id } = await ready(me, { accounts: ["tiktok", f.acc.me.name] }); f.r.as(H(), "post.approve", { id }); f.r.as(H(), "post.handDone", { targetId: post(id).targets.find((t) => t.accountId === f.acc.me.id)!.id }); f.r.answers.forget();
    expect(await say(me, "change_post", { post: id, cancel: true })).toMatch(/\n\nIt is already out on .*\(Facebook profile\), and stays there\. A person can take it down in the app itself\.\n\nThe rest had Harry's yes \(today, 10:00, on the site\)\. Tell them\.$/);
  });
  it("says nothing of a yes when nobody had given one, and names it after any other change", async () => {
    const p = await ready(me); expect(await say(me, "change_post", { post: p.id, cancel: true })).not.toMatch(/yes \(|Tell them/); const id = await booked(); expect(first(await say(grok, "change_post", { post: id, time: "22:00" }))).toBe("Changed: it goes out Mon 28 Dec 22:00 (today). It had Mikey's yes, but that was for how it was before, so it needs a new one.");
  });
});

describe("a post that did not go out", () => {
  const TT = "TikTok didn't answer.", set = (id: string, state: string, error: string | null, tries = 0) => { f.r.db.run("UPDATE targets SET state=?, error=?, tries=?, changedAt=? WHERE id=?", state, error, tries, d.clock.now, id); f.r.answers.forget(); }, on = (id: string, p: string) => post(id).targets.find((t) => t.account.platform === p)!;
  /** One on its way whose time was a minute ago. */
  const sent = async (accounts: string[] = ["Knowitball tiktok"]) => { const p = await ready(me, { time: "now", day: undefined, accounts }); await say(me, "approve", { what: p.id, said: "yes", seen: p.seen }); d.clock.now += MIN; f.r.answers.forget(); return p.id; };
  const failed = async () => { const id = await sent(); set(on(id, "tiktok").id, "failed", TT); f.r.db.run("UPDATE posts SET state='failed', changedAt=? WHERE id=?", d.clock.now, id); f.r.db.run("DELETE FROM jobs WHERE key=?", on(id, "tiktok").id); f.r.answers.forget(); return id; };
  it("says that the hub does not try it again by itself, and what does", async () => {
    const id = await failed(), t = await say(me, "open", { what: id }); expect(t).toMatch(/\nState: did not post, yes from Mikey .*\nThe hub will not try it again by itself\. change_post with retry sends it again, on the yes this post has \(until 13:00\)\.\n/); expect(t).toContain("- Knowitball (TikTok): did not post · TikTok didn't answer.\n");
    for (const [name, args] of [["today", {}], ["calendar", {}], ["open", { what: "short 1" }]] as const) expect(await say(grok, name, args), name).toMatch(/did not post · Knowitball \(TikTok\): TikTok didn't answer\. · the hub won't try again by itself/);
    // A key that can't press "try again" says who can, and where.
    expect(await say(maker, "open", { what: id })).toMatch(/The hub will not try it again by itself\. .+ can send it again here: https:\/\/hub\.test\/knowitball\/video\/v\w+\?tab=post\n/);
  });
  it("hours later it takes a new time and a new yes, given in one go", async () => {
    const id = await failed(); d.clock.now += 4 * HOUR; f.r.answers.forget(); const t = await say(me, "open", { what: id }); expect(t).toContain("\nThe hub will not try it again by itself. The post is more than 3 hours late, so it needs a new time and a new yes. When Mikey says so: approve, with the new day and time.\n"); expect(await say(me, "today")).toMatch(/TikTok didn't answer\. · more than 3 hours late, so it needs a new time and a new yes\n/);
    expect(await say(plain, "open", { what: id })).toMatch(/needs a new time and a new yes\. Harry or Mikey can do that here: https/); expect(await say(me, "approve", { what: id, said: "yes, at 8 tonight", seen: post(id).print, time: "20:00" })).toMatch(/^Yes recorded, with Mikey's words .* It goes out Mon 28 Dec 20:00/); expect(post(id)).toMatchObject({ state: "approved" });
  });
  it("one that was stopped while the platform does not answer: today says that it is still set there, and where to take it off", async () => {
    const p = await ready(me, { accounts: ["youtube"], time: "18:00" }); await say(me, "approve", { what: p.id, said: "yes", seen: p.seen }); await say(me, "change_post", { post: p.id, cancel: true }); const t = on(p.id, "youtube").id, at = post(p.id).at!, link = "https://studio.youtube.com/video/x/edit"; expect(await say(me, "today")).not.toContain("SHOULD NOT BE OUT");
    f.r.db.run("INSERT OR REPLACE INTO jobs (id,kind,key,runAt,tries,data) VALUES (?,'post.tidy',?,?,0,?)", `post.tidy:${t}`, t, at, JSON.stringify({ told: true, goes: at, link })); f.r.answers.forget(); expect(await say(grok, "today")).toMatch(/\nSHOULD NOT BE OUT, AND THE HUB CAN'T TAKE IT OFF \(somebody has to do it there\).*\n- short 001 "[^"]+" · Knowitball \(YouTube\) · still set for .*18:00.* · https:\/\/studio\.youtube\.com\/video\/x\/edit\n/);
    d.clock.now = at + MIN; f.r.answers.forget(); expect(await say(grok, "today")).toMatch(/Knowitball \(YouTube\) · was set for .*18:00.*, so it may be public · https/);
  });
  it("says when the hub tries again, while it still does, so nobody posts it by hand meanwhile", async () => {
    const id = await sent(), t = on(id, "tiktok"), next = d.clock.now + 5 * MIN; set(t.id, "preparing", `${TT} The hub will try again.`, 3); f.r.db.run("UPDATE jobs SET runAt=? WHERE id=?", next, `post.step:${t.id}`); f.r.answers.forget(); expect(post(id).targets[0]!.again).toBe(next);
    const x = await say(me, "open", { what: id }); expect(x).toMatch(/\nState: going out now, yes from Mikey .*\nThe hub is still trying Knowitball \(TikTok\), so nobody posts it there by hand meanwhile\.\n/); expect(x).toContain("- Knowitball (TikTok): getting ready · TikTok didn't answer. The hub tries again by itself at 10:06.\n"); expect(x).not.toMatch(/will try again\.|will not try/);
    const day = await say(grok, "today"); expect(day).toMatch(/\nGOING OUT NOW\n- s\w+ · short 001 .* · Knowitball \(TikTok\): TikTok didn't answer\. The hub tries again by itself at 10:06\.\n/); expect(day).not.toContain("DID NOT GO OUT"); d.clock.now = next; f.r.answers.forget(); expect(await say(me, "open", { what: id })).toContain("tries again by itself in a moment.");
    // It was sent, and nobody knows yet whether it is out: then looking is all it does.
    set(t.id, "checking", "TikTok hasn't said whether this is out. The hub will try again.", 1); expect(await say(me, "open", { what: id })).toContain("TikTok hasn't said whether this is out. The hub looks again by itself in a moment.");
  });
  it("tells one account from the other, also when both have the same words", async () => {
    const id = await sent(["Knowitball tiktok", "Knowitball youtube"]), tt = on(id, "tiktok"), yt = on(id, "youtube"); set(tt.id, "failed", TT); set(yt.id, "preparing", "YouTube is busy. The hub will try again.", 2); f.r.db.run("UPDATE jobs SET runAt=? WHERE id=?", d.clock.now + 2 * HOUR, `post.step:${yt.id}`); f.r.answers.forget(); const t = await say(me, "open", { what: id });
    expect(t).toContain("\nThe hub will not try Knowitball (TikTok) again by itself. change_post with retry sends it again, on the yes this post has (until 13:00). The hub is still trying Knowitball (YouTube), so nobody posts it there by hand meanwhile.\n"); expect(t).toMatch(/- Knowitball \(TikTok\): did not post · TikTok didn't answer\.\n/); expect(t).toMatch(/- Knowitball \(YouTube\): getting ready · YouTube is busy\. The hub tries again by itself at 12:01\.\n/);
    // In today it stands once, with what is lost: that is the one somebody has to do something about.
    const day = await say(me, "today"); expect(day).not.toContain("GOING OUT NOW"); expect(day).toMatch(/\nDID NOT GO OUT [^\n]*\n- s\w+ · [^\n]*Knowitball \(TikTok\): TikTok didn't answer\. · the hub won't try again by itself · Knowitball \(YouTube\): YouTube is busy\. The hub tries again by itself at 12:01\.\n\n/);
  });
  it("has no second try to offer when the video was put away, or is there already", async () => {
    const id = await failed(); f.r.as(H(), "video.archive", { id: f.videos[0]! }); f.r.answers.forget(); expect(await say(me, "open", { what: id })).toContain("The hub will not try it again by itself. Its video was put away, so that has to come back first.\n"); f.r.as(H(), "video.archive", { id: f.videos[0]!, on: false }); f.r.answers.forget();
    f.r.as(H(), "post.log", { accountId: f.acc.tt.id, videoId: f.videos[0]!, again: true }); f.r.answers.forget(); const t = await say(me, "open", { what: id }); expect(t).toMatch(/\nThe hub will not try it again by itself\.\n/); expect(t).toMatch(/\nThe video is out already on Knowitball \(TikTok\), since Mon 28 Dec 10:01 \(today\)\.\n/);
  });
});

describe("the days ahead", () => {
  const head = async (from: string, more: object = {}) => first(await say(me, "calendar", { from, ...more }));
  it("are asked for the way people say them", async () => {
    for (const [from, days] of [["next 7 days", "Mon 28 Dec (today) to Sun 3 Jan"], ["the next two weeks", "Mon 28 Dec (today) to Sun 10 Jan"], ["last 7 days", "Tue 22 Dec to Mon 28 Dec (today)"], ["over the last 3 days", "Sat 26 Dec to Mon 28 Dec (today)"], ["next week", "Mon 4 Jan to Sun 10 Jan"], ["Last week", "Mon 21 Dec to Sun 27 Dec (yesterday)"], ["this weekend", "Sat 2 Jan to Sun 3 Jan"], ["this month", "Tue 1 Dec to Thu 31 Dec"], ["next month", "Fri 1 Jan to Sun 31 Jan"], ["last month", "Sun 1 Nov to Mon 30 Nov"], ["monday", "Mon 28 Dec (today) to Sun 3 Jan"]] as const) expect(await head(from), from).toBe(`Knowitball, ${days}. London time.`);
    expect(await head("next week", { days: 2 })).toContain("Mon 4 Jan to Tue 5 Jan"); expect(await no(me, "calendar", { from: "next 90 days" })).toBe("62 days at most in one go."); expect(await no(me, "calendar", { from: "next 0 days" })).toContain("is not a day the hub can read");
    // The first and the last day of a month, wherever today stands in it.
    d.clock.now = Date.parse("2027-01-31T10:00:00Z"); f.r.answers.forget(); expect(await head("next month")).toContain("Mon 1 Feb (tomorrow) to Sun 28 Feb"); expect(await head("last month")).toContain("Tue 1 Dec to Thu 31 Dec"); expect(await head("this weekend")).toContain("Sat 30 Jan (yesterday) to Sun 31 Jan (today)");
  });
  it("the results take the same words, for what has been", async () => {
    expect(first(await say(me, "results", { from: "last 7 days" }))).toBe(first(await say(me, "results", { days: 7 }))); expect(first(await say(me, "results", { from: "this week" }))).toBe("Knowitball results, today."); expect(first(await say(me, "results", { from: "last weekend" }))).toBe("Knowitball results, 26 to 27 Dec."); expect(await no(me, "results", { from: "next week" })).toBe('"next week" hasn\'t happened yet.');
  });
  it("every planned video says what it still misses, so nobody opens them one by one", async () => {
    f.r.as(H(), "doc.save", { videoId: f.videos[6]!, kind: "script", body: "He guarded an empty goal." }); f.r.as(H(), "words.save", { videoId: f.videos[7]!, accounts: [{ accountId: f.acc.tt.id, words: { caption: "Only on TikTok" } }] }); f.r.as(H(), "version.approve", { id: f.r.as(H(), "video.get", { id: f.videos[1]! }).versions[0]!.id }); await say(me, "prepare_post", { video: "short 3", time: "now", accounts: ["tiktok"] });
    const t = await say(grok, "calendar", { from: "next 7 days" }), of = (n: string) => new RegExp(`\\n- planned: [^\\n]* · ${n} "[^\\n]*" · \\w+ · \\w+ · ([^·\\n]+) · v\\w+(?:\\n|$)`).exec(t)?.[1];
    expect([of("short 001"), of("short 002"), of("short 003"), of("short 007"), of("short 008"), of("long 001"), of("static 001")]).toEqual(["has v1 (needs a yes) and words, no post yet", "has v1 (approved) and words, no post yet", "has v1 and words, its post has no time yet", "has a script, no video or words yet", "has words, no script or video yet", "no script, video or words yet", "no picture or words yet"]);
    expect(t).toContain("\nNothing on: Thu 31 Dec to Sun 3 Jan\n");
  });
});

describe("how long a script takes to say", () => {
  const words = (n: number) => Array.from({ length: n }, () => "goal").join(" ");
  it("stands in the answer that saved it, with the video, and with the script itself", async () => {
    const t = await say(me, "write", { to: "script", video: "short 7", text: words(80) }); expect(t).toMatch(/^Made the script of short 007 "[^"]+": 399 letters, about 29 seconds to say, rev 1\. https/); expect(await say(me, "write", { to: "script", video: "short 7", add: words(200) })).toMatch(/^Saved the script of .*: 1,400 letters, about 1 min 40 s to say, rev 2\./);
    expect(await say(me, "open", { what: "short 7" })).toMatch(/\nScript \(part script\): d\w+, 1,400 letters, about 1 min 40 s to say, rev 2, last changed by Mikey's Claude just now\n/); expect(await say(me, "open", { what: "short 7", parts: ["script"] })).toMatch(/\nThe script: d\w+ · rev 2 · 1,400 letters · about 1 min 40 s to say · last changed by/);
    // A page is read, not said. And nobody says what stands on a picture.
    expect(await say(me, "write", { to: "page", title: "Facts", text: words(80) })).toMatch(/: 399 letters, rev 1\./); expect(await say(me, "write", { to: "script", video: "static 1", text: words(80) })).toMatch(/: 399 letters, rev 1\./); expect(await say(me, "write", { to: "script", video: "short 8", text: words(1375) })).toContain(", about 8 minutes to say, ");
  });
  it("and an upload says how long the video is next to it", () => {
    const sent = (video: string, o: object = {}) => { const x = f.r.as(M(), "file.start", { name: "cut.mp4", type: "video/mp4", what: { to: "version", videoId: video } }); return f.r.hub("file.ready", { id: x.id, bytes: 1000, ...o } as never) as unknown as { says: string; long: string | null }; };
    f.r.as(H(), "doc.save", { videoId: f.videos[6]!, kind: "script", body: words(80) }); expect(sent(f.videos[6]!, { seconds: 28 })).toMatchObject({ says: expect.stringMatching(/^Uploaded as version 1 of 007 .* It waits on Edits for somebody to look at it\.$/), long: "It is 0:28 long, and its script takes about 29 seconds to say." });
    expect(sent(f.videos[6]!).long).toBe("Its script takes about 29 seconds to say."); expect(sent(f.videos[7]!, { seconds: 61 }).long).toBe("It is 1:01 long."); expect(sent(f.videos[7]!).long).toBeNull();
  });
});

describe("short answers that don't lead anybody astray", () => {
  it("\"have we got this one already?\" is a fair question, and no is an answer", async () => {
    const what = "https://www.tiktok.com/@somebody/video/7300000000000000001", look = d.key({ kind: "bot", label: "Reader", job: "look" }); expect(await say(me, "open", { what })).toBe("That link is not in the hub yet: not a saved example, not one of our posts, not one of our accounts. To keep it, use save_example. If it is a post of ours, use mark_posted.");
    expect(await say(look, "open", { what })).toBe("That link is not in the hub yet: not a saved example, not one of our posts, not one of our accounts."); f.r.as(H(), "swipe.save", { url: what, title: "The slow walk" }); expect(await say(me, "open", { what })).toContain("The slow walk");
  });
  it("an account says one thing about how it posts", async () => {
    const line = async () => (await say(grok, "find", { what: "accounts", search: "New one" })).split("\n").find((l) => l.includes("New one"))!, x = f.r.as(H(), "account.add", { groupId: f.second, platform: "instagram", name: "New one" }); expect(await line()).toMatch(/ · posts itself once it is connected( ·|$)/); expect(await say(grok, "open", { what: x.id })).toMatch(/^Account a\w+ · New one \(Instagram\) · [^\n]*posts itself once it is connected( ·|\n)/);
    f.r.db.run("UPDATE accounts SET state='lost' WHERE id=?", x.id); f.r.answers.forget(); expect(await line()).toMatch(/ · posts itself once it is connected again( ·|$)/); f.r.db.run("UPDATE accounts SET state='ok' WHERE id=?", x.id); f.r.answers.forget(); expect(await line()).toMatch(/ · posts itself( ·|$)/); expect(await say(grok, "find", { what: "accounts" })).toMatch(/Harry \(Facebook profile\) · [^\n]*by hand( ·|\n|$)/);
  });
  it("a cancelled post goes nowhere: no yes code, nothing in its way, and its words are kept", async () => {
    const p = await ready(me, { accounts: ["tiktok", "youtube"], words: [{ accounts: ["tiktok"], caption: "he just fell. why" }], note: "Before the derby" }); await say(me, "change_post", { post: p.id, cancel: true }); const t = await say(me, "open", { what: p.id });
    expect(t).toBe(`Post ${p.id}: short 001 "Why Raphinha left Leeds for less money 1", version 1\nCancelled, goes nowhere. It was for Knowitball (TikTok), Knowitball (YouTube) on Mon 28 Dec 21:30 (today). To post it after all, make a new one with prepare_post: it starts with the same words.\nNote: "Before the derby"\nIn the hub: ${SITE}/knowitball/video/${f.videos[0]}?tab=post`);
    expect(await say(d.key({ kind: "bot", label: "Cutter", job: "maker" }), "open", { what: p.id })).toMatch(/\nCancelled, goes nowhere\. It was for [^\n]* \(today\)\.\n/); const again = await say(me, "prepare_post", { video: "short 1", day: "today", time: "21:30", accounts: ["tiktok", "youtube"] }); expect(again).toContain("he just fell. why"); expect(postIn(again)).not.toBe(p.id);
  });
});

describe("a job on a video that is binned, and brought back", () => {
  const job = (o: object) => { const t = say(me, "jobs", { do: "add", ...o }); return t.then((x) => /\b(j[a-hj-km-np-z2-9]{9})\b/.exec(x)![1]!); };
  it("\"bin 7\" names the job that still waits on it, and how to end it", async () => {
    const id = await job({ video: "short 7", kind: "script", for: "Harry" }), t = await say(me, "save_video", { video: "short 7", away: true }); expect(t).toContain(`\nA job still waits on it: ${id} "Write the script" for Harry. End it with jobs done, or leave it.\nNothing is lost.`);
    const two = await job({ video: "short 8", text: "Find three clips" }); await job({ video: "short 8", kind: "cover", for: "me" }); await say(d.key({ kind: "bot", label: "Cutter", job: "maker" }), "jobs", { do: "take", id: two }); expect(await say(me, "save_video", { video: "short 8", away: true })).toMatch(new RegExp(`\\n2 jobs still wait on it: j\\w+ "Make the cover" for you, ${two} "Find three clips" \\(Cutter is on it\\)\\. End them with jobs done, or leave them\\.\\n`));
    expect(await say(me, "save_video", { video: "short 9", away: true })).not.toMatch(/job/i);
  });
  it("\"actually, open that script job again, and make it shorter\"", async () => {
    const id = await job({ video: "short 7", kind: "script", for: "Harry" }), cutter = d.key({ kind: "bot", label: "Cutter", job: "maker" }); await say(cutter, "jobs", { do: "take", id }); await say(cutter, "jobs", { do: "done", id, text: "It is in, 58 seconds" }); expect(await no(cutter, "jobs", { do: "take", id })).toBe("That job is already finished. reopen opens it again.");
    // The video is enough when only one job on it is finished. Whoever takes it hears what came back last time.
    expect(await say(me, "jobs", { do: "reopen", video: "short 7", text: "Shorter, 40 seconds at most" })).toBe(`Open again for Harry's Claude: ${id} "Write the script. Shorter, 40 seconds at most", short 007 "The match that never ended 7". Harry sees it first in today and in jobs. Nobody gets a message about it.`);
    expect(await say(me, "jobs")).toMatch(new RegExp(`^Jobs waiting \\(1\\):\\n- ${id} · for Harry · [^\\n]* · opened again$`, "m")); expect(await say(cutter, "jobs", { do: "take", id })).toContain('\nIt was done before and opened again. The answer last time: "It is in, 58 seconds"\n'); expect(await no(me, "jobs", { do: "reopen", id })).toBe("That job is open already.");
  });
  it("without saying which, the finished ones are there to pick from", async () => {
    expect(await say(me, "jobs", { do: "reopen" })).toBe("Nothing was changed: there is no finished job."); const a = await job({ text: "Count the kits" }), b = await job({ text: "Name the keepers" }); await say(me, "jobs", { do: "done", id: a, text: "Four" }); d.clock.now += HOUR; await say(me, "jobs", { do: "done", id: b }); d.clock.now += MIN; f.r.answers.forget();
    expect(await say(me, "jobs", { do: "reopen" })).toMatch(new RegExp(`^Nothing was changed\\. Say which one, by its id\\. Finished last:\\n- ${b} [^\\n]* · done by [^\\n]* 1 min ago\\n- ${a} [^\\n]* · done by [^\\n]* 1 hour ago$`)); expect(await say(me, "jobs", { do: "reopen", id: a })).toMatch(/^Open again for whichever Claude looks next: /);
    // On the site: off the list, and Undo. Nobody is told about either.
    f.r.as(H(), "ask.drop", { id: a }); const told = () => f.r.as(H(), "events.list", {}).filter((e) => e.kind === "ask").length, n = told(); expect(f.r.as(H(), "ask.open", { id: a })).toMatchObject({ state: "waiting", text: "Count the kits", answer: "Four", doneAt: null, takenBy: null }); f.r.answers.forget(); expect(told()).toBe(n);
  });
});

describe("\"schedule 7 for friday at 6\", and there is no video yet", () => {
  it("nothing is booked, and the answer says how the day is held", async () => {
    const what = 'Nothing booked: short 007 "The match that never ended 7" has no video yet. ', words = [{ caption: "He stood up" }]; for (const k of [me, grok]) expect(await no(k, "prepare_post", { video: "short 7", day: "friday", time: "18:00", accounts: ["tiktok"] })).toBe(`${what}To hold the day: save_video with day, time, accounts. Now it is planned for Tue 29 Dec (tomorrow) 12:30.`);
    expect(await no(me, "prepare_post", { video: "short 7", day: "friday", words })).toContain("To hold the day: save_video with day, time, accounts and words."); expect(await no(me, "prepare_post", { video: "short 7" })).toBe(`${what}Its day is held already: planned for Tue 29 Dec (tomorrow) 12:30.`); expect(await no(me, "prepare_post", { video: "short 7", day: "tomorrow", time: "12:30", words })).toBe(`${what}Its day is held already: planned for Tue 29 Dec (tomorrow) 12:30. To keep the words until then: save_video with words.`);
    expect(await no(me, "prepare_post", { video: "static 1", time: "now" })).toMatch(/^Nothing booked: static 001 "[^"]+" has no picture yet\. Its day is held already: planned for Wed 30 Dec 12:30\.$/); expect(await no(me, "prepare_post", { video: "short 11", day: "friday" })).toMatch(/ has no video yet\. To hold the day: save_video with day, time, accounts\.$/); expect(f.r.as(H(), "words.get", { videoId: f.videos[6]! }).words).toEqual({});
    // Holding it is one call, and from then on the day is there.
    expect(await say(me, "save_video", { video: "short 7", day: "friday", time: "18:00", accounts: ["tiktok"] })).toMatch(/planned Fri 1 Jan 18:00/); expect(await no(me, "prepare_post", { video: "short 7", day: "friday", time: "18:00" })).toBe(`${what}Its day is held already: planned for Fri 1 Jan 18:00.`);
  });
});

describe("finding things without guessing", () => {
  const LOOKED = "in videos (titles, numbers, notes, series, scripts), pages, whiteboards, examples, partners, accounts and posts that are out, not in what was put away.";
  it("nothing found says where it looked, and which titles come closest", async () => {
    const near = await say(me, "find", { search: "raphina leeds" }), [a, b, c, ...rest] = near.split("\n"); expect(a).toBe(`Nothing found for "raphina leeds". Looked for exactly these words, in this order, ${LOOKED}`); expect(b).toBe("The nearest titles:");
    expect(c).toMatch(/^- short 001 "Why Raphinha left Leeds for less money 1" · review · /); expect(rest).toHaveLength(1); expect(rest[0]).toMatch(/^- long 001 "Why Raphinha left Leeds/);
    // One word that isn't anywhere, and nothing like it: no guesses.
    expect(await say(me, "find", { search: "zzz" })).toBe(`Nothing found for "zzz". Looked for that ${LOOKED}\nTry fewer or other words.`); expect(await say(me, "find", { search: "the and with" })).toMatch(/\nTry fewer or other words\.$/);
    // Asked for one stage, the nearest may stand at another one: its line says so.
    expect(await say(me, "find", { search: "Haalnd", stage: "making", kind: "short" })).toMatch(/^Nothing found for "Haalnd" in: Videos at Making \(Short\)\. Looked for that in their titles, numbers, notes, series, scripts and pages, not in what was put away\.\nThe nearest titles:\n- short 004 "Could prime Haaland stop the asteroid 4" · review · /);
    expect(await no(me, "open", { what: "rafinha leeds" })).toBe('There is no video called "rafinha leeds". The nearest: short 001 "Why Raphinha left Leeds for less money 1" or long 001 "Why Raphinha left Leeds for less money 9". Use its number.');
  });
  it("a series is found by its name, and a wrong name shows the ones there are", async () => {
    await say(me, "save_video", { video: "short 7", series: "How We Made The Game" }); expect(await say(me, "find", { what: "videos", search: "how we made" })).toMatch(/^Videos \(1\), .*\n- short 007 /); const t = await say(me, "find", { what: "videos", search: "football icebergs" }); expect(t).toMatch(/\nOur series: .*"How We Made The Game"/);
    expect(await say(me, "find", { what: "partners", search: "Zlatan" })).toBe('Nothing found for "Zlatan". Looked for that in their names, ideas, platforms and states, not in what was put away.\nTry fewer or other words.'); expect(await say(me, "find", { what: "whiteboards" })).toBe("There are no whiteboards in Knowitball yet.");
  });
  it("\"what did Game-dev send, and was anything made from it?\"", async () => {
    const game = d.key({ kind: "bot", label: "Game-dev", job: "game" }, [d.ids.harry, "harry"]), LINK = "https://www.tiktok.com/@somebody/video/730000000000000000"; await say(game, "save_video", { title: "Snow in the match engine", kind: "short" }); d.clock.now += HOUR; const idea = /\b(v[a-hj-km-np-z2-9]{9})\b/;
    const ex = [await say(game, "save_example", { link: `${LINK}1`, title: "The slow walk" }), await say(game, "save_example", { link: `${LINK}2`, title: "Nobody saw it" })].map((t) => /\b(w[a-hj-km-np-z2-9]{9})\b/.exec(t)![1]!); await say(game, "write", { to: "page", title: "What is new in the game", text: "Snow. Rain." }); d.clock.now += HOUR; f.r.answers.forget();
    // One became a video that is out, the idea is being made, and nobody used the other one.
    await say(me, "save_example", { id: ex[0], video: "short 3" }); await say(me, "mark_posted", { video: "short 3", accounts: ["Harry"], link: "https://www.facebook.com/reel/123456789012345", day: "today", views: 54_000 }); await say(me, "save_video", { video: "short 013", stage: "making", who: "Mikey" });
    const t = await say(me, "find", { by: "Game-dev" }); expect(t.split("\n")).toEqual([
      `Added by Game-dev (4), newest first. Link: ${SITE}/knowitball/video/ID`, expect.stringMatching(/^- example "Nobody saw it" · not used for a video yet · w\w+ · 1 hour ago$/), expect.stringMatching(/^- example "The slow walk" · used for short 003 "Real Madrid 2018[^"]*" \(posted, 54K views\) · w\w+ · 1 hour ago$/),
      expect.stringMatching(/^- page "What is new in the game" · d\w+ · 1 hour ago$/), expect.stringMatching(/^- short 013 "Snow in the match engine" · making · Mikey · v\w+ · 2 hours ago$/)].sort((x, y) => (typeof x === "string" ? -1 : typeof y === "string" ? 1 : 0)));
    // However it is asked, and by the bot itself. Harry made its key, and still it is not Harry's.
    for (const [k, a] of [[me, { who: "game-dev" }], [game, { who: "me" }], [game, { by: "me" }]] as const) expect((await say(k, "find", a)).split("\n").slice(1).sort(), JSON.stringify(a)).toEqual(t.split("\n").slice(1).sort());
    const his = await say(me, "find", { by: "Harry", limit: 50 }); expect(his).toMatch(/^Added by Harry \(\d+\), newest first\. Bots have a list of their own: Game-dev\. Link: /); expect(his).not.toMatch(/Snow|slow walk|new in the game/); expect(his).toMatch(/\n- version 1 of short 001 "[^"]*" \(review\) · needs a yes · r\w+ · 2 hours ago/);
    expect(await say(me, "find", { by: "Game-dev", what: "examples", search: "nobody" })).toMatch(/^Added by Game-dev \(1\), newest first\.\n- example "Nobody saw it"/); expect(await say(me, "find", { by: "Game-dev", stage: "making" })).toMatch(new RegExp(`\\(1\\).*\\n- short 013 .*${idea.exec(t)![1]}`)); expect(await say(me, "find", { by: "Game-dev", what: "partners" })).toBe("Added by Game-dev: nothing that fits. Without the rest of the question there are 4 things.");
    // Newest first over everybody, a few at a time.
    const all = await say(me, "find", { by: "anyone", limit: 2 }), more = /\n(\d+) more: ask again with from 2, or narrow it down\.$/.exec(all); expect(all).toMatch(/^Added \(\d+\), newest first\..*\n- .* · Game-dev, 1 hour ago\n- .* · Game-dev, 1 hour ago\n/); expect(Number(more?.[1])).toBeGreaterThan(5); expect(await say(me, "find", { by: "anyone", limit: 2, from: 2 })).toMatch(/\n\d+ more: ask again with from 4/);
    expect(await no(me, "find", { by: "Zlatan" })).toBe("There is nobody called Zlatan here. People here: Harry, Mikey, Sam, Vee. Bots: Game-dev."); expect(await say(me, "find", { by: "Sam" })).toBe("Sam has not added anything yet.");
  });
  it("who means who makes the video, and the answer says so when there is none", async () => {
    expect(await say(me, "find", { who: "Sam" })).toBe("Videos that Sam makes: none. who means who makes the video. For what somebody added, use by."); expect(await say(me, "find", { who: "me", stage: "review" })).toMatch(/^Videos at Review that Mikey makes \(\d+\), last changed first\./); expect(await say(me, "find", { limit: 2, stage: "review" })).toMatch(/\n4 more: ask again with from 2, or narrow it down\.$/);
  });
  it("a bot's \"me\" is never the person who made its key", async () => {
    const game = d.key({ kind: "bot", label: "Game-dev", job: "game" }, [d.ids.harry, "harry"]), NO = 'A bot is nobody\'s "me". Say a name: Harry, Mikey or Sam.'; expect(await no(game, "save_video", { title: "Rain in the game", kind: "short", who: "me" })).toBe(NO); expect(await no(grok, "results", { who: "me" })).toBe(NO);
    // The one that makes Mikey's videos works for him, so there it is him.
    expect(await say(d.key({ kind: "bot", label: "Mikey-computer", job: "maker" }), "save_video", { title: "Rain in the game", kind: "short", who: "me" })).toMatch(/· Mikey ·/);
  });
  it("Harry's phone is Harry: the person always comes first", async () => {
    const phone = d.key({ kind: "claude", label: "Harry-phone" }, [d.ids.harry, "harry"]); await say(phone, "write", { to: "page", title: "Boot money", text: "Who pays for them" }); expect(await say(me, "find", { what: "pages", search: "boot money" })).toMatch(/· Harry \(through Harry-phone\), /); expect(await say(me, "find", { by: "Harry", what: "pages" })).toMatch(/^Added by Harry \(1\).*\n- page "Boot money"/); expect(await say(me, "find", { by: "Harry-phone" })).toMatch(/\n- page "Boot money"/);
  });
});

describe("\"which notes are still open?\", over all videos", () => {
  const newest = (i: number) => f.r.as(H(), "video.get", { id: f.videos[i]! }).versions[0]!.id, left = (i: number, text: string, atS?: number) => (f.r.as(H(), "note.add", { videoId: f.videos[i]!, versionId: newest(i), text, ...(atS !== undefined ? { atS } : {}) }) as { id: string }).id;
  it("the one something happened on last comes first, by video, and today has the number", async () => {
    expect(await say(me, "notes")).toBe("No open notes on anything that is still being made."); expect(await say(me, "today")).not.toMatch(/OPEN NOTES/);
    const a = left(0, "The caption covers the ball", 7); d.clock.now += HOUR; const b = left(2, "Too loud", 3); d.clock.now += MIN; const c = left(2, "Cut the last second"); d.clock.now += MIN; f.r.answers.forget();
    expect((await say(me, "notes")).split("\n").filter(Boolean)).toEqual([`Open notes (3) on 2 videos, newest first. ${SITE}/knowitball/video/ID?tab=review`, expect.stringMatching(/^short 003 "[^"]+" · review · Mikey makes it · v\w+$/), `- ${c} · The whole video: "Cut the last second" (Harry, 1 min ago)`, `- ${b} · 0:03.0: "Too loud" (Harry, 2 min ago)`, expect.stringMatching(/^short 001 .* · Harry makes it · /), `- ${a} · 0:07.0: "The caption covers the ball" (Harry, 1 hour ago)`]);
    // An answer brings the older one up. No video has to be named for it: the note knows where it is.
    expect(await say(me, "notes", { answer: [{ note: a, text: "Moved it up" }] })).toMatch(new RegExp(`^short 001 [^]*\\nAnswered ${a}\\.\\n`.replace("\\nAnswered", "\\n+Answered"))); d.clock.now += MIN; f.r.answers.forget(); expect((await say(plain, "notes")).split("\n\n")[1]).toMatch(/^short 001 [^]*\n {2}answer "Moved it up" \(Mikey's Claude, 1 min ago\)$/);
    // Mikey's own part names what he makes, the last line all of it. The page about today stays short.
    const t = await say(me, "today"); expect(t).toMatch(/\nOPEN NOTES ON WHAT MIKEY MAKES \(use notes\)\n- short 003 [^\n]* · 2 notes · [^\n]*\n\nOPEN NOTES IN ALL: 3 on 2 videos \(notes without a video lists them\)\n/); expect(await say(grok, "today")).toMatch(/\n\nOPEN NOTES: 3 on 2 videos \(notes without a video lists them\)\n/); expect(await say(d.key({ kind: "bot", label: "Screen", job: "look" }), "today")).toMatch(/\n\nOPEN NOTES: 3 on 2 videos\n/);
    // Ticked off in one go, whatever they are on.
    expect(await say(me, "notes", { done: [a, b] })).toMatch(/^Ticked off 2 notes\.\n\nOpen notes \(1\) on 1 video, newest first\./); expect(await no(me, "notes", { done: ["nabcdefghj"] })).toBe('The hub has no note "nabcdefghj". Ask for the open notes first, and use their ids.'); expect(await no(me, "notes", { add: [{ text: "Louder" }] })).toBe("Say which video."); expect(await say(me, "today")).not.toMatch(/OPEN NOTES IN ALL/);
  });
  it("what is out or put away doesn't ask for anything any more, and the answer says so", async () => {
    left(0, "Next time, start with the save"); left(1, "Wrong year"); await say(me, "mark_posted", { video: "short 1", accounts: ["Harry"], link: "https://www.facebook.com/reel/123456789012345", day: "today" }); await say(me, "save_video", { video: "short 2", away: true }); f.r.answers.forget();
    expect(await say(me, "notes")).toBe("No open notes on anything that is still being made.\n\n1 open note on videos that are out already is not in this list."); expect(await say(me, "today")).not.toMatch(/OPEN NOTES/); expect(await say(me, "notes", { video: "short 1" })).toMatch(/Open notes \(1\):/);
  });
  it("many of them still fit in one answer", async () => {
    for (let i = 0; i < 6; i++) for (let k = 0; k < 30; k++) left(i, `Note ${k}: ${"the names come in too late and nobody can read them ".repeat(6)}`, k % 12); f.r.answers.forget(); const t = await say(me, "notes"); expect(t.length).toBeLessThan(16_000); expect(t).toMatch(/^Open notes \(180\) on 6 videos, newest first\./); expect(t).toMatch(/\n- and 22 more: notes with video short 006\n/); expect(t).toMatch(/\nMore on: short 00\d \(30\).*\. Ask with one of them as video\.$/);
  });
});

describe("saving a video says what was kept, and opening one with a long note stays short", () => {
  it("whose it is now: a person's own Claude gives it to that person, a bot to nobody, and both say so", async () => {
    const game = d.key({ kind: "bot", label: "Game-dev", job: "game" }, [d.ids.harry, "harry"]), idea = { title: "Snow in the match engine", kind: "short", note: "Both changed the ball", series: "How We Made The Game" };
    expect((await say(game, "save_video", idea)).split("\n")).toEqual([expect.stringMatching(/^Made: short 013 "Snow in the match engine" · idea · v\w+$/), "Nobody makes it yet: who gives it to somebody.", 'Kept: note "Both changed the ball".', 'New series: "How We Made The Game".', expect.stringMatching(/^https:/)]);
    expect((await say(me, "save_video", { ...idea, title: "Rain in the match engine", hook: "Story" })).split("\n")).toEqual([expect.stringMatching(/^Made: short 014 "Rain in the match engine" · idea · Mikey · v\w+$/), "Mikey makes it, because nobody else was named: who changes that.", 'Kept: series "How We Made The Game", hook Story and note "Both changed the ball".', expect.stringMatching(/^https:/)]);
    expect(await say(game, "save_video", { ...idea, title: "Fog in the match engine", who: "Harry" })).not.toMatch(/makes it/); expect(f.r.as(H(), "videos.list", {}).filter((v) => v.num > 12 && v.kind === "short").map((v) => [v.title.split(" ")[0], v.who]).sort()).toEqual([["Fog", d.ids.harry], ["Rain", d.ids.mikey], ["Snow", null]]);
  });
  it("a note that is written over comes back in the answer, so it can be put back", async () => {
    await say(me, "save_video", { video: "short 7", note: "Start with the save" }); expect(await say(me, "save_video", { video: "short 7", note: "Start with the save, then the crowd", hook: "none" })).toMatch(/\nKept: note "Start with the save, then the crowd"\.\nNow without: hook\.\nhttps:/);
    const t = await say(me, "save_video", { video: "short 7", note: "Something else" }); expect(t).toMatch(/\nKept: note "Something else"\.\nThe old note is gone from the hub\. It said: "Start with the save, then the crowd"\n/); expect(await say(me, "save_video", { video: "short 7", note: "none" })).toMatch(/\nNow without: note\.\nThe old note is gone from the hub\. It said: "Something else"\n/); expect(f.r.as(H(), "video.get", { id: f.videos[6]! }).video.note).toBeNull();
  });
  it("open shows the start of a long note, and all of it when asked", async () => {
    const long = Array.from({ length: 30 }, (_, i) => `Line ${i + 1}: the commentator first`).join("\n"); f.r.as(H(), "video.update", { id: f.videos[6]!, note: long.slice(0, 1000) }); f.r.answers.forget(); const all = long.slice(0, 1000).trim(), t = await say(me, "open", { what: "short 7" }), note = /\nNote: ("[^\n]*)\n/.exec(t)![1]!;
    expect(note.length).toBeLessThan(360); expect(note).toMatch(new RegExp(`^"Line 1: the commentator first / Line 2: .*…" \\(all ${all.length} letters: part note\\)$`)); const part = await say(me, "open", { what: "short 7", parts: ["note"] }); expect(part).toContain(`\nThe video's own note:\n${all.split("\n").map((l) => `| ${l}`).join("\n")}`); expect(part).not.toMatch(/\nNote: /);
    // A short one is there as it is, and nobody is sent to ask for more.
    f.r.as(H(), "video.update", { id: f.videos[6]!, note: "x".repeat(330) }); f.r.answers.forget(); expect(await say(me, "open", { what: "short 7" })).toContain(`\nNote: "${"x".repeat(330)}"\n`); expect(await say(me, "open", { what: "short 8", parts: ["note"] })).toMatch(/There is nothing in the video's own note\.$/);
  });
});

describe("words for each platform, kept before there is a post", () => {
  const kept = (i: number) => f.r.as(H(), "words.get", { videoId: f.videos[i]! }), own = (i: number) => Object.fromEntries(Object.entries(kept(i).accounts).map(([id, o]) => [id, o.words])), after = (t: string) => t.split("Words to post with, kept with the video now:\n")[1]!.split("\n");
  it("one set for everybody and shorter ones for TikTok: kept, named, and in the post without being asked again", async () => {
    const t = await say(me, "save_video", { video: "short 1", words: { caption: "Cunha rounds the keeper and falls. Nobody touched him.", hashtags: ["cunha", "#manutd"], for: { tiktok: { caption: "he just fell. why" }, instagram: { caption: "Would you have scored it?", hashtags: ["cunha", "football"] } } } });
    expect(after(t)).toEqual(["title: the video's own", 'caption: "Cunha rounds the keeper and falls. Nobody touched him."', "hashtags: #cunha #manutd", 'Only on Knowitball (TikTok), Knowitball 2 (TikTok): caption: "he just fell. why"', 'Only on Knowitball (Instagram): caption: "Would you have scored it?" · hashtags: #cunha #football']);
    const p = await say(me, "prepare_post", { video: "short 1", day: "tomorrow", time: "18:00" }); expect(p).toMatch(/\n- Knowitball \(TikTok\):\n\| he just fell\. why\n\| #cunha #manutd\n/); expect(p).toMatch(/\n- Knowitball \(Instagram\):\n\| Would you have scored it\?\n\| \n\| #cunha #football\n/); expect(p).toMatch(/\n- Knowitball \(YouTube\):\n {2}title: "[^\n]+"\n\| Cunha rounds the keeper/);
  });
  it("says what stayed when only one thing was given, and what happens to a post that is there already", async () => {
    await say(me, "save_video", { video: "short 1", words: { caption: "One", hashtags: ["cunha"] } }); expect(after(await say(me, "save_video", { video: "short 1", words: { caption: "Two" } })).slice(0, 3)).toEqual(["title: the video's own", 'caption: "Two"', "hashtags: #cunha (as before)"]);
    const p = await ready(me); const t = await say(me, "save_video", { video: "short 1", words: { for: { tiktok: { caption: "short" } } } }); expect(after(t)).toEqual(["title: the video's own", 'caption: "Two" (as before)', "hashtags: #cunha (as before)", 'Only on Knowitball (TikTok), Knowitball 2 (TikTok): caption: "short"', "The post that waits for a yes (today, 21:30) takes them over. Show it again before the yes."]); expect(post(p.id).targets[0]!.words.caption).toBe("short");
    // One that a person typed words into keeps them, and a booked one keeps everything.
    f.r.as(H(), "post.words", { targetId: post(p.id).targets[0]!.id, words: { caption: "Harry's own" } }); expect(await say(me, "save_video", { video: "short 1", words: { caption: "Three" } })).toMatch(/takes them over, but not on Knowitball \(TikTok\): a person typed the words there by hand\. Show it again/); f.r.as(H(), "post.approve", { id: p.id }); f.r.answers.forget();
    expect(await say(me, "save_video", { video: "short 1", words: { caption: "Four" } })).toMatch(/\nThe booked post \(today, 21:30\) keeps the words it has\. change_post changes those, and then it needs a new yes\.$/); expect(post(p.id)).toMatchObject({ state: "approved", targets: [{ words: { caption: "Harry's own" } }] });
    expect(await say(maker, "save_video", { video: "short 1", words: { caption: "Five" } })).toMatch(/\nThe booked post \(today, 21:30\) keeps the words it has\.$/);
  });
  it("takes it the way different chats write it", async () => {
    const tt = f.acc.tt.id, tt2 = f.acc.tt2.id, ig = f.acc.ig.id, want = { [tt]: { caption: "tik" }, [tt2]: { caption: "tik" }, [ig]: { caption: "insta" } }; const ways: unknown[] = [
      { caption: "All", for: { tiktok: { caption: "tik" }, instagram: { caption: "insta" } } }, { caption: "All", tiktok: { caption: "tik" }, instagram: { caption: "insta" } }, [{ caption: "All" }, { accounts: ["tiktok"], caption: "tik" }, { accounts: ["instagram"], caption: "insta" }],
      { caption: "All", for: [{ accounts: ["TikTok"], caption: "tik" }, { accounts: "Instagram", caption: "insta" }] }, { default: { caption: "All" }, TikTok: { description: "tik" }, Reels: { caption: "insta" } }, JSON.stringify({ caption: "All", for: { "all tiktok accounts": { caption: "tik" }, "Knowitball Instagram": { caption: "insta" } } }),
    ];
    for (const [i, words] of ways.entries()) { const v = [2, 3, 4, 5, 6, 7][i]!; f.r.as(H(), "words.save", { videoId: f.videos[v]!, words: { caption: "", hashtags: [] } }); await say(me, "save_video", { video: f.videos[v]!, words }); expect(kept(v).words, JSON.stringify(words)).toEqual({ caption: "All" }); expect(own(v), JSON.stringify(words)).toEqual(want); }
    // An account's own name wins over its platform's, in whatever order they come.
    await say(me, "save_video", { video: f.videos[12]!, words: { for: { "Knowitball 2": { caption: "second" }, tiktok: { caption: "tik", hashtags: ["a"] } } } }); expect(own(12)).toEqual({ [tt]: { caption: "tik", hashtags: ["a"] }, [tt2]: { caption: "second", hashtags: ["a"] } });
  });
  it("a new video can have them from the start", async () => { const t = await say(me, "save_video", { title: "Neuer comes out too far", kind: "short", words: { caption: "All", for: { tiktok: { caption: "tik" } } } }), id = /\b(v[a-hj-km-np-z2-9]{9})\b/.exec(t)![1]!; expect(f.r.as(H(), "words.first", { videoId: id, accountIds: [f.acc.tt.id, f.acc.fb.id] })).toMatchObject({ [f.acc.tt.id]: { caption: "tik" }, [f.acc.fb.id]: { caption: expect.stringMatching(/All$/) } }); });
  it("back to the usual ones, without touching a setting like unlisted", async () => {
    await say(me, "prepare_post", { video: "short 1", day: "tomorrow", time: "18:00", accounts: ["youtube"], words: { for: { youtube: { title: "Only there", settings: { visibility: "unlisted" } } } } }); expect(kept(0).accounts[f.acc.yt.id]).toMatchObject({ words: { title: "Only there" }, options: { visibility: "unlisted" } });
    for (const back of ["usual", null]) { await say(me, "save_video", { video: "short 1", words: { for: { youtube: { title: "Again" } } } }); expect(after(await say(me, "save_video", { video: "short 1", words: { for: { youtube: back } } })).join("\n")).not.toMatch(/Only on/); expect(kept(0).accounts[f.acc.yt.id]).toMatchObject({ words: null, options: { visibility: "unlisted" } }); }
  });
  it("says what words takes when it gets something else, and keeps nothing", async () => {
    const TAKES = 'words takes title, caption, hashtags (list), first_comment, link and tags (list, for YouTube\'s search). What differs somewhere goes under for: {caption: "…", for: {tiktok: {caption: "…"}}}.', bad = (words: unknown, key = me) => no(key, "save_video", { video: "short 7", note: "Not kept", words });
    expect(await bad("he just fell")).toBe(TAKES); expect(await bad({ subtitle: "x" })).toBe(`words has no "subtitle". ${TAKES}`); expect(await bad({ for: { tiktok: "he just fell" } })).toBe('For tiktok, say which words: {caption: "…"}. "usual" gives it the same words as everybody.'); expect(await bad({ for: { tiktok: {} } })).toBe(`Say which words are different on tiktok. ${TAKES}`); expect(await bad({ caption: "a", description: "b" })).toBe("caption and description are the same thing here. Give one."); expect(await bad({ constructor: "x" })).toBe(`words has no "constructor". ${TAKES}`); expect(await bad({ caption: "a", settings: { visibility: "unlisted" } })).toBe("Say which accounts those settings are for."); expect(await bad({ for: { snapchat: { caption: "a" } } })).toMatch(/^There is no account, group or platform called "snapchat"\. There is: /);
    expect(f.r.as(H(), "video.get", { id: f.videos[6]! }).video.note).toBeNull(); expect(kept(6).accounts).toEqual({});
  });
  it("what a platform would refuse or leave out is said right away", async () => {
    const t = after(await say(me, "save_video", { video: "short 7", words: { for: { tiktok: { title: "A title", caption: "x".repeat(2300) }, instagram: { caption: "ok", hashtags: ["a", "b", "c", "d", "e", "f"] } } } })).slice(-4); expect(t).toEqual(["The words for Knowitball (TikTok) are 2,300 letters with hashtags. The most it takes is 2,200.", "The words for Knowitball 2 (TikTok) are 2,300 letters with hashtags. The most it takes is 2,200.", "Knowitball (Instagram) has 6 hashtags. Instagram takes 5 at most.", "TikTok shows no title on a short. What should be read there goes in the caption."]);
  });
  it("in change_post, for one platform: only that one changes, and an account that isn't in the post is named", async () => {
    const p = await ready(me, { accounts: ["tiktok", "youtube"], words: { caption: "All" } }), words = (id: string) => post(p.id).targets.find((t) => t.accountId === id)!.words.caption; await say(me, "change_post", { post: p.id, words: { for: { tiktok: { caption: "tik" } } } }); expect([words(f.acc.tt.id), words(f.acc.yt.id)]).toEqual(["tik", "All"]); await say(me, "change_post", { post: p.id, words: { for: { tiktok: "usual" } } }); expect(words(f.acc.tt.id)).toMatch(/All$/);
    expect(await no(me, "change_post", { post: p.id, words: { for: { instagram: { caption: "insta" } } } })).toBe("Knowitball (Instagram) is not in this post. Add it with add first."); expect(kept(0).accounts).toEqual({});
  });
  it("open shows them, and doesn't say there are none beside a post that has them", async () => {
    await say(me, "save_video", { video: "short 7", words: { for: { tiktok: { caption: "tik" } } } }); expect(await say(me, "open", { what: "short 7", parts: ["words"] })).toMatch(/\nNo words for posting yet\. Write them with save_video\.\n\nOnly on Knowitball \(TikTok\), Knowitball 2 \(TikTok\):\ncaption:\n\| tik$/);
  });
  it("a creator has a way to be reached, and it is shown and can go again", async () => {
    const t = await say(me, "save_partner", { name: "Four Four Fan", platform: "TikTok", contact: "name@example.com" }); expect(t).toMatch(/^Added: m\w+ · "Four Four Fan" · TikTok · idea · reach them: "name@example\.com"\n/); expect(await say(me, "find", { what: "partners" })).toContain('reach them: "name@example.com"'); expect(await say(me, "save_partner", { id: "Four Four Fan", contact: "none" })).not.toMatch(/reach them/);
  });
});
