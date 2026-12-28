/** Reading web links: which site, which post, the same link without tracking bits, and which addresses are safe to open. Pure. */
import type { Platform } from "./lists";

const host = (u: URL) => u.hostname.toLowerCase().replace(/\.$/, "").replace(/^(www|m|mobile|web|music)\./, "");
const under = (h: string, d: string) => h === d || h.endsWith(`.${d}`);
/** The site a link is on, as a word for the swipe file. */
export function siteOf(link: string): Platform | "web" {
  try {
    const h = host(new URL(link));
    if (h === "youtu.be" || under(h, "youtube.com") || under(h, "youtube-nocookie.com")) return "youtube";
    if (under(h, "instagram.com") || h === "instagr.am") return "instagram";
    if (under(h, "tiktok.com")) return "tiktok";
    if (under(h, "facebook.com") || h === "fb.watch" || h === "fb.com" || h === "fb.me") return "facebook_page";
    if (h === "x.com" || under(h, "twitter.com") || h === "t.co") return "x";
  } catch { /* not a link */ }
  return "web";
}
export const SITE_NAMES: Record<string, string> = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", facebook_page: "Facebook", facebook_profile: "Facebook", x: "X", web: "Web", practice: "Practice", other: "Other" };
/** What a card says when its page shows nothing to strangers. It no longer matters once we have a picture of our own. */
export const shutNote = (site: string) => (site === "instagram" || site === "facebook_page" ? `${SITE_NAMES[site]} doesn't let other sites read its posts. Add a screenshot, or save it with the browser button.` : "That page doesn't let us read it. The link still works.");
/** What to call something from there until its own title is known: "TikTok video". */
export const nameFor = (link: string) => { const s = siteOf(link); if (s === "web") try { return new URL(link).hostname.replace(/^www\./, ""); } catch { return "Example"; } return `${SITE_NAMES[s]} ${s === "youtube" || s === "tiktok" || s === "facebook_page" ? "video" : s === "instagram" && /\/reels?\//.test(link) ? "reel" : "post"}`; };

