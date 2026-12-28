/**
 * TikTok and X through the posting service: the real rules, the real clock and the real adapter against the pretend service
 * (scripts/pretend/service.mjs), on a clock we move by hand. Nothing here can reach the outside: any other address is an error.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Engine } from "../worker/engine/engine";
import { afterStop, HANDLERS, nextJobAt, tick } from "../worker/engine/index";
import { cannot, numbersOf, service, theirs } from "../worker/engine/platforms/service";
import { serveMedia } from "../worker/media";
import { seal } from "../worker/lib/secret";
import { one, type Db } from "../worker/core/db";
import { targetsOf } from "../worker/core/posts";
import type { Env } from "../worker/env";
import { checkTarget } from "../shared/checks";
import type { Platform, TargetState } from "../shared/lists";
import type * as T from "../shared/types";
import type { Words } from "../shared/words";
import { harry, START, world, type World } from "./world";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR, SECRET = "a secret that only exists in this test, long enough", KEY = "sk_pretend_0123456789", AT = START + 2 * HOUR, ROBOTS = readFileSync(fileURLToPath(new URL("../web/public/robots.txt", import.meta.url).href), "utf8");
interface Ctx { still: true; base: string; save: Record<string, unknown>; how: { service?: Record<string, unknown> }; log: { method: string; path: string; q: Record<string, string>; body: Record<string, unknown> | null; key: string | null; status: number }[]; now(): number; fetch(url: string, init?: RequestInit): Promise<Response> }
interface Live { platform: string; user: string; id: string; url: string; text: string; ref: string; postId: string; media: string[]; options: Record<string, unknown> }
interface PostThere { id: string; status: string; externalId: string; platforms: { status: string }[]; deleted?: boolean; content: string }
interface AccountThere { id: string; platform: string; profileId: string; platformUserId: string; username: string; displayName: string; profileUrl: string; profilePicture: string | null; status: string; followersCount: number; tokenExpiresAt: string; xCapabilities?: { analytics: boolean }; since: number; parked?: boolean }
interface State { profiles: { id: string; name: string; externalId: string }[]; accounts: AccountThere[]; posts: PostThere[]; live: Live[]; webhooks: { id: string; url: string; secret: string; events: string[] }[]; balance: number }
const pretend = (await import(new URL("../scripts/pretend/service.mjs", import.meta.url).href)) as { hosts: Record<string, (req: Request, url: URL, ctx: Ctx) => Promise<Response>>; stateOf(ctx: Ctx): State; liveAfter(ctx: Ctx): Live[] };

/* ------------------------------------------------ a program that can die */
class Dead extends Error {}
/** `left` moments to live. A moment is one change to the database, or one call to the outside. `after`: it dies just after the last one worked. What a dead one still tries leaves no trace. */
interface Life { left: number; after: boolean; dead: boolean; seen: number }
const forever = (): Life => ({ left: Infinity, after: false, dead: false, seen: 0 });
function mortal(db: Db, l: Life): Db {
  let deep = 0; const moment = <R>(fn: () => R): R => { if (l.dead) throw new Dead(); if (deep) return fn(); l.seen++; const last = --l.left === 0; if (last && !l.after) { l.dead = true; throw new Dead(); } const r = fn(); if (last) { l.dead = true; throw new Dead(); } return r; };
  return { all: (sql, ...a) => (l.dead ? [] : db.all(sql, ...a)), each: (sql, row, ...a) => { if (!l.dead) db.each(sql, row, ...a); }, run: (sql, ...a) => (l.dead ? 0 : moment(() => db.run(sql, ...a))), tx: (fn) => moment(() => db.tx(() => { deep++; try { return fn(); } finally { deep--; } })) };
}

