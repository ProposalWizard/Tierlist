/** What two Claudes stumbled over when they had never seen the hub and worked a whole day through it. Each of these once gave a wrong or a half answer. */
import { beforeEach, describe, expect, it } from "vitest";
import { door, fill, SITE, type Door } from "./door";

let d: Door, f: ReturnType<typeof fill>, me: string, plain: string, grok: string;
beforeEach(() => { d = door(); f = fill(d, 14); me = d.key({ mayApprove: true }); plain = d.key({ label: "Plain Claude" }); grok = d.key({ kind: "bot", label: "Grok", job: "social" }); });
const say = async (key: string, name: string, args: Record<string, unknown> = {}) => { const r = await d.use(key, name, args); expect(r.error, `${name}: ${r.text}`).toBe(false); return r.text; };
const no = async (key: string, name: string, args: Record<string, unknown> = {}) => { const r = await d.use(key, name, args); expect(r.error, `${name} should have said no: ${r.text}`).toBe(true); return r.text; };
const video = (id: string) => f.r.as(f.H, "video.get", { id }), post = (id: string) => f.r.as(f.H, "post.get", { id }), postsIn = (t: string) => [...t.matchAll(/\b(s[a-hj-km-np-z2-9]{9})\b/g)].map((m) => m[1]!), code = (t: string) => /Yes code: (\S+)/.exec(t)?.[1], first = (t: string) => t.split("\n")[0]!;
const HOUR = 3_600_000, NOV = Date.parse("2026-11-30T18:00:00Z");

describe("a post somebody made by hand", () => {
  const old = () => f.r.as(f.H, "post.log", { accountId: f.acc.fb.id, videoId: f.videos[0]!, at: NOV }), all = () => video(f.videos[0]!).published;
  it("gets a post of its own when a day was said and somebody says it really went up again, and leaves the one from last month alone", async () => {
    for (const [day, i] of [["today", 0], ["yesterday", 1]] as const) { d = door(); f = fill(d, 14); me = d.key(); void i; const n = all().length, o = old(), a = { video: "short 1", accounts: ["facebook page"], views: 12_000, day }; expect(await say(me, "mark_posted", a)).toMatch(/^Nothing was recorded, no numbers either\. short 001 "[^"]+" is out there already:\n- p\w+ · Knowitball \(Facebook Page\) · out Mon 30 Nov 18:00/); expect(all()).toHaveLength(n + 1); const t = await say(me, "mark_posted", { ...a, again: true }); expect(t).toMatch(/^Marked as posted: short 001/); expect(t).not.toContain("30 Nov"); expect(all()).toHaveLength(n + 2); expect(all().find((p) => p.id === o.id)!.views).toBeNull(); expect(all().filter((p) => p.views === 12_000).at(-1)!.at).toBeGreaterThan(d.clock.now - 30 * HOUR); }
  });
  it("says first which post the numbers went to when no day was said", async () => {
    const o = old(), t = await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], views: 12_000 }); expect(first(t)).toBe("Added to the post from Mon 30 Nov 18:00. If it really went up there a second time: the same call with again: true and the day."); expect(all()).toHaveLength(1); expect(all()[0]).toMatchObject({ id: o.id, views: 12_000 });
    expect(first(await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"] }))).toBe("Nothing was recorded, it is out there already: the post from Mon 30 Nov 18:00. If it really went up there a second time: the same call with again: true."); expect(all()).toHaveLength(1);
  });
  it("finds the right one of two by the day, and says nothing about posting again when it is from today", async () => {
    old(); await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], day: "today", again: true }); expect(all()).toHaveLength(2); await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], day: "30 november", views: 500 }); expect(all().find((p) => p.at === NOV)!.views).toBe(500);
    d.clock.now += HOUR; const t = await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], views: 90 }); expect(first(t)).toBe("Added to the post from Mon 28 Dec 10:00 (today)."); expect(all()).toHaveLength(2); expect(all().find((p) => p.at !== NOV)!.views).toBe(90);
  });
  it("puts a link on the post that has none, and makes a new post for another link only when it went up again", async () => {
    const o = old(), link = "https://www.facebook.com/reel/1111111111111111"; await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], link }); expect(all().map((p) => [p.id, p.link])).toEqual([[o.id, link]]);
    const two = { video: "short 1", accounts: ["facebook page"], link: "https://www.facebook.com/reel/2222222222222222" }; expect(await say(me, "mark_posted", two)).toMatch(new RegExp(`^Nothing was recorded\\. [\\s\\S]*If the link is for the post that is there: post ${o.id}, and no day\\.`)); expect(all()).toHaveLength(1); await say(me, "mark_posted", { ...two, again: true }); expect(all()).toHaveLength(2); await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], link, day: "today", views: 7 }); expect(all()).toHaveLength(2); expect(all().find((p) => p.link === link)!.views).toBe(7);
  });
});

