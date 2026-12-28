/**
 * The things a ball can hit, as a few simple shapes on frames that may move.
 * Every shape answers one question: the nearest point to the ball, and which way is out.
 */
import { IDENT, type Mat3, type V3, clamp, rot, unrot, v3 } from "./vec";
import type { SurfaceId } from "./surfaces";

/** Something heavy that gives when the ball hits it (a tyre on a rope, a lid, a gnome). */
export interface Giver {
  /** Inverse mass felt at world point p along n. */
  eff(p: V3, n: V3): number;
  /** Take a push of size j along n at p. */
  push(p: V3, n: V3, j: number): void;
}

/** Where a shape sits. Still things never change it; toys move it each step. */
export interface Frame { p: V3; m: Mat3; v: V3; w: V3; giver: Giver | null }
export const frame = (p: V3 = v3(), m: Mat3 = IDENT): Frame => ({ p, m, v: v3(), w: v3(), giver: null });

export type Shape =
  /** Box: centre and half sizes in the frame. */
  | { k: "box"; c: V3; h: V3 }
  /** Rod with round ends. */
  | { k: "rod"; a: V3; b: V3; r: number }
  /** A thin wall turned round the frame's y axis: pairs (radius, height). Buckets, pots, tyres, gnomes. */
  | { k: "turned"; pts: number[]; th: number };

export interface Collider {
  f: Frame;
  s: Shape;
  toy: string;
  part: string;
  surf: SurfaceId;
  /** Round bound in the frame, for a quick skip. */
  bc: V3;
  br: number;
}

