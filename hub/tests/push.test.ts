/**
 * Messages to phones, all the way round: signing in, switching them on, something happens, the clock sends, the woken phone asks. The real
 * front door, address book and profiles on databases in memory, with pretend message services that check every signature.
 */
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../worker/env";
import { PHONE, type ActionName, type ArgsOf, type QueryName, type ResultOf } from "../worker/core/areas";
import { HUB, type Actor, type Ctx } from "../worker/core/kit";
import { targetByHand, targetFailed } from "../worker/core/posts";
import { NEEDS, type News } from "../worker/core/push";
import { nextJobAt } from "../worker/engine/index";
import type { Engine } from "../worker/engine/engine";
import { newPushKey, vapid } from "../worker/engine/push";
import type { Reply } from "../worker/lib/reply";
import type * as T from "../shared/types";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(readonly ctx: unknown, readonly env: unknown) {} } }));
Object.assign(globalThis, { WebSocketRequestResponsePair: class {} });
const { default: app, Directory, Space } = await import("../worker/index");
const SITE = "https://hub.test", SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR, START = Date.parse("2026-12-28T10:00:00Z"), PW = "purple lemon train";
interface PushCtx { save: Record<string, unknown>; how: { push?: Record<string, unknown> }; now(): number }
interface Got { host: string; path: string; urgency: string; topic: string; ttl: number; at: number }
const pretend = (await import(new URL("../scripts/pretend/push.mjs", import.meta.url).href)) as { hosts: Record<string, (req: Request, url: URL, ctx: PushCtx) => Promise<Response>>; wrongWith(header: string | null, aud: string, now: number): Promise<string | null>; stateOf(ctx: PushCtx): { got: Got[]; keys: Record<string, string> } };

/* ------------------------------------------------ the whole hub in a box */
const memory = () => { const d = new DatabaseSync(":memory:"); let deep = 0; return {
  sql: { exec: (q: string, ...a: (string | number | null)[]) => { const rows = d.prepare(q).all(...a); return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator](), rowsRead: rows.length, rowsWritten: 0 }; } },
  transactionSync: <R,>(fn: () => R): R => { const n = `s${deep++}`; d.exec(`SAVEPOINT ${n}`); try { const r = fn(); d.exec(`RELEASE ${n}`); return r; } catch (e) { d.exec(`ROLLBACK TO ${n}`); d.exec(`RELEASE ${n}`); throw e; } finally { deep--; } },
  getAlarm: async () => null, setAlarm: async () => undefined, deleteAlarm: async () => undefined,
}; };
const object = (storage: unknown) => ({ storage, setWebSocketAutoResponse() {}, blockConcurrencyWhile: (fn: () => Promise<void>) => fn(), getWebSockets: () => [] }) as never;
interface Site { engine: Engine; alarm(): Promise<void>; run(who: Actor, name: string, args: unknown): Promise<Reply<unknown>> }
interface Bench { env: Env; dir: InstanceType<typeof Directory>; store: Map<string, unknown>; spaces: Map<string, Site>; ctx: PushCtx; calls: { url: string; init: RequestInit }[]; net: { before?: (url: URL) => unknown; after?: (url: URL) => unknown }; cookie: Record<string, string>; people: Record<string, string>; id: Record<string, string> }
let b: Bench; const logs: string[] = [];
const start = (id: string) => { if (!b.store.has(id)) b.store.set(id, memory()); const s = new Space(object(b.store.get(id)), b.env) as unknown as Site; b.spaces.set(id, s); return s; };

async function api(who: string | null, path: string, body?: unknown, head: Record<string, string> = {}): Promise<{ status: number; value: unknown; message?: string; cookie: string | null; text: string }> {
  const r = await app.fetch!(new Request(`${SITE}${path}`, { method: body === undefined ? "GET" : "POST", headers: { ...(who ? { cookie: `__Host-hub=${b.cookie[who] ?? who}` } : {}), ...(body === undefined ? {} : { origin: SITE, "content-type": "application/json" }), ...head }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }) as never, b.env, { waitUntil() {} } as never);
  const text = await r.text(), j = JSON.parse(text || "null") as { value?: unknown; message?: string }; return { status: r.status, value: j?.value, message: j?.message, cookie: /__Host-hub=([^;]*)/.exec(r.headers.get("set-cookie") ?? "")?.[1] ?? null, text };
}
const book = (who: string, name: string, args: unknown) => api(who, "/api/hub/ask", { do: name, with: args });
/** Switches messages on, the way the settings page does. The end of its address is the phone's name in these tests. */
const phone = async (who: string, name: string, host = "fcm.googleapis.com/fcm/send") => { expect((await api(who, "/api/push/key")).status).toBe(200); const r = await book(who, "phones.add", { endpoint: `https://${host}/${name}`, name }); expect(r.message ?? r.status).toBe(200); };
const news = async (who: string) => { const r = await api(who, "/api/push/news"); expect(r.message ?? r.status).toBe(200); return r.value as News[]; };

