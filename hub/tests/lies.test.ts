/**
 * A platform that is wrong about what it has. The post is out, and for a while YouTube, Instagram or Facebook says that it isn't, that there is no such thing, or that it
 * broke. The answer to the one request that counts came or got lost, and asked once more the platform says no. A hub that believes all that takes away what is public and
 * puts it up again. So what has to hold, whatever they say: it is out once, nobody takes it away, and when nobody can tell, a person is asked to look.
 */
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { google } from "../worker/connect/google";
import { meta } from "../worker/connect/meta";
import type { Kind } from "../shared/lists";
import { harry } from "./world";
import { AT, closeStage, DAY, HOUR, MIN, SEC, stage, type Stage } from "./stage";

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
let s: Stage; afterAll(closeStage); afterEach(() => { expect(s.leaks()).toEqual([]); expect(s.strayed()).toEqual([]); expect((s.meta ?? s.google).oops).toEqual([]); });
const IDS = { youtube: "UCpretendKnowItBall00001", instagram: "17841450000000001", facebook_page: "615550000000001" };
interface Way { on: keyof typeof IDS; kind: Kind; now?: boolean; how?: Any; /** Only a request to this address counts as the one that puts it out. */ by?: RegExp }
const WAYS: Record<string, Way> = {
  "YouTube, with its own timer": { on: "youtube", kind: "short" }, "YouTube, by the hub": { on: "youtube", kind: "long", now: true }, "an Instagram Reel": { on: "instagram", kind: "short" }, "a picture on Instagram": { on: "instagram", kind: "static" },
  "a Reel on a Page": { on: "facebook_page", kind: "short" }, "a long video on a Page": { on: "facebook_page", kind: "long" }, "pictures on a Page": { on: "facebook_page", kind: "static" }, "pictures on a Page that doesn't show hidden posts": { on: "facebook_page", kind: "static", how: { noShow: true }, by: /\/feed$/ },
};
interface Lie { /** What it says instead. */ says: "not yet" | "gone" | "bad"; minutes: number; /** The answer to the request that put it out got lost. */ lost: boolean; /** What a second request for the same one gets. */ again?: "no" | "gone" }
const LIES: Lie[] = (["not yet", "gone", "bad"] as const).flatMap((says) => [1, 4, 12, 40].flatMap((minutes) => [false, true].flatMap((lost) => ([undefined, "no", "gone"] as const).map((again) => ({ says, minutes, lost, again })))));
const isAsk = (url: string, i: RequestInit = {}) => { const p = new URL(url).pathname, f = i.body instanceof URLSearchParams ? i.body : null; return i.method === "PUT" ? /\/youtube\/v3\/videos$/.test(p) && /"privacyStatus":"public"/.test(String(i.body)) : i.method === "POST" && (/\/media_publish$/.test(p) || f?.get("upload_phase") === "finish" || f?.get("is_published") === "true" || (/\/feed$/.test(p) && !!f && f.get("published") !== "false")); };

