/** Sunlight through leaves: overlapping soft discs (each gap in a tree is a pinhole that draws the sun). Made here, not downloaded. */
import * as T from "three";

export function makeGobo(size = 256): T.DataTexture {
  const n = size, a = new Float32Array(n * n), b = new Float32Array(n * n); let s = 12345;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const disc = (to: Float32Array, cx: number, cy: number, r: number, k: number, edge: number) => {
    const R = Math.ceil(r + edge); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y), t = Math.min(1, Math.max(0, (r + edge - d) / (2 * edge))); if (t <= 0) continue; const i = (((Math.round(cy) + y) % n + n) % n) * n + (((Math.round(cx) + x) % n + n) % n); to[i] += k * t * t * (3 - 2 * t); }
  };
  // clumps of light: spots gather, with darker lanes between
  for (let c = 0; c < 34; c++) { const cx = rnd() * n, cy = rnd() * n, w = n * (0.05 + rnd() * 0.09); for (let i = 0; i < 26; i++) { const q = rnd() * 6.283, d = Math.sqrt(rnd()) * w; disc(a, cx + Math.cos(q) * d, cy + Math.sin(q) * d, n * (0.010 + rnd() * 0.016), 0.24, n * 0.007); } }
  for (let c = 0; c < 60; c++) disc(b, rnd() * n, rnd() * n, n * (0.03 + rnd() * 0.07), 0.3, n * 0.03);
  const out = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { out[i * 4] = Math.min(1, a[i]) * 255; out[i * 4 + 1] = Math.min(1, b[i]) * 255; out[i * 4 + 3] = 255; }
  const t = new T.DataTexture(out, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
