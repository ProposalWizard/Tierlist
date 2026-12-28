/** Where viewers came from, who they are and where they live, in plain words: the platforms send code names. The site's window of one post and every chat say it with these. */
import { readParts } from "./results";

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
/** The biggest parts by name, and the small ones together as "Everything else". Two code names with one plain name are one part. */
export function shares(x: unknown, name: (s: string) => string, most = 6): { name: string; share: number }[] {
  const m = new Map<string, number>(); for (const p of readParts(x)) m.set(name(p.name), (m.get(name(p.name)) ?? 0) + p.share); const all = [...m].map(([n, share]) => ({ name: n, share })).sort((a, b) => b.share - a.share);
  return all.length > most ? [...all.slice(0, most - 1), { name: "Everything else", share: all.slice(most - 1).reduce((s, p) => s + p.share, 0) }] : all;
}
