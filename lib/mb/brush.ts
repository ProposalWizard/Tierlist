/** lib/mb/brush.ts — a tiny square-pixel paintbox: everything in the pixel looks is drawn with this, by hand, in code. */
import type { Pack } from "./packs";
export type Tone = [light: string, mid: string, dark: string];
const N = (h: string) => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255] as const; }, X = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const blend = (a: string, b: string, k: number) => { const p = N(a), q = N(b); return X(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); };
/** Light leans warm, shade leans violet: that is what keeps little pictures from looking muddy. */
export const tone = (h: string, k = 1): Tone => [blend(h, "#fff4c0", 0.42 * k), h, blend(h, "#3a1c62", 0.38 * k)];
let pack: Pack | null = null; const memo = new Map<string, string>();
export const dip = (p: Pack) => { if (pack !== p) { pack = p; memo.clear(); } };
/** A colour as the chosen look shows it. */
export const ink = (h: string) => { let c = memo.get(h); if (!c) { const [r, g, b] = N(h); c = X(...pack!.paint(r, g, b)); memo.set(h, c); } return c; };
export const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

export class Brush {
  d: (string | undefined)[]; constructor(readonly w: number, readonly h: number) { this.d = new Array(w * h); }
  px(x: number, y: number, c?: string) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  at(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : undefined; }
  box(x: number, y: number, w: number, h: number, c?: string) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); return this; }
  /** A filled oval; with a tone it is a ball lit from the top left. */
  oval(cx: number, cy: number, rx: number, ry: number, c: string | Tone, only?: (x: number, y: number) => boolean) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry; if (a * a + b * b > 1 || (only && !only(x, y))) continue; if (typeof c === "string") { this.px(x, y, c); continue; } const l = -a * 0.5 - b * 0.85; this.px(x, y, l > 0.42 ? c[0] : l > -0.38 ? c[1] : c[2]); }
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string, t = 1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (t === 1) this.px(x, y, c); else this.box(Math.round(x - t / 2), Math.round(y - t / 2), t, t, c); } return this; }
  /** Rows of letters, each letter a colour. */
  rows(x: number, y: number, l: string[], k: Record<string, string>) { l.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (k[r[i]]) this.px(x + i, y + j, k[r[i]]); }); return this; }
  /** Closes the drawing with a line all the way round. */
  edge(c?: string) { const o = this.d.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!o[y * this.w + x]) { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => (x + i >= 0 && x + i < this.w && y + j >= 0 && y + j < this.h ? o[(y + j) * this.w + x + i] : undefined)).find(Boolean); if (n) this.d[y * this.w + x] = c ?? "!" + n; } return this; }
  /** To a picture, in the colours of the look. */
  done(line = true) {
    const p = pack!; if (line) this.edge(p.glow ? undefined : p.edge); const c = canvas(this.w, this.h), g = c.getContext("2d")!, im = g.createImageData(this.w, this.h);
    this.d.forEach((v, i) => { if (!v) return; let r: number, gg: number, b: number; if (v[0] === "!") { [r, gg, b] = N(v.slice(1)); const m = Math.max(r, gg, b, 1), k = 255 / m; r *= k; gg *= k; b *= k; const l = (r + gg + b) / 3; r += (l - r) * 0.1; gg += (l - gg) * 0.1; b += (l - b) * 0.1; } else if (v === p.edge) [r, gg, b] = N(v); else [r, gg, b] = N(ink(v)); im.data.set([r, gg, b, 255], i * 4); });
    g.putImageData(im, 0, 0); return c;
  }
}
