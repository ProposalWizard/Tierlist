# Connector facts: one remote MCP server at `https://<site>/mcp`

Researched 25 December 2026. Sources at the end. Nothing here was tested against a live server of ours.

Labels: **NOT CONFIRMED** = the docs are silent or I could not verify it. **ADVICE** = my own design choice or reasoning, not a documented rule.

Replace `https://hub.example.com` with our real origin everywhere. No trailing slashes.

---

## 0. The short answer (what to build)

1. One `POST /mcp` that speaks **both** MCP eras: `2026-07-28` (stateless, no handshake) and the `initialize` handshake (`2025-11-25`, `2025-06-18`, `2025-03-26`).
2. Always reply with plain `application/json`. No SSE, no sessions. This is allowed by both eras.
3. Auth: `Authorization: Bearer <token>` on every request. The token is either a fixed key we issued (Claude Code, Grok, or claude.ai "API key" mode) or an OAuth access token (claude.ai OAuth, Claude Code OAuth).
4. OAuth: our own authorization server on the same origin, with CIMD (preferred) and DCR (fallback), PKCE S256, rotating refresh tokens.

---

## 1. Protocol

### 1.1 Revisions

- Current spec revision: **2026-07-28**. Previous: 2025-11-25, 2025-06-18, 2025-03-26.
- 2026-07-28 removed `initialize`, `notifications/initialized`, `Mcp-Session-Id`, the GET stream, `ping`. Added `server/discover`, per-request `_meta`, required headers, `resultType`, `ttlMs`/`cacheScope`.
- What Claude speaks today:
  - claude.ai connectors: ask with `server/discover`; use 2026-07-28 if we list it, else `initialize`. Anthropic's words: "Some Claude connections use the older `initialize` handshake without asking first, and a server that speaks 2026-07-28 alone can't answer them." Answer discover within 1-2 s.
  - Claude Code v2.1.323+: asks HTTP and claude.ai connector servers for 2026-07-28, else the old handshake.
  - Claude's **authorization** follows the 2025-03-26, 2025-06-18 and 2025-11-25 auth specs (docs).
  - Grok Bot's MCP revision: **NOT CONFIRMED** (docs say Streamable HTTP, SSE fallback).

So: implement both. Legacy only would also work today (**ADVICE**: still do both, it is small).

### 1.2 How to tell the eras apart

```
body.method == "initialize"                                   -> legacy
body.params._meta["io.modelcontextprotocol/protocolVersion"]  -> modern
otherwise (MCP-Protocol-Version header is 2025-xx, or absent) -> legacy
```
Legacy with no `MCP-Protocol-Version` header: assume `2025-03-26`. Legacy header with a version we do not support: HTTP 400.

### 1.3 HTTP rules

| Request | Answer |
|---|---|
| POST with a JSON-RPC **request** (has `id`) | 200, `Content-Type: application/json`, one JSON-RPC response |
| POST with a **notification** (no `id`) | **202, empty body** |
| POST with a JSON **array** (batch) | 400, error -32600. Batching was removed in 2025-06-18 (only 2025-03-26 had it; ADVICE: ignore that) |
| POST with bad JSON | 400, error -32700, `id: null` |
| GET | **405** (header `Allow: POST`) |
| DELETE | **405** |
| Bad or missing token | **401** + `WWW-Authenticate` (section 2), before reading the method |
| `Origin` present and not allowed | 403 |

- Client sends: `Content-Type: application/json`, `Accept: application/json, text/event-stream`, `Authorization`. A plain JSON reply is valid; clients MUST support it.
- `Mcp-Session-Id`: optional in legacy, gone in modern. **Never send it.** Ignore it if received, ignore `Last-Event-ID`. A stateless server is fine.
- Do not redirect `/mcp` (no `/mcp` to `/mcp/`, no apex to www). claude.ai drops `Authorization` on a cross-host redirect.

