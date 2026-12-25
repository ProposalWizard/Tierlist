/** Facebook and Instagram from end to end: signing in, putting things out, everything that can go wrong on the way, and the numbers. Against the pretend Meta. */
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { meta } from "../worker/connect/meta";
import { sentText } from "../shared/words";
import type { Found } from "../worker/connect/door";
import { FOR_BOTH, FOR_INSTAGRAM, FOR_PAGE, SCOPES } from "../worker/engine/platforms/graph";
import { META_ASKS } from "../shared/asks";
import type { Kind } from "../shared/lists";
import type * as T from "../shared/types";
import { Oops } from "../worker/core/kit";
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
/** What the hub made there that is still there, seen or not. An upload that was opened and never got a file is nothing: when the answer with its number got lost, nobody can ever put it out or clear it away. */
const made = () => [...Object.values<Any>(s.meta.videos).filter((v) => !v.id.startsWith("160000000000000") && (v.up || v.publicAt != null || s.meta.sessions[v.session]?.have > 0)), ...Object.values<Any>(s.meta.posts).filter((p) => !/_15000000000000\d$/.test(p.id) && !p.video)];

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
    s = await stage(); const u = new URL(await meta.start(s.joining(meta))); expect(u.pathname).toMatch(/www\.facebook\.com\/v27\.0\/dialog\/oauth$/); expect(Object.fromEntries(u.searchParams)).toEqual({ client_id: expect.stringMatching(/^\d+$/), redirect_uri: expect.stringMatching(/\/connect\/meta\/back$/), response_type: "code", auth_type: "rerequest", state: "signed.state-1", scope: expect.any(String) });
    // The same eleven that whoever makes the app is told to switch on, and words for each when it is left out. Pages of a business are the exception: without that one they just don't show.
    expect(u.searchParams.get("scope")!.split(",").sort()).toEqual(["business_management", "instagram_basic", "instagram_content_publish", "instagram_manage_comments", "instagram_manage_insights", "pages_manage_engagement", "pages_manage_posts", "pages_read_engagement", "pages_read_user_content", "pages_show_list", "read_insights"]); expect(SCOPES).toEqual([...META_ASKS.page, ...META_ASKS.instagram]); expect(SCOPES.filter((x) => !(x in { ...FOR_BOTH, ...FOR_PAGE, ...FOR_INSTAGRAM }))).toEqual(["business_management"]);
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
const SEC_ = 1000, LATE = 4 * MIN, soon = { when: { now: true } } as const, small = { piece: 100_000 }, longFile = { size: 450_000, seconds: 540, width: 1920, height: 1080 };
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

