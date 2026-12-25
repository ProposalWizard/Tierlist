/**
 * Signing in for chats: OAuth 2.1 as Claude does it (docs/connector-facts.md, section 2).
 *   GET  /.well-known/oauth-protected-resource[/mcp]   where to sign in
 *   GET  /.well-known/oauth-authorization-server       how
 *   POST /register                                     an app introduces itself (Claude doesn't need to)
 *   GET  /authorize   POST /authorize                  the allow page, and the person's answer
 *   POST /token                                        a code, or a refresh token, for new tokens
 * Codes and tokens are kept by the address book (worker/core/book.ts), as fingerprints. Nothing here writes one to a log.
 */
import type { Me } from "../core/book";
import { json, refuse } from "../lib/reply";
import { hashed, readTicket, ticket } from "../lib/secret";
import { appFrom, cleanName, isLocal, KNOWN, mayGoTo, mayRegister, type App } from "./clients";
import type { Hub } from "./hub";
import { allowPage, lost, signInPage } from "./page";

export const SCOPE = "studio";
export interface Visit { session: string | null; /** The request came from our own page. */ ours: boolean; from: string }
const PUBLIC = { "cache-control": "public, max-age=300" }, FORM = /^application\/x-www-form-urlencoded\s*(;|$)/i, HALF_HOUR = 30 * 60_000;

export const resourceDoc = (hub: Hub) => ({ resource: `${hub.site}/mcp`, resource_name: "Knowitball Hub", authorization_servers: [hub.site], scopes_supported: [SCOPE], bearer_methods_supported: ["header"] });
export const serverDoc = (hub: Hub) => ({
  issuer: hub.site, authorization_endpoint: `${hub.site}/authorize`, token_endpoint: `${hub.site}/token`, registration_endpoint: `${hub.site}/register`, response_types_supported: ["code"], response_modes_supported: ["query"],
  grant_types_supported: ["authorization_code", "refresh_token"], token_endpoint_auth_methods_supported: ["none"], code_challenge_methods_supported: ["S256"], scopes_supported: [SCOPE, "offline_access"],
  client_id_metadata_document_supported: true, authorization_response_iss_parameter_supported: true,
});

export async function signIn(req: Request, url: URL, hub: Hub, v: Visit): Promise<Response> {
  const look = req.method === "GET" || req.method === "HEAD";
  switch (url.pathname) {
    case "/.well-known/oauth-protected-resource": case "/.well-known/oauth-protected-resource/mcp": return look ? json(resourceDoc(hub), 200, PUBLIC) : not("GET");
    case "/.well-known/oauth-authorization-server": return look ? json(serverDoc(hub), 200, PUBLIC) : not("GET");
    case "/authorize": return look || req.method === "POST" ? authorize(req, url, hub, v) : not("GET, POST");
    case "/token": return req.method === "POST" ? tokens(req, hub, v) : not("POST");
    case "/register": return req.method === "POST" ? register(req, hub, v) : not("POST");
    default: return refuse("gone", "There is nothing at that address.");
  }
}
const not = (allow: string) => json({ error: "invalid_request", error_description: `Use ${allow} here.` }, 405, { allow });
const no = (error: string, why: string, status = 400, head: Record<string, string> = {}) => json({ error, error_description: why }, status, head);

/** Reads a body, but never more than `most` letters of it. */
export async function readBody(req: Request, most: number): Promise<string | null> {
  if (Number(req.headers.get("content-length") ?? 0) > most) return null; if (!req.body) return "";
  const r = req.body.getReader(), all: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.byteLength; if (n > most) { await r.cancel().catch(() => {}); return null; } all.push(value); }
  const out = new Uint8Array(n); let at = 0; for (const x of all) { out.set(x, at); at += x.byteLength; } return new TextDecoder().decode(out);
}
const twice = (q: URLSearchParams, ...names: string[]) => names.find((k) => q.getAll(k).length > 1);
/** Is this us? A slash at the end, or the site without /mcp, is still us. */
function isUs(hub: Hub, r: string): boolean { try { const u = new URL(r), s = new URL(hub.site); return u.origin === s.origin && !u.search && !u.hash && !u.username && ["", "/", "/mcp", "/mcp/"].includes(u.pathname); } catch { return false; } }

