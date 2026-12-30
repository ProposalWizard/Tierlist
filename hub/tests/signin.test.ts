/** The door Claude chats come in by, tried by somebody who has no business there. */
import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Hub } from "../worker/connector/hub";
import { signIn } from "../worker/connector/signin";
import { Book } from "../worker/core/book";
import { attempt } from "../worker/lib/reply";
import { memoryDb } from "./world";

const SITE = "https://hub.test", PW = "three-random-words", CLAUDE = "https://claude.ai/oauth/mcp-oauth-client-metadata", CODE = "https://claude.ai/oauth/claude-code-client-metadata", BACK = "https://claude.ai/api/mcp/auth_callback", VERIFIER = "v".repeat(50), CHALLENGE = createHash("sha256").update(VERIFIER).digest("base64url");
let b: Book, now: number, hub: Hub, H: string, S: string, kib: string, own: string;
const nope = () => { throw new Error("not in this test"); };
beforeEach(() => {
  now = Date.parse("2026-12-28T10:00:00Z"); b = new Book(memoryDb(), () => now); b.migrate(); const harry = b.addPerson("Harry", true), sam = b.addPerson("Sam"); kib = b.addSpace({ name: "Knowitball", by: harry }); own = b.addSpace({ name: "Harry", by: harry }); b.setMember(kib, sam, "member", false);
  H = b.acceptInvite(b.inviteFor(harry, harry), { login: "harry", password: PW, device: "Mac" })!; S = b.acceptInvite(b.inviteFor(sam, harry), { login: "sam", password: PW, device: "Phone" })!;
  hub = { site: SITE, secret: "s".repeat(40), now: () => now, me: async (t) => b.me(t), knock: async (x) => b.knock(x), client: async (id) => b.client(id), addClient: async (o, f) => attempt(() => b.addClient(o, f)), allowChat: async (t, a) => attempt(() => b.allowChat(t, a)), swap: async (a, f) => b.swap(a, f), tool: nope, tools: nope };
});
type Q = Record<string, string>;
const ask = (more: Q = {}): Q => ({ response_type: "code", client_id: CLAUDE, redirect_uri: BACK, state: "st", code_challenge: CHALLENGE, code_challenge_method: "S256", ...more });
const url = (q: Q | string) => `${SITE}/authorize?${typeof q === "string" ? q : new URLSearchParams(q)}`;
const see = (q: Q | string, session: string | null = H) => signIn(new Request(url(q)), new URL(url(q)), hub, { session, ours: false, from: "1.1.1.1" });
const note = async (q: Q, session = H) => /name="ticket" value="([^"]+)"/.exec(await (await see(q, session)).text())?.[1] ?? "";
const press = (q: Q, form: Q | [string, string][], o: { session?: string | null; ours?: boolean } = {}) => signIn(new Request(url(q), { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form).toString() }), new URL(url(q)), hub, { session: o.session === undefined ? H : o.session, ours: o.ours ?? true, from: "1.1.1.1" });
const send = (path: string, body: BodyInit, type?: string) => signIn(new Request(SITE + path, { method: "POST", ...(type ? { headers: { "content-type": type } } : {}), body }), new URL(SITE + path), hub, { session: null, ours: false, from: "2.2.2.2" });
const swap = async (f: Q | string) => { const r = await send("/token", typeof f === "string" ? f : new URLSearchParams(f).toString(), "application/x-www-form-urlencoded"); return { status: r.status, ...(await r.json()) as { access_token?: string; refresh_token?: string; error?: string } }; };
const codeOf = (r: Response) => { const l = r.headers.get("location"); return l ? new URL(l).searchParams.get("code") : null; };
/** The honest way in, up to the code. */
const allow = async (form: Q = {}, session = H) => codeOf(await press(ask(), { ticket: await note(ask(), session), do: "allow", space: kib, job: "helper", ...form }, { session }))!;
const spend = (code: string, more: Q = {}) => swap({ grant_type: "authorization_code", client_id: CLAUDE, code, redirect_uri: BACK, code_verifier: VERIFIER, ...more });
const chats = () => b.db.all("SELECT 1 FROM chats").length;

describe("the honest way in", () => {
  it("works, and the chat gets what was ticked, but never runs the profile, not even for the person who does", async () => { const t = await spend(await allow({ yes: "1" })); expect(t.status).toBe(200); const k = b.knock(t.access_token!)!; expect(k.entries.map((e) => [e.space.name, e.actor.via, e.actor.role, e.actor.canApprove])).toEqual([["Knowitball", "claude", "member", true]]); });
});

