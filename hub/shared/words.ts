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
  "facebook_page/static": L({ hashtagsGood: [0, 0], ratios: ["4:5", "1:1"], imagesMax: 10 }),
  "tiktok/short": L({ captionMax: 2200, hashtagsMax: 5, hashtagsGood: [3, 5], secondsMin: 3, secondsMax: 600, bytesMax: 4 * GB, ratios: ["9:16"], links: false }),
  "tiktok/long": L({ captionMax: 2200, hashtagsMax: 5, hashtagsGood: [3, 5], secondsMin: 3, secondsMax: 600, bytesMax: 4 * GB, ratios: ["9:16", "16:9"], links: false }),
  "tiktok/static": L({ hasTitle: true, titleMax: 90, captionMax: 4000, hashtagsMax: 5, hashtagsGood: [3, 5], bytesMax: 20 * MB, imagesMax: 35, ratios: ["9:16", "3:4", "4:5"], links: false }),
  "x": L({ captionMax: 280, captionShown: 280, hashtagsGood: [0, 2], secondsMax: 140, bytesMax: 512 * MB, imagesMax: 4 }),
  "facebook_profile": L({ hashtagsGood: [0, 2] }),
};
export const limitsFor = (p: Platform, k: Kind): Limits => LIMITS[`${p}/${k}`] ?? LIMITS[p] ?? L({ hasTitle: p === "practice", titleMax: p === "practice" ? 100 : null });

/** Letters as people count them (an emoji is one). */
export const letters = (s: string) => [...s].length;
/** X counts a link as 23 and an emoji as 2. */
export function xLength(s: string): number {
  const links = s.match(/https?:\/\/\S+/g) ?? [];
  const rest = s.replace(/https?:\/\/\S+/g, "");
  let n = links.length * 23;
  for (const ch of rest) n += ch.codePointAt(0)! > 0x10ff && !/[\u2010-\u201f\u2032-\u2037]/.test(ch) ? 2 : 1;
  return n;
}
export const lengthFor = (p: Platform, s: string) => (p === "x" ? xLength(s) : letters(s));

export const cleanTag = (t: string) => t.trim().replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "");
export const cleanTags = (ts: string[] | undefined) => { const seen = new Set<string>(); return (ts ?? []).map(cleanTag).filter((t) => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())); };
/** "#football #ucl" typed by a person → ["football","ucl"] */
export const readTags = (s: string) => cleanTags(s.split(/[\s,]+/));

function cut(s: string, max: number | null, p: Platform = "youtube"): string {
  if (max == null || lengthFor(p, s) <= max) return s;
  const words = s.split(/(\s+)/); let out = "";
  for (const w of words) { if (lengthFor(p, out + w) > max - 1) break; out += w; }
  return (out.trimEnd() || [...s].slice(0, max - 1).join("")) + "…";
}
const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").startsWith(b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").slice(0, 24));

/** What the account always adds: its own hashtags, a line at the end. */
export interface AccountWords { hashtags?: string[]; footer?: string }

/** A first version of the words for one place, made from the video's own words by that place's rules. Never AI: Claude can do better. */
export function fitWords(base: Words & { title: string }, p: Platform, k: Kind, acc: AccountWords = {}): Words {
  const l = limitsFor(p, k), title = base.title.trim(), cap = (base.caption ?? "").trim();
  const want = l.hashtagsGood[1], tags = cleanTags([...(base.hashtags ?? []), ...(acc.hashtags ?? [])]).slice(0, want);
  const foot = (acc.footer ?? "").trim();
  if (l.hasTitle && p !== "facebook_page") {
    const caption = [cap || title, foot].filter(Boolean).join("\n\n");
    return clean({ title: cut(title, l.titleMax), caption: cut(caption, l.captionMax), hashtags: tags, tags: p === "youtube" ? keywords(base) : undefined, link: l.links ? base.link : undefined, firstComment: base.firstComment });
  }
  const gap = p === "tiktok" || p === "x" ? " " : "\n\n";
  let caption = !cap ? title : same(cap, title) ? cap : `${title}${gap}${cap}`;
  if (foot) caption += `\n\n${foot}`;
  const spare = p === "x" ? tags.reduce((n, t) => n + t.length + 2, 0) + (base.link ? 24 : 0) : 0;
  if (l.captionMax != null) {
    if (p === "x" && lengthFor(p, caption) > l.captionMax - spare) caption = title;
    caption = cut(caption, l.captionMax - spare, p);
  }
  return clean({ title: l.hasTitle ? cut(title, l.titleMax) : undefined, caption, hashtags: tags, link: l.links ? base.link : undefined, firstComment: base.firstComment });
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
