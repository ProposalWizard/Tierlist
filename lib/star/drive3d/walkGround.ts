/**
 * WHERE YOU CAN WALK IN THE TOWN (on foot and by bike, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md
 * "On foot and by bike").
 *
 * Harry, 3 Dec: "why not just make this whole map walkable/bikeable".
 *
 * The car may only be on a road (./freeRoads.ts). A person may be anywhere that is not a THING: pavements,
 * grass, across the road, parks, up to a front door. The things are the footprints the drive already has:
 * every house (the drive's own and the map's), hedges, garden walls and fences, lamp posts, trees, parked
 * cars. A hedge or wall piece that lies across a road is left out, so a road is always a way through.
 *
 * It answers, all in plain numbers (no three.js; tests/star/walkBike.mts runs it in node):
 *   - `blocked`: would a body this wide be inside a thing here?
 *   - `move`: step from one spot towards another; at a thing you slide along it, you never go in, never stick;
 *   - `path`: a clear way on foot from one spot to another (tap to move), round the things.
 */
import { buildGrid, findPath, nearestFree, type WalkGrid, type XZ } from "../tapWalk";
import type { RoadNet } from "./freeRoads";

export type Solid =
  /** A closed outline (a building): x, z pairs. */
  | { k: "poly"; ring: number[] }
  /** A box: its middle, half sizes across (x) and along (z) its own heading, its heading. */
  | { k: "box"; x: number; z: number; hx: number; hz: number; yaw: number }
  | { k: "circle"; x: number; z: number; r: number }
  /** A thick line (a hedge, a wall, a fence). */
  | { k: "seg"; ax: number; az: number; bx: number; bz: number; half: number };

/** A body's radius on the ground (m): a person, and a bike with its rider. */
export const BODY_R = 0.32;
export const BIKE_R = 0.45;

export interface WalkGround {
  solids: Solid[];
  /** [minX, minZ, maxX, maxZ]: the town's edge; nobody walks out of it. */
  bounds: [number, number, number, number];
  /** How far inside a thing a body of radius r is at (x, z): 0 or less = clear. With the way out (nx, nz). */
  depth: (x: number, z: number, r: number) => { d: number; nx: number; nz: number };
  blocked: (x: number, z: number, r?: number) => boolean;
  /** Move from (x, z) towards (tx, tz): slides along a thing, never ends inside one. `hit`: something was touched. */
  move: (x: number, z: number, tx: number, tz: number, r?: number, extra?: Solid[]) => { x: number; z: number; hit: boolean };
  /** The nearest clear spot to (x, z) within maxR (m), or null. */
  nearestClear: (x: number, z: number, r?: number, maxR?: number) => XZ | null;
  /** A clear way on foot (corner points, the last is the goal or the clear spot nearest it). Null: no way. */
  path: (fx: number, fz: number, tx: number, tz: number, r?: number, extra?: Solid[]) => XZ[] | null;
}

/** A box solid with its heading (a house, a parked car, a hedge piece). */
export const boxSolid = (x: number, z: number, hx: number, hz: number, yaw: number): Solid => ({ k: "box", x, z, hx, hz, yaw });

/** How far inside one thing a point with radius r is (≤ 0: clear), and the way out of it. */
export function solidDepth(s: Solid, x: number, z: number, r: number): { d: number; nx: number; nz: number } {
  if (s.k === "circle") {
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz);
    return { d: s.r + r - d, nx: d > 1e-6 ? dx / d : 1, nz: d > 1e-6 ? dz / d : 0 };
  }
  if (s.k === "seg") {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2)) : 0;
    const qx = s.ax + dx * t, qz = s.az + dz * t;
    const ex = x - qx, ez = z - qz, d = Math.hypot(ex, ez);
    if (d > 1e-6) return { d: s.half + r - d, nx: ex / d, nz: ez / d };
    const L = Math.sqrt(L2) || 1;
    return { d: s.half + r, nx: -dz / L, nz: dx / L };
  }
  if (s.k === "box") {
    // into the box's own frame (its z runs along its heading)
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    const rx = x - s.x, rz = z - s.z;
    const lx = rx * c - rz * sn, lz = rx * sn + rz * c;
    const ox = Math.abs(lx) - s.hx, oz = Math.abs(lz) - s.hz;
    let d: number, nlx: number, nlz: number;
    if (ox > 0 && oz > 0) { const e = Math.hypot(ox, oz); d = r - e; nlx = (Math.sign(lx) * ox) / e; nlz = (Math.sign(lz) * oz) / e; }
    else if (ox > oz) { d = r - ox; nlx = Math.sign(lx) || 1; nlz = 0; }
    else { d = r - oz; nlx = 0; nlz = Math.sign(lz) || 1; }
    return { d, nx: nlx * c + nlz * sn, nz: -nlx * sn + nlz * c };
  }
  // an outline: inside it, or within r of an edge
  const R = s.ring, n = R.length / 2;
  let inside = false, best = Infinity, bx = 0, bz = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = R[i * 2], zi = R[i * 2 + 1], xj = R[j * 2], zj = R[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    const dx = xj - xi, dz = zj - zi, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / L2)) : 0;
    const qx = xi + dx * t, qz = zi + dz * t, d = Math.hypot(x - qx, z - qz);
    if (d < best) { best = d; bx = qx; bz = qz; }
  }
  const ex = x - bx, ez = z - bz, e = Math.hypot(ex, ez) || 1;
  if (inside) return { d: best + r, nx: -ex / e, nz: -ez / e };
  return { d: r - best, nx: ex / e, nz: ez / e };
}