describe("nobody is sent on to a stranger", () => {
  it("not to any other address", async () => {
    for (const to of ["https://evil.example/", "https://claude.ai.evil.example/api/mcp/auth_callback", "https://claude.ai@evil.example/api/mcp/auth_callback", `${BACK}?next=https://evil.example`, `${BACK}#x`, `${BACK}/../../../x`, `${BACK}/`, "https://claude.ai:444/api/mcp/auth_callback", "http://claude.ai/api/mcp/auth_callback", "//evil.example", "javascript:alert(1)", "http://localhost/callback", "http://localhost.evil.example/callback", "", ` ${BACK}`, `${BACK}\r\nx: y`])
      for (const session of [H, null]) { const r = await see(ask({ redirect_uri: to }), session); expect([to, r.status, r.headers.get("location")]).toEqual([to, 400, null]); }
    for (const to of ["http://localhost:3118/other", "http://localhost:3118/callback?x=1", "http://me@localhost:3118/callback", "https://localhost/callback", "http://127.0.0.1.evil.example/callback", "http://0.0.0.0/callback"]) expect([to, (await see(ask({ client_id: CODE, redirect_uri: to }))).status]).toEqual([to, 400]);
    expect((await see(ask({ client_id: CODE, redirect_uri: "http://localhost:3118/callback" }))).status).toBe(200);
  });
  it("not when something is there twice, or the app is unknown", async () => { const q = new URLSearchParams(ask()).toString(); for (const k of ["client_id", "redirect_uri", "state", "code_challenge"]) expect((await see(`${q}&${k}=x`)).status).toBe(400); for (const id of ["", `app_${"a".repeat(24)}`, "https://evil.example/app.json", "__proto__"]) expect((await see(ask({ client_id: id }))).status).toBe(400); });
  it("and an app that brings itself in can't pick a way back on the web, nor pass for Claude", async () => {
    const say = (v: unknown) => send("/register", JSON.stringify(v)), here = "http://127.0.0.1/cb";
    for (const u of [["https://evil.example/cb"], [here, "https://evil.example/cb"], ["http://evil.example/cb"], [], here, [1], [`${here}?x=1`], Array(6).fill(here), ["javascript:alert(1)"], ["app://x"]]) expect((await say({ client_name: "x", redirect_uris: u })).status).toBe(400);
    const app = await (await say({ client_name: `<img src=x onerror=alert(1)>\u202e"Claude"`, redirect_uris: [here] })).json() as { client_id: string }, page = await (await see(ask({ client_id: app.client_id, redirect_uri: "http://127.0.0.1:9/cb" }))).text(); expect(page).not.toMatch(/<img|\u202e/); expect(page).toContain("The hub can't check that name"); expect(page).toContain("Let this app use the hub?");
  });
  it("the page can't be framed, kept or given a script", async () => { const r = await see(ask({ state: `"><script>alert(1)</script>` })), h = (n: string) => r.headers.get(n) ?? ""; expect(h("x-frame-options")).toBe("DENY"); expect(h("content-security-policy")).toMatch(/default-src 'none'.*frame-ancestors 'none'/); expect(h("content-security-policy")).not.toMatch(/unsafe|\*/); expect(h("cache-control")).toBe("no-store"); expect(await r.text()).not.toContain("<script>alert"); });
});

describe("only the person themself lets a chat in", () => {
  it("not by opening the page, not from another website, not signed out", async () => {
    const form = { ticket: await note(ask()), do: "allow", space: kib }; expect((await press(ask(), form, { ours: false })).status).toBe(403); expect(codeOf(await press(ask(), form, { session: null }))).toBeNull(); expect(codeOf(await press(ask(), { ...form, do: "no" }))).toBeNull(); expect(b.db.all("SELECT 1 FROM codes")).toEqual([]); expect(codeOf(await press(ask(), form))).toMatch(/^hubc_/);
  });
  it("not with somebody else's note, one for another request, or an old one", async () => {
    const mine = await note(ask()), other = await note(ask({ code_challenge: "x".repeat(43) })), laptop = b.signIn({ login: "harry", password: PW, from: "4.4.4.4", device: "Laptop" });
    for (const t of ["", "x", await note(ask(), S), other, await note(ask(), laptop), `${mine.slice(0, -2)}AA`]) expect(codeOf(await press(ask(), { ticket: t, do: "allow", space: kib }))).toBeNull(); now += 31 * 60_000; expect(codeOf(await press(ask(), { ticket: mine, do: "allow", space: kib }))).toBeNull();
  });
  it("and never with more than they have", async () => {
    const form = async (f: [string, string][], who: string) => press(ask(), [["ticket", await note(ask(), who)], ["do", "allow"], ...f], { session: who }), knock = async (r: Response) => b.knock((await spend(codeOf(r)!)).access_token!)!;
    expect((await knock(await form([["space", own], ["space", kib], ["yes", "1"], ["job", "helper"]], S))).entries.map((e) => [e.space.name, e.actor.role, e.actor.canApprove])).toEqual([["Knowitball", "member", false]]);
    expect(codeOf(await form([["space", "sp_not_there"]], H))).toBeNull(); expect((await knock(await form([["space", kib], ["job", "look"], ["yes", "1"]], H))).entries[0]!.actor).toMatchObject({ canApprove: false, only: ["look"] });
  });
});

