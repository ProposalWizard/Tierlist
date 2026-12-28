/**
 * Reads what a public link says about itself: title, who made it, a picture, its length. Nothing here knows about the hub: it is
 * given a door to the web and hands back plain words, so tests can try it against nasty pages.
 * Every page is a stranger's. Only https on the open web, checked again after every redirect; a few redirects, half a megabyte,
 * a few seconds; and what comes out is text, never HTML.
 */
import { cleanLink, idFromLink, isShortLink, openWeb, ourOwn, shutNote, SITE_NAMES, siteOf } from "../../shared/link";
import type { Kind } from "../../shared/lists";

/** Fetches one address without following redirects. */
export interface Door { get(real: string, o: { accept: string; seconds: number }): Promise<Response> }
export interface Found {
  /** The full link, when a short one was followed. */ url?: string;
  title?: string; author?: string; authorUrl?: string; kind?: Kind; seconds?: number; views?: number;
  /** Where a picture may be, best first. */ pictures: string[];
  /** One plain sentence when there was nothing to read. */ note?: string;
}
/** A plain no: trying again would give the same answer. Anything else that is thrown may work later. */
export class Refused extends Error { constructor(message: string) { super(message); this.name = "Refused"; } }

const HOPS = 4, PAGE = 500_000, TIKTOK = 1_500_000, JSON_MAX = 100_000, PICTURE = 4_000_000;
/** Calls to other sites for one link, and after how many calls in one go no new link is started. Cloudflare allows 50 for everything the clock runs at once. */
export const CALLS = 8, FULL = 10;
/** It may work later. The words are ours and hold nothing private, so they may go in a log. */
export class Later extends Error { constructor(message: string) { super(message); this.name = "Later"; } }
const later = (what: string, status: number) => new Later(`${what} answered ${status}`);

/** The same door, but it never leads back to the hub itself, whatever a link or a redirect says. */
export const notHome = (site: string, door: Door): Door => ({ get: async (real, o) => { if (ourOwn(real, site)) throw new Refused("That link leads back to this hub, so it was not opened."); return door.get(real, o); } });
/** The same door, for so many calls and no more. */
const limited = (door: Door, most: number): Door => { let n = 0; return { get: (real, o) => { if (n++ >= most) throw new Refused("That link takes too many steps, so it was left alone."); return door.get(real, o); } }; };

