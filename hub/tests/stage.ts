/**
 * The real rules, the real send engine and the real platform files against the pretend platforms (scripts/pretend), with a clock that can be
 * moved and a hub that can die at any request. Nothing here can reach the internet: any other address stops the test.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { fileURLToPath } from "node:url";
import { afterStop, HANDLERS, nextJobAt, tick } from "../worker/engine/index";
import { CALLS, Engine, STEP_CALLS } from "../worker/engine/engine";
import { seal } from "../worker/lib/secret";
import { serveMedia } from "../worker/media";
import { targetsOf } from "../worker/core/posts";
import type { Door, Found, Joining } from "../worker/connect/door";
import type { Env } from "../worker/env";
import type * as T from "../shared/types";
import type { Kind } from "../shared/lists";
import { harry, world } from "./world";

export const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** Monday 28 December 2026 at six in the evening, in London. The world's clock starts at ten in the morning. */
export const AT = Date.parse("2026-12-28T18:00:00Z"), SIX = { day: "2026-12-28", time: "18:00" } as const;
export const KEYS: Record<string, Record<string, string>> = { google: { clientId: "1234-knowitball.apps.googleusercontent.com", clientSecret: "google-app-secret-in-tests" }, meta: { appId: "1112223334445", appSecret: "meta-app-secret-in-tests" } };

interface Pretend { base: string; ctx: { save: Record<string, any>; how: Record<string, any>; log: { method: string; host: string; path: string; query: Record<string, string>; body: string | null; bytes: number }[]; now: () => number }; stop: () => Promise<void> } // eslint-disable-line @typescript-eslint/no-explicit-any
/** Tests only ever talk to this machine. */
const outside = globalThis.fetch; let strayed: string[] = [];
globalThis.fetch = ((u: string | URL | Request, i?: RequestInit) => { const to = new URL(typeof u === "string" ? u : u instanceof URL ? u.href : u.url); if (to.hostname !== "127.0.0.1") { strayed.push(to.hostname); throw new Error(`a test tried to reach ${to.hostname}`); } return outside(u as string, i); }) as typeof fetch;

/** Everything the hub says out loud, to see that no secret is in it. */
const heard: string[] = []; for (const k of ["log", "info", "warn", "error"] as const) { console[k] = (...a: unknown[]) => { heard.push(a.map((x) => (x instanceof Error ? `${x.name}: ${x.message} ${x.stack ?? ""}` : typeof x === "string" ? x : JSON.stringify(x))).join(" ")); }; }
export const said = heard;

/** What the site tells robots: some platforms ask that before they fetch a file. */
const ROBOTS = () => readFileSync(fileURLToPath(new URL("../web/public/robots.txt", import.meta.url).href), "utf8");
class Bucket {
  readonly kept = new Map<string, { bytes: Buffer; type: string }>();
  async head(key: string) { const f = this.kept.get(key); return f ? { size: f.bytes.length, httpMetadata: { contentType: f.type }, httpEtag: `"${f.bytes.length}"`, uploaded: new Date(0), customMetadata: {} } : null; }
  async get(key: string, o?: { range?: { offset: number; length: number } }) { const f = this.kept.get(key); if (!f) return null; const b = o?.range ? f.bytes.subarray(o.range.offset, o.range.offset + o.range.length) : f.bytes; return { size: f.bytes.length, body: new Blob([new Uint8Array(b)]).stream(), arrayBuffer: async () => new Uint8Array(b).buffer }; }
  async delete(key: string | string[]) { for (const k of [key].flat()) this.kept.delete(k); }
}
export const shaOf = (b: Buffer) => createHash("sha256").update(b).digest("hex");
/** Bytes that are different for every file, so a test can see which one arrived. */
export const film = (size: number, name: string) => { const b = Buffer.alloc(size), h = createHash("sha256").update(name).digest(); for (let i = 0; i < size; i += 32) h.copy(b, i); return b; };
export const jpeg = (name: string) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), film(4000, name)]);

