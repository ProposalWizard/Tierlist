/**
 * Joining TikTok and X, from the button to the card: the real doors (index.ts), the real rules and a small browser that follows every
 * redirect, against the pretend posting service. And the messages the service sends: real ones, forged ones and old ones.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { harry, helper, START, viewer, world, type World } from "../../tests/world";
import { type Actor } from "../core/kit";
import { run } from "../core/areas";
import type { Env } from "../env";
import { attempt } from "../lib/reply";
import { seal, unseal } from "../lib/secret";
import type { Platform } from "../../shared/lists";
import type * as T from "../../shared/types";
import { connect } from "./index";
import { hookSecret, trueHook } from "./service";

const SITE = "https://hub.test", SECRET = "a secret that only exists in this test, long enough", KEY = "sk_pretend_0123456789", SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
interface Ctx { still: true; base: string; save: Record<string, unknown>; how: { service?: Record<string, unknown> }; now(): number }
interface AccountThere { id: string; platform: string; profileId: string; platformUserId: string; username: string; status: string; parked?: boolean }
interface State { profiles: { id: string; name: string; externalId: string | null }[]; accounts: AccountThere[]; connections: { id: string; profileId: string; status: string; accountIds: string[] }[]; webhooks: { url: string; secret: string; events: string[] }[] }
interface Message { url: string; body: string; headers: Record<string, string> }
const pretend = (await import(new URL("../../scripts/pretend/service.mjs", import.meta.url).href)) as { hosts: Record<string, (req: Request, url: URL, ctx: Ctx) => Promise<Response>>; stateOf(ctx: Ctx): State; message(ctx: Ctx, hook: { url: string; secret: string }, type: string, object: unknown, o?: { at?: number; id?: string; secret?: string }): Message };

interface Bench { spaces: Record<string, World>; ctx: Ctx; env: Env; there: State; calls: { method: string; path: string; body: Record<string, unknown> | null; key: string | null }[]; net: { before?: (method: string, path: string) => void }; keys: Record<string, string> }
let b: Bench;
const WHO: Record<string, Actor> = { "s-harry": harry, "s-sam": helper, "s-vee": viewer };
function open(): Bench {
  const one = world(), two = world(); two.hub("people.set", { space: { id: "sp2", handle: "harry", name: "Harry", colour: "#223344", tz: "Europe/London" }, people: [harry].map((p) => ({ id: p.personId, name: p.name, colour: "#1f7a4a", role: p.role, canApprove: p.canApprove })) }); two.clock = one.clock;
  const spaces: Record<string, World> = { sp1: one, sp2: two }, keys: Record<string, string> = { service: KEY }, ctx: Ctx = { still: true, base: "https://pretend.test", save: {}, how: {}, now: () => one.clock.now };
  const space = (id: string) => {
    const w = spaces[id]!; return {
      run: async (who: Actor, name: string, args: unknown) => attempt(() => run(w.db, who, { ...w.out, now: () => one.clock.now }, name as never, args as never).result),
      keep: async (name: string, sealed: string, endsAt: number) => { w.db.run("INSERT INTO secrets (name,sealed,hint,by,at,endsAt) VALUES (?,?,NULL,'hub',0,?)", name, sealed, endsAt); },
      kept: async (name: string) => w.db.all<{ sealed: string }>("SELECT sealed FROM secrets WHERE name=?", name)[0]?.sealed ?? null, forget: async (name: string) => { w.db.run("DELETE FROM secrets WHERE name=?", name); },
    };
  };
  const enter = async (t: string, id: string) => { const who = WHO[t]; return { ok: true, value: who && spaces[id] && (id === "sp1" || who === harry) ? { actor: who, space: { id, handle: id === "sp1" ? "knowitball" : "harry", name: id === "sp1" ? "Knowitball" : "Harry", tz: "Europe/London" } } : null }; };
  const env = { HUB_SECRET: SECRET, SITE, DIRECTORY: { idFromName: () => "d", get: () => ({ enter, appSealed: async (n: string) => (keys[n] ? seal(SECRET, `app/${n}`, { key: keys[n] }) : null), allSpaces: async () => Object.keys(spaces), everywhere: async (t: string) => (await Promise.all(Object.keys(spaces).map(async (id) => (await enter(t, id)).value))).filter(Boolean) }) }, SPACE: { idFromName: (id: string) => id, get: (id: string) => space(id) } } as unknown as Env;
  return { spaces, ctx, env, there: pretend.stateOf(ctx), calls: [], net: {}, keys };
}
beforeEach(() => {
  b = open(); vi.spyOn(Date, "now").mockImplementation(() => b.spaces.sp1!.clock.now); vi.spyOn(console, "warn").mockImplementation(() => undefined); vi.stubGlobal("setTimeout", (fn: () => void) => { queueMicrotask(fn); return 0; });
  vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
    const url = new URL(input), method = init.method ?? "GET", path = url.pathname.slice(3); if (url.origin !== "https://api.zernio.com") throw new Error(`an outside call to ${url.origin}`);
    b.calls.push({ method, path, body: typeof init.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : null, key: new Headers(init.headers).get("idempotency-key") }); b.net.before?.(method, path); return pretend.hosts["api.zernio.com"]!(new Request(url, init), url, b.ctx);
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** Somebody's browser. It keeps the hub's cookies and goes where it is sent. */
function browser(session: string | null = "s-harry") {
  const jar = new Map<string, string>();
  const hub = async (to: string, init: { method?: string; body?: unknown; ours?: boolean } = {}) => {
    const url = new URL(to, SITE), r = await connect(new Request(url, { method: init.method ?? "GET", headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") }, ...(init.body ? { body: JSON.stringify(init.body) } : {}) }), b.env, url, { session, ours: init.ours ?? true });
    for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(";")[0]!.split("=") as [string, string]; if (/Max-Age=0/.test(c)) jar.delete(k); else jar.set(k, v ?? ""); } return r;
  };
  /** Presses the button on the Accounts page. Gives the address they are sent to. */
  const press = async (platform: Platform, more: Record<string, string> = {}, space = "sp1") => { const r = await hub(`/connect/service?${new URLSearchParams({ space, platform, ...more })}`); expect(r.status).toBe(302); return r.headers.get("location")!; };
  /** On the sign-in page: picks somebody, or says no. Gives the address they are sent back to. */
  const say = async (page: string, what: string) => { const url = new URL(`${page.replace("https://pretend.test/zernio.com", "https://zernio.com")}/${what}`), r = await pretend.hosts["zernio.com"]!(new Request(url), url, b.ctx); return r.headers.get("location")!; };
  /** The page of ours where it ends, with the sentence that is shown there, if any. */
  const land = async (to: string) => { const r = await hub(to), at = new URL(r.headers.get("location") ?? SITE), said = jar.get("hub-said"); jar.delete("hub-said"); return { status: r.status, path: at.pathname, q: Object.fromEntries(at.searchParams), said: said ? decodeURIComponent(said) : null, page: r.status === 302 ? null : await r.text() }; };
  const connectAs = async (platform: Platform, who: string, more: Record<string, string> = {}, space = "sp1") => land(await say(await press(platform, more, space), `as?who=${who}`));
  return { hub, press, say, land, connectAs, jar };
}
const accounts = (space = "sp1") => b.spaces[space]!.in((c) => c.t.accounts.where("1=1 ORDER BY at, sort")), made = (path: string) => b.calls.filter((c) => c.method === "POST" && c.path === path);
const login = (a: T.Account, space = "sp1") => unseal<{ accountId: string; profileId: string }>(SECRET, `${space}/${a.platform}/${a.externalId}`, b.spaces[space]!.db.all<{ sealed: string }>("SELECT sealed FROM secrets WHERE name=?", `account:${a.id}`)[0]!.sealed);
/** A press that never gets as far as the sign-in page. The sentence the person reads. */
const stopped = async (platform: Platform, more: Record<string, string> = {}, who = "s-harry") => { const x = browser(who), to = new URL(await x.press(platform, more)), said = x.jar.get("hub-said"); expect(to.href).toBe(`${SITE}/knowitball/accounts?said=1`); return said ? decodeURIComponent(said) : null; };

describe("joining an account", () => {
  it("TikTok: a folder for this profile, the sign-in page, and back with a card that works", async () => {
    const r = await browser().connectAs("tiktok", "teamclips"), [a] = accounts(); expect(r).toMatchObject({ status: 302, path: "/knowitball/accounts", q: { joined: a!.id }, said: null });
    expect(a).toMatchObject({ platform: "tiktok", name: "Team Clips", handle: "@teamclips", url: "https://www.tiktok.com/@teamclips", how: "service", state: "ok", externalId: "tt-1001", connectedBy: "u_harry" }); expect(b.there.profiles).toMatchObject([{ name: "Knowitball", externalId: "sp1" }]);
    expect(login(a!)).toEqual({ accountId: b.there.accounts[0]!.id, profileId: b.there.profiles[0]!.id }); expect(b.spaces.sp1!.jobs().map((j) => j.kind)).toContain("account.sync");
    // What a screen or a chat can ask for never has the login in it.
    const shown = JSON.stringify(b.spaces.sp1!.as(harry, "accounts.list", {})); expect(shown).not.toContain(b.there.accounts[0]!.id); expect(shown).not.toContain(KEY);
  });
  it("X, and a second account of the same kind: the same folder is used again", async () => {
    const x = browser(); await x.connectAs("x", "samplayssport"); b.ctx.how.service = { card: true }; await x.connectAs("tiktok", "teamclips"); await x.connectAs("tiktok", "blockyfootball");
    expect(accounts().map((a) => [a.platform, a.name, a.url])).toEqual([["x", "Sam Plays Sport", "https://x.com/samplayssport"], ["tiktok", "Team Clips", "https://www.tiktok.com/@teamclips"], ["tiktok", "Blocky Football", "https://www.tiktok.com/@blockyfootball"]]);
    expect(b.there.profiles.length).toBe(1); expect(made("/profiles").length).toBe(1); expect(made("/connections").map((c) => c.body!.platform)).toEqual(["twitter", "tiktok", "tiktok"]);
  });
  it("the key goes in a header and is in no address and no body", async () => {
    const seen: string[] = [], real = globalThis.fetch; vi.stubGlobal("fetch", (u: string, i: RequestInit) => { seen.push(u, String(i.body ?? "")); expect(new Headers(i.headers).get("authorization")).toBe(`Bearer ${KEY}`); return real(u, i); });
    const x = browser(), page = await x.press("tiktok"); await x.land(await x.say(page, "as?who=teamclips")); expect(seen.length).toBeGreaterThan(8); expect(seen.join(" ") + page).not.toContain(KEY);
  });
  it("two people who start at the same moment get one folder, not two", async () => {
    const p = browser(), q = browser("s-sam"), pages = await Promise.all([p.press("tiktok"), q.press("x")]); expect(b.there.profiles.length).toBe(1); await p.land(await p.say(pages[0]!, "as?who=teamclips")); await q.land(await q.say(pages[1]!, "as?who=teamclips")); expect(accounts().map((a) => [a.platform, a.connectedBy])).toEqual([["tiktok", "u_harry"], ["x", "u_help"]]);
  });
  it("a folder that was thrown away over there is made again", async () => { const x = browser(); await x.press("tiktok"); b.there.profiles.length = 0; b.spaces.sp1!.clock.now += MIN; expect((await x.connectAs("tiktok", "teamclips")).q.joined).toBeTruthy(); expect(b.there.profiles.length).toBe(1); });
  it("a card made earlier for this account is filled in, not doubled", async () => { const card = b.spaces.sp1!.as(harry, "account.add", { platform: "tiktok", name: "Our clips" }), r = await browser().connectAs("tiktok", "teamclips", { account: card.id }); expect(r.q.joined).toBe(card.id); expect(accounts()).toMatchObject([{ id: card.id, state: "ok", externalId: "tt-1001", handle: "@teamclips" }]); });
});

describe("two profiles never mix", () => {
  it("each has a folder of its own, and sees only what is in it", async () => {
    const x = browser(); await x.connectAs("tiktok", "teamclips"); await x.connectAs("tiktok", "blockyfootball", {}, "sp2"); expect(b.there.profiles.map((p) => p.externalId)).toEqual(["sp1", "sp2"]); expect(accounts("sp1").map((a) => a.name)).toEqual(["Team Clips"]); expect(accounts("sp2").map((a) => a.name)).toEqual(["Blocky Football"]);
    expect(login(accounts("sp1")[0]!).profileId).not.toBe(login(accounts("sp2")[0]!, "sp2").profileId);
  });
  it("another profile's sign-in, pasted into our address, is refused", async () => {
    const x = browser(); await x.connectAs("tiktok", "teamclips"); const theirs = b.there.connections[0]!.id, back = new URL(await x.say(await x.press("tiktok", {}, "sp2"), "as?who=blockyfootball")); back.searchParams.set("connectionId", theirs); back.searchParams.set("accountId", b.there.accounts[0]!.id);
    expect((await x.land(back.href)).said).toBe("That sign-in was for something else, so nothing was connected. Start again from Accounts."); expect(accounts("sp2")).toEqual([]);
  });
  it("another profile's account number in the address does nothing", async () => { const x = browser(); await x.connectAs("tiktok", "teamclips"); const back = new URL(await x.say(await x.press("tiktok", {}, "sp2"), "as?who=blockyfootball")); back.searchParams.delete("connectionId"); back.searchParams.set("accountId", b.there.accounts[0]!.id); await x.land(back.href); expect(accounts("sp2").map((a) => a.name)).toEqual(["Blocky Football"]); });
  it("somebody who is only in one profile can't start for the other", async () => { const r = await browser("s-sam").hub("/connect/service?space=sp2&platform=tiktok"); expect(r.headers.get("location")).toBe(`${SITE}/`); expect(b.calls).toEqual([]); });
});

describe("joining again", () => {
  it("the same card, the same account over there: nothing new is made", async () => {
    const x = browser(); await x.connectAs("tiktok", "teamclips"); const was = accounts()[0]!, id = b.there.accounts[0]!.id; b.spaces.sp1!.hub("account.lost", { id: was.id, why: "TikTok signed the hub out." }); const r = await x.connectAs("tiktok", "teamclips", { account: was.id });
    expect(r.q.joined).toBe(was.id); expect(made("/connections")[1]!.body!.reconnectAccountId).toBe(id); expect(accounts()).toMatchObject([{ id: was.id, state: "ok", stateNote: null }]); expect(b.there.accounts.length).toBe(1); expect(login(accounts()[0]!).accountId).toBe(id);
  });
  it("signed in as somebody else: says so, and the card stays as it was", async () => { const x = browser(); await x.connectAs("tiktok", "teamclips"); const was = accounts()[0]!, r = await x.connectAs("tiktok", "blockyfootball", { account: was.id }); expect(r.said).toBe("You signed in to another account than the one on this card. Open TikTok, change to the right account, then connect again."); expect(accounts()).toEqual([was]); });
  it("taken away over there meanwhile: it is joined afresh, and the card and its results stay", async () => { const x = browser(); await x.connectAs("tiktok", "teamclips"); const was = accounts()[0]!; b.there.accounts.length = 0; const r = await x.connectAs("tiktok", "teamclips", { account: was.id }); expect(r.q.joined).toBe(was.id); expect(accounts().length).toBe(1); expect(login(accounts()[0]!).accountId).toBe(b.there.accounts[0]!.id); });
});

describe("when it doesn't work", () => {
  it.each([["no", "You closed the sign-in page, so nothing was connected."], ["no?why=missing_tiktok_permissions", "TikTok was told not to give the hub everything it needs. Connect again and leave every box ticked."], ["no?why=something_new_%3Cb%3E", "TikTok said no, so nothing was connected. Try again in a few minutes."]])("on the sign-in page: %s", async (what, says) => { const x = browser(), r = await x.land(await x.say(await x.press("tiktok"), what)); expect(r).toMatchObject({ path: "/knowitball/accounts", said: says }); expect(accounts()).toEqual([]); });
  it("TikTok itself was broken", async () => { const x = browser(), r = await x.land(`${await x.say(await x.press("tiktok"), "no")}&platform_error=server_error`); expect(r.said).toBe("TikTok had a problem on its side, so nothing was connected. Try again in a few minutes."); });
  it.each<[string, Record<string, unknown>, Platform, string]>([
    ["a wrong key", { refuse: "key", all: true }, "tiktok", "The posting service doesn't take the hub's key. Put in a new one on Settings, App keys."],
    ["a key that may only read", { refuse: "rights", all: true }, "tiktok", "The hub's key isn't allowed to do this at the posting service. Make a key with all rights on its website, and put it in on Settings, App keys."],
    ["X without a payment method", { refuse: "payment", all: true }, "x", "For X the posting service needs a payment method. Harry can add one on its website."], ["no billing at all", { refuse: "billing", all: true }, "tiktok", "The posting service needs a payment method. Harry can add one on its website."],
    ["down", { refuse: "down", all: true }, "tiktok", "The posting service didn't answer. Try again in a moment."], ["busy", { refuse: "busy", all: true }, "tiktok", "The posting service is busy. Try again in a minute."],
  ])("%s: a sentence that says what to do", async (_n, how, platform, says) => { b.ctx.how.service = how; expect(await stopped(platform)).toBe(says); expect(accounts()).toEqual([]); });
  it("the third account needs a payment method, and the hub never sets one up", async () => { const x = browser(); await x.connectAs("tiktok", "teamclips"); await x.connectAs("x", "teamclips"); expect(await stopped("tiktok")).toBe("The posting service has 2 accounts for free. For one more it needs a payment method. Harry can add one on its website."); expect(b.calls.some((c) => /billing|balance|payment|fund/i.test(c.path))).toBe(false); });
  it("no key in the hub yet, or someone who may only look", async () => { delete b.keys.service; expect(await stopped("tiktok")).toBe("The hub doesn't have its posting service key yet. Add it on Settings, App keys."); b.keys.service = KEY; expect(await stopped("tiktok", {}, "s-vee")).toBe("You can look here, but not connect accounts."); expect(b.calls).toEqual([]); });
  it("no network", async () => { b.net.before = () => { throw new TypeError("fetch failed"); }; expect(await stopped("tiktok")).toBe("The posting service didn't answer. Try again in a moment."); });
  it("the service needs a few seconds before it knows: the hub waits for it, but not for ever", async () => {
    const x = browser(), back = await x.say(await x.press("tiktok"), "as?who=teamclips"), c = b.there.connections[0]!; c.status = "awaiting_authorization"; let n = 0; b.net.before = (_m, p) => { if (/^\/connections\//.test(p) && ++n === 4) c.status = "connected"; }; expect((await x.land(back)).q.joined).toBeTruthy(); expect(n).toBe(4);
    const y = browser(), again = await y.say(await y.press("x"), "as?who=teamclips"); b.there.connections[1]!.status = "awaiting_authorization"; expect((await y.land(again)).said).toBe("X hasn't confirmed it yet. Wait a minute, then connect again."); expect(accounts().length).toBe(1);
  });
  it("it can't say how the sign-in went: only this profile's own accounts are offered, and somebody picks", async () => {
    const x = browser(); await x.connectAs("tiktok", "teamclips"); b.ctx.how.service = { card: true }; const back = new URL(await x.say(await x.press("tiktok"), "as?who=blockyfootball")); b.net.before = (_m, p) => { if (/^\/connections\//.test(p)) throw new TypeError("fetch failed"); }; back.searchParams.delete("accountId"); const r = await x.land(back.href); expect(r.q.choose).toBeTruthy();
    const list = (await (await x.hub(`/connect/found?space=sp1&id=${r.q.choose}`)).json()) as { value: { found: { name: string; already: string | null }[] } }; expect(list.value.found.map((f) => [f.name, !!f.already])).toEqual([["Team Clips", true], ["Blocky Football", false]]); expect(JSON.stringify(list)).not.toMatch(/acc_|prof_/);
    const p = await x.hub("/connect/pick", { method: "POST", body: { space: "sp1", id: r.q.choose, picks: [{ platform: "tiktok", externalId: "tt-1002" }] } }); expect(p.status).toBe(200); expect(accounts().map((a) => a.name)).toEqual(["Team Clips", "Blocky Football"]);
  });
  it("an account that is parked over there isn't joined", async () => { const x = browser(), back = await x.say(await x.press("tiktok"), "as?who=teamclips"); b.there.accounts[0]!.parked = true; b.there.accounts[0]!.status = "parked"; expect((await x.land(back)).said).toBe("The posting service has parked Team Clips. Harry can switch it on again on its website."); expect(accounts()).toEqual([]); });
  it("our own state comes back, wherever the service puts its words", async () => { const x = browser(), page = await x.press("tiktok"), to = String(made("/connections")[0]!.body!.redirectUrl); expect(to).toMatch(/^https:\/\/hub\.test\/connect\/service\/back\?state=[\w-]+\.[\w-]+&from=service$/); await x.say(page, "as?who=teamclips"); const c = b.there.connections[0]!; expect((await x.land(`${to}?connected=tiktok&connectionId=${c.id}&accountId=${c.accountIds[0]}`)).q.joined).toBeTruthy(); });
  it("another browser can't finish it", async () => { const x = browser(), back = await x.say(await x.press("tiktok"), "as?who=teamclips"), r = await browser("s-sam").land(back); expect(r.status).toBe(400); expect(r.page).toContain("Not connected"); expect(accounts()).toEqual([]); });
});

/* ------------------------------------------------ messages from the service */
const post = (m: Message, over: Record<string, string> = {}, body = m.body) => { const url = new URL(m.url); return connect(new Request(url, { method: "POST", headers: { ...m.headers, ...over }, body }), b.env, url, { session: null, ours: false }); };
describe("a message from the service", () => {
  /** A post that is out there and being watched, with its next look a while away. */
  async function watched() {
    await browser().connectAs("tiktok", "teamclips"); const w = b.spaces.sp1!, a = accounts()[0]!, v = w.as(harry, "video.create", { title: "Guess the club", kind: "short", words: { caption: "Who?" } }); w.upload(harry, v.id); const p = w.as(harry, "post.send", { videoId: v.id, at: START + HOUR, accounts: [{ accountId: a.id }] }), t = w.in((c) => c.t.targets.first("postId=?", p.id)!); w.clock.now = START + HOUR + MIN;
    const ref = `hub-sp1-${t.id}-1-gabc123`; w.db.run("UPDATE targets SET state='checking', step=? WHERE id=?", JSON.stringify({ n: 1, ref, asked: START + HOUR, id: "post_1" }), t.id); w.db.run("DELETE FROM jobs"); w.in((c) => c.job("post.step", t.id, w.clock.now + 20 * MIN));
    const at = () => w.db.all<{ runAt: number }>("SELECT runAt FROM jobs WHERE id=?", `post.step:${t.id}`)[0]!.runAt, say = (type: string, object: unknown, o: { at?: number; id?: string; secret?: string } = {}) => pretend.message(b.ctx, b.there.webhooks[0]!, type, object, o); return { w, t, ref, at, say };
  }
  it("the hub asks for them once, with a secret of its own that is written down nowhere", async () => { const x = browser(); await x.connectAs("tiktok", "teamclips"); await x.connectAs("x", "teamclips"); expect(b.there.webhooks).toMatchObject([{ url: `${SITE}/hook/service`, secret: hookSecret(b.env) }]); expect(hookSecret(b.env)).toMatch(/^whsec_[A-Za-z0-9+/]{43}=$/); expect(made("/webhooks").length).toBe(1); expect(JSON.stringify(b.spaces.sp1!.db.all("SELECT * FROM meta"))).not.toContain("whsec"); });
  it("trouble with that is no reason to stop somebody", async () => { b.net.before = (_m, p) => { if (p === "/webhooks") throw new TypeError("fetch failed"); }; expect((await browser().connectAs("tiktok", "teamclips")).q.joined).toBeTruthy(); });
  it("a real one makes the hub look at that post right now", async () => { const { w, ref, at, say } = await watched(), r = await post(say("post.platform.published", { id: "post_1", externalId: ref, status: "published" })); expect(r.status).toBe(200); expect(at()).toBe(w.clock.now); });
  it("nothing in it is believed: 'published' marks nothing as published", async () => { const { w, t, ref, say } = await watched(); await post(say("post.platform.published", { id: "post_1", externalId: ref, status: "published", platforms: [{ status: "published", platformPostUrl: "https://evil.example/" }] })); expect(w.in((c) => c.t.targets.get(t.id))).toMatchObject({ state: "checking", link: null }); });
  it("a forged one is refused, and nothing happens", async () => {
    const { ref, at, say } = await watched(), before = at(), m = say("post.platform.published", { externalId: ref }), sig = m.headers["webhook-signature"]!;
    const bad: [string, Record<string, string>, string?][] = [
      ["signed with another secret", say("post.platform.published", { externalId: ref }, { secret: "whsec_AAAA", id: m.headers["webhook-id"], at: b.ctx.now() }).headers], ["the body was changed", {}, m.body.replace("published", "failed___")], ["another number on it", { "webhook-id": "msg_other" }], ["another time on it", { "webhook-timestamp": String(Number(m.headers["webhook-timestamp"]) + 1) }],
      ["no signature", { "webhook-signature": "" }], ["an old kind of signature", { "webhook-signature": sig.replace("v1,", "v0,") }], ["only the start of it", { "webhook-signature": sig.slice(0, 20) }], ["no number", { "webhook-id": "" }], ["no time", { "webhook-timestamp": "" }],
    ];
    for (const [n, over, body] of bad) expect([n, (await post(m, over, body)).status]).toEqual([n, 403]); expect(at()).toBe(before); expect((await post(m)).status).toBe(200);
  });
  it("an old one, or one from the future, is refused", async () => { const { ref, at, say, w } = await watched(), before = at(); for (const off of [-6 * MIN, 6 * MIN, -HOUR]) expect((await post(say("post.platform.published", { externalId: ref }, { at: w.clock.now + off }))).status).toBe(403); expect(at()).toBe(before); expect((await post(say("post.platform.published", { externalId: ref }, { at: w.clock.now - 4 * MIN }))).status).toBe(200); });
  it("the same one sent again does nothing more", async () => { const { w, t, ref, at, say } = await watched(), m = say("post.platform.published", { externalId: ref }); await post(m); w.in((c) => c.job("post.step", t.id, w.clock.now + 20 * MIN)); w.db.run("UPDATE jobs SET runAt=? WHERE id=?", w.clock.now + 20 * MIN, `post.step:${t.id}`); const next = at(); w.clock.now += MIN; expect((await post(m)).status).toBe(200); expect(at()).toBe(next); });
  it("about somebody else's post, about nothing, or not even JSON: thanks, and nothing happens", async () => {
    const { at, say, t } = await watched(), before = at(); for (const o of [{ externalId: "hub-sp9-t123-1-gabc" }, { externalId: `hub-sp2-${t.id}-1-gabc` }, { externalId: "their own name" }, { externalId: { $ne: 1 } }, {}, null, "post"]) expect((await post(say("post.platform.published", o))).status).toBe(200);
    expect((await post(say("comment.received", { externalId: `hub-sp1-${t.id}-1-gabc` }))).status).toBe(200); expect(at()).toBe(before);
  });
  it("about an account: only the profile that has it looks", async () => { const x = browser(); await x.connectAs("tiktok", "teamclips"); await x.connectAs("tiktok", "blockyfootball", {}, "sp2"); for (const s of ["sp1", "sp2"]) b.spaces[s]!.db.run("DELETE FROM jobs"); const r = await post(pretend.message(b.ctx, b.there.webhooks[0]!, "account.disconnected", { ...b.there.accounts[1], disconnectionType: "unintentional" })); expect(r.status).toBe(200); expect(b.spaces.sp1!.jobs()).toEqual([]); expect(b.spaces.sp2!.jobs().map((j) => [j.kind, j.key])).toEqual([["account.sync", accounts("sp2")[0]!.id]]); });
  it("too long, or asked for with GET", async () => { const { say } = await watched(), m = say("post.platform.failed", {}); expect((await post(m, {}, "x".repeat(1_000_001))).status).toBe(400); const url = new URL(m.url); expect((await connect(new Request(url), b.env, url, { session: "s-harry", ours: true })).status).toBe(400); });
  it("the hub has trouble of its own: the service is told to send it again", async () => { const { say, ref } = await watched(); (b.env.DIRECTORY as unknown as { get: () => unknown }).get = () => ({ allSpaces: async () => { throw new Error("busy"); } }); expect((await post(say("post.platform.failed", { externalId: ref }))).status).toBe(503); });
  it("signs the way the standard's own example does", () => {
    const h = new Headers({ "webhook-id": "msg_p5jXN8AQM9LWM0D4loKWxJek", "webhook-timestamp": "1614265330", "webhook-signature": "v1,AAAA v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=" }), raw = new TextEncoder().encode('{"test": 2432232314}'), secret = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw", at = 1614265330_000;
    expect(trueHook(secret, h, raw, at + MIN)).toBe(true); expect(trueHook(secret, h, raw, at + 6 * MIN)).toBe(false); expect(trueHook(secret, h, new TextEncoder().encode('{"test": 2432232315}'), at)).toBe(false);
  });
});
