/** The connector, spoken to the way real apps do it: both kinds of the protocol, the whole sign-in, people who try things, and what it costs. */
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { instructions, TOOL_NAMES } from "../worker/connector/tools";
import { KEY_JOBS, type KeyJobId } from "../shared/jobs";
import { BACK, CLAUDE, door, fill, SITE, type Door } from "./door";

let d: Door; beforeEach(() => { d = door(); });
const body = async (r: Response) => (await r.json()) as { id: unknown; result?: Record<string, never>; error?: { code: number; message: string; data?: Record<string, unknown> } };
/** What a chat sees that may not pass on a yes: everything but the tool for it. */
const NO_YES = TOOL_NAMES.filter((n) => n !== "approve"), PV = "io.modelcontextprotocol/protocolVersion", CAPS = "io.modelcontextprotocol/clientCapabilities";

describe("speaking the newest protocol", () => {
  it("introduces itself, lists its tools and uses one", async () => {
    const k = d.key(), a = await d.modern(k, "server/discover"); expect(a.status).toBe(200); expect(a.headers.get("content-type")).toMatch(/^application\/json/);
    const me = (await body(a)).result as unknown as { resultType: string; supportedVersions: string[]; capabilities: object; instructions: string; ttlMs: number; cacheScope: string; _meta: Record<string, { name: string }> };
    expect(me).toMatchObject({ resultType: "complete", supportedVersions: ["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26"], capabilities: { tools: {} }, cacheScope: "private" }); expect(me.ttlMs).toBeGreaterThan(0); expect(me.instructions).toContain("Mikey's Claude, in Knowitball"); expect(me._meta["io.modelcontextprotocol/serverInfo"]!.name).toBe("knowitball-hub");
    const l = (await body(await d.modern(k, "tools/list"))).result as unknown as { resultType: string; ttlMs: number; cacheScope: string; tools: { name: string; inputSchema: { type: string } }[] }; expect(l).toMatchObject({ resultType: "complete", cacheScope: "private" }); expect(l.tools.map((t) => t.name)).toEqual(NO_YES); expect(l.tools.every((t) => t.inputSchema.type === "object")).toBe(true);
    const u = (await body(await d.modern(k, "tools/call", { name: "today", arguments: {} }))).result as unknown as { resultType: string; content: { type: string; text: string }[] }; expect(u.resultType).toBe("complete"); expect(u.content).toHaveLength(1); expect(u.content[0]!.text).toMatch(/^Knowitball, Mon 28 Dec 10:00/); expect(u).not.toHaveProperty("structuredContent"); expect(u).not.toHaveProperty("isError");
  });
  it("says exactly what is wrong with a request", async () => {
    const k = d.key(), meta = { [PV]: "2026-07-28", [CAPS]: {} }, send = async (m: unknown, head: Record<string, string> = {}) => { const r = await d.post(k, m, head), j = await body(r); return [r.status, j.error?.code, j.id]; }, head = { "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/list" }, list = (m: object) => ({ jsonrpc: "2.0", id: "a1", method: "tools/list", params: { _meta: m } });
    expect(await send(list({ [CAPS]: {} }), head)).toEqual([400, -32602, "a1"]); expect(await send(list({ [PV]: "2026-07-28" }), head)).toEqual([400, -32602, "a1"]);
    const r = await d.post(k, list({ ...meta, [PV]: "2099-01-01" }), { ...head, "mcp-protocol-version": "2099-01-01" }), j = await body(r); expect([r.status, j.error?.code]).toEqual([400, -32022]); expect(j.error?.data).toEqual({ supported: ["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26"], requested: "2099-01-01" });
    expect(await send(list(meta), { ...head, "mcp-protocol-version": "2025-11-25" })).toEqual([400, -32020, "a1"]); expect(await send(list(meta), { "mcp-method": "tools/list" })).toEqual([400, -32020, "a1"]); expect(await send(list(meta), { ...head, "mcp-method": "tools/call" })).toEqual([400, -32020, "a1"]); expect(await send(list(meta), { "mcp-protocol-version": "2026-07-28" })).toEqual([400, -32020, "a1"]);
    const call = (name: string, h: string) => send({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name, arguments: {}, _meta: meta } }, { "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/call", "mcp-name": h });
    expect(await call("today", "find")).toEqual([400, -32020, 7]); expect(await call("no_such_tool", "no_such_tool")).toEqual([400, -32602, 7]); expect(await call("today", `=?base64?${btoa("today")}?=`)).toEqual([200, undefined, 7]);
    for (const m of ["ping", "resources/list", "prompts/list", "logging/setLevel"]) { const x = await d.modern(k, m); expect([m, x.status, (await body(x)).error?.code]).toEqual([m, 404, -32601]); }
    expect((await d.post(k, { jsonrpc: "2.0", method: "notifications/cancelled", params: {} }, { "mcp-protocol-version": "2026-07-28", "mcp-method": "notifications/cancelled" })).status).toBe(202);
  });
});