const site = (n = "Knowitball") => b.spaces.get(b.id[n]!)!, inside = <R,>(fn: (c: Ctx) => R, n?: string): R => site(n).engine.within(fn);
const actor = (name: string, o: Partial<Actor> = {}): Actor => ({ personId: b.people[name]!, name, via: "site", role: name === "Vee" ? "viewer" : name === "Sam" ? "member" : "owner", canApprove: name === "Harry" || name === "Mikey", label: null, only: null, ...o });
async function does<N extends ActionName | QueryName>(who: Actor, name: N, args: ArgsOf<N>, n?: string): Promise<ResultOf<N>> { const r = await site(n).run(who, name, args); if (!r.ok) throw new Error(`${name}: ${r.message}`); return r.value as ResultOf<N>; }
let made = 0;
/** A video with a post, to by-hand accounts unless told otherwise. */
async function post(o: { title?: string; by?: Actor; at?: number; to?: T.Account["platform"][]; n?: string; draft?: boolean } = {}) {
  const by = o.by ?? actor("Harry"), h = actor("Harry"), v = await does(h, "video.create", { title: o.title ?? `Video ${++made}`, kind: "short", words: { caption: "A caption that is nobody's business" } }, o.n);
  const f = await does(h, "file.start", { name: "cut.mp4", type: "video/mp4", bytes: 5_000_000, what: { to: "version", videoId: v.id } }, o.n); await does(HUB, "file.ready", { id: f.id, bytes: 5_000_000, seconds: 40, width: 1080, height: 1920 }, o.n);
  const accounts: T.Account[] = []; for (const platform of o.to ?? ["facebook_profile"]) accounts.push(inside((c) => c.t.accounts.first("platform=? AND archivedAt IS NULL", platform), o.n) ?? (await does(h, "account.add", { platform, name: `Ours on ${platform}`, ...(platform === "facebook_profile" || platform === "other" ? {} : { byHand: true }) } as never, o.n) as T.Account));
  const p = await does(by, o.draft ? "post.prepare" : "post.send", { videoId: v.id, at: o.at ?? Date.now() + HOUR, accounts: accounts.map((a) => ({ accountId: a.id })) } as never, o.n) as T.PostView; return { v, p, targets: inside((c) => c.t.targets.where("postId=?", p.id), o.n) };
}
/** Something that takes a time to go wrong, on these accounts of a post. */
const fail = (id: string, n?: string) => inside((c) => targetFailed(c, c.t.targets.get(id)!, "TikTok said no because of a secret reason."), n);
/** Lets time pass. The clock of every profile goes off when it has something to do. */
async function until(to: number) {
  for (let i = 0; i < 2000; i++) {
    const due = [...b.spaces.values()].map((s) => ({ s, at: nextJobAt(s.engine.db) })).filter((x) => x.at != null && x.at <= to).sort((x, y) => x.at! - y.at!)[0]; if (!due) break;
    if (due.at! > Date.now()) vi.setSystemTime(due.at!); await due.s.alarm();
  } if (to > Date.now()) vi.setSystemTime(to);
}
const after = (ms: number) => until(Date.now() + ms), got = () => pretend.stateOf(b.ctx).got, names = () => got().map((x) => x.path.split("/").at(-1)!), how = (o: Record<string, unknown>) => { b.ctx.how.push = o; };

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: START }); logs.length = 0; made = 0; for (const k of ["log", "warn", "error"] as const) vi.spyOn(console, k).mockImplementation((...a) => { logs.push(a.map(String).join(" ")); });
  const files = new Map<string, unknown>(), store = new Map<string, unknown>(), spaces = new Map<string, Site>(), ctx: PushCtx = { save: {}, how: {}, now: () => Date.now() };
  const env = { SITE, HUB_SECRET: "only-for-the-tests-0123456789-0123456789", MEDIA: { put: async (k: string, v: unknown) => { files.set(k, v); return {}; }, get: async () => null, head: async () => null, list: async () => ({ objects: [] }), delete: async () => undefined }, DIRECTORY: { idFromName: () => "d", get: () => b.dir }, SPACE: { idFromName: (id: string) => id, get: (id: string) => b.spaces.get(id) ?? start(id) } } as unknown as Env;
  b = { env, dir: null as never, store, spaces, ctx, calls: [], net: {}, cookie: {}, people: {}, id: {} }; b.dir = new Directory(object(memory()), env);
  vi.stubGlobal("fetch", async (u: string, init: RequestInit) => { const url = new URL(u); b.calls.push({ url: u, init }); await b.net.before?.(url); const h = pretend.hosts[url.hostname]; if (!h) throw new Error(`an outside call to ${url.hostname}`); const r = await h(new Request(u, init), url, ctx); await b.net.after?.(url); return r; });
  const all = ["Harry", "Mikey", "Sam", "Vee"], in1 = all.map((name) => ({ name, role: name === "Vee" ? ("viewer" as const) : name === "Sam" ? ("member" as const) : ("owner" as const), canApprove: name === "Harry" || name === "Mikey" }));
  const r = await b.dir.setup({ admin: "Harry", people: ["Mikey", "Sam", "Vee"], spaces: [{ name: "Knowitball", people: in1 }, { name: "Harry", people: [in1[0]!] }], links: all }); b.people = r.people; b.id = r.spaces;
  for (const n of all) { const x = await api(null, "/api/invite/accept", { token: r.links[n]!.split("/in/")[1], name: n, login: n.toLowerCase(), password: PW }); expect(x.status).toBe(200); b.cookie[n] = x.cookie!; }
});
afterEach(() => { for (const s of [...got().map((x) => x.path), PW]) expect(logs.join("\n")).not.toContain(s.split("/").at(-1)); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/* ------------------------------------------------ who is asking */
describe("the hub's own key", () => {
  it("signs the way the standard says: proved with the standard's own example, and right for every service", async () => {
    const t = "eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiJ9.eyJhdWQiOiJodHRwczovL3B1c2guZXhhbXBsZS5uZXQiLCJleHAiOjE0NTM1MjM3NjgsInN1YiI6Im1haWx0bzpwdXNoQGV4YW1wbGUuY29tIn0.i3CYb7t4xfxCDquptFOepC9GAu_HLGkMlMuCGSK2rpiUfnK9ojFwDXb1JrErtmysazNjjvW2L9OkSSHzvoD1oA", k = "BA1Hxzyi1RUM1b5wjxsn7nGxAszw2u61m164i3MrAIxHF6YK5h4SDYic-dRuU_RCPCfA5aq9ojSwk5Y2EmClBPs", then = 1453523768_000 - HOUR;
    expect(await pretend.wrongWith(`vapid t=${t}, k=${k}`, "https://push.example.net", then)).toBeNull(); expect(await pretend.wrongWith(`vapid t=${t.slice(0, -4)}AAAA, k=${k}`, "https://push.example.net", then)).toBe("the signature isn't right"); expect(await pretend.wrongWith(`vapid t=${t}, k=${k}`, "https://push.example.net", then + 2 * HOUR)).toBe("run out");
    const mine = await newPushKey(); for (const e of ["https://fcm.googleapis.com/fcm/send/a:b", "https://web.push.apple.com/QOd", "https://updates.push.services.mozilla.com/wpush/v2/gAA", "https://wns2-ln2p.notify.windows.com/w/?token=BQY%2f"]) expect(await pretend.wrongWith(await vapid(mine, e, SITE, Date.now()), new URL(e).origin, Date.now())).toBeNull();
    const v = await vapid(mine, "https://web.push.apple.com/QOd", SITE, Date.now()), claims = JSON.parse(Buffer.from(v.split(".")[1]!, "base64url").toString()) as Record<string, unknown>; expect(claims).toEqual({ aud: "https://web.push.apple.com", exp: START / 1000 + 12 * 3600, sub: SITE }); expect(Buffer.from(/k=(.+)$/.exec(v)![1]!, "base64url").length).toBe(65);
  });
  it("uses one signature for an hour, then makes a new one", async () => { const k = await newPushKey(), e = "https://fcm.googleapis.com/x", one = await vapid(k, e, SITE, START); expect(await vapid(k, e, SITE, START + 59 * MIN)).toBe(one); expect(await vapid(k, e, SITE, START + 61 * MIN)).not.toBe(one); expect(await vapid(await newPushKey(), e, SITE, START)).not.toBe(one); });
  it("is made once, also when two people switch messages on at the same moment, and only its public half is ever given out", async () => {
    const [x, y] = await Promise.all([api("Harry", "/api/push/key"), api("Mikey", "/api/push/key")]), z = await api("Sam", "/api/push/key"); expect(x.value).toMatch(/^B[\w-]{86}$/); expect(y.value).toBe(x.value); expect(z.value).toBe(x.value); const e = site().engine, k = await e.app<{ public: string; private: JsonWebKey }>("push"); expect(k!.public).toBe(x.value); expect(k!.private.d).toBeTruthy();
    for (const p of ["/api/hub/apps", "/api/hub/ask"]) { const r = await api("Harry", p, { do: "hub.about", with: {} }); expect(r.status).toBe(200); expect(r.text).not.toContain("push"); expect(r.text).not.toContain(k!.private.d); } expect((await api("Harry", "/api/hub/app", { name: "push", value: null })).status).toBe(400); expect((await api("Harry", "/api/push/key")).value).toBe(x.value);
  });
  it("a hub with another master secret makes a new pair instead of breaking", async () => { const was = (await api("Harry", "/api/push/key")).value; (b.env as { HUB_SECRET: string }).HUB_SECRET = "another-master-secret-0123456789-0123456789"; const now = (await api("Harry", "/api/push/key")).value; expect(now).toMatch(/^B[\w-]{86}$/); expect(now).not.toBe(was); });
  it("only somebody who is signed in gets it", async () => { for (const p of ["key", "news"]) { expect((await api(null, `/api/push/${p}`)).status).toBe(401); expect((await api("made-up-cookie", `/api/push/${p}`)).status).toBe(401); } expect((await api("Harry", "/api/push/else")).status).toBe(400); });
});

/* ------------------------------------------------ from the event to the phone */
describe("a message goes out", () => {
  it("post by hand now: everybody who works there is woken, and the phone knows what to show", async () => {
    await phone("Harry", "h1"); await phone("Mikey", "m1", "web.push.apple.com"); await phone("Sam", "s1", "updates.push.services.mozilla.com/wpush/v2"); await phone("Vee", "v1"); const { v, targets } = await post({ title: "Guess the club", at: Date.now() + HOUR }); await after(HOUR - MIN); expect(got()).toEqual([]); await after(2 * MIN);
    expect(names().sort()).toEqual(["h1", "m1", "s1"]); expect(got()[0]).toMatchObject({ urgency: "high", topic: "hub-now", ttl: 43200 }); expect(got()[0]!.at - START).toBeLessThanOrEqual(HOUR + 10 * SEC);
    for (const n of ["Harry", "Mikey", "Sam"]) expect(await news(n)).toEqual([{ ids: [expect.stringMatching(/^[\w]+\.\d+$/)], tag: expect.stringContaining("hand_due"), title: "Post by hand now", line: `${n === "Harry" ? "Knowitball: " : ""}Guess the club on Facebook`, to: `/knowitball/calendar?hand=${targets[0]!.id}`, at: expect.any(Number), now: true }]); expect(await news("Vee")).toEqual([]); expect(v.title).toBe("Guess the club");
    expect((await book("Harry", "phones.list", {})).value).toMatchObject([{ name: "h1", okAt: expect.any(Number) }]);
  });
  it("carries no words at all: nothing in the body, and nothing of ours in the headers", async () => { await phone("Harry", "h1"); await post({ title: "Secret plan" }); await after(2 * HOUR); expect(b.calls.length).toBe(1); const { init } = b.calls[0]!; expect((init.body as Uint8Array).length).toBe(0); expect(init.redirect).toBe("manual"); expect(init.signal).toBeTruthy(); expect(Object.keys(init.headers as object).sort()).toEqual(["authorization", "topic", "ttl", "urgency"]); expect(JSON.stringify(init.headers)).not.toMatch(/Secret|knowitball/i); });
  it("what a phone shows is short: no caption, no reason, no signed link", async () => { await phone("Harry", "h1"); const { p, targets } = await post({ title: "Guess the club", to: ["tiktok"] }); fail(targets[0]!.id); await after(MIN); const [n] = await news("Harry"); expect(n).toMatchObject({ title: "Post failed", line: "Knowitball: Guess the club on TikTok", now: true, to: `/knowitball/video/${p.video.id}?tab=post` }); expect(JSON.stringify(n)).not.toMatch(/caption|secret|\/m\/|https:/i); });
  it("a draft that a chat made goes to the people who can say yes, also to the one whose chat it was", async () => { for (const [w, n] of [["Harry", "h1"], ["Mikey", "m1"], ["Sam", "s1"]] as const) await phone(w, n); const { p } = await post({ by: actor("Mikey", { via: "claude", label: "Mikey's Claude", canApprove: false }), draft: true, at: START + DAY }); await after(3 * MIN); expect(names().sort()).toEqual(["h1", "m1"]); expect((await news("Mikey"))[0]).toMatchObject({ title: "Post waiting for a yes", to: `/knowitball/video/${p.video.id}?tab=post`, now: false }); expect(got()[0]).toMatchObject({ urgency: "normal", topic: "hub" }); });
  it("the hub knows of everything that wakes a phone until when it needs somebody", () => { expect(Object.keys(NEEDS).sort()).toEqual([...PHONE, "post_draft"].sort()); });
  it("your own draft on the site buzzes nobody, one by somebody who can't say yes does", async () => { for (const [w, n] of [["Harry", "h1"], ["Sam", "s1"]] as const) await phone(w, n); await post({ draft: true, at: START + DAY }); await after(20 * MIN); expect(got()).toEqual([]); await post({ by: actor("Sam"), draft: true, at: START + DAY }); await after(20 * MIN); expect(names()).toEqual(["h1"]); });
  it("nobody has switched messages on: nothing is sent, and nothing is left behind", async () => { await post(); await after(2 * HOUR); expect(b.calls).toEqual([]); expect(site().engine.db.all("SELECT 1 FROM jobs WHERE kind LIKE 'push%'")).toEqual([]); });
  it("nothing going out today, at four in the afternoon", async () => { await phone("Harry", "h1"); await does(actor("Harry"), "account.add", { platform: "facebook_profile", name: "Harry" }); await until(START + 6 * HOUR + 5 * MIN); expect(names()).toEqual(["h1"]); expect((await news("Harry"))[0]).toMatchObject({ title: "Nothing going out today", to: "/knowitball/plan" }); const { p } = await post({ at: Date.now() + 2 * HOUR }); expect(p.state).toBe("approved"); expect(await news("Harry")).toEqual([]); });
});

describe("not more than one buzz for the same thing", () => {
  it("one post that has to be made by hand in three places is one buzz and one line", async () => { await phone("Mikey", "m1"); await post({ title: "Guess the club", to: ["facebook_profile", "tiktok", "x"] }); await after(2 * HOUR); expect(names()).toEqual(["m1"]); const n = await news("Mikey"); expect(n.map((x) => x.line)).toEqual(["Guess the club on Facebook and TikTok and X"]); expect(n[0]!.ids.length).toBe(3); });
  it("three accounts that fail within a few seconds are one buzz", async () => { await phone("Mikey", "m1"); const { targets } = await post({ to: ["tiktok", "x", "instagram"], at: START + DAY }); for (const t of targets) { fail(t.id); await after(5 * SEC); } await after(5 * MIN); expect(names()).toEqual(["m1"]); expect((await news("Mikey"))[0]!.ids.length).toBe(3); });
  it("a chat that prepares a whole week: one buzz two minutes after the last one", async () => { await phone("Harry", "h1"); const bot = actor("Harry", { via: "claude", label: "Harry's Claude", canApprove: false }); for (let i = 0; i < 6; i++) { await post({ by: bot, draft: true, at: START + (2 + i) * DAY }); await after(40 * SEC); } expect(got()).toEqual([]); await after(2 * MIN); expect(names()).toEqual(["h1"]); expect((await news("Harry")).length).toBe(6); await after(HOUR); expect(got().length).toBe(1); });
  it("a chat that goes on for half an hour: a buzz every ten minutes, not every minute", async () => { await phone("Harry", "h1"); const bot = actor("Harry", { via: "claude", label: "Harry's Claude", canApprove: false }); for (let i = 0; i < 30; i++) { await post({ by: bot, draft: true, at: START + 2 * DAY + i * HOUR }); await after(MIN); } await after(HOUR); expect(got().length).toBeGreaterThan(1); expect(got().length).toBeLessThanOrEqual(4); });
  it("what was sorted out before the message left buzzes nobody", async () => { await phone("Mikey", "m1"); const { targets } = await post({ to: ["facebook_profile"], at: START + HOUR }); await until(START + HOUR + SEC); inside((c) => c.t.targets.patch(targets[0]!.id, { state: "done" })); await after(HOUR); expect(got()).toEqual([]); });
  it("and it is gone from what a phone shows", async () => { await phone("Mikey", "m1"); const { p, targets } = await post(); await after(2 * HOUR); expect((await news("Mikey")).length).toBe(1); await does(actor("Sam"), "post.byHand" as never, { targetId: targets[0]!.id, link: "https://www.facebook.com/reel/1" } as never).catch(async () => { inside((c) => c.t.targets.patch(targets[0]!.id, { state: "done" })); }); expect(p.id).toBeTruthy(); expect(await news("Mikey")).toEqual([]); });
  it("a video that was put in the archive needs nobody any more", async () => { await phone("Mikey", "m1"); const { v, targets } = await post({ to: ["tiktok"], at: START + DAY }); fail(targets[0]!.id); await after(MIN); expect((await news("Mikey")).length).toBe(1); inside((c) => c.t.videos.patch(v.id, { archivedAt: c.now })); expect(await news("Mikey")).toEqual([]); });
  it("a new failure of the same post does buzz again: somebody pressed Try again and it went wrong once more", async () => { await phone("Mikey", "m1"); const { targets } = await post({ to: ["tiktok"], at: START + DAY }); fail(targets[0]!.id); await after(MIN); inside((c) => c.t.targets.patch(targets[0]!.id, { state: "waiting" })); await after(5 * MIN); fail(targets[0]!.id); await after(MIN); expect(names()).toEqual(["m1", "m1"]); expect((await news("Mikey")).length).toBe(1); });
});

describe("quiet at night", () => {
  const NIGHT = Date.parse("2026-12-29T02:00:00Z"), EIGHT = Date.parse("2026-12-29T08:00:00Z"), draft = (at: number) => post({ by: actor("Mikey", { via: "claude", label: "Mikey's Claude", canApprove: false }), draft: true, at });
  it("a draft at two in the night waits for eight, and all of the night is one buzz", async () => { await phone("Harry", "h1"); await until(NIGHT); await draft(NIGHT + DAY); await after(2 * HOUR); await draft(NIGHT + 2 * DAY); await until(EIGHT - SEC); expect(got()).toEqual([]); expect(await news("Harry")).toEqual([]); await until(EIGHT + MIN); expect(names()).toEqual(["h1"]); expect(got()[0]!.at).toBe(EIGHT); expect((await news("Harry")).length).toBe(2); });
  it("post by hand now and post failed don't wait, and leave the rest for the morning", async () => { await phone("Harry", "h1"); await until(NIGHT - HOUR); await draft(NIGHT + DAY); const { targets } = await post({ to: ["tiktok"], at: NIGHT + DAY }); await post({ at: NIGHT }); await until(NIGHT + MIN); expect(names()).toEqual(["h1"]); expect((await news("Harry")).map((n) => n.title)).toEqual(["Post by hand now"]); fail(targets[0]!.id); await after(MIN); expect(got().length).toBe(2); await until(EIGHT + MIN); expect(got().length).toBe(3); expect((await news("Harry")).map((n) => n.title).sort()).toEqual(["Post by hand now", "Post failed", "Post waiting for a yes"]); });
  it("from eleven sharp to eight sharp, on the profile's own clock, also when the clocks change", async () => {
    await phone("Harry", "h1"); const at = async (from: string, to: string) => { await until(Date.parse(from)); got().length = 0; await draft(Date.parse(from) + 3 * DAY); await until(Date.parse(to) + 5 * MIN); expect(got().map((x) => new Date(x.at).toISOString())).toEqual([new Date(Date.parse(to)).toISOString()]); };
    await at("2026-12-28T22:55:00Z", "2026-12-28T22:57:00Z"); await at("2026-12-29T22:59:00Z", "2026-12-30T08:00:00Z"); await at("2026-12-31T07:59:00Z", "2026-12-31T08:01:00Z"); /* the night to 28 March 2027 the clocks go forward: eight o'clock is seven in Greenwich */ await at("2027-03-27T23:30:00Z", "2027-03-28T07:00:00Z"); await at("2027-06-10T22:30:00Z", "2027-06-11T07:00:00Z");
  });
  it("sorted out during the night: no buzz in the morning", async () => { await phone("Harry", "h1"); await until(NIGHT); const { p } = await draft(NIGHT + DAY); await does(actor("Mikey"), "post.approve", { id: p.id, print: p.print } as never).catch(() => inside((c) => c.t.posts.patch(p.id, { state: "approved" }))); await until(EIGHT + HOUR); expect(got()).toEqual([]); });
});

describe("only for who it is for", () => {
  const due = async (n?: string) => { await post({ n }); await after(HOUR + MIN); };
  it("a profile's news only reaches its own people", async () => { await phone("Harry", "h1"); await phone("Mikey", "m1"); await due("Harry"); expect(names()).toEqual(["h1"]); expect(await news("Mikey")).toEqual([]); expect((await news("Harry"))[0]!.line).toMatch(/^Harry: /); });
  it("taken out of the profile: nothing more, and nothing to read either", async () => { await phone("Sam", "s1"); await phone("Mikey", "m1"); await post(); expect((await book("Harry", "people.remove", { space: b.id.Knowitball, personId: b.people.Sam })).status).toBe(200); await after(2 * HOUR); expect(names()).toEqual(["m1"]); expect((await api("Sam", "/api/push/news")).value).toEqual([]); });
  it("signed out on that phone, or from another one: it stays quiet", async () => {
    await phone("Mikey", "m1"); const second = (await api(null, "/api/login", { login: "mikey", password: PW })).cookie!; b.cookie.Mikey2 = second; await phone("Mikey2", "m2"); expect(((await book("Mikey", "phones.list", {})).value as unknown[]).length).toBe(2); await due(); expect(names().sort()).toEqual(["m1", "m2"]); got().length = 0;
    await api("Mikey2", "/api/logout", {}); await due(); expect(names()).toEqual(["m1"]); expect((await api("Mikey2", "/api/push/news")).status).toBe(401); expect(((await book("Mikey", "phones.list", {})).value as { name: string }[]).map((x) => x.name)).toEqual(["m1"]);
    got().length = 0; const third = (await api(null, "/api/login", { login: "mikey", password: PW })).cookie!; b.cookie.Mikey3 = third; await book("Mikey3", "me.signOutOthers", {}); await due(); expect(got()).toEqual([]);
  });
  it("somebody else signs in on the same phone: it is theirs from then on", async () => { await phone("Sam", "one"); await phone("Mikey", "one"); expect((await book("Sam", "phones.list", {})).value).toEqual([]); await due(); expect(names()).toEqual(["one"]); });
  it("a chat or a bot can't ask what a phone shows", async () => { const k = (await book("Harry", "keys.create", { space: b.id.Knowitball, label: "Harry's Claude", kind: "claude" })).value as { key: string }; const r = await api(null, "/api/s/key/run", { do: "push.news", with: {} }, { "x-hub-key": k.key }); expect(r.status).toBe(403); expect((await api(null, "/api/push/news", undefined, { "x-hub-key": k.key })).status).toBe(401); expect((await api(null, "/api/s/key/run", { do: "push.go", with: { event: 1 } }, { "x-hub-key": k.key })).status).toBe(403); expect((await api("Harry", `/api/s/${b.id.Knowitball}/run`, { do: "push.go", with: { event: 1 } })).status).toBe(403); });
});

describe("a phone keeps its place", () => {
  const at = (n: string) => `https://fcm.googleapis.com/fcm/send/${n}`, add = async (who: string, n: string, was?: string) => ((await book(who, "phones.add", { endpoint: at(n), ...(was ? { was: at(was) } : {}) })).value as { is: string }).is, list = async (who: string) => (await book(who, "phones.list", {})).value as { id: string; name: string | null; here: boolean; okAt: number | null }[];
  const due = async () => { got().length = 0; await post(); await after(HOUR + MIN); return names().sort(); }, again = async (as: string) => { b.cookie[as] = (await api(null, "/api/login", { login: "mikey", password: PW }, { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Safari/604.1" })).cookie!; };
  it("signing in again on it is enough: the browser says it is still there, and messages go on", async () => { await phone("Mikey", "m1"); await api("Mikey", "/api/logout", {}); expect(await due()).toEqual([]); await again("Mikey"); expect(await list("Mikey")).toEqual([]); expect(await add("Mikey", "m1", "m1")).toBe("on"); expect(await list("Mikey")).toMatchObject([{ here: true, name: "iPhone, Safari" }]); expect(await due()).toEqual(["m1"]); });
  it("taken out in Settings, here or from another device: it stays out", async () => { await phone("Mikey", "m1"); await again("Laptop"); const [f] = await list("Laptop"); expect(f).toMatchObject({ here: false }); await book("Laptop", "phones.remove", { id: f!.id }); expect(await add("Mikey", "m1", "m1")).toBe("out"); expect(await list("Mikey")).toEqual([]); expect(await due()).toEqual([]); expect(await add("Mikey", "m1")).toBe("on"); expect(await due()).toEqual(["m1"]); });
  it("a new address takes the place of the old one, also when the old one had stopped working", async () => { await phone("Mikey", "m1"); expect(await add("Mikey", "m2", "m1")).toBe("on"); expect((await list("Mikey")).length).toBe(1); expect(await due()).toEqual(["m2"]); how({ gone: ["m2"] }); expect(await due()).toEqual([]); expect(await list("Mikey")).toEqual([]); how({}); expect(await add("Mikey", "m2", "m2")).toBe("dead"); expect(await due()).toEqual([]); expect(await add("Mikey", "m3", "m2")).toBe("on"); expect(await due()).toEqual(["m3"]); expect((await list("Mikey")).length).toBe(1); });
  it("nobody can take a phone over by saying it was theirs", async () => { await phone("Mikey", "m1"); expect(await add("Sam", "s1", "m1")).toBe("out"); expect(await due()).toEqual(["m1"]); });
  it("ten for each person: the oldest makes room, the ones that no longer work first", async () => { for (let i = 0; i < 12; i++) { await phone("Mikey", `p${String(i).padStart(2, "0")}`); vi.setSystemTime(Date.now() + MIN); } await phone("Sam", "s1"); expect(await due()).toEqual([...Array.from({ length: 10 }, (_, i) => `p${String(i + 2).padStart(2, "0")}`), "s1"]); how({ gone: ["p07"] }); await due(); how({}); await phone("Mikey", "new"); const now = await due(); expect(now).toContain("p02"); expect(now).not.toContain("p07"); expect(now.length).toBe(11); });
});

describe("what the message services say back", () => {
  const due = async () => { await post(); await after(HOUR + MIN); }, kept = async () => ((await book("Mikey", "phones.list", {})).value as { name: string }[]).map((x) => x.name);
  it("a phone that is gone is taken out (404 and 410), and nothing else is", async () => {
    await phone("Mikey", "old"); await phone("Mikey", "older", "web.push.apple.com"); await phone("Mikey", "m1"); how({ gone: ["old", "older"] }); await due(); expect(b.calls.length).toBe(3); expect(await kept()).toEqual(["m1"]);
    for (const status of [400, 401, 403, 413, 301]) { how({ refuse: status }); const n = b.calls.length; await due(); expect([status, b.calls.length - n]).toEqual([status, 1]); expect(await kept()).toEqual(["m1"]); } expect(logs.filter((x) => x.includes("message service said")).length).toBe(5);
  });
  it("too busy: comes back when it was told to", async () => { await phone("Mikey", "m1"); how({ busy: 1, after: 600 }); await due(); expect(got()).toEqual([]); const asked = b.calls.length; await after(9 * MIN); expect(b.calls.length).toBe(asked); await after(2 * MIN); expect(names()).toEqual(["m1"]); });
  it("broken for a while: tried again, only for the phone that didn't get it", async () => { await phone("Mikey", "m1"); await phone("Harry", "h1"); how({ down: 2, only: "m1" }); await due(); expect(names()).toEqual(["h1"]); await after(5 * MIN); expect(names()).toEqual(["h1", "m1"]); await after(5 * HOUR); expect(got().length).toBe(2); });
  it("never answers: a few tries, then it stops, and the phone stays", async () => { await phone("Mikey", "m1"); b.net.before = () => { throw new TypeError("fetch failed"); }; await due(); await after(12 * HOUR); expect(b.calls.length).toBe(6); expect(await kept()).toEqual(["m1"]); expect(site().engine.db.all("SELECT 1 FROM jobs WHERE kind LIKE 'push%'")).toEqual([]); });
  it("sorted out while it was being tried again: it stops", async () => { await phone("Mikey", "m1"); how({ down: 9 }); const { targets } = await post(); await after(HOUR + MIN); const n = b.calls.length; inside((c) => c.t.targets.patch(targets[0]!.id, { state: "done" })); await after(6 * HOUR); expect(b.calls.length).toBe(n); });
  it("an address that isn't one of the four services is refused, and never called if it got in some other way", async () => {
    for (const bad of ["https://evil.example/x", "http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.example/x", "https://evil.example/fcm.googleapis.com/", "https://me@fcm.googleapis.com/x", "https://fcm.googleapis.com:444/x", "https://evilgoogleapis.com/x"]) expect([bad, (await book("Mikey", "phones.add", { endpoint: bad })).status]).toEqual([bad, 400]);
    await phone("Mikey", "m1"); (b.dir as unknown as { book: { db: { run(q: string): void } } }).book.db.run("UPDATE phones SET endpoint='https://evil.example/x'"); await due(); expect(b.calls).toEqual([]);
  });
  it("a phone that knew another key of ours is left alone, and works again once the hub was opened on it", async () => { await phone("Mikey", "m1"); await due(); pretend.stateOf(b.ctx).keys["/fcm/send/m1"] = "another"; got().length = 0; await due(); expect(got()).toEqual([]); expect(await kept()).toEqual(["m1"]); await phone("Mikey", "m2"); await due(); expect(names()).toEqual(["m2"]); });
});

describe("many phones, and a hub that is switched off half way", () => {
  const crowd = async (n: number) => { for (let i = 0; i < n; i++) await phone(["Harry", "Mikey", "Sam"][i % 3]!, `p${String(i).padStart(2, "0")}`); }, all = (n: number) => Array.from({ length: n }, (_, i) => `p${String(i).padStart(2, "0")}`);
  it("eight at a time, everybody once", async () => { await crowd(21); const at: number[] = [], e = site().engine; let was = 0; b.net.before = () => { at.push(e.calls); }; await post(); await until(START + HOUR + 6 * SEC); was = got().length; expect(names().sort()).toEqual(all(21)); expect(was).toBe(21); expect(Math.max(...at)).toBeLessThanOrEqual(50); await after(HOUR); expect(got().length).toBe(21); });
  it("one of them stuck: the others have theirs, and only that one is tried again", async () => { await crowd(12); how({ down: 3, only: "p05" }); await post(); await after(HOUR + 10 * SEC); expect(names().sort()).toEqual(all(12).filter((x) => x !== "p05")); await after(15 * MIN); expect(names().sort()).toEqual(all(12)); });
  it("stopped in the middle and started again: everybody hears of it, and nobody is told something new twice", async () => {
    await crowd(10); await post(); await until(START + HOUR + SEC); expect(got()).toEqual([]); vi.setSystemTime(START + HOUR + 10 * SEC); let n = 0; b.net.before = () => (++n === 5 ? new Promise(() => undefined) : undefined); void site().alarm(); await vi.waitFor(() => expect(n).toBeGreaterThanOrEqual(5)); await new Promise((r) => setTimeout(r, 30)); const first = names(); expect(first.length).toBeLessThan(10);
    b.net = {}; start(b.id.Knowitball!); await after(5 * MIN); expect([...new Set(names())].sort()).toEqual(all(10)); const ids = (await news("Mikey")).flatMap((x) => x.ids); expect(new Set(ids).size).toBe(1);
  });
  it("stopped right after it was decided: it still goes", async () => { await phone("Mikey", "m1"); await post(); await until(START + HOUR + SEC); vi.setSystemTime(START + HOUR + 10 * SEC); const real = b.dir.phonesOf.bind(b.dir); let asked = 0; b.dir.phonesOf = () => { asked++; return new Promise(() => undefined); }; void site().alarm(); await vi.waitFor(() => expect(asked).toBe(1)); expect(got()).toEqual([]); b.dir.phonesOf = real; start(b.id.Knowitball!); await after(5 * MIN); expect(names()).toEqual(["m1"]); });
});
