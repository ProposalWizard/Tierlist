/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * A very small 2D canvas for the quick look (peek.mjs): enough of the browser's one to see what a painted texture
 * looks like without a browser. Shapes, gradients, strokes, pictures inside pictures. Words come out as bars.
 */
type M = [number, number, number, number, number, number];
const mul = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
type C4 = [number, number, number, number];
const NAMED: Record<string, string> = { black: "#000000", white: "#ffffff", red: "#ff0000", transparent: "rgba(0,0,0,0)" };
const memo = new Map<string, C4>();
export function colour(s: string): C4 {
  let c = memo.get(s); if (c) return c;
  let t = (NAMED[s] ?? s).trim(); c = [0, 0, 0, 1];
  if (t[0] === "#") { if (t.length < 7) t = "#" + t.slice(1).split("").map((x) => x + x).join(""); c = [parseInt(t.slice(1, 3), 16), parseInt(t.slice(3, 5), 16), parseInt(t.slice(5, 7), 16), t.length > 7 ? parseInt(t.slice(7, 9), 16) / 255 : 1]; }
  else { const n = t.match(/-?[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1]; if (t.startsWith("hsl")) { const [h, sat, l] = [n[0] / 360, n[1] / 100, n[2] / 100], a = sat * Math.min(l, 1 - l), f = (k: number) => { const q = (k + h * 12) % 12; return 255 * (l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1))); }; c = [f(0), f(8), f(4), n[3] ?? 1]; } else c = [n[0], n[1], n[2], n[3] ?? 1]; }
  if (c.some((x) => !Number.isFinite(x))) c = [0, 0, 0, 1];
  memo.set(s, c); return c;
}
class Grad {
  stops: [number, C4][] = [];
  constructor(readonly kind: "l" | "r", readonly p: number[]) {}
  addColorStop(k: number, c: string) { this.stops.push([k, colour(c)]); this.stops.sort((a, b) => a[0] - b[0]); }
  at(x: number, y: number): C4 {
    const p = this.p; let k = 0;
    if (this.kind === "l") { const dx = p[2] - p[0], dy = p[3] - p[1]; k = ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1); } else k = (Math.hypot(x - p[3], y - p[4]) - p[2]) / (p[5] - p[2] || 1);
    const s = this.stops; if (!s.length) return [0, 0, 0, 0]; if (k <= s[0][0]) return s[0][1]; if (k >= s[s.length - 1][0]) return s[s.length - 1][1];
    let i = 0; while (i < s.length - 2 && k > s[i + 1][0]) i++;
    const [a, ca] = s[i], [b, cb] = s[i + 1], t = (k - a) / (b - a || 1);
    return [0, 1, 2, 3].map((j) => ca[j] + (cb[j] - ca[j]) * t) as C4;
  }
}
const inv = (m: M): M => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };

export class MiniCanvas {
  data: Uint8ClampedArray; ctx: any;
  private w0: number; private h0: number;
  style: any = {};
  constructor(w = 300, h = 150) { this.w0 = w; this.h0 = h; this.data = new Uint8ClampedArray(w * h * 4); }
  get width() { return this.w0; } set width(v: number) { this.w0 = v; this.data = new Uint8ClampedArray(this.w0 * this.h0 * 4); }
  get height() { return this.h0; } set height(v: number) { this.h0 = v; this.data = new Uint8ClampedArray(this.w0 * this.h0 * 4); }
  addEventListener() { /* nothing */ }
  getContext() { return (this.ctx ??= new Ctx2(this)); }
}