describe("speaking the older protocol", () => {
  it("shakes hands, lists its tools, uses one and answers a ping", async () => {
    const k = d.key(); for (const [want, get] of [["2025-06-18", "2025-06-18"], ["2025-03-26", "2025-03-26"], ["2025-11-25", "2025-11-25"], ["2024-11-05", "2025-11-25"], ["2030-01-01", "2025-11-25"]]) { const r = await d.older(k, "initialize", { protocolVersion: want, capabilities: {}, clientInfo: { name: "x", version: "1" } }, {}); expect(r.status).toBe(200); expect(r.headers.get("mcp-session-id")).toBeNull(); const j = await body(r); expect(j.result).toMatchObject({ protocolVersion: get, capabilities: { tools: {} }, serverInfo: { name: "knowitball-hub" } }); expect(JSON.stringify(j.result)).toContain("Start with today"); }
    expect((await d.post(k, { jsonrpc: "2.0", method: "notifications/initialized" }, { "mcp-protocol-version": "2025-06-18" })).status).toBe(202); expect((await body(await d.older(k, "ping"))).result).toEqual({});
    const l = (await body(await d.older(k, "tools/list", {}))).result as unknown as { tools: { name: string }[] }; expect(l.tools.map((t) => t.name)).toEqual(NO_YES); expect(l).not.toHaveProperty("resultType");
    expect(JSON.stringify((await body(await d.older(k, "tools/call", { name: "find", arguments: {} }))).result)).toContain("There are no videos in Knowitball yet."); expect((await d.older(k, "tools/list", undefined, {})).status).toBe(200); // some apps leave the version header out
  });
  it("gives its errors the way older apps expect them", async () => {
    const k = d.key(), at = async (r: Promise<Response>) => { const x = await r; return [x.status, (await body(x)).error?.code]; };
    expect(await at(d.older(k, "resources/list"))).toEqual([200, -32601]); expect(await at(d.older(k, "tools/call", { name: "nope" }))).toEqual([200, -32602]); expect(await at(d.older(k, "tools/list", {}, { "mcp-protocol-version": "1999-01-01" }))).toEqual([400, -32600]);
    expect(await at(d.post(k, "{not json"))).toEqual([400, -32700]); expect(await at(d.post(k, [{ jsonrpc: "2.0", id: 1, method: "ping" }]))).toEqual([400, -32600]); expect(await at(d.post(k, { id: 1, method: "ping" }))).toEqual([400, -32600]); expect(await at(d.post(k, { jsonrpc: "2.0", id: { a: 1 }, method: "ping" }))).toEqual([400, -32600]); expect(await at(d.post(k, { jsonrpc: "2.0", id: 1, method: "ping", params: [1] }))).toEqual([400, -32602]);
  });
});

