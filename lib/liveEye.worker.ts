/**
 * lib/liveEye.worker.ts — looks at the shared screen from a side worker, so
 * the page you are playing in does none of the work (the share carries on
 * while you move around the site, often in the same tab as the game).
 *
 * It holds the newest frame, and a small picture about every quarter of a
 * second for the last fourteen seconds. The page (lib/liveEye.ts) asks for:
 *   look   the once-a-second picture, when it changed (JPEG, 720 wide)
 *   kept   that one got through: compare with it from now on
 *   now    the screen now, sharp (1280 wide)
 *   strip  the last few seconds as one sheet of small pictures
 */
import { FRAME_WIDTH, THUMB_CHANNELS, THUMB_H, THUMB_W, changeShare, pictureChanged } from "./liveShare";

type Frame = { displayWidth: number; displayHeight: number; close(): void } & CanvasImageSource;
type Ask = { id: number; k: string; readable?: ReadableStream<Frame>; from?: number; to?: number; count?: number };
const ctx = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: { data: Ask }) => void) | null };

const NOW_WIDTH = 1280;
const SMALL_EVERY_MS = 230;
const SMALL_KEEP_MS = 14_000;
/** One small picture on the strip: this many pixels in all, whatever its shape (384 × 216 for a wide screen). */
const SMALL_AREA = 384 * 216;

let last: Frame | null = null;
let prev: Uint8Array | null = null, waiting: { id: number; thumb: Uint8Array } | null = null;
const small: { at: number; img: ImageBitmap }[] = [];
let smallAt = 0;

const canvas = (w: number, h: number) => {
  const c = new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  return { c, x: c.getContext("2d", { alpha: false })! };
};
const thumb = new OffscreenCanvas(THUMB_W, THUMB_H);
const tx = thumb.getContext("2d", { willReadFrequently: true })!;

async function run(readable: ReadableStream<Frame>) {
  const r = readable.getReader();
  for (;;) {
    let v: ReadableStreamReadResult<Frame>;
    try { v = await r.read(); } catch { break; }
    if (v.done) break;
    last?.close();
    last = v.value;
    const t = Date.now();
    if (t - smallAt < SMALL_EVERY_MS) continue;
    smallAt = t;
    const k = Math.sqrt(SMALL_AREA / (last.displayWidth * last.displayHeight));
    const { c, x } = canvas(last.displayWidth * k, last.displayHeight * k);
    x.drawImage(last, 0, 0, c.width, c.height);
    small.push({ at: t, img: c.transferToImageBitmap() });
    // The newest one before the cut-off stays: a still screen sends no new frames.
    while (small.length > 1 && small[1].at < t - SMALL_KEEP_MS) small.shift()!.img.close();
  }
}

async function look(id: number) {
  if (!last) return null;
  tx.drawImage(last, 0, 0, THUMB_W, THUMB_H);
  const px = tx.getImageData(0, 0, THUMB_W, THUMB_H).data, t = new Uint8Array(THUMB_W * THUMB_H * THUMB_CHANNELS);
  for (let p = 0, i = 0; p < THUMB_W * THUMB_H; p++) { t[i++] = px[p * 4]; t[i++] = px[p * 4 + 1]; t[i++] = px[p * 4 + 2]; }
  if (!pictureChanged(prev, t)) return null;
  const at = Date.now(), change = changeShare(prev, t);
  waiting = { id, thumb: t };
  return { at, change, blob: await sheet(Math.min(FRAME_WIDTH, last.displayWidth), 0.7) };
}

function sheet(width: number, quality: number): Promise<Blob> {
  const { c, x } = canvas(width, (width * last!.displayHeight) / last!.displayWidth);
  x.drawImage(last!, 0, 0, c.width, c.height);
  return c.convertToBlob({ type: "image/jpeg", quality });
}

async function strip(from: number, to: number, count: number) {
  const pick: typeof small = [];
  for (let i = 0; i < count; i++) {
    const t = from + ((to - from) * i) / Math.max(1, count - 1);
    let best: (typeof small)[number] | null = null;
    for (const s of small) if (s.at <= t + SMALL_EVERY_MS / 2) best = s;
    if (best && best.at >= from - 1500 && pick[pick.length - 1] !== best) pick.push(best);
  }
  if (pick.length < 3) return null; // the screen stood still: the picture of now says it all
  const w = pick[0].img.width, h = pick[0].img.height, gap = 4;
  const cols = pick.length > 9 ? 4 : 3, rows = Math.ceil(pick.length / cols);
  const { c, x } = canvas(cols * (w + gap) - gap, rows * (h + gap) - gap);
  x.font = "bold 17px sans-serif";
  pick.forEach((s, i) => {
    const left = (i % cols) * (w + gap), top = Math.floor(i / cols) * (h + gap);
    x.drawImage(s.img, left, top, w, h);
    x.fillStyle = "rgba(0,0,0,.65)"; x.fillRect(left, top, 58, 23);
    x.fillStyle = "#fff"; x.fillText(`${((s.at - to) / 1000).toFixed(1)}s`, left + 5, top + 17);
  });
  return { blob: await c.convertToBlob({ type: "image/jpeg", quality: 0.6 }), from: pick[0].at, to: pick[pick.length - 1].at, count: pick.length };
}

ctx.onmessage = async ({ data: d }) => {
  let out: unknown = null;
  try {
    if (d.k === "start" && d.readable) { void run(d.readable); return; }
    if (d.k === "kept") { if (waiting?.id === d.id) prev = waiting.thumb; return; }
    if (d.k === "ready") out = !!last;
    if (d.k === "look") out = await look(d.id);
    if (d.k === "now") out = last ? await sheet(Math.min(NOW_WIDTH, last.displayWidth), 0.72) : null;
    if (d.k === "strip") out = await strip(d.from!, d.to!, d.count!);
  } catch { out = null; }
  ctx.postMessage({ id: d.id, out });
};
