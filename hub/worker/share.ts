/** The page behind a share link: one video, to watch or download. It shows nothing else from the hub. */
import { readBody } from "./connector/signin";
import { HUB } from "./core/kit";
import { token } from "./lib/secret";
import { directory, spaceOf, type Env } from "./env";
import type { Reply } from "./lib/reply";
import { linkTo } from "./media";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
interface Shown { title: string; n: number; talk: boolean; poster: string | null; files: { key: string; kind: string; name: string }[]; comments: { who: string; atS: number | null; text: string; answers: { who: string; text: string }[] }[] }
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const HEAD = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff", "x-frame-options": "DENY", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; media-src 'self'; frame-ancestors 'none'; form-action 'self'" };
const page = (title: string, body: string, status = 200, nonce = "") => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><style>
body{margin:0;background:#0d100e;color:#eef2ee;font:16px/1.4 system-ui,sans-serif}main{max-width:960px;margin:0 auto;padding:16px;display:flex;flex-direction:column;gap:14px;min-height:100dvh;box-sizing:border-box;justify-content:center}
h1{margin:0;font-size:19px}video,img{width:100%;max-height:76dvh;object-fit:contain;background:#000;border-radius:8px}a{display:block;text-align:center;padding:14px;border-radius:8px;background:#e8f0ea;color:#10231a;font-weight:700;text-decoration:none}p{margin:0;color:#9aa69e}
h2{margin:6px 0 0;font-size:16px}form{display:flex;flex-direction:column;gap:8px}input,textarea{font:inherit;color:inherit;background:#171c19;border:1px solid #333d37;border-radius:8px;padding:12px}button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:14px;background:#e8f0ea;color:#10231a;cursor:pointer}
.c{border-top:1px solid #262d28;padding-top:10px}.c p{color:inherit;white-space:pre-wrap;overflow-wrap:anywhere}.c small{color:#9aa69e}.c .r{margin:6px 0 0 16px}.t{font:inherit;font-weight:700;background:none;color:#8fd0a8;padding:0 8px 0 0;width:auto}
</style></head><body><main>${body}</main></body></html>`, { status, headers: nonce ? { ...HEAD, "content-security-policy": `${HEAD["content-security-policy"]}; script-src 'nonce-${nonce}'` } : HEAD });
const gone = () => page("Link turned off", "<h1>This link doesn't work</h1><p>It may have been turned off. Ask whoever sent it for a new one.</p>", 404);

export async function sharePage(req: Request, env: Env, url: URL): Promise<Response> {
  const [sp = "", id = "", share = ""] = url.pathname.slice(3).split("."); if (!["GET", "HEAD", "POST"].includes(req.method) || !sp || !id || share.length < 16) return gone();
  if (!(await directory(env).allSpaces()).includes(sp)) return gone();
  let wrong = "";
  if (req.method === "POST") {
    const f = new URLSearchParams((await readBody(req, 10_000)) || ""), atS = Number(f.get("at") || NaN), name = (f.get("name") ?? "").trim(), text = (f.get("text") ?? "").trim();
    const sent = name && text ? ((await spaceOf(env, sp).run(HUB, "share.comment", { id, share, name: name.slice(0, 40), text: text.slice(0, 1000), ...(Number.isFinite(atS) && atS >= 0 ? { atS } : {}) })) as Reply<unknown>) : null;
    if (sent?.ok) return new Response(null, { status: 303, headers: { location: url.pathname, "cache-control": "no-store" } });
    wrong = sent && !sent.ok ? sent.message : "Write your name and a comment.";
  }
  const r = (await spaceOf(env, sp).run(HUB, "share.look", { id, share })) as Reply<Shown | null>; if (!r.ok || !r.value?.files.length) return gone();
  const v = r.value, now = Date.now(), at = (key: string) => esc(linkTo(env, key, now, { days: 1 })), poster = v.poster ? ` poster="${at(v.poster)}"` : "";
  const shown = v.files.map((f, i) => `${f.kind === "video" ? `<video controls playsinline preload="metadata"${poster} src="${at(f.key)}"></video>` : `<img alt="" src="${at(f.key)}">`}<a href="${esc(linkTo(env, f.key, now, { days: 1, download: true, as: f.name }))}">Download${v.files.length > 1 ? ` ${i + 1}` : ""}</a>`).join("");
  if (!v.talk) return page(v.title, `<h1>${esc(v.title)}</h1>${shown}`);
  const nonce = token(12), said = v.comments.map((m) => `<div class="c"><small>${m.atS == null ? "" : `<button type="button" class="t" data-at="${m.atS}">${clock(m.atS)}</button>`}${esc(m.who)}</small><p>${esc(m.text)}</p>${m.answers.map((x) => `<div class="r"><small>${esc(x.who)}</small><p>${esc(x.text)}</p></div>`).join("")}</div>`).join("");
  const form = `<h2>Comments</h2>${wrong ? `<p role="alert">${esc(wrong)}</p>` : ""}<form method="post"><input name="name" placeholder="Your name" maxlength="40" required><textarea name="text" placeholder="Your comment" rows="3" maxlength="1000" required></textarea><input type="hidden" name="at"><button id="send">Send comment</button></form>${said}`;
  const script = `<script nonce="${nonce}">const v=document.querySelector("video"),f=document.querySelector("form"),b=document.getElementById("send"),t=(s)=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");try{f.name.value=localStorage.getItem("name")||""}catch{}if(v)v.ontimeupdate=()=>{b.textContent=v.currentTime>0?"Send comment at "+t(v.currentTime):"Send comment"};f.onsubmit=()=>{if(v&&v.currentTime>0)f.at.value=v.currentTime.toFixed(2);try{localStorage.setItem("name",f.name.value)}catch{}b.disabled=true};for(const x of document.querySelectorAll("[data-at]"))x.onclick=()=>{if(v){v.currentTime=+x.dataset.at;v.scrollIntoView({block:"nearest"})}};</script>`;
  return page(v.title, `<h1>${esc(v.title)}</h1>${shown}${form}${script}`, 200, nonce);
}