export function collider(f: Frame, s: Shape, toy: string, part: string, surf: SurfaceId): Collider {
  let bc = v3(), br = 0;
  if (s.k === "box") { bc = { ...s.c }; br = Math.hypot(s.h.x, s.h.y, s.h.z); }
  else if (s.k === "rod") { bc = v3((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, (s.a.z + s.b.z) / 2); br = Math.hypot(s.a.x - s.b.x, s.a.y - s.b.y, s.a.z - s.b.z) / 2 + s.r; }
  else {
    let lo = Infinity, hi = -Infinity, R = 0;
    for (let i = 0; i < s.pts.length; i += 2) { R = Math.max(R, s.pts[i]); lo = Math.min(lo, s.pts[i + 1]); hi = Math.max(hi, s.pts[i + 1]); }
    bc = v3(0, (lo + hi) / 2, 0); br = Math.hypot(R, (hi - lo) / 2) + s.th;
  }
  return { f, s, toy, part, surf, bc, br };
}

/** The last answer from `touch` (one shared object: nothing is allocated per test). */
export const hit = { d: 0, nx: 0, ny: 0, nz: 0, cx: 0, cy: 0, cz: 0, ly: 0, lr: 0 };

/** Is a ball (world centre p, radius r) touching this? Fills `hit`: depth, way out, contact point. */
export function touch(c: Collider, p: V3, r: number): boolean {
  const { f, s } = c, m = f.m;
  const dx = p.x - f.p.x, dy = p.y - f.p.y, dz = p.z - f.p.z;
  // into the frame
  const x = m[0] * dx + m[3] * dy + m[6] * dz, y = m[1] * dx + m[4] * dy + m[7] * dz, z = m[2] * dx + m[5] * dy + m[8] * dz;
  const R = c.br + r, ex = x - c.bc.x, ey = y - c.bc.y, ez = z - c.bc.z;
  if (ex * ex + ey * ey + ez * ez > R * R) return false;
  let qx = 0, qy = 0, qz = 0, nx = 0, ny = 1, nz = 0, gap = 0;
  if (s.k === "box") {
    const bx = x - s.c.x, by = y - s.c.y, bz = z - s.c.z;
    const kx = clamp(bx, -s.h.x, s.h.x), ky = clamp(by, -s.h.y, s.h.y), kz = clamp(bz, -s.h.z, s.h.z);
    const ux = bx - kx, uy = by - ky, uz = bz - kz, d2 = ux * ux + uy * uy + uz * uz;
    if (d2 > r * r) return false;
    if (d2 > 1e-12) { const d = Math.sqrt(d2); nx = ux / d; ny = uy / d; nz = uz / d; gap = d; qx = kx; qy = ky; qz = kz; }
    else { // centre inside: out by the nearest face
      const px = s.h.x - Math.abs(bx), py = s.h.y - Math.abs(by), pz = s.h.z - Math.abs(bz);
      nx = ny = nz = 0; qx = bx; qy = by; qz = bz;
      if (px <= py && px <= pz) { nx = bx < 0 ? -1 : 1; qx = nx * s.h.x; gap = -px; }
      else if (py <= pz) { ny = by < 0 ? -1 : 1; qy = ny * s.h.y; gap = -py; }
      else { nz = bz < 0 ? -1 : 1; qz = nz * s.h.z; gap = -pz; }
    }
    qx += s.c.x; qy += s.c.y; qz += s.c.z;
  } else if (s.k === "rod") {
    const ax = s.b.x - s.a.x, ay = s.b.y - s.a.y, az = s.b.z - s.a.z, L2 = ax * ax + ay * ay + az * az || 1;
    const t = clamp(((x - s.a.x) * ax + (y - s.a.y) * ay + (z - s.a.z) * az) / L2, 0, 1);
    const cx = s.a.x + ax * t, cy = s.a.y + ay * t, cz = s.a.z + az * t;
    const ux = x - cx, uy = y - cy, uz = z - cz, d = Math.sqrt(ux * ux + uy * uy + uz * uz);
    if (d > r + s.r) return false;
    if (d > 1e-6) { nx = ux / d; ny = uy / d; nz = uz / d; }
    gap = d - s.r; qx = cx + nx * s.r; qy = cy + ny * s.r; qz = cz + nz * s.r;
  } else {
    const rho = Math.sqrt(x * x + z * z), P = s.pts;
    let best = Infinity, br = 0, by = 0;
    if (P.length === 2) { br = P[0]; by = P[1]; best = (rho - br) ** 2 + (y - by) ** 2; }
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ar = P[i], ay = P[i + 1], er = P[i + 2] - ar, eh = P[i + 3] - ay, L2 = er * er + eh * eh || 1;
      const t = clamp(((rho - ar) * er + (y - ay) * eh) / L2, 0, 1), cr = ar + er * t, cy = ay + eh * t;
      const d2 = (rho - cr) ** 2 + (y - cy) ** 2;
      if (d2 < best) { best = d2; br = cr; by = cy; }
    }
    const d = Math.sqrt(best);
    if (d > r + s.th) return false;
    const nr = d > 1e-6 ? (rho - br) / d : 0; ny = d > 1e-6 ? (y - by) / d : 1;
    const ox = rho > 1e-6 ? x / rho : 1, oz = rho > 1e-6 ? z / rho : 0;
    nx = nr * ox; nz = nr * oz; gap = d - s.th;
    qx = br * ox + nx * s.th; qy = by + ny * s.th; qz = br * oz + nz * s.th;
    hit.lr = rho - br;
  }
  hit.d = r - gap; hit.ly = qy;
  hit.nx = m[0] * nx + m[1] * ny + m[2] * nz; hit.ny = m[3] * nx + m[4] * ny + m[5] * nz; hit.nz = m[6] * nx + m[7] * ny + m[8] * nz;
  hit.cx = f.p.x + m[0] * qx + m[1] * qy + m[2] * qz; hit.cy = f.p.y + m[3] * qx + m[4] * qy + m[5] * qz; hit.cz = f.p.z + m[6] * qx + m[7] * qy + m[8] * qz;
  return true;
}

export const toLocal = (f: Frame, p: V3): V3 => unrot(f.m, { x: p.x - f.p.x, y: p.y - f.p.y, z: p.z - f.p.z });
export const toWorld = (f: Frame, p: V3): V3 => { const q = rot(f.m, p); return { x: q.x + f.p.x, y: q.y + f.p.y, z: q.z + f.p.z }; };
/** How fast a point of a moving frame goes. */
export const pointVel = (f: Frame, p: V3): V3 => {
  const x = p.x - f.p.x, y = p.y - f.p.y, z = p.z - f.p.z;
  return { x: f.v.x + f.w.y * z - f.w.z * y, y: f.v.y + f.w.z * x - f.w.x * z, z: f.v.z + f.w.x * y - f.w.y * x };
};