/** A path given as text (M L H V Q C Z, big letters or small). */
export class MiniPath { constructor(readonly d = "") {} }
class Ctx2 {
  private along(p: MiniPath) {
    const saved = this.subs; this.subs = []; let x = 0, y = 0;
    for (const m of Array.from(p.d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g))) {
      const up = m[1].toUpperCase(), rel = m[1] !== up, n = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number), size = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0 }[up] ?? 2;
      if (up === "Z") { this.closePath(); continue; }
      for (let i = 0; i + size <= n.length; i += size) { const a = n.slice(i, i + size).map((v, j) => (rel ? v + (up === "V" ? y : up === "H" ? x : j % 2 ? y : x) : v)); if (up === "M") { if (i) this.lineTo(a[0], a[1]); else this.moveTo(a[0], a[1]); [x, y] = a; } else if (up === "L") { this.lineTo(a[0], a[1]); [x, y] = a; } else if (up === "H") { x = a[0]; this.lineTo(x, y); } else if (up === "V") { y = a[0]; this.lineTo(x, y); } else if (up === "Q") { this.quadraticCurveTo(a[0], a[1], a[2], a[3]); x = a[2]; y = a[3]; } else if (up === "C") { this.bezierCurveTo(a[0], a[1], a[2], a[3], a[4], a[5]); x = a[4]; y = a[5]; } }
    }
    const got = this.subs; this.subs = saved; return got;
  }
  fillStyle: any = "#000"; strokeStyle: any = "#000"; lineWidth = 1; globalAlpha = 1; font = "10px sans"; textAlign = "left"; textBaseline = "alphabetic"; lineCap = "butt"; lineJoin = "miter"; globalCompositeOperation = "source-over"; filter = "none"; shadowBlur = 0; shadowColor = ""; letterSpacing = "0px"; imageSmoothingEnabled = true; miterLimit = 10; shadowOffsetX = 0; shadowOffsetY = 0; lineDashOffset = 0;
  private m: M = [1, 0, 0, 1, 0, 0]; private stack: any[] = []; private subs: [number, number][][] = []; private clipTo: { x0: number; y0: number; x1: number; y1: number };
  constructor(readonly canvas: MiniCanvas) { this.clipTo = { x0: 0, y0: 0, x1: canvas.width, y1: canvas.height }; }
  save() { this.stack.push({ m: this.m, c: { ...this.clipTo }, f: this.fillStyle, s: this.strokeStyle, w: this.lineWidth, a: this.globalAlpha, t: this.font, al: this.textAlign, tb: this.textBaseline, g: this.globalCompositeOperation }); }
  restore() { const s = this.stack.pop(); if (!s) return; this.m = s.m; this.clipTo = s.c; this.fillStyle = s.f; this.strokeStyle = s.s; this.lineWidth = s.w; this.globalAlpha = s.a; this.font = s.t; this.textAlign = s.al; this.textBaseline = s.tb; this.globalCompositeOperation = s.g; }
  translate(x: number, y: number) { this.m = mul(this.m, [1, 0, 0, 1, x, y]); } scale(x: number, y: number) { this.m = mul(this.m, [x, 0, 0, y, 0, 0]); }
  rotate(a: number) { const c = Math.cos(a), s = Math.sin(a); this.m = mul(this.m, [c, s, -s, c, 0, 0]); } transform(...a: M) { this.m = mul(this.m, a); }
  setTransform(...a: any[]) { this.m = typeof a[0] === "object" ? [a[0].a, a[0].b, a[0].c, a[0].d, a[0].e, a[0].f] : (a as M); } resetTransform() { this.m = [1, 0, 0, 1, 0, 0]; } getTransform() { const [a, b, c, d, e, f] = this.m; return { a, b, c, d, e, f }; }
  setLineDash() { /* solid */ } getLineDash() { return []; }
  private pt(x: number, y: number): [number, number] { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  private last: [number, number] = [0, 0];
  beginPath() { this.subs = []; } moveTo(x: number, y: number) { this.subs.push([this.pt(x, y)]); this.last = [x, y]; }
  lineTo(x: number, y: number) { if (!this.subs.length) this.moveTo(x, y); else this.subs[this.subs.length - 1].push(this.pt(x, y)); this.last = [x, y]; }
  closePath() { const s = this.subs[this.subs.length - 1]; if (s?.length) { s.push(s[0]); this.subs.push([s[0]]); } }
  rect(x: number, y: number, w: number, h: number) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  roundRect(x: number, y: number, w: number, h: number) { this.rect(x, y, w, h); }
  quadraticCurveTo(a: number, b: number, x: number, y: number) { const [x0, y0] = this.last; for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t; this.lineTo(u * u * x0 + 2 * u * t * a + t * t * x, u * u * y0 + 2 * u * t * b + t * t * y); } }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { const [x0, y0] = this.last; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; this.lineTo(u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * x, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y); } }
  ellipse(cx: number, cy: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw = false) { if (ccw && a1 > a0) a1 -= Math.PI * 2; if (!ccw && a1 < a0) a1 += Math.PI * 2; const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * 4)), c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry, X = cx + x * c - y * s, Y = cy + x * s + y * c; if (i === 0 && !this.subs.length) this.moveTo(X, Y); else this.lineTo(X, Y); } }
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw = false) { this.ellipse(x, y, r, r, 0, a0, a1, ccw); }
  arcTo(_a: number, _b: number, x: number, y: number) { this.lineTo(x, y); }
  clip() { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const s of this.subs) for (const [x, y] of s) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } const c = this.clipTo; if (x1 > x0) this.clipTo = { x0: Math.max(c.x0, x0), y0: Math.max(c.y0, y0), x1: Math.min(c.x1, x1), y1: Math.min(c.y1, y1) }; }
  createLinearGradient(...p: number[]) { return new Grad("l", p); } createRadialGradient(...p: number[]) { return new Grad("r", p); }
  createPattern() { return "#888"; }
  private put(i: number, c: C4, k: number) {
    const d = this.canvas.data, a = c[3] * k * this.globalAlpha; if (a <= 0) return; const op = this.globalCompositeOperation;
    if (op === "destination-out") { d[i + 3] *= 1 - a; return; }
    if (op === "multiply") { for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - a) + ((d[i + j] * c[j]) / 255) * a; return; }
    const b = d[i + 3] / 255, o = a + b * (1 - a); for (let j = 0; j < 3; j++) d[i + j] = (c[j] * a + d[i + j] * b * (1 - a)) / (o || 1); d[i + 3] = o * 255;
  }
  private paintAt(st: any, im: M | null, x: number, y: number): C4 { if (typeof st === "string") return colour(st); if (st instanceof Grad) return st.at(im![0] * x + im![2] * y + im![4], im![1] * x + im![3] * y + im![5]); return [128, 128, 128, 1]; }
  private scan(polys: [number, number][][], st: any, rule: "nonzero" | "evenodd" = "nonzero") {
    const W = this.canvas.width, c = this.clipTo; let y0 = Infinity, y1 = -Infinity; for (const p of polys) for (const q of p) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const im = typeof st === "string" ? null : inv(this.m), flat = typeof st === "string" ? colour(st) : null;
    for (let y = Math.max(0, Math.floor(Math.max(y0, c.y0))); y < Math.min(this.canvas.height, Math.ceil(Math.min(y1, c.y1))); y++) {
      const Y = y + 0.5, xs: [number, number][] = [];
      for (const p of polys) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[1] <= Y) !== (b[1] <= Y)) xs.push([a[0] + ((Y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), a[1] < b[1] ? 1 : -1]); }
      xs.sort((a, b) => a[0] - b[0]); let w = 0;
      for (let i = 0; i < xs.length - 1; i++) { w += xs[i][1]; if (rule === "nonzero" ? w === 0 : i % 2 === 1) continue; const a = Math.max(xs[i][0], c.x0, 0), b = Math.min(xs[i + 1][0], c.x1, W); for (let x = Math.floor(a); x < Math.ceil(b); x++) { const cov = Math.min(x + 1, b) - Math.max(x, a); if (cov > 0) this.put((y * W + x) * 4, flat ?? this.paintAt(st, im, x + 0.5, y + 0.5), Math.min(1, cov)); } }
    }
  }
  fill(rule?: any) { const subs = rule instanceof MiniPath ? this.along(rule) : this.subs; this.scan(subs.filter((s) => s.length > 2), this.fillStyle, rule === "evenodd" ? "evenodd" : "nonzero"); }
  private wide(s: [number, number][]) { const k = Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])), w = Math.max(0.35, (this.lineWidth * k) / 2); for (let i = 0; i < s.length - 1; i++) { const [a, b] = [s[i], s[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue; const e = this.lineCap === "butt" ? 0 : w * 0.8, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, nx = -dy * w, ny = dx * w; this.scan([[[a[0] - dx * e + nx, a[1] - dy * e + ny], [b[0] + dx * e + nx, b[1] + dy * e + ny], [b[0] + dx * e - nx, b[1] + dy * e - ny], [a[0] - dx * e - nx, a[1] - dy * e - ny]]], this.strokeStyle); } }
  stroke(p?: MiniPath) { for (const s of p ? this.along(p) : this.subs) this.wide(s); }
  fillRect(x: number, y: number, w: number, h: number) { this.scan([[this.pt(x, y), this.pt(x + w, y), this.pt(x + w, y + h), this.pt(x, y + h)]], this.fillStyle); }
  strokeRect(x: number, y: number, w: number, h: number) { this.wide([this.pt(x, y), this.pt(x + w, y), this.pt(x + w, y + h), this.pt(x, y + h), this.pt(x, y)]); }
  clearRect(x: number, y: number, w: number, h: number) { const [a, b] = this.pt(x, y), [c, d] = this.pt(x + w, y + h), W = this.canvas.width; for (let Y = Math.max(0, Math.floor(b)); Y < Math.min(this.canvas.height, d); Y++) this.canvas.data.fill(0, (Y * W + Math.max(0, Math.floor(a))) * 4, (Y * W + Math.min(W, Math.ceil(c))) * 4); }
  private size() { return Number(/([\d.]+)px/.exec(this.font)?.[1] ?? 10); }
  measureText(s: string) { const z = this.size(), wide = /Black|900|bold|800|700/.test(this.font) ? 0.62 : 0.52; return { width: s.length * z * wide, actualBoundingBoxAscent: z * 0.72, actualBoundingBoxDescent: z * 0.2 }; }
  fillText(s: string, x: number, y: number) { const z = this.size(), w = this.measureText(s).width, x0 = this.textAlign === "center" ? x - w / 2 : this.textAlign === "right" || this.textAlign === "end" ? x - w : x, y0 = this.textBaseline === "middle" ? y + z * 0.33 : this.textBaseline === "top" ? y + z * 0.75 : y, cw = w / Math.max(1, s.length); for (let i = 0; i < s.length; i++) if (s[i] !== " ") { const up = /[A-Z0-9£]/.test(s[i]) ? 0.7 : 0.5; this.fillRect(x0 + i * cw + cw * 0.1, y0 - z * up, cw * 0.22, z * up); this.fillRect(x0 + i * cw + cw * 0.1, y0 - z * up, cw * 0.7, z * 0.13); this.fillRect(x0 + i * cw + cw * 0.58, y0 - z * up * 0.6, cw * 0.2, z * up * 0.6); } }
  strokeText() { /* bars are enough */ }
  createImageData(w: number, h: number) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  getImageData(x: number, y: number, w: number, h: number) { const o = this.createImageData(w, h), W = this.canvas.width; for (let j = 0; j < h; j++) o.data.set(this.canvas.data.subarray(((y + j) * W + x) * 4, ((y + j) * W + x + w) * 4), j * w * 4); return o; }
  putImageData(im: any, x: number, y: number) { const W = this.canvas.width; for (let j = 0; j < im.height; j++) if (y + j >= 0 && y + j < this.canvas.height) this.canvas.data.set(im.data.subarray(j * im.width * 4, (j * im.width + Math.min(im.width, W - x)) * 4), ((y + j) * W + x) * 4); }
  drawImage(im: any, ...a: number[]) {
    const src = im as MiniCanvas; if (!src?.data) return; const [sx, sy, sw, sh, dx, dy, dw, dh] = a.length === 8 ? a : a.length === 4 ? [0, 0, src.width, src.height, ...a] : [0, 0, src.width, src.height, a[0], a[1], src.width, src.height];
    const cs = [this.pt(dx, dy), this.pt(dx + dw, dy), this.pt(dx + dw, dy + dh), this.pt(dx, dy + dh)], im2 = inv(this.m), W = this.canvas.width, c = this.clipTo;
    const x0 = Math.max(c.x0, Math.min(...cs.map((p) => p[0]))), x1 = Math.min(c.x1, Math.max(...cs.map((p) => p[0]))), y0 = Math.max(c.y0, Math.min(...cs.map((p) => p[1]))), y1 = Math.min(c.y1, Math.max(...cs.map((p) => p[1])));
    for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) { const X = x + 0.5, Y = y + 0.5, u = (im2[0] * X + im2[2] * Y + im2[4] - dx) / dw, v = (im2[1] * X + im2[3] * Y + im2[5] - dy) / dh; if (u < 0 || v < 0 || u >= 1 || v >= 1) continue; const i = (Math.floor(sy + v * sh) * src.width + Math.floor(sx + u * sw)) * 4; if (x >= 0 && y >= 0 && x < W && y < this.canvas.height) this.put((y * W + x) * 4, [src.data[i], src.data[i + 1], src.data[i + 2], src.data[i + 3] / 255], 1); }
  }
}