function boundsOf(s: Solid): [number, number, number, number] {
  if (s.k === "circle") return [s.x - s.r, s.z - s.r, s.x + s.r, s.z + s.r];
  if (s.k === "seg") return [Math.min(s.ax, s.bx) - s.half, Math.min(s.az, s.bz) - s.half, Math.max(s.ax, s.bx) + s.half, Math.max(s.az, s.bz) + s.half];
  if (s.k === "box") { const e = Math.hypot(s.hx, s.hz); return [s.x - e, s.z - e, s.x + e, s.z + e]; }
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = 0; i + 1 < s.ring.length; i += 2) { a = Math.min(a, s.ring[i]); c = Math.max(c, s.ring[i]); b = Math.min(b, s.ring[i + 1]); d = Math.max(d, s.ring[i + 1]); }
  return [a, b, c, d];
}

/**
 * A hedge, wall or fence as thick line pieces, leaving out any piece that lies across a road (so a road is
 * always open) and, with `gapEvery`, nothing else: gardens stay closed as drawn.
 */
export function barrierSolids(pts: number[], half: number, net: RoadNet | null): Solid[] {
  const out: Solid[] = [];
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.2) continue;
    const n = Math.max(1, Math.ceil(L / 1.5));
    let from = -1;
    for (let k = 0; k <= n; k++) {
      const onRoad = k < n && !!net && !net.clamp(ax + (bx - ax) * (k + 0.5) / n, az + (bz - az) * (k + 0.5) / n, -0.4).hit;
      if (k < n && !onRoad) { if (from < 0) from = k; continue; }
      if (from >= 0) { out.push({ k: "seg", ax: ax + (bx - ax) * from / n, az: az + (bz - az) * from / n, bx: ax + (bx - ax) * k / n, bz: az + (bz - az) * k / n, half }); from = -1; }
    }
  }
  return out;
}

/** The map's own things (../neighbourhood/worldMap.ts ZoneLayout): buildings, hedges and walls, trees, lamp posts. */
export function layoutSolids(zones: { name: string; bldg: { ring: number[] }[]; barriers: { kind: string; pts: number[] }[]; trees: { x: number; z: number }[]; lamps: { x: number; z: number }[] }[], net: RoadNet | null, tier: "low" | "medium" | "high" = "medium"): Solid[] {
  const out: Solid[] = [];
  for (const Z of zones) {
    const country = Z.name === "country";
    for (const b of Z.bldg) if (b.ring.length >= 6) out.push({ k: "poly", ring: b.ring });
    for (const br of Z.barriers) {
      // (as drawn: neighbourhood/build.ts. On Low the country's walls and fences are not drawn, so they are not there)
      if (br.kind !== "hedge" && tier === "low" && country) continue;
      const half = br.kind === "hedge" ? (country ? 0.55 : 0.35) : br.kind === "wall" ? 0.14 : 0.05;
      out.push(...barrierSolids(br.pts, half, net));
    }
    for (const t of Z.trees) out.push({ k: "circle", x: t.x, z: t.z, r: 0.35 });
    for (const l of Z.lamps) out.push({ k: "circle", x: l.x, z: l.z, r: 0.1 });
  }
  return out;
}

const CELL = 8;

