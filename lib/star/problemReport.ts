/**
 * "REPORT A PROBLEM": WHAT GOES WITH THE PLAYER'S WORDS (Harry's N to Z list, X37, 30 Dec 2026).
 *
 * It uses the way in that exists: lib/star/tellUs.ts sendReport, the site's `feedback` table, which posts itself in the
 * team room's bugs channel. That table takes 500 letters, so the save itself is not in it: a signed-in report carries the
 * account, and its save is already in star_careers (which slot is in the words). A report from somebody not signed in
 * has the facts of his save only; sending the save too needs a new column on the table (noted for Harry, not built).
 *
 * The facts, in one line: the career and where it is, the screens he was on, the phone. No email, no location.
 * Pure except what this visit remembers (screens, what broke, the career on screen). Tested in tests/star/problemReport.mts.
 */
import type { CareerState } from "./types";
import { cutText } from "./cleanText";

export const PROBLEM_MAX = 500;
/** What the box takes; the rest of the 500 is ours. */
export const PROBLEM_WORDS = 280;

let screens: string[] = [];
let broke = "";
let playing: { career: CareerState | null; slot: number } = { career: null, slot: 1 };
/** The career on screen (the crash page has nobody to hand it over). */
export function notePlaying(career: CareerState | null, slot: number): void { playing = { career, slot }; }
export const nowPlaying = () => playing;
/** A screen opened (app/star-dev/page.tsx tells it every phase). The last four, newest last. */
export function noteScreen(screen: string): void {
  if (screens[screens.length - 1] !== screen) screens = [...screens, screen].slice(-4);
}
/** A screen that failed, for the report that may follow. */
export function noteBroke(what: string): void { broke = cutText(what.replace(/\s+/g, " ").trim(), 90); }
export const lastScreens = (): string[] => screens;
export const lastBroke = (): string => broke;

/** The phone and browser in a few words, from the browser's own name for itself. */
export function phoneName(ua: string, w = 0, h = 0): string {
  const ios = /(iPhone|iPad).*? OS (\d+)/.exec(ua), android = /Android (\d+)[^;)]*(?:; ([^;)]+?)(?: Build|\)|;))?/.exec(ua);
  const os = ios ? `${ios[1]} iOS ${ios[2]}` : android ? `Android ${android[1]}${android[2] && android[2] !== "K" ? ` ${android[2].slice(0, 20)}` : ""}` : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "unknown";
  const br = /SamsungBrowser/.test(ua) ? "Samsung" : /EdgA?\//.test(ua) ? "Edge" : /FxiOS|Firefox/.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
  return [os, br, w && h ? `${w}x${h}` : ""].filter(Boolean).join(" ");
}

/** The save's facts: enough to find it and to see a state that cannot be. */
export function saveFacts(c: CareerState, slot: number): string {
  const year = c.season, played = c.fixtures?.filter((f) => f.played).length ?? 0;
  return `save ${slot} v${c.version} S${year} W${c.week} ${c.division ?? "premier"} ${c.player.club || "no club"} age ${c.player.age} played ${played}/${c.fixtures?.length ?? 0} £${Math.round(c.money)}`;
}

/** The report: his words first (they are the title in the bugs channel), then the facts on their own line. Never over 500 letters. */
export function problemMessage(words: string, at: { career: CareerState | null; slot: number; screens?: string[]; broke?: string; phone: string }): string {
  const facts = [
    "Road to the Golden Ball",
    at.career ? `${at.career.player.firstName} ${at.career.player.lastName}, ${saveFacts(at.career, at.slot)}` : "no career open",
    at.screens?.length ? `screens ${at.screens.join(" > ")}` : "", at.phone, at.broke ? `broke: ${at.broke}` : "",
  ].filter(Boolean).join(" | ");
  const said = cutText(words.trim(), PROBLEM_WORDS);
  // Whatever his words leave of the 500 is ours. (Letters are counted in halves here: the table's count can only be lower.)
  return `${said}\n${cutText(facts, Math.max(0, PROBLEM_MAX - said.length - 1))}`.slice(0, PROBLEM_MAX);
}

/** The same, reading this browser. */
export function problemNow(words: string, career: CareerState | null, slot: number): string {
  const nav = typeof navigator === "undefined" ? "" : navigator.userAgent;
  return problemMessage(words, { career, slot, screens: lastScreens(), broke: lastBroke(), phone: phoneName(nav, typeof window === "undefined" ? 0 : window.innerWidth, typeof window === "undefined" ? 0 : window.innerHeight) });
}