/* ------------------------------------------------ one profile, two accounts, one video, one pretend service */
interface Bench { w: World; ctx: Ctx; env: Env; a: { tiktok: T.Account; x: T.Account }; there: State; life: Life; calls: { method: string; url: URL }[]; net: { before?: (method: string, path: string) => void; after?: (method: string, path: string) => void } }
let b: Bench;
function open(): Bench {
  const w = world(), key = { service: KEY } as Record<string, string>, types = (k: string) => one<{ type: string }>(w.db, "SELECT type FROM files WHERE key=?", k)?.type ?? null;
  const env = { HUB_SECRET: SECRET, SITE: "https://hub.test", MEDIA: { head: async (k: string) => (types(k) ? { size: 5000, httpMetadata: { contentType: types(k)! }, httpEtag: '"e"', uploaded: new Date(START), customMetadata: {} } : null), get: async () => ({ body: new Response("x".repeat(100)).body }) }, DIRECTORY: { idFromName: () => "d", get: () => ({ appSealed: async (n: string) => (key[n] ? seal(SECRET, `app/${n}`, { key: key[n] }) : null) }) } } as unknown as Env;
  const ctx: Ctx = { still: true, base: "https://pretend.test", save: {}, how: {}, log: [], now: () => w.clock.now, fetch: async (url, init) => { const u = new URL(url); if (u.origin !== "https://hub.test") throw new Error(`the service was sent to ${u.origin}`); if (u.pathname === "/robots.txt") return new Response(ROBOTS); return serveMedia(new Request(u, init), env, u); } };
  const there = pretend.stateOf(ctx); there.profiles.push({ id: "prof_kib", name: "Knowitball", externalId: "sp1" });
  const acc = (id: string, platform: string, user: string): AccountThere => ({ id, platform, profileId: "prof_kib", platformUserId: user, username: "teamclips", displayName: "Team Clips", profileUrl: platform === "tiktok" ? "https://www.tiktok.com/@teamclips" : "https://x.com/teamclips", profilePicture: null, status: "connected", followersCount: 1200, tokenExpiresAt: new Date(START - HOUR).toISOString(), ...(platform === "twitter" ? { xCapabilities: { analytics: false } } : {}), since: START });
  there.accounts.push(acc("acc_tt", "tiktok", "tt-1001"), acc("acc_x", "twitter", "x-2001"));
  const join = (platform: Platform, externalId: string, accountId: string) => { const row = w.as(harry, "account.add", { platform, name: `Clips on ${platform}` }); w.hub("account.joined", { id: row.id, platform, how: "service", externalId, name: `Clips on ${platform}`, personId: harry.personId, sealed: seal(SECRET, `sp1/${platform}/${externalId}`, { accountId, profileId: "prof_kib" }) }); return w.in((c) => c.t.accounts.get(row.id)!); };
  return { w, ctx, env, there, a: { tiktok: join("tiktok", "tt-1001", "acc_tt"), x: join("x", "x-2001", "acc_x") }, life: forever(), calls: [], net: {} };
}
beforeEach(() => {
  b = open(); vi.spyOn(Date, "now").mockImplementation(() => b.w.clock.now); vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
    const url = new URL(input), l = b.life, method = init.method ?? "GET"; if (url.origin !== "https://api.zernio.com") throw new Error(`an outside call to ${url.origin}`);
    if (l.dead) throw new Dead(); l.seen++; const last = --l.left === 0; if (last && !l.after) { l.dead = true; throw new Dead(); }
    const path = url.pathname.slice(3); b.calls.push({ method, url }); b.net.before?.(method, path);
    const r = await pretend.hosts["api.zernio.com"]!(new Request(url, init), url, b.ctx); b.ctx.log.push({ method, path, q: Object.fromEntries(url.searchParams), body: typeof init.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : null, key: new Headers(init.headers).get("idempotency-key"), status: r.status });
    if (last) { l.dead = true; throw new Dead(); } b.net.after?.(method, path); return r;
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** A new program takes over, the way the real one starts (worker/space.ts). */
const engine = (l: Life = (b.life = forever())) => (b.life = l, afterStop(b.w.db, b.w.clock.now), new Engine(b.env, mortal(b.w.db, l), b.w.out, () => undefined, {} as never));
/** Lets the clock run, from one job to the next, until nothing is left to do or the time is up. Only posting jobs, unless told. */
async function run(o: { to?: number; e?: Engine; kinds?: string[]; each?: () => void } = {}) {
  const e = o.e ?? engine(), end = o.to ?? b.w.clock.now + 3 * DAY, kinds = o.kinds ?? ["post.step", "post.hold", "post.tidy"];
  for (let n = 0; ; n++) {
    b.w.db.run(`DELETE FROM jobs WHERE kind NOT IN (${kinds.map(() => "?").join(",")})`, ...kinds); const at = nextJobAt(b.w.db); if (at == null || at > end) return; if (n > 3000) throw new Error("it never stops");
    b.w.clock.now = Math.max(b.w.clock.now, at); await tick(e); if (b.life.dead) throw new Dead(); if (e.calls > 50) throw new Error("too many calls"); o.each?.();
  }
}
/** One step of one post, by itself. Gives how many calls it made. */
async function step(t: T.Target): Promise<number> { const e = engine(), n = b.calls.length, j = one<{ id: string; kind: string; key: string; runAt: number; tries: number }>(b.w.db, "SELECT id,kind,key,runAt,tries FROM jobs WHERE id=?", `post.step:${t.id}`)!; b.w.clock.now = Math.max(b.w.clock.now, j.runAt); await HANDLERS["post.step"]!(e, { ...j, data: null }); return b.calls.length - n; }

type Pick = { platforms?: ("tiktok" | "x")[]; words?: Words; options?: T.PostOptions; at?: number; files?: { type: string; name: string; seconds?: number }[]; kind?: "static" | "short"; cover?: boolean; repeatOk?: boolean };
function send(o: Pick = {}) {
  const { w } = b, on = o.platforms ?? ["tiktok"], v = w.as(harry, "video.create", { title: "Guess the player from three clubs", kind: o.kind ?? "short", words: { caption: "Who is it?", hashtags: ["football"] } });
  if (o.files) o.files.map((f, index) => ({ f, x: w.as(harry, "file.start", { name: f.name, type: f.type, bytes: 5000, what: { to: "version", videoId: v.id, group: "g1", of: o.files!.length, index } }) })).forEach(({ f, x }) => w.hub("file.ready", { id: x.id, bytes: 5000, width: 1080, height: 1350, ...(f.seconds ? { seconds: f.seconds } : {}) }));
  else w.upload(harry, v.id);
  if (o.cover) { const f = w.as(harry, "file.start", { name: "cover.jpg", type: "image/jpeg", bytes: 1000, what: { to: "cover", videoId: v.id } }); w.hub("file.ready", { id: f.id, bytes: 1000 }); }
  const p = w.as(harry, "post.send", { videoId: v.id, ...(o.at === undefined ? { at: AT } : o.at === START ? { now: true as const } : { at: o.at }), repeatOk: o.repeatOk, accounts: on.map((k) => ({ accountId: b.a[k].id, ...(o.words ? { words: o.words } : {}), ...(o.options ? { options: o.options } : {}) })) });
  const target = (k: "tiktok" | "x" = on[0]!) => w.in((c) => { const t = targetsOf(c, p.id).find((x) => x.accountId === b.a[k].id); return t ?? c.t.targets.first("accountId=? ORDER BY changedAt DESC", b.a[k].id)!; }); return { v, p, target };
}
/** What a person does comes a few seconds after what they read. */
/** Somebody presses, as fast as a hand can. */
const press: World["as"] = (who, name, input) => { b.w.clock.now += 0.3 * SEC; return b.w.as(who, name, input); };
const live = () => pretend.liveAfter(b.ctx), how = (o: Record<string, unknown> | null) => { b.ctx.how.service = o ?? {}; }, made = () => b.ctx.log.filter((x) => x.method === "POST" && x.path === "/posts"), states = (...s: TargetState[]) => s;
/** The goes about which a person has read "it may have gone out, look on …". */
let told = new Set<string>();
/** What must hold whatever happened: nothing twice, and what the hub says is true. */
function honest(t: T.Target, most = 1) {
  if (t.state === "failed" && /look on /i.test(t.error ?? "")) told.add((t.step as { ref: string }).ref); const out = live().filter((x) => x.ref.includes(`-${t.id}-`)); expect(out.length, `live ${out.length} times`).toBeLessThanOrEqual(most);
  if (t.state === "done") expect(out.map((x) => x.id)).toContain(t.externalId); if (out.length && t.state === "failed") expect(t.error).toMatch(/look on /i); const secret = out.filter((x) => !told.has(x.ref)).map((x) => x.ref); if (states("waiting", "cancelled").includes(t.state)) expect(secret, "live, and nobody was told").toEqual([]);
  // Without a yes nothing is on its way, so nothing says "the hub will try again".
  if (states("waiting", "preparing", "ready").includes(t.state) && b.w.in((c) => c.t.posts.get(t.postId))!.state === "draft") { expect(secret, "live, and nobody was told").toEqual([]); expect(t.error).toBe(null); }
}

describe("a post that goes well", () => {
  it("a video on TikTok: checked at once, sent at its time and not before, done with its link", async () => {
    const { target } = send(); await run({ to: AT - 1 }); expect(["waiting", "ready"]).toContain(target().state); expect(made()).toEqual([]);
    await run(); const t = target(), [l] = live(); expect(live().length).toBe(1); expect(t).toMatchObject({ state: "done", error: null, externalId: l!.id, link: l!.url }); expect(made().length).toBe(1);
    expect(b.w.in((c) => c.t.published.first("targetId=?", t.id))).toMatchObject({ externalId: l!.id, link: l!.url, source: "hub" }); expect(b.w.jobs()).toEqual([]);
    const s = made()[0]!; expect(s.key).toBe(s.body!.externalId); expect(String(s.key)).toMatch(new RegExp(`^hub-sp1-${t.id}-1-g\\w+$`)); expect(s.body).toMatchObject({ content: "Guess the player from three clubs\nWho is it?\n#football", publishNow: true, platforms: [{ platform: "tiktok", accountId: "acc_tt", platformOptions: { privacyLevel: "PUBLIC_TO_EVERYONE", allowComment: true, allowDuet: true, allowStitch: true, videoMadeWithAi: false, contentPreviewConfirmed: true, expressConsentGiven: true } }] });
  });
  it("sends the choices a person made, and the cover picture that was part of the yes", async () => {
    const one = send({ options: { comments: false, duet: false, stitch: false, ai: true, coverAt: 2.5 } }); await run(); expect(one.target().state).toBe("done");
    expect(live()[0]!.options).toMatchObject({ allowComment: false, allowDuet: false, allowStitch: false, videoMadeWithAi: true, videoCoverTimestampMs: 2500 });
    const two = send({ options: { coverAt: 2.5 }, cover: true, at: b.w.clock.now + HOUR }); await run(); expect(two.target().state).toBe("done"); expect(live()[1]!.options.thumbnailUrl).toMatch(/^https:\/\/hub\.test\/m\/.+\.jpg\?e=\d+&s=/); expect(live()[1]!.options.videoCoverTimestampMs).toBeUndefined();
  });
  it("pictures on TikTok, in their order, with the words under them", async () => {
    const { target } = send({ kind: "static", files: [{ name: "1.jpg", type: "image/jpeg" }, { name: "2.png", type: "image/png" }, { name: "3.webp", type: "image/webp" }], options: { comments: false } }); await run(); const t = target(), s = made()[0]!.body!; expect(t.error).toBe(null); expect(t.state).toBe("done"); expect(t.link).toContain("/photo/");
    expect((s.mediaItems as { type: string; url: string }[]).map((m) => [m.type, /\.(\w+)\?/.exec(m.url)![1]])).toEqual([["image", "jpg"], ["image", "png"], ["image", "webp"]]); expect(s.platforms).toMatchObject([{ platformOptions: { allowComment: false, description: "Who is it?\n#football", photoCoverIndex: 0 } }]); expect(s.content).toBe("Guess the player from three clubs");
  });
  it("a video and a picture on X", async () => {
    const one = send({ platforms: ["x"] }); await run(); expect(one.target()).toMatchObject({ state: "done", link: expect.stringMatching(/^https:\/\/x\.com\/teamclips\/status\/\d+$/) }); expect(made()[0]!.body!.platforms).toEqual([{ platform: "twitter", accountId: "acc_x", platformOptions: { madeWithAi: false } }]);
    const two = send({ platforms: ["x"], kind: "static", files: [{ name: "table.gif", type: "image/gif" }], at: b.w.clock.now + HOUR, options: { ai: true } }); await run(); expect(two.target().state).toBe("done"); expect(made()[1]!.body).toMatchObject({ mediaItems: [{ type: "gif" }], platforms: [{ platformOptions: { madeWithAi: true } }] });
  });
  it("two accounts in one post are two separate posts there, so one can never hold up or repeat the other", async () => {
    const { p, target } = send({ platforms: ["tiktok", "x"] }); await run(); expect([target("tiktok").state, target("x").state]).toEqual(["done", "done"]); expect(live().map((x) => x.platform).sort()).toEqual(["tiktok", "twitter"]); expect(b.w.as(harry, "post.get", { id: p.id }).state).toBe("done");
  });
  it("one step makes 4 calls at the most", async () => { const { target } = send(); for (let i = 0; i < 12 && target().state !== "done"; i++) { expect(await step(target())).toBeLessThanOrEqual(4); b.w.clock.now += 5 * SEC; } });
  it("the link to the file still works two days later, and never points anywhere but at our own file", () => { const { target } = send(); const f = b.w.db.all<{ key: string }>("SELECT key FROM files")[0]!, l = engine().link(f); b.w.clock.now += 2 * DAY; return serveMedia(new Request(l), b.env, new URL(l)).then((r) => { expect(r.status).toBe(200); expect(target().state).toBe("waiting"); }); });
});

describe("an answer that gets lost", () => {
  it("the post was made, but nobody told us: we find it by our own name for it", async () => { const { target } = send(); how({ cut: true }); await run(); const t = target(); expect(t.state).toBe("done"); expect(live().length).toBe(1); expect(made().length).toBe(1); expect(b.ctx.log.some((x) => x.path === "/posts" && x.method === "GET" && x.q.externalId === made()[0]!.key)).toBe(true); honest(t); });
  it("the request never came in: we look first, then send the very same request again", async () => {
    const { target } = send(); let n = 0; b.net.before = (m, p) => { if (m === "POST" && p === "/posts" && n++ < 2) throw new TypeError("fetch failed"); }; await run(); const t = target(); expect(t.state).toBe("done"); expect(live().length).toBe(1); honest(t);
    const seen = b.calls.map((c) => `${c.method} ${c.url.pathname.slice(3)}`), first = seen.indexOf("POST /posts"); expect(seen.slice(first, first + 5)).toEqual(["POST /posts", "GET /posts", "POST /posts", "GET /posts", "POST /posts"]);
  });
  it("made, lost, and the first look can't find it yet: the same key brings the same post back", async () => {
    const { target } = send(); let hide = 2; how({ cut: true }); const real = pretend.hosts["api.zernio.com"]!; vi.spyOn(pretend.hosts, "api.zernio.com").mockImplementation(async (q, u, c) => { const r = await real(q, u, c); return q.method === "GET" && u.searchParams.has("externalId") && hide-- > 0 ? Response.json({ data: [], pagination: { nextCursor: null, hasMore: false } }) : r; });
    await run(); const t = target(); expect(t.state).toBe("done"); expect(live().length).toBe(1); expect(made().length).toBe(2); expect(new Set(made().map((x) => x.key)).size).toBe(1); honest(t);
  });
  it("silent for good after the request: says so while it looks, for a day, and then asks a person to look. Never 'nothing was sent'", async () => {
    const { target } = send(); let gone = false; how({ cut: true }); b.net.before = () => { if (gone) throw new TypeError("fetch failed"); }; b.net.after = (m, p) => { if (m === "POST" && p === "/posts") gone = true; }; const notes = new Set<string>(); await run({ each: () => { const t = target(); if (t.state !== "failed" && t.error) notes.add(t.error); } });
    const t = target(), says = "The posting service didn't answer, so the hub can't see whether this is out."; expect([...notes]).toEqual([`${says} The hub will try again.`]); expect(t).toMatchObject({ state: "failed", error: `${says} It may have gone out anyway, so look on Clips on tiktok before you try again.` }); expect(b.w.clock.now - AT).toBeGreaterThan(23 * HOUR); expect(live().length).toBe(1); honest(t);
    // It answers again, and someone presses Try again: the same post is found, not made a second time.
    gone = false; press(harry, "post.retry", { targetId: t.id, now: true }); await run(); expect(target()).toMatchObject({ state: "done", error: null }); expect(live().length).toBe(1);
  });
  it("nobody can tell for an hour: phones hear it once, and it is gone from them as soon as the hub knows", async () => {
    const { v, target } = send(), kinds = ["post.step", "post.hold", "post.tidy", "push.send"], news = () => b.w.as(harry, "push.news", {}); let gone = false; how({ cut: true }); b.net.before = () => { if (gone) throw new TypeError("fetch failed"); }; b.net.after = (m, p) => { if (m === "POST" && p === "/posts") gone = true; };
    await run({ to: AT + 59 * MIN, kinds }); expect(news()).toEqual([]); await run({ to: AT + 3 * HOUR, kinds }); const now = news(); expect(now).toMatchObject([{ title: "Not sure if a post went out", line: "Guess the player from three clubs on TikTok", now: false }]); expect(now[0]!.to).toMatch(new RegExp(`/video/${v.id}\\?tab=post$`)); expect(now[0]!.ids.length).toBe(1);
    gone = false; await run({ to: AT + 5 * HOUR, kinds }); expect(target().state).toBe("done"); expect(news()).toEqual([]); expect(live().length).toBe(1);
  });
  it("down from the start: gives up after an hour with nothing sent, and Try again starts afresh", async () => {
    const { target } = send(); how({ refuse: "down", all: true }); const notes = new Set<string>(); await run({ to: AT + 5 * HOUR, each: () => { const t = target(); if (t.state !== "failed" && t.error) notes.add(t.error); } }); const t = target(); expect([...notes]).toEqual(["The posting service didn't answer, so this has not gone out. The hub will try again."]); expect(t).toMatchObject({ state: "failed", error: "The posting service didn't answer, so this has not gone out." }); expect(live()).toEqual([]);
    how(null); press(harry, "post.retry", { targetId: t.id }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1);
  });
  it("only making a post fails, for an hour: nobody can be sure that nothing came of it, and it says so", async () => { const { target } = send(); how({ refuse: "error" }); await run({ to: AT + 5 * HOUR }); expect(target()).toMatchObject({ state: "failed", error: `The posting service didn't answer, and it doesn't have this post. Look on TikTok first: if it is there, press "I posted it myself" and paste its link. If not, press Try again.` }); expect(live()).toEqual([]); expect(b.w.clock.now - AT).toBeLessThan(2 * HOUR); expect(new Set(made().map((x) => x.key)).size).toBe(1); });
  it("TikTok's own no while the post is being made: looked for before it is believed, and never sent again by itself", async () => {
    const { target } = send(); how({ refuse: "platform" }); await run(); expect(target()).toMatchObject({ state: "failed", error: "TikTok refused it: TikTok refused the request. Change it, or post it by hand." }); expect(made().length).toBe(1); expect(b.w.clock.now - AT).toBeGreaterThanOrEqual(15 * MIN); expect(live()).toEqual([]);
    how(null); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1);
  });
  it("a lost answer, and then money runs out: the first one is looked for before anybody hears 'needs a payment method'", async () => {
    const { target } = send(); let n = 0; b.net.after = (m, p) => { if (m === "POST" && p === "/posts" && ++n === 1) { how({ refuse: "payment" }); throw new TypeError("fetch failed"); } }; let hide = 1; const real = pretend.hosts["api.zernio.com"]!; vi.spyOn(pretend.hosts, "api.zernio.com").mockImplementation(async (q, u, c) => { const a = await real(q, u, c); return q.method === "GET" && u.searchParams.has("externalId") && hide-- > 0 ? Response.json({ data: [], pagination: { nextCursor: null, hasMore: false } }) : a; });
    const errors = new Set<string>(); await run({ each: () => { const e = target().error; if (e) errors.add(e); } }); expect(made().map((x) => x.status)).toEqual([202, 402]); expect([...errors]).toEqual([]); expect(target().state).toBe("done"); expect(live().length).toBe(1);
  });
  it("a few errors in a row are nobody's problem", async () => { const { target } = send(); how({ refuse: "error", times: 3 }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1); });
  it("an old request is never sent again when the words or the time have changed since", async () => {
    const { target } = send(); let gone = true; b.net.before = (m) => { if (gone && m === "POST") throw new TypeError("fetch failed"); }; b.net.after = () => undefined; await run({ to: AT + 10 * SEC }); expect(target().state).toBe("sending"); expect(() => b.w.as(harry, "post.words", { targetId: target().id, words: { caption: "Something else" } })).toThrow(/going out right now/);
    // Nobody can change it while it is on its way. But if it ends without an answer, and then changes, the new words go out and not the old ones.
    await run({ to: AT + 2 * HOUR }); expect(target().state).toBe("failed"); expect(live()).toEqual([]); gone = false; b.w.as(harry, "post.words", { targetId: target().id, words: { caption: "Something else" } }); press(harry, "post.retry", { targetId: target().id, now: true }); await run(); expect(target().state).toBe("done"); expect(live().map((x) => x.text)).toEqual(["Something else\n#football"]);
  });
  it("tried again with the same words the same day: the same name, so even a first request that turns up very late can't make two", async () => {
    const { target } = send(); let gone = true; b.net.before = (m) => { if (gone && m === "POST") throw new TypeError("fetch failed"); }; await run({ to: AT + 2 * HOUR }); expect(target().state).toBe("failed"); const ref = (target().step as { ref: string }).ref; gone = false; press(harry, "post.retry", { targetId: target().id, at: b.w.clock.now + HOUR }); await run(); expect(target().state).toBe("done"); expect(made().map((x) => x.key)).toEqual([ref]);
  });
  it("the yes is taken back while an answer is missing: nothing is sent again, and it says nothing untrue", async () => {
    const { target, p } = send(); b.net.before = (m) => { if (m === "POST") throw new TypeError("fetch failed"); }; await run({ to: AT + SEC }); expect(target().state).toBe("sending"); b.net = {};
    // Someone who may not approve gives the video another cover: that ends the yes.
    b.w.db.run("UPDATE posts SET approvedPrint='another' WHERE id=?", p.id); await run(); expect(made()).toEqual([]); expect(live()).toEqual([]); expect(b.w.in((c) => c.t.posts.get(p.id))).toMatchObject({ state: "draft", approvedBy: null }); expect(target()).toMatchObject({ state: "preparing", error: null });
    b.w.as(harry, "post.approve", { id: p.id, now: true }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1);
  });
});

describe("a clear no", () => {
  const no = async (why: string, o: Pick = {}) => { const s = send(o); how({ refuse: why }); await run({ to: AT + 5 * HOUR }); expect(live()).toEqual([]); return { ...s, t: s.target(), tries: made().length }; };
  it("money: one plain sentence, and it waits for a person instead of trying for ever", async () => {
    const { t, tries, target } = await no("payment", { platforms: ["x"] }); expect(t).toMatchObject({ state: "failed", error: "The posting service needs a payment method. Harry can add one on its website." }); expect(tries).toBe(1); expect(b.w.jobs()).toEqual([]);
    how(null); press(harry, "post.retry", { targetId: t.id }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1);
  });
  it.each([["billing", /needs a payment method/], ["balance", /money for X .* is used up/], ["tier", /2 accounts for free/], ["rights", /isn't allowed to do this/], ["parked", /has parked Clips on tiktok/], ["restricted", /TikTok has put a limit on Clips on tiktok/]] as const)("%s", async (why, says) => { const { t, tries } = await no(why); expect(t.state).toBe("failed"); expect(t.error).toMatch(says); expect(tries).toBe(1); expect(t.error).not.toMatch(/zernio/i); });
  it("a bad key", async () => { const { t } = await no("key"); expect(t.error).toBe("The posting service doesn't take the hub's key. Put in a new one on Settings, App keys."); });
  it("too busy: waits as long as it asks, then goes out", async () => { const { target } = send(); how({ refuse: "busy", times: 2 }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1); expect(b.w.clock.now - AT).toBeGreaterThan(40 * SEC); });
  it("signed out over there: the account says so everywhere, and connecting it again is enough", async () => {
    const { target } = send(); how({ lost: ["teamclips"] }); await run({ to: AT + HOUR }); expect(target()).toMatchObject({ state: "failed", error: "TikTok signed the hub out of Clips on tiktok. Connect it again on Accounts." }); expect(b.w.in((c) => c.t.accounts.get(b.a.tiktok.id))).toMatchObject({ state: "lost" }); expect(made()).toEqual([]);
    how(null); b.w.hub("account.back", { id: b.a.tiktok.id }); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1);
  });
  it("signed out, and mended on the service's own website before its time: it goes out on time, and the account is fine again", async () => {
    const { target } = send(); how({ lost: ["teamclips"] }); await run({ to: AT - 5 * MIN }); expect(target().state).toBe("waiting"); expect(target().error).toMatch(/signed the hub out/); expect(b.w.in((c) => c.t.accounts.get(b.a.tiktok.id))!.state).toBe("lost");
    how(null); await run(); expect(target()).toMatchObject({ state: "done", error: null }); expect(b.w.in((c) => c.t.accounts.get(b.a.tiktok.id))).toMatchObject({ state: "ok", stateNote: null }); expect(live()[0]).toMatchObject({ platform: "tiktok" }); expect(b.w.in((c) => c.t.published.first("targetId=?", target().id))!.at - AT).toBeLessThan(MIN);
  });
  it("taken out over there", async () => { const { target } = send(); b.there.accounts.length = 0; await run({ to: AT + HOUR }); expect(target().error).toBe("Clips on tiktok isn't at the posting service any more. Connect it again on Accounts."); expect(b.w.in((c) => c.t.accounts.get(b.a.tiktok.id))!.state).toBe("lost"); });
  it("an account that sits in another profile's folder is never used", async () => { const { target } = send(); b.there.accounts[0]!.profileId = "prof_harry"; await run({ to: AT + HOUR }); expect(target()).toMatchObject({ state: "failed" }); expect(made()).toEqual([]); });
  it("without a key the hub says where to put one", async () => { const { target } = send(); b.env = { ...b.env, DIRECTORY: { idFromName: () => "d", get: () => ({ appSealed: async () => null }) } } as unknown as Env; await run({ to: AT + HOUR }); expect(target()).toMatchObject({ state: "failed", error: "The hub doesn't have its posting service key. Add it on Settings, App keys." }); });
  it("a link makes a post on X cost ten times more: the hub says so before the yes, and only there", () => {
    const says = (platform: Platform, how: "service" | "hand", words: Words) => checkTarget({ platform, name: "Clips", kind: "short", how, connected: true, words, files: [] }).filter((x) => /\$/.test(x.text)).map((x) => [x.level, x.text]), price = [["warn", "X charges about $0.20 for a post with a link. Without one it is less than $0.02."]];
    expect(says("x", "service", { caption: "Play it at https://knowitball.co.uk/draft" })).toEqual(price); expect(says("x", "service", { caption: "Play it at knowitball.co.uk" })).toEqual(price); expect(says("x", "service", { caption: "Play it", link: "https://knowitball.co.uk" })).toEqual(price);
    expect(says("x", "service", { caption: "2.5 goals a game. Is that good?" })).toEqual([]); expect(says("x", "hand", { caption: "https://knowitball.co.uk" })).toEqual([]); expect(says("tiktok", "service", { caption: "https://knowitball.co.uk" })).toEqual([]);
  });
  it("the same words and video twice in a day", async () => {
    const one = send(); await run(); expect(one.target().state).toBe("done"); const at = b.w.clock.now + HOUR, again = b.w.as(harry, "post.send", { videoId: one.v.id, at, repeatOk: true, accounts: [{ accountId: b.a.tiktok.id }] }); await run(); const t = b.w.in((c) => targetsOf(c, again.id)[0]!);
    expect(t.state).toBe("failed"); expect(t.error).toMatch(/^The same video with the same words went to Clips on tiktok in the last 24 hours/); expect(live().length).toBe(1);
  });
  it("the same pictures twice on TikTok, with new words but the old title: it says that the title has to change", async () => {
    const one = send({ kind: "static", files: [{ name: "1.jpg", type: "image/jpeg" }] }); await run(); expect(one.target().state).toBe("done"); const again = (words: Words) => { const p = b.w.as(harry, "post.send", { videoId: one.v.id, at: b.w.clock.now + HOUR, repeatOk: true, accounts: [{ accountId: b.a.tiktok.id, words }] }); return () => b.w.in((c) => targetsOf(c, p.id)[0]!); };
    const two = again({ caption: "Other words" }); await run(); expect(two().error).toBe("The same pictures with the same title went to Clips on tiktok in the last 24 hours, and the posting service takes that only once a day. Look on TikTok first: if it is there, press \"I posted it myself\" and paste its link. If not, change the title a little, or wait a day."); const three = again({ title: "Another title", caption: "Other words" }); await run(); expect(three().state).toBe("done"); expect(live().length).toBe(2);
  });
  it("choices the service would quietly ignore, or refuse late, are stopped before anything is sent", () => {
    const f = (name: string, type: string) => ({ name, type, kind: type.startsWith("image/") ? "image" : "video" }) as T.FileRow, why = (platform: Platform, kind: string, options: T.PostOptions, ...files: T.FileRow[]) => cannot({ account: { ...b.a.tiktok, platform }, post: { kind } as T.Post, options, files, version: { files: files.map((x) => x.name) } as T.Version });
    expect(why("tiktok", "short", {}, f("a.mp4", "video/mp4"))).toBe(null); expect(why("x", "static", { ai: true }, f("a.gif", "image/gif"))).toBe(null); expect(why("tiktok", "short", { visibility: "private" }, f("a.mp4", "video/mp4"))).toMatch(/always public/); expect(why("tiktok", "static", { ai: true }, f("a.jpg", "image/jpeg"))).toMatch(/doesn't take the AI label on photo posts/);
    expect(why("x", "static", {}, f("a.gif", "image/gif"), f("b.jpg", "image/jpeg"))).toMatch(/a GIF only by itself/); expect(why("tiktok", "static", {}, f("a.gif", "image/gif"))).toBe("TikTok doesn't take this kind of file (GIF). Export it as a JPG or PNG."); expect(why("x", "short", {}, f("a.webm", "video/webm"))).toBe("X doesn't take this kind of file (WEBM). Export it as an MP4."); expect(why("tiktok", "short", {})).toMatch(/missing/); expect(cannot({ account: b.a.tiktok, post: { kind: "static" } as T.Post, options: {}, files: [f("a.jpg", "image/jpeg")], version: { files: ["1", "2"] } as T.Version })).toMatch(/missing/); expect(why("youtube", "short", {}, f("a.mp4", "video/mp4"))).toMatch(/by hand/);
  });
});

/** A post somebody made on the phone. */
const LATER = { platform: "tiktok", user: "tt-1001", accountId: "acc_tt", id: "7499999999999999999", url: "https://www.tiktok.com/@teamclips/video/7499999999999999999", text: "A goal from the car park", ref: "", postId: "", media: [], options: {} };
describe("what becomes of it over there", () => {
  it("refused by TikTok: their reason, and Try again is a new post", async () => {
    const { target } = send(); how({ end: "failed" }); await run(); const t = target(); expect(t).toMatchObject({ state: "failed", error: "TikTok refused it: TikTok flagged this post as potentially risky. Change it, or post it by hand." }); expect(live()).toEqual([]);
    how(null); press(harry, "post.retry", { targetId: t.id }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1); expect(made().map((x) => x.key!.split("-")[3])).toEqual(["1", "2"]);
  });
  it("the video can't be fetched: a sentence, not a riddle", async () => { const { target } = send(); (b.env as unknown as { MEDIA: { head(): Promise<null> } }).MEDIA.head = async () => null; await run(); expect(target().state).toBe("failed"); expect(target().error).toBe("TikTok refused it: We could not download the media file (answer 404). Change it, or post it by hand."); });
  it("signed out in the middle", async () => { const { target } = send(); how({ end: "failed", why: ["auth_expired", "The access token expired."] }); await run(); expect(target().error).toMatch(/signed the hub out/); expect(b.w.in((c) => c.t.accounts.get(b.a.tiktok.id))!.state).toBe("lost"); });
  const ASK = `If it is on TikTok, press "I posted it myself" and paste its link. It may have gone out anyway, so look on Clips on tiktok before you try again.`;
  it("nobody knows if it is out: a person looks. Someone who presses Try again without looking is asked once more, with the time it went up", async () => {
    const { target } = send(); how({ end: "unsure", isLive: true }); await run(); const t = target(); expect(t).toMatchObject({ state: "failed", error: `TikTok didn't say whether this went out. ${ASK}` }); expect(live().length).toBe(1);
    how(null); press(harry, "post.retry", { targetId: t.id }); await run(); expect(target().state).toBe("failed"); expect(target().error).toBe(`TikTok has a post with these words since 12:00. If that is this one, press "I posted it myself" and paste its link. It may have gone out anyway, so look on Clips on tiktok before you try again.`); expect(live().length).toBe(1); expect(made().length).toBe(1);
    const asked = b.ctx.log.map((x) => `${x.method} ${x.path.replace(/_\w+$/, "")}`), at = asked.indexOf("POST /accounts/acc_tt/external-posts/syncs"); expect(at).toBeGreaterThan(0); expect(asked.slice(at).filter((x) => /jobs|external-posts$/.test(x))).toEqual(["GET /jobs/job", "GET /jobs/job", "GET /external-posts"]);
    // They look, find it, and say so.
    b.w.as(harry, "post.handDone", { targetId: t.id, link: live()[0]!.url }); await run(); expect(target()).toMatchObject({ state: "done", externalId: live()[0]!.id }); expect(live().length).toBe(1); expect(b.w.jobs()).toEqual([]);
  });
  it("nobody knows, and it isn't there: Try again sends it", async () => { const { target } = send(); how({ end: "unsure" }); await run(); how(null); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1); expect(made().length).toBe(2); });
  it.each([["with its title only, as TikTok shows it", (x: Live) => { x.text = "Guess the player from three clubs"; }, "with these words"], ["with the words under it only", (x: Live) => { x.text = "Who is it?\n#football"; }, "with these words"], ["without any words", (x: Live) => { x.text = ""; }, "that the hub doesn't know"]])("the same for pictures, %s", async (_n, shown, says) => {
    const { target } = send({ kind: "static", files: [{ name: "1.jpg", type: "image/jpeg" }, { name: "2.jpg", type: "image/jpeg" }] }); how({ end: "unsure", isLive: true }); await run(); shown(live()[0]!); how(null); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target().error).toContain(`TikTok has a post ${says} since 12:00.`); expect(made().length).toBe(1);
  });
  it("something else that a person put on TikTok in the meantime is no reason to ask", async () => { const { target } = send(); how({ end: "unsure" }); await run(); b.there.live.push({ ...LATER, at: b.w.clock.now } as never); how(null); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target().state).toBe("done"); expect(live().filter((x) => x.postId).length).toBe(1); });
  it("the hub's own look gets lost, or can't be done: it keeps at it, and never sends on the strength of an old list", async () => {
    const { target } = send(); how({ end: "unsure", isLive: true }); await run(); how(null); let n = 0; b.net.before = (_m, p) => { if (/syncs$/.test(p) && ++n <= 3) throw new TypeError("fetch failed"); }; press(harry, "post.retry", { targetId: target().id }); await run(); expect(n).toBe(4); expect(target().error).toMatch(/^TikTok has a post with these words since/); expect(live().length).toBe(1); expect(made().length).toBe(1);
  });
  it("on X the hub never looks through the account by itself, because every post it reads costs money", async () => { const { target } = send({ platforms: ["x"] }); how({ end: "stuck" }); await run({ to: AT + 3 * DAY }); expect(target().error).toMatch(/^X has not finished with this in two days/); b.there.posts[0]!.deleted = true; how(null); press(harry, "post.retry", { targetId: target().id, now: true }); await run(); expect(target().state).toBe("done"); expect(b.ctx.log.some((x) => /external-posts|metrics/.test(x.path))).toBe(false); });
  it("the words are the same but it was another post of ours: that is no reason to ask", async () => {
    const one = send(); await run(); const at = b.w.clock.now; b.w.clock.now = at + 25 * HOUR; const two = b.w.as(harry, "post.send", { videoId: one.v.id, now: true, repeatOk: true, accounts: [{ accountId: b.a.tiktok.id }] }); how({ end: "unsure" }); await run(); const t = () => b.w.in((c) => targetsOf(c, two.id)[0]!); expect(t().state).toBe("failed"); how(null); press(harry, "post.retry", { targetId: t().id }); await run(); expect(t().state).toBe("done"); expect(live().length).toBe(2);
  });
  it("someone starts it again over there: the hub sees that before it sends anything itself", async () => {
    const { target } = send(); how({ end: "failed" }); await run(); how(null); const there = b.there.posts[0]!; there.status = "scheduled"; there.platforms[0]!.status = "pending"; Object.assign(there, { madeMs: b.w.clock.now }); Object.assign((there as unknown as { plan: Record<string, unknown> }).plan, { end: "out" });
    press(harry, "post.retry", { targetId: target().id }); await run(); expect(target().state).toBe("done"); expect(made().length).toBe(1); expect(live().length).toBe(1);
  });
  it("left out of the post after nobody knew: nothing is waiting there, and what is up already is said out loud", async () => {
    const { target } = send(); how({ cut: true }); let gone = false; b.net.before = () => { if (gone) throw new TypeError("fetch failed"); }; b.net.after = (m, p) => { if (m === "POST" && p === "/posts") gone = true; }; await run(); expect(target().state).toBe("failed"); gone = false;
    b.w.as(harry, "post.cancel", { id: target().postId }); await run(); expect(target()).toMatchObject({ state: "done", externalId: live()[0]!.id }); const told = b.w.in((c) => c.t.events.where("kind='post_failed' ORDER BY id DESC"))[0]!; expect(told.text).toMatch(/it had already gone out, and TikTok doesn't let the hub take it back\. Delete it there if it should not be up\.$/); expect(told.data).toMatchObject({ link: live()[0]!.url });
  });
  it("held there: it is taken back, so it can't go out by itself later", async () => {
    const { target } = send(); how({ end: "held", why: "account_inactive" }); await run(); expect(target().state).toBe("failed"); expect(target().error).toMatch(/signed the hub out of/); expect(b.there.posts.every((p) => p.deleted)).toBe(true);
    b.w.hub("account.back", { id: b.a.tiktok.id }); const two = send({ at: b.w.clock.now + HOUR, platforms: ["x"] }); how({ end: "held", why: "insufficient_balance" }); await run(); expect(two.target().error).toMatch(/money for X/); expect(b.there.posts.every((p) => p.deleted)).toBe(true); b.w.clock.now += DAY; expect(live()).toEqual([]);
  });
  it("a day's limit: a short wait is waited for, a long one is taken back", async () => {
    const one = send(); how({ end: "queued", wait: 40 }); const notes = new Set<string>(); await run({ each: () => { const e = one.target().error; if (e) notes.add(e); } }); expect(one.target()).toMatchObject({ state: "done", error: null }); expect([...notes][0]).toMatch(/wants a short break between posts/);
    const two = send({ at: b.w.clock.now + HOUR, words: { caption: "Another" } }); how({ end: "queued", wait: 600 }); await run(); expect(two.target()).toMatchObject({ state: "failed" }); expect(two.target().error).toMatch(/has had as many posts from Clips on tiktok as it takes in a day/); b.w.clock.now += DAY; expect(live().length).toBe(1);
  });
  it("cancelled or deleted on the service's own website", async () => { const { target } = send(); how({ end: "cancelled" }); await run(); expect(target()).toMatchObject({ state: "failed", error: "Someone cancelled this at the posting service, so it did not go out. Press Try again to send it after all." }); expect(live()).toEqual([]); });
  it("TikTok's slow link: it counts as out, and gets its link later", async () => { const { target } = send(); how({ linkAfter: 4 * MIN }); const notes = new Set<string>(); await run({ each: () => { const t = target(); if (t.error) notes.add(`${t.state}: ${t.error}`); } }); expect([...notes]).toEqual(["checking: It is out. TikTok takes a few minutes to give the link."]); expect(target()).toMatchObject({ state: "done", error: null, link: live()[0]!.url }); });
  it("no link at all is still done, with TikTok's own number", async () => { const { target } = send(); how({ linkAfter: 9 * DAY }); await run(); expect(target()).toMatchObject({ state: "done", link: null, externalId: live()[0]!.id }); });
  it("never finished: after two days a person looks", async () => { const { target } = send(); how({ end: "stuck" }); await run({ to: AT + 3 * DAY }); expect(target().state).toBe("failed"); expect(target().error).toBe(`TikTok has not finished with this in two days. ${ASK}`); });
  it("words from outside are shown short, plain and without the service's name", () => { expect(theirs("Zernio's server said <b>no</b>\u0000 see https://zernio.com/x?token=abc")).toBe("the posting service's server said b no /b see"); expect(theirs("x".repeat(999)).length).toBe(240); expect(theirs(null)).toBe(""); });
});

/* ------------------------------------------------ the rules for every platform file about a post that was asked for (14 to 17 of the posting checks) */
describe("asked for, and nobody said a clear no", () => {
  const FIRST = (at: string, then: string) => `Look on ${at} first: if it is there, press "I posted it myself" and paste its link. If not, ${then}`, on = ["tiktok", "x"] as const, called = { tiktok: "TikTok", x: "X" };
  /** What a new post of the same video for the same account says to whoever makes it. */
  const warns = (videoId: string, k: "tiktok" | "x") => { const p = b.w.as(harry, "post.prepare", { videoId, at: b.w.clock.now + HOUR, accounts: [{ accountId: b.a[k].id }] }), said = p.problems.map((x) => x.text).join(" "); b.w.as(harry, "post.cancel", { id: p.id }); return said; };
  /** Runs until `to`, and collects every sentence about a failure on the way. */
  const until = async (target: () => T.Target, to: number) => { const bad = new Set<string>(); await run({ to, each: () => { const t = target(); if (t.state === "failed") bad.add(t.error!); } }); return [...bad]; };

  for (const k of on) for (const behind of [1, 6, 10, 14]) {
    it(`${called[k]}: it says yes, and then doesn't know the post for ${behind} minutes: nobody is alarmed, and there is one`, async () => { const { target } = send({ platforms: [k] }); how({ behind }); expect(await until(target, AT + 2 * HOUR)).toEqual([]); expect(target()).toMatchObject({ state: "done", error: null }); expect(live().length).toBe(1); expect(made().length).toBe(1); });
    it(`${called[k]}: the answer gets lost, a second try is refused for money, and the first isn't known for ${behind} minutes: there is one, and nobody hears about money`, async () => {
      const { target } = send({ platforms: [k] }); how({ behind, cut: 1 }); let n = 0; b.net.after = (m, p) => { if (m === "POST" && p === "/posts" && ++n === 1) how({ refuse: "payment" }); }; expect(await until(target, AT + 2 * HOUR)).toEqual([]); expect(target()).toMatchObject({ state: "done", error: null }); expect(live().length).toBe(1); expect(made().map((x) => x.status)).toEqual([504, 402]);
    });
    it(`${called[k]}: taken back right after it was asked for, while the service doesn't know it for ${behind} minutes: that is "I don't know", so it looks again`, async () => {
      for (const cut of [false, true]) { b = open(); const { target } = send({ platforms: [k] }); how({ behind, cut }); await run({ to: AT + SEC }); const t = target(), acc = b.w.in((c) => c.t.accounts.get(t.accountId)!), tidy = () => service.tidy!(engine(), acc, { accountId: k === "x" ? "acc_x" : "acc_tt", profileId: "prof_kib" }, t.step!, false); expect(live().length).toBe(0); b.w.clock.now = AT + behind * MIN - 5 * SEC; await expect(tidy()).rejects.toMatchObject({ name: "Plain", retry: true }); b.w.clock.now = AT + behind * MIN + 5 * SEC; expect(await tidy()).toMatchObject({ live: { externalId: live()[0]!.id } }); }
    });
  }
  it.each(on)("%s: a post that the service took and then doesn't know any more: after a quarter of an hour a person looks, and Try again looks before it sends", async (k) => {
    const { target, v } = send({ platforms: [k] }); how({ behind: 40 }); await run({ to: AT + 14 * MIN }); expect(target().state).toBe("checking"); await run({ to: AT + 20 * MIN }); expect(target()).toMatchObject({ state: "failed", error: `Someone took this out at the posting service, so the hub can't tell whether it went out. If it is on ${called[k]}, press "I posted it myself" and paste its link. It may have gone out anyway, so look on Clips on ${k} before you try again.` });
    expect(warns(v.id, k)).toMatch(/may have gone out anyway, so look there first/); b.w.clock.now = AT + 41 * MIN; press(harry, "post.retry", { targetId: target().id }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1); expect(made().length).toBe(1);
  });
  it.each(on)("%s: no answer for an hour, and it isn't there: it says where to look, a new post of the same video warns too, and Try again looks before it sends", async (k) => {
    const { target, v } = send({ platforms: [k] }); b.net.before = (m, p) => { if (m === "POST" && p === "/posts") throw new TypeError("fetch failed"); }; await run({ to: AT + 3 * HOUR }); const says = `The posting service didn't answer, and it doesn't have this post. ${FIRST(called[k], "press Try again.")}`; expect(target()).toMatchObject({ state: "failed", error: says }); expect(b.w.clock.now - AT).toBeLessThan(80 * MIN); expect(warns(v.id, k)).toMatch(/may have gone out anyway, so look there first/);
    // The very first request turns up after all, an hour late. Whoever presses Try again without looking doesn't make a second one.
    const { ref, body } = b.calls.length ? (target().step as { ref: string; body: Record<string, unknown> }) : null!; b.net = {}; await fetch("https://api.zernio.com/v2/posts", { method: "POST", headers: { authorization: `Bearer ${KEY}`, "content-type": "application/json", "idempotency-key": "somewhere-on-its-way" }, body: JSON.stringify(body) }); b.w.clock.now += MIN; expect(live().map((x) => x.ref)).toEqual([ref]); const n = made().length;
    b.w.as(harry, "post.words", { targetId: target().id, words: { caption: "Other words" } }); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target()).toMatchObject({ state: "done", externalId: live()[0]!.id }); expect(live().length).toBe(1); expect(made().length).toBe(n);
  });
  it("tried again after that, and refused at once: the reason, and still where to look. Then it goes out, once, under its old name", async () => {
    const { target } = send(); b.net.before = (m, p) => { if (m === "POST" && p === "/posts") throw new TypeError("fetch failed"); }; await run({ to: AT + 2 * HOUR }); const { ref } = target().step as { ref: string }; b.net = {};
    for (const [mood, says] of [[{ refuse: "payment" }, "The posting service needs a payment method. Harry can add one on its website."], [{ lost: ["teamclips"] }, "TikTok signed the hub out of Clips on tiktok. Connect it again on Accounts."]] as const) { how(mood); press(harry, "post.retry", { targetId: target().id }); await run({ to: b.w.clock.now + 5 * MIN }); expect(target()).toMatchObject({ state: "failed", error: `${says} An earlier try got no answer, so look on TikTok before you try again.` }); }
    expect(b.w.in((c) => c.t.accounts.get(b.a.tiktok.id))!.stateNote).toBe("TikTok signed the hub out of Clips on tiktok. Connect it again on Accounts."); how(null); b.w.hub("account.back", { id: b.a.tiktok.id }); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target()).toMatchObject({ state: "done", error: null }); expect(live().map((x) => x.ref)).toEqual([ref]);
  });
  /** An hour without any answer. Then a person has read where to look, and presses. */
  const lostHour = async () => { const x = send(); b.net.before = (m, p) => { if (m === "POST" && p === "/posts") throw new TypeError("fetch failed"); }; await run({ to: AT + 90 * MIN }); expect(x.target().error).toMatch(/Look on TikTok first/); return x; };
  it("tried again after that, and the service is still away for a few minutes: it goes on trying by itself, and it goes out once", async () => {
    const { target } = await lostHour(), t0 = b.w.clock.now; b.net.before = (m, p) => { if (m === "POST" && p === "/posts" && b.w.clock.now < t0 + 4 * MIN) throw new TypeError("fetch failed"); }; press(harry, "post.retry", { targetId: target().id }); expect(await until(target, t0 + 12 * MIN)).toEqual([]); expect(target().state).toBe("done"); expect(live().length).toBe(1);
  });
  it("tried again after that, and TikTok says no: its reason, and still where to look, because nobody ever answered the first one", async () => {
    const { target, v } = await lostHour(); b.net = {}; how({ refuse: "platform" }); press(harry, "post.retry", { targetId: target().id }); await run({ to: b.w.clock.now + 30 * MIN }); expect(target()).toMatchObject({ state: "failed", error: "TikTok refused it: TikTok refused the request. Change it, or post it by hand. An earlier try got no answer, so look on TikTok before you try again." }); expect(warns(v.id, "tiktok")).toMatch(/look there first/); expect(live()).toEqual([]);
  });
  it("tried again after that, while the whole service is away: it says so without calling it not sent", async () => {
    const { target } = await lostHour(), t0 = b.w.clock.now, notes = new Set<string>(); b.net.before = () => { if (b.w.clock.now < t0 + 20 * MIN) throw new TypeError("fetch failed"); }; press(harry, "post.retry", { targetId: target().id }); await run({ to: t0 + HOUR, each: () => { if (target().error) notes.add(target().error!); } });
    const says = "The posting service didn't answer. An earlier try got no answer, so look on TikTok before you try again."; expect([...notes]).toEqual([`${says} The hub will try again.`, says]); expect(target().state).toBe("failed"); expect(live()).toEqual([]); b.w.clock.now = t0 + 21 * MIN; press(harry, "post.retry", { targetId: target().id }); await run(); expect(target()).toMatchObject({ state: "done", error: null }); expect(live().length).toBe(1);
  });
  it("a no from TikTok that comes with \"maybe later\": the hub looks for a quarter of an hour before it believes it", async () => {
    const { target } = send(); how({ refuse: "later" }); await run({ to: AT + 14 * MIN }); expect(target().state).toBe("sending"); await run({ to: AT + 20 * MIN }); expect(target()).toMatchObject({ state: "failed", error: "TikTok refused it: Not right now. Change it, or post it by hand." }); expect(made().length).toBe(1);
  });
  it.each(on)("%s says no, because it has the same already: that may be this very post", async (k) => {
    const { target, v } = send({ platforms: [k] }); how({ refuse: "twice" }); await run({ to: AT + 20 * MIN }); expect(target()).toMatchObject({ state: "failed", error: `${called[k]} refused it: Status is a duplicate. ${FIRST(called[k], "change the words a little.")}` }); expect(warns(v.id, k)).toMatch(/look there first/);
  });
  it("the old request turns up late, and fails over there: its name is used up, so Try again takes a new one", async () => {
    const { target } = send(); b.net.before = (m, p) => { if (m === "POST" && p === "/posts") throw new TypeError("fetch failed"); }; await run({ to: AT + 2 * HOUR }); const { ref, body } = target().step as { ref: string; body: Record<string, unknown> }; b.net = {}; how({ end: "failed" });
    await fetch("https://api.zernio.com/v2/posts", { method: "POST", headers: { authorization: `Bearer ${KEY}`, "content-type": "application/json", "idempotency-key": ref }, body: JSON.stringify(body) }); b.w.clock.now += MIN; how(null); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target()).toMatchObject({ state: "done", error: null }); expect(live().length).toBe(1); expect(live()[0]!.ref).not.toBe(ref);
  });
  it("more than three hours late by then: it says where to look, and to pick a new time", async () => {
    const { target } = send(); b.net.before = (m, p) => { if (m === "POST" && p === "/posts") throw new TypeError("fetch failed"); }; await run({ to: AT + SEC }); expect(target().state).toBe("sending"); b.w.clock.now = AT + 4 * HOUR; await run(); expect(target()).toMatchObject({ state: "failed", error: `The posting service didn't answer, and it doesn't have this post. ${FIRST("TikTok", "pick a new time.")}` });
  });
  it("a lost answer, and then a refusal that has nothing to do with it: the reason, and where to look", async () => {
    for (const [why, says] of [["payment", "The posting service needs a payment method. Harry can add one on its website."], ["disconnected", "TikTok signed the hub out of Clips on tiktok. Connect it again on Accounts."]] as const) {
      b = open(); const { target, v } = send(); let n = 0; b.net.before = (m, p) => { if (m === "POST" && p === "/posts" && ++n === 1) { how({ refuse: why }); throw new TypeError("fetch failed"); } }; await run({ to: AT + 14 * MIN }); expect(target().state).toBe("sending"); await run({ to: AT + HOUR }); expect(target()).toMatchObject({ state: "failed", error: `${says} An earlier try got no answer, so look on TikTok before you try again.` }); expect(warns(v.id, "tiktok")).toMatch(/look there first/);
      // The account's own note is about the account, not about this post.
      if (why === "disconnected") expect(b.w.in((c) => c.t.accounts.get(b.a.tiktok.id))).toMatchObject({ state: "lost", stateNote: says }); how(null); b.w.hub("account.back", { id: b.a.tiktok.id }); press(harry, "post.retry", { targetId: target().id }); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1);
    }
  });
  it.each(on)("%s: something went wrong on the way, but it is out: a person looks. Try again pressed at once waits a quarter of an hour and looks again, and by then the service knows", async (k) => {
    const { target, v } = send({ platforms: [k] }); how({ end: "trouble", isLive: true }); await run({ to: AT + 10 * MIN }); expect(target()).toMatchObject({ state: "failed", error: `${called[k]} had a problem with it: Something went wrong. If it is on ${called[k]}, press "I posted it myself" and paste its link. It may have gone out anyway, so look on Clips on ${k} before you try again.` }); expect(warns(v.id, k)).toMatch(/look there first/); how(null);
    b.w.clock.now = AT + MIN; press(harry, "post.retry", { targetId: target().id }); const notes = new Set<string>(); await run({ to: AT + 14 * MIN, each: () => { const e = target().error; if (e) notes.add(e); } }); expect([...notes]).toEqual([`The hub makes sure first that it isn't on ${called[k]}.`]); expect(made().length).toBe(1);
    const p = b.there.posts[0]!, l = live()[0]!; p.status = "published"; Object.assign(p.platforms[0]!, { status: "published", platformPostId: l.id, platformPostUrl: l.url, publishedAt: new Date(AT).toISOString(), error: null }); await run(); expect(target()).toMatchObject({ state: "done", error: null, externalId: l.id }); expect(live().length).toBe(1); expect(made().length).toBe(1);
  });
  it("something went wrong, and it isn't out: Try again sends it once the quarter of an hour is over", async () => {
    for (const k of on) { b = open(); const { target } = send({ platforms: [k] }); how({ end: "trouble" }); await run({ to: AT + 2 * MIN }); expect(target().state).toBe("failed"); how(null); press(harry, "post.retry", { targetId: target().id }); await run({ to: AT + 14 * MIN }); expect(made().length).toBe(1); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1); expect(made().length).toBe(2); }
  });
  it.each([["trouble", 1], ["failed", 2]] as const)("Try again pressed the moment it failed (%s) is heard, and the old sentence doesn't come back", async (end, sent) => {
    const { target } = send(); how({ end }); while (target().state !== "failed") { b.w.clock.now += 250; await run({ to: b.w.clock.now }); expect(b.w.clock.now).toBeLessThan(AT + 5 * MIN); } const says = target().error; how(null); press(harry, "post.retry", { targetId: target().id }); await run({ to: b.w.clock.now + MIN }); expect(target().error).not.toBe(says); expect(target().state).not.toBe("failed"); expect(made().length).toBe(sent); await run(); expect(target().state).toBe("done"); expect(live().length).toBe(1);
  });
  it("the service itself had the problem: it doesn't blame TikTok", async () => { const { target } = send(); how({ end: "failed", why: ["system_error", "Worker crashed."] }); await run(); expect(target().error).toMatch(/^The posting service had a problem with it: Worker crashed\. If it is on TikTok, press/); });
  it.each(on)("%s says that it has this already: that may be this very post", async (k) => {
    const { target, v } = send({ platforms: [k] }); how({ end: "failed", why: ["platform_rejected", "Duplicate content detected."] }); await run(); expect(target()).toMatchObject({ state: "failed", error: `${called[k]} says that it has this already: Duplicate content detected. If it is on ${called[k]}, press "I posted it myself" and paste its link. If not, change the words a little. It may have gone out anyway, so look on Clips on ${k} before you try again.` }); expect(warns(v.id, k)).toMatch(/look there first/);
  });
  it("the service says that it went there already: first where to look, then what to change", async () => {
    const one = send({ platforms: ["x"] }); await run(); const again = b.w.as(harry, "post.send", { videoId: one.v.id, at: b.w.clock.now + HOUR, repeatOk: true, accounts: [{ accountId: b.a.x.id }] }); await run(); expect(b.w.in((c) => targetsOf(c, again.id)[0]!)).toMatchObject({ state: "failed", error: `The same video with the same words went to Clips on x in the last 24 hours, and the posting service takes that only once a day. ${FIRST("X", "change the words a little, or wait a day.")}` }); expect(live().length).toBe(1);
  });
  it("a clear no needs nobody to look, and doesn't send anybody looking", async () => {
    for (const mood of [{ refuse: "payment" }, { refuse: "platform" }, { refuse: "restricted" }, { end: "failed" }, { end: "failed", why: ["quota_exhausted", "You have created too many posts in the last 24 hours via the API."] }, { end: "cancelled" }, { end: "held", why: "insufficient_balance" }, { end: "queued", wait: 600 }]) { b = open(); const { target, v } = send(); how(mood); await run({ to: AT + 12 * HOUR }); expect(target().state, JSON.stringify(mood)).toBe("failed"); expect(target().error, JSON.stringify(mood)).not.toMatch(/look on/i); expect(warns(v.id, "tiktok"), JSON.stringify(mood)).not.toMatch(/look there first/); expect(live()).toEqual([]); }
  });
});