describe("the door itself", () => {
  it("lets nobody in without a key or a sign-in, and says where to sign in", async () => {
    const r = await d.modern(null, "tools/list"); expect(r.status).toBe(401); expect(r.headers.get("www-authenticate")).toBe(`Bearer resource_metadata="${SITE}/.well-known/oauth-protected-resource/mcp", scope="studio"`);
    for (const bad of ["hub_wrongwrongwrongwrongwrongwrong", "hubt_wrongwrongwrongwrongwrongwrong", "hubr_wrongwrongwrongwrongwrongwrong", "nonsense", "x".repeat(5000)]) { const x = await d.modern(bad, "tools/call", { name: "today", arguments: {} }); expect(x.status).toBe(401); expect(x.headers.get("www-authenticate")).toContain('error="invalid_token"'); expect(await x.text()).not.toContain(bad.slice(0, 20)); }
    expect(d.calls).toEqual([]);
  });
  it("never lets a signed-in person's browser speak as a chat", async () => {
    const s = d.session(d.ids.mikey, "mikey"); for (const cookie of [`hub=${s}`, `__Host-hub=${s}`, `session=${s}`]) expect((await d.modern(null, "tools/list", {}, { cookie })).status).toBe(401); expect((await d.modern(s, "tools/list")).status).toBe(401);
  });
  it("takes the key from the headers apps use, never from the address", async () => {
    const k = d.key(); for (const h of [{ "x-hub-key": k }, { "x-api-key": k }, { "x-auth-token": k }, { authorization: `bearer ${k}` }]) expect((await d.modern(null, "tools/list", {}, h as never)).status).toBe(200);
  });
  it("answers only its own page and Claude's, only to POST, and only to a sensible size", async () => {
    const k = d.key(), from = async (origin: string) => (await d.modern(k, "tools/list", {}, { origin })).status; expect(await from("https://evil.example")).toBe(403); expect(await from("null")).toBe(403); expect(await from("https://claude.ai.evil.example")).toBe(403); expect(await from("https://claude.ai")).toBe(200); expect(await from(SITE)).toBe(200);
    for (const method of ["GET", "DELETE", "PUT"]) { const r = await d.post(k, "", {}, { method }); expect(r.status).toBe(405); expect(r.headers.get("allow")).toBe("POST"); }
    expect((await d.post(k, { jsonrpc: "2.0", id: 1, method: "tools/list", params: { x: "y".repeat(1_100_000) } })).status).toBe(413); expect((await d.post(k, "a=b", { "content-type": "application/x-www-form-urlencoded" })).status).toBe(415);
    for (const r of [await d.modern(k, "tools/list", {}, { origin: "https://claude.ai" }), await d.modern(null, "tools/list"), await d.visit("/authorize"), await d.form("/token", {}), await d.visit("/register", { method: "POST", body: "{}" })]) { expect(r.headers.get("access-control-allow-origin")).toBeNull(); expect(r.headers.get("cache-control")).toContain("no-store"); }
  });
  it("tells a chat that asks too much to wait, before any tool runs", async () => {
    const k = d.key(); let r = await d.use(k, "today"); for (let i = 0; i < 260 && !r.error; i++) r = await d.use(k, "today"); expect(r.error).toBe(true); expect(r.text).toMatch(/Wait a minute/); const ran = d.calls.length; await d.use(k, "find"); expect(d.calls).toHaveLength(ran); const l = await d.modern(k, "tools/list"); expect(l.status).toBe(429); expect(l.headers.get("retry-after")).toBe("60");
    d.clock.now += 61_000; expect((await d.use(k, "today")).error).toBe(false);
  });
  it("ends at once when the key is ended, the person leaves, or their rights change", async () => {
    const s = d.session(d.ids.mikey, "mikey"), k = d.key(), id = d.ask(s, "keys.list", { space: d.ids.kib })[0]!.id; expect((await d.tools(k)).length).toBe(NO_YES.length); d.ask(s, "keys.revoke", { id }); expect((await d.modern(k, "tools/list")).status).toBe(401);
    const k2 = d.key({ mayApprove: true }), yes = async () => (await d.tools(k2)).find((t) => t.name === "approve")?._meta; expect(await yes()).toEqual({ "anthropic/requiresUserInteraction": true }); d.book.setMember(d.ids.kib, d.ids.mikey, "owner", false); expect(await yes()).toBeUndefined();
    d.book.setMember(d.ids.kib, d.ids.mikey, "viewer", false); expect((await d.tools(k2)).some((t) => ["prepare_post", "approve", "write", "upload"].includes(t.name))).toBe(false); d.ask(d.session(d.ids.harry, "harry"), "people.remove", { space: d.ids.kib, personId: d.ids.mikey }); expect((await d.modern(k2, "tools/list")).status).toBe(401);
  });
});

