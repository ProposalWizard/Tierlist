/**
 * THE TALK SCREEN'S SUMS (TalkUI.tsx): how long a line stays up, how a long line is cut into short
 * ones, and where the speech bubble goes. Pure: no React, no page. Test: tests/star/talkText.mts.
 */

/** Seconds a piece of a line stays up before the next thing comes: a beat to find it, then 0.28 s a word
 *  (about 210 words a minute: a slow reader keeps up). A tap goes on sooner. Never under 1.2 s. */
export const READ = { find: 0.35, word: 0.28, least: 1.2 } as const;
export const countWords = (s: string): number => (s.trim() ? s.trim().split(/\s+/).length : 0);
export const readSeconds = (s: string): number => Math.max(READ.least, READ.find + READ.word * countWords(s));

/** A bubble or a subtitle already says it is speech: one pair of quotes round the whole line comes off. */
export function bare(s: string): string {
  const t = s.trim();
  const m = /^["“](.*)["”]$/.exec(t);
  return m && !/["“”]/.test(m[1]) ? m[1].trim() : t;
}

/** How many lines these word widths take in a box this wide. */
export function wrapLines(words: number[], space: number, width: number): number {
  let n = words.length ? 1 : 0, x = 0;
  for (const w of words) {
    if (x > 0 && x + space + w > width) { n++; x = w; } else x += (x > 0 ? space : 0) + w;
  }
  return n;
}

/** The narrowest box that keeps the same number of lines (so a bubble hugs its words), at least `minLines` when it can. */
export function tightWidth(words: number[], space: number, max: number, minLines = 1): { width: number; lines: number } {
  const longest = words.reduce((a, b) => Math.max(a, b), 0);
  let lines = wrapLines(words, space, max);
  if (lines < minLines && words.length >= minLines * 2) lines = minLines;
  let lo = longest, hi = max;
  if (wrapLines(words, space, hi) > lines) return { width: max, lines: wrapLines(words, space, max) };
  for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (wrapLines(words, space, m) <= lines) hi = m; else lo = m; }
  return { width: Math.ceil(hi), lines };
}

/**
 * A line too long to read at a glance, cut into pieces of at most `max` lines (`lines` counts them): at the end of a
 * sentence if it can, else at a comma, else between words; as few pieces as possible, and never a stray word alone.
 */
export function splitPages(text: string, lines: (s: string) => number, max: number): string[] {
  const t = text.trim();
  if (!t) return [];
  if (lines(t) <= max) return [t];
  const ws = t.split(/\s+/), n = ws.length;
  const breakCost = (i: number) => (i >= n - 1 ? 0 : /[.!?…]["'”’)]*$/.test(ws[i]) ? 0 : /[,;:–—]["'”’)]*$/.test(ws[i]) ? 7 : 20);
  const best = new Array<number>(n + 1).fill(Infinity), from = new Array<number>(n + 1).fill(0);
  best[0] = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = i - 1; j >= 0; j--) {
      const fits = lines(ws.slice(j, i).join(" ")) <= max;
      if (!fits && i - j > 1) break;
      const len = i - j;
      const c = best[j] + 10 + breakCost(i - 1) + (len < 4 && n > 6 ? 9 : 0);
      if (c < best[i]) { best[i] = c; from[i] = j; }
    }
  }
  const out: string[] = [];
  for (let i = n; i > 0; i = from[i]) out.unshift(ws.slice(from[i], i).join(" "));
  return out;
}

/** A colour for a speaker's name: the same person always the same one. You are always the green one. */
export const YOU_COLOUR = "#86efac";
const NAME_COLOURS = ["#ffd166", "#7dd3fc", "#fda4af", "#c4b5fd", "#fdba74", "#5eead4", "#f9a8d4", "#bef264"];
export function nameColour(who: string, you?: boolean): string {
  if (you) return YOU_COLOUR;
  let h = 2166136261;
  for (let i = 0; i < who.length; i++) { h ^= who.charCodeAt(i); h = Math.imul(h, 16777619); }
  return NAME_COLOURS[(h >>> 0) % NAME_COLOURS.length];
}

// ── Where the bubble goes ────────────────────────────────────────────────

/** A head on the stage: its middle and radius, CSS px. `others`: other faces the words must not cover. */
export interface HeadOnStage { x: number; y: number; r: number; others?: { x: number; y: number; r: number }[] }
export interface Box { x: number; y: number; w: number; h: number }
export type BubbleSide = "above" | "right" | "left" | "below";
export interface BubblePlace { x: number; y: number; side: BubbleSide; tip: { x: number; y: number }; clear: boolean }

/** How far the words keep off a face: its radius and a little. */
export const FACE_CLEAR = { k: 1.1, px: 5 } as const;
/** The gap the tail crosses. */
export const TAIL = 15;

const circleOver = (b: Box, c: { x: number; y: number; r: number }): number => {
  const nx = Math.max(b.x, Math.min(b.x + b.w, c.x)), ny = Math.max(b.y, Math.min(b.y + b.h, c.y));
  return Math.max(0, c.r * FACE_CLEAR.k + FACE_CLEAR.px - Math.hypot(nx - c.x, ny - c.y));
};

/** The bubble's place: above his head if there is room, else beside it, else under his chin; inside `area`, over no
 *  face. `prev` is where it was (it only changes side when it has to). */