/** The post is on its way, and once it is out the platform lies. */
async function lying(way: Way, x: Lie) {
  s = await stage(); const yt = way.on === "youtube", a = await s.join(yt ? google : meta, {}, {}, (l) => l.find((f) => f.platform === way.on && f.externalId === IDS[way.on])!), from = way.now ? s.w.clock.now : AT;
  const lie = yt ? { denies: x.minutes * MIN, ...(x.says === "not yet" ? {} : { wrong: x.says === "bad" ? "failed" : "gone" }) } : { laggy: x.minutes * MIN, hides: x.minutes * MIN, ...(x.says === "not yet" ? {} : { wrong: x.says }) }, how = { ...way.how, ...lie, ...(x.again ? { again: x.again } : {}) };
  s.how[yt ? "google" : "meta"] = way.now ? how : { ...way.how }; const p = s.post({ accounts: [a], kind: way.kind, ...(way.now ? { when: { now: true } } : {}), ...(way.kind === "long" ? { title: "Arsenal's corners, explained" } : {}) }); if (!way.now) { await s.to(AT - 1); s.how[yt ? "google" : "meta"] = how; }
  const real = s.e.fetch, asks: number[] = []; s.e.fetch = async (u, i, n) => { const r = await real(u, i, n); if (isAsk(u, i) && (!way.by || way.by.test(new URL(u).pathname))) { asks.push(s.w.clock.now - from); if (x.lost && asks.length === 1) throw new TypeError("fetch failed"); } return r; };
  return { a, p, from, asks };
}
const went = (way: Way) => ((way.on === "youtube" ? s.google : s.meta).went as Any[]).filter((g) => g.to !== "private"), taken = (way: Way) => (way.on === "youtube" ? s.google.deleted.map((d: Any) => d.id) : s.meta.deleted) as string[];
/** The numbers are read in the middle of it, and three hours later the dust has settled. */
async function lied(way: Way, x: Lie) {
  const { a, p, from, asks } = await lying(way, x); await s.to(from + 2 * MIN); s.w.as(harry, "account.sync", { id: a.id }); await s.to(from + 5 * MIN, true); const found = s.w.in((c) => c.t.published.where("source='found' AND at>=?", from - HOUR)).length; await s.to(from + 3 * HOUR);
  return { a, p, from, asks, found, went: () => went(way), taken: () => taken(way) };
}
/** SWEEP=full tries all 72 lies on each. Otherwise every fifth, and each way starts with another one. */
const FULL = process.env.SWEEP === "full";
describe(`it is out, and the platform says something else, ${FULL ? "every way there is" : "a good mix"}`, () => {
  Object.entries(WAYS).forEach(([name, way], n) => it(name, async () => {
    for (const [i, x] of LIES.entries()) {
      if (!FULL && i % 5 !== n % 5) continue; const r = await lied(way, x), { p } = r, t = p.t(), what = `"${x.says}" for ${x.minutes} minutes, ${x.lost ? "the answer lost" : "answered"}${x.again ? `, and "${x.again}" when asked again` : ""}: ${t.state} ${t.error ?? ""} ${JSON.stringify(r.asks.map((ms) => Math.round(ms / SEC)))}`, out = r.went();
      expect(out.length, what).toBe(1); const id = (out[0]!.id ?? out[0]!.videoId) as string, there = () => expect(r.taken(), what).not.toContain(id); there(); expect(r.found, `${what}: the numbers took it for somebody else's`).toBe(0);
      const done = () => { const u = p.t(); expect(u.state, what).toBe("done"); if (u.externalId) expect(u.externalId, what).toBe(id); expect(r.went().length, what).toBe(1); there(); expect(s.w.in((c) => c.t.published.where("accountId=? AND at>=?", r.a.id, r.from - HOUR)).length, what).toBe(1); };
      // Up to a quarter of an hour nobody hears anything. Only when YouTube or Facebook says that it can't use the video, people should know that soon.
      if (x.minutes < 15 && !(x.says === "bad" && way.on !== "instagram" && way.kind !== "static")) { expect(s.told(), what).toEqual([]); done(); continue; }
      if (t.state === "done") { expect(s.told(), what).toEqual([]); done(); continue; }
      expect(t, what).toMatchObject({ state: "failed", error: expect.stringMatching(/ It may have gone out anyway, so look on \w+ before you try again\.$/) }); expect(s.told().length, what).toBe(1); expect(t.error!.match(/ook on /g)!.length, what).toBe(1);
      // Somebody looks and tries again, or the hub sees it itself when it reads the numbers.
      if (i % 2) { s.w.as(harry, "post.retry", { targetId: t.id }); await s.to(s.w.clock.now + HOUR); } else { s.w.as(harry, "account.sync", { id: r.a.id }); await s.to(s.w.clock.now + 5 * MIN, true); } done(); expect(s.told().length, what).toBe(1);
    }
  }, 300_000));
});

