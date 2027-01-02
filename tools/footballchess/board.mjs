// Cuts the stone: board.webp (the pitch, two green marbles with the lines let in), stone.webp (the park table) and wood.webp (the grain in the men).
//   node tools/footballchess/board.mjs --tools=<folder with sharp> --wood=<Poly Haven fine_grained_wood Diffuse.jpg>
import path from "node:path"; import { createRequire } from "node:module";
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, ROOT = new URL("../../", import.meta.url).pathname, sharp = createRequire(path.join(path.resolve(arg("tools", ROOT)), "noop.js"))("sharp"), OUT = path.join(ROOT, "public/footballchess");
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s, w = 0) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v), m = (a) => (w ? ((a % w) + w) % w : a), h = (a, b) => hash(m(a), m(b), s); return (h(X, Y) * (1 - f) + h(X + 1, Y) * f) * (1 - g) + (h(X, Y + 1) * (1 - f) + h(X + 1, Y + 1) * f) * g; };
const fbm = (x, y, s, o = 5, w = 0) => { let a = 0, k = 0.5, t = 0; for (let i = 0; i < o; i++) { a += k * noise(x, y, s + i, w); t += k; k *= 0.5; x *= 2; y *= 2; w *= 2; } return a / t; };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (v) => Math.max(0, Math.min(1, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** polished marble: cloudy, with bright veins running one way */
const marble = (x, y, s, lo, hi, vein) => { const a = fbm(x * 1.1, y * 1.1, s) * 2 - 1, b = fbm(x * 1.1 + 7, y * 1.1 + 3, s + 40) * 2 - 1, n = fbm(x * 1.6 + a * 1.4, y * 1.6 + b * 1.4, s + 80, 6), v = 1 - Math.abs(fbm(x * 0.9 + a * 0.9 + 20, y * 1.4 + b * 0.9, s + 120, 5) * 2 - 1), v2 = 1 - Math.abs(fbm(x * 2.1 + b, y * 2.4 + a, s + 160, 4) * 2 - 1); return mix(mix(lo, hi, step(0.3, 0.72, n)), vein, clamp(step(0.955, 1, v) * 0.5 + step(0.97, 1, v2) * 0.2)); };
// the pitch: 7 by 9 squares, a border of .32, and a bench 1.2 deep at each end
const K = 140, BX = 0.32, BY = 1.2, WW = 7 + 2 * BX, HH = 9 + 2 * BY, w = Math.round(WW * K), h = Math.round(HH * K), px = Buffer.alloc(w * h * 3);
const LIGHT = [hex("#5f9468"), hex("#7fae7c"), hex("#b4d2a6")], DARK = [hex("#1d4f39"), hex("#2c6a4b"), hex("#6fa488")], EDGE = [hex("#15291f"), hex("#24412f"), hex("#5f8069")], LINE = hex("#f3ecd8"), BRASS = hex("#c79a4b");
const seg = (x, y, a, b, c, d) => { const ex = c - a, ey = d - b, t = clamp(((x - a) * ex + (y - b) * ey) / (ex * ex + ey * ey)); return Math.hypot(x - a - ex * t, y - b - ey * t); }, box = (x, y, a, b, c, d) => Math.min(seg(x, y, a, b, c, b), seg(x, y, c, b, c, d), seg(x, y, c, d, a, d), seg(x, y, a, d, a, b));
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
  const x = i / K - BX, y = j / K - BY; let c; const on = x >= 0 && x < 7 && y >= 0 && y < 9;
  if (on) { const q = Math.floor(x), r = Math.floor(y), s = q * 31 + r * 57, u = x - q, v = y - r, a = hash(q, r, 9) * 6.28, X = Math.cos(a) * (u - 0.5) - Math.sin(a) * (v - 0.5), Y = Math.sin(a) * (u - 0.5) + Math.cos(a) * (v - 0.5), P = (q + r) % 2 ? LIGHT : DARK; c = marble(X + q * 3, Y + r * 3, s, ...P); const k = 0.95 + hash(q, r, 3) * 0.1; c = c.map((t) => t * k); const e = Math.min(u, v, 1 - u, 1 - v); if (e < 0.011) c = mix(c, hex("#10231a"), 0.62); else if (Math.min(u, v) < 0.022) c = mix(c, [255, 255, 255], 0.13); }
  else { c = marble(x * 0.8, y * 0.8, 500, ...EDGE); const b = Math.max(-x, x - 7, -y, y - 9); if (b > 0.055 && b < 0.095) c = mix(BRASS, hex("#7c5a24"), fbm(x * 9, y * 9, 700, 3) * 0.6); }
  const l = Math.min(box(x, y, 0, 0, 7, 9), seg(x, y, 0, 4.5, 7, 4.5), Math.abs(Math.hypot(x - 3.5, y - 4.5) - 1.5), box(x, y, 1, 0, 6, 2), box(x, y, 1, 7, 6, 9)); let t = 1 - step(0.017, 0.024, l); t = Math.max(t, 1 - step(0.06, 0.068, Math.hypot(x - 3.5, y - 4.5)));
  if (t > 0) c = mix(c, mix(LINE, hex("#cfc6ad"), fbm(x * 6, y * 6, 900, 3) * 0.7), t); const o = (j * w + i) * 3; for (let q = 0; q < 3; q++) px[o + q] = Math.max(0, Math.min(255, c[q]));
}
await sharp(px, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 80 }).toFile(path.join(OUT, "board.webp"));
// the same stones for the signs, plates and buttons of the screens
for (const [name, W, H, seed, lo, hi, vein] of [["green", 900, 1100, 300, "#0f2a1e", "#1c4431", "#5f8a72"], ["ivory", 700, 300, 340, "#e6dabd", "#f7efdc", "#c0a878"], ["red", 700, 300, 380, "#7d1015", "#a81d1f", "#e08b6c"]]) {
  const q = Buffer.alloc(W * H * 3); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = marble(i / 210, j / 210, seed, hex(lo), hex(hi), hex(vein)), o = (j * W + i) * 3; for (let k = 0; k < 3; k++) q[o + k] = c[k]; } await sharp(q, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 62 }).toFile(path.join(OUT, `ui-${name}.webp`));
}
// the table: pale stone with chips in it, repeating
const N = 1024, st = Buffer.alloc(N * N * 3), chip = [hex("#8d8577"), hex("#e9dfc9"), hex("#a5714e"), hex("#6f7f74"), hex("#f4eee0")];
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i / N, y = j / N; let c = mix(hex("#b9ad97"), hex("#d3c8b0"), fbm(x * 4, y * 4, 11, 6, 4)); c = c.map((v) => v * (0.94 + 0.12 * noise(x * 256, y * 256, 5, 256)));
  for (const [n, big, odds, s] of [[26, 0.42, 0.5, 21], [60, 0.4, 0.42, 22]]) { const gx = Math.floor(x * n), gy = Math.floor(y * n); let d1 = 9, d2 = 9, id = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const X = gx + a, Y = gy + b, mx = ((X % n) + n) % n, my = ((Y % n) + n) % n, d = Math.hypot(X + hash(mx, my, s) - x * n, Y + hash(mx, my, s + 1) - y * n); if (d < d1) { d2 = d1; d1 = d; id = hash(mx, my, s + 2); } else if (d < d2) d2 = d; } if (id < odds && d2 - d1 > 0.12 && d1 < big) c = mix(c, chip[Math.floor((id / odds) * chip.length)], 0.55 * step(0.12, 0.2, d2 - d1)); }
  const o = (j * N + i) * 3; for (let q = 0; q < 3; q++) st[o + q] = c[q];
}
await sharp(st, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 72 }).toFile(path.join(OUT, "stone.webp"));
if (arg("wood")) await sharp(arg("wood")).greyscale().normalise().resize(512, 512).webp({ quality: 60 }).toFile(path.join(OUT, "wood.webp"));