/* ------------------------------------------------ numbers */
describe("the numbers", () => {
  /** One whole reading of one account, part by part. Gives the calls each part made. */
  async function sync(k: "tiktok" | "x", asked = false, each?: () => void): Promise<{ parts: number[]; paths: string[] }> {
    const id = b.a[k].id, parts: number[] = [], from = b.calls.length; let data: Record<string, unknown> | null = asked ? { asked: true } : null;
    for (;;) { const n = b.calls.length, r = await HANDLERS["account.sync"]!(engine(), { id: `account.sync:${id}`, kind: "account.sync", key: id, runAt: b.w.clock.now, tries: 0, data } as never); parts.push(b.calls.length - n); each?.(); if (!r?.data) return { parts, paths: b.calls.slice(from).map((c) => c.url.pathname.slice(3)) }; data = r.data; b.w.clock.now = r.again; }
  }
  const rows = (k: "tiktok" | "x") => b.w.in((c) => c.t.published.where("accountId=? ORDER BY at DESC", b.a[k].id)), acc = (k: "tiktok" | "x") => b.w.in((c) => c.t.accounts.get(b.a[k].id)!);

  it("the first reading takes a whole year, in parts of 8 calls at the most, with the posts that were there before the hub", async () => {
    const { parts } = await sync("tiktok"); expect(parts.length).toBeGreaterThan(1); expect(Math.max(...parts)).toBeLessThanOrEqual(8); const l = rows("tiktok"); expect(l.map((x) => [x.title, x.source, x.kind])).toEqual([["Every keeper who scored #football", "found", "short"], ["Guess the club from the badge", "found", "short"], ["Who wore number 10 best?", "found", "short"]]);
    expect(l.every((x) => x.views! > 0 && x.saves! > 0 && x.reach! > 0 && x.avgSeconds === 14.2 && x.link!.startsWith("https://www.tiktok.com/@teamclips/video/"))).toBe(true); expect(acc("tiktok")).toMatchObject({ handle: "@teamclips", url: "https://www.tiktok.com/@teamclips", syncNote: null }); expect(acc("tiktok").syncedAt).toBe(b.w.clock.now);
    const days = b.w.db.all<{ day: string; followers: number }>("SELECT day,followers FROM days WHERE accountId=? ORDER BY day", b.a.tiktok.id); expect(days.length).toBe(21); expect(days.at(-1)).toEqual({ day: "2026-12-28", followers: 1200 }); expect(days[0]!.followers).toBe(1140);
    // After that a reading is small, and the older days come round bit by bit.
    b.w.clock.now += HOUR; const next = await sync("tiktok"); expect(next.parts.length).toBe(1); expect(next.parts[0]).toBeLessThanOrEqual(8); expect(rows("tiktok").length).toBe(3); b.w.clock.now += HOUR; expect((await sync("tiktok", true)).parts.length).toBeGreaterThan(1);
  });
  it("a reading in several parts is finished at its end and not before, and until then the account keeps what it says", async () => {
    for (const asked of [false, true]) {
      const was = asked ? acc("tiktok").syncedAt : null, seen: unknown[][] = []; b.w.clock.now += HOUR; b.w.db.run("UPDATE accounts SET syncNote='From before' WHERE id=?", b.a.tiktok.id); await sync("tiktok", asked, () => seen.push([acc("tiktok").syncedAt, acc("tiktok").syncNote]));
      expect(seen.length).toBeGreaterThan(1); for (const s of seen.slice(0, -1)) expect(s).toEqual([was, "From before"]); expect(seen.at(-1)).toEqual([b.w.clock.now, null]);
    }
  });
  it("numbers switched off over there: the account says so, also at the end of a reading in several parts", async () => {
    const says = "The numbers for this account are switched off at the posting service. Harry can switch them on at its website."; how({ off: ["acc_tt"] });
    for (const [asked, many] of [[false, true], [false, false], [true, true]] as const) { b.w.clock.now += HOUR; const { parts } = await sync("tiktok", asked); expect(parts.length > 1).toBe(many); expect(acc("tiktok").syncNote).toBe(says); expect(rows("tiktok").every((x) => x.views === null)).toBe(true); }
    how(null); b.w.clock.now += HOUR; await sync("tiktok", true); expect(acc("tiktok").syncNote).toBe(null); expect(rows("tiktok").every((x) => x.views! > 0)).toBe(true);
  });
  it("our own post is recognised, also before TikTok gave its link, and is never listed twice", async () => {
    const { target } = send(); how({ linkAfter: 5 * HOUR }); await run(); const t = target(); expect(t).toMatchObject({ state: "done", link: null }); await sync("tiktok"); const mine = rows("tiktok").filter((x) => x.targetId === t.id); expect(mine.length).toBe(1); expect(mine[0]!.link).toBe(null); expect(rows("tiktok").length).toBe(4);
    b.w.clock.now += 5 * HOUR; await sync("tiktok"); const [m] = rows("tiktok").filter((x) => x.targetId === t.id); expect(m).toMatchObject({ link: live()[0]!.url, externalId: live()[0]!.id, source: "hub", title: "Guess the player from three clubs" }); expect(rows("tiktok").length).toBe(4); expect(m!.views).toBeGreaterThan(0);
    // On the first day TikTok says 0 for what it doesn't know yet. That isn't a number.
    expect(m).toMatchObject({ saves: null, reach: null, avgSeconds: null, follows: null }); b.w.clock.now += 3 * DAY; await sync("tiktok"); expect(rows("tiktok").find((x) => x.targetId === t.id)!.saves).toBeGreaterThan(0);
  });
  it("without TikTok's own number at first, the service's number is enough to recognise it", async () => {
    const { target } = send(); await run(); const t = target(), p = rows("tiktok").find((x) => x.targetId === t.id)!; b.w.db.run("UPDATE published SET externalId=?, link=NULL WHERE id=?", `service:${b.there.posts[0]!.id}`, p.id); b.w.clock.now += HOUR; await sync("tiktok"); expect(rows("tiktok").filter((x) => x.targetId === t.id)).toMatchObject([{ externalId: live()[0]!.id, link: live()[0]!.url }]); expect(rows("tiktok").length).toBe(4);
  });
  it("X charges for reading: nothing that costs money is asked, and it says why there are no numbers", async () => {
    const { target } = send({ platforms: ["x"] }); await run(); const { paths } = await sync("x"); expect(paths).toEqual(["/accounts", "/posts", "/metrics/accounts"]); expect(acc("x").syncNote).toBe("X charges for reading numbers, so they are off. Harry can switch them on at the posting service's website."); expect(rows("x")).toMatchObject([{ targetId: target().id, views: null, likes: null }]); expect(b.w.db.all("SELECT 1 FROM days WHERE accountId=?", b.a.x.id).length).toBe(21);
    // Switched on by a person over there: then they are read. What X calls views on its site is called impressions here.
    b.there.accounts[1]!.xCapabilities = { analytics: true }; b.w.clock.now += DAY; await sync("x", true); expect(acc("x").syncNote).toBe(null); const m = rows("x").find((x) => x.targetId === target().id)!; expect(m.views).toBeGreaterThan(0); expect(m.views).toBe(m.impressions); expect(m.reach).toBe(null);
  });
  it("what isn't public is no post: a draft in TikTok's inbox, a private one, one that is still to come. Nothing of ours stops because of them", async () => {
    const { target } = send(), t0 = b.w.clock.now, words = "Guess the player from three clubs", there = (id: string, o: { link?: string | null; at?: number; options?: Record<string, unknown> }) => ({ id, status: "published", content: words, externalId: null, mediaItems: [{ type: "video", url: "https://media.test/a.mp4" }], platforms: [{ id: `leg_${id}`, platform: "tiktok", accountId: "acc_tt", status: "published", publishedAt: new Date(o.at ?? t0 - MIN).toISOString(), platformPostId: `99000000000000${id}`, platformPostUrl: o.link === undefined ? `https://www.tiktok.com/@teamclips/video/99000000000000${id}` : o.link, error: null, platformOptions: o.options ?? {} }], madeMs: t0 - MIN, plan: { behind: 0, end: "out", pace: 700, linkAfter: 9 * DAY } });
    // Made by hand on the service's own website: only the first one is really out for everybody.
    b.there.posts.push(there("00001", { options: { privacyLevel: "PUBLIC_TO_EVERYONE" } }) as never, there("00002", { link: null, options: { draft: true } }) as never, there("00003", { link: null }) as never, there("00004", { options: { privacyLevel: "SELF_ONLY" } }) as never, there("00005", { at: t0 + DAY }) as never);
    b.there.live.push({ ...LATER, id: "7499999999999999001", url: "https://www.tiktok.com/@teamclips/video/7499999999999999001", text: words, at: t0 + DAY } as never); await sync("tiktok"); expect(rows("tiktok").map((x) => x.externalId).filter((x) => /^(99|74)/.test(x!))).toEqual(["9900000000000000001"]);
    b.w.db.run("DELETE FROM published WHERE externalId='9900000000000000001'"); await run(); expect(target()).toMatchObject({ state: "done", error: null }); expect(live().filter((x) => x.postId).length).toBe(1);
  });
  it("taken down on TikTok: it stays in the results, marked as gone", async () => { const { target } = send(); await run(); (b.there.posts[0] as unknown as { platforms: { removedFromPlatformAt?: string }[] }).platforms[0]!.removedFromPlatformAt = new Date(b.w.clock.now).toISOString(); await sync("tiktok"); const p = rows("tiktok").find((x) => x.targetId === target().id)!; expect(p.goneAt).toBeGreaterThan(p.at); expect(p.goneAt).toBeLessThanOrEqual(b.w.clock.now); });
  it("the hub gave up, and later it turns out to be up: it becomes a post that went out", async () => {
    const { target } = send(); how({ end: "unsure", isLive: true }); await run(); expect(target().state).toBe("failed"); const p = b.there.posts[0]!, l = live()[0]!; p.status = "published"; Object.assign(p.platforms[0]!, { status: "published", platformPostId: l.id, platformPostUrl: l.url, publishedAt: new Date(AT).toISOString(), error: null }); await sync("tiktok"); expect(target().state).toBe("checking"); expect(rows("tiktok").some((x) => x.externalId === l.id)).toBe(false); await run(); expect(target()).toMatchObject({ state: "done", error: null, externalId: l.id }); expect(rows("tiktok").filter((x) => x.externalId === l.id).length).toBe(1);
  });
  it("cancelled in the hub after nobody knew, and up all the same: it shows in the results instead of being a secret", async () => {
    const { target } = send(); how({ end: "unsure", isLive: true }); await run(); b.w.as(harry, "post.cancel", { id: target().postId }); await run(); expect(target().state).toBe("cancelled"); const p = b.there.posts[0]!, l = live()[0]!; p.status = "published"; Object.assign(p.platforms[0]!, { status: "published", platformPostId: l.id, platformPostUrl: l.url, publishedAt: new Date(AT).toISOString(), error: null }); await sync("tiktok"); expect(rows("tiktok").find((x) => x.externalId === l.id)).toMatchObject({ source: "found", targetId: null }); expect(target().state).toBe("cancelled");
  });
  it("mended over there: a post that was waiting for it goes on at once", async () => {
    const { target } = send(); how({ lost: ["teamclips"] }); await run({ to: AT - 6 * MIN }); expect(target().error).toMatch(/^TikTok signed the hub out/); how(null); const next = () => one<{ runAt: number }>(b.w.db, "SELECT runAt FROM jobs WHERE id=?", `post.step:${target().id}`)!.runAt; b.w.clock.now = AT - 6 * MIN; expect(next()).toBeGreaterThan(b.w.clock.now);
    b.w.hub("account.back", { id: b.a.tiktok.id }); expect(next()).toBe(b.w.clock.now); expect(acc("tiktok").state).toBe("ok"); await run({ to: AT - 5 * MIN }); expect(target()).toMatchObject({ state: "ready", error: null }); await run(); expect(target().state).toBe("done");
  });
  it("signed out over there: the account says so, and once it is mended there the next reading puts it right by itself", async () => {
    how({ lost: ["teamclips"] }); await sync("tiktok"); expect(acc("tiktok")).toMatchObject({ state: "lost", stateNote: "TikTok signed the hub out of Clips on tiktok. Connect it again on Accounts." }); how(null); await sync("tiktok"); expect(acc("tiktok")).toMatchObject({ state: "ok", stateNote: null });
  });
  it("no answer: says so, keeps what it had, and nothing breaks half way through the older days", async () => {
    await sync("tiktok"); const had = rows("tiktok").map((x) => x.views); how({ refuse: "down", all: true }); b.w.clock.now += HOUR; await sync("tiktok"); expect(acc("tiktok").syncNote).toBe("The posting service didn't answer."); expect(rows("tiktok").map((x) => x.views)).toEqual(had);
    how(null); let n = 0; b.net.before = (_m, p) => { if (/metrics\/posts$/.test(p) && ++n === 4) throw new TypeError("fetch failed"); }; await sync("tiktok", true); expect(acc("tiktok").syncNote).toBe("The posting service didn't answer."); b.net = {}; await sync("tiktok"); expect(acc("tiktok").syncNote).toBe(null);
  });
  it("zeros and odd values become a number, or stay empty", () => {
    expect(numbersOf("tiktok", { views: 0, likes: 0, saves: 0 }, 30)).toMatchObject({ views: 0, likes: 0, saves: 0 }); expect(numbersOf("tiktok", { views: 50, saves: 0, averageWatchTime: 12_000 }, 30)).toMatchObject({ saves: null, avgSeconds: 12, avgPct: 0.4 }); expect(numbersOf("tiktok", { views: 50, averageWatchTime: 14, totalWatchTime: 600_000 }, null)).toMatchObject({ avgSeconds: 14, avgPct: null, minutes: 10 }); expect(numbersOf("tiktok", { views: "many", likes: -3, comments: null } as never, 30)).toMatchObject({ views: null, likes: null, comments: null });
  });
});

