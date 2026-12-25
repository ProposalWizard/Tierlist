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
    const p = await ready(me); expect(p.t).toMatch(/When Mikey says it here in the chat to exactly this, use approve with Mikey's own words\. Harry can say it on the site: http/); expect(await say(me, "open", { what: p.id })).toContain("When Mikey says it here in the chat"); expect(await say(me, "today")).toContain(`NEEDS A YES (Mikey can say it here, Harry on the site: ${SITE}/knowitball)`);
    expect(await no(me, "approve", { what: p.id, said: "Harry says yes", seen: p.seen, from: "Harry" })).toBe("You can only pass on Mikey's own yes. Harry says it on the site."); expect(post(p.id).state).toBe("draft"); expect(await say(me, "approve", { what: p.id, said: "yes", seen: p.seen })).toMatch(/^Yes recorded, with Mikey's words/);
  });
  it("a chat without that right hears it before anybody says yes to it in vain", async () => {
    const p = await ready(plain); expect(p.t).toMatch(/Nothing goes out until a person says yes on the site\. A yes in this chat doesn't count\. Harry or Mikey can say it here: http/); expect(await say(plain, "today")).toContain(`NEEDS A YES (Harry or Mikey says it on the site, a yes in this chat doesn't count: ${SITE}/knowitball)`); expect(await no(plain, "approve", { what: p.id, said: "yes" })).toMatch(/^Nothing was approved\. This chat can't pass on a yes\. Harry or Mikey can say it here: http/);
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
    const p = await two(), short = /short 001 .* v1 · Mon 28 Dec 21:30 \(today\) · Knowitball \(TikTok\).* · version 2 is newer and not in it/; let t = await say(me, "today"); expect(/NEEDS A YES[^\n]*\n([^\n]*)/.exec(t)![1]).toMatch(short); expect(/TO REVIEW\n([^\n]*)/.exec(t)![1]).toMatch(/short 001 .* · version 2 by Mikey, 5 min ago · version 1 is in the post for Mon 28 Dec 21:30 \(today\)/); expect(await say(me, "calendar")).toMatch(short); expect(await say(me, "open", { what: "short 1" })).toMatch(short);
    const full = "Version 2 is newer and not in this post: by Mikey, 5 min ago, \"Fixed the intro\"."; expect(await say(me, "open", { what: p.id })).toContain(`${full} This post takes it by itself once somebody approves it, or now: change_post with version 2.`); f.r.as(H(), "post.approve", { id: p.id }); t = await say(me, "open", { what: p.id }); expect(t).toContain(`${full} To send that one: change_post with version 2, and then it needs a new yes.`);
    t = await say(me, "today"); expect(/COMING UP\n([^\n]*)/.exec(t)![1]).toMatch(short); expect(/TO REVIEW\n([^]*?)\n\n/.exec(t)![1]!.split("\n").find((l) => l.includes("short 001"))).toMatch(/version 2 by Mikey, 5 min ago · version 1 is booked for Mon 28 Dec 21:30 \(today\)/); expect(t.length).toBeLessThan(6_000);
  });
  it("the same for a yes to a version by its own id", async () => {
    const one = f.r.as(H(), "video.get", { id: f.videos[0]! }).versions[0]!.id; await two(); const t = await no(me, "approve", { what: one, said: "looks good" }); expect(first(t)).toBe("Nothing was approved: version 2 is newer, and this yes is for version 1. Ask which of the two they mean."); expect(t).toMatch(/If they mean version 2: approve again with r\S+\.\nIf they still mean version 1: approve again with version 1\.$/); const newest = /approve again with (r\S+)\./.exec(t)![1]!;
    expect(await say(me, "approve", { what: one, said: "the first", version: 1 })).toMatch(/^Version 1 of short 001 .* is approved, with Mikey's words "the first"\./); expect(await say(me, "approve", { what: newest, said: "the new one too" })).toMatch(/^Version 2 of short 001/);
  });
});

describe("a yes for something that has one", () => {
  it("is no mistake: it says who gave it and when it goes out", async () => {
    const p = await ready(me); d.clock.now += 21 * MIN; f.r.as(H(), "post.approve", { id: p.id }); d.clock.now += 9 * MIN; for (const what of [p.id, "short 1"]) expect(await say(me, "approve", { what, said: "yes approve it", seen: p.seen })).toBe(`Nothing to do: Harry said yes today, 10:21, and it goes out today, 21:30 (London time).\n\nIn the hub: ${SITE}/knowitball/video/${f.videos[0]}?tab=post`); expect(await say(grok, "approve", { what: p.id, said: "yes" })).toMatch(/^Nothing to do: Harry said yes/); expect(post(p.id).approvedBy).toBe(d.ids.harry);
    up(); expect(await say(me, "approve", { what: "short 1", said: "yes approve it" })).toMatch(/^Nothing to do: .*\n\nVersion 2 is newer and not in this post: .* change_post with version 2, and then it needs a new yes\./);
  });
  it("but a yes for another time still counts, and a cancelled post never gets one", async () => {
    const p = await ready(me); await say(me, "approve", { what: p.id, said: "yes", seen: p.seen }); const t = await say(me, "approve", { what: p.id, said: "yes but 22:00", seen: code(await say(me, "open", { what: p.id })) ?? post(p.id).print, time: "22:00" }); expect(t).toMatch(/^Yes recorded.*It goes out Mon 28 Dec 22:00/); await say(me, "change_post", { post: p.id, cancel: true }); expect(await no(me, "approve", { what: p.id, said: "yes" })).toBe("Nothing was approved: this post was cancelled. To post it after all, make a new one with prepare_post.");
  });
});
