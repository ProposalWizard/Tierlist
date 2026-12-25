/** What would go wrong if this went out as it is. Pure. "stop" blocks the yes; "warn" only tells you. */
import { PLATFORM, type How, type Kind, type Platform } from "./lists";
import { clip } from "./time";
import { hashtagsIn, hasWebLink, lengthFor, limitsFor, sentText, tagLetters, type Words } from "./words";

export interface Problem { level: "stop" | "warn"; text: string; where: "video" | "title" | "caption" | "hashtags" | "tags" | "account" | "time" | "yes"; accountId?: string; /** The same picture as a JPG puts it right. */ jpg?: true; /** Seen without opening the account's words first: it costs money. */ loud?: true }
/** The format in a sentence. */
export const A_KIND: Record<Kind, string> = { short: "a short", long: "a long video", static: "a static" };
const nice = (n: number) => n.toLocaleString("en-GB");
export interface FileFacts { bytes: number | null; seconds: number | null; width: number | null; height: number | null; type: string }

/** The kinds of file each place takes from the hub. By hand a person sees it for themselves. */
const TAKES: Partial<Record<Platform, { films: RegExp; filmsAre: string; pics: RegExp; picsAre: string }>> = {
  instagram: { films: /mp4|m4v|quicktime/, filmsAre: "MP4 or MOV", pics: /jpe?g/, picsAre: "JPG" },
  facebook_page: { films: /mp4|m4v|quicktime/, filmsAre: "MP4 or MOV", pics: /jpe?g|png|gif|bmp|tiff/, picsAre: "JPG or PNG" },
  tiktok: { films: /mp4|m4v|quicktime|webm/, filmsAre: "MP4, MOV or WebM", pics: /jpe?g|png|webp/, picsAre: "JPG, PNG or WebP" },
  x: { films: /mp4|m4v|quicktime/, filmsAre: "MP4 or MOV", pics: /jpe?g|png|webp|gif/, picsAre: "JPG, PNG or WebP" },
};
/** "a PNG", "an MKV". */
const aKind = (type: string) => { const t = (/([a-z0-9]+)$/i.exec(type.replace("x-matroska", "mkv").replace("x-msvideo", "avi"))?.[1] ?? "").toUpperCase(); return !t || t === "STREAM" ? "something else" : `${/^[AM]/.test(t) ? "an" : "a"} ${t}`; };