describe("a message from the service only makes the hub look sooner", () => {
  const heard = (o: { message: string; targetId?: string; platform?: "tiktok" | "x"; externalId?: string }) => b.w.hub("service.heard", o) as { looks: number };
  it("a post on its way is looked at right now, once per message, and nothing in the message is believed", async () => {
    const { target } = send(); how({ end: "stuck" }); await run({ to: AT + 10 * MIN }); expect(target().state).toBe("checking"); const at = () => one<{ runAt: number }>(b.w.db, "SELECT runAt FROM jobs WHERE id=?", `post.step:${target().id}`)!.runAt; expect(at()).toBeGreaterThan(b.w.clock.now); expect(heard({ message: "m1", targetId: target().id })).toEqual({ looks: 1 }); expect(at()).toBe(b.w.clock.now); expect(target().state).toBe("checking");
    await run({ to: b.w.clock.now }); expect(heard({ message: "m1", targetId: target().id })).toEqual({ looks: 0 }); expect(at()).toBeGreaterThan(b.w.clock.now); expect(heard({ message: "m2", targetId: "t_nobody" })).toEqual({ looks: 0 });
  });
  it("one that isn't due yet is not started by it", () => { const { target } = send(); expect(heard({ message: "m1", targetId: target().id })).toEqual({ looks: 0 }); expect(b.w.jobs().filter((j) => j.kind === "post.step").every((j) => j.runAt > b.w.clock.now)).toBe(true); });
  it("about an account: its numbers are read soon, but only for that one", () => { b.w.db.run("DELETE FROM jobs"); expect(heard({ message: "m1", platform: "tiktok", externalId: "tt-9999" })).toEqual({ looks: 0 }); expect(heard({ message: "m2", platform: "tiktok", externalId: "tt-1001" })).toEqual({ looks: 1 }); expect(b.w.jobs().map((j) => [j.kind, j.key])).toEqual([["account.sync", b.a.tiktok.id]]); });
  it("nobody but the hub itself may say it", () => { expect(() => b.w.as(harry, "service.heard", { message: "m1" })).toThrow(); expect(() => b.w.as(harry, "account.back", { id: b.a.tiktok.id })).toThrow(); });
});

