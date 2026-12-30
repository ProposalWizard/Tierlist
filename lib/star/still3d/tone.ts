/** three's own ACES tone curve and the skin's version of it (style3d/toon/shader.ts tnSkinPreTone), for a plain canvas. Pure. */
const fit = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Linear light in, screen light (still linear) out, written into `o`. */
export function aces(r: number, g: number, b: number, o: Float32Array | number[]): void {
  r /= 0.6; g /= 0.6; b /= 0.6;
  const x = fit(0.59719 * r + 0.35458 * g + 0.04823 * b), y = fit(0.076 * r + 0.90834 * g + 0.01566 * b), z = fit(0.0284 * r + 0.13383 * g + 0.83777 * b);
  o[0] = clamp(1.60475 * x - 0.53108 * y - 0.07367 * z);
  o[1] = clamp(-0.10208 * x + 1.10813 * y - 0.00605 * z);
  o[2] = clamp(-0.00327 * x - 0.07276 * y + 1.07602 * z);
}
/** Skin: the curve by brightness only, so brown skin keeps its own brown. A table: how much to multiply by, for the brightest channel. */
const SKIN_N = 1024, SKIN_TOP = 8;
let skinTable: Float32Array | null = null;
export function skinGain(m: number): number {
  if (!skinTable) {
    skinTable = new Float32Array(SKIN_N + 1);
    const o = [0, 0, 0];
    for (let i = 0; i <= SKIN_N; i++) { const v = Math.max(1e-4, (i / SKIN_N) ** 2 * SKIN_TOP); aces(v, v, v, o); skinTable[i] = o[0] / v; }
  }
  return skinTable[Math.min(SKIN_N, Math.round(Math.sqrt(Math.max(0, m) / SKIN_TOP) * SKIN_N))];
}
/** Linear 0..1 to a 0..255 screen value, by table. */
let srgb: Uint8ClampedArray | null = null;
export function toScreen(v: number): number {
  if (!srgb) { srgb = new Uint8ClampedArray(4097); for (let i = 0; i <= 4096; i++) { const c = i / 4096; srgb[i] = Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)); } }
  return srgb[(clamp(v) * 4096 + 0.5) | 0];
}
/** "#rrggbb" (or "#rgb") to linear light. Grey for anything it cannot read. */
export function linearOf(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})/i.exec(hex.trim()), s = m ? (m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]) : "808080";
  const c = (i: number) => { const v = parseInt(s.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return [c(0), c(2), c(4)];
}
