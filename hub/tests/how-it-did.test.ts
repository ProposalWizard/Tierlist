/** "How did it do?", asked in a chat: the same words and numbers as the site's own window, and nothing beside it that contradicts them. */
import { beforeEach, describe, expect, it } from "vitest";
import { door, fill, SITE, type Door } from "./door";

const DAY = 86_400_000;
let d: Door, f: ReturnType<typeof fill>, me: string; beforeEach(() => { d = door(); f = fill(d, 14); me = d.key(); });
const say = async (key: string, tool: string, args: object = {}) => { const r = await d.use(key, tool, args as Record<string, unknown>); expect(r.error, r.text).toBe(false); return r.text; };
const no = async (key: string, tool: string, args: object = {}) => { const r = await d.use(key, tool, args as Record<string, unknown>); expect(r.error, r.text).toBe(true); return r.text; };
const H = () => f.H, first = (t: string) => t.split("\n")[0]!;
/** A post made by hand, `day` days ago. */
const out = (accountId: string, day: number, title: string, videoId?: string) => { const at = d.clock.now - day * DAY; return { id: f.r.as(H(), "post.log", { accountId, title, at, ...(videoId ? { videoId } : {}) }).id, at }; };
const typed = (p: { id: string; at: number }, views: number, day: number) => f.r.as(H(), "published.numbers", { id: p.id, views, at: p.at + day * DAY });
/** Eight posts typed in once after a week, the usual one with 9,964. Ours had 2,249 then, and today somebody types 12,000. */
const slow = (videoId?: string) => { [3016, 5566, 8341, 9964, 12_337, 15_511, 28_330].forEach((v, i) => typed(out(f.acc.me.id, i < 5 ? 30 + i * 2 : 18 + i, `Another one ${i}`), v, 7)); const x = out(f.acc.me.id, 28, "He scored with his back", videoId); typed(x, 2249, 7); typed(x, 12_000, 28); f.r.answers.forget(); return x; };

describe("one post", () => {
  it("never puts a small x beside a big number without saying which number the x is about", async () => {
    const x = slow(f.videos[0]!), t = await say(me, "open", { what: x.id }); expect(t).toContain(" · 12K views · "); expect(t).toMatch(/\n77% below normal: 2,249 views after 7 days\. The usual Short here had 9,964 by then \(7 posts\)\. This one has 12,000 now, but fewer than 5 others were read that late\.\n/);
    expect(t).toMatch(/\nAge for age, this one and the usual one: 7 days 2,249 and 9,964, 28 days 12,000\.\n/); expect(t).not.toMatch(/times normal for a|1% of it/);
    // The same where the video is opened, and beside the same video elsewhere.
    const line = /- p\w+ · Harry \(Facebook profile\) · out [^\n]* · 12K views now · 0\.2x normal \(2,249 after 7 days\)/; expect(await say(me, "open", { what: "short 1" })).toMatch(line); const y = out(f.acc.tt.id, 27, "He scored with his back", f.videos[0]!); expect(await say(me, "open", { what: y.id })).toMatch(new RegExp(`The same video elsewhere:\\n${line.source}`));
  });
  it("says that it is too early, and why", async () => {
    const x = out(f.acc.me.id, 2, "Alone", f.videos[0]!); expect(await say(me, "open", { what: x.id })).toContain("\nNo numbers yet. On this account they are typed in by hand: mark_posted takes them.\n"); typed(x, 500, 1); f.r.answers.forget(); expect(await say(me, "open", { what: x.id })).toContain("\nToo early to say if that is good. Needs 5 other posts of the same format on this account.\n");
    expect(await say(d.key({ kind: "bot", label: "Eyes", job: "look" }), "open", { what: out(f.acc.me.id, 2, "Another", f.videos[1]!).id })).toContain("\nNo numbers yet. On this account they are typed in by hand.\n");
  });
  it("says why, as far as the platform told us: how long people stay, where they leave and where they came from", async () => {
    const at = d.clock.now - 9 * DAY; f.r.hub("sync.save", { accountId: f.acc.yt.id, posts: [{ externalId: "abcdefghijk", link: "https://www.youtube.com/shorts/abcdefghijk", kind: "short", title: "Out there", at, seconds: 40, numbers: { views: 9000, likes: 120, avgPct: 0.47, avgSeconds: 19, follows: 31, minutes: 2900, skipRate: 0.23 } }],
      details: [{ externalId: "abcdefghijk", kind: "retention", data: [[0, 1], [0.1, 0.9], [0.2, 0.86], [0.25, 0.6], [0.5, 0.45], [0.75, 0.4], [1, 0.31]] }, { externalId: "abcdefghijk", kind: "traffic", data: [["SHORTS", 810], ["YT_SEARCH", 120], ["SUBSCRIBER", 70]] }, { externalId: "abcdefghijk", kind: "audience", data: [["age25-34", "male", 60], ["age18-24", "female", 40]] }, { externalId: "abcdefghijk", kind: "countries", data: [["GB", 700], ["US", 300]] }] } as never);
    const t = await say(me, "open", { what: "Out there" }); expect(t).toContain("\nPeople watch 47% of it, 0:19 on average.\n"); expect(t).toMatch(/\nThe biggest drop is at 0:08, where 26 of every 100 left\. Half were gone by 0:20, and 31% saw the end\.\n/); expect(t).toContain("\nFollowers won 31, time watched 48 hours, left in the first 3 seconds 23%.\n"); expect(t).toContain("\nThey came from: The Shorts feed 81%, YouTube search 12%, Home and subscriptions 7%.\nWho watched: Men, 25 to 34 60%, Women, 18 to 24 40%.\nWhere they live: United Kingdom 70%, United States 30%.\n"); expect(t).not.toMatch(/retention|traffic|undefined|NaN/);
  });
});

