/**
 * The one camera of Read the Game: high behind the attack, looking down 40 degrees.
 * The same numbers drew the stand, the goal and the little men (tools/read-the-game/look/view.py).
 * Pitch: x 0..68 across, y 0 = the attacked goal line and growing towards us, z up. Metres.
 * "Flat" is the picture plane, also in metres: 0,0 is its middle, right and up.
 */
const C = Math.cos((40 * Math.PI) / 180), S = Math.sin((40 * Math.PI) / 180);
export const FAR = 160, MX = 34, MY = 16, WIDE = 82, HALF = 34, SIN = S, COS = C;

export interface Spot { x: number; y: number }
export interface Flat { x: number; y: number; k: number }
/** A place on (or over) the pitch -> where it is in the picture, and how much bigger things are there. */
export function flat(x: number, y: number, z = 0): Flat {
  const d = MY - y, k = FAR / (FAR + d * C - z * S);
  return { x: (x - MX) * k, y: (d * S + z * C) * k, k };
}
/** The other way: a point of the picture -> the grass under it. */
export function ground(px: number, py: number): Spot {
  const d = (py * FAR) / (S * FAR - py * C);
  return { x: (px * (FAR + d * C)) / FAR + MX, y: MY - d };
}
/** What the screen shows of the picture: the middle, and how many metres go across. */
export interface Window { x: number; y: number; w: number }
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const ease = (f: number) => { const c = clamp(f, 0, 1); return c * c * (3 - 2 * c); };
/** Slides one window into another; the size changes evenly to the eye. */
export const between = (a: Window, b: Window, f: number): Window => ({ x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), w: Math.exp(mix(Math.log(a.w), Math.log(b.w), f)) });
/**
 * The window that holds all these spots inside the free part of the screen.
 * free: the top and bottom of that part as shares of the height.
 */
export function around(spots: Spot[], shape: number, free: [number, number], least = 30, most = 48): Window {
  const f = spots.map((p) => flat(p.x, p.y)), x0 = Math.min(...f.map((p) => p.x)), x1 = Math.max(...f.map((p) => p.x)), y0 = Math.min(...f.map((p) => p.y)), y1 = Math.max(...f.map((p) => p.y));
  const w = clamp(Math.max(x1 - x0 + 4.5, ((y1 - y0 + 4) * shape) / (free[1] - free[0])), least, most), h = w / shape, mid = (free[0] + free[1]) / 2;
  const x = clamp((x0 + x1) / 2, -WIDE / 2 + w / 2, WIDE / 2 - w / 2);
  return { x, y: (y0 + y1) / 2 - (0.5 - mid) * h, w };
}