describe("a post that is logged by hand and also found on the account", () => {
  const sync = (more: object = {}) => { f.r.hub("sync.save", { accountId: f.acc.fb.id, posts: [{ externalId: "900000000000001", link: "https://www.facebook.com/reel/900000000000001", kind: "short", title: "Why Raphinha left Leeds for less money 1", at: d.clock.now - 3 * HOUR, numbers: { views: 12_400 }, ...more }] } as never); return video(f.videos[0]!).published; };
  it("is one post, with the platform's numbers and its real link", async () => {
    await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], views: 12_000, day: "today" }); const all = sync(); expect(all).toHaveLength(1); expect(all[0]).toMatchObject({ source: "found", views: 12_400, externalId: "900000000000001", link: "https://www.facebook.com/reel/900000000000001", by: d.ids.mikey }); expect(sync()).toHaveLength(1);
  });
  it("is one post too when only its link tells that they are the same", async () => {
    const found = () => f.r.as(f.H, "out.find", { q: "raphi" }); await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], day: "today" }); expect(sync({ title: "raphi 😭😭" })).toHaveLength(1); expect(found()).toHaveLength(1);
    const t = await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], link: "https://www.facebook.com/reel/900000000000001" }); expect(t).toMatch(/12\.4K views/); expect(video(f.videos[0]!).published).toHaveLength(1); expect(video(f.videos[0]!).published[0]).toMatchObject({ views: 12_400, externalId: "900000000000001" }); expect(found()).toHaveLength(0);
  });
  it("is one post when the found one is tied to its video later, and two when they are days apart", async () => {
    await say(me, "mark_posted", { video: "short 1", accounts: ["facebook page"], day: "today" }); sync({ title: "raphi 😭😭" }); await say(me, "mark_posted", { post: f.r.as(f.H, "out.find", { q: "raphi" })[0]!.id, video: "short 1" }); expect(video(f.videos[0]!).published).toHaveLength(1);
    f.r.hub("sync.save", { accountId: f.acc.fb.id, posts: [{ externalId: "900000000000002", kind: "short", title: "raphi again", at: d.clock.now - 90 * HOUR }] } as never); await say(me, "mark_posted", { post: f.r.as(f.H, "out.find", { q: "raphi again" })[0]!.id, video: "short 1" }); expect(video(f.videos[0]!).published).toHaveLength(2);
  });
  it("keeps the link of a post that was ticked off without one, so it isn't found a second time", async () => {
    const p = await say(me, "prepare_post", { video: "short 1", time: "now", accounts: ["facebook profile"] }); await say(me, "approve", { what: postsIn(p)[0], said: "yes", seen: code(p) }); const id = postsIn(p)[0]!, link = "https://www.facebook.com/reel/900000000000003"; await say(me, "mark_posted", { video: "short 1", accounts: ["facebook profile"] }); await say(me, "mark_posted", { video: "short 1", accounts: ["facebook profile"], link });
    expect(video(f.videos[0]!).published).toMatchObject([{ link, externalId: "900000000000003", targetId: post(id).targets[0]!.id }]); expect(post(id).targets[0]).toMatchObject({ link, externalId: "900000000000003", state: "done" });
  });
});

