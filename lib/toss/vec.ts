/**
 * Mind the Window: small vector helpers. Plain numbers, no three.js.
 *
 * World frame (three.js's own): metres, x right, y up, z towards the house.
 * A rotation is nine numbers, row by row, turning a LOCAL direction into a WORLD one.
 */
export interface V3 { x: number; y: number; z: number }
export type Mat3 = [number, number, number, number, number, number, number, number, number];

export const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const copy = (o: V3, a: V3) => { o.x = a.x; o.y = a.y; o.z = a.z; return o; };
export const add = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a: V3, k: number): V3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const len = (a: V3) => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
/** o += a * k */
export const addTo = (o: V3, a: V3, k = 1) => { o.x += a.x * k; o.y += a.y * k; o.z += a.z * k; return o; };
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const DEG = Math.PI / 180;

export const IDENT: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const rot = (m: Mat3, a: V3): V3 => ({ x: m[0] * a.x + m[1] * a.y + m[2] * a.z, y: m[3] * a.x + m[4] * a.y + m[5] * a.z, z: m[6] * a.x + m[7] * a.y + m[8] * a.z });
/** World direction → local one (the inverse turn). */
export const unrot = (m: Mat3, a: V3): V3 => ({ x: m[0] * a.x + m[3] * a.y + m[6] * a.z, y: m[1] * a.x + m[4] * a.y + m[7] * a.z, z: m[2] * a.x + m[5] * a.y + m[8] * a.z });
export const matMul = (a: Mat3, b: Mat3): Mat3 => [
  a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
  a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
  a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
];
/** Turn by `ang` radians about a unit axis. */
export function axisMat(a: V3, ang: number): Mat3 {
  const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
  return [
    t * a.x * a.x + c, t * a.x * a.y - s * a.z, t * a.x * a.z + s * a.y,
    t * a.x * a.y + s * a.z, t * a.y * a.y + c, t * a.y * a.z - s * a.x,
    t * a.x * a.z - s * a.y, t * a.y * a.z + s * a.x, t * a.z * a.z + c,
  ];
}
export const yawMat = (ang: number): Mat3 => axisMat({ x: 0, y: 1, z: 0 }, ang);
/** Re-square a rotation after many small turns. */
export function tidy(m: Mat3): Mat3 {
  const x = norm({ x: m[0], y: m[3], z: m[6] });
  let y = { x: m[1], y: m[4], z: m[7] };
  y = norm(addTo({ ...y }, x, -dot(x, y)));
  const z = cross(x, y);
  return [x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z];
}
