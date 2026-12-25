/** Which video is this file? Read from its name first, then from how alike the titles are. Also: what about a file will matter later. Pure. */
import type { Kind } from "./lists";
import { likeness } from "./match";
import { clip } from "./time";

export interface Named { /** 47 from "047 - Title - v2.mp4" */ num: number | null; kind: Kind | null; version: number | null; /** The words that are left. "" when the name says nothing ("IMG_2034"). */ title: string }
/** Words people and programs put in file names that say nothing about which video it is. */
const NOISE = /^(final+|finals|def|definitive|draft|export(ed)?|render(ed)?|edit(ed)?|master|copy|kopie|new|newest|latest|ok|done|approved|upload|video|clip|short|shorts|long|static|reel|tiktok|yt|ig|fb|insta|knowitball|kib|capcut|premiere|davinci|sequence|timeline|untitled|output|comp|composition|captions?|captioned|subs?|subtitled|nosound|muted|h ?26[45]|hevc|prores|mp4|mov|img|dsc|dscf|pxl|vid|mvi|rec|screenshot|\d{3,4}p|[248]k|uhd|hd|fhd|\d{2,3}fps|\d{3,4}x\d{3,4}|9x16|16x9|1x1|4x5|vertical|horizontal|portrait|landscape)$/i;
export function readName(file: string): Named {
  let s = file.replace(/^.*[\\/]/, "").replace(/\.[a-z0-9]{2,5}$/i, "").normalize("NFC").replace(/\((\d{1,2}|copy)\)\s*$/i, " ").replace(/\s+copy(\s*\d+)?\s*$/i, " ");
  // "v2", "V02", "version 2", "cut 3"
  let version: number | null = null; s = s.replace(/(^|[^\p{L}\p{N}])(?:v(?:er(?:sion)?)?\.?|(?:version|cut)[ ._-]{1,2})(\d{1,2})(?![\p{L}\p{N}])/giu, (_, before: string, n: string) => { version = Number(n) || version; return `${before} `; });
  const told = /(^|[^\p{L}])(short|long|static)s?(?=[^\p{L}]|$)/iu.exec(s), kind = (told?.[2]?.toLowerCase() as Kind | undefined) ?? null;
  // The number: at the very start (after our own name or the format), as three figures, or any length when a dash or "#" follows or leads.
  let num: number | null = null; const lead = /^[\s_.\-[(]*(?:(?:kib|knowitball|shorts?|long|static)[\s_.\-]*)*(#?)(\d{1,4})(?=$|[\s_.\-\])])(\s+-\s+(?=\p{L})|_-_)?/iu.exec(s);
  if (lead) { const n = lead[2]!, after = s.slice(lead[0].length), score = /^-\d/.test(after), year = /^(19|20)\d\d$/.test(n); if (n !== "0" && !score && !year && (n.length === 3 || lead[1] || lead[3] || (kind && n.length < 4) || !/\p{L}/u.test(after))) { num = Number(n) || null; s = after; } }
  if (num === null) { const hash = /#(\d{1,4})(?!\d)/.exec(s); if (hash) { num = Number(hash[1]); s = s.replace(hash[0], " "); } }
  const words = s.replace(/\b(19|20)\d\d[-_.](0\d|1[0-2])[-_.]([0-2]\d|3[01])\b([ _T-]*(at)?[ _]*\d{1,2}[-_.:]\d{2}([-_.:]\d{2})?)?/g, " ").replace(/[_\s.]+/g, " ").replace(/\b(screen ?rec(ording)?|whatsapp (video|image)|rpreplay final\d*)\b/gi, " ").replace(/\s[-–—]+\s|^[-–—\s]+|[-–—\s]+$/g, " ").split(/\s+/).filter((w) => w && !NOISE.test(w));
  const title = words.join(" ").replace(/\s+([,:;!?])/g, "$1").trim();
  return { num, kind, version, title: /\p{L}{2,}/u.test(title) && !/^[a-f0-9-]{16,}$/i.test(title) ? title : "" };
}

export interface Candidate { id: string; num: number; kind: Kind; title: string; /** When it last changed, to settle a draw. */ changedAt?: number }
export interface Reading extends Named { /** The video it most likely is. */ id: string | null; /** False: worth a second look by a person. */ sure: boolean }
/** Reads the name and finds the video. `kind` is what the file itself looks like (a picture is a static, a wide film is long): it settles "047" when a short and a long video share the number. */
export function whichVideo(file: string, videos: readonly Candidate[], kind: Kind | null = null): Reading {
  const said = readName(file), want = said.kind ?? kind, fits = (v: Candidate) => !want || v.kind === want || (kind !== null && said.kind === null && kind !== "static" && v.kind !== "static");
  const alike = videos.filter((v) => (kind === "static") === (v.kind === "static") || kind === null).map((v) => ({ v, score: said.title ? likeness(said.title, v.title) + (want && v.kind === want ? 0.02 : 0) : 0 })).filter((x) => x.score > 0.3).sort((a, b) => b.score - a.score || (b.v.changedAt ?? 0) - (a.v.changedAt ?? 0)), top = alike[0], next = alike[1];
  if (said.num !== null) {
    const same = videos.filter((v) => v.num === said.num && fits(v)), exact = same.filter((v) => !want || v.kind === want), pool = exact.length ? exact : same, hit = pool.length > 1 ? [...pool].sort((a, b) => likeness(said.title, b.title) - likeness(said.title, a.title))[0]! : pool[0];
    // A number that belongs to one video and words that belong to another: the words win only when they are a clear match, and then a person should look.
    if (hit) { const own = said.title ? likeness(said.title, hit.title) : 1; return top && top.v.id !== hit.id && own < 0.2 && top.score > 0.75 ? { ...said, id: top.v.id, sure: false } : { ...said, id: hit.id, sure: pool.length === 1 && own >= 0.2 }; }
  }
  if (!top || top.score < 0.45) return { ...said, id: null, sure: false };
  return { ...said, id: top.v.id, sure: top.score >= 0.72 && (!next || top.score - next.score > 0.15) };
}
/** Files in the order a person would put them: "2.png" before "10.png". */
export const inOrder = <F extends { name: string }>(files: readonly F[]): F[] => [...files].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true, sensitivity: "base" }));

/* ------------------------------------------------ what will matter later */
export interface FileLook { name: string; type: string; bytes: number; seconds?: number | null; width?: number | null; height?: number | null; codec?: string | null; sound?: boolean | null }
const ext = (n: string) => /\.([a-z0-9]{2,5})$/i.exec(n)?.[1]?.toLowerCase() ?? "";
export const isPicture = (f: { name: string; type: string }) => /^image\//.test(f.type) || /^(jpe?g|png|webp|gif|heic|heif|avif)$/.test(ext(f.name));
export const isFilm = (f: { name: string; type: string }) => /^video\//.test(f.type) || /^(mp4|mov|m4v|webm|mkv|avi|wmv|mpe?g|mts|m2ts|mxf|flv|3gp)$/.test(ext(f.name));
/** The format a file looks like. Null when it can't be told. */
export const looksLike = (f: FileLook): Kind | null => (isPicture(f) ? "static" : !f.width || !f.height ? null : f.height > f.width ? "short" : "long");
/** Why a file can't go to this kind of video at all. */
export function wrongFile(f: FileLook, kind: Kind): string | null {
  if (!isPicture(f) && !isFilm(f)) return "This isn't a video or a picture.";
  return kind === "static" && !isPicture(f) ? "This is a static, so it needs a picture." : kind !== "static" && isPicture(f) ? "This needs a video file, not a picture." : null;
}
/** Things worth knowing before it goes up, in plain words, and only when they are true. Nothing here stops an upload. */
export function worries(f: FileLook, kind: Kind | null): string[] {
  const out: string[] = [], e = ext(f.name), mb = f.bytes / 1024 ** 2, w = f.width ?? 0, h = f.height ?? 0;
  if (isPicture(f)) { if (/^hei[cf]$/.test(e) || /hei[cf]/.test(f.type)) out.push("An iPhone picture (HEIC). Most browsers can't show it. Save it as a JPG first."); else if (e === "gif" || e === "avif") out.push(`Instagram and Facebook may refuse a .${e}. A JPG is safest.`); if (mb > 8) out.push(`${Math.round(mb)} MB is big for a picture. Instagram takes 8 MB at most.`); return out; }
  if (f.codec === "hevc") out.push("An iPhone kind of video (HEVC). It won't play in every browser. Export it as H.264 if you can.");
  else if (f.codec === "prores") out.push("A ProRes file. Browsers can't play it and no platform takes it. Export it as an MP4 (H.264).");
  else if (/^(mkv|avi|wmv|mpe?g|mts|m2ts|mxf|flv|3gp)$/.test(e)) out.push(`Browsers can't play a .${e} file. Export it as an MP4.`);
  else if (e === "webm" || f.codec === "vp9" || f.codec === "av1") out.push("Instagram doesn't take this kind of video. Export it as an MP4 (H.264).");
  if (kind === "short") { if (f.seconds && f.seconds > 180.5) out.push(`It is ${clip(f.seconds)} long. YouTube takes Shorts up to 3:00.`); if (w && h && w > h) out.push("It is wide. Shorts are tall, so it would sit in a small strip."); else if (w && h && h / w < 1.7 && h / w > 1.01) out.push("It isn't quite as tall as a phone screen (9:16), so there will be bars or a cut."); if (mb > 300) out.push(`${Math.round(mb)} MB. Instagram takes 300 MB at most.`); }
  if (kind === "long" && w && h && h > w) out.push(f.seconds && f.seconds <= 180 ? "It is tall and under 3 minutes, so YouTube will make it a Short." : "It is tall. A long video is usually wide.");
  if (w && h && Math.min(w, h) < 700) out.push(`The picture is small (${w} x ${h}), so it may look soft.`);
  if (f.sound === false) out.push("There is no sound in it.");
  return out;
}