describe("the rulebooks", () => {
  it("never gives one platform's rules for another", async () => {
    for (const [what, name] of [["rules instagram short", "Instagram Reels"], ["rules short instagram", "Instagram Reels"], ["the rules for ig reels", "Instagram Reels"], ["rules facebook short", "Facebook Page Reels"], ["rules facebook reels", "Facebook Page Reels"], ["rules youtube shorts", "YouTube Shorts"], ["rules for a youtube short video", "YouTube Shorts"], ["rules youtube video", "YouTube long videos"], ["rules tiktok", "TikTok videos"], ["rules tiktok long", "TikTok videos"], ["rules instagram carousel", "Instagram photos and carousels"], ["rules facebook profile", "Facebook personal profile"], ["rules x short", "X,"], ["rules twitter", "X,"]] as const) expect(await say(me, "open", { what }), what).toMatch(new RegExp(`^${name}`));
    for (const what of ["rules", "rules short", "rules shorts", "rules for reels", "rules static"]) expect(await no(me, "open", { what }), what).toMatch(/^Say the platform too, like "rules instagram short"\. There is one for: YouTube long videos,/); expect(await no(me, "open", { what: "rules youtube static" })).toMatch(/^There is no rulebook for pictures on YouTube\. There is one for: /);
  });
  it("gives what matters for writing first, and the rest when it is asked for", async () => {
    for (const what of ["rules instagram short", "rules tiktok short", "rules youtube long", "rules youtube short", "rules facebook short", "rules x"]) {
      const t = await say(me, "open", { what }); expect(t.length, what).toBeLessThan(2_600); for (const x of ["Limits:", "Recipe for the words:", "An example:", "Caption or description", "Hashtags and tags", "Never"]) expect(t, `${what}: ${x}`).toContain(x); expect(t).not.toContain("- Your usual means"); const from = Number(/open the same with from (\d+)\.$/.exec(t)![1]), rest = await say(me, "open", { what, from }); expect(rest).toMatch(/^(The file: |Hook and first 2 seconds\n)/); expect(rest).toContain("Cover or thumbnail"); expect(rest).toContain("Reading the numbers"); expect(rest).toContain("What to do next"); expect(rest).toContain("When: "); expect(rest).not.toContain("Recipe");
    }
    const c = await say(me, "open", { what: "rules tiktok short cover" }); expect(c).toMatch(/^TikTok videos/); expect(c).toContain("Cover or thumbnail\n"); expect(c.length).toBeLessThan(500); expect(await say(me, "open", { what: "rules instagram reels best times" })).toContain("17:00 to 21:00 Monday to Thursday");
  });
  it("says when to post and how often before anything else, because that is asked every day", async () => {
    const top = async (what: string) => (await say(me, "open", { what })).split("\n")[1]; expect(await top("rules youtube short")).toBe("When: 16:00 to 19:00, Friday 16:00, UK time. How often: 3 to 7 a week."); expect(await top("rules tiktok")).toBe("When: 15:00 to 23:00 Wednesday, 16:00 to 00:00 Monday and Thursday, UK time. How often: 2 to 5 a week.");
    expect((await say(me, "open", { what: "rules tiktok and instagram short" })).match(/^When: .*How often: \d to \d a week\.$/gm)).toHaveLength(2); expect(await say(me, "open", { what: "rules tiktok short cover" })).not.toContain("When:");
    // Our own come first, and the answer says that they are ours.
    f.r.as(f.H, "rule.save", { id: "youtube/short", data: { times: ["18:00-20:00", "Sunday 11:00"], cadence: "One a day, two on match days." } }); expect(await top("rules youtube short")).toBe("When: 18:00 to 20:00, Sunday 11:00, our own times. How often: One a day, two on match days, our own rule."); expect(await say(me, "open", { what: "rules youtube short times" })).toMatch(/\n- What our own numbers say: results with compare time, or day\n/);
  });
  it("gives the words for several platforms in one short answer", async () => {
    const t = await say(me, "open", { what: "rules tiktok, instagram and youtube short" }); expect(t.length).toBeLessThan(4_800); expect([...t.matchAll(/^(\S.*), checked /gm)].map((m) => m[1])).toEqual(["TikTok videos", "Instagram Reels", "YouTube Shorts"]); expect(await say(me, "open", { what: "rules youtube long and tiktok short" })).toMatch(/^YouTube long videos[\s\S]*\nTikTok videos/);
  });
  it("puts the profile's own rules first, and leaves out the ones it switched off", async () => {
    f.r.as(f.H, "rule.save", { id: "tiktok/short", data: { notes: ["Never say Tottenham"], off: ["3 to 5 specific tags. TikTok stops at 5."] } }); const t = await say(me, "open", { what: "rules tiktok" }); expect(t).toMatch(/^TikTok videos.*\nWhen: .*\n\nOur own rules, which come first:\n- Never say Tottenham\n/); expect(t).not.toContain("3 to 5 specific tags. TikTok stops at 5.");
  });
});