let groups = 0;
let shared: Promise<{ P: Pretend; site: Server; siteAt: string }> | null = null, media: ((req: Request, url: URL) => Promise<Response>) | null = null;
const servers = () => (shared ??= (async () => {
  const { pretend } = (await import("../scripts/pretend/index.mjs" as string)) as { pretend: (port: number) => Promise<Pretend> }, P = await pretend(0);
  const site = createServer(async (q, s) => { try { const url = new URL(q.url!, siteAt), h = new Headers(); for (const [k, v] of Object.entries(q.headers)) if (typeof v === "string") h.set(k, v); const r = url.pathname === "/robots.txt" ? new Response(ROBOTS()) : media ? await media(new Request(url, { method: q.method, headers: h }), url) : new Response("nothing", { status: 404 }); s.statusCode = r.status; r.headers.forEach((v, k) => s.setHeader(k, v)); s.end(Buffer.from(await r.arrayBuffer())); } catch (e) { s.statusCode = 500; s.end(String(e)); } });
  site.keepAliveTimeout = 600_000; await new Promise<void>((ok) => site.listen(0, "127.0.0.1", ok)); const siteAt = `http://127.0.0.1:${(site.address() as { port: number }).port}`; return { P, site, siteAt };
})());
export async function closeStage() { if (!shared) return; const { P, site } = await shared; await P.stop(); site.closeAllConnections(); await new Promise((ok) => site.close(ok)); }

/** When and how the hub dies: at its nth request to a platform from now on, just before it leaves or right after it was done there. Or the line drops, the platform has a hiccup, or the request takes five seconds to get there. */
export interface Trouble { at: number; how: "dies before" | "dies after" | "cut before" | "cut after" | "500" | "slow" }
/** The most outside calls one step of one job made, over all tests. */
export const most = { step: 0, run: 0, where: "" };
for (const kind of ["post.step", "post.hold", "post.tidy", "account.sync"]) { const was = HANDLERS[kind]!; HANDLERS[kind] = async (e, j) => { const from = e.calls; try { return await was(e, j); } finally { const n = e.calls - from; if (n > most.step) { most.step = n; most.where = kind; } if (e.calls > most.run) most.run = e.calls; } }; }

