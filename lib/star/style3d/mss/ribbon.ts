/**
 * THE SWERVE TRAIL (25 Dec 2026): one soft white ribbon through where the ball has just been.
 *
 * It took the place of a chain of 110 dots (110 draws) and of the little white puffs the ball left behind it, which
 * from the match's low camera read as snowballs hanging in the air. One mesh, one draw.
 *
 * Pure: it works out the ribbon's corners as numbers. fx.ts puts them on the screen. LOOKS ONLY: it reads the ball's
 * path and never writes to it. Three's own coordinates: X across, Y up, Z out from the goal line.
 */
export interface TrailPoint { x: number; y: number; z: number; t: number }

export const RIBBON = {
  /** Cross-sections along it, and corners across each (edge, middle, edge). */
  sections: 30, across: 3,
  /** How long a spot stays in the trail (s): most of a shot's flight, so its whole bend can be read. */
  seconds: 0.62,
  /** Half its width at the ball (m) and at the far end; the drawn ball is 0.18 m in radius. */
  head: 0.12, tail: 0.02,
  /** How solid it is at the ball, 0..1. */
  alpha: 0.6,
  /** Slower than this (m/s) the ball leaves nothing behind it: a pass along the grass does not need one. */
  minSpeed: 9,
};
export const RIBBON_VERTS = RIBBON.sections * RIBBON.across;

/** The triangles, the same every frame. */
export function ribbonIndex(): number[] {
  const o: number[] = [], A = RIBBON.across;
  for (let i = 0; i < RIBBON.sections - 1; i++) for (let j = 0; j < A - 1; j++) {
    const a = i * A + j;
    o.push(a, a + 1, a + A, a + 1, a + A + 1, a + A);
  }
  return o;
}

/** The path's place at time `t` (between the two spots either side of it), or null when it does not reach back that far. */
export function trailAt(path: readonly TrailPoint[], t: number): { x: number; y: number; z: number } | null {
  let j = path.length - 1;
  if (j < 0 || t < path[0].t) return null;
  while (j > 0 && path[j].t > t) j--;
  const a = path[j], b = path[Math.min(path.length - 1, j + 1)], span = b.t - a.t, u = span > 1e-6 ? Math.max(0, Math.min(1, (t - a.t) / span)) : 0;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u };
}

/**
 * Write the ribbon into `pos` (x y z a corner) and `col` (r g b a a corner), turned to face the eye.
 * `strength` 0..1 fades the whole of it (a ball that has been caught or has hit the net).
 * Returns false when there is nothing to draw.
 */
export function layRibbon(path: readonly TrailPoint[], now: number, eye: { x: number; y: number; z: number }, strength: number, pos: Float32Array, col: Float32Array): boolean {
  if (path.length < 2 || strength <= 0.01) return false;
  const N = RIBBON.sections, newest = path[path.length - 1].t;
  const from = Math.max(path[0].t, now - RIBBON.seconds);
  if (newest - from < 0.02) return false;
  let prev: { x: number; y: number; z: number } | null = null;
  let sx = 1, sy = 0, sz = 0;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1), t = newest + (from - newest) * k; // from the ball back
    const p = trailAt(path, t) ?? path[0];
    const q = trailAt(path, Math.max(from, t - 0.02)) ?? path[0], r = prev ?? trailAt(path, Math.min(newest, t + 0.02)) ?? p;
    // along the path, then across it as the eye sees it
    const ax = r.x - q.x, ay = r.y - q.y, az = r.z - q.z, ex = eye.x - p.x, ey = eye.y - p.y, ez = eye.z - p.z;
    const cx = ay * ez - az * ey, cy = az * ex - ax * ez, cz = ax * ey - ay * ex, l = Math.hypot(cx, cy, cz);
    if (l > 1e-5) { sx = cx / l; sy = cy / l; sz = cz / l; } // seen exactly end on it keeps the last way it lay
    const age = Math.max(0, Math.min(1, (now - t) / RIBBON.seconds)), w = RIBBON.tail + (RIBBON.head - RIBBON.tail) * (1 - age);
    const a = RIBBON.alpha * strength * (1 - age) ** 1.4;
    for (let j = 0; j < RIBBON.across; j++) {
      const s = j - 1, v = (i * RIBBON.across + j) * 3, c = (i * RIBBON.across + j) * 4;
      pos[v] = p.x + sx * w * s; pos[v + 1] = Math.max(0.03, p.y + sy * w * s); pos[v + 2] = p.z + sz * w * s;
      col[c] = col[c + 1] = col[c + 2] = 1; col[c + 3] = s === 0 ? a : 0;
    }
    prev = p;
  }
  return true;
}