export function placeBubble(o: { w: number; h: number; head: HeadOnStage; area: Box; prev?: BubbleSide | null }): BubblePlace {
  const { w, h, head, area } = o;
  const R = head.r * FACE_CLEAR.k + FACE_CLEAR.px;
  const faces = [head, ...(head.others ?? [])];
  const cx = (x: number) => Math.max(area.x, Math.min(area.x + area.w - w, x));
  const cy = (y: number) => Math.max(area.y, Math.min(area.y + area.h - h, y));
  const mouthY = head.y + head.r * 0.42;
  const mk = (x: number, y: number, side: BubbleSide) => ({ x: cx(x), y: cy(y), side });
  const c = [
    mk(head.x - w / 2, head.y - R - TAIL - h, "above"),
    mk(head.x - w * 0.22, head.y - R - TAIL - h, "above"),
    mk(head.x - w * 0.78, head.y - R - TAIL - h, "above"),
    mk(head.x + R + TAIL, mouthY - h * 0.6, "right"),
    mk(head.x - R - TAIL - w, mouthY - h * 0.6, "left"),
    mk(head.x - w / 2, head.y + R + TAIL, "below"),
    mk(head.x - w * 0.2, head.y + R + TAIL, "below"),
    mk(head.x - w * 0.8, head.y + R + TAIL, "below"),
  ];
  const over = (p: { x: number; y: number }) => faces.reduce((s, f) => s + circleOver({ x: p.x, y: p.y, w, h }, f), 0);
  let best = c[0], bc = Infinity;
  c.forEach((p, i) => {
    const cost = over(p) * 50 + i * 1.2 - (o.prev && p.side === o.prev ? 9 : 0);
    if (cost < bc - 1e-6) { bc = cost; best = p; }
  });
  // nowhere clear: the emptiest place on a grid
  if (over(best) > 0.5) {
    for (let y = area.y; y <= area.y + area.h - h + 0.5; y += 14) for (let x = area.x; x <= area.x + area.w - w + 0.5; x += 14) {
      const cost = over({ x, y }) * 50 + Math.hypot(x + w / 2 - head.x, y + h / 2 - head.y) * 0.05;
      if (cost < bc) { bc = cost; best = { x, y, side: y + h / 2 < head.y - head.r * 0.4 ? "above" : y > head.y ? "below" : x > head.x ? "right" : "left" }; }
    }
  }
  // the tail: from the edge nearest him, towards his mouth, stopping short of his face
  const bx = Math.max(best.x + 22, Math.min(best.x + w - 22, head.x)), by = Math.max(best.y, Math.min(best.y + h, mouthY));
  const dx = bx - head.x, dy = (best.side === "above" ? best.y + h : best.side === "below" ? best.y : by) - head.y, L = Math.hypot(dx, dy) || 1;
  const tr = Math.min(L - 4, head.r * 1.12 + 3);
  return { ...best, tip: { x: head.x + (dx / L) * tr, y: head.y + (dy / L) * tr }, clear: over(best) <= 0.5 };
}

/** The bubble's outline, tail and all, in its own box: one path, so the line runs round both. */
export function bubblePath(w: number, h: number, side: BubbleSide, tip: { x: number; y: number }, r = 17, half = 9): string {
  const rr = Math.min(r, h / 2, w / 2);
  const f = (n: number) => Math.round(n * 10) / 10;
  const alongX = (x: number) => Math.max(rr + half, Math.min(w - rr - half, x));
  const alongY = (y: number) => Math.max(Math.min(rr + half, h / 2), Math.min(Math.max(h - rr - half, h / 2), y));
  const hy = Math.min(half, Math.max(3, h / 2 - rr));
  const tx = f(tip.x), ty = f(tip.y);
  const top = side === "below" ? `L${f(alongX(tip.x) - half)} 0Q${f(alongX(tip.x) - half * 0.2)} ${f(ty * 0.5)} ${tx} ${ty}Q${f(alongX(tip.x) + half * 0.75)} ${f(ty * 0.35)} ${f(alongX(tip.x) + half)} 0` : "";
  const right = side === "left" ? `L${w} ${f(alongY(tip.y) - hy)}Q${f(w + (tip.x - w) * 0.45)} ${f(alongY(tip.y) - hy * 0.3)} ${tx} ${ty}Q${f(w + (tip.x - w) * 0.3)} ${f(alongY(tip.y) + hy * 0.75)} ${w} ${f(alongY(tip.y) + hy)}` : "";
  const bottom = side === "above" ? `L${f(alongX(tip.x) + half)} ${h}Q${f(alongX(tip.x) + half * 0.75)} ${f(h + (tip.y - h) * 0.35)} ${tx} ${ty}Q${f(alongX(tip.x) - half * 0.2)} ${f(h + (tip.y - h) * 0.5)} ${f(alongX(tip.x) - half)} ${h}` : "";
  const left = side === "right" ? `L0 ${f(alongY(tip.y) + hy)}Q${f(tip.x * 0.3)} ${f(alongY(tip.y) + hy * 0.75)} ${tx} ${ty}Q${f(tip.x * 0.45)} ${f(alongY(tip.y) - hy * 0.3)} 0 ${f(alongY(tip.y) - hy)}` : "";
  return `M${rr} 0${top}L${w - rr} 0Q${w} 0 ${w} ${rr}${right}L${w} ${h - rr}Q${w} ${h} ${w - rr} ${h}${bottom}L${rr} ${h}Q0 ${h} 0 ${h - rr}${left}L0 ${rr}Q0 0 ${rr} 0Z`;
}
