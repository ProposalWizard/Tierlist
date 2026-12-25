/**
 * lib/liveEye.ts — how a live share looks at the screen. Two ways, one shape:
 *  - Chrome and Edge: a side worker does everything (lib/liveEye.worker.ts),
 *    so a game in the same tab keeps its full speed, and there is a film strip
 *    of the last few seconds to see how things moved.
 *  - Everything else: the page itself draws the shared video once a second. No
 *    film strip.
 * Also here: timers that a background tab doesn't slow down.
 */
import { FRAME_WIDTH, THUMB_CHANNELS, THUMB_H, THUMB_W, changeShare, pictureChanged } from "./liveShare";

export interface Look { at: number; blob: Blob; change: number }
export interface Strip { blob: Blob; from: number; to: number; count: number }
export interface Eye {
  /** The once-a-second picture, or null when nothing changed since the last one that was kept. */
  look(): Promise<Look | null>;
  /** The last look got through: compare with it from now on. */
  kept(): void;
  /** The screen now, sharp enough to read small text. */
  now(): Promise<Blob | null>;
  /** From `from` to `to` (ms since 1970) as one sheet, or null when it stood still or can't be done here. */
  strip(from: number, to: number, count: number): Promise<Strip | null>;
  close(): void;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/* ── Timers from a worker: a background tab slows its own timers right down ── */

export interface SteadyClock { every(ms: number, fn: () => void): () => void; after(ms: number, fn: () => void): () => void; close(): void }

export function steadyClock(): SteadyClock {
  const fns = new Map<number, () => void>();
  let id = 0, w: Worker | null = null, url = "";
  try {
    url = URL.createObjectURL(new Blob(["const t={};onmessage=({data:[k,i,m]})=>{if(k==='x'){clearTimeout(t[i]);clearInterval(t[i]);delete t[i]}else t[i]=k==='e'?setInterval(()=>postMessage(i),m):setTimeout(()=>{delete t[i];postMessage(i)},m)}"], { type: "text/javascript" }));
    w = new Worker(url);
    w.onmessage = (e: MessageEvent<number>) => fns.get(e.data)?.();
  } catch { w = null; }
  const add = (kind: "e" | "a", ms: number, fn: () => void) => {
    const i = ++id;
    if (!w) { const h = kind === "e" ? setInterval(fn, ms) : setTimeout(fn, ms); return () => { clearInterval(h); clearTimeout(h); }; }
    fns.set(i, kind === "e" ? fn : () => { fns.delete(i); fn(); });
    w.postMessage([kind, i, ms]);
    return () => { if (fns.delete(i)) w?.postMessage(["x", i]); };
  };
  return {
    every: (ms, fn) => add("e", ms, fn),
    after: (ms, fn) => add("a", ms, fn),
    close: () => { fns.clear(); w?.terminate(); if (url) URL.revokeObjectURL(url); },
  };
}

/* ── The side worker ── */

type Processor = new (o: { track: MediaStreamTrack; maxBufferSize?: number }) => { readable: ReadableStream };

async function workerEye(track: MediaStreamTrack): Promise<Eye | null> {
  const P = (window as unknown as { MediaStreamTrackProcessor?: Processor }).MediaStreamTrackProcessor;
  if (!P || typeof OffscreenCanvas === "undefined") return null;
  let w: Worker, copy: MediaStreamTrack;
  try {
    w = new Worker(new URL("./liveEye.worker.ts", import.meta.url));
    copy = track.clone();
    const { readable } = new P({ track: copy, maxBufferSize: 1 });
    w.postMessage({ id: 0, k: "start", readable }, [readable as unknown as Transferable]);
  } catch { return null; }
  const open = new Map<number, (v: unknown) => void>();
  let id = 0, looked = 0, dead = false;
  const drop = () => { dead = true; open.forEach((f) => f(null)); open.clear(); };
  w.onmessage = (e: MessageEvent<{ id: number; out: unknown }>) => { open.get(e.data.id)?.(e.data.out); open.delete(e.data.id); };
  w.onerror = drop;
  const ask = <T,>(k: string, more: object = {}): Promise<T | null> => new Promise((res) => {
    if (dead) { res(null); return; }
    const i = ++id;
    open.set(i, res as (v: unknown) => void);
    w.postMessage({ id: i, k, ...more });
    if (k === "look") looked = i;
  });
  const close = () => { drop(); w.terminate(); copy.stop(); };
  // It counts as working once it has a frame. If not in 2.5 s, the page does it itself.
  for (let i = 0; i < 25; i++) {
    if (await Promise.race([ask<boolean>("ready"), wait(400).then(() => null)])) {
      return {
        look: () => ask<Look>("look"), now: () => ask<Blob>("now"), strip: (from, to, count) => ask<Strip>("strip", { from, to, count }),
        kept: () => { if (!dead) w.postMessage({ id: looked, k: "kept" }); }, close,
      };
    }
    if (dead) break;
    await wait(100);
  }
  close();
  return null;
}

/* ── The page itself ── */

type ImageCaptureCtor = new (t: MediaStreamTrack) => { grabFrame(): Promise<ImageBitmap> };
type Shot = CanvasImageSource & { width: number; height: number };

async function pageEye(stream: MediaStream): Promise<Eye> {
  // ImageCapture keeps working in a background tab; a hidden video element everywhere else.
  const IC = (window as unknown as { ImageCapture?: ImageCaptureCtor }).ImageCapture;
  let capture = IC ? new IC(stream.getVideoTracks()[0]) : null;
  const video = document.createElement("video");
  video.muted = true; video.playsInline = true; video.srcObject = stream;
  await video.play().catch(() => {});
  const big = document.createElement("canvas"), small = document.createElement("canvas");
  small.width = THUMB_W; small.height = THUMB_H;
  let prev: Uint8Array | null = null, next: Uint8Array | null = null;
  // One read of the screen at a time: two at once make the browser refuse one.
  let last: Promise<unknown> = Promise.resolve();
  const grab = (): Promise<Shot | null> => { const p = last.then(one, one); last = p.catch(() => null); return p; };
  async function one(): Promise<Shot | null> {
    if (capture) { try { return await capture.grabFrame(); } catch { capture = null; } }
    return video.videoWidth ? Object.assign(video, { width: video.videoWidth, height: video.videoHeight }) : null;
  }
  const draw = (c: HTMLCanvasElement, img: Shot, width: number, quality: number) => {
    c.width = Math.min(width, img.width); c.height = Math.round((c.width * img.height) / img.width);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    if ("close" in img && typeof img.close === "function") img.close();
    return new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", quality));
  };
  return {
    look: async () => {
      const img = await grab();
      if (!img?.width) return null;
      const sx = small.getContext("2d", { willReadFrequently: true })!;
      sx.drawImage(img, 0, 0, THUMB_W, THUMB_H);
      const px = sx.getImageData(0, 0, THUMB_W, THUMB_H).data, t = new Uint8Array(THUMB_W * THUMB_H * THUMB_CHANNELS);
      for (let p = 0, i = 0; p < THUMB_W * THUMB_H; p++) { t[i++] = px[p * 4]; t[i++] = px[p * 4 + 1]; t[i++] = px[p * 4 + 2]; }
      if (!pictureChanged(prev, t)) { if ("close" in img && typeof img.close === "function") img.close(); return null; }
      const at = Date.now(), change = changeShare(prev, t), blob = await draw(big, img, FRAME_WIDTH, 0.7);
      next = t;
      return blob ? { at, change, blob } : null;
    },
    kept: () => { prev = next; },
    now: async () => { const img = await grab(); return img?.width ? draw(document.createElement("canvas"), img, 1280, 0.75) : null; },
    strip: async () => null,
    close: () => { video.srcObject = null; },
  };
}

export async function makeEye(stream: MediaStream): Promise<Eye> {
  return (await workerEye(stream.getVideoTracks()[0])) ?? pageEye(stream);
}
