/** The whole hub in memory with the connector in front of it: the address book, two profiles, and a client that speaks to it the way real apps do. */
import { createHash, randomBytes } from "node:crypto";
import { Answers, migrate, type ArgsOf, type Ran, type ResultOf, type RuleName } from "../worker/core/areas";
import { BOOK, Book, type BookArgs, type BookName, type BookResult } from "../worker/core/book";
import { HUB, readArgs, type Actor, type Outside } from "../worker/core/kit";
import type { Db } from "../worker/core/db";
import type { Hub } from "../worker/connector/hub";
import { mcp, NEW } from "../worker/connector/protocol";
import { signIn } from "../worker/connector/signin";
import { toolList, useTool } from "../worker/connector/tools";
import type { Plan } from "../worker/connector/tools/kit";
import { attempt } from "../worker/lib/reply";
import type * as T from "../shared/types";
import { memoryDb, START } from "./world";

const HOME = "https://hub.test";
export const SITE = HOME, PASS = "purple lemon train", BACK = "https://claude.ai/api/mcp/auth_callback", CLAUDE = "https://claude.ai/oauth/mcp-oauth-client-metadata";
export interface Room { db: Db; out: Outside; answers: Answers; told: Ran[]; as<N extends RuleName>(who: Actor, name: N, args: ArgsOf<N>): ResultOf<N>; hub<N extends RuleName>(name: N, args: ArgsOf<N>): ResultOf<N>; upload(who: Actor, videoId: string, o?: { type?: string; name?: string; seconds?: number }): NonNullable<ResultOf<"file.ready">["version"]> }