/* ------------------------------------------------ putting an account away */
describe("an account that is put away", () => {
  const gone = () => !b.there.accounts.some((x) => x.id === "acc_tt"), away = () => b.w.as(harry, "account.archive", { id: b.a.tiktok.id }), jobs = () => b.w.jobs().filter((j) => j.kind === "account.bye"), bye = (o: { to?: number } = {}) => run({ ...o, kinds: ["account.bye"] });
  const asks = () => b.ctx.log.filter((x) => x.method === "DELETE" && x.path === "/accounts/acc_tt").length;
  it("the service forgets the sign-in as well, and the sealed login is nowhere in the hub any more", async () => { away(); expect(gone()).toBe(false); await bye(); expect(gone()).toBe(true); expect(jobs()).toEqual([]); expect(b.w.db.all("SELECT 1 FROM secrets WHERE name=?", `account:${b.a.tiktok.id}`)).toEqual([]); expect(b.there.accounts.map((x) => x.id)).toEqual(["acc_x"]); });
  it("no answer: a few more tries over some hours, then it stops, and forgets the login too", async () => { away(); how({ refuse: "down", all: true }); await bye(); expect(asks()).toBe(6); expect(jobs()).toEqual([]); expect(gone()).toBe(false); });
  it("the answer got lost: gone is gone", async () => { away(); let n = 0; b.net.after = (m) => { if (m === "DELETE" && !n++) throw new TypeError("fetch failed"); }; await bye(); expect(gone()).toBe(true); expect(asks()).toBe(2); });
  it("joined again before it happened: nothing is taken away", async () => { away(); how({ refuse: "down", all: true }); await bye({ to: b.w.clock.now + MIN }); how(null); b.w.hub("account.joined", { platform: "tiktok", how: "service", externalId: "tt-1001", name: "Team Clips", personId: harry.personId, sealed: seal(SECRET, "sp1/tiktok/tt-1001", { accountId: "acc_tt", profileId: "prof_kib" }) }); expect(jobs()).toEqual([]); await bye(); expect(gone()).toBe(false); expect(asks()).toBe(2); });
  it("an account with a post on its way can't be put away, so nothing there is cut off", () => { send(); expect(away).toThrow(/has a post on its way/); expect(jobs()).toEqual([]); });
});

