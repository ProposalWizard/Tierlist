/**
 * The connector's one address, /mcp. Plain JSON in, plain JSON out, nothing remembered between calls.
 * It speaks both kinds of MCP (docs/connector-facts.md, section 1): 2026-07-28, where every request says who it is, and the
 * older ones, which shake hands first with "initialize". Claude uses either, depending on the app.
 */
import type { Entry, Knock } from "../core/book";
import { json } from "../lib/reply";
import type { Hub } from "./hub";
import { lost } from "./page";
import { readBody, SCOPE } from "./signin";
import { instructions, isTool } from "./tools";

export const NEW = "2026-07-28", OLD = ["2025-11-25", "2025-06-18", "2025-03-26"], VERSION = "1.0.0", MOST_BODY = 1_000_000;
const PV = "io.modelcontextprotocol/protocolVersion", CAPS = "io.modelcontextprotocol/clientCapabilities", INFO = "io.modelcontextprotocol/serverInfo", FIVE_MIN = 300_000;
const FRIENDS = ["https://claude.ai", "https://claude.com", "https://chatgpt.com"];
type Id = string | number | null;
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

const say = (id: Id, result: Obj) => json({ jsonrpc: "2.0", id, result });
/** An answer whose result is finished JSON already, with a few things put in front. It is passed on as it is, never read here. */
const pass = (id: Id, result: string, first: Obj = {}) => { const front = JSON.stringify(first).slice(1, -1); return new Response(`{"jsonrpc":"2.0","id":${JSON.stringify(id)},"result":{${front}${front ? "," : ""}${result.slice(1)}}`, { headers: json(null).headers }); };
const wrong = (status: number, id: Id, code: number, message: string, data?: Obj) => json({ jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } }, status);
/** A header a client had to write in base64 because its value wasn't plain letters. */
const plain = (h: string | null) => { const m = h && /^=\?base64\?([A-Za-z0-9+/=]*)\?=$/.exec(h); if (!m) return h; try { return new TextDecoder().decode(Uint8Array.from(atob(m[1]!), (c) => c.charCodeAt(0))); } catch { return null; } };
/** The key or token, from the places the apps put it. Never from the address. */
const badge = (h: Headers) => /^Bearer\s+(\S+)\s*$/i.exec(h.get("authorization") ?? "")?.[1] ?? h.get("x-hub-key") ?? h.get("x-api-key") ?? h.get("x-auth-token") ?? null;

export async function mcp(req: Request, hub: Hub): Promise<Response> {
  const origin = req.headers.get("origin"); if (origin && origin !== new URL(hub.site).origin && !FRIENDS.includes(origin)) { console.warn("connector: refused a page at", origin.slice(0, 200)); return wrong(403, null, -32000, "Requests from that website are not allowed."); }
  if (req.method !== "POST") return req.method === "GET" && /text\/html/.test(req.headers.get("accept") ?? "") ? lost("This address is for chats", "Add it to Claude as a custom connector. The steps are in the hub, under Settings.", { status: 405, head: { allow: "POST" } }) : json({ error: "Use POST." }, 405, { allow: "POST" });

  const b = badge(req.headers), k = b && /^hubt?_[A-Za-z0-9_-]{20,100}$/.test(b) ? await hub.knock(b) : null;
  if (!k) return json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: b ? "That key or sign-in doesn't work any more. Sign in again." : "Sign in first." } }, 401, { "www-authenticate": `Bearer ${b ? `error="invalid_token", error_description="Sign in again", ` : ""}resource_metadata="${hub.site}/.well-known/oauth-protected-resource/mcp", scope="${SCOPE}"` });

  const type = req.headers.get("content-type"); if (type && !/\bjson\b/i.test(type)) return wrong(415, null, -32600, "Send JSON.");
  const text = await readBody(req, MOST_BODY); if (text === null) return wrong(413, null, -32600, "That is too long. The most is a million letters.");
  let m: unknown; try { m = JSON.parse(text); } catch { return wrong(400, null, -32700, "That is not JSON."); }
  if (Array.isArray(m)) return wrong(400, null, -32600, "Send one request at a time."); if (!isObj(m) || m.jsonrpc !== "2.0") return wrong(400, null, -32600, "That is not a JSON-RPC 2.0 message.");
  if (typeof m.method !== "string") return "result" in m || "error" in m ? new Response(null, { status: 202 }) : wrong(400, null, -32600, "There is no method."); if (!("id" in m)) return new Response(null, { status: 202 });
  if (typeof m.id !== "string" && !(typeof m.id === "number" && Number.isFinite(m.id))) return wrong(400, null, -32600, "The id should be text or a number."); if (m.params !== undefined && !isObj(m.params)) return wrong(400, m.id, -32602, "params should be an object.");
  if (k.busy && m.method !== "tools/call") return json({ jsonrpc: "2.0", id: m.id, error: { code: -32000, message: BUSY } }, 429, { "retry-after": "60" });
  const c: Call = { hub, k, id: m.id, method: m.method, params: (m.params as Obj | undefined) ?? {}, head: req.headers }, meta = isObj(c.params._meta) ? c.params._meta : {}, said = meta[PV], head = req.headers.get("mcp-protocol-version");
  const modern = c.method !== "initialize" && (c.method === "server/discover" || (said !== undefined ? !OLD.includes(String(said)) : head === NEW)); return modern ? now(c, meta, said, head) : before(c, head);
}
const BUSY = "This chat is asking too much at once. Wait a minute, then go on.";
interface Call { hub: Hub; k: Knock; id: string | number; method: string; params: Obj; head: Headers }
const server = (hub: Hub) => ({ name: "knowitball-hub", title: "Knowitball Hub", version: VERSION, websiteUrl: hub.site, icons: [{ src: `${hub.site}/icon-192.png`, mimeType: "image/png", sizes: ["192x192"] }] });