/* ------------------------------------------------ the allow page */
async function authorize(req: Request, url: URL, hub: Hub, v: Visit): Promise<Response> {
  const q = url.searchParams, again = "Go back to the app and start again.";
  // First: who is asking, and where would the person be sent? If either is wrong they stay here, on a page that says so.
  if (twice(q, "client_id", "redirect_uri", "state", "response_type", "code_challenge", "code_challenge_method")) return lost("This link isn't right", again);
  const id = q.get("client_id") ?? "", mine = KNOWN.find((k) => k.id === id), other = !mine && /^app_[A-Za-z0-9_-]{20,40}$/.test(id) ? await hub.client(id) : null, app: App | null = mine ?? (other ? appFrom(other) : null);
  if (!app) return lost("The hub doesn't know this app", "In the app, take the hub out and add it again. Then sign in."); const to = q.get("redirect_uri") ?? ""; if (!mayGoTo(app, to)) return lost("This link isn't right", "It would send you somewhere the hub doesn't trust, so nothing was shared.");
  const home = new URL(to), state = q.get("state"), back = (o: Record<string, string>, status = 302) => { const u = new URL(home); for (const [k, x] of Object.entries({ ...o, ...(state === null ? {} : { state }), iss: hub.site })) u.searchParams.set(k, x); return new Response(null, { status, headers: { location: u.toString(), "cache-control": "no-store", "referrer-policy": "no-referrer" } }); };
  // From here on the app itself is told what went wrong.
  const challenge = q.get("code_challenge") ?? ""; if (q.get("response_type") !== "code") return back({ error: "unsupported_response_type", error_description: "Only code." });
  if (q.get("code_challenge_method") !== "S256" || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) return back({ error: "invalid_request", error_description: "PKCE with S256 is needed." }); if (q.getAll("resource").some((r) => !isUs(hub, r))) return back({ error: "invalid_target", error_description: `The address is ${hub.site}/mcp` });

  const post = req.method === "POST", f = new URLSearchParams((post && FORM.test(req.headers.get("content-type") ?? "") && (await readBody(req, 20_000))) || ""), action = `/authorize${url.search}`, me = v.session ? await hub.me(v.session) : null;
  if (!me) return signInPage(app.sure ? app.name : "this app", action, !post ? "" : f.has("ticket") ? "You were signed out. Sign in again." : "This page needs JavaScript switched on.");
  const mark = { p: me.person.id, s: me.session, q: hashed(url.search) }, show = (o: { picked?: string[]; job?: "helper" | "look"; yes?: boolean; why?: string } = {}) => allowPage({
    app, person: me.person.name, spaces: me.spaces.map((s) => ({ id: s.id, name: s.name, colour: s.colour, looks: s.role === "viewer" })), mayYes: mayYes(me), host: home.host, local: isLocal(home), action,
    ticket: ticket(hub.secret, "allow", mark, hub.now() + HALF_HOUR), picked: o.picked ?? [], job: o.job ?? "helper", yes: o.yes ?? false, why: o.why,
  });
  if (!post) return show(); if (!v.ours) return lost("Press Allow on the hub's own page", again, { status: 403 });
  const t = readTicket<typeof mark>(hub.secret, "allow", f.get("ticket") ?? "", hub.now()), job = f.get("job") === "look" ? "look" : "helper", yes = f.get("yes") === "1" && job === "helper", picked = me.spaces.length === 1 ? [me.spaces[0]!.id] : f.getAll("space");
  // The note in the form proves that this person, in this browser, was looking at this very request.
  if (!t || t.p !== mark.p || t.s !== mark.s || t.q !== mark.q) return show({ picked, job, yes, why: "This page was open too long. Please press it again." });
  if (f.get("do") !== "allow") return back({ error: "access_denied", error_description: "The person said no." }, 303);
  const r = await hub.allowChat(v.session!, { clientId: app.id, client: app.name, via: app.via, redirect: to, challenge, spaces: picked, job, mayApprove: yes && mayYes(me) }); return r.ok ? back({ code: r.value }, 303) : show({ picked, job, yes, why: r.message });
}
const mayYes = (me: Me) => me.spaces.some((s) => s.canApprove && s.role !== "viewer");

