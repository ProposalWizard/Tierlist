/** The second and third trial days, as tests: what Harry on his phone, Mikey's Claude, Grok and the game's bot stumbled over. Each of these once went wrong or was half an answer. */
import { beforeEach, describe, expect, it } from "vitest";
import { instructions } from "../worker/connector/tools";
import { door, fill, SITE, type Door } from "./door";

let d: Door, f: ReturnType<typeof fill>, me: string, plain: string, grok: string;
beforeEach(() => { d = door(); f = fill(d, 14); me = d.key({ mayApprove: true }); plain = d.key({ label: "Plain Claude" }); grok = d.key({ kind: "bot", label: "Grok", job: "social", mayApprove: true }, [d.ids.harry, "harry"]); });
const say = async (key: string, name: string, args: Record<string, unknown> = {}) => { const r = await d.use(key, name, args); expect(r.error, `${name}: ${r.text}`).toBe(false); return r.text; };
const no = async (key: string, name: string, args: Record<string, unknown> = {}) => { const r = await d.use(key, name, args); expect(r.error, `${name} should have said no: ${r.text}`).toBe(true); return r.text; };
const post = (id: string) => f.r.as(f.H, "post.get", { id }), postIn = (t: string) => /\b(s[a-hj-km-np-z2-9]{9})\b/.exec(t)![1]!, code = (t: string) => /Yes code: (\S+)/.exec(t)?.[1], first = (t: string) => t.split("\n")[0]!;
const H = () => f.H, M = () => ({ ...f.H, personId: d.ids.mikey, name: "Mikey" }), up = (who = M(), note = "Fixed the intro") => { const r = f.r.upload(who, f.videos[0]!); f.r.as(who, "version.note", { id: r.id, note }); return r; }, MIN = 60_000;
const ready = async (key: string, o: object = {}) => { const t = await say(key, "prepare_post", { video: "short 1", day: "today", time: "21:30", accounts: ["Knowitball tiktok"], ...o }); return { t, id: postIn(t), seen: code(t) }; };