/** Links that only say what they are once followed: vm.tiktok.com/abc, instagram.com/share/abc. */
export const isShortLink = (link: string) => { try { const u = new URL(link), h = host(u), p = u.pathname; return /^(vm|vt)\.tiktok\.com$|^(t\.co|fb\.watch|fb\.me|bit\.ly|lnkd\.in|pin\.it|tinyurl\.com|goo\.gl|ow\.ly|buff\.ly)$/.test(h) || (under(h, "tiktok.com") && /^\/t\//.test(p)) || ((under(h, "facebook.com") || under(h, "instagram.com")) && /^\/share\//.test(p)); } catch { return false; } };

const word = (s: string | null | undefined, re = /^[\w-]{3,}$/) => (s && re.test(s) ? s : null);
/** The still YouTube has of a video. A short's is upright (268 by 480); the usual one puts it in the middle of a wide picture, between two dark sides. */
export const tubeStill = (id: string, short: boolean) => `https://i.ytimg.com/vi/${id}/${short ? "frame0" : "mqdefault"}.jpg`;
/** The platform's own number for a post, read from its web link. */
export function idFromLink(link: string): string | null {
  try {
    const u = new URL(link), h = host(u), p = u.pathname, s = siteOf(link); if (isShortLink(link)) return null;
    if (h === "youtu.be") return word(p.slice(1).split("/")[0]);
    if (s === "youtube") return word(u.searchParams.get("v")) ?? /\/(?:shorts|live|embed|v)\/([\w-]{6,})/.exec(p)?.[1] ?? null;
    if (s === "instagram") return /\/(?:reels?|p|tv)\/([\w-]+)/.exec(p)?.[1] ?? null;
    if (s === "tiktok") return /\/(?:video|photo|v|embed(?:\/v\d)?|player\/v\d)\/(\d+)/.exec(p)?.[1] ?? null;
    if (s === "x") return /\/status(?:es)?\/(\d+)/.exec(p)?.[1] ?? null;
    if (s === "facebook_page") return word(u.searchParams.get("v")) ?? word(u.searchParams.get("story_fbid")) ?? /\/(?:reel|videos|posts|permalink)\/(?:[^/]+\/)?([\w-]+)/.exec(p)?.[1] ?? null;
  } catch { /* not a link */ }
  return null;
}

/** Tracking bits that mean the same on every website. */
const JUNK = /^(utm_.*|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|twclid|ttclid|yclid|igsh|igshid|mibextid|mc_cid|mc_eid|_hsenc|_hsmi|mkt_tok|ref_src|ref_url|__tn__|__cft__.*)$/i;
/** Short words these six sites use for tracking. On any other website they can be a real part of the address (?s=search, ?t=topic). */
const THEIRS = /^(si|feature|pp|_t|_r|_d|is_from_webapp|sender_device|web_id|sender_web_id|share_.*|tt_from|u_code|user_id|sec_user_id|source|refer|referer.*|ref|s|t|rdid|sfnsn|locale|app|preview_pb|region|timestamp|social_sharing|sharer_language|checksum|enter_from|enter_method|xmt|slof|img_index|hl|lang)$/i;
/** One link per post: tracking bits off, one spelling per site. */
export function cleanLink(link: string): string {
  const u = new URL(link.trim()), site = siteOf(link), id = idFromLink(link), p = u.pathname;
  if (id && site === "youtube") return /\/shorts\//.test(p) ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
  if (id && site === "instagram") return `https://www.instagram.com/${/\/reels?\//.test(p) ? "reel" : "p"}/${id}/`;
  if (id && site === "tiktok") { const who = /\/(@[^/]+)\//.exec(p)?.[1]; return `https://www.tiktok.com/${who ?? "@"}/${/\/photo\//.test(p) ? "photo" : "video"}/${id}`; }
  if (id && site === "x") { const who = /^\/([^/]+)\/status/.exec(p)?.[1] ?? "i"; return `https://x.com/${who}/status/${id}`; }
  if (isShortLink(link)) u.search = ""; else for (const k of [...u.searchParams.keys()]) if (JUNK.test(k) || (site !== "web" && THEIRS.test(k))) u.searchParams.delete(k);
  u.hash = /^#!?\//.test(u.hash) && site === "web" ? u.hash : ""; u.protocol = "https:"; u.hostname = u.hostname.toLowerCase();
  return u.toString().replace(/\?$/, "").replace(/(?<=\.[a-z]+)\/$/, "");
}
/** The same post gives the same key, however its link was written: youtu.be/abc, /shorts/abc and /watch?v=abc are one video. */
export function linkKey(link: string): string { const id = idFromLink(link); return id ? `${siteOf(link)}:${id}` : cleanLink(link).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""); }

/** Someone's own page on a platform: youtube.com/@name, tiktok.com/@name, instagram.com/name. */
export function makerFromLink(link: string): { platform: Platform | "web"; name: string } | null {
  try {
    const u = new URL(link), platform = siteOf(link), [a = "", b = ""] = u.pathname.split("/").filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
    if (platform === "web" || isShortLink(link)) return null;
    if (a.startsWith("@")) return { platform, name: a.slice(1) }; if (platform === "youtube") return /^(c|user)$/.test(a) && b ? { platform, name: b } : null; if (platform === "tiktok") return null;
    return a && !/^(p|reels?|tv|explore|stories|share|watch|groups|events|photo|photos|permalink\.php|story\.php|profile\.php|people|pages|hashtag|search|home|i|intent|status|login|accounts)$/i.test(a) && !a.includes(".php") ? { platform, name: a } : null;
  } catch { return null; }
}

/** The first link in some text. Phones share "Look at this https://…", and people paste "youtu.be/abc" without the start. */
export function linkIn(text: string): string | null {
  const m = /https?:\/\/[^\s<>"'“”]+/i.exec(text)?.[0] ?? /(?:^|[\s(])((?:www\.[a-z0-9-]+\.[a-z.]{2,}|(?:[a-z]+\.)?(?:youtube|tiktok|instagram|facebook|twitter|x)\.com|youtu\.be|fb\.watch|t\.co)\/[^\s<>"'“”]*)/i.exec(text)?.[1]; if (!m || m.length > 4000) return null;
  let l = /^https?:/i.test(m) ? m : `https://${m}`; l = l.replace(/[.,!?;:…]+$/, "");
  // "(see https://example.com/a)" ends with a bracket that isn't part of the link; /wiki/Panenka_(penalty) has one that is. They are counted once: text that was made to be slow would hold up a whole profile.
  for (let extra = l.split(/[)\]}]/).length - l.split(/[([{]/).length; extra > 0 && ")]}".includes(l.at(-1)!); extra--) l = l.slice(0, -1).replace(/[.,!?;:]+$/, "");
  try { return new URL(l).hostname.includes(".") ? l : null; } catch { return null; }
}

/** Names that belong to one machine or a private network, and the free ones that spell out a private number (127.0.0.1.nip.io). */
const INSIDE = /(^|\.)(localhost|local|localdomain|internal|intranet|private|lan|home|corp|arpa|test|invalid|onion|nip\.io|sslip\.io|xip\.io|localtest\.me|lvh\.me|vcap\.me|lacolhost\.com)$/;
/**
 * May the hub itself open this address? Only https, only a proper name on the open web, only the usual door: never this machine,
 * never a private network, never a bare number. Ask again after every redirect.
 */
export function openWeb(link: string): boolean {
  let u: URL; try { u = new URL(link); } catch { return false; } const h = u.hostname.toLowerCase().replace(/\.$/, "");
  return u.protocol === "https:" && !u.username && !u.password && (u.port === "" || u.port === "443") && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]*$/.test(h) && !INSIDE.test(h);
}

/**
 * Does this link lead to the hub itself? Its own server must never be sent to ask itself, whatever a link or a redirect says.
 * On workers.dev everything in the same account is ours too, like the copy we test on.
 */
export function ourOwn(link: string, site: string): boolean {
  const host = (l: string) => new URL(l).hostname.toLowerCase().replace(/\.$/, "");
  try { const h = host(link), s = host(site), home = /(?:^|\.)([^.]+\.workers\.dev)$/.exec(s)?.[1]; return h === s || (!!home && (h === home || h.endsWith(`.${home}`))); } catch { return false; }
}

/** A player that can sit inside our page, when the site allows it. `dark` only changes how a post on X looks. */
export function embedOf(link: string, o: { dark?: boolean; from?: number } = {}): { src: string; tall: boolean } | null {
  const id = idFromLink(link), site = siteOf(link), from = o.from ? Math.floor(o.from) : 0; if (!id) return null;
  if (site === "youtube") return { src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${from ? `&start=${from}` : ""}`, tall: /\/shorts\//.test(link) };
  if (site === "tiktok") return { src: `https://www.tiktok.com/player/v1/${id}?rel=0&description=1`, tall: true };
  if (site === "instagram") return { src: `https://www.instagram.com/${/\/reel\//.test(link) ? "reel" : "p"}/${id}/embed/`, tall: true };
  if (site === "x") return { src: `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true&theme=${o.dark ? "dark" : "light"}`, tall: true };
  if (site === "facebook_page") return { src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(cleanLink(link))}&show_text=false`, tall: /\/reel\//.test(link) };
  return null;
}