Modern (2026-07-28) POSTs also carry `MCP-Protocol-Version: 2026-07-28`, `Mcp-Method: <method>`, and for `tools/call` `Mcp-Name: <tool name>`. We MUST check them against the body; on mismatch or missing: HTTP 400, error **-32020**. (`Mcp-Name` may be `=?base64?...?=`; decode first. Plain ASCII tool names avoid this.)

Modern errors:

| Case | HTTP | JSON-RPC code |
|---|---|---|
| Missing required `_meta` field (`protocolVersion`, `clientCapabilities`) | 400 | -32602 |
| Unsupported version | 400 | -32022, `data: {"supported":[...],"requested":"..."}` |
| Header mismatch | 400 | -32020 |
| Method we do not implement (incl. `ping`, `subscriptions/listen`) | 404 | -32601 |

Legacy: JSON-RPC errors go out with HTTP 200.

### 1.4 Modern JSON

Every request has this in `params`:
```json
"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28",
         "io.modelcontextprotocol/clientInfo":{"name":"claude-code","version":"1"},
         "io.modelcontextprotocol/clientCapabilities":{}}
```

`server/discover` response:
```json
{"jsonrpc":"2.0","id":1,"result":{
  "resultType":"complete",
  "supportedVersions":["2026-07-28","2025-11-25","2025-06-18","2025-03-26"],
  "capabilities":{"tools":{}},
  "instructions":"Knowitball studio: videos, schedule, posts, results, ideas, partners. Use for anything about our social media.",
  "ttlMs":300000,"cacheScope":"private",
  "_meta":{"io.modelcontextprotocol/serverInfo":{"name":"knowitball-hub","title":"Knowitball Hub","version":"1.0.0"}}}}
```

`tools/list` response:
```json
{"jsonrpc":"2.0","id":2,"result":{
  "resultType":"complete",
  "tools":[ <tool objects, section 1.6> ],
  "ttlMs":300000,"cacheScope":"private",
  "_meta":{"io.modelcontextprotocol/serverInfo":{"name":"knowitball-hub","version":"1.0.0"}}}}
```

`tools/call` request and response:
```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"today","arguments":{},"_meta":{ }}}
{"jsonrpc":"2.0","id":3,"result":{"resultType":"complete","content":[{"type":"text","text":"Nothing due."}],"isError":false}}
```
`resultType` is required on every modern result. `ttlMs` and `cacheScope` are required on discover and tools/list.

### 1.5 Legacy JSON

