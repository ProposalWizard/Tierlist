/**
 * Pictures taken from a video, made in this browser: a poster, and a "contact sheet" of many frames with their times, so
 * any Claude can look at a video without playing it. Works on a file from this device or one of our own links.
 */
import { readFilm, readParts, wayTo, type Bytes, type Film } from "../../../shared/film";
import { SHEET_MOST, sheetOf, stillsOf, type Sheet } from "../../../shared/sheet";
import { clip } from "../../../shared/time";

export interface Facts { seconds: number | null; width: number | null; height: number | null }
/** Reads pieces of a file: one from this device, or one behind our own links. */
async function piecesOf(src: Blob | string): Promise<{ get: Bytes; size: number }> {
  if (typeof src !== "string") return { size: src.size, get: async (a, b) => new Uint8Array(await src.slice(a, b).arrayBuffer()) };
  let size = 0; // "no-store": the player is reading the same address, and a browser lets only one of them write its cache.
  const ask: Bytes = async (a, b) => { const r = await fetch(src, { headers: { range: `bytes=${a}-${b - 1}` }, cache: "no-store", signal: AbortSignal.timeout(30_000) }); if (r.status !== 206) { void r.body?.cancel(); throw new Error("no pieces"); } size ||= Number(/\/(\d+)$/.exec(r.headers.get("content-range") ?? "")?.[1] ?? 0); return new Uint8Array(await r.arrayBuffer()); };
  const first = await ask(0, 96 * 1024); return { size, get: async (a, b) => (b <= first.length ? first.subarray(a, b) : ask(a, b)) };
}
/** What an MP4 or MOV says about itself (exact pictures, kind, sound), from two or three small pieces of it. Null for other kinds. */
export async function filmOf(src: Blob | string): Promise<Film | null> { try { const { get, size } = await piecesOf(src); return await readFilm(get, size); } catch { return null; } }
const until = (el: EventTarget, good: string, ms: number) => new Promise<void>((ok, no) => { const t = setTimeout(() => end(() => no(new Error("too slow"))), ms), yes = () => end(ok), bad = () => end(() => no(new Error("can't read it"))); function end(f: () => void) { clearTimeout(t); el.removeEventListener(good, yes); el.removeEventListener("error", bad); f(); } el.addEventListener(good, yes); el.addEventListener("error", bad); });
const urlFor = (src: Blob | string) => (typeof src === "string" ? { url: src, free: () => {} } : (() => { const url = URL.createObjectURL(src); return { url, free: () => URL.revokeObjectURL(url) }; })());

async function open(src: string): Promise<HTMLVideoElement> {
  const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = src; const ready = until(v, "loadedmetadata", 20_000); v.load(); await ready; return v;
}
const shut = (v: HTMLVideoElement) => { v.removeAttribute("src"); v.load(); };

/** Length and size of a video or picture. Nulls when this browser can't read it (the upload still works). */
export async function factsOf(src: Blob, type: string): Promise<Facts> {
  const none: Facts = { seconds: null, width: null, height: null };
  if (type.startsWith("video/")) { const f = await filmOf(src); if (f?.seconds && f.width && f.height) return { seconds: Math.round(f.seconds * 100) / 100, width: f.width, height: f.height }; }
  const u = urlFor(src);
  try {
    if (type.startsWith("video/")) { const v = await open(u.url), f = { seconds: Number.isFinite(v.duration) ? Math.round(v.duration * 100) / 100 : null, width: v.videoWidth || null, height: v.videoHeight || null }; shut(v); return f; }
    if (type.startsWith("image/")) { const i = new Image(); i.src = u.url; await i.decode(); return { seconds: null, width: i.naturalWidth || null, height: i.naturalHeight || null }; }
    if (type.startsWith("audio/")) { const a = new Audio(); a.preload = "metadata"; const r = until(a, "loadedmetadata", 15_000); a.src = u.url; await r; return { ...none, seconds: Number.isFinite(a.duration) ? a.duration : null }; }
  } catch { /* unknown is fine */ } finally { u.free(); }
  return none;
}