describe("signing in", () => {
  it("tells an app where and how", async () => {
    for (const p of ["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"]) expect(await (await d.visit(p)).json()).toMatchObject({ resource: `${SITE}/mcp`, authorization_servers: [SITE], bearer_methods_supported: ["header"] });
    expect(await (await d.visit("/.well-known/oauth-authorization-server")).json()).toMatchObject({ issuer: SITE, authorization_endpoint: `${SITE}/authorize`, token_endpoint: `${SITE}/token`, registration_endpoint: `${SITE}/register`, code_challenge_methods_supported: ["S256"], client_id_metadata_document_supported: true, token_endpoint_auth_methods_supported: ["none"] });
  });
  it("goes from Claude's first link to working tools, for one profile only", async () => {
    const j = await d.join(); expect(j.page).toContain("Claude"); expect(j.answer.status).toBe(303); expect(j.to.origin + j.to.pathname).toBe(BACK); expect(j.to.searchParams.get("state")).toBe("st-1"); expect(j.to.searchParams.get("iss")).toBe(SITE); expect(j.status).toBe(200); expect(j.tokens).toMatchObject({ token_type: "Bearer", expires_in: 3600 });
    const r = await d.use(j.tokens.access_token, "today"); expect(r.text).toMatch(/^Knowitball, /); expect((await d.tools(j.tokens.access_token)).every((t) => !("profile" in t.inputSchema.properties))).toBe(true); expect((await d.modern(j.tokens.refresh_token, "tools/list")).status).toBe(401); expect((await d.modern(j.code, "tools/list")).status).toBe(401);
    const mine = d.ask(d.session(d.ids.mikey, "mikey"), "chats.list", {}); expect(mine).toHaveLength(1); expect(JSON.stringify(mine)).not.toMatch(/hub[tcr]_/);
  });
  it("asks who has two profiles which one, and never takes both by itself", async () => {
    const h: [string, string] = [d.ids.harry, "harry"], s = d.session(...h), a = d.start(), page = await (await d.visit(a.path, { session: s })).text(); expect(page.match(/name="space"/g)).toHaveLength(2); expect(page).not.toMatch(/name="space"[^>]*checked/); expect(page).toMatch(/name="yes"/); expect(page).not.toMatch(/name="yes"[^>]*checked/);
    const none = await d.form(a.path, { ticket: d.ticketIn(page), do: "allow", job: "helper" }, { session: s, ours: true }); expect(none.status).toBe(200); expect(await none.text()).toMatch(/which profile|Pick/i);
    const one = await d.join({ who: h, spaces: [d.ids.own] }); expect((await d.use(one.tokens.access_token, "today")).text).toMatch(/^Harry, /); const no = await d.use(one.tokens.access_token, "today", { profile: "Knowitball" }); expect(no.error).toBe(true); expect(no.text).toBe("This chat only works in Harry. The other profiles were not allowed when it joined."); expect(d.calls.every((c) => c.space === d.ids.own)).toBe(true);
    const two = await d.join({ who: h, spaces: [d.ids.kib, d.ids.own] }), t = two.tokens.access_token; expect((await d.tools(t)).every((x) => x.inputSchema.required?.[0] === "profile")).toBe(true); const ask = await d.use(t, "today"); expect(ask.error).toBe(true); expect(ask.text).toBe("Say which profile: Knowitball or Harry. Ask the person when it isn't clear."); expect((await d.use(t, "today", { profile: "harry" })).text).toMatch(/^Profile: Harry\.\nHarry, /); expect((await d.use(t, "today", { profile: "Knowitball" })).text).toMatch(/^Profile: Knowitball\.\nKnowitball, /);
  });
  it("never lets one profile into the other through a link or an id", async () => {
    const f = d.room().as(d.site(d.ids.harry, "Harry"), "video.create", { title: "Only in Knowitball" }), j = await d.join({ who: [d.ids.harry, "harry"], spaces: [d.ids.own] }), t = j.tokens.access_token;
    for (const what of [f.id, `${SITE}/knowitball/video/${f.id}`, "Only in Knowitball"]) { const r = await d.use(t, "open", { what }); expect(r.error).toBe(true); expect(r.text).not.toMatch(/idea ·/); } expect((await d.use(t, "find", { search: "Only in" })).text).not.toContain(f.id);
  });
  it("only offers to pass on a yes to someone who may say it", async () => {
    const page = async (who: [string, string]) => (await d.visit(d.start().path, { session: d.session(...who) })).text(); expect(await page([d.ids.mikey, "mikey"])).toMatch(/name="yes"/); expect(await page([d.ids.sam, "sam"])).not.toMatch(/name="yes"/); expect(await page([d.ids.vee, "vee"])).not.toMatch(/name="yes"/);
    const s = await d.join({ who: [d.ids.sam, "sam"], yes: true }), a = (await d.tools(s.tokens.access_token)).map((t) => t.name); expect(a).toEqual(NO_YES); expect((await d.use(s.tokens.access_token, "approve", { what: "short 1", said: "yes" })).error).toBe(true); const m = await d.join({ yes: true }); expect((await d.tools(m.tokens.access_token)).find((t) => t.name === "approve")!._meta).toBeDefined(); const l = await d.join({ yes: true, job: "look" }); expect((await d.tools(l.tokens.access_token)).map((t) => t.name)).toEqual(["today", "calendar", "find", "open", "results"]);
  });
  it("asks someone who is signed out to sign in first, and shows nothing about the profiles", async () => { const r = await d.visit(d.start().path), t = await r.text(); expect(r.status).toBe(200); expect(t).not.toContain("Knowitball Harry"); expect(t).not.toMatch(/name="space"/); expect(t).toMatch(/password/i); });
  it("sends the app a plain no", async () => { const s = d.session(d.ids.mikey, "mikey"), a = d.start(), page = await (await d.visit(a.path, { session: s })).text(), r = await d.form(a.path, { ticket: d.ticketIn(page), do: "no" }, { session: s, ours: true }), to = new URL(r.headers.get("location")!); expect([to.searchParams.get("error"), to.searchParams.get("state"), to.searchParams.get("code")]).toEqual(["access_denied", "st-1", null]); });
});

