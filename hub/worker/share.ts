/** The page behind a share link: one video, to watch or download. It shows nothing else from the hub. */
import { HUB } from "./core/kit";
import { directory, spaceOf, type Env } from "./env";
import type { Reply } from "./lib/reply";
import { linkTo } from "./media";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
interface Shown { title: string; n: number; poster: string | null; files: { key: string; kind: string; name: string }[] }
const HEAD = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff", "x-frame-options": "DENY", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; media-src 'self'; frame-ancestors 'none'" };
const page = (title: string, body: string, status = 200) => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><style>
body{margin:0;background:#0d100e;color:#eef2ee;font:16px/1.4 system-ui,sans-serif}main{max-width:960px;margin:0 auto;padding:16px;display:flex;flex-direction:column;gap:14px;min-height:100dvh;box-sizing:border-box;justify-content:center}
h1{margin:0;font-size:19px}video,img{width:100%;max-height:76dvh;object-fit:contain;background:#000;border-radius:8px}a{display:block;text-align:center;padding:14px;border-radius:8px;background:#e8f0ea;color:#10231a;font-weight:700;text-decoration:none}p{margin:0;color:#9aa69e}
</style></head><body><main>${body}</main></body></html>`, { status, headers: HEAD });
const gone = () => page("Link turned off", "<h1>This link doesn't work</h1><p>It may have been turned off. Ask whoever sent it for a new one.</p>", 404);

export async function sharePage(req: Request, env: Env, url: URL): Promise<Response> {
  const [sp = "", id = "", share = ""] = url.pathname.slice(3).split("."); if ((req.method !== "GET" && req.method !== "HEAD") || !sp || !id || share.length < 16) return gone();
  if (!(await directory(env).allSpaces()).includes(sp)) return gone();
  const r = (await spaceOf(env, sp).run(HUB, "share.look", { id, share })) as Reply<Shown | null>; if (!r.ok || !r.value?.files.length) return gone();
  const v = r.value, now = Date.now(), at = (key: string) => esc(linkTo(env, key, now, { days: 1 })), poster = v.poster ? ` poster="${at(v.poster)}"` : "";
  const shown = v.files.map((f, i) => `${f.kind === "video" ? `<video controls playsinline preload="metadata"${poster} src="${at(f.key)}"></video>` : `<img alt="" src="${at(f.key)}">`}<a href="${esc(linkTo(env, f.key, now, { days: 1, download: true, as: f.name }))}">Download${v.files.length > 1 ? ` ${i + 1}` : ""}</a>`).join("");
  return page(v.title, `<h1>${esc(v.title)}</h1>${shown}`);
}
