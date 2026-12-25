/** The words that go with a post, and what each place allows. Pure. Numbers come from shared/rulebooks.json (checked 25 Dec 2026). */
import type { Kind, Platform } from "./lists";

export interface Words {
  title?: string; caption?: string;
  /** Without the #. */
  hashtags?: string[];
  /** YouTube's search tags. */
  tags?: string[];
  /** To paste as the first comment. Only some places can do it for you. */
  firstComment?: string;
  link?: string;
}
export interface Limits {
  hasTitle: boolean; titleMax: number | null; titleShown: number | null; captionMax: number | null; captionShown: number | null;
  hashtagsMax: number | null; hashtagsGood: [number, number]; tagChars: number | null;
  secondsMin: number | null; secondsMax: number | null; bytesMax: number | null; imagesMax: number | null; ratios: string[]; links: boolean;
}
const L = (o: Partial<Limits>): Limits => ({ hasTitle: false, titleMax: null, titleShown: null, captionMax: null, captionShown: null, hashtagsMax: null, hashtagsGood: [0, 3], tagChars: null, secondsMin: null, secondsMax: null, bytesMax: null, imagesMax: null, ratios: [], links: true, ...o });
const GB = 1024 ** 3, MB = 1024 ** 2;
const LIMITS: Record<string, Limits> = {
  "youtube/long": L({ hasTitle: true, titleMax: 100, titleShown: 60, captionMax: 5000, hashtagsMax: 60, hashtagsGood: [3, 5], tagChars: 500, secondsMax: 43200, bytesMax: 256 * GB, ratios: ["16:9"] }),
  "youtube/short": L({ hasTitle: true, titleMax: 100, titleShown: 40, captionMax: 5000, hashtagsMax: 60, hashtagsGood: [2, 3], tagChars: 500, secondsMax: 180, bytesMax: 256 * GB, ratios: ["9:16", "1:1"], links: false }),
  "instagram/short": L({ captionMax: 2200, captionShown: 55, hashtagsMax: 5, hashtagsGood: [3, 5], secondsMin: 3, secondsMax: 900, bytesMax: 300 * MB, ratios: ["9:16"], links: false }),
  "instagram/static": L({ captionMax: 2200, captionShown: 55, hashtagsMax: 5, hashtagsGood: [0, 3], bytesMax: 8 * MB, imagesMax: 10, ratios: ["4:5", "3:4", "1:1"], links: false }),
  "facebook_page/short": L({ secondsMin: 3, secondsMax: 90, ratios: ["9:16"] }),
  "facebook_page/long": L({ hasTitle: true, titleMax: 255, ratios: ["16:9", "4:5", "9:16"] }),
  "facebook_page/static": L({ hashtagsGood: [0, 0], ratios: ["4:5", "1:1"], bytesMax: 10 * MB, imagesMax: 10 }),
  "tiktok/short": L({ captionMax: 2200, hashtagsMax: 5, hashtagsGood: [3, 5], secondsMin: 3, secondsMax: 600, bytesMax: 4 * GB, ratios: ["9:16"], links: false }),
  "tiktok/long": L({ captionMax: 2200, hashtagsMax: 5, hashtagsGood: [3, 5], secondsMin: 3, secondsMax: 600, bytesMax: 4 * GB, ratios: ["9:16", "16:9"], links: false }),
  "tiktok/static": L({ hasTitle: true, titleMax: 90, captionMax: 4000, hashtagsMax: 5, hashtagsGood: [3, 5], bytesMax: 20 * MB, imagesMax: 35, ratios: ["9:16", "3:4", "4:5"], links: false }),
  "x": L({ captionMax: 280, captionShown: 280, hashtagsGood: [0, 2], secondsMax: 140, bytesMax: 512 * MB, imagesMax: 4 }),
  "facebook_profile": L({ hashtagsGood: [0, 2] }),
};
export const limitsFor = (p: Platform, k: Kind): Limits => LIMITS[`${p}/${k}`] ?? LIMITS[p] ?? L({ hasTitle: p === "practice", titleMax: p === "practice" ? 100 : null });