`initialize`:
```json
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"Anthropic","version":"1.0.0"}}}
```
Response (echo the client's version if we support it, else answer `2025-11-25`):
```json
{"jsonrpc":"2.0","id":1,"result":{
  "protocolVersion":"2025-11-25",
  "capabilities":{"tools":{}},
  "serverInfo":{"name":"knowitball-hub","title":"Knowitball Hub","version":"1.0.0"},
  "instructions":"..."}}
```
Then `{"jsonrpc":"2.0","method":"notifications/initialized"}` -> 202, empty.

`ping`: `{"jsonrpc":"2.0","id":9,"method":"ping"}` -> `{"jsonrpc":"2.0","id":9,"result":{}}`.

`tools/list` -> `{"result":{"tools":[...]}}`. `tools/call` -> `{"result":{"content":[...],"isError":false}}`. (Extra modern fields are not needed here.)

Do not rely on `clientInfo.name`: Claude sends `claude-ai`, `Anthropic`, `claude-code` and others.

### 1.6 Tools

```json
{"name":"results",
 "title":"Post results",
 "description":"Views, likes and comments for our posts, compared with each account's normal. Use when asked how a post or platform did.",
 "inputSchema":{"type":"object","properties":{"days":{"type":"integer","minimum":1,"maximum":90}},"additionalProperties":false},
 "outputSchema":{"type":"object","properties":{"posts":{"type":"array","items":{"type":"object"}}},"required":["posts"]},
 "annotations":{"title":"Post results","readOnlyHint":true,"openWorldHint":false}}
```
Write tool: `"annotations":{"readOnlyHint":false,"destructiveHint":true,"idempotentHint":false}`.

- Names: **ADVICE** `[a-z0-9_]`, at most 64 characters (Anthropic directory rule). Claude Code drops a tool whose `mcp__<server>__<tool>` exceeds 128.
- `inputSchema`: a `type:"object"` root; no `anyOf/oneOf/allOf` at the root; property names 1-64 of `[A-Za-z0-9_.-]`; valid JSON Schema 2020-12. No parameters: `{"type":"object","additionalProperties":false}`.
- Pagination: `tools/list` may return `nextCursor`; a missing `nextCursor` ends it. With a few dozen tools, return all, no cursor. Invalid cursor: -32602. Keep the order stable.
- `outputSchema` is optional. If declared, results MUST carry matching `structuredContent`.
- `structuredContent` result (also put the JSON in a text block):
```json
{"content":[{"type":"text","text":"{\"posts\":[]}"}],"structuredContent":{"posts":[]},"isError":false}
```
  Keep `structuredContent` an object: before 2026-07-28 it had to be one.
- **Two kinds of error.** Unknown tool or malformed request: JSON-RPC error `{"error":{"code":-32602,"message":"Unknown tool: x"}}`. Anything the model can fix or should report (bad date, not approved, upstream down): a normal result with `"isError":true` and a plain sentence in `content`.
- Annotations are hints, not enforcement.
- `instructions`: in discover and initialize. Claude Code uses it to decide when to search for our tools. Say what the server is for, first.
- `icons` (optional): `"icons":[{"src":"https://hub.example.com/icon.png","mimeType":"image/png","sizes":["96x96"]}]` on serverInfo or a tool; HTTPS or data URI, same origin. Whether claude.ai shows them for a custom connector: **NOT CONFIRMED**.

---

## 2. Authorization (OAuth) as Claude does it

### 2.1 Flow

1. Claude calls `POST /mcp` with no token.
2. We answer:
```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer resource_metadata="https://hub.example.com/.well-known/oauth-protected-resource/mcp", scope="studio"
```
A `401` is required; Claude ignores the header on a `200`, and a `200` with `isError` never starts sign-in.
3. Claude reads the protected resource metadata, takes **only the first** `authorization_servers` entry.
4. Reads `/.well-known/oauth-authorization-server` (falls back to `/.well-known/openid-configuration`; one is enough).
5. Client identity: CIMD, else DCR.
6. Browser to `/authorize` with PKCE S256 and `resource`.
7. We show our own login + consent, redirect back with `code`, `state`, `iss`.
8. Claude posts to `/token` (form-encoded), then calls `/mcp` with the access token.

Time limits: discovery, registration, token: **10 s**. Refresh: 30 s. Claude caches our metadata about 5 minutes.

### 2.2 Which client identity Claude uses

- Claude uses **CIMD** only when our metadata has BOTH `"client_id_metadata_document_supported": true` AND `"none"` in `token_endpoint_auth_methods_supported`. Otherwise it uses **DCR** (`registration_endpoint`). The connector dialog also lets a person choose CIMD, DCR, or their own client ID.
- CIMD is preferred by the spec; DCR is deprecated in 2026-07-28 but still works.

The two live documents (fetched 25 Dec 2026):

claude.ai, Desktop, mobile, Cowork: `client_id = https://claude.ai/oauth/mcp-oauth-client-metadata`
```json
{"client_id":"https://claude.ai/oauth/mcp-oauth-client-metadata","client_name":"Claude","client_uri":"https://claude.ai",
 "redirect_uris":["https://claude.ai/api/mcp/auth_callback"],
 "grant_types":["authorization_code","refresh_token","urn:ietf:params:oauth:grant-type:jwt-bearer"],
 "response_types":["code"],"token_endpoint_auth_method":"none"}
```
Claude Code: `client_id = https://claude.ai/oauth/claude-code-client-metadata`
```json
{"client_id":"https://claude.ai/oauth/claude-code-client-metadata","client_name":"Claude Code","client_uri":"https://claude.ai",
 "redirect_uris":["http://localhost/callback","http://127.0.0.1/callback"],
 "grant_types":["authorization_code","refresh_token"],"response_types":["code"],
 "application_type":"native","token_endpoint_auth_method":"none"}
```
Claude Code listens on a random port, e.g. `http://localhost:3118/callback`. **Match both loopback hosts ignoring the port** (path `/callback` exact). `--callback-port` fixes the port.

`https://claude.com/api/mcp/auth_callback`: Anthropic's current docs name **only claude.ai**. Third-party servers also allow claude.com. Need for it: **NOT CONFIRMED**. ADVICE: allow it in the DCR allowlist (it is Anthropic's domain), exact string only.