describe("a post that can't go out yet", () => {
  it("says so in the first line, and what to do", async () => {
    const add = (platform: "tiktok" | "instagram", name: string) => f.r.as(f.H, "account.add", { groupId: f.second, platform, name }), a = add("tiktok", "Third"), b = add("instagram", "Third"); let t = await say(me, "prepare_post", { video: "short 1", day: "tomorrow", time: "21:00", accounts: ["Third"] });
    expect(first(t)).toBe(`Saved, but it can't go out yet: Third (TikTok) and Third (Instagram) aren't connected. Mikey connects them on ${SITE}/knowitball/accounts, or posts it there by hand: the file and the words are below, and mark_posted takes its link after.`); expect(t.match(/connected/g)).toHaveLength(1); expect(t).not.toContain("Yes code"); expect(t).toMatch(/\nA yes can't go through before that is fixed\. After that Mikey can say it here in the chat, or Harry on the site: http/); expect(await say(me, "today")).toMatch(/to fix: Third \(TikTok\) and Third \(Instagram\) aren't connected\./);
    t = await say(me, "change_post", { post: postsIn(t)[0]!, drop: [b.id] }); expect(first(t)).toMatch(/^Changed: it goes to Third \(TikTok\), but it can't go out yet: Third \(TikTok\) isn't connected\./); t = await say(me, "change_post", { post: postsIn(t)[0]!, accounts: ["Knowitball tiktok"] }); expect(first(t)).toBe("Changed: it goes to Knowitball (TikTok)."); expect(t).not.toContain("connected"); expect(t).toContain("Yes code"); void a;
    expect(first(await say(me, "prepare_post", { video: "short 2", day: "tomorrow", time: "21:00", accounts: ["Knowitball tiktok"] }))).toBe("Ready, and waiting for a yes.");
  });
});

describe("a chat that may not pass on a yes", () => {
  it("has no yes tool, and hears where the yes is said before anybody says it in vain", async () => {
    const page = `${SITE}/knowitball/video/${f.videos[0]}?tab=post`; for (const k of [plain, grok]) {
      expect((await d.tools(k)).map((t) => t.name)).not.toContain("approve"); const t = await say(k, "prepare_post", { video: "short 1", day: "tomorrow", time: "21:00", accounts: ["Knowitball tiktok"], again: true }); expect(t).toContain(`Nothing goes out until a person says yes on the site. A yes in this chat doesn't count. Harry or Mikey can say it here: ${page}`); expect(t).not.toMatch(/Yes code|use approve/);
      expect(await say(k, "today")).toContain(`NEEDS A YES (Harry or Mikey says it on the site, a yes in this chat doesn't count)`); expect(await no(k, "approve", { what: postsIn(t)[0]!, said: "yes" })).toBe(`Nothing was approved. This chat can't pass on a yes. Harry or Mikey can say it here: ${page}`);
    }
    expect((await d.tools(me)).map((t) => t.name)).toContain("approve"); expect(await say(me, "today")).toMatch(/NEEDS A YES \(Mikey can say it here, Harry on the site\)\n/);
  });
});

