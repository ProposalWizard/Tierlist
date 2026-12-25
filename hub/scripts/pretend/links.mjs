// Pretend YouTube, TikTok, X, Instagram, Facebook and a few web pages, some of them nasty, for trying out saved links.
// How to use it: run the dev site with --pretend and save one of these.
//   any youtube.com, youtu.be, tiktok.com or x.com link     a believable title, maker and picture made from its number
//   https://vm.tiktok.com/ZSlowLink/                         any vm.tiktok.com code leads to a full TikTok link; the same code always to the same one
//   https://www.youtube.com/watch?v=gone0000000              a video that is gone; private0000 is private; busy0000000 is "try again later"
//   https://www.instagram.com/reel/open…                     Instagram answers for codes that start with "open", and refuses the rest, like the real one
//   https://example.com/story | nopicture | huge | slow | inside | localhost | round | script | shut | gone | broken | latin | ball.png
// POST /_/set {"links":{"fail":"tiktok"}} makes one of them answer 503.
import { deflateSync } from "node:zlib";
import { publicList } from "./google.mjs";

/* ---- small made-up pictures: a pitch, a ball and stripes, different for every number ---- */
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const part = (type, data) => { const b = Buffer.concat([Buffer.from(type, "latin1"), data]), len = Buffer.alloc(4), sum = Buffer.alloc(4); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(b)); return Buffer.concat([len, b, sum]); };
const hash = (s) => { let h = 0x811c9dc5; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
const SKY = [[36, 74, 154], [122, 36, 56], [20, 96, 82], [86, 52, 138], [148, 80, 15], [24, 30, 44], [190, 60, 48], [30, 120, 150]], made = new Map();
export function picture(seed, w, h) {
  const k = `${seed}/${w}`, was = made.get(k); if (was) return was; const n = hash(seed), [r, g, b] = SKY[n % SKY.length], line = h * (0.5 + ((n >>> 4) % 20) / 100), bx = w * (0.25 + ((n >>> 9) % 50) / 100), by = line + (h - line) * 0.3, R = Math.min(w, h) * (0.11 + ((n >>> 15) % 8) / 100), raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { const at = y * (w * 3 + 1); for (let x = 0; x < w; x++) {
    let c; const d = Math.hypot(x - bx, y - by); if (d < R) { const s = 1 - Math.hypot(x - bx + R * 0.35, y - by + R * 0.35) / (R * 2.6), dot = (Math.floor((x - bx + 900) / (R * 0.52)) + Math.floor((y - by + 900) / (R * 0.52))) % 3 === 0 ? 0.35 : 1; c = [250 * s * dot, 250 * s * dot, 248 * s * dot]; }
    else if (y > line) { const stripe = Math.floor((x + (y - line) * 0.7) / (w / 7)) % 2 ? 1 : 0.88, shade = Math.hypot((x - bx) / 1.6, (y - by - R) * 3) < R ? 0.6 : 1; c = [44 * stripe * shade, 128 * stripe * shade, 58 * stripe * shade]; }
    else { const f = 0.55 + 0.6 * (y / line); c = [r * f, g * f, b * f]; }
    raw[at + 1 + x * 3] = Math.min(255, c[0]); raw[at + 2 + x * 3] = Math.min(255, c[1]); raw[at + 3 + x * 3] = Math.min(255, c[2]); } }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part("IHDR", head), part("IDAT", deflateSync(raw, { level: 4 })), part("IEND", Buffer.alloc(0))]); made.set(k, png); if (made.size > 200) made.delete(made.keys().next().value); return png;
}
const xml = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#39;").replace(/"/g, "&quot;");
const png = (b) => new Response(b, { headers: { "content-type": "image/png" } }), html = (s, status = 200, more = {}) => new Response(s, { status, headers: { "content-type": "text/html; charset=utf-8", ...more } }), no = (status, words = "No") => new Response(words, { status, headers: { "content-type": "text/plain" } }), to = (l) => new Response(null, { status: 302, headers: { location: l } });
const TITLES = ["He was the best in the world for one season", "Every Ballon d'Or winner's worst miss", "This keeper saved 4 penalties in one night", "Why nobody wears number 6 any more", "I gave an AI one job: build a football game", "The transfer that broke the league", "Guess the club from three clues", "What happened to the 2010 wonderkids?"], MAKERS = [["Tifo Football", "TifoFootball"], ["Pitch Side", "pitchside"], ["Simple Sports", "simplesports"], ["Kieran Brown", "kieranbrown"], ["Zealand", "zealand"]];
const title = (id) => TITLES[hash(id) % TITLES.length], maker = (id) => MAKERS[hash(`${id}m`) % MAKERS.length], failing = (ctx, what) => ctx.how.links?.fail === what;
const idOf = (l) => /(?:[?&]v=|\/shorts\/|\/video\/|\/photo\/|\/status\/)([\w-]+)/.exec(l ?? "")?.[1] ?? null;