/**
 * One story first and another one later. "Not out yet" for a quarter of an hour, then "that can't be done again", then "there is no such thing": a hub that believed the
 * last one sent a Reel out a second time. YouTube's own timer counts as the first time it was asked.
 */
describe(`it is out, and the platform changes its story, ${FULL ? "every way there is" : "a good mix"}`, () => {
  const SAYS = ["not yet", "gone", "bad"] as const, STORIES = SAYS.flatMap((says) => SAYS.filter((x) => x !== says).flatMap((then) => ([3, 12, 16, "asked again"] as const).flatMap((turns) => ([undefined, "no", "gone"] as const).map((again) => ({ says, then, turns, again })))));
  Object.entries(WAYS).forEach(([name, way], n) => it(name, async () => {
    for (const [i, x] of STORIES.entries()) {
      if (!FULL && i % 24 !== (n * 5) % 24) continue; const lost = i % 2 > 0, yt = way.on === "youtube", { a, p, from, asks } = await lying(way, { says: x.says, minutes: 40, lost, again: x.again });
      if (typeof x.turns === "number") await s.to(from + x.turns * MIN); else for (let t = from; t < from + 40 * MIN && asks.length < (yt && !way.now ? 1 : 2); t += 20 * SEC) await s.to(t); s.how[yt ? "google" : "meta"].wrong = x.then === "not yet" ? undefined : yt && x.then === "bad" ? "failed" : x.then;
      await s.to(from + 3 * HOUR); const what = `${i}: "${x.says}", then "${x.then}" ${typeof x.turns === "number" ? `after ${x.turns} minutes` : "when asked again"}, ${lost ? "the answer lost" : "answered"}${x.again ? `, and "${x.again}" when asked again` : ""}: ${p.t().state} ${p.t().error ?? ""} ${JSON.stringify(asks.map((ms) => Math.round(ms / SEC)))}`, id = (went(way)[0]?.id ?? went(way)[0]?.videoId) as string;
      const once = () => { expect(went(way).length, what).toBe(1); expect(taken(way), what).not.toContain(id); }; once();
      if (p.t().state !== "done") { expect(p.t(), what).toMatchObject({ state: "failed", error: expect.stringMatching(/ so look on \w+ before you try again\.$/) }); s.w.as(harry, "post.retry", { targetId: p.t().id }); await s.to(s.w.clock.now + HOUR); once(); }
      expect(p.t(), what).toMatchObject({ state: "done", error: null }); expect(s.told().length, what).toBeLessThanOrEqual(1); expect(s.w.in((c) => c.t.published.where("accountId=? AND at>=?", a.id, from - HOUR)).length, what).toBe(1);
    }
  }, 300_000));
});

