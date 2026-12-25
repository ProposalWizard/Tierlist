/**
 * Reads the head of an MP4 or MOV: how long, what shape, which kind of picture and sound, and the exact moment every single
 * picture starts. It asks for small pieces only, so a 5 GB file is never read into memory. Pure: the caller fetches the bytes.
 */
export interface Film {
  seconds: number; width: number; height: number;
  /** Pictures a second. Null when the file doesn't say. */ fps: number | null;
  /** When each picture starts, in seconds, in order. Null for a file that doesn't list them (some live recordings). */ times: Float64Array | null;
  /** "h264", "hevc", "av1", "vp9", "prores" or the file's own four letters. */ codec: string;
  sound: boolean;
}
/** The bytes from `from` up to, not including, `to`. */
export type Bytes = (from: number, to: number) => Promise<Uint8Array>;

const CODEC: Record<string, string> = { avc1: "h264", avc3: "h264", hvc1: "hevc", hev1: "hevc", dvh1: "hevc", dvhe: "hevc", av01: "av1", vp09: "vp9", apcn: "prores", apch: "prores", apcs: "prores", apco: "prores", ap4h: "prores", ap4x: "prores" };
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength), word = (d: DataView, at: number) => String.fromCharCode(d.getUint8(at), d.getUint8(at + 1), d.getUint8(at + 2), d.getUint8(at + 3));
const big = (d: DataView, at: number) => d.getUint32(at) * 2 ** 32 + d.getUint32(at + 4);
interface Box { name: string; from: number; to: number }
/** The boxes inside a stretch of bytes. Stops at the first one that makes no sense, and at more than any real film has side by side: a file that was made to be nasty has millions of empty ones. */
function boxes(d: DataView, from: number, to: number): Box[] {
  const out: Box[] = [];
  for (let at = from; at + 8 <= to && out.length < 2000; ) {
    let len = d.getUint32(at), head = 8; if (len === 1) { if (at + 16 > to) break; len = big(d, at + 8); head = 16; } else if (len === 0) len = to - at;
    if (len < head || at + len > to) break; out.push({ name: word(d, at + 4), from: at + head, to: at + len }); at += len;
  }
  return out;
}
const inside = (d: DataView, b: Box | undefined, ...path: string[]): Box | undefined => { let x = b; for (const p of path) { if (!x) return undefined; x = boxes(d, x.from, x.to).find((y) => y.name === p); } return x; };

const MOST = 48 * 1024 ** 2, START = new Set(["ftyp", "moov", "mdat", "wide", "free", "skip", "pnot", "uuid", "styp"]);
/** `most`: the biggest head it takes into memory, in bytes. The list of pictures never takes more than half as much again. */
export async function readFilm(bytes: Bytes, size: number, most = MOST): Promise<Film | null> {
  let at = 0, have: Uint8Array = new Uint8Array(0), haveFrom = 0;
  const take = async (from: number, to: number) => { if (from < haveFrom || to > haveFrom + have.length) { have = await bytes(from, Math.min(size, Math.max(to, from + 96 * 1024))); haveFrom = from; } return have.subarray(from - haveFrom, to - haveFrom); };
  for (let i = 0; i < 200 && at + 8 <= size; i++) {
    const h = view(await take(at, Math.min(size, at + 16))), name = word(h, 4); let len = h.getUint32(0); if (len === 1) len = big(h, 8); else if (len === 0) len = size - at;
    if (len < 8 || (i === 0 && !START.has(name))) return null;
    if (name === "moov") { if (len > most || at + len > size) return null; const b = await take(at, at + len); return b.length === len ? readHead(b, most) : null; }
    at += len;
  }
  return null;
}

