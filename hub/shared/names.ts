/** Which video is this file? Read from its name, and only taken as settled when the number and the title in the name agree. Also: what about a file will matter later. Pure. */
import type { Kind } from "./lists";
import { clip } from "./time";

export interface Named {
  /** 47 from "047 - Title - v2.mp4" */ num: number | null; kind: Kind | null; version: number | null;
  /** The words that name the video. "" when the name says nothing ("IMG_2034"). */ title: string;
  /** What comes after the title: "Clock hook" in "001 - The Haaland Paradox - Short - Clock hook - v3 - 9x16". */ more: string;
  /** Made for one platform: "Facebook" from "… - v1 - FB". */ only: string | null;
}
/** Words people and programs put in file names that say nothing about which video it is. */
const NOISE = /^(final+|finals|(final|export|edit|draft|render|cut)\d{1,2}|def|definitive|draft|export(ed)?|render(ed)?|edit(ed)?|master|copy|kopie|new|newest|latest|ok|done|ready|posted|approved|upload|video|clip|short|shorts|long|static|reel|tiktok|tt|yt|ig|fb|insta|knowitball|kib|capcut|premiere|davinci|sequence|timeline|untitled|output|comp|composition|captions?|captioned|subs?|subtitled|nosound|muted|h ?26[45]|hevc|prores|mp4|mov|img|dsc|dscf|pxl|vid|mvi|rec|screenshot|\d{3,4}p|[248]k|uhd|hd|fhd|\d{2,3}fps|\d{3,4}x\d{3,4}|9x16|16x9|1x1|4x5|vertical|horizontal|portrait|landscape)$/i;
const FORMAT = /^(short|long|static)s?$/i, ONLY: [RegExp, string][] = [[/^(fb|facebook)$/i, "Facebook"], [/^(ig|insta|instagram)$/i, "Instagram"], [/^(tt|tiktok)$/i, "TikTok"], [/^(yt|youtube)$/i, "YouTube"], [/^(x|twitter)$/i, "X"]];
const platform = (s: string) => ONLY.find(([r]) => r.test(s.trim()))?.[1] ?? null;
const dates = /\b(19|20)\d\d[-_.](0\d|1[0-2])[-_.]([0-2]\d|3[01])\b([ _T-]*(at)?[ _]*\d{1,2}[-_.:]\d{2}([-_.:]\d{2})?)?/g, made = /\b(screen ?rec(ording)?|whatsapp (video|image)|rpreplay final\d*)\b/gi;
/** Is this word only noise? "Champions League Final" keeps its final. */
const idle = (x: string, before = "") => NOISE.test(x) && !(/^finals?$/i.test(x) && /^(cup|league|euros?|play-?offs?|world)$/i.test(before));
/** A piece of a name as words. `whole`: a well-formed name, so its title keeps every word; a sloppy one loses "final", "1080p" and the like at both ends. */
const tidy = (s: string, whole: boolean) => {
  let w = s.replace(dates, " ").replace(/[_\s.]+/g, " ").replace(made, " ").replace(/\s[-–—]+\s|^[-–—\s]+|[-–—\s]+$/g, " ").split(/\s+/).filter(Boolean);
  if (w.every((x, i) => idle(x, w[i - 1]))) return ""; if (!whole) { while (idle(w[0]!)) w = w.slice(1); for (;;) { const n = w.length, x = w[n - 1]!; /* "final 2" is as empty as "final" */ if (idle(x, w[n - 2])) w = w.slice(0, -1); else if (n > 2 && /^\d{1,2}$/.test(x) && idle(w[n - 2]!, w[n - 3])) w = w.slice(0, -2); else break; } }
  const t = w.join(" ").replace(/\s+([,:;!?])/g, "$1").trim(); if (!/\p{L}{2,}/u.test(t) || /^[a-f0-9-]{16,}$/i.test(t)) return ""; return /\s/.test(t) ? t : t.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2");
};
export function readName(file: string): Named {
  let s = file.replace(/^.*[\\/]/, "").replace(/\.[a-z0-9]{2,5}$/i, "").normalize("NFC").replace(/\((\d{1,2}|copy)\)\s*$/i, " ").replace(/\s+copy(\s*\d+)?\s*$/i, " "), only: string | null = null;
  // "… v1 FB": a platform right behind the version, in a name without dashes.
  s = s.replace(/(v\d{1,2})[\s_.-]+(fb|facebook|ig|insta|instagram|tt|tiktok|yt|youtube)\s*$/i, (_, v: string, x: string) => { only = platform(x); return v; });
  // "v2", "V02", "version 2", "cut 3". Over 30 it is an old folder number ("v43 The Haaland Paradox"), not a version.
  let version: number | null = null; s = s.replace(/(^|[^\p{L}\p{N}])(?:v(?:er(?:sion)?)?\.?|(?:version|cut)[ ._-]{1,2})(\d{1,2})(?![\p{L}\p{N}])/giu, (_, before: string, n: string) => { version = Number(n) && Number(n) <= 30 ? Number(n) : version; return `${before} `; });
  // The number: at the very start (after our own name or the format), as three figures, or any length when a dash or "#" follows or leads.
  let num: number | null = null, kind: Kind | null = null; const lead = /^[\s_.\-[(]*((?:(?:kib|knowitball|shorts?|long|static)[\s_.\-]*)*)(#?)(\d{1,4})(?=$|[\s_.\-\])])(\s+-\s+(?=\p{L})|_-_)?/iu.exec(s);
  if (lead) { const f = /(short|long|static)/i.exec(lead[1]!)?.[1]?.toLowerCase() as Kind | undefined, n = lead[3]!, after = s.slice(lead[0].length), score = /^-\d/.test(after), year = /^(19|20)\d\d$/.test(n); if (n !== "0" && !score && !year && (n.length === 3 || lead[2] || lead[4] || (f && n.length < 4) || !/\p{L}/u.test(after))) { num = Number(n) || null; kind = f ?? null; s = after; } }
  if (num === null) { const m = /#(\d{1,4})(?!\d)/.exec(s) ?? /[([](\d{3})[)\]]/.exec(s); if (m) { num = Number(m[1]) || null; s = s.replace(m[0], " "); } }
  // "<number> - <title> - Short - <hook or platform> - v3 - 9x16": the format ends the title. Without it, all the words are the title.
  const parts = s.split(/\s+[-–—]+(?=\s|$)|_-_|\s+[-–—]+\s+/).map((x) => x.trim()).filter(Boolean), at = parts.findIndex((x, i) => i > 0 && FORMAT.test(x)); let words: string[] = [], more: string[] = [];
  if (parts.length > 1) { for (const [i, x] of parts.entries()) { if (FORMAT.test(x)) { kind ??= x.toLowerCase().replace(/s$/, "") as Kind; continue; } const p = i > 0 ? platform(x) : null; if (p) { only = p; continue; } (at > 0 && i > at ? more : words).push(tidy(x, true)); } }
  else { kind ??= (/(?:^|_)(short|long|static)s?(?=_|$)/i.exec(parts[0] ?? "")?.[1]?.toLowerCase() as Kind | undefined) ?? null; words = [tidy(parts[0] ?? "", !!lead?.[4] && num !== null)]; }
  return { num, kind, version, title: words.filter(Boolean).join(" - "), more: more.filter(Boolean).join(", "), only };
}

/* ------------------------------------------------ comparing titles */
/** The title without "final", "export" and the like, for comparing. */
const bare = (s: string) => { const w = s.split(/\s+/), k = w.filter((x, i) => !idle(x.replace(/[^\p{L}\p{N}]+/gu, ""), w[i - 1])); return k.length ? k.join(" ") : s; };
const LITTLE = new Set(["the", "a", "an", "and", "or", "of", "in", "on", "to", "is", "are", "was", "were", "for", "with", "at", "by", "this", "that", "it"]);
/** Words that half of all titles have. Sharing only these says nothing. */
const COMMON = new Set(["who", "what", "why", "how", "when", "where", "which", "if", "you", "your", "they", "he", "his", "never", "ever", "every", "all", "now", "not", "no", "has", "have", "had", "do", "does", "did", "can", "could", "as", "than", "then", "one", "new", "part"]);
const bag = (s: string) => { const w = [...new Set(s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean))], big = w.filter((x) => !LITTLE.has(x)); return big.length ? big : w; };
/** The same word, but for one slip of the finger or a plural. Numbers have to be exactly the same. */
function word(a: string, b: string): boolean {
  if (a === b) return true; if (/\d/.test(a + b) || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (a[i] === b[i]) i++; const [x, y] = [a.slice(i), b.slice(i)]; return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
export type Fit = "same" | "inside" | "near" | "no";
/** How two titles compare. "inside": one holds every word of the other. "near": both have words the other lacks, so "La Liga Winner" is never "La Liga Relegation". */
export function fit(a: string, b: string): { how: Fit; score: number; /** How many words they share. */ words: number } {
  const x = bag(a), y = bag(b); if (!x.length || !y.length) return { how: "no", score: 0, words: 0 };
  const shared = x.filter((p) => y.some((q) => word(p, q))), both = shared.length, how = both === x.length && both === y.length ? "same" : both === x.length || both === y.length ? "inside" : "near";
  return !both || (how !== "same" && shared.every((p) => COMMON.has(p))) ? { how: "no", score: 0, words: 0 } : { how, score: both / Math.max(x.length, y.length), words: both };
}

export interface Candidate { id: string; num: number; kind: Kind; title: string; /** When it last changed, to settle a draw. */ changedAt?: number }
export interface Reading extends Named {
  /** The best guess, and only a guess while `sure` is false. Null: nothing here is anything like it. */ id: string | null;
  /** True: the name leaves no doubt. False: never act on `id`, ask a person. */ sure: boolean;
  /** Why it isn't sure, in one line. */ why: string | null;
  /** Videos worth offering, the guess first. */ maybe: string[];
}
export const three = (n: number) => String(n).padStart(3, "0");
const NAMES: Record<Kind, string> = { short: "short", long: "long video", static: "static" };
/**
 * Reads the name and finds the video. `kind` is what the file itself looks like (a wide film is long): it settles "047" when a short and
 * a long video share the number; without it every format counts. When the number and the title in a name disagree, a person is asked.
 * Both happen: a video got a new title later (the number is right), or a whole series was given one old number (the title is right).
 */
export function whichVideo(file: string, videos: readonly Candidate[], kind: Kind | null = null): Reading {
  const said = readName(file), says = bare(said.title), want = said.kind ?? kind, mine = videos.filter((v) => !kind || (v.kind === "static") === (kind === "static")), right = (v: Candidate) => !want || v.kind === want;
  const by = said.title ? mine.map((v) => ({ v, ...fit(says, v.title) })).filter((x) => x.score >= 0.3 || (x.how === "inside" && x.score > 0.15)).sort((a, b) => RANK[a.how] - RANK[b.how] || Number(right(b.v)) - Number(right(a.v)) || b.score - a.score || (b.v.changedAt ?? 0) - (a.v.changedAt ?? 0)) : [];
  const same = said.num === null ? [] : mine.filter((v) => v.num === said.num), hits = same.filter(right), hit = hits.length === 1 ? hits[0]! : null, ids = (...v: (Candidate | null | undefined)[]) => [...new Set(v.flatMap((x) => (x ? [x.id] : [])))].slice(0, 3);
  // The one title that fits: the same words, or the only one that holds enough of them.
  const exact = by.filter((x) => x.how === "same" && right(x.v)), holds = by.filter((x) => x.how === "inside" && right(x.v)), title = exact.length === 1 ? exact[0]!.v : !exact.length && holds.length === 1 && holds[0]!.words > 1 ? holds[0]!.v : null, clear = exact.length === 1 || (title !== null && (holds[0]!.words > 2 || holds[0]!.score >= 0.5));
  const yes = (id: string): Reading => ({ ...said, id, sure: true, why: null, maybe: [id] }), ask = (why: string, maybe: string[] = []): Reading => ({ ...said, id: maybe[0] ?? null, sure: false, why, maybe });
  if (said.num !== null) {
    const code = three(said.num);
    if (!said.title) return hit ? yes(hit.id) : !same.length ? ask(`There is no ${want ? `${NAMES[want]} ` : ""}${code} yet.`) : same.length > 1 ? ask(`There is a ${same.map((v) => `${NAMES[v.kind]} ${code}`).join(" and a ")}.`, ids(...same)) : ask(`The only ${code} here is a ${NAMES[same[0]!.kind]}.`, ids(same[0]));
    // The number and the title agree on one video. Several can share a number (a short and a long one): then the title picks.
    const named = same.map((v) => ({ v, how: fit(says, v.title).how })).filter((x) => x.how === "same" || x.how === "inside"), own = named.filter((x) => right(x.v)), best = own.filter((x) => x.how === "same"), one = best.length === 1 ? best[0]! : !best.length && own.length === 1 ? own[0]! : null;
    if (one && (one.how === "same" || !exact.length)) return yes(one.v.id); if (best.length > 1 || own.length > 1) return ask(`There is a ${own.map((x) => `${NAMES[x.v.kind]} ${code}`).join(" and a ")}.`, ids(...own.map((x) => x.v)));
    // An upright cut with the name of a long video: a new short made from it, or the wrong export. Only a person knows.
    if (named[0]) return ask(`The name fits ${code} "${named[0].v.title}", but that is a ${NAMES[named[0].v.kind]} and ${said.kind ? `the name says ${NAMES[said.kind]}` : `this file is ${want === "long" ? "wide" : "upright"}`}.`, ids(...named.map((x) => x.v), hit));
    if (title) return ask(`The name says ${code}, but this title is ${three(title.num)}.`, ids(title, hit));
    if (hit) return ask(`The name says ${code}, but ${code} is "${hit.title}".`, ids(...by.filter((x) => x.how === "same").map((x) => x.v), hit, ...by.map((x) => x.v)));
    if (!by.length) return ask(`There is no ${want ? `${NAMES[want]} ` : ""}${code} yet.`);
  }
  if (title) return clear ? yes(title.id) : ask("Only a few words of the title are in the name.", ids(title, ...by.map((x) => x.v)));
  if (!by.length) return ask(said.title ? "No video here has this title yet." : "The name doesn't say which video it is.");
  return ask(by.filter((x) => x.how !== "near").length > 1 ? "The name fits more than one video." : by[0]!.how === "near" ? `${by.length > 1 ? "Some videos here are" : "One video here is"} close, but the title is not the same.` : "The name fits a video here, but not for sure.", ids(...by.map((x) => x.v)));
}
const RANK: Record<Fit, number> = { same: 0, inside: 1, near: 2, no: 3 };
/** What changed, as far as the name tells: "Clock hook, for Facebook only". */
export const noteFrom = (n: Named) => { const s = [n.more, n.only && `for ${n.only} only`].filter(Boolean).join(", "); return s.charAt(0).toUpperCase() + s.slice(1); };
/** What the name itself says that matters, once it is known where the file goes. `have`: the newest version there. */
export function aboutName(n: Named, have: number): string[] {
  if (n.only) return [`It is for ${n.only} only, its name says. Once approved, new posts everywhere would use it.`];
  return n.version && n.version <= have ? [`Its name says version ${n.version}, but version ${have} is already here.`] : [];
}
/** Files in the order a person would put them: "2.png" before "10.png". */
export const inOrder = <F extends { name: string }>(files: readonly F[]): F[] => [...files].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true, sensitivity: "base" }));

type Going = { id: number; /** The video it goes on. */ to: string | null; read: { version: number | null } };
/** The order things go up in: files for one video change places so the lowest version in their names goes first. Everything else stays where it is. */
export function inTurn<R extends Going>(rows: readonly R[]): R[] {
  const same = new Map<string, R[]>(); for (const r of rows) if (r.to) same.set(r.to, [...(same.get(r.to) ?? []), r]);
  for (const l of same.values()) l.sort((a, b) => (a.read.version ?? 99) - (b.read.version ?? 99)); return rows.map((r) => (r.to ? same.get(r.to)!.shift()! : r));
}
/** The version each one becomes. `have`: the newest version of that video, with the ones on their way. A number in the name counts when it is still free. */
export function versionsOf(rows: readonly Going[], have: (videoId: string) => number): Map<number, number> {
  const out = new Map<number, number>(), at = new Map<string, number>();
  for (const r of inTurn(rows)) { const n = Math.max((r.to ? (at.get(r.to) ?? have(r.to)) : 0) + 1, r.read.version ?? 0); out.set(r.id, n); if (r.to) at.set(r.to, n); }
  return out;
}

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