/** Letters as people count them (an emoji is one). */
export const letters = (s: string) => [...s].length;
/** Cut into what a person sees as one letter: a flag or a family is one piece, whatever it is made of. */
const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
export const pieces = (s: string): string[] => (seg ? Array.from(seg.segment(s), (x) => x.segment) : [...s]);
const isEmoji = (g: string) => (/\p{Extended_Pictographic}/u.test(g) && !/^[©®™]$/.test(g)) || /\p{Regional_Indicator}|\u20e3/u.test(g);
/** A web address as X sees one: with https, or a plain "knowitball.co.uk". */
const WEB = /https?:\/\/\S+|(?<![\w@.-])(?:[a-z0-9-]+\.)+(?:com|co\.uk|uk|net|org|io|gg|tv|app|me|fm|football)(?![\w-])(?:\/\S*)?/gi;
/** Does X see a link in these words? It charges far more for a post with one. */
export const hasWebLink = (s: string) => s.search(WEB) >= 0;
/** X counts a link as 23 and an emoji as 2, even a flag. Most signs outside our alphabet are 2 as well. */
export function xLength(s: string): number {
  const t = s.normalize("NFC"); let n = (t.match(WEB) ?? []).length * 23;
  for (const g of pieces(t.replace(WEB, ""))) { if (isEmoji(g)) { n += 2; continue; } for (const ch of g) { const c = ch.codePointAt(0)!; n += c <= 0x10ff || (c >= 0x2000 && c <= 0x200d) || (c >= 0x2010 && c <= 0x201f) || (c >= 0x2032 && c <= 0x2037) ? 1 : 2; } }
  return n;
}
/** The other places count the way a computer does, so an emoji can be 2 or more. TikTok says so; the rest don't say, so we take the strict way: what passes here is never refused there. */
export const lengthFor = (p: Platform, s: string) => (p === "x" ? xLength(s) : s.length);

