/** The upload window's list: what each file is, which video it goes on, and which version it becomes. No screen parts in here. */
import type { Kind } from "../../../../shared/lists";
import { aboutName, fit, inOrder, isFilm, isPicture, looksLike, noteFrom, whichVideo, worries, wrongFile, type FileLook, type Reading } from "../../../../shared/names";
import type { VideoCard } from "../../../../shared/types";
import { factsOf, filmOf } from "../../lib/frames";
import { typeOf } from "../../lib/upload";

export interface Fresh { title: string; kind: Kind; /** The number in the name, when it is still free. */ num: number | null }
export interface Row {
  id: number; /** One film, or the pictures of one static in the order they go up. */ files: File[]; pics: boolean; look: FileLook; read: Reading;
  /** The video it goes on. Null with `fresh` null: the person still has to say. */ to: string | null; fresh: Fresh | null;
  note: string; /** Something went wrong with this one. */ error: string | null;
}
export const settled = (r: Row) => !!r.to || !!r.fresh?.title.trim();

/** What a file is, without reading all of it. */
export async function lookAt(f: File): Promise<FileLook> {
  const type = typeOf(f), base = { name: f.name, type, bytes: f.size }; if (!isFilm({ name: f.name, type }) && !isPicture({ name: f.name, type })) return base;
  const m = isFilm({ name: f.name, type }) ? await filmOf(f).catch(() => null) : null; if (m?.width) return { ...base, seconds: m.seconds || null, width: m.width, height: m.height, codec: m.codec, sound: m.sound };
  return { ...base, ...(await factsOf(f, type)) };
}
/** "Combined XI 1.png", "Combined XI 2.png" → "Combined XI.png": what the names of a set have in common. */
export function shared(names: string[]): string {
  if (names.length < 2) return names[0] ?? ""; let n = names[0]!; for (const x of names) while (!x.startsWith(n)) n = n.slice(0, -1);
  const s = n.replace(/[\s_.\-(#]*\d*$/, ""); return s.length > 1 ? `${s}.png` : names[0]!;
}

let made = 0;
export function rowOf(files: File[], look: FileLook, videos: readonly VideoCard[], known: string | null): Row {
  const pics = isPicture(look), name = pics ? shared(files.map((f) => f.name)) : look.name, read = whichVideo(name, videos.filter((v) => (v.kind === "static") === pics), looksLike(look)), row: Row = { id: ++made, files, pics, look, read, to: null, fresh: null, note: noteFrom(read), error: null };
  // Dropped on a video's own page: it goes there. Only a name that fits another video better makes us ask.
  const how = (id: string | null) => { const v = videos.find((x) => x.id === id), f = v && read.title ? fit(read.title, v.title).how : "no"; return f === "same" ? 2 : f === "inside" ? 1 : 0; };
  if (known) return read.id && read.id !== known && (read.sure ? 2 : how(read.id)) > how(known) ? { ...row, read: { ...read, sure: false, why: aboutOther(read, videos), maybe: [known, read.id] } } : { ...row, to: known };
  if (read.sure) return { ...row, to: read.id };
  return read.title && !read.maybe.length ? { ...row, fresh: freshOf(row, videos) } : row;
}
const aboutOther = (r: Reading, videos: readonly VideoCard[]) => { const v = videos.find((x) => x.id === r.id); return v ? `The name of this file fits ${v.code} "${v.title}".` : r.why; };
/** A new video for this file: its title, its format, and its number when nobody has that one yet. */
export function freshOf(r: Row, videos: readonly VideoCard[], as?: Kind): Fresh {
  const kind = r.pics ? "static" : (as ?? looksLike(r.look) ?? r.read.kind ?? "short"), nums = videos.filter((v) => v.kind === kind).map((v) => v.num), top = Math.max(0, ...nums), n = r.read.num;
  return { title: r.read.title, kind, num: n && !nums.includes(n) && n <= top + 40 ? n : null };
}
/** The version each row will become. Two files for one video follow each other, the lowest number in the names first. */
export function numbers(rows: readonly Row[], videos: readonly VideoCard[], coming: (videoId: string) => number): Map<number, number> {
  const out = new Map<number, number>(), at = new Map<string, number>();
  for (const r of inTurn(rows)) { const have = r.to ? (at.get(r.to) ?? (videos.find((v) => v.id === r.to)?.latest?.n ?? 0) + coming(r.to)) : 0, n = Math.max(have + 1, r.read.version ?? 0); out.set(r.id, n); if (r.to) at.set(r.to, n); }
  return out;
}
export const inTurn = (rows: readonly Row[]) => [...rows].sort((a, b) => (a.to && a.to === b.to ? (a.read.version ?? 99) - (b.read.version ?? 99) : 0));

/** Everything worth knowing about a row before it goes up. `stop`: it can't go there at all. */
export function tell(r: Row, v: VideoCard | null, already: (f: File) => number | null): { stop: string | null; lines: string[] } {
  if (!isFilm(r.look) && !isPicture(r.look)) return { stop: "This isn't a video or a picture.", lines: [] };
  const kind = v?.kind ?? r.fresh?.kind ?? null, stop = kind ? wrongFile(r.look, kind) : null; if (stop) return { stop, lines: [] };
  const same = v && r.files.length === 1 ? already(r.files[0]!) : null;
  return { stop: null, lines: [...(same ? [`This very file is already here as version ${same}.`] : v?.latest ? aboutName(r.read, v.latest.n) : []), ...worries(r.look, kind)] };
}

/** Sorts new files into rows: one per film, and one per static for pictures. Pictures nobody can place go together, as one static. The ones with a question come first. */
export async function sortIn(files: File[], rows: readonly Row[], videos: readonly VideoCard[], known: string | null): Promise<Row[]> {
  const out = [...rows], had = new Set(rows.map((r) => r.id)), pics = inOrder(files.filter((f) => isPicture({ name: f.name, type: typeOf(f) }))), rest = files.filter((f) => !pics.includes(f));
  for (const f of rest) out.push(rowOf([f], await lookAt(f), videos, known));
  const sets = new Map<string, File[]>(); for (const f of pics) { const r = known ? null : whichVideo(f.name, videos, "static"), k = known ?? (r?.sure ? r.id! : ""); sets.set(k, [...(sets.get(k) ?? []), f]); }
  for (const [k, set] of sets) {
    const at = out.findIndex((r) => r.pics && (k ? r.to === k : !r.to)); if (at >= 0) { out[at] = { ...out[at]!, files: [...out[at]!.files, ...set], error: null }; continue; }
    out.push(rowOf(set, await lookAt(set[0]!), videos, k || known));
  }
  return [...out.filter((r) => had.has(r.id)), ...out.filter((r) => !had.has(r.id) && !settled(r)), ...out.filter((r) => !had.has(r.id) && settled(r))];
}