/** 2026-07-28: every request carries its version, and three headers that must match it. */
async function now(c: Call, meta: Obj, said: unknown, head: string | null): Promise<Response> {
  const { id, method, params } = c, bad = (code: number, message: string, data?: Obj) => wrong(400, id, code, message, data);
  if (typeof said !== "string") return bad(-32602, `_meta["${PV}"] is missing.`); if (head !== null && head !== said) return bad(-32020, "MCP-Protocol-Version doesn't match _meta."); if (said !== NEW) return bad(-32022, "That version isn't spoken here.", { supported: [NEW, ...OLD], requested: said });
  if (!isObj(meta[CAPS])) return bad(-32602, `_meta["${CAPS}"] is missing.`); if (head === null) return bad(-32020, "The MCP-Protocol-Version header is missing."); if (c.head.get("mcp-method") !== method) return bad(-32020, "The Mcp-Method header is missing or doesn't match.");
  if (method === "tools/call" && plain(c.head.get("mcp-name")) !== params.name) return bad(-32020, "The Mcp-Name header is missing or doesn't match.");
  const done = { resultType: "complete" }, keep = { ...done, ttlMs: FIVE_MIN, cacheScope: "private", _meta: { [INFO]: server(c.hub) } };
  switch (method) {
    case "server/discover": return say(id, { ...keep, supportedVersions: [NEW, ...OLD], capabilities: { tools: {} }, instructions: instructions(c.k) });
    case "tools/list": return params.cursor === undefined ? pass(id, await c.hub.tools(c.k.entries), keep) : bad(-32602, "There is only one page of tools.");
    case "tools/call": { const why = badCall(params); return why ? bad(-32602, why) : pass(id, await use(c), done); }
    default: return wrong(404, id, -32601, `There is no method called ${method.slice(0, 100)}.`);
  }
}
/** 2025-03-26 to 2025-11-25: a handshake first, then plain requests. Trouble comes back as a normal answer (200) with an error in it. */
async function before(c: Call, head: string | null): Promise<Response> {
  const { id, method, params } = c;
  if (method === "initialize") { const want = String(params.protocolVersion ?? ""); return say(id, { protocolVersion: OLD.includes(want) ? want : OLD[0]!, capabilities: { tools: {} }, serverInfo: server(c.hub), instructions: instructions(c.k) }); }
  if (head !== null && !OLD.includes(head)) return wrong(400, id, -32600, `That version isn't spoken here. These are: ${[NEW, ...OLD].join(", ")}.`);
  switch (method) {
    case "ping": return say(id, {});
    case "tools/list": return params.cursor === undefined ? pass(id, await c.hub.tools(c.k.entries)) : wrong(200, id, -32602, "There is only one page of tools.");
    case "tools/call": { const why = badCall(params); return why ? wrong(200, id, -32602, why) : pass(id, await use(c)); }
    default: return wrong(200, id, -32601, `There is no method called ${method.slice(0, 100)}.`);
  }
}
const badCall = (p: Obj): string | null => (typeof p.name !== "string" ? "Say which tool." : !isTool(p.name) ? `Unknown tool: ${p.name.slice(0, 100)}` : p.arguments !== undefined && !isObj(p.arguments) ? "arguments should be an object." : null);
/** Picks the profile, only ever out of the ones this chat was given, and hands the whole job to it in one go. */
async function use(c: Call): Promise<string> {
  const no = (text: string) => JSON.stringify({ content: [{ type: "text", text }], isError: true }); if (c.k.busy) return no(BUSY);
  const { profile, ...args } = (c.params.arguments as Obj | undefined) ?? {}, all = c.k.entries, want = typeof profile === "string" ? profile.trim().toLowerCase() : "", names = all.map((e) => e.space.name).join(" or "), is = (e: Entry) => [e.space.name, e.space.handle].some((x) => x.toLowerCase() === want);
  const e = want ? all.find(is) : all.length === 1 ? all[0] : undefined; if (!e) return no(all.length === 1 ? `This chat only works in ${names}. The other profiles were not allowed when it joined.` : want ? `This chat has no profile called that. Use ${names}.` : `Say which profile: ${names}. Ask the person when it isn't clear.`);
  return c.hub.tool(e.space.id, e.actor, c.params.name as string, args, all.length > 1);
}