describe("a code or a token somebody else got to see", () => {
  it("a code is no use without the app's own secret word, way back and name, and only for two minutes", async () => {
    for (const bad of [{ code_verifier: "w".repeat(50) }, { redirect_uri: "https://claude.com/api/mcp/auth_callback" }, { client_id: CODE }] as Q[]) expect((await spend(await allow(), bad)).error).toBe("invalid_grant"); expect(chats()).toBe(0);
    const c = await allow(); now += 121_000; expect((await spend(c)).error).toBe("invalid_grant"); expect((await swap(`grant_type=refresh_token&grant_type=authorization_code&client_id=${CLAUDE}&refresh_token=x`)).error).toBe("invalid_request");
  });
  it("a code that comes twice ends the chat it made", async () => { const c = await allow(), t = await spend(c); expect(b.knock(t.access_token!)).not.toBeNull(); expect((await spend(c)).error).toBe("invalid_grant"); expect(b.knock(t.access_token!)).toBeNull(); expect(chats()).toBe(0); });
  it("an old refresh token that comes back ends the chat for both", async () => {
    const one = await spend(await allow()), fresh = (r: string, id = CLAUDE) => swap({ grant_type: "refresh_token", client_id: id, refresh_token: r }); expect((await fresh(one.refresh_token!, CODE)).error).toBe("invalid_grant"); expect((await fresh(one.access_token!)).error).toBe("invalid_grant");
    const two = await fresh(one.refresh_token!); expect(two.status).toBe(200); now += 61_000; expect((await fresh(one.refresh_token!)).error).toBe("invalid_grant"); expect(b.knock(two.access_token!)).toBeNull(); expect((await fresh(two.refresh_token!)).error).toBe("invalid_grant");
  });
  it("follows the person: a right that is taken away, a profile that is put away, a new password", async () => {
    const t = (await spend(await allow({ yes: "1" }))).access_token!, set = (role: string, yes: number) => b.db.run("UPDATE members SET role=?, canApprove=? WHERE spaceId=? AND personId=(SELECT id FROM people WHERE name='Harry')", role, yes, kib), may = () => b.knock(t)?.entries[0]?.actor;
    set("member", 0); expect(may()?.canApprove).toBe(false); set("viewer", 1); expect(may()).toMatchObject({ role: "viewer", canApprove: false }); set("member", 1); expect(may()?.canApprove).toBe(true); b.db.run("UPDATE spaces SET archivedAt=1 WHERE id=?", kib); expect(may()).toBeUndefined(); b.db.run("UPDATE spaces SET archivedAt=NULL WHERE id=?", kib); expect(may()?.canApprove).toBe(true);
    const me = b.me(H)!.person.id; b.acceptInvite(b.inviteFor(me, me), { login: "harry", password: "another-long-one", device: "Mac" }); expect(b.knock(t)).toBeNull();
  });
  it("rests only as a fingerprint", async () => { const c = await allow(), t = await spend(c), all = JSON.stringify(["codes", "tokens", "chats", "clients", "sessions", "people"].map((n) => b.db.all(`SELECT * FROM ${n}`))); for (const s of [c, t.access_token!, t.refresh_token!, H, PW]) expect(all).not.toContain(s); });
});

describe("ChatGPT", () => {
  it("and its desktop app, Codex, on any port of this computer only", async () => {
    const id = "https://chatgpt.com/oauth/codex/client.json"; const ok = await see(ask({ client_id: id, redirect_uri: "http://127.0.0.1:50123/callback" })); expect(ok.status).toBe(200); expect(await ok.text()).toContain("Codex");
    expect((await see(ask({ client_id: id, redirect_uri: "https://evil.example/callback" }))).status).toBe(400);
  });
  const GPT = "https://chatgpt.com/oauth/client.json", WAY = "https://chatgpt.com/connector_platform_oauth_redirect";
  it("is known by name, and is sent back only to its own address", async () => {
    const ok = await see(ask({ client_id: GPT, redirect_uri: WAY })); expect(ok.status).toBe(200); expect(await ok.text()).toContain("ChatGPT");
    for (const to of ["https://chatgpt.com/other", "https://evil.example/x", BACK]) expect((await see(ask({ client_id: GPT, redirect_uri: to }))).status).toBe(400);
  });
});
