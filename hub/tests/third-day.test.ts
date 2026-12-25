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
