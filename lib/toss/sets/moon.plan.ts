/** Where everything on the Moon is, as plain numbers: the ball's world (moon.ts) and the picture (components/toss/worlds/moon) both read these. */
export const MOON_PULL = 0.18;
/** A crater: middle, radius, how deep, how high its lip is. */
export interface Crater { x: number; z: number; r: number; d: number; lip: number }
export const BOWL: Crater & { hole: number; deep: number } = { x: 14, z: -5, r: 3.4, d: 1.15, lip: 0.24, hole: 0.36, deep: 0.55 };
export const CRATERS: Crater[] = [
  BOWL, { x: 7.6, z: -21.5, r: 3, d: 0.8, lip: 0.35 }, { x: -18.5, z: 2.2, r: 1.8, d: 0.4, lip: 0.16 }, { x: 20.5, z: 3.5, r: 1.3, d: 0.3, lip: 0.12 }, { x: 3.7, z: -10.6, r: 1.15, d: 0.26, lip: 0.1 }, { x: -20.5, z: -11.6, r: 1.5, d: 0.35, lip: 0.14 },
  { x: 10.2, z: -13.6, r: 1.4, d: 0.32, lip: 0.14 }, { x: 28.5, z: -13, r: 2.4, d: 0.6, lip: 0.26 }, { x: -33, z: -17, r: 4.5, d: 1.1, lip: 0.5 }, { x: 14, z: -33, r: 7, d: 1.7, lip: 0.9 }, { x: -8, z: -36, r: 5, d: 1.2, lip: 0.6 }, { x: -7.2, z: 5.6, r: 1.1, d: 0.22, lip: 0.09 },
];
/** The houses: round roofs on the dust. The first has the open hatch in its top. */
export const DOMES = [{ x: -14, z: -17, r: 4 }, { x: -22.5, z: -23, r: 5.6 }, { x: -3.5, z: -25, r: 3.4 }];
export const HATCH = { r: 0.74, top: 4.17, floor: 3.2 };
/** The airlock: a block with a door in it (x from, to, front, back, height) and the panel that opens it. */
export const LOCK = { x0: -7.6, x1: -1.9, z: -13, back: -16.6, h: 3, door: { x: -5.4, w: 0.85, h: 2.05 }, panel: [-3.05, 1.45] as const, r: 0.42 };
/** Boxes stacked by the airlock: x, z, size, height off the dust. They also stop a ball from slipping off along the wall. */
export const CRATES: [number, number, number, number][] = [[-1.2, -12.3, 1.15, 0], [-1.15, -11.05, 1.0, 0], [-1.25, -12.15, 0.85, 1.15], [-1.0, -9.95, 0.7, 0]];
export const LANDER = { x: 6.6, z: -16.2, r: 1.75, low: 1.35, high: 3.5, foot: 2.6 };
export const ROCKET = { x: 22, z: -24, r: 1.55, bay: { w: 0.85, y0: 6.35, y1: 8.05 }, lip: 1.0, tall: 14.6 };
export const TOWER = { x: 20.6, z: -13.4 };

const step = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const rnd = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const soft = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (rnd(i, j) * (1 - a) + rnd(i + 1, j) * a) * (1 - b) + (rnd(i, j + 1) * (1 - a) + rnd(i + 1, j + 1) * a) * b; };
/** The far hills, and the way a small world falls away. Nothing here within reach of a ball. */
function far(x: number, z: number) {
  const r = Math.hypot(x, z + 8); if (r < 40) return 0; const k = step(40, 95, r), a = Math.atan2(x, -z - 8), big = soft(a * 5 + 9, r * 0.011) * 0.65 + soft(a * 13 + 3, r * 0.03) * 0.25 + soft(x * 0.09, z * 0.09) * 0.1, gate = 0.35 + 0.65 * step(0.16, 0.62, Math.abs(a - 0.06)); // lower straight ahead, under the Earth
  return k * (big * big * 46 * gate * step(60, 170, r) + (soft(x * 0.05, z * 0.05) - 0.4) * 2.4) - ((r - 40) * (r - 40)) / 5200;
}
/** The dust's height, without the hole in the bowl. */
export function height(x: number, z: number): number {
  let h = far(x, z);
  for (const c of CRATERS) { const dx = x - c.x, dz = z - c.z, q2 = (dx * dx + dz * dz) / (c.r * c.r); if (q2 > 2.6) continue; const q = Math.sqrt(q2); if (q < 1) h += -c.d + (c.d + c.lip) * q ** 1.4; else { const s = 1 - Math.min(1, (q - 1) / 0.6); h += c.lip * s * s; } }
  return h;
}
/** A dome's outline, from the ground to a hole of this size in the top. */
export const arch = (r: number, hole: number) => { const a1 = Math.acos(hole / r), P: number[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * a1; P.push(Math.cos(a) * r, Math.sin(a) * r); } return P; };
/** The rocket's outline. */
export const HULL = [1.15, 1.1, 1.5, 2.6, 1.72, 4.6, 1.72, 6, 1.6, 8.4, 1.3, 10.6, 0.85, 12.6, 0.35, 14, 0, 14.6];