const jpeg = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/jpeg", q));
/** As good as fits: a sheet with grass and a crowd in every frame is three times as heavy as one with plain colours. */
const light = async (c: HTMLCanvasElement, q: number) => { let b = await jpeg(c, q); for (const x of [0.6, 0.45, 0.32, 0.22, 0.15]) { if (b.size <= SHEET_MOST) break; b = await jpeg(c, x); } return b; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
async function seek(v: HTMLVideoElement, s: number) { const at = Math.min(Math.max(0, s), Math.max(0, v.duration - 0.05)); if (Math.abs(v.currentTime - at) < 0.001 && v.readyState >= 2) return; const done = until(v, "seeked", 12_000); v.currentTime = at; await done; }

/* ------------------------------------------------ looking at single pictures */
type Show = (i: number, pic: CanvasImageSource, at: number) => void; type Wait = () => Promise<void>;
/** `see` shows the pictures at these moments. With `near`, any picture at most that many seconds off will do, when that is less work. `at` is the moment of the one you got. */
interface Eye { len: number; W: number; H: number; see: (moments: number[], near: number, show: Show, wait: Wait) => Promise<void>; shut: () => void }
/** Fetches single pictures straight out of the file, a few hundred kilobytes each, also when the film is 5 GB. Null for a film or a browser that can't. */
async function quick(src: Blob | string): Promise<Eye | null> {
  if (typeof VideoDecoder === "undefined") return null; const { get, size } = await piecesOf(src), p = await readParts(get, size); if (!p) return null;
  const setup: VideoDecoderConfig = { codec: p.codec, description: p.about, codedWidth: p.width, codedHeight: p.height }; if (!(await VideoDecoder.isConfigSupported(setup)).supported) return null;
  const stamp = (i: number) => Math.round(p.at[i]! * 1e6); let out: (f: VideoFrame) => void = () => {}, fail: (e: Error) => void = () => {}; const dec = new VideoDecoder({ output: (f) => { try { out(f); } finally { f.close(); } }, error: (e) => fail(e) }); dec.configure(setup);
  const see: Eye["see"] = async (moments, near, show, wait) => {
    const ways = moments.map((s, i) => ({ i, ...wayTo(p, s, near) })).sort((a, b) => a.first - b.first), left = new Set(moments.keys());
    for (let k = 0; k < ways.length; ) {
      // Most pictures only say what changed since the one before. All that hang on the same whole one are read and shown in one go.
      const { first } = ways[k]!, mine = ways.filter((w) => w.first === first), last = Math.max(...mine.map((w) => w.last)); k += mine.length; await wait();
      let a = Infinity, b = 0; for (let i = first; i <= last; i++) { a = Math.min(a, p.from[i]!); b = Math.max(b, p.from[i]! + p.bytes[i]!); } if (b - a > 80e6) throw new Error("too much to read");
      const data = await get(a, b); out = (f) => { for (const w of mine) if (stamp(w.last) === f.timestamp) { show(w.i, f, Math.max(0, p.at[w.last]!)); left.delete(w.i); } };
      await new Promise<void>((ok, no) => {
        const t = setTimeout(() => no(new Error("too slow")), 30_000); fail = no;
        for (let i = first; i <= last; i++) dec.decode(new EncodedVideoChunk({ type: p.whole[i] ? "key" : "delta", timestamp: stamp(i), data: data.subarray(p.from[i]! - a, p.from[i]! - a + p.bytes[i]!) }));
        dec.flush().then(ok, no).finally(() => clearTimeout(t));
      });
    }
    if (left.size) throw new Error("no picture came out");
  };
  return { len: p.seconds, W: p.width, H: p.height, see, shut: () => { if (dec.state !== "closed") dec.close(); } };
}
/** The same through a player nobody sees. It works for everything the browser can play, but reads far more of the file. */
async function slow(src: Blob | string): Promise<Eye> {
  const u = urlFor(src); try {
    const v = await open(u.url); if (!v.videoWidth || !Number.isFinite(v.duration) || v.duration <= 0) throw new Error("no picture in it");
    return { len: v.duration, W: v.videoWidth, H: v.videoHeight, see: async (moments, _near, show, wait) => { for (const [i, s] of moments.entries()) { await wait(); await seek(v, s); show(i, v, v.currentTime); } }, shut: () => { shut(v); u.free(); } };
  } catch (e) { u.free(); throw e; }
}
/** How much there is to see: 0 for a plain black or white frame. */
function interest(p: CanvasImageSource): number { const c = canvas(24, 24), g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(p, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let sum = 0, sq = 0; for (let i = 0; i < d.length; i += 4) { const y = d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11; sum += y; sq += y * y; } const n = d.length / 4, m = sum / n; return Math.sqrt(sq / n - m * m); }

export interface Shots { poster: Blob; sheet: Blob; facts: Facts }
/** Thrown by `wait` to give up. */
export class NotNow extends Error {}
/** The poster and the contact sheet. `wait` is asked before every single picture, so the work can stand aside for something more important. */
export async function shotsOf(src: Blob | string, wait: Wait = async () => {}): Promise<Shots> {
  const q = await quick(src).catch(() => null); if (q) try { return await shoot(q, wait); } catch (e) { if (e instanceof NotNow) throw e; } finally { q.shut(); }
  await wait(); const v = await slow(src); try { return await shoot(v, wait); } finally { v.shut(); }
}
async function shoot({ len, W, H, see }: Eye, wait: Wait): Promise<Shots> {
  // The poster: the first early frame with something on it.
  const k = Math.min(1, 1280 / Math.max(W, H)), p = canvas(W * k, H * k); let top = -1;
  for (const s of [Math.min(0.6, len / 3), Math.min(1.6, len / 2), Math.min(3, len * 0.6), 0]) { await see([s], 0, (_, pic) => { const i = interest(pic); if (i > top) { top = i; p.getContext("2d")!.drawImage(pic, 0, 0, p.width, p.height); } }, wait); if (top > 32) break; }
  const poster = await jpeg(p, 0.84);
  // The sheet: 12 to 30 frames, evenly spread, each with its time.
  const plan = sheetOf(len, W, H), [sheet, g] = paper(plan);
  await see(plan.times, (len / plan.times.length) * 0.4, (i, pic, at) => { const { x, y } = plan.at[i]!; g.drawImage(pic, x, y, plan.w, plan.h); label(g, x, y, clip(at, len < 20)); }, wait);
  return { poster, sheet: await light(sheet, 0.76), facts: { seconds: Math.round(len * 100) / 100, width: W, height: H } };
}
const paper = (p: Sheet): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = canvas(p.width, p.height), g = c.getContext("2d")!; g.fillStyle = "#111"; g.fillRect(0, 0, c.width, c.height); g.font = "600 16px sans-serif"; g.textBaseline = "top"; return [c, g]; };
const label = (g: CanvasRenderingContext2D, x: number, y: number, t: string) => { const w = g.measureText(t).width; g.fillStyle = "#000c"; g.fillRect(x, y, w + 10, 23); g.fillStyle = "#fff"; g.fillText(t, x + 5, y + 4); };
/** The pictures of a static, small and numbered on one sheet: the ones people upload are often far too heavy for a chat to look at. */
export async function stillsSheet(all: (Blob | string)[]): Promise<Blob> {
  const pics = await Promise.all(all.map(async (s) => createImageBitmap(typeof s === "string" ? await (await fetch(s)).blob() : s))), plan = stillsOf(pics.length, pics[0]!.width, pics[0]!.height), [sheet, g] = paper(plan);
  for (const [i, p] of pics.entries()) { const { x, y } = plan.at[i]!, k = Math.min(plan.w / p.width, plan.h / p.height), w = p.width * k, h = p.height * k; g.drawImage(p, x + (plan.w - w) / 2, y + (plan.h - h) / 2, w, h); if (pics.length > 1) label(g, x, y, String(i + 1)); p.close(); }
  return light(sheet, 0.82);
}
/** A small picture of a film on this device, for a list of files. One after another: a phone can only play a few films at once. Null when this browser can't read it. */
let looked: Promise<unknown> = Promise.resolve();
export function glance(file: Blob): Promise<Blob | null> {
  const from = async (e: Eye) => { try { const k = Math.min(1, 320 / Math.max(e.W, e.H)), c = canvas(e.W * k, e.H * k); await e.see([Math.min(0.8, e.len / 3)], 0.4, (_, pic) => { c.getContext("2d")!.drawImage(pic, 0, 0, c.width, c.height); }, async () => {}); return await jpeg(c, 0.8); } finally { e.shut(); } };
  const mine = looked.then(async () => { try { const q = await quick(file); if (q) return await from(q); } catch { /* the player then */ } return slow(file).then(from).catch(() => null); }); looked = mine; return mine;
}
/** One frame as a picture, for a cover chosen from the video. */
export async function frameAt(src: Blob | string, seconds: number): Promise<Blob> { const u = urlFor(src); try { const v = await open(u.url); await seek(v, seconds); const c = canvas(v.videoWidth, v.videoHeight); c.getContext("2d")!.drawImage(v, 0, 0); const b = await jpeg(c, 0.9); shut(v); return b; } finally { u.free(); } }
