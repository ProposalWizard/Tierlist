/** Reading web links: which site, which post, and the same link without tracking bits. Pure. */
import type { Platform } from "./lists";

const host = (u: URL) => u.hostname.toLowerCase().replace(/^(www|m|mobile|web|music)\./, "");
/** The site a link is on, as a word for the swipe file. */
export function siteOf(link: string): Platform | "web" {
  try {
    const h = host(new URL(link));
    if (h === "youtu.be" || h.endsWith("youtube.com")) return "youtube";
    if (h.endsWith("instagram.com")) return "instagram";
    if (h.endsWith("tiktok.com")) return "tiktok";
    if (h.endsWith("facebook.com") || h === "fb.watch" || h === "fb.com") return "facebook_page";
    if (h === "x.com" || h.endsWith("twitter.com") || h === "t.co") return "x";
  } catch { /* not a link */ }
  return "web";
}
export const SITE_NAMES: Record<string, string> = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", facebook_page: "Facebook", facebook_profile: "Facebook", x: "X", web: "Web", practice: "Practice", other: "Other" };

/** The platform's own number for a post, read from its web link. */
export function idFromLink(link: string): string | null {
  try {
    const u = new URL(link), h = host(u), p = u.pathname;
    if (h === "youtu.be") return p.slice(1).split("/")[0] || null;
    if (h.endsWith("youtube.com")) return u.searchParams.get("v") ?? /\/(?:shorts|live|embed)\/([\w-]{6,})/.exec(p)?.[1] ?? null;
    if (h.endsWith("instagram.com")) return /\/(?:reels?|p|tv)\/([\w-]+)/.exec(p)?.[1] ?? null;
    if (h.endsWith("tiktok.com")) return /\/(?:video|photo)\/(\d+)/.exec(p)?.[1] ?? null;
    if (h === "x.com" || h.endsWith("twitter.com")) return /\/status(?:es)?\/(\d+)/.exec(p)?.[1] ?? null;
    if (h.endsWith("facebook.com")) return u.searchParams.get("v") ?? u.searchParams.get("story_fbid") ?? /\/(?:reel|videos|posts)\/(?:[^/]+\/)?([\w-]+)/.exec(p)?.[1] ?? null;
  } catch { /* not a link */ }
  return null;
}

const JUNK = /^(utm_.*|fbclid|gclid|igsh|igshid|si|feature|pp|_t|_r|_d|is_from_webapp|sender_device|web_id|sender_web_id|share_.*|tt_from|u_code|user_id|sec_user_id|source|refer|referer.*|ref|ref_src|ref_url|s|t|mibextid|rdid|sfnsn|__tn__|__cft__.*|locale|app|preview_pb|region|timestamp|social_sharing|sharer_language|checksum|enter_from|enter_method|xmt|slof)$/i;
/** One link per post: tracking bits off, one spelling per site. Two people saving the same video get one card. */
export function cleanLink(link: string): string {
  const u = new URL(link.trim()), site = siteOf(link), id = idFromLink(link), p = u.pathname;
  if (id && site === "youtube") return /\/shorts\//.test(p) ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
  if (id && site === "instagram") return `https://www.instagram.com/${/\/reels?\//.test(p) ? "reel" : "p"}/${id}/`;
  if (id && site === "tiktok") { const who = /\/(@[^/]+)\//.exec(p)?.[1]; return `https://www.tiktok.com/${who ?? "@"}/${/\/photo\//.test(p) ? "photo" : "video"}/${id}`; }
  if (id && site === "x") { const who = /^\/([^/]+)\/status/.exec(p)?.[1] ?? "i"; return `https://x.com/${who}/status/${id}`; }
  for (const k of [...u.searchParams.keys()]) if (JUNK.test(k) && !(site === "facebook_page" && k === "v")) u.searchParams.delete(k);
  u.hash = ""; u.protocol = "https:"; u.hostname = u.hostname.toLowerCase();
  return u.toString().replace(/\?$/, "").replace(/(?<=\.[a-z]+)\/$/, "");
}
/** Links like vm.tiktok.com/abc only say what they are once followed. */
export const isShortLink = (link: string) => { try { return /^(vm|vt)\.tiktok\.com$|^t\.co$|^fb\.watch$|^bit\.ly$|^lnkd\.in$/.test(new URL(link).hostname.toLowerCase()) || (siteOf(link) === "tiktok" && /^\/t\//.test(new URL(link).pathname)) || /facebook\.com\/share\//.test(link); } catch { return false; } };
/** The first link in some text (phones share "Look at this https://…"). */
export const linkIn = (text: string) => /https?:\/\/[^\s<>"')]+/.exec(text)?.[0]?.replace(/[.,!?]+$/, "") ?? null;

/** A player that can sit inside our page, when the site allows it. */
export function embedOf(link: string): { src: string; tall: boolean } | null {
  const id = idFromLink(link), site = siteOf(link); if (!id) return null;
  if (site === "youtube") return { src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`, tall: /\/shorts\//.test(link) };
  if (site === "tiktok") return { src: `https://www.tiktok.com/player/v1/${id}?rel=0&description=1`, tall: true };
  if (site === "instagram") return { src: `https://www.instagram.com/${/\/reel\//.test(link) ? "reel" : "p"}/${id}/embed/`, tall: true };
  return null;
}