/* ------------------------------------------------ the worst day */
describe("the program dies in the middle, and a new one takes over", () => {
  /** One whole story. It dies once, at moment `k` (just before that change or call worked, or just after). Gives how many moments it lived. */
  async function story(k: number, after: boolean, o: Pick, mood: Record<string, unknown> | null) {
    b = open(); const { target } = send(o); how(mood ? { ...mood } : null); const l: Life = { left: k, after, dead: false, seen: 0 }; b.life = l;
    try { await run({ e: engine(l) }); } catch (x) { if (!(x instanceof Dead)) throw x; }
    if (l.dead) { b.life = forever(); await run(); } return { t: target(), dead: l.dead, seen: l.seen };
  }
  it.each([
    ["a TikTok video", {}, null], ["a post on X", { platforms: ["x"] }, null], ["while the answer got lost too", {}, { cut: true }], ["while the service has errors too", {}, { refuse: "error", times: 1 }], ["with a slow link", {}, { linkAfter: 45 * SEC }],
  ] as [string, Pick, Record<string, unknown> | null][])("after every single step: %s", async (_n, o, mood) => {
    for (const after of [false, true]) for (let k = 1; ; k++) {
      const { t, dead } = await story(k, after, o, mood), at = `died ${after ? "after" : "before"} moment ${k}`; expect(live().length, at).toBe(1); expect(t, at).toMatchObject({ state: "done", error: null, externalId: live()[0]!.id, link: live()[0]!.url }); expect(b.w.jobs(), at).toEqual([]); expect(made().every((x) => x.key === made()[0]!.key) || live().length === 1, at).toBe(true); if (!dead) break; expect(k).toBeLessThan(400);
    }
  });
  it("after every single step of a post that has to be taken back: nothing is left there to go out later", async () => {
    for (const after of [false, true]) for (let k = 1; ; k++) { const { t, dead } = await story(k, after, {}, { end: "held", why: "account_inactive" }), at = `died ${after ? "after" : "before"} moment ${k}`; expect(t.state, at).toBe("failed"); expect(b.there.posts.every((p) => p.deleted), at).toBe(true); b.w.clock.now += 2 * DAY; expect(live(), at).toEqual([]); if (!dead) break; }
  });
});

