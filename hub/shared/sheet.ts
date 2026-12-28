/**
 * A contact sheet: frames all through a video on one picture, each with its time, so any Claude can look at a video without playing it.
 * Never more than 1,000 wide, because a chat pays for every bit of a picture it looks at, and never heavier than SHEET_MOST: the Claude app takes about
 * 150,000 letters in one answer, and a picture grows by a third when it is written as letters. A busy one is saved a little coarser instead. The site makes one after an upload, and so does
 * the command line (cli/hub.mjs has the same numbers; a test holds them together).
 */
export interface Sheet { width: number; height: number; cols: number; rows: number; /** One frame. */ w: number; h: number; /** The moment of each frame, in seconds. */ times: number[]; /** Its left top corner. */ at: { x: number; y: number }[] }
export const SHEET_WIDE = 1000, SHEET_GAP = 6, SHEET_MOST = 105_000;
function grid(n: number, cols: number, ratio: number): Omit<Sheet, "times"> {
  const rows = Math.ceil(n / cols), w = Math.floor((SHEET_WIDE - SHEET_GAP * (cols + 1)) / cols), h = Math.max(1, Math.round(w / ratio));
  return { width: cols * (w + SHEET_GAP) + SHEET_GAP, height: rows * (h + SHEET_GAP) + SHEET_GAP, cols, rows, w, h, at: Array.from({ length: n }, (_, i) => ({ x: SHEET_GAP + (i % cols) * (w + SHEET_GAP), y: SHEET_GAP + Math.floor(i / cols) * (h + SHEET_GAP) })) };
}
/** 12 to 30 frames, evenly spread. */
export function sheetOf(seconds: number, width: number, height: number): Sheet {
  const tall = height >= width, n = seconds <= 12 ? 12 : seconds <= 60 ? 20 : seconds <= 300 ? 24 : tall ? 30 : 28, cols = tall ? (n > 20 ? 6 : n > 12 ? 5 : 4) : 4;
  return { ...grid(n, cols, width / height), times: Array.from({ length: n }, (_, i) => (seconds * (i + 0.5)) / n) };
}
/** The pictures of a static, small and side by side. `width` and `height` are those of the first one. */
export function stillsOf(n: number, width: number, height: number): Sheet { const g = grid(n, n < 2 ? 1 : n <= 4 ? 2 : n <= 12 ? 3 : n <= 20 ? 4 : 5, Math.max(0.5, width / height)); return { ...g, times: [] }; }