/** `site` and `upload`: for the hub on a real port (server.ts). */
export function door(o: { site?: string; upload?: (space: string, f: T.FileRow) => Promise<Plan>; link?: (key: string, download: boolean) => string } = {}) {
  const SITE = o.site ?? HOME;
  const clock = { now: START }, book = new Book(memoryDb(), () => clock.now); book.migrate(); const harry = book.addPerson("Harry", true), mikey = book.addPerson("Mikey"), sam = book.addPerson("Sam"), vee = book.addPerson("Vee");
  const kib = book.addSpace({ name: "Knowitball", by: harry }), own = book.addSpace({ name: "Harry", by: harry }); book.setMember(kib, mikey, "owner", true); book.setMember(kib, sam, "member", false); book.setMember(kib, vee, "viewer", false);
  const rooms = new Map<string, Room>(), pictures = new Map<string, { bytes: Uint8Array; type: string }>();
  for (const [id, name, handle, who] of [[kib, "Knowitball", "knowitball", [["Harry", harry, "owner", true], ["Mikey", mikey, "owner", true], ["Sam", sam, "member", false], ["Vee", vee, "viewer", false]]], [own, "Harry", "harry", [["Harry", harry, "owner", true]]]] as const) {
    const db = memoryDb(), out: Outside = { now: () => clock.now, site: SITE, link: (f, x) => o.link?.(f.key, !!x?.download) ?? `${SITE}/m/${f.key}${x?.download ? "?d=1" : ""}` }; migrate(db); const answers = new Answers(db, out);
    const r: Room = { db, out, answers, told: [], as: (w, n, a) => answers.run(w, n, a).result as never, hub: (n, a) => answers.run(HUB, n, a).result as never, upload: (w, videoId, o = {}) => { const still = o.type?.startsWith("image/"), f = r.as(w, "file.start", { name: o.name ?? (still ? "a.png" : "cut.mp4"), type: o.type ?? "video/mp4", bytes: 5_000_000, what: { to: "version", videoId } }); return r.hub("file.ready", { id: f.id, bytes: 5_000_000, ...(still ? {} : { seconds: o.seconds ?? 40 }), width: 1080, height: still ? 1350 : 1920 }).version!; } };
    r.hub("people.set", { space: { id, handle, name, colour: "#14432a", tz: "Europe/London" }, people: who.map(([n, pid, role, canApprove]) => ({ id: pid, name: n, colour: "#1f7a4a", role, canApprove })) }); rooms.set(id, r);
  }
  const calls: { space: string; name: string }[] = [], hub: Hub = {
    site: SITE, secret: "a secret only for these tests, long enough", now: () => clock.now,
    me: async (t) => book.me(t), knock: async (b) => book.knock(b), client: async (id) => book.client(id), addClient: async (o, from) => attempt(() => book.addClient(o, from)), allowChat: async (t, a) => attempt(() => book.allowChat(t, a)), swap: async (a, from) => book.swap(a, from),
    tool: async (space, who, name, args, many) => { const r = rooms.get(space)!; calls.push({ space, name }); return useTool({ who, site: SITE, now: clock.now, run: (n, a) => r.answers.run(who, n, a), together: (fn) => r.db.tx(fn), undone: () => r.answers.forget(), settled: async (all) => { r.told.push(...all); }, upload: async (f) => o.upload?.(space, f) ?? ({ fileId: f.id, url: `${SITE}/u/t-${f.id}`, partSize: 32 * 1024 ** 2, parts: 1, ends: clock.now + 2 * 86_400_000 }), picture: async (id, most) => { const p = pictures.get(id); return p && p.bytes.length <= most ? p : null; } }, name, args, many); },
    tools: async (entries) => JSON.stringify({ tools: toolList(entries) }),
  };
  /** Signs somebody in to the site, and gives back their cookie. */
  const sessions = new Map<string, string>(), session = (who: string, login: string) => { let s = sessions.get(who); if (!s) { s = book.acceptInvite(book.inviteFor(who, harry), { login, password: PASS, device: "Mac" })!; sessions.set(who, s); } return s; };
  const ask = <N extends BookName>(t: string, name: N, args: BookArgs<N>): BookResult<N> => { const d = BOOK[name] as unknown as { args: never; run: (...x: unknown[]) => BookResult<N> }; return d.run(book, book.me(t), readArgs(d.args, args)); };
  /** A key made in Settings, by Mikey unless somebody else is named. */
  const key = (o: Partial<BookArgs<"keys.create">> = {}, by: [string, string] = [mikey, "mikey"]) => ask(session(...by), "keys.create", { space: kib, label: "Mikey's Claude", kind: "claude", ...o }).key;
  const site = (person: string, name: string, more: Partial<Actor> = {}): Actor => ({ personId: person, name, via: "site", role: "owner", canApprove: true, label: null, only: null, ...more });

  /* ---- the sign-in, step by step as a real app does it ---- */
  const visit = (path: string, o: RequestInit & { session?: string | null; ours?: boolean; from?: string } = {}) => { const { session: s, ours, from, ...init } = o, u = new URL(path, SITE); return signIn(new Request(u, { redirect: "manual", ...init }), u, hub, { session: s ?? null, ours: ours ?? false, from: from ?? "203.0.113.9" }); };
  const form = (path: string, f: Record<string, string | string[]>, o: Parameters<typeof visit>[1] = {}) => { const b = new URLSearchParams(); for (const [k, v] of Object.entries(f)) for (const x of [v].flat()) b.append(k, x); return visit(path, { method: "POST", body: b.toString(), ...o, headers: { "content-type": "application/x-www-form-urlencoded", ...(o.headers as Record<string, string> | undefined) } }); };
  const pkce = () => { const verifier = randomBytes(32).toString("base64url"); return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") }; };
  const start = (o: Record<string, string | undefined> = {}, p = pkce()) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries({ response_type: "code", client_id: CLAUDE, redirect_uri: BACK, code_challenge: p.challenge, code_challenge_method: "S256", state: "st-1", resource: `${SITE}/mcp`, scope: "studio offline_access", ...o })) if (v !== undefined) q.set(k, v); return { ...p, path: `/authorize?${q}` }; };
  const ticketIn = (html: string) => /name="ticket" value="([^"]+)"/.exec(html)?.[1] ?? "";
  /** From the app's first link to its tokens, with somebody pressing Allow. */
  async function join(o: { who?: [string, string]; spaces?: string[]; job?: "helper" | "look"; yes?: boolean; ask?: Record<string, string> } = {}) {
    const s = session(...(o.who ?? [mikey, "mikey"])), a = start(o.ask), page = await (await visit(a.path, { session: s })).text(), r = await form(a.path, { ticket: ticketIn(page), do: "allow", job: o.job ?? "helper", ...(o.yes ? { yes: "1" } : {}), space: o.spaces ?? [kib] }, { session: s, ours: true });
    const to = new URL(r.headers.get("location") ?? SITE), code = to.searchParams.get("code") ?? "", t = await form("/token", { grant_type: "authorization_code", code, redirect_uri: o.ask?.redirect_uri ?? BACK, client_id: o.ask?.client_id ?? CLAUDE, code_verifier: a.verifier, resource: `${SITE}/mcp` });
    return { page, answer: r, to, code, verifier: a.verifier, status: t.status, tokens: (await t.json()) as { access_token: string; refresh_token: string; expires_in: number; token_type: string; scope: string } };
  }

  /* ---- a client that speaks the protocol ---- */
  let id = 0;
  const post = (bearer: string | null, body: unknown, head: Record<string, string> = {}, init: RequestInit = {}) => mcp(new Request(`${SITE}/mcp`, { method: "POST", ...init, headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(bearer ? { authorization: `Bearer ${bearer}` } : {}), ...head }, ...(init.method && init.method !== "POST" ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) }), hub);
  /** One request of the newest protocol (2026-07-28), with everything it asks for. */
  const modern = (bearer: string | null, method: string, params: Record<string, unknown> = {}, head: Record<string, string> = {}) => post(bearer, { jsonrpc: "2.0", id: ++id, method, params: { ...params, _meta: { "io.modelcontextprotocol/protocolVersion": NEW, "io.modelcontextprotocol/clientInfo": { name: "test", version: "1" }, "io.modelcontextprotocol/clientCapabilities": {} } } }, { "mcp-protocol-version": NEW, "mcp-method": method, ...(typeof params.name === "string" ? { "mcp-name": params.name } : {}), ...head });
  /** One request the way the older apps do it. */
  const older = (bearer: string | null, method: string, params?: Record<string, unknown>, head: Record<string, string> = { "mcp-protocol-version": "2025-06-18" }) => post(bearer, { jsonrpc: "2.0", id: ++id, method, ...(params ? { params } : {}) }, head);
  interface Result { text: string; error: boolean; picture: { data: string; mimeType: string } | null; raw: Record<string, unknown> }
  const use = async (bearer: string, name: string, args: Record<string, unknown> = {}): Promise<Result> => {
    const r = await modern(bearer, "tools/call", { name, arguments: args }), j = (await r.json()) as { result?: { content: { type: string; text?: string; data?: string; mimeType?: string }[]; isError?: boolean }; error?: { message: string } }; if (!j.result) throw new Error(j.error?.message ?? String(r.status));
    const p = j.result.content.find((c) => c.type === "image"); return { text: j.result.content.filter((c) => c.type === "text").map((c) => c.text).join("\n"), error: j.result.isError === true, picture: p ? { data: p.data!, mimeType: p.mimeType! } : null, raw: j.result as never };
  };
  const tools = async (bearer: string) => ((await (await modern(bearer, "tools/list")).json()) as { result: { tools: { name: string; description: string; inputSchema: { type: string; properties: Record<string, unknown>; required?: string[]; additionalProperties: boolean }; annotations: Record<string, boolean>; _meta?: Record<string, unknown> }[] } }).result.tools;
  return { clock, book, hub, rooms, calls, pictures, ids: { harry, mikey, sam, vee, kib, own }, room: (space = kib) => rooms.get(space)!, session, ask, key, site, visit, form, start, ticketIn, join, post, modern, older, use, tools };
}
export type Door = ReturnType<typeof door>;

