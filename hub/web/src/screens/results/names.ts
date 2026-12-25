/** Where viewers came from and who they are, in plain words. The platforms send code names. */
const FROM: Record<string, string> = {
  SHORTS: "The Shorts feed", YT_SEARCH: "YouTube search", SUBSCRIBER: "Home page and subscriptions", RELATED_VIDEO: "Suggested beside other videos", YT_CHANNEL: "The channel page", YT_OTHER_PAGE: "Other YouTube pages", EXT_URL: "Other sites and apps", NOTIFICATION: "Notifications", PLAYLIST: "Playlists", NO_LINK_OTHER: "Not known",
  NO_LINK_EMBEDDED: "Players on other sites", END_SCREEN: "End screens", HASHTAGS: "Hashtag pages", SOUND_PAGE: "Sound pages", VIDEO_REMIXES: "Remixes of it", ADVERTISING: "Adverts", PROMOTED: "Adverts", SHORTS_CONTENT_LINKS: "Links in Shorts", ANNOTATION: "Cards in videos", CAMPAIGN_CARD: "Cards in videos", LIVE_REDIRECT: "After a live video", IMMERSIVE_LIVE: "Live in the Shorts feed",
};
const plain = (s: string) => { const t = s.replace(/[_\s]+/g, " ").trim(); return /^[A-Z0-9 ]+$/.test(t) ? t.charAt(0) + t.slice(1).toLowerCase() : t.charAt(0).toUpperCase() + t.slice(1); };
export const fromSays = (s: string) => FROM[s] ?? FROM[s.toUpperCase().replace(/\s+/g, "_")] ?? plain(s);
let lands: Intl.DisplayNames | null = null;
/** "GB" is United Kingdom. */
export function countrySays(s: string): string { if (!/^[A-Za-z]{2}$/.test(s)) return plain(s); try { return (lands ??= new Intl.DisplayNames(["en-GB"], { type: "region" })).of(s.toUpperCase()) ?? s; } catch { return s; } }
/** "age25-34, male" is "Men, 25 to 34". */
export const whoSays = (s: string) => { const age = /(\d{2})\s*[-–]\s*(\d{2})?/.exec(s), old = /65/.test(s) && !/-\s*6?5?\d/.test(s.replace(/.*65/, "65")), sex = /\bfemale|^f\b/i.test(s) ? "Women" : /\bmale|^m\b/i.test(s) ? "Men" : ""; const years = age?.[2] ? `${Number(age[1])} to ${age[2]}` : old ? "65 and over" : ""; return [sex, years].filter(Boolean).join(", ") || plain(s); };
