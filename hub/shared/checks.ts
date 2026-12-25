/** What would go wrong if this went out as it is. Pure. "stop" blocks the yes; "warn" only tells you. */
import { KIND_NAMES, PLATFORM, type How, type Kind, type Platform } from "./lists";
import { clip } from "./time";
import { cleanTags, lengthFor, letters, limitsFor, sentText, type Words } from "./words";

export interface Problem { level: "stop" | "warn"; text: string; where: "video" | "title" | "caption" | "hashtags" | "account" | "time" | "yes"; accountId?: string }
export interface FileFacts { bytes: number | null; seconds: number | null; width: number | null; height: number | null; type: string }

export function checkTarget(o: { platform: Platform; name: string; kind: Kind; how: How; connected: boolean; words: Words; files: FileFacts[] }): Problem[] {
  const out: Problem[] = [], { platform: p, kind: k, name } = o, l = limitsFor(p, k), info = PLATFORM[p], byHand = o.how === "hand";
  const stop = (where: Problem["where"], text: string) => out.push({ level: "stop", where, text }), warn = (where: Problem["where"], text: string) => out.push({ level: "warn", where, text });
  if (!byHand && !info.auto.includes(k)) stop("account", `${name} can't take a ${KIND_NAMES[k].toLowerCase()} from the hub. Take it out, or change the account to by hand.`);
  if (!byHand && !o.connected) stop("account", `${name} isn't connected. Connect it on Accounts, or take it out.`);

  const t = sentText(p, k, o.words);
  if (l.hasTitle && p !== "facebook_page" && !t.title) stop("title", `${name} needs a title.`);
  if (l.titleMax && letters(t.title) > l.titleMax) stop("title", `The ${info.name} title is ${letters(t.title)} letters. The most it takes is ${l.titleMax}.`);
  else if (l.titleShown && letters(t.title) > l.titleShown) warn("title", `Only about the first ${l.titleShown} letters of the ${info.name} title show. This one has ${letters(t.title)}.`);
  const n = lengthFor(p, t.text);
  if (l.captionMax && n > l.captionMax) stop("caption", `The words for ${name} are ${n} letters with hashtags. The most it takes is ${l.captionMax}.`);
  if (!l.hasTitle && !t.text) warn("caption", `There are no words for ${name}.`);
  if (p === "youtube" && /[<>]/.test(t.title + t.text)) stop("caption", "YouTube refuses the signs < and >. Take them out.");
  const tags = cleanTags(o.words.hashtags).length;
  if (l.hashtagsMax && tags > l.hashtagsMax) (p === "youtube" ? stop : warn)("hashtags", `${name} has ${tags} hashtags. ${info.name} takes ${l.hashtagsMax} at most.`);
  if (o.words.link && !l.links && p !== "youtube") warn("caption", `Links can't be tapped on ${info.name}, so the link is left out there.`);

  if (!o.files.length) return out;
  const images = k === "static";
  if (images && l.imagesMax && o.files.length > l.imagesMax) stop("video", `${name} takes ${l.imagesMax} pictures at most. This has ${o.files.length}.`);
  for (const f of images ? o.files : o.files.slice(0, 1)) {
    if (l.bytesMax && f.bytes && f.bytes > l.bytesMax) { (byHand ? warn : stop)("video", `The file is too big for ${name}: ${Math.round(f.bytes / 1024 ** 2)} MB, and it takes ${Math.round(l.bytesMax / 1024 ** 2)} MB.`); break; }
  }
  const f = o.files[0]!;
  if (!images && f.seconds) {
    if (l.secondsMax && f.seconds > l.secondsMax + 0.5) (byHand || p === "x" ? warn : stop)("video", `The video is ${clip(f.seconds)}. ${name} takes ${clip(l.secondsMax)} at most${p === "facebook_page" ? " for a Reel" : p === "x" ? " unless the account pays for Premium" : p === "youtube" ? " for a Short" : ""}.`);
    if (l.secondsMin && f.seconds < l.secondsMin) (byHand ? warn : stop)("video", `The video is ${clip(f.seconds)}. ${name} needs at least ${l.secondsMin} seconds.`);
  }
  if (k === "short" && f.width && f.height && f.width > f.height) warn("video", `This video is wide. ${info.says.short}s are tall, so it will sit in a small strip.`);
  if (k === "long" && p === "youtube" && f.width && f.height && f.height >= f.width && (f.seconds ?? 999) <= 180) warn("video", "YouTube will treat this as a Short: it is tall and under 3 minutes.");
  return out;
}
export const stops = (ps: Problem[]) => ps.filter((x) => x.level === "stop");