describe("a very bad week, made up at random", () => {
  const dice = (seed: number) => { let s = seed * 2654435761; const r = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; return { r, n: (k: number) => Math.floor(r() * k), one: <V,>(a: readonly V[]): V => a[Math.floor(r() * a.length)]! }; };
  /** Lost calls, errors, crashes, odd endings, and people who cancel, move, rewrite and try again. In the end: never twice, and the hub never says anything untrue. */
  async function week(seed: number) {
    b = open(); told = new Set(); const d = dice(seed), on = d.one(["tiktok", "x"] as const), s = send({ platforms: [on], cover: d.r() < 0.3 }), log: string[] = [], bad = d.r() * 0.35; let calm = false;
    const mood = () => { const end = d.one(["out", "out", "out", "out", "failed", "unsure", "trouble", "held", "queued", "cancelled"]); how(calm ? null : { end, isLive: d.r() < 0.5, ...(end === "held" ? { why: d.one(["account_inactive", "payment_required", "account_parked"]) } : {}), wait: d.one([5, 60, 600]), linkAfter: d.one([0, 1500, 5 * MIN, 9 * DAY]), behind: d.one([0, 0, 0, 1, 7, 14]), ...(d.r() < 0.3 ? { refuse: d.one(["busy", "down", "error", "payment", "platform", "later", "twice"]), times: 1 + d.n(4) } : {}), ...(d.r() < 0.3 ? { cut: 1 + d.n(2) } : {}) }); };
    b.net.before = () => { if (!calm && d.r() < bad) throw new TypeError("fetch failed"); }; b.net.after = () => { if (!calm && d.r() < bad) throw new TypeError("fetch failed"); };
    const person = () => {
      const t = s.target(), act = <V,>(what: string, fn: () => V) => { try { fn(); log.push(what); } catch (x) { if ((x as Error).name !== "Oops") throw x; log.push(`${what} (not allowed)`); } }, w = b.w, at = w.clock.now + d.one([MIN, HOUR, 5 * HOUR]);
      if (t.state === "failed") {
        // Told to look first, a person looks. Some press Try again without looking. When nobody ever answered, the hub looks once more by the old name. When TikTok itself didn't know, the hub looks there for them and asks once more. Then they do look.
        const there = live().find((x) => x.ref.includes(`-${t.id}-`)), blind = d.r() < 0.5 && (!!(t.step as { gone?: boolean } | null)?.gone || (on === "tiktok" && /didn't say|had a problem|has this already/.test(t.error ?? ""))); if (/look on /i.test(t.error ?? "") && there && !blind) return act("it is there", () => w.as(harry, "post.handDone", { targetId: t.id, link: there.url }));
        return act("try again", () => press(harry, "post.retry", { targetId: t.id, ...(d.r() < 0.4 ? { at } : {}) }));
      }
      const k = d.n(10); if (k < 2) act("move", () => w.as(harry, "post.move", { id: t.postId, at })); else if (k < 4) act("words", () => w.as(harry, "post.words", { targetId: t.id, words: { caption: `Words ${d.n(99)}` } })); else if (k === 4) act("cancel", () => w.as(harry, "post.cancel", { id: t.postId })); else if (k === 5) act("new version", () => { const v = w.upload(harry, s.v.id, { seconds: 30 + d.n(20) }); w.as(harry, "post.version", { id: t.postId, versionId: v.id }); });
    };
    week.log = log; mood(); let e = engine();
    const check = () => { const t = s.target(); log.push(`   ${t.state}${t.error ? `: ${t.error}` : ""} | ${JSON.stringify(t.step)?.slice(0, 150)}`); honest(t); };
    for (let i = 0; i < 40; i++) {
      if (d.r() < 0.5) { const l: Life = { left: 1 + d.n(25), after: d.r() < 0.5, dead: false, seen: 0 }; b.life = l; e = engine(l); } else e = engine((b.life = forever()));
      try { await run({ e, to: b.w.clock.now + d.one([5 * SEC, MIN, 20 * MIN, 2 * HOUR]) }); } catch (x) { if (!(x instanceof Dead)) throw x; log.push("died"); } b.life = forever(); check(); if (d.r() < 0.4) mood(); if (d.r() < 0.5) { person(); check(); } b.w.clock.now += d.one([0, SEC, MIN, 30 * MIN]);
    }
    calm = true; how(null); b.net = {}; b.w.clock.now += MIN; await run({ to: b.w.clock.now + 4 * DAY }); check(); const t = s.target(); if (!states("done", "failed", "cancelled").includes(t.state)) expect(`${t.state}, ${b.w.in((c) => c.t.posts.get(t.postId))!.state}`).toMatch(/^(waiting|preparing|ready), draft$/);
    // Nothing of ours is left over there, waiting to go out by itself later.
    b.w.clock.now += 3 * DAY; honest(s.target()); return { t, log };
  }
  week.log = [] as string[];
  /** 60 every time. For a long run by hand: WEEKS=3000 npx vitest run tests/service.test.ts -t "bad week" */
  it("all of them", async () => {
    const ends: Record<string, number> = {}, many = Number(process.env.WEEKS ?? 60);
    for (let seed = 1; seed <= many; seed++) { let r; try { r = await week(seed); } catch (x) { (x as Error).message = `week ${seed}: ${(x as Error).message}\n${week.log.join("\n")}`; throw x; } ends[r.t.state] = (ends[r.t.state] ?? 0) + 1; }
    expect(ends.done).toBeGreaterThan(many / 2);
  }, 1_200_000);
});