describe("people who try things at the sign-in", () => {
  it("never sends anybody to an address the app didn't name", async () => {
    const s = d.session(d.ids.mikey, "mikey"); for (const redirect_uri of ["https://evil.example/cb", "https://claude.ai.evil.example/api/mcp/auth_callback", "https://claude.ai/api/mcp/auth_callback/../../x", "https://claude.ai/api/mcp/auth_callback?next=https://evil.example", "http://claude.ai/api/mcp/auth_callback", "https://claude.ai@evil.example/api/mcp/auth_callback", "javascript:alert(1)", "", undefined]) { const r = await d.visit(d.start({ redirect_uri }).path, { session: s }); expect([redirect_uri, r.headers.get("location")]).toEqual([redirect_uri, null]); expect(r.status).toBe(400); expect(await r.text()).not.toMatch(/name="ticket"/); }
    for (const client_id of ["https://evil.example/client", "app_doesnotexistdoesnotexist", "", undefined]) { const r = await d.visit(d.start({ client_id }).path, { session: s }); expect(r.status).toBe(400); expect(r.headers.get("location")).toBeNull(); }
  });
  it("needs PKCE with S256, and the right address", async () => {
    const s = d.session(d.ids.mikey, "mikey"), at = async (o: Record<string, string | undefined>) => new URL((await d.visit(d.start(o).path, { session: s })).headers.get("location")!).searchParams.get("error"); expect(await at({ code_challenge_method: "plain" })).toBe("invalid_request"); expect(await at({ code_challenge_method: undefined })).toBe("invalid_request"); expect(await at({ code_challenge: undefined })).toBe("invalid_request"); expect(await at({ response_type: "token" })).toBe("unsupported_response_type"); expect(await at({ resource: "https://evil.example/mcp" })).toBe("invalid_target");
    expect((await d.visit(d.start({ resource: `${SITE}/` }).path, { session: s })).status).toBe(200); expect((await d.visit(d.start({ resource: undefined }).path, { session: s })).status).toBe(200);
  });
  it("only takes an Allow that was pressed on our own page, by the person who saw it, for that very request", async () => {
    const s = d.session(d.ids.mikey, "mikey"), a = d.start(), page = await (await d.visit(a.path, { session: s })).text(), ticket = d.ticketIn(page), f = { ticket, do: "allow", job: "helper", space: [d.ids.kib] }; expect(ticket).not.toBe("");
    const elsewhere = await d.form(a.path, f, { session: s, ours: false }); expect(elsewhere.status).toBe(403); expect(elsewhere.headers.get("location")).toBeNull(); const b = d.start(), other = await d.form(b.path, f, { session: s, ours: true }); expect(other.headers.get("location")).toBeNull(); expect(await other.text()).toMatch(/press it again/);
    const sam = await d.form(a.path, f, { session: d.session(d.ids.sam, "sam"), ours: true }); expect(sam.headers.get("location")).toBeNull(); expect((await d.form(a.path, { ...f, ticket: "" }, { session: s, ours: true })).headers.get("location")).toBeNull(); d.clock.now += 31 * 60_000; expect((await d.form(a.path, f, { session: s, ours: true })).headers.get("location")).toBeNull();
    for (const r of [await d.visit(a.path, { session: s }), elsewhere]) { expect(r.headers.get("x-frame-options")).toBe("DENY"); expect(r.headers.get("content-security-policy")).toMatch(/frame-ancestors 'none'/); expect(r.headers.get("x-content-type-options")).toBe("nosniff"); }
  });
  it("can't be used to reach a profile the person isn't in", async () => { const j = await d.join({ who: [d.ids.sam, "sam"], spaces: [d.ids.own, d.ids.kib] }); if (j.status === 200) { expect((await d.use(j.tokens.access_token, "today")).text).toMatch(/^Knowitball, /); expect((await d.use(j.tokens.access_token, "today", { profile: "Harry" })).error).toBe(true); } });
  it("spends a code once: a second try fails and ends the chat it made", async () => {
    const j = await d.join(), again = await d.form("/token", { grant_type: "authorization_code", code: j.code, redirect_uri: BACK, client_id: CLAUDE, code_verifier: j.verifier }); expect(again.status).toBe(400); expect(await again.json()).toMatchObject({ error: "invalid_grant" }); expect((await d.modern(j.tokens.access_token, "tools/list")).status).toBe(401);
  });
  it("gives nothing for a code with the wrong secret, app, address, or after its time", async () => {
    const go = async (o: Record<string, string>, wait = 0) => { const s = d.session(d.ids.mikey, "mikey"), a = d.start(), page = await (await d.visit(a.path, { session: s })).text(), r = await d.form(a.path, { ticket: d.ticketIn(page), do: "allow", job: "helper", space: [d.ids.kib] }, { session: s, ours: true }), code = new URL(r.headers.get("location")!).searchParams.get("code")!; d.clock.now += wait; const t = await d.form("/token", { grant_type: "authorization_code", code, redirect_uri: BACK, client_id: CLAUDE, code_verifier: a.verifier, ...o }); return [t.status, ((await t.json()) as { error?: string }).error]; };
    expect(await go({})).toEqual([200, undefined]); expect(await go({ code_verifier: "x".repeat(43) })).toEqual([400, "invalid_grant"]); expect(await go({ client_id: "https://claude.ai/oauth/claude-code-client-metadata" })).toEqual([400, "invalid_grant"]); expect(await go({ redirect_uri: "https://claude.com/api/mcp/auth_callback" })).toEqual([400, "invalid_grant"]); expect(await go({}, 3 * 60_000)).toEqual([400, "invalid_grant"]); expect(await go({ code_verifier: "" })).toEqual([400, "invalid_request"]); expect(await go({ resource: "https://evil.example/mcp" })).toEqual([400, "invalid_target"]);
  });
  it("changes the refresh token on every use, forgives a double click, and ends the chat when an old one comes back later", async () => {
    const j = await d.join(), fresh = async (refresh_token: string, client_id = CLAUDE) => { const r = await d.form("/token", { grant_type: "refresh_token", refresh_token, client_id }); return { status: r.status, ...((await r.json()) as { access_token: string; refresh_token: string }) }; };
    d.clock.now += 61 * 60_000; expect((await d.modern(j.tokens.access_token, "tools/list")).status).toBe(401); const a = await fresh(j.tokens.refresh_token); expect(a.status).toBe(200); expect(a.refresh_token).not.toBe(j.tokens.refresh_token); expect((await d.modern(a.access_token, "tools/list")).status).toBe(200);
    const twice = await fresh(j.tokens.refresh_token); expect(twice.status).toBe(200); expect((await d.modern(twice.access_token, "tools/list")).status).toBe(200); expect((await fresh(a.refresh_token, "https://claude.ai/oauth/claude-code-client-metadata")).status).toBe(400); d.clock.now += 5 * 60_000; expect((await fresh(j.tokens.refresh_token)).status).toBe(400); expect((await d.modern(a.access_token, "tools/list")).status).toBe(401); expect((await d.modern(twice.access_token, "tools/list")).status).toBe(401);
  });
  it("locks out wrong codes from one place, but never a refresh: Claude's servers share their addresses", async () => {
    const j = await d.join(), wrong = async () => (await d.form("/token", { grant_type: "authorization_code", code: "hubc_" + "a".repeat(43), redirect_uri: BACK, client_id: CLAUDE, code_verifier: "x".repeat(43) }, { from: "198.51.100.7" })).status; let s = 0; for (let i = 0; i < 70; i++) s = await wrong(); expect(s).toBe(429);
    for (let i = 0; i < 70; i++) expect((await d.form("/token", { grant_type: "refresh_token", refresh_token: "hubr_" + "b".repeat(43), client_id: CLAUDE }, { from: "198.51.100.7" })).status).toBe(400); expect((await d.form("/token", { grant_type: "refresh_token", refresh_token: j.tokens.refresh_token, client_id: CLAUDE }, { from: "198.51.100.7" })).status).toBe(200);
  });
  it("ends a chat at once from the settings, but never somebody else's", async () => {
    const m = await d.join(), s = await d.join({ who: [d.ids.sam, "sam"] }), mine = d.session(d.ids.mikey, "mikey"), sams = d.ask(d.session(d.ids.sam, "sam"), "chats.list", {})[0]!.id; expect(() => d.ask(mine, "chats.end", { id: sams })).toThrow(); expect((await d.modern(s.tokens.access_token, "tools/list")).status).toBe(200);
    d.ask(mine, "chats.end", { id: d.ask(mine, "chats.list", {})[0]!.id }); expect((await d.modern(m.tokens.access_token, "tools/list")).status).toBe(401); expect((await d.form("/token", { grant_type: "refresh_token", refresh_token: m.tokens.refresh_token, client_id: CLAUDE })).status).toBe(400);
  });
  it("registers other apps only when they lead back to Claude or to the person's own computer", async () => {
    const reg = async (redirect_uris: unknown, client_name = "Claude Code") => { const r = await d.visit("/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ redirect_uris, client_name }) }); return { status: r.status, ...((await r.json()) as { client_id?: string; error?: string }) }; };
    for (const bad of [["https://evil.example/cb"], ["https://claude.ai.evil.example/api/mcp/auth_callback"], ["http://192.168.1.4/cb"], ["http://localhost.evil.example/cb"], ["myapp://cb"], [], "x", ["https://claude.ai/api/mcp/auth_callback", "https://evil.example/cb"]]) expect(await reg(bad)).toMatchObject({ status: 400, error: "invalid_redirect_uri" });
    const ok = await reg(["http://localhost:51234/callback"], "<b>Nice</b> app"); expect(ok.status).toBe(201); const s = d.session(d.ids.mikey, "mikey"), page = await (await d.visit(d.start({ client_id: ok.client_id, redirect_uri: "http://localhost:49999/callback" }).path, { session: s })).text(); expect(page).toMatch(/name="ticket"/); expect(page).not.toContain("<b>Nice</b>"); expect((await d.visit(d.start({ client_id: ok.client_id, redirect_uri: "http://localhost:49999/other" }).path, { session: s })).status).toBe(400);
    const j = await d.join({ ask: { client_id: ok.client_id!, redirect_uri: "http://localhost:49999/callback" } }); expect(j.status).toBe(200);
  });
});

describe("what each kind of key sees", () => {
  const LOOK = ["today", "calendar", "find", "open", "results"], seen = async (job: KeyJobId, more: object = {}) => (await d.tools(d.key({ kind: "bot", label: "Grok", job, ...more }))).map((t) => t.name);
  it("shows every chat the tools its job can use", async () => {
    expect(await seen("helper")).toEqual(NO_YES); expect(await seen("helper", { mayApprove: true })).toEqual(TOOL_NAMES); expect(await seen("look")).toEqual(LOOK); expect(await seen("maker")).toEqual([...LOOK, "save_video", "write", "upload", "notes", "save_example", "jobs", "mark_posted"]);
    expect(await seen("social")).toEqual([...LOOK, "save_video", "write", "notes", "save_example", "save_partner", "jobs", "prepare_post", "change_post", "mark_posted"]); expect(await seen("game")).toEqual([...LOOK, "save_video", "write", "upload", "notes", "save_example", "jobs"]); expect(await seen("scout")).toEqual([...LOOK, "save_video", "write", "notes", "save_example", "save_partner", "jobs"]);
  });
  it("marks what only reads, and what can't be undone", async () => { for (const t of await d.tools(d.key())) expect([t.name, t.annotations]).toEqual([t.name, LOOK.includes(t.name) ? { readOnlyHint: true } : { destructiveHint: t.name === "approve" || t.name === "change_post" }]); });
  it("tells each its job in the first words", () => { for (const job of ["social", "maker", "game", "scout", "look"] as const) expect(instructions(d.book.knock(d.key({ kind: "bot", label: "Grok", job }))!)).toContain(`You are Grok, in Knowitball. Your job: ${KEY_JOBS[job].says}`); });
  it("never offers deleting, connecting, people or keys", async () => {
    interface S { properties?: Record<string, S>; items?: S; enum?: unknown[] } const words = (s: S): string[] => [...Object.entries(s.properties ?? {}).flatMap(([k, x]) => [k, ...words(x)]), ...(s.items ? words(s.items) : []), ...(s.enum ?? []).map(String)], all = await d.tools(d.key({ mayApprove: true })), offered = all.flatMap((t) => [t.name, ...words(t.inputSchema as S)]);
    expect(offered.length).toBeGreaterThan(150); for (const w of offered) expect(w).not.toMatch(/^(delete|remove|connect|invite|key|password)/i); for (const t of all) expect(t.description).not.toMatch(/delete|remove|connect|invite|password/i);
  });
});

describe("what it costs", () => {
  const size = (x: unknown) => (typeof x === "string" ? x : JSON.stringify(x)).length;
  it("stays small with 90 videos, 12 of them with a day and 6 with a version", async () => {
    const f = fill(d), k = d.key({ mayApprove: true }), all = await d.tools(k), got: Record<string, number> = { tools: size(all), instructions: size(instructions(d.book.knock(k)!)) }; expect(all.length).toBeGreaterThanOrEqual(12); expect(all.length).toBeLessThanOrEqual(16);
    for (const [name, tool, args] of [["today", "today", {}], ["list", "find", { what: "videos" }], ["one", "open", { what: f.videos[0] }], ["week", "calendar", {}], ["rules", "open", { what: "rules youtube long" }], ["results", "results", {}]] as const) { const r = await d.use(k, tool, args); expect(r.error, r.text).toBe(false); got[name] = size(r.text); }
    expect(got.tools).toBeLessThan(16_000); expect(got.instructions).toBeLessThan(1_800); expect(got.today).toBeLessThan(6_000); expect(got.list).toBeLessThan(12_000); expect(got.one).toBeLessThan(2_000); expect(got.week).toBeLessThan(6_000); expect(got.rules).toBeLessThan(8_000); expect(got.results).toBeLessThan(7_000); console.info("letters", got);
  });
  // Counted here as a model gets it: names, descriptions and inputs. The titles and the marks for "only reads" are for the app around it.
  it("still fits when a chat has both profiles", async () => { const j = await d.join({ who: [d.ids.harry, "harry"], spaces: [d.ids.kib, d.ids.own], yes: true }), k = d.book.knock(j.tokens.access_token)!; expect(size((await d.tools(j.tokens.access_token)).map(({ name, description, inputSchema }) => ({ name, description, inputSchema })))).toBeLessThan(16_000); expect(size(instructions(k))).toBeLessThan(1_800); });
  it("cuts long lists and long texts, and says how to go on", async () => {
    const f = fill(d, 400), k = d.key(), codes = new Set<string>(); let from: number | undefined, turns = 0; do { const r: Awaited<ReturnType<typeof d.use>> = await d.use(k, "find", { what: "videos", ...(from === undefined ? {} : { from }) }); expect(r.text.length).toBeLessThan(20_000); for (const m of r.text.matchAll(/ · (v[a-z2-9]{9})$/gm)) codes.add(m[1]!); from = Number(/from (\d+)/.exec(r.text)?.[1] ?? NaN); turns++; } while (Number.isFinite(from) && turns < 20); expect(codes.size).toBe(400);
    const text = Array.from({ length: 4000 }, (_, i) => `Line ${i} of a very long script.`).join("\n"); f.r.as(f.H, "doc.save", { videoId: f.videos[0]!, kind: "script", body: text }); let got = "", at: number | undefined; turns = 0; do { const r: Awaited<ReturnType<typeof d.use>> = await d.use(k, "open", { what: f.videos[0], parts: ["script"], ...(at === undefined ? {} : { from: at }) }); expect(r.error, r.text.slice(0, 200)).toBe(false); expect(r.text.length).toBeLessThan(20_000); got += r.text; at = Number(/from (\d+)/.exec(r.text.slice(0, 1200) + r.text.slice(-600))?.[1] ?? NaN); turns++; } while (Number.isFinite(at) && turns < 20); for (const i of [0, 1500, 2500, 3999]) expect(got).toContain(`Line ${i} of a very long script.`);
  });
});

/** People go by that page, so what it says about the tools has to stay true. */
describe("the page about it, docs/CONNECTOR.md", () => {
  const page = readFileSync(new URL("../docs/CONNECTOR.md", import.meta.url), "utf8"), cells = (l: string) => l.split("|").slice(1, -1).map((x) => x.trim()), row = (first: string) => { const l = page.split("\n").find((x) => x.startsWith(`| ${first} |`)); if (!l) throw new Error(`the page has no line for "${first}"`); return cells(l); };
  it("names every tool with what somebody says for it, and none that isn't there", () => { const part = page.split("## 4.")[1]!.split("## 5.")[0]!; expect(part.split("\n").filter((l) => l.startsWith("| ") && l.includes("`")).map((l) => cells(l)[1]!.replace(/`/g, "")).sort()).toEqual([...TOOL_NAMES].sort()); });
  it("counts the tools of every job right, and tells what they cost, give or take a tenth", async () => {
    const letters = (l: { name: string; description: string; inputSchema: unknown }[]) => JSON.stringify(l.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }))).length, cost: Partial<Record<KeyJobId, string>> = { helper: "All tools of your own Claude" };
    for (const [id, j] of Object.entries(KEY_JOBS) as [KeyJobId, { name: string; yes: boolean; hidden?: true }][]) if (!j.hidden) {
      const all = await d.tools(d.key({ kind: id === "helper" ? "claude" : "bot", label: id, job: id, mayApprove: j.yes })), [, says, tokens] = row(cost[id] ?? `All tools of the job "${j.name}"`), n = Number(says!.replace(",", "")); expect(row(j.name)[3], j.name).toBe(String(all.length)); expect(Math.abs(n / letters(all as never) - 1), `${j.name}: ${letters(all as never)} letters, the page says ${n}`).toBeLessThan(0.1); expect(Math.abs(Number(tokens!.replace(",", "")) * 3.6 - n)).toBeLessThan(40);
    }
  });
});