/* ------------------------------------------------ codes and tokens */
async function tokens(req: Request, hub: Hub, v: Visit): Promise<Response> {
  if (!FORM.test(req.headers.get("content-type") ?? "")) return no("invalid_request", "Send this as a form."); const text = await readBody(req, 20_000); if (text === null) return no("invalid_request", "That is too long.");
  const f = new URLSearchParams(text), g = (k: string) => f.get(k) ?? "", kind = g("grant_type"), clientId = g("client_id"), dup = twice(f, "grant_type", "client_id", "code", "redirect_uri", "code_verifier", "refresh_token"); if (dup) return no("invalid_request", `${dup} is there twice.`);
  if (kind !== "authorization_code" && kind !== "refresh_token") return no("unsupported_grant_type", "Only a code or a refresh token."); if (!clientId) return no("invalid_client", "client_id is missing."); if (f.getAll("resource").some((r) => !isUs(hub, r))) return no("invalid_target", `The address is ${hub.site}/mcp`);
  if (kind === "authorization_code" && (!g("code") || !g("redirect_uri") || !/^[A-Za-z0-9._~-]{43,128}$/.test(g("code_verifier")))) return no("invalid_request", "code, redirect_uri and code_verifier are all needed."); if (kind === "refresh_token" && !g("refresh_token")) return no("invalid_request", "refresh_token is missing.");
  const r = await hub.swap(kind === "refresh_token" ? { clientId, refresh: g("refresh_token") } : { clientId, code: g("code"), redirect: g("redirect_uri"), verifier: g("code_verifier") }, v.from);
  if (r === "slow") return no("slow_down", "Too many wrong tries. Wait 15 minutes.", 429, { "retry-after": "900" }); if (!r) return no("invalid_grant", "That has run out or was already used. Sign in again.");
  return json({ access_token: r.access, token_type: "Bearer", expires_in: r.seconds, refresh_token: r.refresh, scope: `${SCOPE} offline_access` }, 200, { pragma: "no-cache" });
}

/** An app introduces itself. It gets a name badge and nothing else: a person still has to allow it. */
async function register(req: Request, hub: Hub, v: Visit): Promise<Response> {
  const text = await readBody(req, 20_000); let b: Record<string, unknown> | null = null; try { const j = JSON.parse(text ?? "") as unknown; if (j && typeof j === "object" && !Array.isArray(j)) b = j as Record<string, unknown>; } catch { /* said below */ }
  if (!b) return no("invalid_client_metadata", "Send a JSON object."); const to = b.redirect_uris;
  if (!Array.isArray(to) || !to.length || to.length > 5 || !to.every((x): x is string => typeof x === "string" && x.length < 500 && mayRegister(x))) return no("invalid_redirect_uri", "The hub only sends people back to Claude, or to a program on their own computer.");
  const r = await hub.addClient({ name: cleanName(b.client_name), redirects: [...new Set(to)] }, v.from); if (!r.ok) return no("slow_down", r.message, 429, { "retry-after": "3600" });
  return json({ client_id: r.value.id, client_id_issued_at: Math.floor(hub.now() / 1000), client_name: r.value.name, redirect_uris: r.value.redirects, grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none", scope: `${SCOPE} offline_access` }, 201);
}