/* ------------------------------------------------ getting it */
/** Opens an address and follows it to its end, checking every step. Stops early when `there` says so. */
async function open(link: string, door: Door, accept: string, stop: number, there?: (at: string) => boolean): Promise<{ at: string; res: Response | null }> {
  let at = link;
  for (let i = 0; i <= HOPS; i++) {
    if (!openWeb(at)) throw new Refused(i ? "That link leads somewhere that isn't on the open web, so it was not opened." : "That address isn't on the open web, so it can't be looked up."); if (there?.(at)) return { at, res: null };
    const res = await door.get(at, { accept, seconds: Math.max(1, Math.min(10, (stop - Date.now()) / 1000)) }), to = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!to) return { at, res };
    await res.body?.cancel().catch(() => {}); try { at = new URL(to, at).toString().replace(/^http:/, "https:"); } catch { throw new Refused("That link leads nowhere."); }
  }
  throw new Refused("That link goes round in circles, so it was left alone.");
}
/** The start of an answer, up to `max` bytes. `enough` can end it sooner. */
async function some(res: Response, max: number, stop: number, enough?: (last: string) => boolean): Promise<{ bytes: Uint8Array; all: boolean }> {
  if (!res.body) return { bytes: new Uint8Array(), all: true }; const r = res.body.getReader() as ReadableStreamDefaultReader<Uint8Array>, parts: Uint8Array[] = [], ascii = new TextDecoder("latin1"); let n = 0, all = false, tail = "";
  try {
    for (;;) {
      const left = stop - Date.now(); let bell: ReturnType<typeof setTimeout> | undefined; const x = left <= 0 ? null : await Promise.race([r.read(), new Promise<null>((ok) => { bell = setTimeout(() => ok(null), left); })]).finally(() => clearTimeout(bell));
      if (!x) break; if (x.done) { all = true; break; } parts.push(x.value); n += x.value.length; if (n >= max) break;
      if (enough) { tail = (tail + ascii.decode(x.value)).slice(-x.value.length - 40); if (enough(tail)) break; }
    }
  } finally { void r.cancel().catch(() => {}); }
  const bytes = new Uint8Array(Math.min(n, max)); let at = 0; for (const p of parts) { const q = p.subarray(0, max - at); bytes.set(q, at); at += q.length; if (at >= max) break; } return { bytes, all };
}
function decode(bytes: Uint8Array, type: string): string {
  const start = new TextDecoder("latin1").decode(bytes.subarray(0, 2000)), name = /charset=["']?([\w-]{3,20})/i.exec(type)?.[1] ?? /<meta[^>]{0,200}charset=["']?([\w-]{3,20})/i.exec(start)?.[1] ?? "utf-8";
  try { return new TextDecoder(name).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}
async function json(link: string, door: Door, stop: number): Promise<{ status: number; value: Record<string, unknown> }> {
  const { res } = await open(link, door, "application/json", stop); if (!res) return { status: 0, value: {} };
  const { bytes } = await some(res, JSON_MAX, stop); try { const v = JSON.parse(new TextDecoder().decode(bytes)) as unknown; return { status: res.status, value: v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {} }; } catch { return { status: res.status, value: {} }; }
}

/* ------------------------------------------------ plain words */
const NAMES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", sbquo: "‚", ldquo: "“", rdquo: "”", bull: "•", middot: "·", copy: "©", reg: "®", trade: "™", times: "×", euro: "€", pound: "£", deg: "°", eacute: "é", egrave: "è", agrave: "à", aacute: "á", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", ccedil: "ç", auml: "ä", ouml: "ö", uuml: "ü", szlig: "ß" };
const unescape = (s: string) => s.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}));/gi, (all, d: string, x: string, n: string) => { if (n) return NAMES[n.toLowerCase()] ?? all; const c = d ? Number(d) : parseInt(x, 16); return c > 0 && c <= 0x10ffff && !(c >= 0xd800 && c <= 0xdfff) ? String.fromCodePoint(c) : ""; });
/** Text from a stranger, safe to show: entities read, no control or direction-changing characters, one line, not too long. */
export function plain(s: unknown, max = 300): string {
  if (typeof s !== "string") return ""; const t = [...unescape(unescape(s.slice(0, 20_000))).replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]+/g, " ").replace(/\s+/g, " ").trim()]; if (t.length <= max) return t.join("");
  const c = t.slice(0, max - 1).join(""), at = c.lastIndexOf(" "); return `${(at > max * 0.6 ? c.slice(0, at) : c).replace(/[\s,;:.–—-]+$/, "")}…`;
}
/** A caption as a title: the hashtags people hang on the end are dropped, unless that is all there is. */
export const asTitle = (s: unknown, max = 200) => { const t = plain(s, 2000), u = t.replace(/(?:\s*[#＃][^\s#＃]+)+\s*$/u, "").replace(/\s*[|•·–—-]+\s*$/u, "").trim(); return plain(u.length > 2 ? u : t, max); };

/* ------------------------------------------------ what a page says about itself */
/** Every <meta> of a page, first one wins. Written to stay quick on a page made to be slow. */
export function metaOf(html: string): Map<string, string> {
  const out = new Map<string, string>(), find = /<meta\b/gi;
  for (let n = 0; n < 400; n++) {
    const m = find.exec(html); if (!m) break; let q = "", end = -1; const from = m.index + 5, last = Math.min(html.length, from + 6000);
    for (let i = from; i < last; i++) { const c = html[i]!; if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === ">") { end = i; break; } } if (end < 0) continue; find.lastIndex = end;
    const a: Record<string, string> = {}; for (const x of html.slice(from, end).matchAll(/(?<![\w:-])([a-z][\w:-]{0,30})\s{0,3}=\s{0,3}(?:"([^"]*)"|'([^']*)'|([^\s"'>]{1,2000}))/gi)) a[x[1]!.toLowerCase()] ??= x[2] ?? x[3] ?? x[4] ?? "";
    const k = (a.property ?? a.name ?? a.itemprop ?? "").toLowerCase(); if (k && a.content && !out.has(k)) out.set(k, a.content);
  }
  const t = /<title\b[^>]{0,300}>/i.exec(html); if (t && !out.has("title")) { const s = html.slice(t.index + t[0].length, t.index + t[0].length + 3000), e = s.search(/<\/title/i); out.set("title", e < 0 ? s.split("\n")[0]! : s.slice(0, e)); } return out;
}
/** Names a site gives every page, and what is shown instead of the page: a sign-in, a check for robots. */
const NOTHING = /^(instagram|facebook|tiktok|x|twitter|youtube|threads|home|log ?in|sign ?in|sign up|error|not found|404.*|just a moment.*|attention required.*|access denied.*|are you (a )?(robot|human).*|(log|sign) ?in (•|·|\||-|–|to|into|\/).*|(login|page not found) (•|·|\||-|–).*|tiktok - make your day|before you continue.*|security (check|verification).*|robot (check|or human).*|captcha.*|please wait.*|redirecting.*)$/i;
const seconds = (s: string | undefined) => { if (!s) return undefined; const m = /^P(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)(?:\.\d+)?S)?)$/i.exec(s.trim()), n = m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : /^\d{1,6}(\.\d+)?$/.test(s.trim()) ? Number(s) : 0; return n > 0 && n < 400_000 ? Math.round(n) : undefined; };
/** Title, maker, picture and length from a page's own tags. */
export function pageSays(html: string, at: string): Omit<Found, "url" | "note"> {
  const m = metaOf(html), site = siteOf(at), first = (...k: string[]) => { for (const x of k) { const v = plain(m.get(x), 1000); if (v) return v; } return ""; };
  let title = first("og:title", "twitter:title", "title"), author = ""; const words = first("og:description", "twitter:description", "description");
  if (site === "instagram" || site === "facebook_page") {
    // "Football Daily on Instagram: “He did what?”" and "12K views · 300 reactions | He did what? | Football Daily"
    const i = /^(.{1,80}?) (?:on Instagram|\(@[\w.]+\))[^:“"]*:?\s*[“"]?(.*?)[”"]?$/.exec(title); if (i?.[2]) { author = i[1]!; title = i[2]; }
    const bits = title.split(/\s+\|\s+/).filter((b) => !/^[\d.,]+\s?[KMB]?\s+(views|reactions|likes|comments|shares)\b/i.test(b)); if (bits.length > 1) { author ||= bits.pop()!; title = bits.join(" | "); } else title = bits[0] ?? "";
  } else if (site === "web") { const name = first("og:site_name", "application-name"); author = first("author", "article:author", "twitter:creator"); if (/^https?:|^\d+$/.test(author)) author = ""; author ||= name; if (name && title.length > name.length + 6) for (const cut of [" | ", " - ", " – ", " — ", " · ", " • "]) if (title.toLowerCase().endsWith((cut + name).toLowerCase())) title = title.slice(0, -(cut + name).length); }
  if (NOTHING.test(title)) title = ""; if (!title && words && !NOTHING.test(words) && site === "web") title = words;
  const pictures: string[] = []; for (const k of ["og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"]) { const v = m.get(k); if (!v) continue; try { const p = new URL(unescape(v).trim(), at).toString().replace(/^http:/, "https:"); if (openWeb(p) && !pictures.includes(p)) pictures.push(p); } catch { /* not a link */ } }
  const s = seconds(m.get("og:video:duration") ?? m.get("video:duration") ?? m.get("duration"));
  return { ...(title ? { title: asTitle(title) } : {}), ...(author ? { author: plain(author, 100) } : {}), pictures: pictures.slice(0, 2), ...(s ? { seconds: s } : {}) };
}

interface TikTok { desc?: unknown; author?: { uniqueId?: unknown; nickname?: unknown }; video?: { cover?: unknown; originCover?: unknown; duration?: unknown }; stats?: { playCount?: unknown }; imagePost?: { images?: { imageURL?: { urlList?: unknown[] } }[] } }
/**
 * What TikTok's own page says about its video, or false when it says there is none. Null: the page came without it.
 * (TikTok's card for other sites, "oembed", has the same empty answer for every video since December 2026, for made-up ones too.)
 */
export function tiktokSays(html: string): TikTok | false | null {
  const m = /<script\b[^>]{0,200}\bid="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]{0,200}>/.exec(html), from = m ? m.index + m[0].length : -1, end = m ? html.indexOf("</script", from) : -1; if (end < 0) return null;
  try { const v = (JSON.parse(html.slice(from, end)) as { __DEFAULT_SCOPE__?: Record<string, { statusCode?: unknown; itemInfo?: { itemStruct?: TikTok } } | undefined> }).__DEFAULT_SCOPE__?.["webapp.video-detail"]; return v?.itemInfo?.itemStruct ?? (v?.statusCode ? false : null); } catch { return null; }
}

/* ------------------------------------------------ one link */
const text = (v: Record<string, unknown>, k: string) => (typeof v[k] === "string" ? (v[k] as string) : "");
const web = (s: string) => (openWeb(s) ? s.slice(0, 500) : undefined);
/** A short link's real one. A sign-in page often still says where it was going. */
async function follow(link: string, door: Door, stop: number): Promise<string> {
  let id = ""; const there = (at: string) => { for (const k of ["next", "u", "url", "continue"]) try { const n = new URL(at).searchParams.get(k), l = n ? new URL(n, at).toString() : at; if (idFromLink(l) && openWeb(l)) { id = l; return true; } } catch { /* not a link */ } return false; };
  const { at, res } = await open(link, door, "text/html", stop, there); await res?.body?.cancel().catch(() => {}); return id || at;
}
export async function lookUp(link: string, door: Door, o: { /** Look for its length too. */ length?: boolean } = {}): Promise<Found> {
  const stop = Date.now() + 25_000; let at = cleanLink(link), url: string | undefined; if (!openWeb(at)) throw new Refused("That address isn't on the open web, so it can't be looked up.");
  if (isShortLink(link)) { at = await follow(at, door, stop); if (siteOf(at) !== "web" && !idFromLink(at)) throw new Refused(`That short link doesn't lead to a ${SITE_NAMES[siteOf(at)]} post any more.`); url = cleanLink(at); at = url; }
  const site = siteOf(at), id = idFromLink(at), got = url || at !== link ? { url: at } : {}, enc = encodeURIComponent(at);
  if (site === "youtube" && id) {
    const short = /\/shorts\//.test(at), r = await json(`https://www.youtube.com/oembed?format=json&url=${enc}`, door, stop), v = r.value; if (r.status === 429 || r.status >= 500) throw later("YouTube", r.status);
    // Not every video has every size. A Short's own picture is tall; the usual ones put bars beside it, and "hqdefault" has bars above and below.
    const pictures = [...(short ? ["oardefault"] : ["maxresdefault", "hq720", "mqdefault"]).map((n) => `https://i.ytimg.com/vi/${id}/${n}.jpg`), text(v, "thumbnail_url") || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`].filter(openWeb);
    if (r.status !== 200) return { ...got, pictures: r.status === 401 || r.status === 403 ? pictures : [], ...(short ? { kind: "short" as const } : {}), note: r.status === 401 || r.status === 403 ? "This video is private, or its maker doesn't let other sites show it." : "YouTube says there is no video at this link any more." };
    const s = o.length ? await length(at, limited(door, 2), stop) : undefined; return { ...got, title: asTitle(text(v, "title")), author: plain(text(v, "author_name"), 100), authorUrl: web(text(v, "author_url")), pictures, ...(s ? { seconds: s } : {}), ...(short ? { kind: "short" as const } : s && s > 180 ? { kind: "long" as const } : {}) };
  }
  if (site === "tiktok" && id) {
    const { res } = await open(at, door, "text/html", stop), kind = /\/photo\//.test(at) ? ("static" as const) : ("short" as const), status = res?.status ?? 0; if (!res || status !== 200) await res?.body?.cancel().catch(() => {});
    const v = status === 200 ? tiktokSays(decode((await some(res!, TIKTOK, stop)).bytes, "charset=utf-8")) : status === 404 || status === 410 ? false : null;
    // A page without it is a check for robots, or a bad moment: worth another try.
    if (v === null) throw later("TikTok", status); if (!v) return { ...got, kind, pictures: [], note: "TikTok says this video is private or gone." };
    const who = plain(v.author?.uniqueId, 60).replace(/^@/, ""), stills = v.imagePost?.images?.[0]?.imageURL?.urlList ?? [], n = Number(v.stats?.playCount), s = Number(v.video?.duration);
    return { ...(url || at !== link ? { url: who && /\/@\//.test(at) ? at.replace("/@/", `/@${encodeURIComponent(who)}/`) : at } : {}), title: asTitle(v.desc) || undefined, author: who ? `@${who}` : plain(v.author?.nickname, 100) || undefined, authorUrl: who ? `https://www.tiktok.com/@${encodeURIComponent(who)}` : undefined, kind: stills.length ? "static" : kind,
      ...(s > 0 && s < 40_000 ? { seconds: Math.round(s) } : {}), ...(Number.isSafeInteger(n) && n > 0 ? { views: n } : {}), pictures: [...stills.slice(0, 2), v.video?.cover, v.video?.originCover].filter((p): p is string => typeof p === "string" && openWeb(p)) };
  }
  if (site === "x" && id) {
    const r = await json(`https://publish.twitter.com/oembed?omit_script=1&dnt=1&url=${enc}`, door, stop), v = r.value; if (r.status === 429 || r.status >= 500) throw later("X", r.status); if (r.status !== 200) return { ...got, pictures: [], note: "X says this post is private or gone." };
    // The post's words are in the first paragraph; links in it are left out.
    const p = /<p\b[^>]{0,300}>([\s\S]{0,8000}?)<\/p>/i.exec(text(v, "html"))?.[1] ?? "", words = plain(p.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]{0,2000}>/g, "").replace(/(https?:\/\/t\.co|pic\.(twitter|x)\.com)\/\S+/g, "")), whose = web(text(v, "author_url")), who = whose ? /\/([A-Za-z0-9_]{1,20})$/.exec(whose)?.[1] : null;
    return { ...got, title: asTitle(words) || undefined, author: who ? `@${who}` : plain(text(v, "author_name"), 100), authorUrl: whose, pictures: [] };
  }
  const kind = /\/reel\//.test(at) ? { kind: "short" as const } : {}, closed = site === "instagram" || site === "facebook_page", shut = shutNote(site);
  // Instagram and Facebook send strangers round in circles, or to their sign-in: that is a no.
  let res: Response | null, end: string; try { ({ res, at: end } = await open(at, door, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", stop)); } catch (x) { if (closed && x instanceof Refused) return { ...got, ...kind, pictures: [], note: shut }; throw x; } const type = res!.headers.get("content-type") ?? "";
  if (res!.status === 429 || res!.status >= 500) { await res!.body?.cancel().catch(() => {}); if (site === "web") throw later("The page", res!.status); return { ...got, ...kind, pictures: [], note: shut }; }
  if (res!.status >= 400) { await res!.body?.cancel().catch(() => {}); return { ...got, ...kind, pictures: [], note: res!.status === 404 || res!.status === 410 ? "There is nothing at this link any more." : shut }; }
  if (type && !/html|xml/i.test(type)) { await res!.body?.cancel().catch(() => {}); let last = new URL(end).pathname.split("/").pop() || ""; try { last = decodeURIComponent(last); } catch { /* as it is */ } const file = plain(last.replace(/\.\w{2,5}$/, "").replace(/[-_+]+/g, " "), 120); return { ...got, ...(file ? { title: file } : {}), author: new URL(end).hostname.replace(/^www\./, ""), pictures: /^image\/(jpeg|png|webp|gif|avif)/i.test(type) ? [end] : [] }; }
  const { bytes } = await some(res!, PAGE, stop, (t) => /<\/head|<body/i.test(t)), says = pageSays(decode(bytes, type), end);
  return { ...got, ...kind, ...says, ...(says.title || says.pictures.length ? {} : { note: site === "web" ? "That page doesn't say what it is. Give it a name of your own." : shut }) };
}
/** YouTube keeps a video's length on its page. Only a nicety: any trouble is ignored. */
async function length(at: string, door: Door, stop: number): Promise<number | undefined> {
  try { const { res } = await open(at, door, "text/html", Math.min(stop, Date.now() + 8000)); if (!res || res.status !== 200) { await res?.body?.cancel(); return undefined; } const { bytes } = await some(res, PAGE, Math.min(stop, Date.now() + 8000), (t) => /"lengthSeconds"\s*:\s*"\d+"/.test(t) || /itemprop="duration" content="[^"]+"/.test(t)), html = decode(bytes, ""); return seconds(/"lengthSeconds"\s*:\s*"(\d{1,6})"/.exec(html)?.[1] ?? metaOf(html).get("duration")); } catch { return undefined; }
}

/* ------------------------------------------------ its picture */
/** What the bytes really are, whatever the sender calls them. No SVG: it can carry a script. */
export function pictureType(b: Uint8Array): { type: string; ext: string } | null {
  const s = String.fromCharCode(...b.subarray(0, 16)); if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" }; if (s.startsWith("\u0089PNG")) return { type: "image/png", ext: "png" }; if (/^GIF8[79]a/.test(s)) return { type: "image/gif", ext: "gif" };
  if (/^RIFF[\s\S]{4}WEBP/.test(s)) return { type: "image/webp", ext: "webp" }; if (/^[\s\S]{4}ftypavi[fs]/.test(s)) return { type: "image/avif", ext: "avif" }; return null;
}
/** Fetches the first picture that is really there. Links to pictures elsewhere run out, so the hub keeps its own copy. */
export async function pictureFrom(links: string[], door: Door): Promise<{ bytes: Uint8Array; type: string; ext: string } | null> {
  const stop = Date.now() + 20_000;
  for (const l of links) try {
    const { res } = await open(l, door, "image/avif,image/webp,image/jpeg,image/png,image/*;q=0.8", stop); if (!res) continue; if (res.status !== 200 || Number(res.headers.get("content-length") ?? 0) > PICTURE) { await res.body?.cancel().catch(() => {}); continue; }
    const { bytes, all } = await some(res, PICTURE, stop), t = pictureType(bytes); if (all && t && bytes.length > 100) return { bytes, ...t };
  } catch { /* try the next one */ }
  return null;
}

/* ------------------------------------------------ a few at a time */
export interface Looked<S> { s: S; found?: Found; picture?: { bytes: Uint8Array; type: string; ext: string } | null; /** It didn't answer: worth another try. */ trouble?: unknown }
/** Takes links from the front of the line, two at a time, until this go has made enough calls. The rest stay in the line. */
export async function lookAtSome<S extends { url: string; /** It already has its own picture. */ pictured: boolean; seconds: number | null; thumbUrl?: string | null }>(line: S[], door: Door): Promise<Looked<S>[]> {
  const wait = [...line], out: Looked<S>[] = []; let calls = 0; const counted: Door = { get: (real, o) => { calls++; return door.get(real, o); } };
  const lane = async () => {
    while (calls < FULL) {
      const s = wait.shift(); if (!s) return; const mine = limited(counted, CALLS);
      try { const found = await lookUp(s.url, mine, { length: !s.seconds }), links = s.thumbUrl && !found.pictures.includes(s.thumbUrl) ? [...found.pictures, s.thumbUrl] : found.pictures; out.push({ s, found, picture: s.pictured ? null : await pictureFrom(links, mine) }); }
      catch (x) { out.push(x instanceof Refused ? { s, found: { pictures: [], note: x.message } } : { s, trouble: x }); }
    }
  };
  await Promise.all([lane(), lane()]); return out;
}