describe("make tiktok 8pm", () => {
  const words = [{ accounts: ["tiktok"], caption: "he left. why" }], at = (id: string) => new Date(post(id).at!).toISOString().slice(0, 16), on = (id: string) => post(id).targets.filter((t) => t.state !== "cancelled").map((t) => t.accountId);
  it("gives that account a post of its own at the new time, with the same words, and leaves the rest", async () => {
    const [id] = postsIn(await say(me, "prepare_post", { video: "short 1", day: "tomorrow", time: "21:00", accounts: ["main"], words, note: "for the derby" })), t = await say(me, "change_post", { post: "short 1", only: ["tiktok"], time: "8pm" }), neu = postsIn(t).find((x) => x !== id)!;
    expect(first(t)).toBe("Changed: Knowitball (TikTok) goes out Tue 29 Dec 20:00 (tomorrow) now, as a post of its own."); expect(at(neu)).toBe("2026-12-29T20:00"); expect(on(neu)).toEqual([f.acc.tt.id]); expect(post(neu)).toMatchObject({ state: "draft", note: "for the derby", versionId: post(id!).versionId }); expect(post(neu).targets[0]!.words.caption).toBe("he left. why"); expect(at(id!)).toBe("2026-12-29T21:00"); expect(on(id!)).toHaveLength(4); expect(on(id!)).not.toContain(f.acc.tt.id); expect(t).toContain(`The rest stays as it was: ${id} · `); expect(code(t)).toBe(post(neu).print);
  });
  it("needs a new yes for both, when it had one", async () => {
    const p = await say(me, "prepare_post", { video: "short 1", day: "tomorrow", time: "21:00", accounts: ["tiktok", "Knowitball youtube"] }), [id] = postsIn(p); await say(me, "approve", { what: id, said: "yes", seen: code(p) }); const t = await say(plain, "change_post", { post: id, only: ["tiktok"], time: "20:00" }); expect(first(t)).toMatch(/It had Mikey's yes, but that was for how it was before, so both need a new one\.$/); expect(post(id!).state).toBe("draft"); expect(postsIn(t).map((x) => post(x).state)).not.toContain("approved");
  });
  it("just moves the post when it is all its accounts, and never leaves half a change", async () => {
    const [id] = postsIn(await say(me, "prepare_post", { video: "short 1", day: "tomorrow", time: "21:00", accounts: ["Knowitball tiktok", "Knowitball youtube"] })); const t = await say(me, "change_post", { post: id, only: ["Knowitball tiktok", "youtube"], time: "20:00" }); expect(postsIn(t).every((x) => x === id)).toBe(true); expect(at(id!)).toBe("2026-12-29T20:00");
    for (const [args, want] of [[{ only: ["instagram"], time: "19:00" }, /Knowitball \(Instagram\) is not in this post\. It goes to /], [{ only: ["youtube"] }, /Say the new day or time for Knowitball \(YouTube\)/], [{ only: ["youtube"], time: "19:00", drop: ["tiktok"] }, /in a call of its own/], [{ only: ["youtube"], day: "yesterday", time: "19:00" }, /gone by/]] as const) expect(await no(me, "change_post", { post: id, ...args })).toMatch(want);
    expect(on(id!)).toHaveLength(2); expect(f.r.as(f.H, "posts.list", { videoId: f.videos[0]! })).toHaveLength(1);
  });
});

describe("what somebody says they are working on", () => {
  const v = () => video(f.videos[7]!).video, tell = (more: object = {}) => say(me, "save_video", { video: f.videos[7]!, working: "the script, going up tonight", ...more });
  it("never moves a video to another stage than the one that was named", async () => {
    f.r.as(f.H, "video.update", { id: f.videos[7]!, stage: "idea" }); expect(await tell({ stage: "script" })).toMatch(/· script ·/); expect(v().stage).toBe("script"); expect(await tell({ stage: "idea" })).not.toContain("moved it"); expect(v().stage).toBe("idea"); expect(await tell()).toContain("That moved it from Idea to Making."); expect(v().stage).toBe("making");
  });
  it("ends when it is booked, when a new version comes in, and after a day", async () => {
    const line = () => v().working?.text ?? null, shown = async () => (await say(plain, "today")).includes("going up tonight"); await tell(); expect(line()).toBe("the script, going up tonight"); expect(await shown()).toBe(true); d.clock.now += 23 * HOUR; f.r.answers.forget(); expect(line()).not.toBeNull(); d.clock.now += 2 * HOUR; f.r.answers.forget(); expect(line()).toBeNull(); expect(await shown()).toBe(false);
    await tell(); f.r.upload(f.H, f.videos[7]!); expect(line()).toBeNull(); expect(await shown()).toBe(false); await tell(); expect(await shown()).toBe(true); await say(me, "prepare_post", { video: f.videos[7]!, day: "friday", time: "21:00", accounts: ["Knowitball tiktok"] }); expect(line()).toBeNull(); expect(await shown()).toBe(false);
  });
  it("ends when whoever stops says so, without a message to everybody", async () => {
    const line = () => v().working?.text ?? null; await tell(); const n = f.r.as(f.H, "events.list", {}).length; for (const none of ["none", ""]) { d.clock.now += 5 * 60_000; f.r.answers.forget(); expect(await say(plain, "save_video", { video: f.videos[7]!, working: none })).toContain('\nNobody is on it any more. It said: "the script, going up tonight" (Mikey\'s Claude, 5 min ago).\n'); expect(line()).toBeNull(); expect(await say(plain, "today")).not.toContain("going up tonight"); expect(await say(me, "save_video", { video: f.videos[7]!, working: none })).toContain("\nNobody had said they are working on it.\n"); await tell(); }
    expect(f.r.as(f.H, "events.list", {}).length).toBe(n + 4); expect(v().stage).toBe("making"); expect(f.r.db.all("SELECT count(*) n FROM events WHERE kind='working' AND data IS NULL")).toEqual([{ n: 2 }]); const past = await say(plain, "open", { what: f.videos[7]!, parts: ["history"] }); expect(past).toMatch(/ · Mikey \(through Plain Claude\) · Nobody is on it any more$/m); expect(past).not.toContain("not any more");
  });
});

describe("posts the hub has no video of", () => {
  it("are found and opened by their title, like everything else", async () => {
    const a = f.r.as(f.H, "post.log", { accountId: f.acc.tt.id, title: "Live from the pub", at: NOV }), t = await say(me, "open", { what: "live from the pub" }); expect(t).toContain(a.id); expect(t).toContain("It has no video in the hub"); expect(await say(me, "find", { search: "from the pub" })).toMatch(new RegExp(`Posts that are out, with no video in the hub[\\s\\S]*${a.id}`));
    const b = f.r.as(f.H, "post.log", { accountId: f.acc.yt.id, title: "Live from the pub, part 2", at: NOV }), two = await say(me, "open", { what: "live from the pub" }); expect(two).toContain(a.id); expect(two).toContain(b.id); expect(await no(me, "open", { what: "live from the bus" })).toMatch(/There is no video called/);
  });
  it("shows videos that only have the words in their script right there", async () => { f.r.as(f.H, "doc.save", { videoId: f.videos[4]!, kind: "script", body: "He was the pickled onion of midfield." }); expect(await say(me, "find", { search: "pickled onion" })).toMatch(/^Videos:\n- short 005 .* it is in the script or a page/); });
});

describe("tell Mikey the start is slow", () => {
  it("says who sees it, and it is true", async () => {
    const harrys = d.key({ label: "Harry's Claude" }, [d.ids.harry, "harry"]), mine = f.videos.find((x) => video(x).video.who === d.ids.mikey && video(x).versions.length)!, t = await say(harrys, "notes", { video: mine, add: [{ text: "The start is slow" }] });
    expect(t).toContain("Mikey makes this one: it shows on the video's card on the plan, and Mikey's Claude sees it with today."); expect(await say(me, "today")).toMatch(/OPEN NOTES ON WHAT MIKEY MAKES \(use notes\)\n- .* · 1 note · the newest "The start is slow" \(Harry's Claude, just now\)/); expect(await say(harrys, "today")).not.toContain("OPEN NOTES ON WHAT"); expect(await say(me, "notes", { video: mine, add: [{ text: "Fixing it" }] })).not.toContain("makes this one");
    f.r.as(f.H, "video.update", { id: mine, who: null }); expect(await say(harrys, "notes", { video: mine, add: [{ text: "Anyone?" }] })).toContain("Nobody makes this one yet");
  });
});

describe("the results", () => {
  beforeEach(() => { const accs = [f.acc.yt, f.acc.tt]; for (let i = 0; i < 40; i++) { const p = f.r.as(f.H, "post.log", { accountId: accs[i % 2]!.id, title: `Old one ${i}`, at: d.clock.now - (i + 1) * 20 * HOUR }); f.r.as(f.H, "published.numbers", { id: p.id, views: 1000 + ((i * 377) % 900) * (i % 5 ? 1 : 4) }); } });
  it("fit in five lines when somebody wants just the numbers that matter", async () => { const all = await say(me, "results"), t = await say(me, "results", { short: true }), [lines, list] = t.split("\nPosts, most views first:\n") as [string, string]; expect(lines.split("\n").length).toBeLessThanOrEqual(5); expect(list.split("\n")).toHaveLength(6); expect(list).toMatch(/\n- and \d+ more$/); expect(t.length).toBeLessThan(1_100); expect(t.length).toBeLessThan(all.length / 2); expect(t).toMatch(/^Knowitball, the last 28 days: /); expect(t).toMatch(/\nTotals: \d+ posts, [\d,]+ views so far/); expect(t).toMatch(/Best against normal: "Old one \d+" on \w+, [\d.]+x normal, [\d,]+ views\. Weakest: "Old one \d+" on /); });
  it("are the finding and the table alone when two things are compared", async () => { const all = await say(me, "results"), t = await say(me, "results", { compare: ["account"] }); expect(t).toMatch(/^Knowitball results, the last 28 days/); expect(t).toMatch(/\nAccount by /); for (const x of ["Keep doing", "Totals:", "Best posts", "Posts, most views first", "Days with nothing"]) expect(t).not.toContain(x); expect(t.length).toBeLessThan(all.length); });
});

describe("one video", () => {
  it("carries no long links unless the versions are asked for", async () => {
    const t = await say(me, "open", { what: "short 1" }); expect(t).not.toContain("/m/"); expect(t).toContain(`${SITE}/knowitball/video/${f.videos[0]}`); expect(await say(me, "open", { what: "short 1", parts: ["versions"] })).toContain(`${SITE}/m/`); const [id] = postsIn(await say(me, "prepare_post", { video: "short 1", day: "tomorrow", time: "21:00", accounts: ["Knowitball tiktok"] })); expect(await say(me, "open", { what: id })).not.toContain("/m/");
  });
  it("never says no post was made next to the posts that are out", async () => {
    expect(await say(me, "open", { what: "short 1", parts: ["posts"] })).toMatch(/No post made yet\.$/); f.r.as(f.H, "post.log", { accountId: f.acc.fb.id, videoId: f.videos[0]!, at: NOV }); const t = await say(me, "open", { what: "short 1", parts: ["posts"] }); expect(t).toContain("Out:"); expect(t).not.toContain("No post made yet");
  });
});

describe("the calendar", () => {
  it("shows the targets of the week that was asked about, what is by hand, and what could fill an empty day", async () => {
    const t = await say(me, "calendar", { from: "2027-01-04" }); expect(t).toMatch(/That week \(Mon 4 Jan to Sun 10 Jan\)/); expect(t).toMatch(/Made, with no post yet \(could fill an empty day\):\n- short 00\d /); await say(me, "prepare_post", { video: "short 1", day: "2027-01-05", time: "21:00", accounts: ["Knowitball tiktok", "facebook profile"] }); const u = await say(me, "calendar", { from: "2027-01-04" }); expect(u).toMatch(/Knowitball \(TikTok\), Harry \(Facebook profile\) by hand/); expect(u.split("Made, with no post yet")[1]).not.toMatch(/^- short 001 /m);
  });
});
