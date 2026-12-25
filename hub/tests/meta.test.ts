/** Facebook and Instagram from end to end: signing in, putting things out, everything that can go wrong on the way, and the numbers. Against the pretend Meta. */
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { meta } from "../worker/connect/meta";
import { sentText } from "../shared/words";
import type { Found } from "../worker/connect/door";
import type { Kind } from "../shared/lists";
import type * as T from "../shared/types";
import { harry, helper } from "./world";
import { AT, closeStage, DAY, HOUR, MIN, most, said, shaOf, stage, STEP_CALLS, type Stage, type Trouble } from "./stage";

let s: Stage; afterAll(closeStage);
afterEach(() => { expect(s.leaks()).toEqual([]); expect(s.strayed()).toEqual([]); expect(s.meta?.oops ?? []).toEqual([]); expect(most.step, most.where).toBeLessThanOrEqual(STEP_CALLS); expect(said.filter((x) => /too many calls/.test(x))).toEqual([]); });
const PAGE = "615550000000001", INSTA = "17841450000000001";
type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const pickPage = (l: Found[]) => l.find((f) => f.platform === "facebook_page" && f.externalId === PAGE)!, pickInsta = (l: Found[]) => l.find((f) => f.platform === "instagram" && f.externalId === INSTA)!;
type On = "instagram" | "facebook_page";
const begin = async (on: On) => { s = await stage(); return s.join(meta, {}, {}, on === "instagram" ? pickInsta : pickPage); };
/** What went public, by the hub. */
const went = () => (s.meta.went as Any[]);
/** What the hub made there that is still there, seen or not. */
const made = () => [...Object.values<Any>(s.meta.videos).filter((v) => !v.id.startsWith("160000000000000")), ...Object.values<Any>(s.meta.posts).filter((p) => !/_15000000000000\d$/.test(p.id) && !p.video)];