/** The "moov" part of the file: everything about it except the pictures themselves. */
function readHead(b: Uint8Array, most: number): Film | null {
  const d = view(b), moov = boxes(d, 0, b.length)[0]; if (!moov) return null;
  const tracks = boxes(d, moov.from, moov.to).filter((x) => x.name === "trak"), kind = (t: Box) => { const h = inside(d, t, "mdia", "hdlr"); return h ? word(d, h.from + 8) : ""; };
  const video = tracks.find((t) => kind(t) === "vide"), sound = tracks.some((t) => kind(t) === "soun"); if (!video) return null;
  const mv = inside(d, moov, "mvhd"), movie = mv ? d.getUint32(mv.from + (d.getUint8(mv.from) ? 20 : 12)) : 1000, md = inside(d, video, "mdia", "mdhd"), tk = inside(d, video, "tkhd"), stbl = inside(d, video, "mdia", "minf", "stbl"), stsd = inside(d, stbl, "stsd"); if (!md || !stbl || !stsd || !movie) return null;
  const v1 = d.getUint8(md.from) === 1, scale = d.getUint32(md.from + (v1 ? 20 : 12)), long = v1 ? big(d, md.from + 24) : d.getUint32(md.from + 16); if (!scale) return null;
  const four = word(d, stsd.from + 12), codec = CODEC[four] ?? four.trim().toLowerCase(); let width = d.getUint16(stsd.from + 8 + 32), height = d.getUint16(stsd.from + 8 + 34);
  if (tk) { // The size it is shown at, turned the way the phone was held.
    const m = tk.from + (d.getUint8(tk.from) ? 52 : 40), w = d.getUint32(m + 36) / 65536, h = d.getUint32(m + 40) / 65536; if (w && h) { width = Math.round(w); height = Math.round(h); } if (Math.abs(d.getInt32(m + 4)) > 32768) [width, height] = [height, width];
  }
  const times = frameTimes(d, stbl, inside(d, video, "edts", "elst"), scale, movie, most / 16), seconds = long / scale, n = times?.length ?? 0;
  const end = times && n > 1 ? times[n - 1]! + (times[n - 1]! - times[0]!) / (n - 1) : seconds;
  return { seconds: Math.round(Math.max(end, 0) * 1000) / 1000, width, height, fps: rateOf(times), times, codec, sound };
}
function frameTimes(d: DataView, stbl: Box, elst: Box | undefined, scale: number, movie: number, most: number): Float64Array | null {
  const stts = inside(d, stbl, "stts"), ctts = inside(d, stbl, "ctts"); if (!stts) return null;
  const pairs = (b: Box) => Math.min(d.getUint32(b.from + 4), Math.floor((b.to - b.from - 8) / 8)); let n = 0; for (let i = 0; i < pairs(stts); i++) n += d.getUint32(stts.from + 8 + i * 8);
  if (!n || n > most) return null;
  const t = new Float64Array(n); let at = 0, k = 0; for (let i = 0; i < pairs(stts); i++) { const many = d.getUint32(stts.from + 8 + i * 8), step = d.getUint32(stts.from + 12 + i * 8); for (let j = 0; j < many; j++) { t[k++] = at; at += step; } }
  if (ctts) { k = 0; for (let i = 0; i < pairs(ctts) && k < n; i++) { const many = d.getUint32(ctts.from + 8 + i * 8), later = d.getInt32(ctts.from + 12 + i * 8); for (let j = 0; j < many && k < n; j++) t[k++]! += later; } t.sort(); }
  // The edit list says where in the track the film starts, and whether it starts a little late.
  let from = t[0]!, late = 0; if (elst) { const two = d.getUint8(elst.from) === 1, size = two ? 20 : 12, all = Math.min(d.getUint32(elst.from + 4), Math.floor((elst.to - elst.from - 8) / size)); for (let i = 0; i < all; i++) { const p = elst.from + 8 + i * size, len = two ? big(d, p) : d.getUint32(p), start = two ? big(d, p + 8) : d.getInt32(p + 4); if (start === -1 || (two && d.getInt32(p + 8) === -1)) { late += len / movie; continue; } from = start; break; } }
  let first = 0; while (first < n - 1 && t[first]! < from) first++; const out = t.subarray(first); for (let i = 0; i < out.length; i++) out[i] = (out[i]! - from) / scale + late; return out;
}
const USUAL = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 120];
/** 25, 29.97, 60. For a phone that wanders while it films, its usual rate. */
function rateOf(t: Float64Array | null): number | null {
  if (!t || t.length < 2) return null;
  const mean = (t.length - 1) / (t[t.length - 1]! - t[0]!), n = Math.min(t.length - 1, 3000), gaps = Array.from({ length: n }, (_, i) => t[i + 1]! - t[i]!).sort((a, b) => a - b), usual = gaps[n >> 1]!, r = usual > 0 && Math.abs(usual * mean - 1) > 0.02 ? 1 / usual : mean; if (!Number.isFinite(r) || r <= 0) return null;
  const near = USUAL.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)); return Math.abs(near - r) < near * 0.0006 ? near : Math.round(r * 1000) / 1000;
}

/* ------------------------------------------------ single pictures */
/** Which picture is on the screen at a moment. */
export function frameOf(times: Float64Array, s: number): number { let lo = 0, hi = times.length - 1; const t = s + 1e-4; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (times[mid]! <= t) lo = mid; else hi = mid - 1; } return lo; }
/** The middle of a picture: the safest moment to jump to, because no browser rounds it onto the one before or after. */
export function middleOf(times: Float64Array, i: number): number { const k = Math.max(0, Math.min(times.length - 1, i)), next = k + 1 < times.length ? times[k + 1]! : times[k]! + (k > 0 ? times[k]! - times[k - 1]! : 0.02); return (times[k]! + next) / 2; }