export const hosts = {
  "www.youtube.com": async (_q, url, ctx) => {
    if (failing(ctx, "youtube")) return no(503);
    // The public lists of a channel nobody has connected: its newest shorts (UUSH) and long videos (UULF).
    if (url.pathname === "/feeds/videos.xml") {
      const l = url.searchParams.get("playlist_id") ?? "", short = l.startsWith("UUSH"); if (!/^UU(SH|LF)[\w-]{22}$/.test(l)) return no(404, "Not Found");
      const entry = (v) => `<entry><yt:videoId>${v.id}</yt:videoId><title>${xml(v.title)}</title><published>${new Date(v.at).toISOString().slice(0, 19)}+00:00</published><media:group><media:description>${xml(v.words)}</media:description><media:community><media:starRating count="${Math.round(v.views / 40)}" average="5.00" min="1" max="5"/><media:statistics views="${v.views}"/></media:community></media:group></entry>`;
      const invent = (i) => { const id = `p${hash(`${l}${i}`).toString(36).padStart(10, "0").slice(-10)}`, days = i * (short ? 0.8 : 4) + 0.3; return { id, title: title(id), words: `${title(id)}\n\n#football`, at: Date.now() - days * 864e5, views: Math.round((hash(id) % 9000) * Math.min(1, days / 6) * (hash(`${id}h`) % 11 ? 1 : 14)) + 40 }; };
      // The channels that can be signed in to (./google.mjs) show what is really on them. Any other one shows made-up videos.
      const newest = publicList(ctx, l) ?? Array.from({ length: short ? 15 : 5 }, (_, i) => invent(i));
      return new Response(`<?xml version="1.0" encoding="UTF-8"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom"><title>${short ? "Short videos" : "Videos"}</title>${newest.map(entry).join("")}</feed>`, { headers: { "content-type": "text/xml; charset=UTF-8" } });
    }
    if (url.pathname === "/oembed") { const l = url.searchParams.get("url"), id = idOf(l); if (!id) return no(400, "Bad Request"); if (/^gone/.test(id)) return no(404, "Not Found"); if (/^private/.test(id)) return no(401, "Unauthorized"); if (/^busy/.test(id)) return no(429, "Too many"); const [name, handle] = maker(id); return Response.json({ title: title(id), author_name: name, author_url: `https://www.youtube.com/@${handle}`, type: "video", thumbnail_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, thumbnail_width: 480, thumbnail_height: 360, html: "<iframe></iframe>" }); }
    const id = idOf(url.href); if (id) return html(`<!doctype html><html><head><title>${title(id)} - YouTube</title><meta property="og:title" content="${title(id)}"></head><body><script>var ytInitialPlayerResponse = {"videoDetails":{"videoId":"${id}","lengthSeconds":"${/shorts/.test(url.pathname) ? 20 + (hash(id) % 35) : 200 + (hash(id) % 900)}"}};</script></body></html>`);
    return no(404);
  },
  "i.ytimg.com": async (_q, url) => { const [, , id, name] = url.pathname.split("/"); if (/^gone/.test(id)) return no(404); if (/^(oar|frame0)/.test(name)) return png(picture(id, 360, 640)); if (/^maxres/.test(name)) return hash(id) % 3 ? png(picture(id, 640, 360)) : no(404); return png(picture(id, /^hqdef/.test(name) ? 480 : 640, 360)); },
  "vm.tiktok.com": async (_q, url) => { const code = url.pathname.split("/")[1]; if (/^gone/i.test(code)) return to("https://www.tiktok.com/"); const id = `73${String(hash(code)).padStart(10, "0")}${String(hash(`${code}x`)).padStart(10, "0")}`.slice(0, 19); return to(`https://www.tiktok.com/@${maker(id)[1]}/video/${id}?_r=1&_t=ZN-${code}&u_code=abc&sec_user_id=xyz`); },
  "www.tiktok.com": async (_q, url, ctx) => {
    if (failing(ctx, "tiktok")) return no(503);
    // The card for other sites says the same about every video, like the real one since December 2026. The video's own page knows.
    if (url.pathname === "/oembed") return Response.json({ version: "1.0", type: "video", width: "325", height: "578", html: "<iframe></iframe>", provider_url: "https://www.tiktok.com", provider_name: "TikTok" });
    const id = idOf(url.href); if (!id) return no(404); const [name, handle] = maker(id), detail = /^404/.test(id) ? { statusCode: 10204, statusMsg: "item doesn't exist" } : { statusCode: 0, statusMsg: "", itemInfo: { itemStruct: { id, desc: `${title(id)} 😮 #football #fyp #foryou`, author: { uniqueId: handle, nickname: name }, video: { duration: 12 + (hash(id) % 70), cover: `https://p16-sign.tiktokcdn-us.com/obj/${id}~tplv-tiktokx-origin.image?x-expires=1` }, stats: { playCount: hash(`${id}v`) % 5_000_000 } } } };
    return html(`<!DOCTYPE html><html><head><title>TikTok - Make Your Day</title></head><body><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify({ __DEFAULT_SCOPE__: { "webapp.app-context": { language: "en" }, "webapp.video-detail": /^999/.test(id) ? undefined : detail } }).replace(/</g, "\\u003C")}</script></body></html>`);
  },
  "p16-sign.tiktokcdn-us.com": async (_q, url) => png(picture(url.pathname.split("/")[2], 360, 640)),
  "publish.twitter.com": async (_q, url) => { const id = idOf(url.searchParams.get("url")); if (!id || /^404/.test(id)) return no(404); const [name, handle] = maker(id); return Response.json({ url: `https://twitter.com/${handle}/status/${id}`, author_name: name, author_url: `https://twitter.com/${handle}`, html: `<blockquote class="twitter-tweet"><p lang="en" dir="ltr">${title(id).replace(/'/g, "&#39;")}<br><br>Thread &amp; clips <a href="https://t.co/abc123">pic.twitter.com/abc123</a></p>&mdash; ${name} (@${handle}) <a href="https://twitter.com/${handle}/status/${id}">December 1, 2026</a></blockquote>`, type: "rich" }); },
  "www.instagram.com": async (_q, url) => { if (/^\/accounts\/login/.test(url.pathname)) return html("<title>Login • Instagram</title>"); const code = /\/(?:reel|p)\/([\w-]+)/.exec(url.pathname)?.[1] ?? ""; if (!/^open/.test(code)) return to(`https://www.instagram.com/accounts/login/?next=${encodeURIComponent(url.pathname)}`); return html(`<html><head><title>Instagram</title><meta property="og:title" content="Football Daily on Instagram: &quot;${title(code)} #football&quot;"><meta property="og:image" content="https://scontent.cdninstagram.com/v/${code}.jpg?oe=1"></head><body></body></html>`); },
  "scontent.cdninstagram.com": async (_q, url) => png(picture(url.pathname, 360, 640)),
  "www.facebook.com": async (_q, url) => (/^\/(share|login)/.test(url.pathname) ? (/^\/share/.test(url.pathname) ? to(`https://www.facebook.com/login/?next=${encodeURIComponent(`https://www.facebook.com/reel/${String(hash(url.pathname)).padStart(12, "4")}/?rdid=x`)}`) : html("<title>Log in to Facebook</title>")) : /^\/(reel|watch|[\w.]+\/videos)/.test(url.pathname) ? html("<title>Log in to Facebook</title>") : no(404)),
  "example.com": async (_q, url) => {
    const p = url.pathname.replace(/\/$/, "");
    if (p === "/ball.png") return png(picture("ball", 640, 480)); if (p === "/story") return html(`<!doctype html><head><meta charset="utf-8"><title>How one slip changed a league | The Example Post</title><meta property="og:title" content="How one slip changed a league | The Example Post"><meta property="og:site_name" content="The Example Post"><meta name="author" content="Sam Example"><meta property="og:image" content="/ball.png"></head><body><h1>Hi</h1></body>`);
    if (p === "/nopicture") return html("<title>Notes on set pieces</title><p>Only words here.</p>"); if (p === "/huge") return html(`<title>A page that never ends</title>${"<p>football </p>".repeat(1_200_000)}`); if (p === "/slow") { await new Promise((r) => setTimeout(r, 40_000)); return html("<title>Too late</title>"); }
    if (p === "/inside") return to("http://127.0.0.1:1/secret"); if (p === "/localhost") return to("https://localhost/secret"); if (p === "/round") return to("https://example.com/round"); if (p === "/shut") return no(403); if (p === "/broken") return no(500);
    if (p === "/script") return html(`<title><script>alert(1)</script>Nice &amp; tidy <b>title</b></title><meta property="og:image" content="javascript:alert(1)"><meta name="author" content="&lt;img src=x onerror=alert(1)&gt;">`);
    if (p === "/latin") return new Response(Buffer.from("<html><head><meta charset='iso-8859-1'><title>Atl\u00e9tico, \u00a1ol\u00e9!</title></head>", "latin1"), { headers: { "content-type": "text/html" } }); return no(404);
  },
};
