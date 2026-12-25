/** Names for things: the accounts in tight places, where viewers came from and who they are. */
import { PLATFORM, type Platform } from "../../../../shared/lists";
import type { Acc } from "../../../../shared/results";

/** A Facebook page and a Facebook profile are both on Facebook. */
export const siteOf = (p: string) => (p.startsWith("facebook") ? "facebook" : p), siteName = (p: string) => (p === "facebook" ? "Facebook" : (PLATFORM[p as Platform]?.name ?? p));
/** "See it on Facebook", "See it on its site". */
export const onSite = (p: string) => (p === "other" ? "its site" : siteName(siteOf(p)));
const WORDS: Record<string, RegExp> = { youtube: /\b(you ?tube|yt)\b/gi, tiktok: /\b(tik ?tok|tt)\b/gi, instagram: /\b(instagram|insta|ig)\b/gi, facebook: /\b(facebook|fb)\b/gi, x: /\b(x|twitter)\b/gi };

/** "Knowitball TikTok" is Knowitball beside TikTok's mark, and "Knowitball Page" is Page. Two that would read the same keep their whole names. */
export function shortNames(accounts: readonly Pick<Acc, "id" | "name" | "platform">[], profile: string): Map<string, string> {
  const cut = (a: Pick<Acc, "name" | "platform">) => { const site = WORDS[siteOf(a.platform)], one = (site ? a.name.replace(site, " ") : a.name).replace(/\s+/g, " ").trim() || a.name, p = profile.trim().toLowerCase(), rest = p && one.toLowerCase().startsWith(`${p} `) ? one.slice(p.length).trim() : ""; return rest || one; };
  const short = accounts.map(cut); return new Map(accounts.map((a, i) => [a.id, accounts.some((b, k) => k !== i && siteOf(b.platform) === siteOf(a.platform) && short[k]!.toLowerCase() === short[i]!.toLowerCase()) ? a.name : short[i]!]));
}
/** A whole group is kept by its id, so an account that joins it later counts too. */
export const GROUP = "group.";
/** The accounts chosen, or null for all of them. Ones that no longer exist are passed over. */
export function idsOf(g: { accounts: readonly Pick<Acc, "id" | "groupId" | "archivedAt">[] }, f: { accounts: string }): string[] | null { const ids = f.accounts.startsWith(GROUP) ? g.accounts.filter((a) => GROUP + a.groupId === f.accounts && !a.archivedAt).map((a) => a.id) : f.accounts.split(",").filter((id) => g.accounts.some((a) => a.id === id)); return ids.length ? ids : null; }

/* Where viewers came from and who they are, in plain words. The platforms send code names. */
const FROM: Record<string, string> = {
  SHORTS: "The Shorts feed", YT_SEARCH: "YouTube search", SUBSCRIBER: "Home and subscriptions", RELATED_VIDEO: "Suggested videos", YT_CHANNEL: "The channel page", YT_OTHER_PAGE: "Other YouTube pages", EXT_URL: "Other sites and apps", NOTIFICATION: "Notifications", PLAYLIST: "Playlists", NO_LINK_OTHER: "Not known",
  NO_LINK_EMBEDDED: "Players on other sites", END_SCREEN: "End screens", HASHTAGS: "Hashtag pages", SOUND_PAGE: "Sound pages", VIDEO_REMIXES: "Remixes of it", ADVERTISING: "Adverts", PROMOTED: "Adverts", SHORTS_CONTENT_LINKS: "Links in Shorts", ANNOTATION: "Cards in videos", CAMPAIGN_CARD: "Cards in videos", LIVE_REDIRECT: "After a live video", IMMERSIVE_LIVE: "Live in the Shorts feed",
};
const plain = (s: string) => { const t = s.replace(/[_\s]+/g, " ").trim(); return /^[A-Z0-9 ]+$/.test(t) ? t.charAt(0) + t.slice(1).toLowerCase() : t.charAt(0).toUpperCase() + t.slice(1); };
export const fromSays = (s: string) => FROM[s] ?? FROM[s.toUpperCase().replace(/\s+/g, "_")] ?? plain(s);
let lands: Intl.DisplayNames | null = null;
/** "GB" is United Kingdom. */
export function countrySays(s: string): string { if (!/^[A-Za-z]{2}$/.test(s)) return plain(s); try { return (lands ??= new Intl.DisplayNames(["en-GB"], { type: "region" })).of(s.toUpperCase()) ?? s; } catch { return s; } }
/** "age25-34, male" is "Men, 25 to 34". */
export const whoSays = (s: string) => { const age = /(\d{2})\s*[-–]\s*(\d{2})?/.exec(s), old = /65/.test(s) && !/-\s*6?5?\d/.test(s.replace(/.*65/, "65")), sex = /\bfemale|^f\b/i.test(s) ? "Women" : /\bmale|^m\b/i.test(s) ? "Men" : ""; const years = age?.[2] ? `${Number(age[1])} to ${age[2]}` : old ? "65 and over" : ""; return [sex, years].filter(Boolean).join(", ") || plain(s); };
