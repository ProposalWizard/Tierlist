/**
 * A page of the site. Its first part leaves at once, so the browser fetches the program while we look things up. What the page wants to know
 * follows in the same answer: who you are, and the first answers of the page you opened. Without this a page asks three times, one after the
 * other, before it can show anything. If something goes wrong here the page asks for itself, as it does on a developer's machine.
 */
import type { Entry } from "./core/book";
import { inPage } from "./core/first";
import { directory, spaceOf, type Env } from "./env";
import type { Reply } from "./lib/reply";

const ROOT = '<div id="root">', enc = new TextEncoder();
const KINDS: Record<string, string> = { js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", woff2: "font/woff2" };
/**
 * A file of another version of the site. While an update spreads, some of Cloudflare's machines still run the old hub, and a page can stay open for
 * days. So every version's files are in the storage as well, and scripts/deploy.mjs puts them there before it sends the hub: nobody gets half a page.
 */
async function another(env: Env, path: string): Promise<Response | null> {
  const [, name, end] = /^\/assets\/([\w-]+(?:\.[\w-]+)*\.(\w+))$/.exec(path) ?? [], type = end && Object.hasOwn(KINDS, end) ? KINDS[end]! : null, o = name && type ? await env.MEDIA.get(`site/assets/${name}`) : null;
  return o && new Response(o.body, { headers: { "content-type": type!, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "x-robots-tag": "noindex, nofollow" } });
}
/** The files a page needs besides the ones every page needs. Made by scripts/carry.mjs; empty on a developer's machine. */
function files(env: Env, page: string, tab: string | null) {
  const of = (k: string) => (env.PAGES && Object.hasOwn(env.PAGES, k) ? env.PAGES[k]! : []), all = new Set([...of(page || "plan"), ...(page === "video" ? of(`video:${tab ?? "script"}`) : [])]);
  return [...all].map((f) => (f.endsWith(".css") ? `<link rel="preload" as="style" href="${f}" crossorigin>` : `<link rel="modulepreload" href="${f}" crossorigin>`)).join("");
}
async function start(env: Env, url: URL, t: string | null): Promise<string> {
  if (!t) return '{"out":true}'; const [, handle = ""] = url.pathname.split("/"), dir = directory(env);
  const [me, went] = await Promise.all([dir.me(t), handle ? (dir.enter(t, handle) as Promise<Reply<Entry | null>>).catch(() => null) : null]); if (!me) return '{"out":true}';
  const who = inPage({ person: me.person, spaces: me.spaces }), e = went?.ok ? went.value : null; if (!e) return `{"me":${who}}`;
  return `{"me":${who},"space":${inPage(e.space.id)},"said":${await spaceOf(env, e.space.id).opening(e.actor, url.pathname.slice(handle.length + 1), url.search)}}`;
}
export async function page(req: Request, env: Env, url: URL, t: string | null, ctx: ExecutionContext): Promise<Response> {
  const r = await env.ASSETS.fetch(req); if (r.status === 404 && req.method === "GET") return (await another(env, url.pathname).catch(() => null)) ?? r; if (req.method !== "GET" || r.status !== 200 || !(r.headers.get("content-type") ?? "").startsWith("text/html")) return r;
  const html = await r.text(), at = html.indexOf(ROOT), head = html.indexOf("</head>"), h = new Headers(r.headers); if (at < 0 || head < 0) return new Response(html, { headers: h });
  for (const n of ["etag", "content-length", "last-modified"]) h.delete(n); h.set("cache-control", "private, no-store");
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>(), w = writable.getWriter(), say = (s: string) => w.write(enc.encode(s)), [, handle = "", what = ""] = url.pathname.split("/"), /** Pages outside a profile. */ alone = handle === "save" || handle === "app" ? handle : null, /** Open to anybody, so there is nobody to look up. */ open = handle === "in" || handle === "app";
  ctx.waitUntil((async () => {
    try {
      const first = say(html.slice(0, head) + (alone ? files(env, alone, null) : handle && !open ? files(env, what, url.searchParams.get("tab")) : "") + html.slice(head, at));
      const s = open ? null : await start(env, url, t).catch((e) => { console.error("page", String(e)); return null; }); await first; await say((s ? `<script type="application/json" id="start">${s}</script>\n` : "") + html.slice(at));
    } catch { /* the browser went away */ } finally { await w.close().catch(() => {}); }
  })());
  return new Response(readable, { headers: h });
}