describe("numbers somebody reads out", () => {
  it("\"it's on 4,200 views already\" goes to the one place where it is out", async () => {
    const grok = d.key({ kind: "bot", label: "Grok", job: "social" }), x = out(f.acc.tt.id, 1, "The slip", f.videos[0]!); expect(await say(grok, "mark_posted", { video: "short 1", views: 4200, likes: 80 })).toMatch(new RegExp(`^Its numbers are saved\\. The hub reads this account itself, so its own next reading takes their place\\.\\n\\n${x.id} · Knowitball \\(TikTok\\) · "The slip" · out [^\\n]* · 4\\.2K views, 80 likes`)); expect(f.r.as(H(), "published.get", { id: x.id }).post).toMatchObject({ views: 4200, likes: 80 });
    // On two accounts it could be either, so it asks. And nothing is written down then.
    const y = out(f.acc.ig.id, 1, "The slip", f.videos[0]!); expect(await no(grok, "mark_posted", { video: "short 1", views: 9000 })).toBe("Which account are those numbers from: Knowitball (TikTok) or Knowitball (Instagram)? Say one at a time."); await say(grok, "mark_posted", { video: "short 1", accounts: ["instagram"], views: 9000 }); expect(f.r.as(H(), "published.get", { id: y.id }).post.views).toBe(9000); expect(f.r.as(H(), "published.get", { id: x.id }).post.views).toBe(4200);
    expect(await no(me, "mark_posted", { video: "short 7", views: 10 })).toBe("Say which account it was posted on.");
  });
  it("keeps them for good where nobody but a person reads them", async () => { const x = out(f.acc.me.id, 1, "The slip", f.videos[0]!); expect(await say(me, "mark_posted", { post: x.id, views: 700 })).toMatch(/^Its numbers are saved\.\n\n/); });
});

describe("the report", () => {
  it("answers \"what's our best short ever\" in one line", async () => {
    for (const [i, views] of [[0, 900], [1, 5000], [2, 40]] as const) for (const [k, a] of [f.acc.tt.id, f.acc.ig.id].entries()) typed(out(a, 300 + i * 3 + k, `Old ${i}`, f.videos[i]!), views, 20); f.r.answers.forget(); const t = await say(me, "results", { kind: "short", days: 730, short: true }); expect(first(t)).toMatch(/^Knowitball, all time: /); expect(t).toMatch(/\nMost viewed over all accounts: short 002 "The Cunha slip nobody saw 2", 10,000 views on 2 accounts\./);
    const all = await say(me, "results", { kind: "short", days: 730 }); expect(all).toMatch(/\nMost viewed videos, all accounts added up:\n- short 002 [^\n]* 10,000 views on 2 accounts, first out [^\n]*\n- short 001 [^\n]* 1,800 views on 2 accounts/); expect(all).toContain(`The page: ${SITE}/knowitball/results`);
  });
});