/** People who don't look, but press something the moment they are told, while the platform still says the same. And a Page that works on a video for forty minutes, puts it out, and only then denies it. */
const PRESS = ["again", "another version", "cancel"] as const;
describe(`it is out, the platform says something else, and somebody presses a button right away, ${FULL ? "every way there is" : "a good mix"}`, () => {
  const ALL: Record<string, Way> = { ...WAYS, "a long video on a Page that works on it for forty minutes": { on: "facebook_page", kind: "long", how: { processing: 40 * MIN } }, "a Reel on a Page that works on it for forty minutes": { on: "facebook_page", kind: "short", how: { processing: 40 * MIN } } };
  const HERE = PRESS.flatMap((press) => LIES.filter((x) => x.minutes === 4 || x.minutes === 12).map((x) => ({ ...x, press })));
  Object.entries(ALL).forEach(([name, way], n) => it(name, async () => {
    for (const [i, x] of HERE.entries()) {
      if (!FULL && i % 7 !== n % 7) continue; const what = () => `${i}: "${x.says}" for ${x.minutes} minutes, ${x.lost ? "the answer lost" : "answered"}${x.again ? `, and "${x.again}" when asked again` : ""}, then "${x.press}": ${p.t().state} ${p.t().error ?? ""} ${JSON.stringify(s.told().map((e) => e.text))}`;
      const { a, p, from } = await lying(way, x); let pressed = 0;
      // Every half minute while something can happen, and in big steps afterwards.
      for (let t = from; t < from + 4 * HOUR; t += t < from + 25 * MIN + ((way.how?.processing as number) ?? 0) ? 30 * SEC : 20 * MIN) {
        await s.to(t); if (p.t().state !== "failed" || pressed > 5) continue; pressed++; expect(p.t().error, what()).toMatch(/ so look on \w+ before you try again\.$/);
        if (x.press === "cancel") { s.w.as(harry, "post.cancel", { id: p.id }); await s.to(t + 2 * HOUR); break; }
        if (x.press === "another version" && pressed === 1) { const v = way.kind === "static" ? s.pictures(p.v.id, 1) : s.version(p.v.id, { size: way.kind === "long" ? 180_000 : 80_000, seconds: p.ver.seconds ?? undefined, ...(way.kind === "long" ? { width: 1920, height: 1080 } : {}) }); s.w.as(harry, "post.version", { id: p.id, versionId: v.id }); }
        if (p.t().state === "failed") s.w.as(harry, "post.retry", { targetId: p.t().id, seen: p.get().print });
      }
      const out = went(way), id = (out[0]?.id ?? out[0]?.videoId) as string; expect(out.length, what()).toBe(1); expect(taken(way), what()).not.toContain(id);
      // What is cancelled is made private again on YouTube. Instagram and Facebook don't let the hub do that, so there it stays out. People hear about both, and nothing else is ever said than that somebody should look.
      const back = x.press === "cancel" && way.on === "youtube" && p.t().state === "cancelled"; if (back) expect(s.google.videos[id].status.privacyStatus, what()).toBe("private"); else { expect(p.t(), what()).toMatchObject({ state: "done", step: null }); if (p.t().externalId) expect(p.t().externalId, what()).toBe(id); expect(s.w.in((c) => c.t.published.where("accountId=? AND at>=?", a.id, from - HOUR)).length, what()).toBe(1); }
      const texts = s.told().map((e) => e.text); if (x.press === "cancel" && texts.length) expect(texts.at(-1), what()).toMatch(back ? /The hub made it private again\.$/ : /it had already gone out/); for (const y of texts) expect(y, what()).toMatch(x.press === "cancel" ? / so look on |it had already gone out|made it private again/ : / so look on /);
    }
  }, 300_000));
});

