/**
 * Pictures taken from a video, made in this browser: a poster, and a "contact sheet" of many frames with their times, so
 * any Claude can look at a video without playing it. Works on a file from this device or one of our own links.
 */
import { readFilm, type Film } from "../../../shared/film";
import { sheetOf, stillsOf, type Sheet } from "../../../shared/sheet";
import { clip } from "../../../shared/time";

export interface Facts { seconds: number | null; width: number | null; height: number | null }
/** What an MP4 or MOV says about itself (exact pictures, kind, sound), from two or three small pieces of it. Null for other kinds. */
export async function filmOf(src: Blob | string): Promise<Film | null> {
  try {
    if (typeof src !== "string") return await readFilm(async (a, b) => new Uint8Array(await src.slice(a, b).arrayBuffer()), src.size);
    let size = 0; // "no-store": the player is reading the same address, and a browser lets only one of them write its cache.
    const get = async (a: number, b: number) => { const r = await fetch(src, { headers: { range: `bytes=${a}-${b - 1}` }, cache: "no-store", signal: AbortSignal.timeout(30_000) }); if (r.status !== 206) { void r.body?.cancel(); throw new Error("no pieces"); } size ||= Number(/\/(\d+)$/.exec(r.headers.get("content-range") ?? "")?.[1] ?? 0); return new Uint8Array(await r.arrayBuffer()); };
    const first = await get(0, 96 * 1024); return await readFilm(async (a, b) => (b <= first.length ? first.subarray(a, b) : get(a, b)), size);
  } catch { return null; }
}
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
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
async function seek(v: HTMLVideoElement, s: number) { const at = Math.min(Math.max(0, s), Math.max(0, v.duration - 0.05)); if (Math.abs(v.currentTime - at) < 0.001 && v.readyState >= 2) return; const done = until(v, "seeked", 12_000); v.currentTime = at; await done; }
/** How much there is to see: 0 for a plain black or white frame. */
function interest(v: HTMLVideoElement): number { const c = canvas(24, 24), g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(v, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let sum = 0, sq = 0; for (let i = 0; i < d.length; i += 4) { const y = d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11; sum += y; sq += y * y; } const n = d.length / 4, m = sum / n; return Math.sqrt(sq / n - m * m); }

export interface Shots { poster: Blob; sheet: Blob; facts: Facts }
export async function shotsOf(src: Blob | string): Promise<Shots> {
  const u = urlFor(src);
  try {
    const v = await open(u.url), len = v.duration, W = v.videoWidth, H = v.videoHeight; if (!W || !Number.isFinite(len) || len <= 0) throw new Error("no picture in it");
    // The poster: the first early frame with something on it.
    let best = 0, top = -1; for (const s of [Math.min(0.6, len / 3), Math.min(1.6, len / 2), Math.min(3, len * 0.6), 0]) { await seek(v, s); const i = interest(v); if (i > top) { top = i; best = s; } if (i > 32) break; }
    await seek(v, best); const k = Math.min(1, 1280 / Math.max(W, H)), p = canvas(W * k, H * k); p.getContext("2d")!.drawImage(v, 0, 0, p.width, p.height); const poster = await jpeg(p, 0.84);
    // The sheet: 12 to 30 frames, evenly spread, each with its time.
    const plan = sheetOf(len, W, H), [sheet, g] = paper(plan);
    for (const [i, s] of plan.times.entries()) { const { x, y } = plan.at[i]!; await seek(v, s); g.drawImage(v, x, y, plan.w, plan.h); label(g, x, y, clip(s, len < 20)); }
    const out = { poster, sheet: await jpeg(sheet, 0.76), facts: { seconds: Math.round(len * 100) / 100, width: W, height: H } }; shut(v); return out;
  } finally { u.free(); }
}
const paper = (p: Sheet): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = canvas(p.width, p.height), g = c.getContext("2d")!; g.fillStyle = "#111"; g.fillRect(0, 0, c.width, c.height); g.font = "600 16px sans-serif"; g.textBaseline = "top"; return [c, g]; };
const label = (g: CanvasRenderingContext2D, x: number, y: number, t: string) => { const w = g.measureText(t).width; g.fillStyle = "#000c"; g.fillRect(x, y, w + 10, 23); g.fillStyle = "#fff"; g.fillText(t, x + 5, y + 4); };
/** The pictures of a static, small and numbered on one sheet: the ones people upload are often far too heavy for a chat to look at. */
export async function stillsSheet(all: (Blob | string)[]): Promise<Blob> {
  const pics = await Promise.all(all.map(async (s) => createImageBitmap(typeof s === "string" ? await (await fetch(s)).blob() : s))), plan = stillsOf(pics.length, pics[0]!.width, pics[0]!.height), [sheet, g] = paper(plan);
  for (const [i, p] of pics.entries()) { const { x, y } = plan.at[i]!, k = Math.min(plan.w / p.width, plan.h / p.height), w = p.width * k, h = p.height * k; g.drawImage(p, x + (plan.w - w) / 2, y + (plan.h - h) / 2, w, h); if (pics.length > 1) label(g, x, y, String(i + 1)); p.close(); }
  return jpeg(sheet, 0.82);
}
/** One frame as a picture, for a cover chosen from the video. */
export async function frameAt(src: Blob | string, seconds: number): Promise<Blob> { const u = urlFor(src); try { const v = await open(u.url); await seek(v, seconds); const c = canvas(v.videoWidth, v.videoHeight); c.getContext("2d")!.drawImage(v, 0, 0); const b = await jpeg(c, 0.9); shut(v); return b; } finally { u.free(); } }