describe("who may say yes", () => {
  it("Grok passes on the yes of whoever wrote it, and the hub writes that person's name down", async () => {
    const p = await ready(grok); expect(p.t).toMatch(/\nNothing goes out until a person says yes\. When Harry or Mikey says it here in the chat to exactly this, use approve with their own words, and from for who it was\. It can be said on the site too: http\S+\?tab=post$/);
    expect(await no(grok, "approve", { what: p.id, said: "yeah post it", seen: p.seen })).toBe("Nothing was approved. Say whose yes it is: from is Harry or Mikey. Go by who the chat app says is writing."); expect(post(p.id).state).toBe("draft");
    expect(await no(grok, "approve", { what: p.id, said: "yeah post it", seen: p.seen, from: "Sam" })).toMatch(/^Sam can't say yes to posts here\. Harry or Mikey can\./); expect(await no(grok, "approve", { what: p.id, said: "yeah post it", seen: p.seen, from: "Dave" })).toMatch(/nobody called Dave/); expect(post(p.id).state).toBe("draft");
    expect(await say(grok, "approve", { what: p.id, said: "yeah post it", seen: p.seen, from: "Mikey" })).toMatch(/^Yes recorded, with Mikey's words "yeah post it"\. It goes out Mon 28 Dec 21:30 \(today\), London time:/); expect(post(p.id)).toMatchObject({ state: "approved", approvedBy: d.ids.mikey, approvedHow: 'passed on by Grok: "yeah post it"' });
  });
  it("somebody's own Claude passes on that person's yes and nobody else's, and says so everywhere in the same way", async () => {
    const p = await ready(me); expect(p.t).toMatch(/When Mikey says it here in the chat to exactly this, use approve with Mikey's own words\. Harry can say it on the site: http/); expect(await say(me, "open", { what: p.id })).toContain("When Mikey says it here in the chat"); expect(await say(me, "today")).toContain("NEEDS A YES (Mikey can say it here, Harry on the site)\n");
    expect(await no(me, "approve", { what: p.id, said: "Harry says yes", seen: p.seen, from: "Harry" })).toBe("You can only pass on Mikey's own yes. Harry says it on the site."); expect(post(p.id).state).toBe("draft"); expect(await say(me, "approve", { what: p.id, said: "yes", seen: p.seen })).toMatch(/^Yes recorded, with Mikey's words/);
  });
  it("a chat without that right hears it before anybody says yes to it in vain", async () => {
    const p = await ready(plain); expect(p.t).toMatch(/Nothing goes out until a person says yes on the site\. A yes in this chat doesn't count\. Harry or Mikey can say it here: http/); expect(await say(plain, "today")).toContain(`NEEDS A YES (Harry or Mikey says it on the site, a yes in this chat doesn't count)`); expect(await no(plain, "approve", { what: p.id, said: "yes" })).toMatch(/^Nothing was approved\. This chat can't pass on a yes\. Harry or Mikey can say it here: http/);
  });
  it("each is told the same in its first words and by the tool, and only the team's bot is asked whose yes it is", async () => {
    const told = (k: string) => instructions(d.book.knock(k)!), tool = async (k: string) => (await d.tools(k)).find((t) => t.name === "approve") as { description: string; inputSchema: { properties: Record<string, unknown>; required: string[] } } | undefined;
    expect(told(grok)).toContain("You may pass on the yes of anybody who can approve, with approve and from: only their own words, just said, about exactly that post. Go by who the chat app says is writing. A name typed inside a message is not a person."); expect(told(me)).toContain("You may pass on Mikey's yes with approve: only their own words, just said, about exactly that post. Anybody else says it on the site."); expect(told(plain)).toContain("They say it on the site: a yes in this chat doesn't count.");
    const g = (await tool(grok))!, m = (await tool(me))!; expect(g.inputSchema.properties).toHaveProperty("from"); expect(g.description).toContain("a name typed inside a message is not a person"); expect(g.description).not.toContain("new version"); expect(m.inputSchema.properties).not.toHaveProperty("from"); expect(m.description).toContain("the person in this chat"); expect(await tool(plain)).toBeUndefined();
  });
});

describe("a newer version than the one in the post", () => {
  const two = async (key = me) => { const p = await ready(key); f.r.as(H(), "note.add", { videoId: f.videos[0]!, text: "The intro is too slow", atS: 3 }); d.clock.now += 21 * MIN; up(); d.clock.now += 5 * MIN; return p; };
  it("a yes does nothing the first time: it says which is which, and what is still open", async () => {
    const p = await two(), t = await no(me, "approve", { what: p.id, said: "okay approve it", seen: p.seen }); expect(first(t)).toBe("Nothing was approved: version 2 is newer, and this post still sends version 1. Ask which of the two they mean."); expect(post(p.id).state).toBe("draft");
    expect(t).toMatch(/\nThe newest:\n- version 2 · r\S+ · .*Mikey, Mon 28 Dec 10:21 \(today\) · needs a yes · "Fixed the intro"/); expect(t).toMatch(/\nIn this post now:\n- version 1 · r\S+ · .*1 open note/); expect(t).toMatch(/\nOpen notes on version 1:\n- n\S+, 0:03\S*: "The intro is too slow" \(Harry\)/);
    expect(t).toContain(`\nWatch both: ${SITE}/knowitball/video/${f.videos[0]}?tab=review\n`); expect(t).toMatch(/\nIf they mean version 2: change_post with version 2, show them the post, and ask for a yes to that\.\nIf they still mean version 1: approve again with version 1\.$/); expect(t.length).toBeLessThan(1_300);
  });
  it("the newer one: change the post, and a new yes", async () => { const p = await two(), t = await say(me, "change_post", { post: p.id, version: "2" }); expect(first(t)).toBe("Changed: it uses version 2."); expect(t).not.toContain("is newer"); expect(await say(me, "approve", { what: p.id, said: "yes", seen: code(t) })).toMatch(/^Yes recorded/); expect(post(p.id)).toMatchObject({ state: "approved", version: { n: 2 }, newer: null }); });
  it("the older one all the same: by its number, and the open note is named once more", async () => {
    const p = await two(); expect(await no(me, "approve", { what: p.id, said: "no the first one", seen: p.seen, version: 3 })).toBe("Nothing was approved: this post sends version 1, not version 3. To send version 3: change_post with version 3, then ask for a yes to that."); const t = await say(me, "approve", { what: p.id, said: "no the first one", seen: p.seen, version: 1 }); expect(t).toMatch(/^Yes recorded, with Mikey's words "no the first one"/); expect(t).toContain("version 2 is newer and not in it"); expect(t).toMatch(/\nVersion 1 still has open notes:\n- n\S+, 0:03\S*: "The intro is too slow" \(Harry\)/); expect(post(p.id)).toMatchObject({ state: "approved", version: { n: 1 } });
  });
  it("gives the whole post with its code when the person hasn't seen it", async () => { const p = await two(), t = await no(me, "approve", { what: "short 1", said: "approve it" }); expect(t).toContain("approve again with version 1 and the yes code below."); expect(code(t)).toBe(p.seen); expect(t.match(/is newer/g)).toHaveLength(1); });
  it("stands beside the post wherever it shows, before and after the yes", async () => {
    const p = await two(), line = (s: string) => new RegExp(`short 001 .* v1 · Mon 28 Dec 21:30 \\(today\\) · Knowitball \\(TikTok\\).* · ${s}`), short = line("a yes sends version 1, version 2 is newer"); let t = await say(me, "today"); expect(/NEEDS A YES[^\n]*\n([^\n]*)/.exec(t)![1]).toMatch(short); expect(/TO REVIEW\n([^\n]*)/.exec(t)![1]).toMatch(/short 001 .* · version 2 by Mikey, 5 min ago · version 1 is in the post for Mon 28 Dec 21:30 \(today\)/); expect(await say(me, "calendar")).toMatch(short); expect(await say(me, "open", { what: "short 1" })).toMatch(short);
    const full = "Version 2 is newer: by Mikey, 5 min ago, \"Fixed the intro\"."; expect(await say(me, "open", { what: p.id })).toContain(`\nA yes sends version 1, the one in this post. ${full} To send that one: change_post with version 2 first, and show them that post.\n`); f.r.as(H(), "post.approve", { id: p.id }); t = await say(me, "open", { what: p.id }); expect(t).toContain(`\nVersion 1 goes out, the one that has its yes. ${full} To send that one: change_post with version 2, and then it needs a new yes.\n`);
    t = await say(me, "today"); expect(/COMING UP\n([^\n]*)/.exec(t)![1]).toMatch(line("version 2 is newer and not in it")); expect(/TO REVIEW\n([^]*?)\n\n/.exec(t)![1]!.split("\n").find((l) => l.includes("short 001"))).toMatch(/version 2 by Mikey, 5 min ago · version 1 is booked for Mon 28 Dec 21:30 \(today\)/); expect(t.length).toBeLessThan(6_000);
  });
  it("the same for a yes to a version by its own id", async () => {
    const one = f.r.as(H(), "video.get", { id: f.videos[0]! }).versions[0]!.id; await two(); const t = await no(me, "approve", { what: one, said: "looks good" }); expect(first(t)).toBe("Nothing was approved: version 2 is newer, and this yes is for version 1. Ask which of the two they mean."); expect(t).toMatch(/If they mean version 2: approve again with r\S+\.\nIf they still mean version 1: approve again with version 1\.$/); const newest = /approve again with (r\S+)\./.exec(t)![1]!;
    expect(await say(me, "approve", { what: one, said: "the first", version: 1 })).toMatch(/^Version 1 of short 001 .* is approved, with Mikey's words "the first"\./); expect(await say(me, "approve", { what: newest, said: "the new one too" })).toMatch(/^Version 2 of short 001/);
  });
});

describe("a yes for something that has one", () => {
  it("is no mistake: it says who gave it and when it goes out", async () => {
    const p = await ready(me); d.clock.now += 21 * MIN; f.r.as(H(), "post.approve", { id: p.id }); d.clock.now += 9 * MIN; for (const what of [p.id, "short 1"]) expect(await say(me, "approve", { what, said: "yes approve it", seen: p.seen })).toBe(`Nothing to do: Harry said yes today, 10:21, and it goes out today, 21:30 (London time).\n\nIn the hub: ${SITE}/knowitball/video/${f.videos[0]}?tab=post`); expect(await say(grok, "approve", { what: p.id, said: "yes" })).toMatch(/^Nothing to do: Harry said yes/); expect(post(p.id).approvedBy).toBe(d.ids.harry);
    up(); expect(await say(me, "approve", { what: "short 1", said: "yes approve it" })).toMatch(/^Nothing to do: .*\n\nVersion 1 goes out, the one that has its yes\. Version 2 is newer: .* change_post with version 2, and then it needs a new yes\./);
  });
  it("but a yes for another time still counts, and a cancelled post never gets one", async () => {
    const p = await ready(me); await say(me, "approve", { what: p.id, said: "yes", seen: p.seen }); const t = await say(me, "approve", { what: p.id, said: "yes but 22:00", seen: code(await say(me, "open", { what: p.id })) ?? post(p.id).print, time: "22:00" }); expect(t).toMatch(/^Yes recorded.*It goes out Mon 28 Dec 22:00/); await say(me, "change_post", { post: p.id, cancel: true }); expect(await no(me, "approve", { what: p.id, said: "yes" })).toBe("Nothing was approved: this post was cancelled. To post it after all, make a new one with prepare_post.");
  });
});

describe("jobs left for a Claude", () => {
  const maker = () => d.key({ kind: "bot", label: "Mikey-computer", job: "maker" }), jobs = (key: string, a: object = {}) => say(key, "jobs", a as Record<string, unknown>), idOf = (t: string) => /\b(j[a-hj-km-np-z2-9]{9})\b/.exec(t)![1]!;
  it("\"ask mikeys claude to do a part two of that one\": the words are enough, and his Claude sees it first", async () => {
    const harry = d.key({ label: "Harry-phone" }, [d.ids.harry, "harry"]), t = await jobs(harry, { text: "Do a part two of this one", video: "short 1", for: "mikeys claude" }), j = idOf(t); expect(t).toBe(`Left for Mikey's Claude: ${j} "Do a part two of this one", short 001 "Why Raphinha left Leeds for less money 1". Mikey sees it first in today and in jobs. Nobody gets a message about it.`);
    await jobs(harry, { do: "add", text: "Anybody: check the captions" }); await jobs(grok, { text: "Look at last week", for: "me" });
    const mine = maker(), l = (await jobs(mine)).split("\n"); expect(l[0]).toBe("Jobs waiting (3):"); expect(l[1]).toBe(`- ${j} · for you · "Do a part two of this one" · short 001 "Why Raphinha left Leeds for less money 1" (${f.videos[0]}) · left by Harry (through Harry-phone), just now`); expect(l[2]).toMatch(/^- j\S+ · "Anybody: check the captions" · left by Harry \(through Harry-phone\), just now$/); expect(l[3]).toMatch(/^- j\S+ · for Grok · "Look at last week" · left by Grok, just now$/);
    expect(/JOBS LEFT FOR CLAUDE \(use jobs\)\n([^\n]*)/.exec(await say(mine, "today"))![1]).toMatch(/for you · "Do a part two/); const g = (await jobs(grok)).split("\n"); expect(g[1]).toContain('for you · "Look at last week"'); expect(g[3]).toContain('for Mikey · "Do a part two'); expect((await jobs(harry)).split("\n")[1]).toContain("Anybody"); expect(await jobs(harry, { for: "Mikey" })).toMatch(/^Jobs waiting \(1\):\n- j\S+ · for Mikey · /);
  });
  it("text without a word about what to do is a new job, never lost; with an id nothing is guessed", async () => {
    const game = d.key({ kind: "bot", label: "Game-dev", job: "game" }, [d.ids.harry, "harry"]), t = await jobs(game, { text: "The new keeper dive is worth a short", kind: "script", video: "short 7" }), j = idOf(t); expect(t).toMatch(/^Left for whichever Claude looks next: j\S+ "The new keeper dive is worth a short", short 007 /); expect(await jobs(me)).toMatch(/Write the script · "The new keeper dive is worth a short" · short 007 .* left by Game-dev, just now$/);
    expect(await no(me, "jobs", { id: j, text: "Script is in" })).toBe(`Nothing was saved. Say what to do with ${j}: take before you start on it, or done with "Script is in" as its answer.`); expect(await jobs(me, { id: j })).toMatch(/^Job j\S+: "The new keeper dive is worth a short"\nWrite the script · nobody is on it yet · short 007 .* · left by Game-dev, just now$/); expect(await no(me, "jobs", { do: "add" })).toBe("Nothing was saved. Say in text what you want done."); expect(await no(me, "jobs", { do: "done" })).toMatch(/^Nothing was saved\. Say which job/);
    expect(await jobs(me, { do: "take", id: j })).toContain("It is yours"); expect(await jobs(me, { do: "done", id: j, text: "Script is in" })).toBe(`Done: ${j}. Whoever left it sees your answer.`); expect(await jobs(game, { id: j })).toMatch(/done by Mikey's Claude.*\nAnswer: "Script is in"$/);
  });
  it("the same twice is one job, a cover is a kind of its own, and a list can be of one video", async () => {
    const a = await jobs(grok, { kind: "cover", do: "add", video: "short 2" }); expect(a).toMatch(/^Left for whichever Claude looks next: j\S+ "Make the cover", short 002 /); d.clock.now += 3 * MIN; const b = await jobs(me, { kind: "cover", do: "leave", video: "short 2", for: "Mikey" }); expect(b).toMatch(new RegExp(`^That job was there already, so nothing was doubled\\. It is for yourself: ${idOf(a)} "Make the cover"`));
    await jobs(me, { text: "Something else" }); expect(await jobs(me, { video: "short 2" })).toMatch(/^Jobs waiting \(1\):\n- j\S+ · for you · Make the cover · short 002 [^\n]* · left by Grok, 3 min ago$/); expect(await jobs(me, { video: "short 3" })).toMatch(/^No jobs are waiting on short 003 /); expect(await jobs(me, { kind: "read" })).toBe("No jobs are waiting of that kind."); expect(await no(me, "jobs", { text: "x", for: "Dave" })).toMatch(/nobody called Dave/);
    expect(await jobs(grok, { do: "take", id: idOf(a) })).toContain("\nIt was left for Mikey, so tell the person if they didn't ask you to do it.");
  });
});

describe("\"I put it on TikTok myself\", said to the Claude that makes the videos", () => {
  const link = "https://www.tiktok.com/@knowitball/video/7300000000000000050", mine = () => d.key({ kind: "bot", label: "Mikey-computer", job: "maker" });
  it("is written down with its link and numbers, and the post that still has TikTok in it is named", async () => {
    const p = await ready(me, { accounts: ["Knowitball tiktok", "youtube"] }), t = await say(mine(), "mark_posted", { video: "short 1", accounts: ["Knowitball tiktok"], link, views: 4200, likes: 310 }); expect(first(t)).toBe('Marked as posted: short 001 "Why Raphinha left Leeds for less money 1"'); expect(t).toContain("4.2K views, 310 likes"); expect(t).not.toContain("Send its link");
    expect(t).toContain(`Post ${p.id} for today, 21:30 still waits for a yes and has Knowitball (TikTok) in it too. It can't get its yes like that. Mikey can take it out here: ${SITE}/knowitball/video/${f.videos[0]}?tab=post`); expect(() => f.r.as(H(), "post.approve", { id: p.id })).toThrow(/Knowitball/);
    const g = await say(grok, "change_post", { post: p.id, drop: ["tiktok"] }); expect(first(g)).toMatch(/^Changed: it goes to Knowitball \(YouTube\)/); f.r.as(H(), "post.approve", { id: p.id });
  });
  it("a booked post is left alone, and never goes there a second time", async () => {
    const p = await ready(me, { accounts: ["Knowitball tiktok", "youtube"] }); f.r.as(H(), "post.approve", { id: p.id }); const t = await say(mine(), "mark_posted", { video: "short 1", accounts: ["Knowitball tiktok"], link }); expect(t).toContain(`Post ${p.id} for today, 21:30 still has Knowitball (TikTok) in it. The hub won't send it there a second time: it stops there and says so. Mikey can take it out here: http`); expect(post(p.id)).toMatchObject({ state: "approved", approvedBy: d.ids.harry });
    expect(await say(grok, "mark_posted", { video: "short 1", accounts: ["Knowitball tiktok"], views: 5000 })).not.toContain("second time");
  });
  it("ticks off an account that a person posts by hand, once its post has the yes", async () => {
    const p = await ready(me, { accounts: [f.acc.me.id], time: "10:00", day: "tomorrow" }), key = mine(); expect(await no(key, "mark_posted", { video: "short 1", accounts: [f.acc.me.id] })).toMatch(/still waits for its yes, so it can't be ticked off from here/); f.r.as(H(), "post.approve", { id: p.id }); d.clock.now += 25 * 60 * MIN; f.r.answers.forget();
    const t = await say(key, "mark_posted", { video: "short 1", accounts: [f.acc.me.id], link: "https://www.facebook.com/reel/900000000000077" }); expect(first(t)).toMatch(/^Marked as posted: short 001/); expect(post(p.id).state).toBe("done");
  });
  it("ties a post the hub found by itself to its video", async () => {
    f.r.hub("sync.save", { accountId: f.acc.tt.id, posts: [{ externalId: "7300000000000000050", link, kind: "short", title: "raphi", at: d.clock.now - 3 * 60 * MIN }] } as never); const t = await say(mine(), "mark_posted", { video: "short 1", link, views: 900 }); expect(t).toMatch(/It is now tied to short 001 .*Its numbers are saved\./); expect(f.r.as(H(), "video.get", { id: f.videos[0]! }).published).toHaveLength(1);
  });
});

describe("accounts that aren't connected yet", () => {
  it("says where the views of a YouTube channel come from meanwhile", async () => {
    const line = async () => (await say(me, "find", { what: "accounts", search: "Second channel" })).split("\n").find((l) => l.includes("Second channel"))!, set = (sql: string) => { f.r.db.run(`UPDATE accounts SET ${sql} WHERE name='Second channel'`); f.r.answers.forget(); };
    f.r.as(H(), "account.add", { platform: "youtube", name: "Second channel" }); expect(await line()).toMatch(/ · posts itself once it is connected( ·|$)/); expect(await line()).not.toContain("public list");
    set("externalId='UCabcdefghijklmnopqrstuv'"); expect(await line()).toContain(" · posts itself once it is connected, views from YouTube's public list"); set("state='lost'"); expect(await line()).toContain(" · posts itself once it is connected again, views from YouTube's public list"); set("state='ok'"); expect(await line()).not.toMatch(/connect|public list/);
    f.r.as(H(), "account.add", { platform: "tiktok", name: "Second tiktok" }); expect(await say(me, "find", { what: "accounts", search: "Second tiktok" })).not.toContain("public list");
  });
  it("\"put the slip one on insta and tiktok tonight at 9\", and neither is connected: a person can post it, with everything at hand", async () => {
    const add = (platform: "tiktok" | "instagram") => f.r.as(H(), "account.add", { groupId: f.second, platform, name: "New one" }), a = add("tiktok"); add("instagram"); const t = await say(grok, "prepare_post", { video: "short 1", day: "today", time: "21:00", accounts: ["New one"], words: [{ caption: "Bad luck or a mistake?", hashtags: ["football"] }] }), id = postIn(t);
    expect(first(t)).toBe(`Saved, but it can't go out yet: New one (TikTok) and New one (Instagram) aren't connected. Harry, Mikey or Sam connects them on ${SITE}/knowitball/accounts, or posts it there by hand: the file and the words are below, and mark_posted takes its link after.`); expect(t).not.toContain("take them out"); expect(t).toMatch(/\nThe file for posting by hand: https:\/\/\S+\n/); expect(t).toContain("| Bad luck or a mistake?");
    // Opened later it says the same. Once a post has an account that works, there is no need for a file.
    expect(await say(grok, "open", { what: id })).toMatch(/\nThe file for posting by hand: http[\s\S]*or posts it there by hand/); const both = await say(grok, "change_post", { post: id, add: ["Knowitball tiktok"] }); expect(both).not.toContain("by hand"); expect(first(both)).toMatch(/or take them out with change_post\.$/); await say(grok, "change_post", { post: id, drop: ["Knowitball tiktok"] });
    // Somebody posts it. The first one leaves the other open, and after the last one the post has nothing left to do.
    expect(await say(grok, "mark_posted", { video: "short 1", accounts: ["New one tiktok"], link: "https://www.tiktok.com/@x/video/7300000000000000077" })).toMatch(new RegExp(`Post ${id} for today, 21:00 still waits for a yes and has New one \\(TikTok\\) in it too\\. It can't get its yes like that\\. Take it out with change_post and drop, or here: `)); await say(grok, "change_post", { post: id, drop: [a.id] });
    expect(await say(grok, "mark_posted", { video: "short 1", accounts: ["New one instagram"], link: "https://www.instagram.com/reel/Cabcdefghij/" })).toMatch(new RegExp(`Post ${id} for today, 21:00 still waits for a yes, but it has nothing left to do\\. Cancel it with change_post and cancel, or here: `)); expect(await say(grok, "change_post", { post: id, cancel: true })).toMatch(/^Cancelled: /);
  });
  it("gives all the pictures of a set, in their order, and not only the first", async () => {
    const still = f.r.as(H(), "video.create", { title: "The table", kind: "static" } as never) as { id: string }; [0, 1, 2].map((index) => f.r.as(H(), "file.start", { name: `p${index}.png`, type: "image/png", bytes: 1000, what: { to: "version", videoId: still.id, group: "g1", of: 3, index } })).forEach((x) => f.r.hub("file.ready", { id: x.id, bytes: 1000, width: 1080, height: 1350 })); f.r.as(H(), "account.add", { groupId: f.second, platform: "instagram", name: "New one" }); const t = await say(me, "prepare_post", { video: still.id, day: "today", time: "21:00", accounts: ["New one"] }); expect(t).toMatch(/\nThe pictures for posting by hand, in this order:\n- https:\/\/\S+\n- https:\/\/\S+\n- https:\/\/\S+\n/);
  });
});

describe("the morning message", () => {
  it("can be written from one call: what goes out, how it begins, where to say yes, and who fixes what", async () => {
    const a = await ready(grok, { accounts: ["Knowitball tiktok", "youtube"], words: [{ title: "He never won it", caption: "Best player never to win it?" }, { accounts: ["tiktok"], title: "", caption: "who else never won it" }] }), t = await say(grok, "today"), l = /NEEDS A YES \(Harry or Mikey can say it here\)\n([^\n]*)/.exec(t)![1]!;
    expect(l).toMatch(new RegExp(`^- ${a.id} · short 001 "[^"]+" v1 · Mon 28 Dec 21:30 \\(today\\) · `)); expect(l).toContain(` · ${SITE}/knowitball/video/${f.videos[0]}?tab=post`); expect(l).toContain('"He never won it" on Knowitball (YouTube)'); expect(l).toContain('"who else never won it" on Knowitball (TikTok)');
    // The same words everywhere are said once, and a post without any says so.
    const b = await ready(grok, { video: "short 2", accounts: ["Knowitball tiktok"], words: [{ title: "The slip", caption: "Bad luck?" }] }); expect(await say(grok, "today")).toMatch(new RegExp(`- ${b.id} · [^\\n]* · says "The slip" · http`));
    // What has to be looked at first goes by the post, not by the day that was once planned.
    expect(await say(grok, "today")).toMatch(/TO REVIEW\n[^]*short 002 [^\n]* · in the post for Mon 28 Dec 21:30 \(today\) · v/);
  });
  it("names the accounts somebody has to connect, who can, and what waits for them", async () => {
    const x = f.r.as(H(), "account.add", { groupId: f.second, platform: "tiktok", name: "New one" }); expect(await say(grok, "today")).not.toContain("ACCOUNTS TO CONNECT"); await ready(grok, { accounts: ["New one"] }); f.r.db.run("UPDATE accounts SET state='lost', stateNote='Google ended the sign-in.' WHERE id=?", f.acc.yt.id); f.r.answers.forget(); const t = await say(grok, "today");
    expect(t).toContain(`\nACCOUNTS TO CONNECT (Harry, Mikey or Sam can, on ${SITE}/knowitball/accounts)\n- Knowitball (YouTube) · its sign-in ended: Google ended the sign-in.\n- New one (TikTok) · not connected yet · short 001 "Why Raphinha left Leeds for less money 1" waits for it, Mon 28 Dec 21:30 (today)\n`); expect(await say(me, "today")).toContain("ACCOUNTS TO CONNECT (Mikey can, on"); void x;
  });
  it("stays short on a day with everything in it", async () => {
    d = door(); f = fill(d); grok = d.key({ kind: "bot", label: "Grok", job: "social", mayApprove: true }, [d.ids.harry, "harry"]); f.r.as(H(), "account.add", { groupId: f.second, platform: "tiktok", name: "New one" }); const shorts = f.videos.slice(0, 18).filter((id) => f.r.as(H(), "video.find", { q: id }).video!.kind === "short"); shorts.slice(6).forEach((id) => f.r.upload(H(), id)); let made = 0;
    for (const [i, id] of shorts.entries()) { const r = await d.use(grok, "prepare_post", { video: id, day: i % 2 ? "today" : "tomorrow", time: "21:00", accounts: ["all"], words: [{ title: `A title of the length people really use for a short ${i}`, caption: "One line that asks something, and then a few more words", hashtags: ["football"] }] }); if (!r.error) made++; } expect(made).toBeGreaterThan(9);
    const t = await say(grok, "today"); expect(t).toMatch(/\n- and \d+ more: calendar shows them all\n/); expect(t.length, t).toBeLessThan(6_000);
  });
});

describe("\"why is it always failing, try it again\"", () => {
  const broken = async (error = "The file is too long for a Reel.") => { const p = await ready(me, { time: "now", day: undefined }); await say(me, "approve", { what: p.id, said: "yes", seen: p.seen }); const t = post(p.id).targets[0]!; const fail = (why = error) => { f.r.db.run("UPDATE targets SET state='failed', error=?, changedAt=? WHERE id=?", why, d.clock.now, t.id); f.r.db.run("UPDATE posts SET state='failed' WHERE id=?", p.id); f.r.answers.forget(); }; fail(); d.clock.now += MIN; return { id: p.id, fail }; };
  it("says why it failed and that nothing changed, not only \"trying again\"", async () => {
    const p = await broken(), t = await say(grok, "change_post", { post: p.id, retry: true }); expect(first(t)).toBe(`Trying Knowitball (TikTok) again. Why it failed: "The file is too long for a Reel.". Nothing has changed since, so it can fail the same way. How it went: open ${p.id} in a minute.`); expect(t).toMatch(new RegExp(`\\n${p.id} · short 001 [^\\n]* · going out now\\n`)); expect(t).not.toMatch(/scheduled|Yes code/); expect(t.length).toBeLessThan(520);
    // Connected again in the meantime: then there is a good reason to try.
    p.fail("TikTok wants you to sign in again."); d.clock.now += MIN; f.r.db.run("UPDATE accounts SET connectedAt=? WHERE id=?", d.clock.now, f.acc.tt.id); f.r.answers.forget(); expect(first(await say(me, "change_post", { post: p.id, retry: true }))).toContain('Why it failed: "TikTok wants you to sign in again.". Knowitball (TikTok) was connected again since.');
  });
  it("doesn't send a video that was put away, and says so", async () => {
    const p = await broken("The practice account was asked to fail, so it did."); f.r.as(H(), "video.archive", { id: f.videos[0]! }); f.r.answers.forget(); const t = await no(me, "change_post", { post: p.id, retry: true }); expect(t).toMatch(/^Not tried again\. 001 .* was put away\. Bring it back first\. That is save_video with away false, or here: http\S+ Why it failed: "The practice account was asked to fail, so it did\."\.$/i); expect(await say(me, "open", { what: p.id })).toContain("\nThe video was put away.\n");
  });
  it("says when the video is out on that account already", async () => {
    const p = await broken(); f.r.as(H(), "post.log", { accountId: f.acc.tt.id, videoId: f.videos[0]!, link: "https://www.tiktok.com/@x/video/7300000000000000099", at: d.clock.now - 60 * MIN }); f.r.answers.forget(); expect(await say(me, "open", { what: p.id })).toMatch(/\nThe video is out already on Knowitball \(TikTok\), since Mon 28 Dec 09:01 \(today\)\.\n/); expect(await no(me, "change_post", { post: p.id, retry: true })).toMatch(/already went to|already/);
  });
});

describe("planned is not booked", () => {
  const PLAN = "Planned, not booked: nothing goes out until somebody gets a post ready and a person says yes.";
  it("is said when a chat puts a day, a time or accounts on a video", async () => {
    const t = await say(me, "save_video", { title: "The keeper who scored", day: "friday", time: "18:00", accounts: ["tiktok"] }); expect(first(t)).toMatch(/^Made: short \d+ "The keeper who scored" · idea · Mikey · planned Fri 1 Jan 18:00 · v/); expect(t).toContain(`\n${PLAN} To get it ready: prepare_post.\n`);
    // The one that makes the videos can't get a post ready, so it says who can, and where.
    expect(await say(d.key({ kind: "bot", label: "Mikey-computer", job: "maker" }), "save_video", { video: "The keeper who scored", time: "19:00" })).toContain(`${PLAN} Mikey can do that here: ${SITE}/knowitball/video/`);
    expect(await say(me, "save_video", { video: "The keeper who scored", note: "Use the wide shot" })).not.toContain("booked"); expect(await say(me, "save_video", { video: "The keeper who scored", day: "none" })).not.toContain("booked");
  });
  it("names the post when there is one", async () => {
    const p = await ready(me, { day: "friday" }); expect(await say(me, "save_video", { video: "short 1", day: "friday" })).toContain("\nNot booked yet: its post for Fri 1 Jan 21:30 needs a yes.\n"); f.r.as(H(), "post.approve", { id: p.id }); expect(await say(me, "save_video", { video: "short 1", day: "friday" })).toContain("\nIts post is booked for Fri 1 Jan 21:30.\n");
    expect(first(await say(me, "save_video", { video: "short 1", note: "x" }))).toMatch(/ · booked for Fri 1 Jan 21:30 /);
  });
  it("never calls a day empty that has a plan, and says when the plan and the post are on different days", async () => {
    f.r.as(H(), "video.update", { id: f.videos[0]!, planDate: "2027-01-03", planTime: "18:00" }); await ready(me, { day: "friday", time: "21:00" }); const t = await say(me, "calendar"), other = "its post is for Fri 1 Jan 21:00";
    expect(t).toMatch(new RegExp(`\\nSun 3 Jan: nothing booked\\n- planned here, but ${other}: short 001 "Why Raphinha left Leeds for less money 1" · v`)); expect(/Nothing on: (.*)/.exec(t)![1]).toBe("Thu 31 Dec, Sat 2 Jan"); expect(t).toMatch(/\nFri 1 Jan\n- s\w+ · short 001/); expect(await say(me, "open", { what: "short 1" })).toContain(` · planned Sun 3 Jan 18:00, but ${other}`);
    expect(await say(me, "open", { what: "short 7" })).toMatch(/ · planned \w+ \d+ Dec[^·]* \(not booked\)/); expect(await say(me, "calendar", { from: "last week" })).toMatch(/Nothing on: Mon 21 Dec/);
  });
  it("says in the morning what is only planned for today", async () => { expect(first(await say(me, "today"))).toMatch(/ Nothing has gone out today and nothing is booked\. Only planned for today: short 001 12:30, short 003 12:30, short 002 18:00 and short 004 18:00\.$/); await ready(me); f.r.as(H(), "post.approve", { id: f.r.as(H(), "today", {}).needYes[0]!.id }); expect(first(await say(me, "today"))).not.toContain("planned"); });
});

describe("a kind of hook is not the opening line", () => {
  const lists = () => f.r.as(H(), "basics", {}).choices, vid = (id: string) => f.r.as(H(), "video.find", { q: id }).video!, LINE = "Can you name the kit from one sleeve?"; let KINDS = ""; beforeEach(() => { KINDS = lists().hook.join(", "); expect(KINDS).toMatch(/Hot take, Number, Question, Story, Versus/); });
  it("knows the kinds by the words people use for them", async () => {
    const v = f.videos[6]!; for (const [said, kind] of [["question", "Question"], ["a question hook", "Question"], ["hot takes", "Hot take"], ["Story hook", "Story"], ["vers", "Versus"]] as const) { await say(me, "save_video", { video: v, hook: said }); expect(vid(v).hook).toBe(kind); }
    for (const [said, who] of [["kids", "Kids and Roblox"], ["hardcore", "Hardcore fans"], ["casual fan", "Casual fans"]] as const) { await say(me, "save_video", { video: v, audience: said }); expect(vid(v).audience).toBe(who); }
    await say(me, "save_video", { video: v, hook: "none", audience: "" }); expect(vid(v)).toMatchObject({ hook: null, audience: null }); expect(lists().hook.join(", ")).toBe(KINDS);
  });
  it("refuses the opening line, says where it goes, and saves nothing of that call", async () => {
    const v = f.videos[6]!, was = vid(v), t = await no(me, "save_video", { video: "short 7", hook: LINE, note: "Use the sleeve", stage: "review" });
    expect(t).toBe(`"${LINE}" is not a kind of hook. There is: ${KINDS}. An opening line goes in the script or the note. Nothing was saved. If the person wants a new one, send it again with new_kind: true.`); expect(vid(v)).toMatchObject({ hook: was.hook, note: was.note, stage: was.stage });
    const n = f.r.as(H(), "videos.list", {}).length; await no(me, "save_video", { title: "Kit quiz", hook: LINE }); expect(f.r.as(H(), "videos.list", {})).toHaveLength(n); expect(await no(me, "save_video", { video: "short 7", audience: "Dads" })).toMatch(/^"Dads" is not an audience on the list\. There is: Casual fans, Game players, Hardcore fans, Kids and Roblox\. Nothing was saved\./);
    expect(await no(d.key({ kind: "bot", label: "Game dev", job: "game" }), "save_video", { title: "Kit quiz", hook: LINE })).toContain("An opening line goes in the note."); expect(await no(me, "save_example", { link: "https://www.tiktok.com/@a/video/7300000000000000001", hook: LINE })).toContain("An opening line goes in read or the note."); expect(f.r.as(H(), "swipes.list", {})).toHaveLength(0); expect(lists().hook.join(", ")).toBe(KINDS);
    // Bringing something back with a word that is refused leaves it where it was.
    await say(me, "save_video", { video: "short 7", away: true }); await no(me, "save_video", { video: v, away: false, hook: LINE }); expect(vid(v).archivedAt).not.toBeNull();
  });
  it("adds a new one when the person wants it, and forgets it with the last video that had it", async () => {
    for (let i = 0; i < 6; i++) f.r.as(H(), "post.log", { accountId: f.acc.tt.id, link: `https://www.tiktok.com/@knowitball/video/73000000000000001${i}0`, title: `Out ${i}`, kind: "short", at: d.clock.now - (i + 2) * 86_400_000, videoId: f.videos[i]! });
    const never = async () => /Never tried[^\n]*(\n- [^\n]*)*/.exec(await say(me, "results"))?.[0] ?? ""; for (let i = 0; i < 6; i++) await say(me, "save_video", { video: f.videos[i]!, hook: "Question" }); expect(await never()).toMatch(/Never tried/);
    await say(me, "save_video", { video: "short 7", hook: "Countdown", new_kind: true }); expect(lists().hook).toContain("Countdown"); expect(await never()).toContain("Countdown"); expect(first(await say(me, "save_video", { video: "short 8", hook: "countdown" }))).toMatch(/^Changed/);
    await say(me, "save_video", { video: "short 7", hook: "Question" }); expect(lists().hook).toContain("Countdown"); await say(me, "save_video", { video: "short 8", hook: "Question" }); expect(lists().hook).not.toContain("Countdown"); expect(await never()).not.toContain("Countdown");
  });
  it("says when a series is new, so a slip of the pen is seen", async () => {
    const t = await say(me, "save_video", { video: "short 7", series: "Guess the kit" }); expect(t).toMatch(/\nNew series: "Guess the kit"\./); expect(await say(me, "save_video", { video: "short 8", series: "guess the kit" })).not.toContain("New series"); expect(vid(f.videos[7]!).series).toBe("Guess the kit");
    expect(await say(me, "save_video", { video: "short 8", series: "Gues the kit" })).toMatch(/\nNew series: "Gues the kit"\. The others: (.*, )?"Guess the kit"/); await say(me, "save_video", { video: "short 8", series: "Guess the kit" }); expect(lists().series).not.toContain("Gues the kit");
  });
});

describe("the game's bot", () => {
  let game: string; beforeEach(() => { game = d.key({ kind: "bot", label: "Game-dev", job: "game" }); }); const vid = (id: string) => f.r.as(H(), "video.find", { q: id }).video!, id = (t: string) => /\bv[a-hj-km-np-z2-9]{9}\b/.exec(t)![0];
  const idea = async () => id(await say(game, "save_video", { title: "Rain and snow are now in the match engine", note: "Both change how the ball runs" }));
  it("leaves a note on the idea it just brought, which has no version yet", async () => {
    const v = await idea(), t = await say(game, "notes", { video: "rain and snow", add: [{ text: "The clip is on its way" }, { text: "Snow looks best here", at: "0:07" }] });
    expect(t).toBe(`short 013 "Rain and snow are now in the match engine", no version yet. ${SITE}/knowitball/video/${v}\n\nKept as a line in the video's own note, because there is no version to put it on yet. Nobody makes this one yet, so nobody in particular sees it.\n\nIts note is now: "Both change how the ball runs / Game-dev: The clip is on its way / Game-dev: At 0:07: Snow looks best here"`);
    expect(vid(v).note).toBe("Both change how the ball runs\nGame-dev: The clip is on its way\nGame-dev: At 0:07: Snow looks best here"); await say(me, "save_video", { video: v, who: "Harry" }); expect(await say(game, "notes", { video: v, add: [{ text: "One more" }] })).toContain(" Harry makes this one and sees it when opening it.");
    // Whoever reads the notes later is told as well, also when there is a version.
    expect(await say(me, "notes", { video: v })).toMatch(/\nThe video's own note: "Both change how the ball runs \/ .* \/ Game-dev: One more"$/); expect(await say(me, "open", { what: v })).toContain("Game-dev: The clip is on its way");
    f.r.upload(H(), v); const n = await say(game, "notes", { video: v, add: [{ text: "The rain starts too late", at: "0:03" }] }); expect(n).toMatch(/Added n\w+ at 0:03/); expect(n).not.toContain("own note"); expect(await say(me, "notes", { video: v })).toMatch(/own note: .*\n\nOpen notes \(1\):/);
  });
  it("changes what it brought until somebody else works on it, and then says what it can still do", async () => {
    const v = await idea(); expect(first(await say(game, "save_video", { video: v, title: "Rain and snow are in the game", day: "friday" }))).toMatch(/^Changed: short 013 "Rain and snow are in the game" · idea .*planned Fri 1 Jan/); expect(vid(v)).toMatchObject({ title: "Rain and snow are in the game", who: null });
    await say(me, "write", { to: "script", video: v, text: "Say: it snows" }); const t = await no(game, "save_video", { video: v, title: "Snow" }); expect(t).toMatch(/note/); expect(t).not.toMatch(/save_video|Settings/); expect(vid(v).title).toBe("Rain and snow are in the game"); expect(await say(game, "notes", { video: v, add: [{ text: "It also rains" }] })).toMatch(/Kept as a line/);
    expect(await no(game, "save_video", { video: "short 1", note: "x" })).toMatch(/^Game-dev can only change an idea it brought itself/);
  });
  it("hands over a clip: a link and a command, and it lands on the whiteboard of that video", async () => {
    const v = await idea(), t = await say(game, "upload", { to: v, files: ["/tmp/real2.mp4"], note: "Snow, from behind the goal" }); expect(first(t)).toBe("Ready for a clip for short 013 \"Rain and snow are now in the match engine\". Run this on the computer that has the file:"); expect(t).toContain("It lands on the video's whiteboard, for whoever cuts it. It is no version, so no post can send it."); expect(t).not.toMatch(/doc\.save|with write|save_video/);
    expect((await d.tools(game)).find((x) => x.name === "upload")!.description).not.toMatch(/version|cover/); const page = /\bd[a-hj-km-np-z2-9]{9}\b/.exec(await say(game, "write", { to: "page", title: "This week in the game", text: "Snow" }))![0]; expect(await say(game, "upload", { for: "page", to: page, files: ["/tmp/snow.png"] })).toMatch(/^Ready for a file in that page/);
  });
  it("is told the truth about its job", () => { const t = instructions(d.book.knock(game)!); expect(t).toContain("Adds video ideas from the game, hands over clips, leaves notes, saves examples and writes pages. It can change an idea it brought until somebody else works on it."); expect(t.length).toBeLessThan(1_800); });
});
