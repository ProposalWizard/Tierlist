/**
 * THE STADIUM BOWL, the sums (no graphics chip): one line round the pitch, the stands' front edge, with
 * rounded corners, and everything a stand needs measured out from it (Dec 2026, Harry on the farewell and
 * ovation stills: "why is there no more stadium").
 *
 * A bowl is a rectangle (left, right, back, front) with corners of radius `r`. Its stands are one cross-
 * section (the PROFILE: the lower terraces, a balcony, the upper tier's rake, a back wall, the roof) swept
 * along that line, so the stands wrap round the corners instead of stopping at the edge of the picture.
 * Leave `front` out for a ground open behind the camera (the farewell): the sides then run to `openTo`.
 *
 *   const path = bowlPath({ left: -10.8, right: 10.8, back: -22.8, openTo: 23, r: 10.8 });
 *   const d = bowlDims({ terraces: 5 });          // heights and depths of every part
 *   const spots = bowlSpots(path, d, { ... });     // where the fans stand: every terrace and the upper tier
 *
 * Out: metres away from the pitch, measured along the line's outward normal; 0 is the front of the first
 * terrace. Every number here is drawn by ./stadiumNight.ts; tests/star/stadiumBowl.mts checks the fans
 * stand on the concrete (never floating, never inside it) and keep 0.6 m apart.
 */

export interface BowlShape {
  left: number;
  right: number;
  back: number;
  /** The front stand's front edge (z). Leave out: no front stand, the sides run to `openTo`. */
  front?: number;
  openTo?: number;
  /** The corners' radius (m). Half the width makes the back one half circle. */
  r: number;
}

/** A point on the bowl's line: where (x, z) and which way is away from the pitch (nx, nz). */
export interface BowlPt { x: number; z: number; nx: number; nz: number }

export interface BowlPath { pts: BowlPt[]; closed: boolean }

/**
 * The bowl's line, front edge of the first terrace, in order (the outward normal on each point). Straights
 * are one segment; corners are cut fine enough that the roof, 25 m further out, still reads as a curve.
 */
export function bowlPath(b: BowlShape, arcStep = 2.4, outMax = 25): BowlPath {
  const { left, right, back, r } = b;
  const open = b.front === undefined;
  const front = b.front ?? (b.openTo ?? 0);
  const pts: BowlPt[] = [];
  const push = (p: BowlPt) => {
    const q = pts[pts.length - 1];
    if (q && Math.hypot(q.x - p.x, q.z - p.z) < 1e-6) return;
    pts.push(p);
  };
  const n = Math.max(2, Math.ceil(((Math.PI / 2) * (r + outMax)) / arcStep));
  /** A quarter circle round (cx, cz), the normal turning from angle a0 to a1 (normal = (cos a, sin a)). */
  const arc = (cx: number, cz: number, a0: number, a1: number) => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, nx = Math.cos(a), nz = Math.sin(a);
      push({ x: cx + r * nx, z: cz + r * nz, nx, nz });
    }
  };
  const PI = Math.PI;
  // the left side, from the front towards the back (normal -x)
  push({ x: left, z: open ? front : front - r, nx: -1, nz: 0 });
  push({ x: left, z: back + r, nx: -1, nz: 0 });
  // back-left corner: normal from -x round to -z
  arc(left + r, back + r, PI, 1.5 * PI);
  // the back (normal -z)
  push({ x: right - r, z: back, nx: 0, nz: -1 });
  // back-right corner: -z round to +x
  arc(right - r, back + r, 1.5 * PI, 2 * PI);
  // the right side, towards the front (normal +x)
  push({ x: right, z: open ? front : front - r, nx: 1, nz: 0 });
  if (!open) {
    arc(right - r, front - r, 0, 0.5 * PI);
    push({ x: left + r, z: front, nx: 0, nz: 1 });
    arc(left + r, front - r, 0.5 * PI, PI);
    // the last point is the first one again: a closed line
    const f = pts[0], l = pts[pts.length - 1];
    if (Math.hypot(f.x - l.x, f.z - l.z) < 1e-6) pts.pop();
  }
  return { pts, closed: !open };
}

/** The line moved `out` metres away from the pitch (negative: towards it), with each point's distance along. */
export function offsetPath(p: BowlPath, out: number): { x: number; z: number; nx: number; nz: number; s: number }[] {
  const o = p.pts.map((q) => ({ x: q.x + q.nx * out, z: q.z + q.nz * out, nx: q.nx, nz: q.nz, s: 0 }));
  if (p.closed) o.push({ ...o[0] });
  for (let i = 1; i < o.length; i++) o[i].s = o[i - 1].s + Math.hypot(o[i].x - o[i - 1].x, o[i].z - o[i - 1].z);
  return o;
}