`client_name` that claude.ai sends in DCR (not CIMD): **NOT CONFIRMED**. Never decide anything on `client_name`.

ADVICE (safer and simpler): do not fetch arbitrary `client_id` URLs. Accept exactly the two URLs above and keep a copy of each document in code. No SSRF risk, and no dependency on the Worker reaching claude.ai. Cost: a change by Anthropic needs a code change. If you fetch instead: HTTPS only, check `client_id` equals the URL, small size limit, timeout, cache.

### 2.3 Endpoints we must have

| Endpoint | Needed for |
|---|---|
| `POST /mcp` | MCP |
| `GET /.well-known/oauth-protected-resource/mcp` | discovery (tried first) |
| `GET /.well-known/oauth-protected-resource` | same document, fallback |
| `GET /.well-known/oauth-authorization-server` | discovery |
| `GET /authorize` (+ our consent form POST) | sign-in |
| `POST /token` | code exchange, refresh |
| `POST /register` | DCR (fallback; other clients) |
| `POST /revoke` | optional. ADVICE: an admin page to revoke is enough |

Discovery documents:

```json
{"resource":"https://hub.example.com/mcp",
 "authorization_servers":["https://hub.example.com"],
 "scopes_supported":["studio"],
 "bearer_methods_supported":["header"]}
```
`resource` must equal the URL exactly as the person types it into Claude.

```json
{"issuer":"https://hub.example.com",
 "authorization_endpoint":"https://hub.example.com/authorize",
 "token_endpoint":"https://hub.example.com/token",
 "registration_endpoint":"https://hub.example.com/register",
 "response_types_supported":["code"],
 "grant_types_supported":["authorization_code","refresh_token"],
 "token_endpoint_auth_methods_supported":["none"],
 "code_challenge_methods_supported":["S256"],
 "scopes_supported":["studio","offline_access"],
 "client_id_metadata_document_supported":true,
 "authorization_response_iss_parameter_supported":true}
```