/** What was put on the account by hand is found when the numbers are read. The hub's own must never be taken for that: then it thinks somebody posted the video already, and stops. */
describe("what the numbers make of the hub's own", () => {
  const PAGE: On[] = [["facebook_page", "short"], ["facebook_page", "long"], ["facebook_page", "static"]], ALL: On[] = [["youtube", "short"], ["instagram", "short"], ["instagram", "static"], ...PAGE]; type On = readonly [Way["on"], Kind];
  const begin = async (on: Way["on"]) => { s = await stage(); return s.join(on === "youtube" ? google : meta, {}, {}, (l) => l.find((f) => f.platform === on && f.externalId === IDS[on])!); };
  const read = async (id: string) => { s.w.as(harry, "account.sync", { id }); await s.to(s.w.clock.now + 3 * MIN, true); }, newer = (id: string, than = AT - HOUR) => s.w.in((c) => c.t.published.where("accountId=? AND at>=?", id, than));
  /** What the hub has up there for this post. */
  const mine = (on: Way["on"], p: ReturnType<Stage["post"]>): Any => { const x = p.t().step as Any; return on === "youtube" ? s.google.videos[x.id] : x.id ? s.meta.videos[x.id] : s.meta.posts[x.post]; };
  /** Facebook's lists of videos, without a word about whether they are out. Meta's documents don't promise that word. */
  const mum = () => { const real = s.e.fetch; s.e.fetch = async (u, i, n) => { const r = await real(u, i, n), b = Buffer.from(await r.arrayBuffer()), t = b.toString("utf8"); return new Response(t.includes('\\"publishing_phase\\"') ? t.replaceAll('\\"status\\":{', '\\"was\\":{') : b, { status: r.status, headers: r.headers }); }; };

  it("an upload that waits for its time isn't a post, also when the platform lists it", async () => {
    for (const [on, kind] of ALL) for (const how of ["", "mum"]) { const a = await begin(on), what = `${on} ${kind} ${how}`, p = s.post({ accounts: [a], kind }); if (how) mum(); await s.to(AT - 6 * MIN); await read(a.id); expect(newer(a.id), what).toEqual([]);
      if (on !== "instagram") expect(mine(on, p), `${what}: nothing was waiting there`).toMatchObject({ publicAt: null });
      await s.to(AT + 10 * MIN); expect(p.t(), what).toMatchObject({ state: "done", error: null }); await read(a.id); expect(newer(a.id), what).toMatchObject([{ source: "hub", targetId: p.t().id }]); }
  }, 120_000);
  it("one the hub gave up on, and that a person puts out there: then it is done, and nothing is sent", async () => {
    for (const [on, kind] of [["youtube", "long"], ["facebook_page", "static"]] as const) { const a = await begin(on), p = s.post({ accounts: [a], kind, ...(on === "youtube" ? { options: { visibility: "unlisted" as const } } : {}) }); await s.to(AT - 5 * MIN); s.w.clock.now = AT + 4 * HOUR; await s.to(AT + 5 * HOUR); expect(p.t(), on).toMatchObject({ state: "failed", error: expect.stringMatching(/more than 3 hours late/) });
      const now = s.w.clock.now, v = mine(on, p); expect(v, on).toMatchObject({ publicAt: null }); v.publicAt = now; if (on === "youtube") { v.status.privacyStatus = "public"; v.snippet.publishedAt = now; }
      const asked: string[] = [], real = s.e.fetch; s.e.fetch = (u, i, n) => { if (isAsk(u, i)) asked.push(u); return real(u, i, n); }; await read(a.id); expect(p.t(), on).toMatchObject({ state: "done", externalId: v.id, error: null }); expect(asked, on).toEqual([]); expect(newer(a.id), on).toMatchObject([{ source: "hub", externalId: v.id, targetId: p.t().id }]); expect(s.told().length, on).toBe(1); await s.to(now + DAY); expect(on === "youtube" ? s.google.deleted : s.meta.deleted, on).toEqual([]); }
  });
  it("its own post, while it still looks for its number: that isn't somebody else's", async () => {
    // Instagram's answer got lost, and the numbers see the post before the hub does.
    const a = await begin("instagram"), p = s.post({ accounts: [a] }); await s.to(AT - 1); s.how.meta = { laggy: 4 * MIN }; const real = s.e.fetch; let lost = false; s.e.fetch = async (u, i, n) => { const r = await real(u, i, n); if (isAsk(u, i) && !lost) { lost = true; throw new TypeError("fetch failed"); } return r; };
    await s.to(AT + 25 * SEC); expect(p.t().state).toBe("checking"); s.w.as(harry, "account.sync", { id: a.id }); await s.to(AT + 35 * SEC, true); expect(s.w.in((c) => c.t.accounts.get(a.id))!.syncedAt).toBeGreaterThan(AT); expect(newer(a.id)).toEqual([]); await s.to(AT + 10 * MIN); expect(p.t()).toMatchObject({ state: "done", externalId: s.meta.went[0].id }); expect(newer(a.id).length).toBe(1);
  });
});