export function buildWalkGround(solids: Solid[], bounds: [number, number, number, number]): WalkGround {
  const grid = new Map<number, number[]>();
  const key = (gx: number, gz: number) => gx * 100003 + gz;
  solids.forEach((s, i) => {
    const [a, b, c, d] = boundsOf(s);
    for (let gx = Math.floor((a - 1) / CELL); gx <= Math.floor((c + 1) / CELL); gx++)
      for (let gz = Math.floor((b - 1) / CELL); gz <= Math.floor((d + 1) / CELL); gz++) {
        const k = key(gx, gz); let l = grid.get(k); if (!l) { l = []; grid.set(k, l); } l.push(i);
      }
  });
  const near = (x: number, z: number) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));

  const depth: WalkGround["depth"] = (x, z, r) => {
    let d = -Infinity, nx = 0, nz = 0;
    // the town's edge
    const e = [bounds[0] - x, bounds[1] - z, x - bounds[2], z - bounds[3]];
    const en = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (let i = 0; i < 4; i++) if (e[i] + r > d) { d = e[i] + r; nx = en[i][0]; nz = en[i][1]; }
    const l = near(x, z);
    if (l) for (const i of l) { const h = solidDepth(solids[i], x, z, r); if (h.d > d) { d = h.d; nx = h.nx; nz = h.nz; } }
    return { d, nx, nz };
  };
  const depthX = (x: number, z: number, r: number, extra?: Solid[]) => {
    const h = depth(x, z, r);
    if (extra) for (const s of extra) { const e = solidDepth(s, x, z, r); if (e.d > h.d) { h.d = e.d; h.nx = e.nx; h.nz = e.nz; } }
    return h;
  };
  const blocked: WalkGround["blocked"] = (x, z, r = BODY_R) => depth(x, z, r).d > 1e-4;

  const move: WalkGround["move"] = (x, z, tx, tz, r = BODY_R, extra) => {
    // short steps, so a fast mover cannot jump a thin fence
    const L = Math.hypot(tx - x, tz - z);
    const n = Math.max(1, Math.ceil(L / 0.25));
    let cx = x, cz = z, hit = false;
    for (let k = 1; k <= n; k++) {
      let px = cx + (tx - x) / n, pz = cz + (tz - z) / n;
      // pushed out of whatever it is in, a few times (a corner between two things takes two pushes)
      let ok = false;
      for (let it = 0; it < 5; it++) {
        const h = depthX(px, pz, r, extra);
        if (h.d <= 1e-4) { ok = true; break; }
        hit = true;
        px += h.nx * (h.d + 1e-3); pz += h.nz * (h.d + 1e-3);
      }
      // still inside something (a tight corner): this step is not taken at all
      if (!ok) { hit = true; break; }
      cx = px; cz = pz;
    }
    return { x: cx, z: cz, hit };
  };

  const nearestClear: WalkGround["nearestClear"] = (x, z, r = BODY_R, maxR = 6) => {
    if (!blocked(x, z, r)) return [x, z];
    for (let d = 0.4; d <= maxR; d += 0.4) for (let a = 0; a < 16; a++) {
      const px = x + Math.cos(a * Math.PI / 8) * d, pz = z + Math.sin(a * Math.PI / 8) * d;
      if (!blocked(px, pz, r)) return [px, pz];
    }
    return null;
  };

  const path: WalkGround["path"] = (fx, fz, tx, tz, r = BODY_R, extra) => pathIn(14, 0.5, 0.08, fx, fz, tx, tz, r, extra) ?? pathIn(14, 0.25, 0.03, fx, fz, tx, tz, r, extra); // (a second, finer look: a garden gate is narrow)
  const pathIn = (PADM: number, cell: number, spare: number, fx: number, fz: number, tx: number, tz: number, r: number, extra?: Solid[]): XZ[] | null => {
    // a grid over just the piece of town between here and there (never the whole map)
    const span = Math.hypot(tx - fx, tz - fz);
    if (span > 140) return null;
    const x0 = Math.min(fx, tx) - PADM, x1 = Math.max(fx, tx) + PADM, z0 = Math.min(fz, tz) - PADM, z1 = Math.max(fz, tz) + PADM;
    const rr = r + spare;
    const g: WalkGrid = buildGrid(x0, x1, z0, z1, cell, (x, z) => depthX(x, z, rr, extra).d <= 0);
    const to = nearestFree(g, tx, tz, 5);
    if (!to) return null;
    const from = nearestFree(g, fx, fz, 2) ?? [fx, fz];
    const p = findPath(g, from as XZ, to);
    return p && p.length ? p : null;
  };

  return { solids, bounds, depth, blocked, move, nearestClear, path };
}