describe("joining", () => {
  const keyed = (l: Found[]) => l.map((f) => [f.platform, f.externalId, f.stop ? f.stop.replace(/[.:].*/s, "") : null]);
  it("one sign-in shows the Pages, the Instagram accounts tied to them, and why one can't be used", async () => {
    s = await stage(); const l = await s.signIn(meta); expect(keyed(l)).toEqual([
      ["facebook_page", PAGE, null], ["instagram", INSTA, null], ["facebook_page", "615550000000002", null], ["instagram", "none/615550000000002", "No Instagram account is tied to KnowItBall Cuts"],
      ["facebook_page", "615550000000003", "You can look at The old KnowItBall page, but not post there"], ["instagram", "none/615550000000003", "No Instagram account is tied to The old KnowItBall page"],
      ["facebook_page", "615550000000004", null], ["instagram", "none/615550000000004", "The Instagram account tied to Sunday League Stories is a personal one, and Instagram only lets other apps post to professional ones"],
    ]);
    expect(pickPage(l)).toMatchObject({ name: "KnowItBall", handle: "@knowitballuk", url: "https://www.facebook.com/knowitballuk", followers: 12_400, can: { post: true, numbers: true, comments: true }, endsAt: null });
    expect(pickInsta(l)).toMatchObject({ name: "knowitball", handle: "@knowitball", url: "https://www.instagram.com/knowitball/", followers: 31_200, endsAt: null });
  });
  it("what is kept is the login of the one Page, which has no end. The person's own login is forgotten", async () => {
    s = await stage(); const l = await s.signIn(meta), a = pickPage(l), b = pickInsta(l), t = s.meta.tokens as Any; expect(a.login).toEqual({ token: expect.stringMatching(/^EAA/), page: PAGE, since: expect.any(Number) }); expect(b.login).toMatchObject({ token: a.login.token, page: PAGE }); expect(t[a.login.token as string]).toMatchObject({ kind: "page", page: PAGE, endsAt: null });
    const people = Object.entries<Any>(t).filter(([, x]) => x.kind === "user").map(([k]) => k); expect(people.length).toBe(2); for (const k of people) expect(JSON.stringify(l)).not.toContain(k); expect(JSON.stringify(l.map((f) => ({ ...f, login: null })))).not.toMatch(/EAA/); for (const f of l) if (f.externalId.startsWith("none/")) expect(f.login).toEqual({});
  });
  it("asks for exactly what it needs, and also for what somebody said no to before", async () => {
    s = await stage(); const u = new URL(await meta.start(s.joining(meta))); expect(u.pathname).toMatch(/www\.facebook\.com\/v27\.0\/dialog\/oauth$/); expect(Object.fromEntries(u.searchParams)).toEqual({ client_id: expect.stringMatching(/^\d+$/), redirect_uri: expect.stringMatching(/\/connect\/meta\/back$/), response_type: "code", auth_type: "rerequest", state: "signed.state-1", scope: "pages_show_list,pages_read_engagement,pages_manage_posts,pages_read_user_content,pages_manage_engagement,read_insights,instagram_basic,instagram_content_publish,instagram_manage_comments,instagram_manage_insights,business_management" });
  });
  it("when somebody joins a Page, there is nothing about Instagram accounts that aren't there", async () => { s = await stage(); const l = await s.signIn(meta, {}, { platform: "facebook_page" }); expect(l.filter((f) => f.externalId.startsWith("none/"))).toEqual([]); expect(l.length).toBe(5); });
  it("only the Pages that were ticked", async () => { s = await stage(); const l = await s.signIn(meta, { pages: `${PAGE},615550000000004` }); expect(l.filter((f) => f.platform === "facebook_page").map((f) => f.externalId)).toEqual([PAGE, "615550000000004"]); });
  it("somebody who may post and look, but not run the Page, can join it", async () => { s = await stage(); const l = await s.signIn(meta, { who: "one" }); expect(keyed(l)).toEqual([["facebook_page", PAGE, null], ["instagram", INSTA, null]]); });
  it("a permission that was left out: those accounts can't be picked, and it says which one", async () => {
    s = await stage(); s.how.meta = { untick: ["pages_manage_posts"] }; let l = await s.signIn(meta); expect(pickPage(l).stop).toBe("Facebook left out what the hub needs: to create and manage content on your Page. Connect it again, and leave everything switched on there."); expect(pickInsta(l).stop).toBeFalsy();
    s.how.meta = { untick: ["instagram_content_publish", "instagram_manage_insights"] }; l = await s.signIn(meta); expect(pickPage(l).stop).toBeFalsy(); expect(pickInsta(l).stop).toMatch(/to upload media and create posts for the Instagram account and access insights for the Instagram account\./);
    s.how.meta = { untick: ["instagram_basic"] }; l = await s.signIn(meta); expect(pickInsta(l)).toBeUndefined(); expect(l.find((f) => f.externalId === `none/${PAGE}`)!.stop).toMatch(/to access the profile and posts of the Instagram account/);
    s.how.meta = { untick: ["business_management"] }; l = await s.signIn(meta); expect(l.map((f) => f.externalId)).not.toContain("615550000000002"); expect(pickPage(l).stop).toBeFalsy();
  });
  const wrong: [string, () => Promise<unknown>, RegExp][] = [
    ["nobody's Page", () => s.signIn(meta, { who: "none" }), /didn't show the hub any Page/],
    ["the list of Pages left out", () => { s.how.meta = { untick: ["pages_show_list"] }; return s.signIn(meta); }, /left out what the hub needs: to show a list of the Pages you manage/],
    ["a wrong app key", () => s.signIn(meta, {}, { app: { appId: "1112223334445", appSecret: "wrong" } }), /doesn't know the hub's app/],
    ["half an app key", () => s.signIn(meta, {}, { app: { appId: "1112223334445" } }), /only half there/],
  ];
  for (const [what, act, says] of wrong) it(`${what}: a sentence, and nothing joined`, async () => { s = await stage(); await expect(act()).rejects.toThrow(says); });
  it("a code that was used already, or that is too old", async () => { s = await stage(); const { j, q } = await s.visit(meta); await meta.back(j, q); await expect(meta.back(j, q)).rejects.toThrow(/used already, or took too long/); const again = await s.visit(meta); s.w.clock.now += 11 * MIN; await expect(meta.back(again.j, again.q)).rejects.toThrow(/took too long/); });
  it("saying no there", async () => { s = await stage(); const { q } = await s.visit(meta, { answer: "no" }); expect(meta.sorry!(q.get("error")!, q)).toBe("You said no at Facebook, so nothing was connected."); });
});

const shaFile = (id: string) => shaOf(s.bucket.kept.get(s.w.in((c) => c.t.files.get(id)!.key))!.bytes);
const platformOf = (t: T.Target) => s.w.in((c) => c.t.accounts.get(t.accountId)!.platform) as On;
const words = (on: On, kind: Kind, p: ReturnType<Stage["post"]>) => sentText(on, kind, p.t().words).text;
describe("a post that goes out on Instagram", () => {
  it("a Reel: ready before its time, where nobody can see it, with everything on it, and out exactly at its time", async () => {
    const a = await begin("instagram"), p = s.post({ accounts: [a] }); await s.to(AT - 41 * MIN); expect(s.meta.boxes).toEqual({}); await s.to(AT - 30 * MIN); const [b] = Object.values<Any>(s.meta.boxes); expect(Object.keys(s.meta.boxes).length).toBe(1); expect(went()).toEqual([]);
    expect(b).toMatchObject({ kind: "REELS", caption: "Why Arsenal can't defend corners\n\nWatch the near post.\n\n#football #arsenal", feed: true, trial: null, ai: false, thumb: null, sha: [shaFile(p.ver.files[0]!)], cover: p.cover!.sha }); expect(p.t()).toMatchObject({ state: "ready", error: null }); await s.to(AT - 1); expect(went()).toEqual([]);
    await s.to(AT + 2 * MIN); expect(went()).toMatchObject([{ on: "instagram", account: INSTA, kind: "reel", at: AT, text: words("instagram", "short", p) }]); const x = went()[0]!; expect(p.t()).toMatchObject({ state: "done", externalId: x.id, link: `https://www.instagram.com/reel/${s.meta.media[x.id].short}/`, doneAt: AT, error: null, step: null }); expect(p.get().state).toBe("done"); expect(s.told()).toEqual([]);
  });
  it("its options: not in the feed, made with AI, a moment of the video as the cover", async () => { const a = await begin("instagram"), p = s.post({ accounts: [a], cover: false, options: { shareToFeed: false, ai: true, coverAt: 2.5 } }); await s.to(AT + MIN); expect(went()).toMatchObject([{ at: AT, feed: false, ai: true, thumb: 2500, cover: null, trial: null }]); expect(p.t().state).toBe("done"); });
  it("a trial Reel, that only strangers see", async () => { const a = await begin("instagram"); s.post({ accounts: [a], options: { trial: true } }); await s.to(AT + MIN); expect(went()).toMatchObject([{ at: AT, trial: "MANUAL" }]); });
  it("one picture", async () => { const a = await begin("instagram"), p = s.post({ accounts: [a], kind: "static" }); await s.to(AT + MIN); expect(went()).toMatchObject([{ kind: "picture", at: AT, text: words("instagram", "static", p), sha: [shaFile(p.ver.files[0]!)] }]); expect(p.t().link).toMatch(/^https:\/\/www\.instagram\.com\/p\//); expect(p.t()).toMatchObject({ state: "done", externalId: went()[0]!.id }); });
  it("ten pictures, in their order", async () => { const a = await begin("instagram"), p = s.post({ accounts: [a], kind: "static", pictures: 10, options: { ai: true } }); await s.to(AT + MIN); expect(p.ver.files.length).toBe(10); expect(went()).toMatchObject([{ kind: "carousel", at: AT, ai: true, sha: p.ver.files.map(shaFile) }]); expect(Object.values<Any>(s.meta.boxes).length).toBe(11); expect(p.t().state).toBe("done"); });
  it("right now", async () => { const a = await begin("instagram"), p = s.post({ accounts: [a], when: { now: true } }), from = s.w.clock.now; await s.to(from + 5 * MIN); expect(went().length).toBe(1); expect(went()[0]!.at - from).toBeLessThan(MIN); expect(p.t()).toMatchObject({ state: "done", doneAt: went()[0]!.at }); });
});
describe("a post that goes out on a Facebook Page", () => {
  it("a Reel: up before its time, where nobody can see it, and out at its time", async () => {
    const a = await begin("facebook_page"), p = s.post({ accounts: [a], options: { ai: true } }); await s.to(AT - 41 * MIN); expect(made()).toEqual([]); await s.to(AT - 1); expect(made()).toMatchObject([{ reel: true, up: true, asked: null, publicAt: null, sha: shaFile(p.ver.files[0]!), cover: p.cover!.sha }]); expect(went()).toEqual([]); expect(p.t()).toMatchObject({ state: "ready", error: null });
    await s.to(AT + 2 * MIN); const [x] = went(); expect(went()).toMatchObject([{ on: "facebook", account: PAGE, kind: "reel", at: AT, text: words("facebook_page", "short", p), cover: p.cover!.sha }]); expect(s.meta.videos[x!.id].ai).toBe(true); expect(p.t()).toMatchObject({ state: "done", externalId: x!.id, link: `https://www.facebook.com/reel/${x!.id}/`, doneAt: AT, error: null, step: null }); expect(s.told()).toEqual([]);
  });
  it("a longer video: in pieces, with its title, and its cover once it is out", async () => {
    const a = await begin("facebook_page"); s.how.meta = { piece: 100_000 }; const p = s.post({ accounts: [a], kind: "long", title: "How PSG press, explained", file: { size: 850_000, seconds: 540, width: 1920, height: 1080 } }); await s.to(AT - 1); expect(made()).toMatchObject([{ reel: false, up: false, publicAt: null }]); expect(went()).toEqual([]); await s.to(AT + 5 * MIN); const [x] = went();
    expect(went()).toMatchObject([{ kind: "video", title: p.t().words.title, text: words("facebook_page", "long", p), sha: [shaFile(p.ver.files[0]!)], cover: p.cover!.sha }]); expect(x!.at - AT).toBeLessThan(MIN); expect(p.t()).toMatchObject({ state: "done", externalId: x!.id, link: `https://www.facebook.com/knowitballuk/videos/${x!.id}/` });
  });
  it("one picture, and several in their order: a hidden post first, shown at its time", async () => {
    for (const n of [1, 7]) { const a = await begin("facebook_page"), p = s.post({ accounts: [a], kind: "static", pictures: n }); await s.to(AT - 1); expect(made()).toMatchObject([{ publicAt: null, text: words("facebook_page", "static", p) }]); expect(went()).toEqual([]); await s.to(AT + 3 * MIN); const [x] = went(); expect(went()).toMatchObject([{ kind: "photos", at: AT, text: words("facebook_page", "static", p), sha: p.ver.files.map(shaFile) }]); expect(p.t()).toMatchObject({ state: "done", externalId: x!.id, link: `https://www.facebook.com/${x!.id}`, doneAt: AT }); expect(s.told()).toEqual([]); }
  });
  it("right now", async () => { for (const kind of ["short", "long", "static"] as Kind[]) { const a = await begin("facebook_page"), p = s.post({ accounts: [a], kind, when: { now: true } }), from = s.w.clock.now; await s.to(from + 5 * MIN); expect(went().length, kind).toBe(1); expect(went()[0]!.at - from, kind).toBeLessThan(2 * MIN); expect(p.t(), kind).toMatchObject({ state: "done", externalId: went()[0]!.id }); } });
});

/* ------------------------------------------------------------ everything that can break */
const HOWS: Trouble["how"][] = ["dies before", "dies after", "cut before", "cut after", "500"];
type Made = ReturnType<Stage["post"]>;
interface Scene { on: On; kind: Kind; name: string; how?: Any; /** Gets it going, up to the moment the trouble may start. */ set(a: T.Account): Promise<Made>; until: number; check(p: Made, how: string): void }
/** Exactly one is out, not before its time, with the files and words that were approved. Nothing is left behind that anybody could stumble over. */
const once = (at: number | null, late = 0) => (p: Made, how: string) => {
  const [x, ...more] = went(), t = p.t(), on = platformOf(t), kind = p.get().kind; expect(more, how).toEqual([]); expect(x, `${how}: ${t.state} ${t.error}`).toBeTruthy(); const from = at ?? s.w.db.all<{ at: number }>("SELECT at FROM posts WHERE id=?", p.id)[0]!.at; expect(x!.at - from, how).toBeGreaterThanOrEqual(0); expect(x!.at - from, how).toBeLessThanOrEqual(late);
  expect(t, how).toMatchObject({ state: "done", externalId: x!.id, error: null, step: null, link: expect.stringMatching(/^https:\/\/www\.(instagram|facebook)\.com\//) }); expect(x!.sha, how).toEqual(p.ver.files.map(shaFile)); expect(x!.text, how).toBe(words(on, kind, p)); expect(s.told(), how).toEqual([]); if (kind !== "static") expect(x!.cover, how).toBe(p.cover?.sha ?? null);
  if (on === "facebook_page") expect(made().map((v) => v.id), how).toEqual([x!.id]);
};
const nothing = (p: Made, how: string) => { expect(went(), how).toEqual([]); expect(made(), how).toEqual([]); expect(p.t(), how).toMatchObject({ step: null }); expect(s.told(), how).toEqual([]); };
const LATE = 4 * MIN, soon = { when: { now: true } } as const, small = { piece: 100_000 }, longFile = { size: 450_000, seconds: 540, width: 1920, height: 1080 };
const move = (p: Made, time: string, day = "2026-12-28") => s.w.as(harry, "post.move", { id: p.id, day, time }), again = (p: Made) => { if (p.get().state === "draft") s.w.as(harry, "post.approve", { id: p.id }); };
const each = (on: On, kind: Kind, o: Any = {}): Scene[] => {
  const post = (a: T.Account, x: Any = {}) => s.post({ accounts: [a], kind, ...o, ...x }), how = kind === "long" ? small : {}, base = { on, kind, how }, before = async (a: T.Account, x: Any = {}) => { const p = post(a, x); await s.to(AT - 8 * MIN); return p; };
  return [
    { ...base, name: "at its time", set: async (a) => post(a), until: AT + 20 * MIN, check: once(AT, LATE) },
    { ...base, name: "right now", set: async (a) => post(a, soon), until: AT - 2 * HOUR, check: once(null, 8 * MIN) },
    { ...base, name: "moved to a later time", set: async (a) => { const p = await before(a); move(p, "19:30"); return p; }, until: AT + 2 * HOUR, check: once(AT + 90 * MIN, LATE) },
    { ...base, name: "moved to in one minute", set: async (a) => { const p = await before(a); move(p, "17:53"); return p; }, until: AT + 2 * HOUR, check: once(AT - 7 * MIN, LATE) },
    { ...base, name: "moved to another day", set: async (a) => { const p = await before(a); move(p, "12:00", "2026-12-31"); return p; }, until: AT + 4 * DAY, check: once(Date.parse("2026-12-31T12:00:00Z"), LATE) },
    { ...base, name: "other words", set: async (a) => { const p = await before(a); s.w.as(harry, "post.words", { targetId: p.t().id, words: { caption: "New words, éè 🙂." } }); again(p); return p; }, until: AT + 20 * MIN, check: (p, how2) => { once(AT, LATE)(p, how2); expect(went()[0]!.text, how2).toContain("New words, éè 🙂."); } },
    { ...base, name: "another version", set: async (a) => { const p = await before(a), ver = kind === "static" ? s.pictures(p.v.id, (o as { pictures?: number }).pictures) : s.version(p.v.id, kind === "long" ? { ...longFile, size: 250_000 } : { size: 200_000 }); s.w.as(harry, "post.version", { id: p.id, versionId: ver.id }); again(p); p.ver = ver; return p; }, until: AT + 20 * MIN, check: once(AT, LATE) },
    ...(kind === "static" ? [] : [{ ...base, name: "another cover", set: async (a: T.Account) => { const p = await before(a); p.cover = s.picture(p.v.id); again(p); return p; }, until: AT + 20 * MIN, check: once(AT, LATE) }]),
    { ...base, name: "cancelled", set: async (a) => { const p = await before(a); s.w.as(helper, "post.cancel", { id: p.id }); return p; }, until: AT + DAY, check: (p, how2) => { nothing(p, how2); expect(p.t().state).toBe("cancelled"); } },
    { ...base, name: "the yes taken back, and never given again", set: async (a) => { const p = await before(a); s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }); return p; }, until: AT + DAY, check: (p, how2) => { expect(went(), how2).toEqual([]); expect(p.get().state, how2).toBe("draft"); expect(made().filter((x) => x.publicAt != null), how2).toEqual([]); } },
  ];
};
const SCENES = [...each("instagram", "short"), ...each("instagram", "static", { pictures: 3 }), ...each("instagram", "static").slice(0, 2), ...each("facebook_page", "short"), ...each("facebook_page", "long", { file: longFile }), ...each("facebook_page", "static", { pictures: 3 }), ...each("facebook_page", "static").slice(0, 2)];
/** SWEEP=full tries every kind of trouble at every request. Otherwise every request gets one, and each scene starts with another kind. */
const FULL = process.env.SWEEP === "full";
describe("the hub dies, the line drops or Meta hiccups at any request, and it still goes out once", () => {
  SCENES.forEach((x, nth) => it(`${x.on === "instagram" ? "Instagram" : "a Page"}, ${x.kind}: ${x.name}`, async () => {
    const go = async () => { const a = await begin(x.on); s.how.meta = { ...x.how }; return x.set(a); }; let p = await go(), from = s.sent; await s.to(x.until); const n = s.sent - from; x.check(p, "without trouble");
    for (const how of HOWS) for (let k = 1; k <= n; k++) { if (!FULL && (k + nth) % HOWS.length !== HOWS.indexOf(how)) continue; p = await go(); s.trouble({ at: k, how }); await s.to(x.until); const what = `${how} request ${k} of ${n}`; expect(s.struck, what).toBe(true); x.check(p, what); expect(s.leaks(), what).toEqual([]); expect(s.meta.oops, what).toEqual([]); }
  }, 300_000));
});