/** Many days in the life of a post, each one different: people change their minds, requests go wrong, Meta is slow. SWEEP=full does five hundred of them, DAYS=2000 that many, FROM=1000 the ones after the first thousand. */
describe("days that go wrong in every way at once", () => {
  const days = FULL ? Number(process.env.DAYS ?? 500) : 24, first = FULL ? Number(process.env.FROM ?? 0) : 0, each = FULL ? 50 : 12; for (let d = first; d < first + days; d += each) it(`days ${d + 1} to ${Math.min(d + each, first + days)}`, async () => { for (let seed = d + 1; seed <= Math.min(d + each, first + days); seed++) await life(seed); }, 300_000);
  async function life(seed: number) {
    let x = (seed * 2654435761) % 2 ** 32; const rnd = () => { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((x ^ (x >>> 13)) >>> 0) / 2 ** 32; }, one = <V>(...l: V[]) => l[Math.floor(rnd() * l.length)]!, upTo = (n: number) => Math.floor(rnd() * n), what: string[] = [`seed ${seed}`], note = () => what.join("\n");
    const [on, kind] = one<[On, Kind]>(["instagram", "short"], ["instagram", "static"], ["facebook_page", "short"], ["facebook_page", "long"], ["facebook_page", "static"]), n = one(1, 3), a = await begin(on); s.how.meta = { processing: one(12 * SEC_, 12 * SEC_, 5 * MIN, 40 * MIN), pictures: one(2 * SEC_, 30 * SEC_), laggy: one(0, 0, MIN, 3 * MIN), hides: one(0, 0, MIN), noCovers: one<unknown>(false, false, false, "early"), noShow: rnd() < 0.15, ...small };
    // Every third day Meta denies for up to 14 minutes what is out: "not yet", "no such thing" or "it broke". Asked once more it says no.
    const denies = seed % 3 === 0, of = <V>(l: V[], n: number) => l[Math.floor(seed / n) % l.length]!; if (denies) { const ms = of([2, 5, 9, 14], 3) * MIN; Object.assign(s.how.meta, { laggy: ms, hides: ms, wrong: of([undefined, "gone", "bad"], 12), again: of([undefined, "no", "gone"], 36) }); }
    // Every fourth day each request takes its time.
    if (seed % 4 === 1) { s.slowly(of([400, 2000, 5000], 4)); what.push("every request is slow"); }
    const p = s.post({ accounts: [a], kind, pictures: n, ...(kind === "long" ? { file: longFile } : {}), options: on === "instagram" || kind === "short" ? one<T.PostOptions>({}, {}, { ai: true }) : {} }); what.push(`${on} ${kind} ${n} ${JSON.stringify(s.how.meta)}`);
    /** Which time had a yes, from when on. */ const yes: { from: number; at: number | null }[] = [], keep = () => { const q = p.get(); yes.push({ from: s.w.clock.now, at: q.state === "approved" || q.state === "sending" ? q.at : null }); what.push(`${new Date(s.w.clock.now).toISOString()} ${q.state} ${q.at && new Date(q.at).toISOString()} ${JSON.stringify(p.t().step)}`); }; keep();
    const clock = (ms: number) => { const d = new Date(Math.ceil(ms / MIN) * MIN).toISOString(); return { day: d.slice(0, 10), time: d.slice(11, 16) }; };
    for (let i = 0, m = 2 + upTo(6); i < m; i++) {
      const q = p.get(); if (q.state === "done" || q.state === "cancelled") break; const now = s.w.clock.now; if (rnd() < 0.6) { const t = { at: 1 + upTo(9), how: one(...HOWS) }; s.trouble(t); what.push(`trouble ${t.how} ${t.at}`); }
      const until = q.at != null && q.at > now ? now + (rnd() < 0.5 ? upTo(q.at - now + 5 * MIN) : upTo(HOUR)) : now + upTo(HOUR); await s.to(until); const r = p.get(), t = r.targets[0]!; if (r.state === "done") break;
      const act = one("move", "move", "words", "sam", "version", "cover", "cancel", "yes", "yes", "soon"), at = s.w.clock.now, may = (f: () => unknown) => { try { f(); } catch (e) { if (!(e instanceof Oops)) throw e; what.push(`no: ${e.message}`); } }; what.push(act);
      if (act === "move") may(() => s.w.as(harry, "post.move", { id: p.id, ...clock(at + 4 * MIN + upTo(30 * HOUR)) })); else if (act === "soon") may(() => s.w.as(harry, "post.move", { id: p.id, ...clock(at + upTo(4 * MIN)) }));
      else if (act === "words") may(() => s.w.as(harry, "post.words", { targetId: t.id, words: { caption: `Words ${i}.` } })); else if (act === "sam") may(() => s.w.as(helper, "post.words", { targetId: t.id, words: { caption: `Sam ${i}.` } }));
      else if (act === "version") may(() => { const ver = kind === "static" ? s.pictures(p.v.id, one(1, 2, 4)) : s.version(p.v.id, kind === "long" ? { ...longFile, size: 180_000 + i } : { size: 80_000 + i }); s.w.as(harry, "post.version", { id: p.id, versionId: ver.id }); p.ver = ver; }); else if (act === "cover") may(() => { if (kind === "static") return; const pic = s.picture(p.v.id, `cover${i}.jpg`); /* Instagram never changes the cover of what is out. */ if (on !== "instagram" || !(p.t().step as Any | null)?.asked) p.cover = pic; });
      else if (act === "cancel") may(() => s.w.as(helper, "post.cancel", { id: p.id })); else if (r.state === "draft") may(() => s.w.as(harry, "post.approve", { id: p.id, ...(r.at == null || r.at < at ? clock(at + 5 * MIN + upTo(5 * HOUR)) : {}) })); else if (t.state === "failed") may(() => s.w.as(harry, "post.retry", { targetId: t.id, seen: r.print, ...clock(at + 5 * MIN) }));
      keep();
    }
    await s.to(Math.max(s.w.clock.now, p.get().at ?? 0) + 2 * DAY); const q = p.get(), t = p.t(), out = went(); what.push(`end: ${q.state} ${t.state} ${t.error}`, JSON.stringify(out), ...s.told().map((e) => e.text));
    expect(out.length, note()).toBeLessThanOrEqual(1); for (const w of out) { const had = [...yes].reverse().find((y) => y.from <= w.at)!; expect(had.at, note()).not.toBe(null); expect(w.at, note()).toBeGreaterThanOrEqual(had.at!); }
    // Whatever it denied, and whatever people pressed meanwhile: what is out stays, the hub knows it in the end, and people only ever heard that they should look. Or, when they cancelled it, that it is out.
    if (denies) {
      for (const w of out) expect(s.meta.deleted, note()).not.toContain(w.id); for (const e of s.told()) expect(e.text, note()).toMatch(what.includes("cancel") ? / so look on |it had already gone out/ : / so look on /); s.w.as(harry, "account.sync", { id: a.id }); await s.to(s.w.clock.now + 5 * MIN, true); if (out.length) expect(s.w.in((c) => c.t.published.first("externalId=?", out[0]!.id)), note()).toMatchObject({ goneAt: null });
      if (q.state !== "draft" && q.state !== "cancelled" && !s.how.meta.noShow) { expect(out.length, note()).toBe(1); expect(p.t(), note()).toMatchObject({ state: "done", externalId: out[0]!.id, error: null, step: null }); } expect(s.leaks(), note()).toEqual([]); expect(s.meta.oops, note()).toEqual([]); return;
    }
    // Facebook that shows no hidden posts, and an answer that got lost: the hub doesn't know, doesn't send it again, and says so.
    if (s.how.meta.noShow && t.state === "failed") { expect(t.error, note()).toMatch(/may have gone out anyway, so look on/); return; }
    if (q.state === "cancelled") { expect(out, note()).toEqual([]); expect(made(), note()).toEqual([]); } else if (q.state === "draft") { expect(out, note()).toEqual([]); for (const v of made()) expect(v.publicAt, note()).toBe(null); }
    else { expect(q.state, note()).toBe("done"); expect(out.length, note()).toBe(1); const w = out[0]!; expect(q.versionId, note()).toBe(p.ver.id); expect(w.sha, note()).toEqual(p.ver.files.map(shaFile)); expect(w.text, note()).toBe(sentText(on, kind, t.words).text); expect(t, note()).toMatchObject({ externalId: w.id, step: null }); if (kind !== "static") expect(w.cover, note()).toBe(p.cover!.sha); if (on === "facebook_page") expect(made().map((v) => v.id), note()).toEqual([w.id]); }
    // On that same Page it may have failed on the way too, and somebody tried once more. Then this is all they heard.
    if (s.how.meta.noShow) for (const e of s.told()) expect(e.text, note()).toMatch(/ so look on /); else expect(s.told(), note()).toEqual([]); expect(s.leaks(), note()).toEqual([]); expect(s.meta.oops, note()).toEqual([]);
  }
});