export const cleanTag = (t: string) => t.trim().replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "");
export const cleanTags = (ts: string[] | undefined) => { const seen = new Set<string>(); return (ts ?? []).map(cleanTag).filter((t) => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())); };
/** Tags that sort our own things (not hashtags): "#Quiz", "quiz" and " Quiz" are one tag, written the way it was first. A to Z. */
export const tidyTags = (ts: readonly string[]): string[] => { const m = new Map<string, string>(); for (const t of ts) { const v = t.replace(/^\s*#+/, "").trim(); if (v && !m.has(v.toLowerCase())) m.set(v.toLowerCase(), v); } return [...m.values()].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base", numeric: true })); };
/** "#football #ucl" typed by a person → ["football","ucl"] */
export const readTags = (s: string) => cleanTags(s.split(/[\s,]+/));

function cut(s: string, max: number | null, p: Platform = "youtube"): string {
  if (max == null || lengthFor(p, s) <= max) return s;
  const room = max - lengthFor(p, "…"), fits = (parts: string[]) => { let out = ""; for (const w of parts) { if (lengthFor(p, out + w) > room) break; out += w; } return out; };
  return (fits(s.split(/(\s+)/)).trimEnd() || fits(pieces(s))) + "…";
}
const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").startsWith(b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").slice(0, 24));

/** What the account always adds: its own hashtags, a line at the end. */
export interface AccountWords { hashtags?: string[]; footer?: string }

/** A first version of the words for one place, made from the video's own words by that place's rules. Never AI: Claude can do better. */
export function fitWords(base: Words & { title: string }, p: Platform, k: Kind, acc: AccountWords = {}): Words {
  const l = limitsFor(p, k), title = base.title.trim(), cap = (base.caption ?? "").trim();
  const want = l.hashtagsGood[1], tags = cleanTags([...(base.hashtags ?? []), ...(acc.hashtags ?? [])]).slice(0, want);
  const foot = (acc.footer ?? "").trim(), link = l.links ? base.link : undefined;
  // The hashtags, the link and the account's own last line count too, so the caption is what gives way.
  const room = l.captionMax == null ? null : l.captionMax - (lengthFor(p, sentText(p, k, { caption: "x", hashtags: tags, link }).text) - 1) - (foot ? lengthFor(p, foot) + 2 : 0);
  const fit = (s: string) => [cut(s, room, p), foot].filter(Boolean).join("\n\n");
  if (l.hasTitle && p !== "facebook_page") return clean({ title: cut(title, l.titleMax), caption: fit(cap || title), hashtags: tags, tags: p === "youtube" ? keywords(base) : undefined, link, firstComment: base.firstComment });
  const caption = !cap ? title : same(cap, title) ? cap : `${title}${p === "tiktok" || p === "x" ? "\n" : "\n\n"}${cap}`;
  return clean({ title: l.hasTitle ? cut(title, l.titleMax) : undefined, caption: fit(p === "x" && room != null && lengthFor(p, caption) > room ? title : caption), hashtags: tags, link, firstComment: base.firstComment });
}
function keywords(base: Words & { title: string }): string[] {
  const out: string[] = []; let n = 0;
  for (const t of [...(base.tags ?? []), ...(base.tags?.length ? [] : (base.hashtags ?? []))]) {
    const s = t.replace(/[<>,"]/g, "").trim(); if (!s || out.some((o) => o.toLowerCase() === s.toLowerCase())) continue;
    const size = s.length + (/\s/.test(s) ? 2 : 0) + 1; if (n + size > 480) break;
    out.push(s); n += size;
  }
  return out;
}
export const clean = (w: Words): Words => {
  const o: Words = {};
  if (w.title?.trim()) o.title = w.title.trim();
  if (w.caption?.trim()) o.caption = w.caption.trim();
  if (w.hashtags?.length) o.hashtags = cleanTags(w.hashtags);
  if (w.tags?.length) o.tags = [...new Set(w.tags.map((t) => t.trim()).filter(Boolean))];
  if (w.firstComment?.trim()) o.firstComment = w.firstComment.trim();
  if (w.link?.trim()) o.link = w.link.trim();
  return o;
};

/** Exactly what is sent: the title box (if there is one) and the text box. */
export function sentText(p: Platform, k: Kind, w: Words): { title: string; text: string } {
  const l = limitsFor(p, k), tags = cleanTags(w.hashtags).map((t) => "#" + t).join(" ");
  const join = p === "x" || p === "tiktok" ? "\n" : "\n\n";
  const text = [w.caption?.trim(), l.links || p === "youtube" ? w.link?.trim() : "", tags].filter(Boolean).join(join);
  return { title: l.hasTitle ? (w.title ?? "").trim() : "", text };
}

/** Where a place stops showing the words until somebody taps "more": what everyone sees, and the rest. Only where the number is known. */
export interface Seen { title: [string, string]; text: [string, string] }
export function seenText(p: Platform, k: Kind, w: Words): Seen {
  const l = limitsFor(p, k), t = sentText(p, k, w);
  const at = (s: string, max: number | null, line: boolean): [string, string] => {
    const end = line ? s.indexOf("\n") : -1, first = end > 0 ? s.slice(0, end) : s; if (max == null || (max >= (l.captionMax ?? Infinity) && end < 0)) return [s, ""];
    let out = ""; for (const g of pieces(first)) { if (lengthFor(p, out + g) > max) break; out += g; } return [out, s.slice(out.length)];
  };
  return { title: at(t.title, l.titleShown, false), text: p === "x" ? [t.text, ""] : at(t.text, l.captionShown, true) };
}
/** YouTube counts its search tags with their commas, and two more for a tag with a space in it. */
export const tagLetters = (tags: string[] | undefined) => (tags ?? []).reduce((n, t) => n + t.length + (/\s/.test(t) ? 2 : 0) + 1, 0) - (tags?.length ? 1 : 0);
/** Every hashtag that is really in the text, typed in the caption or in its own box. */
export const hashtagsIn = (text: string) => text.match(/(?<![\p{L}\p{N}_&/])#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*/gu) ?? [];
