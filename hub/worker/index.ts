/** The front door. Works out who is asking, then passes the question to the right part. */
import type { Entry } from "./core/book";
import { HUB, oops, type Actor } from "./core/kit";
import type { News } from "./core/push";
import { directory, spaceOf, type Env } from "./env";
import { answer, got, json, refuse, sorry, type Reply } from "./lib/reply";
import { same } from "./lib/secret";
import { openUpload, serveMedia, takeUpload } from "./media";
import { page } from "./page";
import { sharePage } from "./share";
import { connect } from "./connect/index";
import { connector } from "./connector/index";
import { readBody } from "./connector/signin";
import type * as T from "../shared/types";

export { Directory } from "./directory";
export { Space } from "./space";

/* ------------------------------------------------ cookies */
const cookieName = (env: Env) => (env.SITE.startsWith("https:") ? "__Host-hub" : "hub");
export const sessionOf = (req: Request, env: Env) => { const n = cookieName(env); for (const c of (req.headers.get("cookie") ?? "").split(/;\s*/)) if (c.startsWith(n + "=")) return c.slice(n.length + 1); return null; };
const setCookie = (env: Env, v: string, days: number) => `${cookieName(env)}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${days * 86_400}${env.SITE.startsWith("https:") ? "; Secure" : ""}`;
/** A cookie only counts for a change when the request comes from our own page. */
const ours = (req: Request, env: Env) => { const o = req.headers.get("origin"), site = new URL(env.SITE).origin; return o ? o === site : req.headers.get("sec-fetch-site") === "same-origin"; };
const body = async (req: Request, max = 2_000_000): Promise<Record<string, unknown>> => { const t = await readBody(req, max); if (!t) return {}; try { const v = JSON.parse(t) as unknown; return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {}; } catch { return {}; } };
const from = (req: Request) => req.headers.get("cf-connecting-ip") ?? "here";
const device = (req: Request) => { const u = req.headers.get("user-agent") ?? ""; const os = /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Mac OS X/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : /Linux/.test(u) ? "Linux" : "Device", b = /Edg\//.test(u) ? "Edge" : /Chrome\//.test(u) ? "Chrome" : /Firefox\//.test(u) ? "Firefox" : /Safari\//.test(u) ? "Safari" : ""; return b ? `${os}, ${b}` : os; };

/** The key a chat, bot or browser button sent. Something that isn't one counts as none, so it can't be used to skip the check on where a cookie came from. */
const keyOf = (req: Request) => { const k = req.headers.get("x-hub-key") ?? /^Bearer (\S+)$/.exec(req.headers.get("authorization") ?? "")?.[1]; return k?.startsWith("hub_") ? k : null; };
/** Whoever is asking, in one profile: a person with a cookie, or a chat, bot or browser button with its key. */
async function who(req: Request, env: Env, space: string | null): Promise<Reply<Entry>> {
  const key = keyOf(req);
  if (key) { const e = await directory(env).enterKey(key); if (!e) return { ok: false, code: "login", message: "That key doesn't work. It may have been switched off." }; if (space && space !== e.space.id && space !== e.space.handle) return { ok: false, code: "no", message: `This key only works in ${e.space.name}.` }; return { ok: true, value: e }; }
  const t = sessionOf(req, env); if (!t) return { ok: false, code: "login", message: "You're signed out. Sign in again." }; if (!space) return { ok: false, code: "bad", message: "Say which profile." };
  const r = (await directory(env).enter(t, space)) as Reply<Entry | null>; return !r.ok ? r : r.value ? { ok: true, value: r.value } : { ok: false, code: "login", message: "You're signed out. Sign in again." };
}

async function api(req: Request, env: Env, url: URL): Promise<Response> {
  const [, , area = "", id = "", verb = ""] = url.pathname.split("/"), dir = directory(env), t = sessionOf(req, env), keyed = area === "s" && !!keyOf(req);
  if (area === "setup") return setup(req, env); if (area === "ping") return json({ value: "ok", version: env.VERSION });
  // Live updates come first: a browser can't send our usual headers with them, so the page's address is checked instead.
  if (area === "s" && verb === "live") { if (!ours(req, env)) return refuse("no", "Open this from the hub."); const w = await who(req, env, id); if (!w.ok) return answer(w); const h = new Headers(req.headers); h.set("x-hub-person", w.value.actor.personId); return spaceOf(env, w.value.space.id).fetch(new Request(req.url, { headers: h })); }
  if (req.method === "GET" && area === "me") { const m = t ? await dir.me(t) : null; return m ? json({ value: { person: m.person, spaces: m.spaces } }) : refuse("login", "You're signed out. Sign in again."); }
  if (req.method === "GET" && area === "push") return phoneAsks(env, t, id);
  if (req.method !== "POST") return refuse("bad", "That address needs a POST."); if (!keyed && !ours(req, env)) return refuse("no", "Open this from the hub.");
  const b = await body(req);
  switch (area) {
    case "login": { const r = (await dir.signIn({ login: String(b.login ?? ""), password: String(b.password ?? ""), from: from(req), device: device(req) })) as Reply<string>; return r.ok ? json({ value: { ok: true } }, 200, { "set-cookie": setCookie(env, r.value, 180) }) : answer(r); }
    case "logout": if (t) await dir.signOut(t); return json({ value: { ok: true } }, 200, { "set-cookie": setCookie(env, "", 0) });
    case "invite": { const tok = String(b.token ?? ""); if (id === "look") return answer(await dir.lookInvite(tok, t)); const s = (k: string) => (typeof b[k] === "string" ? (b[k] as string) : undefined), r = (await dir.acceptInvite(tok, { name: s("name"), login: s("login"), password: s("password"), asMe: b.asMe === true ? t : null, device: device(req), from: from(req) })) as Reply<string | null>; if (r.ok && r.value && t) await dir.signOut(t); return r.ok ? json({ value: { ok: true } }, 200, r.value ? { "set-cookie": setCookie(env, r.value, 180) } : {}) : answer(r); }
    case "hub": if (!t) return refuse("login", "You're signed out. Sign in again."); if (id === "apps") return answer(await dir.apps(t)); if (id === "app") return answer(await dir.setApp(t, String(b.name ?? ""), b.value ?? null)); return answer(await dir.ask(t, String(b.do ?? ""), b.with ?? {}));
    case "s": {
      const w = await who(req, env, id === "key" ? null : id); if (!w.ok) return answer(w); const { actor, space } = w.value, sp = spaceOf(env, space.id);
      if (verb === "run") return answer(await sp.run(actor, String(b.do ?? ""), b.with ?? {})); if (verb === "many") return json({ value: await sp.many(actor, (Array.isArray(b.all) ? b.all : []).slice(0, 40) as { do: string; with: unknown }[]) });
      if (verb === "upload") return answer(await upload(env, space.id, actor, b)); if (verb === "who") return json({ value: { space, name: actor.name, via: actor.via, label: actor.label, role: actor.role, canApprove: actor.canApprove } });
    }
  }
  return refuse("bad", "There is nothing at that address.");
}
/** Messages to phones: the hub's public key for switching them on, and what to show once a phone was woken (web/public/sw.js). Only for somebody who is signed in there. */
async function phoneAsks(env: Env, t: string | null, what: string): Promise<Response> {
  const all = t ? ((await directory(env).everywhere(t)) as Entry[] | null) : null; if (!all) return refuse("login", "You're signed out. Sign in again."); if (what === "key") return json({ value: await directory(env).pushKey() }); if (what !== "news") return refuse("bad", "There is nothing at that address.");
  const news = await Promise.all(all.map(async ({ actor, space }) => { const r = (await spaceOf(env, space.id).run(actor, "push.news", {}).catch(() => null)) as Reply<News[]> | null; return r?.ok ? r.value.map((n) => ({ ...n, line: all.length > 1 ? `${space.name}: ${n.line}` : n.line })) : []; }));
  return json({ value: news.flat().sort((x, y) => Number(y.now) - Number(x.now) || y.at - x.at).slice(0, 20) });
}
/** Makes the file row and opens the upload in one go. `one` keeps it to a single link, for a plain curl. `small` asks for small parts. */
export async function upload(env: Env, space: string, actor: Actor, b: Record<string, unknown>): Promise<Reply<unknown>> {
  const { one, small, ...args } = b, r = (await spaceOf(env, space).run(actor, "file.start", args)) as Reply<unknown>; if (!r.ok) return r;
  try { return { ok: true, value: await openUpload(env, space, r.value as T.FileRow, one === true, small === true) }; } catch (e) { return sorry(e); }
}
/** Only answers while the deploy script has put a one-time key in place. */
async function setup(req: Request, env: Env): Promise<Response> {
  const k = env.HUB_SETUP_KEY; if (!k || k.length < 24 || req.method !== "POST" || !same(req.headers.get("x-hub-setup") ?? "", k)) return refuse("gone", "There is nothing at that address.");
  /** Works in a person's name, to bring their finished videos in. It can do what their Claude can, so it can never say yes to anything. */
  const inName = async (b: Record<string, unknown>): Promise<Actor> => { const all = (got(await spaceOf(env, String(b.space)).run(HUB, "basics", {})) as { people: T.Person[] }).people, p = all.find((x) => !x.goneAt && x.name.toLowerCase() === String(b.as).toLowerCase()); if (!p) throw oops("gone", "Nobody in this profile has that name."); return { personId: p.id, name: p.name, via: "claude", role: "member", canApprove: false, label: b.label ? String(b.label).slice(0, 60) : null, only: null }; };
  const b = await body(req, 20_000_000); try {
    if (b.do === "as") return answer(await spaceOf(env, String(b.space)).run(await inName(b), String(b.name), b.with ?? {}) as Reply<unknown>); if (b.do === "upload") return answer(await upload(env, String(b.space), await inName(b), (b.with ?? {}) as Record<string, unknown>));
    if (b.do === "setup") return json({ value: await directory(env).setup(b.with as never) }); if (b.do === "load") return json({ value: got(await spaceOf(env, String(b.space)).run(HUB, "load", b.with)) });
    if (b.do === "run") return json({ value: got(await spaceOf(env, String(b.space)).run(HUB, String(b.name), b.with)) }); if (b.do === "restore") return json({ value: got(b.space === "address-book" ? await directory(env).restore(String(b.day)) as Reply<unknown> : await spaceOf(env, String(b.space)).restore(String(b.day))) });
  } catch (e) { return answer(sorry(e)); } return refuse("bad", "Unknown set-up step.");
}

export default {
  async fetch(req, env, ctx): Promise<Response> {
    const url = new URL(req.url), p = url.pathname;
    try {
      if (p.startsWith("/api/")) return await api(req, env, url); if (p.startsWith("/m/")) return await serveMedia(req, env, url); if (p.startsWith("/v/")) return await sharePage(req, env, url); if (p.startsWith("/u/")) return await takeUpload(req, env, url);
      if (p.startsWith("/connect/") || p.startsWith("/hook/")) return await connect(req, env, url, { session: sessionOf(req, env), ours: ours(req, env) });
      if (p === "/mcp" || p.startsWith("/.well-known/") || p === "/authorize" || p === "/token" || p === "/register") return await connector(req, env, url, { session: sessionOf(req, env), ours: ours(req, env), ctx });
      return await page(req, env, url, sessionOf(req, env), ctx);
    } catch (e) { return answer(sorry(e)); }
  },
  /** A safety net. Every profile has its own clock; this only wakes one that was missed. */
  async scheduled(_c, env, ctx) { ctx.waitUntil((async () => { await directory(env).nightly().catch((e) => console.error("address book copy", String(e))); for (const id of await directory(env).allSpaces()) await spaceOf(env, id).wake().catch((e) => console.error("wake", id, String(e))); })()); },
} satisfies ExportedHandler<Env>;