/** Points every `step` metres along the line moved `out` (each with its normal), starting `start` m in. */
export function along(p: BowlPath, out: number, step: number, start = 0): { x: number; z: number; nx: number; nz: number; s: number }[] {
  const o = offsetPath(p, out), res: { x: number; z: number; nx: number; nz: number; s: number }[] = [];
  let i = 1;
  for (let s = start; s <= o[o.length - 1].s + 1e-9; s += step) {
    while (i < o.length - 1 && o[i].s < s) i++;
    const a = o[i - 1], b = o[i], k = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
    const nx = a.nx + (b.nx - a.nx) * k, nz = a.nz + (b.nz - a.nz) * k, l = Math.hypot(nx, nz) || 1;
    res.push({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, nx: nx / l, nz: nz / l, s });
  }
  return res;
}

/** The stand's cross-section, measured from the first terrace's front edge (out) and the pitch (y). */
export interface BowlDims {
  terraces: number;
  /** One terrace: its tread (m out) and its step up (m). */
  d: number;
  h: number;
  /** The top of the lower tier (its last tread) and how far out it ends. */
  lowTop: number;
  lowOut: number;
  /** The balcony wall in front of the upper tier: its top. */
  balconyTop: number;
  /** The upper tier's rake: from (rakeOut0, rakeY0) up to (rakeOut1, rakeY1). */
  rakeOut0: number;
  rakeY0: number;
  rakeOut1: number;
  rakeY1: number;
  /** The back wall's out, the roof's height and the roof's front edge (out; it overhangs the lower tier). */
  backOut: number;
  roofY: number;
  roofFront: number;
}

/** Five terraces of 2.4 m by 1.1 m (the farewell; the ovation has six), an upper tier `rise` metres up. */
export function bowlDims(o: { terraces: number; d?: number; h?: number; rise?: number }): BowlDims {
  const d = o.d ?? 2.4, h = o.h ?? 1.1, rise = o.rise ?? 7, N = o.terraces;
  const lowTop = N * h, lowOut = N * d;
  const run = rise * 1.15;
  const rakeOut0 = lowOut + 0.3, rakeY0 = lowTop + 0.2;
  const rakeOut1 = rakeOut0 + run, rakeY1 = lowTop + rise;
  return {
    terraces: N, d, h, lowTop, lowOut, balconyTop: lowTop + 1.0,
    rakeOut0, rakeY0, rakeOut1, rakeY1,
    backOut: rakeOut1 + 0.2, roofY: lowTop + rise + 2.6, roofFront: lowOut - 2.5,
  };
}

/** The upper tier's surface height at `out` (on the rake). */
export function rakeY(d: BowlDims, out: number): number {
  return d.rakeY0 + ((out - d.rakeOut0) / (d.rakeOut1 - d.rakeOut0)) * (d.rakeY1 - d.rakeY0);
}

/** The concrete's top under a point `out` metres from the front edge (the tread, or the rake), or -1 off it. */
export function standTopAt(d: BowlDims, out: number): number {
  if (out < 0) return 0;
  if (out < d.lowOut) return (Math.floor(out / d.d) + 1) * d.h;
  if (out <= d.rakeOut0) return d.balconyTop;
  if (out <= d.rakeOut1) return rakeY(d, out);
  return -1;
}

export interface BowlSpot { x: number; y: number; z: number; yaw: number; upper: boolean; out: number }

/**
 * Where the fans stand: `lowRows` rows a terrace (out from each tread's front), `upperRows` rows up the
 * rake, one every `spacing` metres along each row (rows staggered by half). `keep(x, z)` drops spots (e.g.
 * behind the camera); `gap(i)` (0..1) leaves a gap now and then. Each fan faces the pitch.
 */
export function bowlSpots(p: BowlPath, d: BowlDims, o: {
  lowRows: readonly number[]; upperRows: number; spacing: number; upperSpacing?: number;
  keep?: (x: number, z: number) => boolean; gap?: (i: number) => boolean;
}): BowlSpot[] {
  const res: BowlSpot[] = [];
  let i = 0, row = 0;
  const lay = (out: number, y: number, upper: boolean, spacing: number) => {
    for (const q of along(p, out, spacing, ((row++ % 2) * spacing) / 2 + 0.3)) {
      if (o.gap?.(i++)) continue;
      if (o.keep && !o.keep(q.x, q.z)) continue;
      res.push({ x: q.x, y, z: q.z, yaw: Math.atan2(-q.nx, -q.nz), upper, out });
    }
  };
  for (let k = 0; k < d.terraces; k++) for (const r of o.lowRows) lay(k * d.d + r, (k + 1) * d.h, false, o.spacing);
  // the upper tier: from just behind the balcony to just short of the back wall
  const a = d.rakeOut0 + 0.5, b = d.rakeOut1 - 0.4;
  for (let k = 0; k < o.upperRows; k++) {
    const out = o.upperRows > 1 ? a + ((b - a) * k) / (o.upperRows - 1) : a;
    lay(out, rakeY(d, out), true, o.upperSpacing ?? o.spacing);
  }
  return res;
}