export function checkTarget(o: { platform: Platform; name: string; kind: Kind; how: How; connected: boolean; words: Words; files: FileFacts[] }): Problem[] {
  const out: Problem[] = [], { platform: p, kind: k, name } = o, l = limitsFor(p, k), info = PLATFORM[p], byHand = o.how === "hand";
  const stop = (where: Problem["where"], text: string) => out.push({ level: "stop", where, text }), warn = (where: Problem["where"], text: string) => out.push({ level: "warn", where, text });
  if (!byHand && !info.auto.includes(k)) stop("account", `${name} can't take ${A_KIND[k]} from the hub. Take it out, or change the account to by hand.`);
  if (!byHand && !o.connected) stop("account", `${name} isn't connected. Connect it on Accounts, or take it out.`);

  const t = sentText(p, k, o.words);
  if (l.hasTitle && p !== "facebook_page" && !t.title) stop("title", `${name} needs a title.`);
  const long = lengthFor(p, t.title), n = lengthFor(p, t.text), signs = /[<>]/;
  if (l.titleMax && long > l.titleMax) stop("title", `The ${info.name} title is ${nice(long)} letters. The most it takes is ${nice(l.titleMax)}.`);
  else if (l.titleShown && long > l.titleShown) warn("title", `Only about the first ${l.titleShown} letters of the ${info.name} title show. This one has ${long}.`);
  if (l.captionMax && n > l.captionMax) stop("caption", `The words for ${name} are ${nice(n)} letters with hashtags. The most it takes is ${nice(l.captionMax)}.`);
  if (!l.hasTitle && !t.text) warn("caption", `There are no words for ${name}.`);
  if (p === "youtube") for (const [where, s] of [["title", t.title], ["caption", t.text], ["tags", (o.words.tags ?? []).join("")]] as const) if (signs.test(s)) stop(where, "YouTube refuses the signs < and >. Take them out.");
  const tags = hashtagsIn(p === "youtube" ? `${t.title}\n${t.text}` : t.text).length, search = tagLetters(o.words.tags);
  if (l.hashtagsMax && tags > l.hashtagsMax) (p === "youtube" ? stop : warn)("hashtags", `${name} has ${tags} hashtags. ${info.name} takes ${l.hashtagsMax} at most.`);
  if (l.tagChars && search > l.tagChars) stop("tags", `The search tags are ${nice(search)} letters together. YouTube takes ${nice(l.tagChars)}.`);
  if (p === "instagram" && (t.text.match(/(?<![\w@.])@[\w.]+/g) ?? []).length > 20) stop("caption", "Instagram takes 20 @names at most.");
  if (o.words.link && !l.links && p !== "youtube") warn("caption", `Links can't be tapped on ${info.name}, so the link is left out there.`);
  // service: prices from docs/providers-zernio.md
  if (p === "x" && o.how === "service" && hasWebLink(t.text)) out.push({ level: "warn", where: "caption", loud: true, text: "X charges about $0.20 for a post with a link. Without one it is less than $0.02." });

  if (!o.files.length) return out;
  const images = k === "static";
  if (images && l.imagesMax && o.files.length > l.imagesMax) stop("video", `${name} takes ${l.imagesMax} pictures at most. This has ${o.files.length}.`);
  const f = o.files[0]!, sent = images ? o.files : [f], can = byHand ? undefined : TAKES[p], odd = can && sent.find((x) => !(images ? can.pics : can.films).test(x.type)), big = l.bytesMax ? sent.find((x) => (x.bytes ?? 0) > l.bytesMax!) : undefined;
  // One reason is enough: as a JPG a picture is smaller too.
  if (odd) out.push({ level: "stop", where: "video", text: images ? `${info.name} ${p === "instagram" ? "only takes" : "takes"} ${can.picsAre} pictures. This one is ${aKind(odd.type)}.` : `${info.name} takes ${can.filmsAre} videos. This is ${aKind(odd.type)}.`, ...(images ? { jpg: true } : {}) });
  else if (big) out.push({ level: byHand ? "warn" : "stop", where: "video", text: `The file is too big for ${name}: ${Math.round(big.bytes! / 1024 ** 2)} MB, and it takes ${Math.round(l.bytesMax! / 1024 ** 2)} MB.`, ...(images ? { jpg: true } : {}) });
  if (images && p === "instagram" && !byHand && f.width && f.height) {
    const r = f.width / f.height;
    if (r < 0.74 || r > 1.92) stop("video", `This picture is too ${r < 1 ? "tall" : "wide"} for Instagram. Between 4:5 and 1.91:1 works.`); else if (r < 0.795) warn("video", "Instagram may refuse a picture this tall. 4:5 always works.");
  }
  if (!images && f.seconds) {
    if (l.secondsMax && f.seconds > l.secondsMax + 0.5) (byHand || p === "x" ? warn : stop)("video", `The video is ${clip(f.seconds)}. ${name} takes ${clip(l.secondsMax)} at most${p === "facebook_page" ? " for a Reel" : p === "x" ? " unless the account pays for Premium" : p === "youtube" ? " for a Short" : ""}.`);
    if (l.secondsMin && f.seconds < l.secondsMin) (byHand ? warn : stop)("video", `The video is ${clip(f.seconds)}. ${name} needs at least ${l.secondsMin} seconds.`);
  }
  if (k === "short" && f.width && f.height && f.width > f.height) warn("video", `This video is wide. ${info.says.short}s are tall, so it will sit in a small strip.`);
  if (k === "long" && p === "youtube" && f.width && f.height && f.height >= f.width && (f.seconds ?? 999) <= 180) warn("video", "YouTube will treat this as a Short: it is tall and under 3 minutes.");
  return out;
}
export const stops = (ps: Problem[]) => ps.filter((x) => x.level === "stop");