**/register** (JSON body, RFC 7591). Request (Claude's exact body **NOT CONFIRMED**; this is the standard shape):
```json
{"client_name":"Claude","redirect_uris":["https://claude.ai/api/mcp/auth_callback"],
 "grant_types":["authorization_code","refresh_token"],"response_types":["code"],"token_endpoint_auth_method":"none"}
```
Response **201**:
```json
{"client_id":"c_9f2...","client_id_issued_at":1798156800,"client_name":"Claude",
 "redirect_uris":["https://claude.ai/api/mcp/auth_callback"],
 "grant_types":["authorization_code","refresh_token"],"response_types":["code"],"token_endpoint_auth_method":"none"}
```
Bad redirect: 400 `{"error":"invalid_redirect_uri"}`. Claude registers a new client on every fresh connection. ADVICE: allow only the redirect URIs listed here (plus Grok's, section 5), rate limit.

**/authorize** (GET query):
```
response_type=code&client_id=...&redirect_uri=...&code_challenge=...&code_challenge_method=S256
&state=...&scope=studio%20offline_access&resource=https%3A%2F%2Fhub.example.com%2Fmcp
```
Checks: known client; `redirect_uri` allowed for that client; `S256` present; `resource` equals ours. If client or redirect is bad, show an error page, **do not redirect**. After consent:
```
302 https://claude.ai/api/mcp/auth_callback?code=...&state=<echoed>&iss=https%3A%2F%2Fhub.example.com
```
`iss` must be byte-identical to `issuer` (Claude Code fails the sign-in on a wrong one).

**/token** (`application/x-www-form-urlencoded`, NOT JSON; no client secret):
```
grant_type=authorization_code&code=...&redirect_uri=...&client_id=...&code_verifier=...&resource=https%3A%2F%2Fhub.example.com%2Fmcp
grant_type=refresh_token&refresh_token=...&client_id=...&resource=https%3A%2F%2Fhub.example.com%2Fmcp
```
Response 200, `Cache-Control: no-store`:
```json
{"access_token":"at_...","token_type":"Bearer","expires_in":3600,"refresh_token":"rt_...","scope":"studio offline_access"}
```
Errors 400: `{"error":"invalid_grant"}` for a dead, used or unknown code or refresh token. Claude needs exactly `invalid_grant` for a dead refresh token.

Checks: code single use, short life (ADVICE: 60 s-5 min), bound to client, redirect_uri, challenge, resource, user. `base64url(SHA256(code_verifier)) == code_challenge`.

### 2.4 Tokens

- Claude refreshes on a 401, and up to 5 minutes before expiry.
- **Rotate** the refresh token on every use (required for public clients); return the new one in the same response.
- ADVICE: access 1 h; refresh 90 days sliding; keep the previous refresh token valid for about 60 s so a retried or parallel refresh does not log the person out.
- ADVICE: opaque random tokens, store only hashes, with `user`, `aud`, `scope`, `expiry`.
- **Cloudflare:** do not keep codes or rotating refresh tokens in Workers KV. KV is eventually consistent (up to 60 s or more between locations, misses are cached too). The person's browser and Anthropic's token call hit different locations. Use D1 or a Durable Object.

### 2.5 Scopes

- Claude asks for the `scope` in our 401 header, else `scopes_supported` from the resource metadata; it adds `offline_access` if the authorization server lists it (that is how we get refresh tokens).
- Do not put `offline_access` in the 401 header or the resource metadata.
- ADVICE: one scope, `studio`. More scope later: `403` + `WWW-Authenticate: Bearer error="insufficient_scope", scope="studio studio.post"`.

---

## 3. Fixed key instead of OAuth

### 3.1 claude.ai custom connector

**Yes, by request header. No, not in the URL.**

- The "Add custom connector" dialog offers sign-in: **OAuth**, **API key**, or **No sign-in**, plus extra request headers. All plans (Free, Pro, Max, Ultra, Team, Enterprise). Up to 4 headers.
- API key "Send as": `Authorization: Bearer` (adds "Bearer"), `Authorization` (no prefix), or another header. `authorization`, `x-api-key`, `x-auth-token` work for everyone; other header names need Anthropic approval.
- One key is shared by everyone who uses that connector (on Team/Enterprise: the whole org). It cannot identify a person.
- Key in the URL (`?token=`): Anthropic says **never accept it**; the MCP spec forbids tokens in the query string. A secret path segment as the key would technically be a "No sign-in" URL: ADVICE: do not.
- To change the key or URL, remove the connector and add it again.
- Some dialog versions show different labels (docs say there is more than one form). If "API key" is missing: choose "No sign-in" and add the header under "Request headers", typing the full value `Bearer <key>`.

### 3.2 Claude Code in a terminal

```bash
claude mcp add --transport http --scope user knowitball https://hub.example.com/mcp \
  --header "Authorization: Bearer KEY"
```
- `.mcp.json` supports `${VAR}` in `headers`: `{"mcpServers":{"knowitball":{"type":"http","url":"https://hub.example.com/mcp","headers":{"Authorization":"Bearer ${KIB_HUB_KEY}"}}}}`
- With an `Authorization` header set, a 401 shows "failed"; it does **not** fall back to OAuth.
- Without a header: run `/mcp` (or `claude mcp login knowitball`) for OAuth.
- Claude Code also loads claude.ai connectors automatically when logged in with a claude.ai subscription (not with `ANTHROPIC_API_KEY`, `CLAUDE_CODE_OAUTH_TOKEN`, Bedrock etc.). A local server with the same URL hides the connector.
- `claude mcp add --web <name> <url>` adds it to the claude.ai account (no headers there).

### 3.3 Claude Code cloud sessions

- **Yes, connectors added on claude.ai show up.** The cloud host passes them in; calls travel through Anthropic's servers; the session's proxy holds the authorization. No sign-in can be run inside the session: reconnect at claude.ai/customize/connectors.
- In your **own** environment no network allowlist entry is needed. In a **shared** environment set to **None**, or ever saved as Limited with "Allow package managers" unticked, the connector can be missing unless an Owner adds our host to Allowed domains.
- Org tool settings apply (`ask` prompts on every call; `blocked` hides the tool). A scheduled cloud task may run without an `ask` tool.
- A session waiting on your approval counts as idle and can expire.
- The repo's `.mcp.json` servers also load (sessions started with one repository). `claude mcp add` local/user servers do **not**. ADVICE (not verified): a `.mcp.json` server is a direct connection, so our host must be allowed by the environment's network and the key variable must exist there. This repo is public: never commit a key.
- Elicitation and tool limits for connectors in cloud: see the Claude Code MCP page.

---

## 4. Limits and behaviour

| Thing | claude.ai / Desktop | Claude Code |
|---|---|---|
| Result size | about 150,000 characters | 25,000 tokens (`MAX_MCP_OUTPUT_TOKENS`); text over 50,000 characters is saved to a file; `_meta["anthropic/maxResultSizeChars"]` raises it to max 500,000; JSON body cap 16 MiB |
| Tool call time | 240 s | 60 s to start responding by default (`MCP_TIMEOUT` raises it); 5 min idle; runs over 2 min go to the background |
| Error text | NOT CONFIRMED | over about 11,000 characters is cut in the middle |
| Tool count | no limit documented (NOT CONFIRMED) | no per-server cap |
| Description length | NOT CONFIRMED | 4,096 characters upfront (also instructions), 16,384 when loaded by tool search |

- **On demand loading:** Claude Code defers all MCP tools by default: only names and `instructions` load, then tool search. `_meta["anthropic/alwaysLoad"]: true` loads a tool upfront. claude.ai: the person chooses "Load tools when needed" or "Tools already loaded". Write descriptions that start with the words people would use.
- **Images in results:** `{"type":"image","data":"<base64>","mimeType":"image/png"}`. Supported. Claude Code: PNG, JPEG, GIF, WebP, scaled down inline, counts against the token limit. claude.ai size cap for images: NOT CONFIRMED. ADVICE: small thumbnails plus a link.
- **Approvals:** each claude.ai connector tool can be **Always allow / Needs approval / Always ask / Blocked** (not every account has "Always ask"; a later "Always allow" overrides it). In Auto mode, a tool marked destructive is still checked or asked, even when set to Always allow. Default setting per tool from annotations: **NOT CONFIRMED**. Claude Code: `readOnlyHint` lets calls run in parallel; `readOnlyHint`/`idempotentHint` lets it repeat a call after a dropped connection (so never set them on posting tools). `_meta["anthropic/requiresUserInteraction"]: true` forces a Claude Code prompt on every call.
- **So: annotations are not our "yes".** ADVICE: the "approve before posting" rule must be enforced on the server (a draft that a signed-in person approves). Note a shared fixed key cannot prove who said yes.
- Long jobs: do not block; return an id and have a status tool.

---

## 5. Exact clicks

### 5.1 claude.ai, Free / Pro / Max / Ultra (web or desktop app)

1. Open claude.ai/customize/connectors (desktop app: sidebar **Customize** > **Connectors**; may read **Plugins**).
2. **Add** > **Add custom connector**.
3. Paste `https://hub.example.com/mcp` (and a name if asked). **Continue**.
4. Sign-in method: keep **OAuth** (marked Detected) with "Claude's OAuth client (CIMD)". Or choose **API key**, paste it, Send as **Authorization: Bearer**.
5. **Add**. Then **Connect** and sign in on our page.
6. In a chat: **+** > **Connectors** > turn it on. Tool permissions: claude.ai/customize/connectors/yours > our connector.

Phones: add on web or desktop; it is then available on mobile. Free plan: one custom connector.

### 5.2 Team / Enterprise

Who may add: **Team: Owners and Primary Owners only. Enterprise: also members with a custom role that includes "Manage access to Libraries".** Members cannot.

Owner: **Organization settings > Connectors** (claude.ai/admin-settings/connectors) > **Add** > hover **Custom** > **Web** > URL > **Continue** > check name > choose sign-in > **Add**.
Each member: claude.ai/customize/connectors > find it (labelled **Custom**) > **Connect**.

### 5.3 Grok Bot (docs.grok.com; not tried by us)

1. Desktop app: sidebar **Connect apps**.
2. At the bottom: **Add a custom connector**.
3. **Name**: Knowitball Hub. **Type**: **Remote HTTPS**. **Server URL**: `https://hub.example.com/mcp`.
4. **HTTP headers**: `Authorization` = `Bearer <Grok's own key>`. Leave Client ID empty.
5. **Add plugin**. It should appear under **Installed**.
6. **Settings > General > Custom rules** (Auto-review on): add "publish, schedule or approve a post with Knowitball Hub" -> **Ask first**.

- A team admin's connector policy can block it ("Disabled by team admin"; MCP allowlist is Enterprise only).
- Slack: the Main Bot is enabled by a team admin (**Enable Slack for main Bots**, link on the docs' Slack page). A **Team Bot**: open its details > **Bring to your team's Slack** > **Connect** (Slack admin may need to approve). In Slack channels a Team Bot uses only the apps and secrets its owner or a Manager added, under **Plugins**. Whether a custom connector with a header can be attached to a Team Bot: **NOT CONFIRMED**; test it.
- A connected app is available to **every** Bot that account runs.
- Grok Bot supports OAuth 2.1 + PKCE, DCR, CIMD and static headers. Its redirect URI is **NOT CONFIRMED**. Grok Build (related product) documents `https://www.cursor.com/agents/mcp/oauth/callback` and `http://localhost:8787/callback`; only needed if Grok uses OAuth.
- Its traffic comes from the IPs in https://cursor.com/docs/ips.json.
- The xAI **API** (not the Bot) takes `authorization` and `headers` on the remote MCP tool.

---

## 6. Security musts

- **Origin:** MUST validate. No `Origin`: allow. Present and not on an allowlist (our origin; ADVICE also `https://claude.ai`, `https://claude.com`): 403. What Origin Anthropic sends is **NOT CONFIRMED**, and Anthropic warns that strict checks can reject its requests: log rejections and test.
- **Audience:** accept only tokens we issued for `https://hub.example.com/mcp`. Compare canonical form (lowercase scheme/host, no trailing slash).
- **No passthrough:** never forward the incoming token to Supabase, Meta, YouTube etc. Use our own credentials for those.
- Tokens only in the `Authorization` header. Never log them or the codes.
- **Consent page:** show the redirect URI hostname clearly (required), name the client by the `client_id` URL's host rather than `client_name`, extra warning for localhost-only redirects, never auto-approve, require our own login, CSRF token on the form, `Content-Security-Policy: frame-ancestors 'none'`, echo `state`.
- Exact redirect matching (except the loopback port).
- **Rate limits:** all Claude users arrive from the same Anthropic addresses, so limit by token/user, not only by IP. Limit `/register`, `/authorize` login attempts, `/token`. MCP says servers MUST rate limit tool calls.
- Validate every tool input; check permission per call.
- **WAF:** Cloudflare bot protection or rate rules must not block `/mcp`, `/.well-known/*`, `/token`, `/register`. Anthropic outbound IPv4: `160.79.104.0/21` and `153.61.208.0/20`. Do not use IP as the only access control. Our host needs a public **IPv4 (A record)** and port **443**.

---

## 7. Directory rules and a private connector

A custom connector gets **no Anthropic review**; the directory rules apply only if we submit it. What can still bite:

- Custom header names beyond the standard ones need Anthropic approval.
- Free plan: one custom connector.
- Claude may mark an MCP App from a custom connector "Unverified".
- Settings (auth, headers, URL) cannot be edited, only removed and re-added.

If we ever list it: every tool needs `title` plus `readOnlyHint` or `destructiveHint`; read and write must be separate tools (no catch-all); names at most 64; no behaviour instructions in descriptions; privacy policy, docs, test account, 3 example prompts; **AI image/video/audio generation and money transfer are not accepted**; do not collect conversation data.

Known risk: there are open GitHub reports (anthropics/claude-ai-mcp) of custom connectors that connect but whose tools never appear in chat. Test early in claude.ai itself, not only Claude Code.

---

## 8. Test list

```bash
curl -i -X POST https://hub.example.com/mcp                       # 401 + WWW-Authenticate
curl -i https://hub.example.com/mcp                               # 405 (or 401)
curl -i https://hub.example.com/.well-known/oauth-protected-resource/mcp
curl -i https://hub.example.com/.well-known/oauth-authorization-server
npx @modelcontextprotocol/inspector --cli https://hub.example.com/mcp --transport http --method tools/list
```
Then: Claude Code with `--header`; Claude Code OAuth (`/mcp`); claude.ai OAuth; phone; a cloud session; Grok Bot. After an hour, check refresh still works.

---

## Sources

MCP spec
- https://modelcontextprotocol.io/llms.txt
- https://modelcontextprotocol.io/specification/2026-07-28/changelog.md
- https://modelcontextprotocol.io/specification/2026-07-28/basic/index.md
- https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning.md
- https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http.md
- https://modelcontextprotocol.io/specification/2026-07-28/server/discover.md
- https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md
- https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching.md
- https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/pagination.md
- https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/index.md
- https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/authorization-server-discovery.md
- https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration.md
- https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations.md
- https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle.md
- https://modelcontextprotocol.io/specification/2025-11-25/basic/transports.md
- https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/ping.md
- https://modelcontextprotocol.io/specification/2025-06-18/changelog.md

Anthropic
- https://claude.com/docs/connectors/building/index.md
- https://claude.com/docs/connectors/building/authentication.md
- https://claude.com/docs/connectors/building/lazy-authentication.md
- https://claude.com/docs/connectors/building/troubleshooting.md
- https://claude.com/docs/connectors/building/testing.md
- https://claude.com/docs/connectors/building/elicitation.md
- https://claude.com/docs/connectors/building/review-criteria.md
- https://claude.com/docs/connectors/custom/add-unlisted.md
- https://claude.com/docs/connectors/getting-started.md
- https://claude.com/docs/cowork/safety.md
- https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp
- https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy
- https://code.claude.com/docs/en/mcp
- https://code.claude.com/docs/en/cloud-environments
- https://code.claude.com/docs/en/claude-code-on-the-web
- https://platform.claude.com/docs/en/api/ip-addresses
- https://claude.ai/oauth/mcp-oauth-client-metadata
- https://claude.ai/oauth/claude-code-client-metadata

xAI
- https://docs.grok.com/grok-bot/computer-and-apps.md
- https://docs.grok.com/grok-bot/mcp.md
- https://docs.grok.com/grok-bot/slack.md
- https://docs.grok.com/grok-bot/team-bots.md
- https://docs.grok.com/grok-bot/create-a-team-bot.md
- https://docs.grok.com/grok-bot/approvals-security-and-privacy.md
- https://docs.grok.com/grok-bot/security.md
- https://docs.grok.com/grok-bot/teams-and-enterprises.md
- https://docs.grok.com/build/agents-window/mcp.md
- https://docs.grok.com/developers/tools/remote-mcp.md

Other
- https://developers.cloudflare.com/kv/concepts/how-kv-works/
- https://github.com/anthropics/claude-ai-mcp/issues/1313 (seen in search results only)
- Our notes: `docs/marketing/slack-bot-plan.md`, `docs/marketing/grok-assistant.md`