/** A lived-in profile: 90 videos of which 12 have a day and 6 a finished version, accounts, examples, pages and notes. */
export function fill(d: Door, many = 90) {
  const r = d.room(), H = d.site(d.ids.harry, "Harry"), M = d.site(d.ids.mikey, "Mikey"), main = r.as(H, "group.save", { name: "Main" }).id, second = r.as(H, "group.save", { name: "Second" }).id, videos: string[] = [];
  const add = (groupId: string, platform: "youtube" | "tiktok" | "instagram" | "facebook_page" | "facebook_profile" | "x", name: string) => r.as(H, "account.add", { groupId, platform, name, byHand: platform === "facebook_profile", target: { short: platform === "x" ? 0 : 7, ...(platform === "youtube" ? { long: 1 } : {}) } }), acc = { yt: add(main, "youtube", "Knowitball"), tt: add(main, "tiktok", "Knowitball"), ig: add(main, "instagram", "Knowitball"), fb: add(main, "facebook_page", "Knowitball"), me: add(main, "facebook_profile", "Harry"), tt2: add(second, "tiktok", "Knowitball 2") };
  for (const [k, a] of Object.entries(acc)) if (a.how !== "hand") r.hub("account.joined", { id: a.id, platform: a.platform, how: "service", externalId: `ext-${k}`, name: a.name, personId: d.ids.harry, sealed: "sealed" });
  const stages = ["idea", "script", "making", "review"] as const, names = ["Why Raphinha left Leeds for less money", "The Cunha slip nobody saw", "Real Madrid 2018: where are they now", "Could prime Haaland stop the asteroid", "Last to stay wins the World Cup", "What if you were born as Mbappe", "The match that never ended", "Ronaldo's free kick, explained"];
  for (let i = 0; i < many; i++) { const day = 28 + Math.floor(i / 4); videos.push(r.as(i % 3 ? M : H, "video.create", { title: `${names[i % names.length]} ${i + 1}`, kind: i % 9 === 8 ? "long" : i % 11 === 10 ? "static" : "short", stage: i < 6 ? "review" : i < 20 ? "making" : stages[i % 2]!, hook: ["Question", "Bold claim", "Story"][i % 3]!, ...(i < 12 ? { planDate: day <= 31 ? `2026-12-${day}` : `2027-01-0${day - 31}`, planTime: i % 2 ? "18:00" : "12:30" } : {}), ...(i < 6 ? { words: { caption: `He had it all. Then he left. What would you have done?`, hashtags: ["football", "premierleague"] } } : {}) }).id); }
  for (let i = 0; i < 6; i++) r.upload(i % 2 ? M : H, videos[i]!); return { r, H, M, main, second, acc, videos };
}