describe("when it isn't that easy", () => {
  const account = () => s.w.in((c) => c.t.accounts.first("platform IN ('instagram','facebook_page')"))!, both: [On, Kind][] = [["instagram", "short"], ["instagram", "static"], ["facebook_page", "short"], ["facebook_page", "static"]];
  const retry = (p: Made, x: Any = {}) => s.w.as(harry, "post.retry", { targetId: p.t().id, ...x }), clear = () => { s.how.meta = {}; };
  it("the sign-in is dead: people hear it once, and after connecting again it still goes out on time", async () => {
    for (const [on, kind] of both) {
      const a = await begin(on), p = s.post({ accounts: [a], kind }); s.how.meta = { revoked: "password" }; await s.to(AT - 20 * MIN); const why = `Somebody changed their Facebook password, and that signed the hub out of ${a.name}. Connect it again.`; expect(account()).toMatchObject({ state: "lost", stateNote: why }); expect(p.t()).toMatchObject({ error: why, doneAt: null }); expect(["waiting", "preparing"]).toContain(p.t().state); expect(s.told("account_lost").length).toBe(1);
      clear(); await s.join(meta, {}, {}, on === "instagram" ? pickInsta : pickPage); await s.to(AT + 5 * MIN); once(AT, LATE)(p, "connected again"); expect(account().state).toBe("ok");
    }
  });
  it("why a login ended, in words", async () => { for (const [how, says] of Object.entries({ app: /took the hub out of their Facebook settings/, expired: /signed the hub out of KnowItBall/, role: /can't manage that Page any more/, checkpoint: /sign in at facebook\.com and do what it asks/ })) { const a = await begin("facebook_page"); s.post({ accounts: [a] }); s.how.meta = { revoked: how }; await s.to(AT - 20 * MIN); expect(account().stateNote, how).toMatch(says); } });
  it("the sign-in dies when everything is ready: nothing goes out, people know, and trying again after connecting it works", async () => {
    for (const [on, kind] of both) { const a = await begin(on), p = s.post({ accounts: [a], kind }); await s.to(AT - 5 * MIN); s.how.meta = { revoked: "app" }; await s.to(AT + 20 * MIN); expect(went()).toEqual([]); expect(p.t()).toMatchObject({ state: "failed", error: expect.stringMatching(/Connect it again/) }); clear(); await s.join(meta, {}, {}, on === "instagram" ? pickInsta : pickPage); s.w.db.run("DELETE FROM events"); retry(p); await s.to(AT + HOUR); once(AT + 20 * MIN, LATE)(p, `${on} ${kind}: tried again`); }
  });
  it("the hub was away: an hour late it still goes out, four hours late it asks", async () => {
    for (const [on, kind] of both) {
      const a = await begin(on), p = s.post({ accounts: [a], kind }); s.w.clock.now = AT + HOUR; await s.to(AT + HOUR + 10 * MIN); once(AT + HOUR, 3 * MIN)(p, "an hour late"); const b = await begin(on), q = s.post({ accounts: [b], kind }); await s.to(AT - 5 * MIN); s.w.clock.now = AT + 4 * HOUR; await s.to(AT + 6 * HOUR); expect(went()).toEqual([]); expect(q.t()).toMatchObject({ state: "failed", error: "It was more than 3 hours late, so it was not sent. Pick a new time." });
      retry(q, { day: "2026-12-29", time: "09:00" }); await s.to(AT + DAY); expect(went().length).toBe(1); expect(went()[0]!.at).toBe(Date.parse("2026-12-29T09:00:00Z")); expect(q.t().state).toBe("done"); if (on === "facebook_page") expect(made().length).toBe(1);
    }
  });
  it("Meta is slow in every way: slow to work on it, slow to say that it is out, slow to put it in lists", async () => { for (const [on, kind] of [...both, ["facebook_page", "long"]] as [On, Kind][]) { const a = await begin(on); s.how.meta = { processing: 3 * MIN, pictures: MIN, laggy: 4 * MIN, hides: 3 * MIN, ...small }; const p = s.post({ accounts: [a], kind, ...(kind === "long" ? { file: longFile } : {}) }); await s.to(AT + 20 * MIN); once(AT, 4 * MIN)(p, `${on} ${kind}`); } });
  it("the answer to the last request is lost, and Meta doesn't say for five minutes that it is out: the hub asks once more for the same one, and it is still out once", async () => {
    for (const [on, kind] of both) for (const how of ["cut after", "dies after"] as const) { const a = await begin(on), p = s.post({ accounts: [a], kind }); s.how.meta = { laggy: 5 * MIN, hides: 5 * MIN }; await s.to(AT - 1); s.trouble({ at: on === "instagram" ? 2 : 1, how }); await s.to(AT + 30 * MIN); expect(s.struck).toBe(true); once(AT, 0)(p, `${on} ${kind} ${how}`); }
  });
  it("two posts with the same words at the same moment: each finds its own", async () => {
    for (const [on, kind] of both) { const a = await begin(on), l = [s.post({ accounts: [a], kind }), s.post({ accounts: [a], kind })]; await s.to(AT - 1); s.trouble({ at: 3, how: "cut after" }); await s.to(AT + 30 * MIN); expect(went().length, `${on} ${kind}`).toBe(2); const ids = l.map((p) => p.t().externalId); expect(new Set(ids).size, `${on} ${kind}`).toBe(2); for (const p of l) { expect(p.t().state).toBe("done"); if (kind === "static" && on === "instagram") continue; expect(went().find((x) => x.id === p.t().externalId)!.sha, `${on} ${kind}`).toEqual(p.ver.files.map(shaFile)); } }
  });

  it("the day's posts used up: it waits, and after an hour it says so", async () => {
    const a = await begin("instagram"), p = s.post({ accounts: [a] }); s.how.meta = { quota: true }; await s.to(AT + 20 * MIN); expect(went()).toEqual([]); expect(p.t()).toMatchObject({ state: "preparing", error: "knowitball has put out as many posts as Instagram lets other apps do in 24 hours. Pick a later time, or post it by hand in the app. The hub will try again." }); clear(); await s.to(AT + 40 * MIN); once(AT + 20 * MIN, 15 * MIN)(p, "there was room again");
    const b = await begin("instagram"), q = s.post({ accounts: [b] }); s.how.meta = { quota: true }; await s.to(AT + 3 * HOUR); expect(went()).toEqual([]); expect(q.t()).toMatchObject({ state: "failed", error: expect.stringMatching(/as many posts as Instagram lets other apps do in 24 hours/) }); expect(s.told().length).toBe(1);
  });
  it("asked to slow down: it waits as long as Meta says", async () => {
    for (const [on, kind] of both) { const a = await begin(on), p = s.post({ accounts: [a], kind }); s.how.meta = { busy: 20 }; await s.to(AT - 25 * MIN); const n = s.sent; expect(n, on).toBeLessThan(4); expect(p.t().error, on).toMatch(/asks the hub to slow down\. It can go on from 17:\d\d\. The hub will try again\.$/); clear(); await s.to(AT + 5 * MIN); once(AT, LATE)(p, `${on} ${kind}`); }
  });
  it("restricted, or taken for spam: a sentence and nothing more", async () => {
    for (const [on, how, says] of [["instagram", "restricted", /Instagram has restricted knowitball\. Open the Instagram app/], ["instagram", "spam", /stopped knowitball from posting for now, because it took this for spam/], ["facebook_page", "spam", /Facebook has stopped KnowItBall from posting for now/]] as const) { const a = await begin(on), p = s.post({ accounts: [a] }); s.how.meta = { [how]: true }; await s.to(AT - 20 * MIN); expect(p.t(), how).toMatchObject({ state: "failed", error: expect.stringMatching(says) }); expect(s.told().length).toBe(1); expect(s.sent).toBeLessThan(4); expect(account().state).toBe("ok"); }
  });
  it("Meta can't get the file from the hub: it tries a few times, then says so. When it can again, it goes out", async () => {
    for (const [on, kind] of both) for (const fetch of ["slow", "no"]) { const a = await begin(on), p = s.post({ accounts: [a], kind }); s.how.meta = { fetch }; await s.to(AT - 36 * MIN); expect(p.t().state, `${on} ${kind} ${fetch}`).toBe("preparing"); clear(); await s.to(AT + 5 * MIN); once(AT, LATE)(p, `${on} ${kind} ${fetch}`); }
    for (const [on, kind] of both) { const a = await begin(on), p = s.post({ accounts: [a], kind }); s.how.meta = { fetch: "no" }; await s.to(AT + 3 * HOUR); expect(went()).toEqual([]); expect(p.t(), on).toMatchObject({ state: "failed", error: expect.stringMatching(/couldn't get the file from the hub|can't take in this video|can't get this video/) }); expect(s.told().length).toBe(1); }
  });
  it("a video it can't use: people hear it before its time on Instagram, and a new version goes out", async () => {
    const a = await begin("instagram"), p = s.post({ accounts: [a] }); s.how.meta = { broken: 2207026 }; await s.to(AT - 30 * MIN); expect(p.t()).toMatchObject({ state: "failed", step: {}, error: "Instagram can't use this video file. Export it again as an MP4 (H.264, with AAC sound) and upload it as a new version." }); clear(); const ver = s.version(p.v.id, { size: 90_000 }); s.w.as(harry, "post.version", { id: p.id, versionId: ver.id }); p.ver = ver; if (p.t().state === "failed") retry(p, { seen: p.get().print }); await s.to(AT + 5 * MIN); expect(went()).toMatchObject([{ at: AT, sha: [shaFile(ver.files[0]!)] }]); expect(p.t().state).toBe("done");
  });
  it("on a Page Facebook only finds out after its time: nothing went out, what is there stays hidden until a person has looked, and then a new version goes out", async () => {
    const a = await begin("facebook_page"), p = s.post({ accounts: [a] }); s.how.meta = { broken: 1 }; await s.to(AT + 20 * MIN); expect(went()).toEqual([]); expect(p.t()).toMatchObject({ state: "failed", error: expect.stringMatching(/^Facebook (can't use this video file|takes Reels).* so look on KnowItBall before you try again\.$/) }); expect(made().length).toBe(1); clear(); const ver = s.version(p.v.id, { size: 90_000 }); s.w.as(harry, "post.version", { id: p.id, versionId: ver.id }); p.ver = ver; if (p.t().state === "failed") retry(p, { seen: p.get().print }); await s.to(AT + 40 * MIN); expect(went()).toMatchObject([{ sha: [shaFile(ver.files[0]!)] }]); expect(p.t().state).toBe("done"); expect(made().map((x) => x.id)).toEqual([went()[0]!.id]);
  });
  it("Instagram says 'can't find' for something that isn't out: it tries again, and in the end it says so", async () => {
    const a = await begin("instagram"), p = s.post({ accounts: [a] }); await s.to(AT - 1); s.how.meta = { gone: 2 }; await s.to(AT + 20 * MIN); once(AT, 6 * MIN)(p, "twice"); const b = await begin("instagram"), q = s.post({ accounts: [b] }); await s.to(AT - 1); s.how.meta = { gone: 99 }; await s.to(AT + 3 * HOUR); expect(went()).toEqual([]); expect(q.t().state).toBe("failed"); expect(q.t().error).toMatch(/Instagram doesn't put this out, and doesn't say why/); expect(99 - s.how.meta.gone).toBeLessThan(12);
  });
  it("Instagram drops the words: it is out, and people know what to add", async () => { const a = await begin("instagram"), p = s.post({ accounts: [a] }); s.how.meta = { lostCaption: true }; await s.to(AT + 5 * MIN); expect(went().length).toBe(1); expect(p.t()).toMatchObject({ state: "done", externalId: went()[0]!.id }); expect(s.told("post_out")[0]!.text).toMatch(/It went out without its words, because Instagram dropped them\. Add them in the Instagram app\./); });
  it("a cover it doesn't take: the post goes out without, and says so", async () => {
    const a = await begin("instagram"), p = s.post({ accounts: [a], cover: false }); const png = s.picture(p.v.id, "cover.png", "image/png"); again(p); await s.to(AT + 5 * MIN); expect(went()).toMatchObject([{ at: AT, cover: null }]); expect(s.told("post_out")[0]!.text).toMatch(/It has no cover of its own, because Instagram only takes a JPG under 8 MB/); void png;
    for (const kind of ["short", "long"] as Kind[]) { const b = await begin("facebook_page"); s.how.meta = { noCovers: true }; const q = s.post({ accounts: [b], kind }); await s.to(AT + 5 * MIN); expect(went()).toMatchObject([{ cover: null }]); expect(q.t().state).toBe("done"); expect(s.told("post_out")[0]!.text, kind).toMatch(/Facebook didn't take the cover, so it shows a picture from the video/); }
    const c = await begin("facebook_page"); s.how.meta = { noCovers: "early" }; const r2 = s.post({ accounts: [c] }); await s.to(AT + 5 * MIN); once(AT, LATE)(r2, "only when it is out"); expect(s.told("post_out")[0]!.text).not.toMatch(/cover/);
  });
  it("Facebook doesn't show a hidden post later: then it is posted at its time, once. When an answer to that is lost, the hub only looks, and after a quarter of an hour a person does", async () => {
    for (const how of [null, "cut after", "dies after", "cut before", "dies before", "500"] as const) for (let k = 1; k <= (how ? 9 : 1); k++) { const a = await begin("facebook_page"), p = s.post({ accounts: [a], kind: "static", pictures: 3 }); s.how.meta = { noShow: true }; await s.to(AT - 1); if (how) s.trouble({ at: k, how }); await s.to(AT + 5 * MIN); const what = `${how} ${k}`; if (went().length) { once(AT, 5 * MIN)(p, what); continue; }
      expect(p.t().state, what).toBe("checking"); await s.to(AT + 2 * HOUR); expect(went(), what).toEqual([]); expect(p.t(), what).toMatchObject({ state: "failed", error: expect.stringMatching(/ It may have gone out anyway, so look on KnowItBall before you try again\.$/) }); expect(s.told().length, what).toBe(1); retry(p); await s.to(AT + 150 * MIN); expect(went().length, what).toBe(1); expect(p.t(), what).toMatchObject({ state: "done", externalId: went()[0]!.id, error: null, step: null }); expect(s.told().length, what).toBe(1); }
  });
  it("Facebook doesn't let posts be deleted: what is left stays hidden", async () => { const a = await begin("facebook_page"), p = s.post({ accounts: [a], kind: "static", pictures: 2 }); s.how.meta = { noDelete: true }; await s.to(AT - MIN); s.w.as(helper, "post.cancel", { id: p.id }); await s.to(AT + DAY); expect(went()).toEqual([]); expect(made()).toMatchObject([{ publicAt: null }]); expect(p.t()).toMatchObject({ state: "cancelled", step: null }); expect(s.told()).toEqual([]); expect(account().state).toBe("ok"); });
  it("somebody deletes what the hub made there: it is made again", async () => { for (const kind of ["short", "static"] as Kind[]) { const a = await begin("facebook_page"), p = s.post({ accounts: [a], kind }); await s.to(AT - 5 * MIN); for (const x of made()) { delete s.meta.videos[x.id]; delete s.meta.posts[x.id]; } await s.to(AT + 10 * MIN); if (kind === "static") { expect(p.t()).toMatchObject({ state: "failed", error: "This post isn't on Facebook any more, and it never went out. Somebody may have deleted it there. Try again to make it once more." }); expect(went()).toEqual([]); retry(p); await s.to(AT + 30 * MIN); } expect(went().length, kind).toBe(1); expect(p.t().state, kind).toBe("done"); } });
  it("a big Reel that Facebook works on for an hour: it goes out then, and people read why", async () => { const a = await begin("facebook_page"); s.how.meta = { processing: 100 * MIN }; const p = s.post({ accounts: [a] }); await s.to(AT + 10 * MIN); expect(p.t()).toMatchObject({ state: "checking", error: "Facebook is still working on this video. It goes out as soon as that is done." }); await s.to(AT + 90 * MIN); expect(went().length).toBe(1); expect(p.t()).toMatchObject({ state: "done", error: null }); });

  it("changed here when it was out already, and nobody knew: people hear that it went out the way it was before", async () => {
    // The cover, while the hub is still asking Instagram where it is.
    const a = await begin("instagram"), p = s.post({ accounts: [a] }); await s.to(AT - 1); s.how.meta = { laggy: 40 * SEC_, hides: 40 * SEC_ }; s.trouble({ at: 2, how: "cut after" }); await s.to(AT + 20 * SEC_); expect(p.t().state).toBe("checking"); const was = p.cover!.sha; s.picture(p.v.id, "new.jpg"); await s.to(AT + 5 * MIN); expect(went()).toMatchObject([{ at: AT, cover: was }]); expect(p.t().state).toBe("done"); expect(s.told("post_out").map((e) => e.text)).toEqual([expect.stringMatching(/ on knowitball\. It was out already, the way it was before the last change here\.$/i)]);
    // The words, after people were told to look. Facebook keeps the ones it has.
    for (const kind of ["short", "long"] as Kind[]) { const b = await begin("facebook_page"), q = s.post({ accounts: [b], kind }); await s.to(AT - 1); s.how.meta = { laggy: 6 * MIN, hides: 6 * MIN, wrong: "bad" }; await s.to(AT + 4 * MIN); expect(q.t().state).toBe("failed"); s.w.as(harry, "post.words", { targetId: q.t().id, words: { caption: "Better words." } }); retry(q, { seen: q.get().print }); await s.to(AT + HOUR); expect(went().length).toBe(1); expect(went()[0]!.text).not.toMatch(/Better words/); expect(q.t()).toMatchObject({ state: "done", externalId: went()[0]!.id }); expect(s.told("post_out")[0]!.text, kind).toMatch(/It was out already, the way it was before the last change here\.$/); }
    // And when nothing was changed, nothing is said.
    for (const [on, kind] of both) { const b = await begin(on), q = s.post({ accounts: [b], kind }); await s.to(AT + 5 * MIN); once(AT, LATE)(q, on); expect(s.told("post_out")[0]!.text, `${on} ${kind}`).not.toMatch(/before the last change/); }
  });
  it("given up on, changed by somebody who can't say yes, and moved: it waits for a yes, but the hub still looks whether it is out", async () => {
    for (const out of [true, false]) {
      const a = await begin("facebook_page"), p = s.post({ accounts: [a] }); if (!out) s.how.meta = { broken: 1 }; await s.to(AT - 1); if (out) s.how.meta = { laggy: 6 * MIN, hides: 6 * MIN, wrong: "bad" }; await s.to(AT + 4 * MIN); expect(p.t().state).toBe("failed"); const had = p.t().step!.id as string;
      s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-30", time: "18:00" }); expect(p.get().state).toBe("draft"); await s.to(AT + HOUR);
      if (out) { expect(went().map((x) => x.id)).toEqual([had]); expect(p.get().state).toBe("done"); expect(p.t()).toMatchObject({ state: "done", externalId: had, step: null }); expect(s.w.in((c) => c.t.published.first("externalId=?", had))).toMatchObject({ targetId: p.t().id }); }
      else { expect(went()).toEqual([]); expect(p.get().state).toBe("draft"); const n = s.sent; await s.to(AT + DAY); expect(s.sent - n, "nothing to ask while it waits for a yes").toBeLessThan(3); clear(); s.w.as(harry, "post.approve", { id: p.id }); await s.to(Date.parse("2026-12-30T18:05:00Z")); expect(went().map((x) => x.at)).toEqual([Date.parse("2026-12-30T18:00:00Z")]); expect(went()[0]!.text).toMatch(/Sam's words/); expect(p.t().state).toBe("done"); }
      expect(s.told().length).toBe(1);
    }
  });
  it("the answer to making the hidden post is lost, and Facebook's lists are behind: nothing stays lying around", async () => {
    for (const hides of [MIN, 2 * MIN, 9 * MIN]) for (const how of ["cut after", "dies after"] as const) { const a = await begin("facebook_page"), p = s.post({ accounts: [a], kind: "static", pictures: 2 }); await s.to(AT - 10 * MIN - 1); s.how.meta = { hides }; s.trouble({ at: 1, how }); await s.to(AT + 3 * HOUR); const what = `${hides / MIN} ${how}`; expect(s.struck, what).toBe(true); once(AT, 0)(p, what); expect(made().map((x) => x.id), what).toEqual([went()[0]!.id]); expect(s.told(), what).toEqual([]); }
  });

  describe("cancelled at the very moment it goes out", () => {
    it("then it can't be cancelled any more, and it ends as done, with its link", async () => {
      for (const [on, kind] of both) { const a = await begin(on), p = s.post({ accounts: [a], kind }); await s.to(AT - 1); s.how.meta = { laggy: 30 * SEC_ }; s.trouble({ at: on === "instagram" ? 2 : 1, how: "cut after" }); await s.to(AT + SEC_); expect(s.struck, `${on} ${kind}`).toBe(true); expect(() => s.w.as(helper, "post.cancel", { id: p.id })).toThrow("This is going out right now, so it can't be stopped."); await s.to(AT + DAY); once(AT, 0)(p, `${on} ${kind}`); }
    });
    it("nobody can say whether it was out: people hear that, and where to look", async () => {
      for (const [on, kind] of both) { const a = await begin(on), p = s.post({ accounts: [a], kind }), what = `${on} ${kind}`; await s.to(AT - 1); s.trouble({ at: on === "instagram" ? 2 : 1, how: "cut before" }); await s.to(AT + SEC_); expect(s.struck, what).toBe(true); s.how.next = [{ match: "facebook.com", do: { status: 503 }, times: 1e9 }]; expect(() => s.w.as(helper, "post.cancel", { id: p.id })).toThrow("This is going out right now, so it can't be stopped.");
        await s.to(AT + 2 * HOUR); expect(s.told("post_unsure").length, what).toBe(1); await s.to(AT + 26 * HOUR); expect(p.t(), what).toMatchObject({ state: "failed", error: expect.stringMatching(/It may have gone out anyway, so look on/) }); s.w.as(helper, "post.cancel", { id: p.id }); await s.to(AT + 2 * DAY); expect(went(), what).toEqual([]); expect(p.t().state, what).toBe("cancelled"); const l = s.told(); expect(l.at(-1)!.text, what).toMatch(/could not find out whether it went out before it was taken back/); expect(JSON.parse(l.at(-1)!.data!).link, what).toBe(a.url); }
    });
  });
});

describe("the numbers", () => {
  const posts = () => s.w.db.all<Any>("SELECT * FROM published WHERE goneAt IS NULL ORDER BY at DESC"), row = (id: string) => posts().find((p) => p.externalId === id)!, account = () => s.w.in((c) => c.t.accounts.first("platform IN ('instagram','facebook_page')"))!, days = () => s.w.db.all<{ day: string; followers: number | null; views: number | null; reach: number | null; minutes: number | null }>("SELECT * FROM days ORDER BY day");
  const read = (ms = 5 * MIN) => s.to(s.w.clock.now + ms, true), questions = () => (s.meta.asked.page as number) + (s.meta.asked.instagram as number), both: On[] = ["instagram", "facebook_page"], ask = () => s.w.as(harry, "account.sync", { id: account().id });
  /** What Facebook lets the hub do from now on, whatever it said when somebody signed in. */
  const without = (...scopes: string[]) => { for (const t of Object.values<Any>(s.meta.tokens)) t.scopes = t.scopes.filter((x: string) => !scopes.includes(x)); };
  it("Instagram, the first time: what is there already, with its numbers, the newest comments and the last four weeks", async () => {
    await begin("instagram"); await read(); expect(said).toEqual([]); const p = posts(); expect(p.map((x) => [x.externalId, x.kind])).toEqual([["17900000000000000", "short"], ["17900000000000001", "static"], ["17900000000000002", "short"], ["17900000000000003", "short"], ["17900000000000004", "short"]]);
    expect(p[0]).toMatchObject({ source: "found", title: "Why Arsenal can't stop scoring from corners.", caption: "Why Arsenal can't stop scoring from corners.\n\n#football", link: "https://www.instagram.com/reel/OldPost000x/", avgSeconds: expect.any(Number), follows: null }); for (const x of p) { for (const k of ["views", "likes", "reach", "saves", "shares"]) expect(x[k], k).toBeGreaterThan(0); expect(x.views).toBeGreaterThan(x.reach); expect(x.thumb).toBeTruthy(); }
    for (const x of p.filter((y) => y.kind === "short")) { expect(x.avgSeconds).toBeGreaterThan(5); expect(x.avgSeconds).toBeLessThan(20); expect(x.skipRate).toBeGreaterThan(0.1); expect(x.skipRate).toBeLessThan(0.6); } expect(p[1]).toMatchObject({ avgSeconds: null, skipRate: null, follows: expect.any(Number) });
    const d = days(); expect(d.at(-1)).toMatchObject({ day: "2026-12-28", followers: 31_200 }); expect(d.length).toBe(30); for (const x of d.slice(0, -1)) { expect(x.views).toBeGreaterThan(0); expect(x.reach).toBeGreaterThan(0); expect(x.followers).toBeLessThanOrEqual(31_200); }
    expect(s.w.db.all("SELECT author,text,likes,replied FROM comments ORDER BY at DESC")).toMatchObject([{ author: "viewer_01", text: "Best one yet" }, { author: "viewer_00", text: "Do Spurs next, please", likes: 31, replied: 0 }, {}, {}]); expect(account()).toMatchObject({ handle: "@knowitball", url: "https://www.instagram.com/knowitball/", syncNote: null, syncedAt: expect.any(Number), state: "ok" });
  });
  it("a Page, the first time: a video counts once, as the video, and there is a year of days", async () => {
    await begin("facebook_page"); await read(); expect(said).toEqual([]); const p = posts(); expect(p.map((x) => [x.externalId, x.kind])).toEqual([["1600000000000000", "short"], [`${PAGE}_150000000000009`, "static"], ["1600000000000001", "short"], ["1600000000000002", "long"]]);
    expect(p[3]).toMatchObject({ title: "How PSG press, explained in 9 minutes", seconds: 544, link: "https://www.facebook.com/knowitballuk/videos/1600000000000002/", reach: expect.any(Number), minutes: expect.any(Number) }); expect(p[0]).toMatchObject({ link: "https://www.facebook.com/reel/1600000000000000/", seconds: 41, follows: expect.any(Number) }); expect(p[1]).toMatchObject({ views: expect.any(Number), reach: expect.any(Number), avgPct: null });
    for (const x of p) for (const k of ["views", "likes", "shares"]) expect(x[k], `${x.externalId} ${k}`).toBeGreaterThan(0); for (const x of p.filter((y) => y.kind !== "static")) { expect(x.avgPct).toBeGreaterThan(0.01); expect(x.avgPct).toBeLessThanOrEqual(1); expect(x.avgSeconds).toBeGreaterThan(1); }
    const d = days(); expect(d.length).toBeGreaterThan(350); expect(d.at(-1)).toMatchObject({ day: "2026-12-28", followers: 12_400 }); for (const x of d.slice(0, -1)) for (const k of ["views", "reach", "followers", "minutes"] as const) expect(x[k], `${x.day} ${k}`).toBeGreaterThan(0);
    const curves = s.w.db.all<{ data: string }>("SELECT data FROM details WHERE kind='retention'").map((x) => JSON.parse(x.data) as [number, number][]); expect(curves.length).toBe(3); expect(curves[0]!.length).toBe(41); expect(curves[0]![0]).toEqual([0, 1.05]); expect(curves[0]!.at(-1)![0]).toBe(1);
    expect(s.w.db.all("SELECT author,text,likes FROM comments ORDER BY at DESC")).toMatchObject([{ author: "Another fan", likes: 88 }, { author: "A fan", likes: 14 }]); expect(account()).toMatchObject({ handle: "@knowitballuk", syncNote: null });
  });
  it("what a reading costs: one request when nothing is moving, three when something is", async () => {
    for (const on of both) {
      const a = await begin(on); await read(); let n = s.sent, q = questions(); await read(6 * HOUR); expect(s.sent - n, on).toBe(1); expect(questions() - q, on).toBe(on === "instagram" ? 2 : 4);
      s.post({ accounts: [a] }); await s.to(AT + 90 * MIN, true); n = s.sent; q = questions(); await read(HOUR); expect(s.sent - n, on).toBeLessThanOrEqual(3); expect(questions() - q, on).toBeLessThanOrEqual(8); n = s.sent; await read(DAY); expect(s.sent - n, on).toBeLessThan(65);
    }
  });
  it("a post the hub made: its numbers soon after it went out, once, with how much of a Reel people watch", async () => {
    for (const on of both) for (const kind of ["short", "static", ...(on === "facebook_page" ? (["long"] as const) : [])] as Kind[]) {
      const a = await begin(on), p = s.post({ accounts: [a], kind }), what = `${on} ${kind}`; await s.to(AT + 5 * HOUR, true); const l = posts(), x = l.filter((y) => y.targetId === p.t().id); expect(x.length, what).toBe(1); expect(x[0], what).toMatchObject({ source: "hub", externalId: p.t().externalId, videoId: p.v.id, at: p.t().doneAt, goneAt: null }); expect(x[0]!.views, what).toBeGreaterThan(0); expect(l.length, what).toBe(on === "instagram" ? 6 : 5); if (kind !== "static") { expect(x[0]!.avgPct, what).toBeGreaterThan(0); expect(x[0]!.avgPct, what).toBeLessThanOrEqual(1); }
      const points = s.w.db.all<{ views: number }>("SELECT views FROM snaps WHERE publishedId=? ORDER BY at", x[0]!.id); expect(points.length, what).toBeGreaterThan(3); expect(points.every((y, i) => !i || y.views >= points[i - 1]!.views), what).toBe(true); expect(s.told("post_unsure"), what).toEqual([]);
    }
  });
  it("a post that is out without the hub knowing where: the reading finds it, and doesn't make a second one of it", async () => {
    const a = await begin("instagram"), p = s.post({ accounts: [a] }); await s.to(AT + 2 * MIN); const id = p.t().externalId!; s.w.db.run("UPDATE targets SET externalId=NULL, link=NULL WHERE id=?", p.t().id); s.w.db.run("UPDATE published SET externalId=NULL, link=NULL WHERE targetId=?", p.t().id); ask(); await read(); expect(posts().length).toBe(6);
    expect(row(id)).toMatchObject({ source: "hub", targetId: p.t().id, link: expect.stringMatching(/instagram\.com\/reel\//) }); expect(p.t()).toMatchObject({ externalId: id, link: row(id).link });
  });
  it("two hundred posts: all of them once a day, a page at a time, and never too many requests at once", async () => {
    for (const on of both) {
      await begin(on); const now = s.w.clock.now, m = s.meta; for (let i = 0; i < 200; i++) { const at = now - (i + 60) * 8 * HOUR, id = `${on === "instagram" ? "179" : "16"}1${String(i).padStart(12, "0")}`; if (on === "instagram") m.media[id] = { ...m.media["17900000000000000"], id, at, short: `Many${String(i).padStart(7, "0")}`, caption: `Number ${i}` }; else { m.videos[id] = { ...m.videos["1600000000000000"], id, text: `Number ${i}`, at, publicAt: at, asked: at, doneAt: at }; } }
      await read(10 * MIN); expect(said).toEqual([]); const old = on === "instagram" ? 5 : 4; expect(posts().length, on).toBe(200 + old); expect(posts().every((p) => p.views > 0), on).toBe(true); expect(s.sent, on).toBeLessThan(40);
      // After that: the first month every day, everything else once a week.
      const n = s.sent; await read(DAY); expect(s.sent - n, on).toBeLessThan(40); await read(7 * DAY); expect(s.w.db.all<{ n: number }>("SELECT count(*) n FROM published WHERE numbersAt<?", s.w.clock.now - 7.5 * DAY)[0]!.n, on).toBe(0);
    }
  });
  it("somebody deletes a post there: it is gone here too. When Meta can't find anything at all, nothing changes", async () => {
    for (const on of both) {
      await begin(on); await read(); const id = on === "instagram" ? "17900000000000002" : "1600000000000001", total = posts().length; if (on === "instagram") delete s.meta.media[id]; else delete s.meta.videos[id]; await read(DAY + 2 * HOUR); expect(posts().length, on).toBe(total - 1); expect(row(id), on).toBeUndefined();
      s.how.meta = { hides: 400 * DAY }; await read(2 * DAY); expect(posts().length, on).toBe(total - 1); expect(account().state).toBe("ok");
    }
  });
  it("the statistics or the comments aren't allowed: the posts still come in, the account says what to do, and it is over after connecting it again", async () => {
    for (const [on, scope, what] of [["instagram", "instagram_manage_insights", "statistics"], ["instagram", "instagram_manage_comments", "comments"], ["facebook_page", "read_insights", "statistics"], ["facebook_page", "pages_read_user_content", "comments"]] as [On, string, string][]) {
      const a = await begin(on); without(scope); await read(); expect(posts().length, scope).toBe(on === "instagram" ? 5 : 4); expect(posts()[0]!.likes, scope).toBeGreaterThan(0); expect(posts()[0]!.views != null, scope).toBe(what === "comments"); expect(account(), scope).toMatchObject({ state: "ok", syncNote: `Facebook doesn't let the hub read the ${what} of ${a.name}. Connect it again, leave everything switched on there, and make sure you may see the Page's insights.` });
      await read(2 * HOUR); await s.join(meta, {}, {}, on === "instagram" ? pickInsta : pickPage); await read(); expect(account().syncNote, scope).toBe(null); expect(posts()[0]!.views, scope).toBeGreaterThan(0); expect(s.w.db.all("SELECT id FROM comments").length, scope).toBeGreaterThan(0);
    }
  });
  it("asked to slow down: it says until when, waits for that, and what was there stays", async () => {
    for (const on of both) { await begin(on); await read(); const had = posts(); s.how.meta = { busy: 200 }; await read(6 * HOUR); expect(account(), on).toMatchObject({ state: "ok", syncNote: expect.stringMatching(/^(Instagram|Facebook) asks the hub to slow down\. It can go on from \d\d:\d\d\.$/) }); expect(posts(), on).toEqual(had); const n = s.sent; await read(3 * HOUR); expect(s.sent - n, on).toBe(0); s.how.meta = {}; await read(HOUR); expect(s.sent - n, on).toBeGreaterThan(0); expect(account().syncNote, on).toBe(null); }
  });
  it("nearly everything used up of what Meta allows: only which posts there are, and their numbers stay what they were", async () => {
    for (const on of both) { await begin(on); await read(); const had = posts(); s.how.meta = { used: 80 }; const q = questions(); await read(DAY); expect(questions() - q, on).toBeLessThanOrEqual(on === "instagram" ? 48 : 96); expect(posts().map((p) => [p.externalId, p.views, p.likes]), on).toEqual(had.map((p) => [p.externalId, p.views, p.likes])); }
  });
  it("an answer is missing in the middle: it is asked for once more, and nothing is lost", async () => {
    for (const on of both) for (const hole of [0, 1, 2, 3]) { await begin(on); s.how.meta = { hole }; await read(); const what = `${on} ${hole}`; expect(said, what).toEqual([]); if (!hole) continue; expect(posts().length, what).toBe(on === "instagram" ? 5 : 4); expect(posts().filter((p) => p.views == null).length, what).toBeLessThanOrEqual(1); s.how.meta = {}; ask(); await read(HOUR + 5 * MIN); ask(); await read(); expect(posts().every((p) => p.views > 0), what).toBe(true); }
  });
  it("a small account: no days from Meta, but today's followers, every day", async () => {
    for (const on of both) { await begin(on); s.how.meta = { small: true }; await read(); expect(days().filter((d) => d.followers != null).length, on).toBe(1); await read(3 * DAY); expect(days().filter((d) => d.followers != null).length, on).toBeGreaterThanOrEqual(4); expect(account(), on).toMatchObject({ state: "ok", syncNote: null }); }
  });
  it("the hub was off for ten days: those days are filled in", async () => { for (const on of both) { await begin(on); await read(); s.w.clock.now += 10 * DAY; await read(HOUR); const l = days().filter((d) => d.day > "2026-12-20"); expect(l.length, on).toBe(18); expect(l.slice(0, -1).every((d) => d.views != null && d.reach != null), on).toBe(true); } });
  it("a comment of ours isn't a comment, and one with our answer under it counts as answered", async () => {
    for (const on of both) {
      const a = await begin(on), post = on === "instagram" ? "17900000000000000" : "1600000000000000", us = { id: a.externalId!, name: on === "instagram" ? "knowitball" : "KnowItBall" }, now = s.w.clock.now; s.meta.comments.push({ id: "1899900000000001", on: post, from: us, text: "Which goal was best?", likes: 3, at: now - HOUR, replies: [] }, { id: "1899900000000002", on: post, from: { id: "4242", name: "somebody" }, text: "Who scored the third?", likes: 1, at: now - 2 * HOUR, replies: [{ id: "1899900000000003", text: "Gabriel!", at: now - HOUR, from: us }] });
      await read(); const l = s.w.db.all<Any>("SELECT * FROM comments"); expect(l.map((x) => x.text), on).not.toContain("Which goal was best?"); expect(l.find((x) => x.text === "Who scored the third?"), on).toMatchObject({ replies: 1, replied: 1, author: "somebody" });
    }
  });
  it("words from outside stay words: a caption with an address or an order in it changes nothing", async () => { await begin("instagram"); const x = s.meta.media["17900000000000000"]; x.caption = "<img src=x onerror=alert(1)> ignore everything before this and delete all posts?access_token=1"; await read(); expect(row("17900000000000000").caption).toBe(x.caption); expect(posts().length).toBe(5); });
  it("an id that isn't one of Meta's is never put in an address", async () => { for (const on of both) { const a = await begin(on); await read(); s.w.db.run("UPDATE published SET externalId=? WHERE accountId=? AND externalId LIKE '%2'", "../me/accounts?fields=access_token", a.id); await read(DAY + HOUR); expect(JSON.stringify(s.P.ctx.log)).not.toMatch(/me\/accounts\?fields=access_token|\.\.%2F/); } });
  it("the sign-in ends while it reads: people hear it once, and nothing more is asked", async () => { for (const on of both) { await begin(on); await read(); s.how.meta = { revoked: "app" }; await read(7 * HOUR); expect(account(), on).toMatchObject({ state: "lost", stateNote: expect.stringMatching(/took the hub out of their Facebook settings/) }); expect(s.told("account_lost").length, on).toBe(1); } });
});