export type Stage = Awaited<ReturnType<typeof stage>>;
export async function stage(o: { size?: number } = {}) {
  const { P, siteAt } = await servers(), w = world(), bucket = new Bucket(); P.ctx.save = {}; P.ctx.log.length = 0; for (const k of Object.keys(P.ctx.how)) delete P.ctx.how[k]; P.ctx.now = () => w.clock.now; strayed = []; heard.length = 0;
  const env = { HUB_SECRET: "a-secret-only-for-tests-0123456789", SITE: siteAt, PRETEND: P.base, MEDIA: bucket, DIRECTORY: { idFromName: (n: string) => n, get: () => ({ appSealed: async (n: string) => (KEYS[n] ? seal("a-secret-only-for-tests-0123456789", `app/${n}`, KEYS[n]) : null) }) } } as unknown as Env; // The links were made on the test's own day, so whether one has run out goes by that clock too. By the real one these tests stopped working three days after the day they play on.
  media = (req, url) => { const was = Date.now; Date.now = () => w.clock.now; try { return serveMedia(req, env, url); } finally { Date.now = was; } };
  /** Requests to the platforms so far, over all lives of the hub. */
  let sent = 0, deaths = 0, lag = 0, plan: (Trouble & { from: number }) | null = null, fell: ((v: "died") => void) | null = null;
  function engine() {
    const e = new Engine(env, w.db, w.out, () => undefined, bucket as unknown as R2Bucket), real = e.fetch.bind(e); let dead = false; const never = () => new Promise<Response>(() => undefined);
    e.fetch = async (url, init, s) => {
      if (dead) return never(); const n = ++sent, x = plan && n - plan.from === plan.at ? plan : null; if (x) plan = null; const die = () => { dead = true; deaths++; fell?.("died"); return never(); };
      if (lag || x?.how === "slow") { w.clock.now += lag + (x?.how === "slow" ? 5 * SEC : 0); await pass(); } if (x?.how === "dies before") return die(); if (x?.how === "cut before") { e.calls++; throw new TypeError("fetch failed"); } if (x?.how === "500") { e.calls++; return /facebook\.com/.test(url) ? Response.json({ error: { message: "An unknown error has occurred.", type: "OAuthException", code: 1, is_transient: false, fbtrace_id: "Apretend" } }, { status: 500 }) : Response.json({ error: { code: 500, message: "Internal error encountered.", errors: [{ message: "Internal error encountered.", domain: "global", reason: "internalError" }], status: "INTERNAL" } }, { status: 500 }); }
      const r = await real(url, init, s); if (dead) return never(); if (x?.how === "dies after") return die(); if (x?.how === "cut after") throw new TypeError("fetch failed"); return r;
    };
    return e;
  }
  let e = engine(); const restart = () => { afterStop(w.db, w.clock.now); e = engine(); }, quietly = () => w.db.run("DELETE FROM jobs WHERE kind IN ('daily','file.remove','hook.send','push.send','swipe.look')");
  /** Runs what is due now. When the hub dies in the middle, it starts again. */
  const once = async () => { const died = new Promise<"died">((ok) => { fell = ok; }), end = await Promise.race([tick(e).then(() => "done" as const), died]); fell = null; if (end === "died") restart(); };
  /** Time passes on the platforms too: whatever had a timer goes out. */
  const pass = async () => { for (const at of ["accounts.google.com/time", "graph.facebook.com/time"]) await outside(`${P.base}/${at}`).then((r) => r.arrayBuffer()); };
  const to = async (until: number, sync = false) => { for (let i = 0; ; i++) { quietly(); if (!sync) w.db.run("DELETE FROM jobs WHERE kind='account.sync'"); const n = nextJobAt(w.db); if (n == null || n > until) break; if (i > 900) throw new Error(`the clock never comes to rest: ${JSON.stringify(w.jobs())} ${JSON.stringify(w.db.all("SELECT state,error,step FROM targets"))}`); w.clock.now = Math.max(w.clock.now, n); await once(); } w.clock.now = Math.max(w.clock.now, until); await pass(); };

  /** Joins an account the way a person does: through the door's own sign-in page. */
  async function join(door: Door, pick: Record<string, string> = {}, how: Partial<Joining> = {}, choose: (l: Found[]) => Found = (l) => l[0]!): Promise<T.Account> {
    const f = choose(await signIn(door, pick, how)), a = w.hub("account.joined", { platform: f.platform, how: door.how, externalId: f.externalId, name: f.name, handle: f.handle ?? null, url: f.url ?? null, pictureUrl: f.pictureUrl ?? null, can: f.can, personId: harry.personId, sealed: seal(env.HUB_SECRET, `sp1/${f.platform}/${f.externalId}`, f.login), endsAt: f.endsAt ?? null });
    return a;
  }
  const joining = (door: Door, how: Partial<Joining> = {}): Joining => ({ env, app: KEYS[door.app]!, back: `${siteAt}/connect/${door.app}/back`, state: "signed.state-1", space: { id: "sp1", handle: "knowitball", name: "Knowitball" }, person: { id: harry.personId, name: "Harry" }, platform: null, account: null, ...how });
  /** Follows the pretend sign-in page: `pick` is what the person ticks there. Gives back the address they land on. */
  async function visit(door: Door, pick: Record<string, string> = {}, how: Partial<Joining> = {}): Promise<{ j: Joining; q: URLSearchParams }> {
    const j = joining(door, how), start = new URL(await door.start(j)), page = await outside(start, { redirect: "manual" }), text = await page.text(); if (page.status !== 200) throw new Error(`the sign-in page said ${page.status}: ${text.replace(/<[^>]+>/g, " ").slice(-300)}`);
    const form = new URL(/<form[^>]*action="([^"]+)"/.exec(text)![1]!); for (const [k, v] of start.searchParams) form.searchParams.append(k, v); for (const [k, v] of Object.entries({ answer: "yes", ...pick })) form.searchParams.append(k, v);
    const r = await outside(form, { redirect: "manual" }), to = new URL(r.headers.get("location") ?? "x:none"); if (to.searchParams.get("state") !== j.state) throw new Error("the state didn't come back"); return { j, q: to.searchParams };
  }
  async function signIn(door: Door, pick: Record<string, string> = {}, how: Partial<Joining> = {}) { const was = Date.now; Date.now = () => w.clock.now; try { const { j, q } = await visit(door, pick, how); return await door.back(j, q); } finally { Date.now = was; } }

  /* things to post */
  const put = (id: string, bytes: Buffer, type: string) => { const f = w.in((c) => c.t.files.get(id))!; bucket.kept.set(f.key, { bytes, type }); return f; };
  function version(videoId: string, x: { size?: number; seconds?: number; width?: number; height?: number; name?: string; type?: string } = {}) { const size = x.size ?? o.size ?? 300_000, v = w.upload(harry, videoId, { ...x, bytes: size }), f = v.files[0]!; put(f, film(size, f), x.type ?? "video/mp4"); return v; }
  function picture(videoId: string, name = "cover.jpg", type = "image/jpeg") { const f = w.as(harry, "file.start", { name, type, bytes: 4004, what: { to: "cover", videoId } }), b = jpeg(f.id); w.hub("file.ready", { id: f.id, bytes: b.length, width: 1080, height: 1920 }); put(f.id, b, type); return { id: f.id, sha: shaOf(b) }; }
  /** One picture, or several that belong together. */
  function pictures(videoId: string, n = 1, x: { type?: string } = {}) {
    const type = x.type ?? "image/jpeg", group = `g${++groups}`, l = Array.from({ length: n }, (_, i) => { const f = w.as(harry, "file.start", { name: `picture ${i + 1}.jpg`, type, bytes: 4004, what: { to: "version", videoId, ...(n > 1 ? { group, index: i, of: n } : {}) } }); return { id: f.id, bytes: jpeg(f.id) }; });
    let v: T.Version | null = null; for (const f of l) { v = w.hub("file.ready", { id: f.id, bytes: f.bytes.length, width: 1080, height: 1350 }).version ?? v; put(f.id, f.bytes, type); } return { ...v!, sha: l.map((f) => shaOf(f.bytes)) };
  }
  interface Made { /** How many pictures, for a post with pictures. */ pictures?: number; title?: string; kind?: Kind; caption?: string; tags?: string[]; hashtags?: string[]; cover?: boolean; when?: { day: string; time: string } | { now: true }; options?: T.PostOptions; accounts: T.Account[]; file?: Parameters<typeof version>[1] }
  function post(x: Made) {
    const v = w.as(harry, "video.create", { title: x.title ?? "Why Arsenal can't defend corners", kind: x.kind ?? "short", words: { title: x.title ?? "Why Arsenal can't defend corners", caption: x.caption ?? "Watch the near post.", hashtags: x.hashtags ?? ["football", "arsenal"], tags: x.tags ?? ["arsenal", "corner kicks"] } }), ver = x.kind === "static" ? pictures(v.id, x.pictures) : version(v.id, x.file ?? (x.kind === "long" ? { seconds: 540, width: 1920, height: 1080 } : {})), cover = x.cover === false || x.kind === "static" ? null : picture(v.id);
    const p = w.as(harry, "post.send", { videoId: v.id, ...(x.when ?? SIX), accounts: x.accounts.map((a) => ({ accountId: a.id, ...(x.options ? { options: x.options } : {}) })) }), id = p.id;
    return { v, ver, cover, id, get: () => w.as(harry, "post.get", { id }), t: (i = 0) => w.in((c) => targetsOf(c, id)).find((t) => t.accountId === x.accounts[i]!.id)! };
  }
  const told = (kind = "post_failed") => w.db.all<{ text: string; data: string | null }>("SELECT text,data FROM events WHERE kind=? ORDER BY id", kind);
  /** No secret in anything that was said, kept or shown, apart from the sealed logins. */
  function leaks(): string[] {
    const g = P.ctx.save.google, m = P.ctx.save.meta, secret = [...Object.keys(g?.refresh ?? {}), ...Object.keys(g?.access ?? {}), ...Object.keys(g?.codes ?? {}), ...Object.keys(g?.sessions ?? {}), ...Object.keys(m?.tokens ?? {}), ...Object.keys(m?.codes ?? {}), KEYS.google!.clientSecret!, KEYS.meta!.appSecret!].filter((s) => s.length > 8), out: string[] = [];
    const tables = w.db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' AND name<>'secrets' AND sql NOT LIKE '%VIRTUAL%' AND name NOT LIKE '%\\_fts%' ESCAPE '\\'"), all: [string, string][] = [["the log", heard.join("\n")], ...tables.map((t): [string, string] => { try { return [t.name, JSON.stringify(w.db.all(`SELECT * FROM "${t.name}"`))]; } catch { return [t.name, ""]; } }), ["an address", P.ctx.log.map((l) => `${l.path}?${new URLSearchParams(l.query)}`).filter((l) => !/^\/(allow|dialog|o\/oauth2|v[\d.]+\/dialog|upload\/youtube\/v3\/videos\?uploadType=resumable&upload_id)/.test(l)).join("\n")]];
    for (const [where, text] of all) for (const s of secret) if (text.includes(s)) out.push(`${where} has a secret in it`); return [...new Set(out)];
  }
  const calls = (match: RegExp) => P.ctx.log.filter((l) => match.test(`${l.method} ${l.host}${l.path}`));
  return {
    w, P, env, bucket, how: P.ctx.how, get e() { return e; }, restart, to, pass, join, joining, visit, signIn, version, picture, pictures, post, told, leaks, calls,
    /** What went public on the pretend platform, in order. */ get went() { return ((P.ctx.save.google?.went ?? []) as { videoId: string; channelId: string; title: string; at: number; to: string; by: string }[]).filter((x) => x.to !== "private"); },
    get google() { return P.ctx.save.google; }, get meta() { return P.ctx.save.meta; }, get sent() { return sent; }, get deaths() { return deaths; }, /** Whether the trouble that was planned has happened. */ get struck() { return plan === null; },
    trouble(t: Trouble | null) { plan = t && { ...t, from: sent }; }, /** From now on every request takes this long to get there. */ slowly(ms: number) { lag = ms; }, strayed: () => strayed,
  };
}
export { CALLS, STEP_CALLS };
