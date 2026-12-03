/**
 * THE DRIVE'S ROAD (driving phase 1, 28 Nov 2026; docs/plans/DRIVING_PLAN.md §2-3).
 * One fixed route, not a city: your street → a roundabout → a country lane → the compound
 * gate → the car park. Pure numbers (no three.js): the road line sampled every metre with
 * its heading and bend, the speed each part allows, and where things stand along it.
 *
 * Axes: x/z on the ground, y up; heading h means the direction (sin h, cos h). Left of a
 * driver facing +z is +x, so the LEFT side of the road (UK: you drive on the left) is
 * offset +, the other lane −.
 */

export type PieceKind = "street" | "roundabout" | "link" | "lane" | "approach" | "park";

/** A straight (`turn` 0) or an arc of `turn` radians (+ = left) on radius `r`. */
export interface Piece { kind: PieceKind; len?: number; r?: number; turn?: number; speed: number }

export interface RoutePoint { s: number; x: number; z: number; h: number; /** 1/radius, + = bending left */ k: number; kind: PieceKind }

export interface Route {
  pts: RoutePoint[];
  length: number;
  /** Where the compound barrier stands (s), and where your bay is (the end). */
  gateS: number;
  /** The roundabout's island (centre and the island's radius). */
  island: { x: number; z: number; r: number; ringOuter: number };
  /** Per sample: the speed the road allows here (m/s), braking for what is ahead already folded in. */
  limit: number[];
  /**
   * The roundabout's OTHER roads (not the one you come in on, not the one the drive leaves by): their headings
   * out from the island. Straight over: left and right. Turning right: left and straight on (towns v2).
   */
  arms: number[];
  /** A town's own layout (townPieces below): its seed. Absent: the one fixed drive (DRIVE_IN). */
  town?: number;
}

/** Lane centres (m from the road line): yours on the left, the other side's on the right. */
export const LANE = 1.75;
/** Road half-width: your street and the lane are both two lanes. */
export const ROAD_HALF = 3.5;
export const ACCEL = 3.2;
export const BRAKE = 5.5;
/** Sideways grip the auto-drive keeps under (m/s²): a calm drive, no squeal. */
export const LAT_G = 4.6;
/** Hold to go faster: how much quicker than the road's cruise. */
export const HOLD_BOOST = 1.32;

/**
 * The drive in. Cruise speeds: 30 mph street (13.4 m/s), the roundabout by its bend, 45 mph lane.
 * Sized so the auto-drive takes 25-30 s gate to gate (tests/star/drive.mts measures it).
 */
export const DRIVE_IN: Piece[] = [
  { kind: "street", len: 84, speed: 14 },
  { kind: "street", len: 14, speed: 10 },
  // the roundabout, straight over: in to the left, round the island (it is on your right), out to the left
  { kind: "roundabout", r: 12, turn: 0.62, speed: 9 },
  { kind: "roundabout", r: 15, turn: -1.24, speed: 9 },
  { kind: "roundabout", r: 12, turn: 0.62, speed: 9 },
  { kind: "link", len: 22, speed: 15 },
  // the country lane: three long bends
  { kind: "lane", r: 95, turn: 0.34, speed: 22 },
  { kind: "lane", len: 26, speed: 22 },
  { kind: "lane", r: 100, turn: -0.5, speed: 22 },
  { kind: "lane", len: 30, speed: 22 },
  { kind: "lane", r: 110, turn: 0.16, speed: 22 },
  { kind: "approach", len: 34, speed: 13 },
  // through the barrier, the car park: a short straight, then right into your bay
  { kind: "park", len: 11, speed: 8 },
  { kind: "park", r: 7.5, turn: -Math.PI / 2, speed: 5.5 },
  { kind: "park", len: 3, speed: 3 },
];

/** Index of the roundabout's middle arc in DRIVE_IN (its centre is the island). */
const ISLAND_PIECE = 3;

/** Where a route starts (the road line) and which way it heads; the drive itself starts at the origin facing +z. */
export interface RouteStart { x: number; z: number; h: number }

export function buildRoute(pieces: Piece[] = DRIVE_IN, step = 1, start: RouteStart = { x: 0, z: 0, h: 0 }): Route {
  const pts: RoutePoint[] = [];
  const zone: number[] = [];
  let x = start.x, z = start.z, h = start.h, s = 0;
  let island = { x: 0, z: 0, r: 9, ringOuter: 18 };
  let gateS = 0;
  pieces.forEach((p, i) => {
    if (p.kind === "park" && gateS === 0) gateS = s;
    const arc = !!p.turn && !!p.r;
    const len = arc ? Math.abs(p.turn!) * p.r! : p.len!;
    const k = arc ? Math.sign(p.turn!) / p.r! : 0;
    if (i === ISLAND_PIECE && arc) {
      // centre of a right-hand arc: to the right of the car (−x side of its heading)
      const sgn = Math.sign(p.turn!);
      island = { x: x + Math.cos(h) * p.r! * sgn, z: z - Math.sin(h) * p.r! * sgn, r: p.r! - LANE - 2.6, ringOuter: p.r! + LANE + 2.4 };
    }
    const n = Math.max(1, Math.round(len / step));
    const ds = len / n;
    for (let j = 0; j < n; j++) {
      pts.push({ s, x, z, h, k, kind: p.kind });
      zone.push(p.speed);
      // exact arc / straight step
      if (k === 0) { x += Math.sin(h) * ds; z += Math.cos(h) * ds; }
      else {
        const dh = k * ds;
        const r = 1 / k;
        // a left turn (k > 0) raises h (facing +z, the left is +x = h π/2); the centre is r to the left
        const cx = x + Math.cos(h) * r, cz = z - Math.sin(h) * r;
        const h2 = h + dh;
        x = cx - Math.cos(h2) * r; z = cz + Math.sin(h2) * r;
        h = h2;
      }
      s += ds;
    }
  });
  pts.push({ s, x, z, h, k: 0, kind: pieces[pieces.length - 1].kind });
  // the roundabout's other roads: of left, right and straight on (from the way in), the ones the drive does not leave by
  const arms: number[] = [];
  const rIn = pts.find((p) => p.kind === "roundabout");
  if (rIn) {
    let last = -1; pts.forEach((p, i) => { if (p.kind === "roundabout") last = i; });
    const out = pts[Math.min(pts.length - 1, last + 1)].h;
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    for (const a of [rIn.h + Math.PI / 2, rIn.h - Math.PI / 2, rIn.h]) if (Math.abs(wrap(a - out)) > 0.4) arms.push(a);
  }
  zone.push(0);
  // the speed allowed: the zone's cruise, the bend's grip, then braking for what is ahead
  const limit = pts.map((p, i) => Math.min(zone[i], p.k ? Math.sqrt(LAT_G / Math.abs(p.k)) : 99));
  limit[limit.length - 1] = 0;
  for (let i = limit.length - 2; i >= 0; i--) {
    const d = pts[i + 1].s - pts[i].s;
    limit[i] = Math.min(limit[i], Math.sqrt(limit[i + 1] ** 2 + 2 * BRAKE * 0.75 * d));
  }
  return { pts, length: s, gateS, island, limit, arms };
}

/** The road line at distance s (interpolated): position, heading, bend, the allowed speed. */
export function at(route: Route, s: number): RoutePoint & { limit: number } {
  const P = route.pts;
  const c = Math.max(0, Math.min(route.length, s));
  let lo = 0, hi = P.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s <= c) lo = m; else hi = m; }
  const a = P[lo], b = P[hi];
  const f = b.s > a.s ? (c - a.s) / (b.s - a.s) : 0;
  let dh = b.h - a.h; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
  return { s: c, x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: a.h + dh * f, k: a.k, kind: a.kind, limit: route.limit[lo] + (route.limit[hi] - route.limit[lo]) * f };
}

/** A point `off` metres to the left (+) of the road line at s. */
export function offsetAt(route: Route, s: number, off: number): { x: number; z: number; h: number } {
  const p = at(route, s);
  return { x: p.x + Math.cos(p.h) * off, z: p.z - Math.sin(p.h) * off, h: p.h };
}

/**
 * The left normal of heading h. Check: facing +z (h = 0) the left is +x.
 * (sin h, cos h) forward → (cos h, −sin h) left.
 */
export const leftOf = (h: number): [number, number] => [Math.cos(h), -Math.sin(h)];

// ───────────────────────── TOWNS v2: every town its own main road (3 Dec 2026) ─────────────────────────

/** A small seeded random (mulberry32). */
function rand(seed: number) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * A TOWN'S MAIN ROAD (Harry, 3 Dec 2026: "just a randomised layout"). The same parts as DRIVE_IN (your street,
 * the roundabout, the high street, the country lane, the compound road, the car park), each seeded from the
 * town's map seed (../neighbourhood/worldMap.ts mapSeedOf): how long your street is, which way you leave the
 * roundabout (straight over, or right), how long the high street runs, and every bend of the lane. The lane
 * always brings you back to head roughly north, so a town stays inside the fog's grid (../towns/fog.ts).
 * No seed: DRIVE_IN itself (the old drive and its tests). Pure; the same seed gives the same road.
 */
export function townPieces(seed?: number | null): Piece[] {
  if (seed == null) return DRIVE_IN;
  // a few tries from the seed: the first whose road stays inside the fog's grid (with room for the side streets)
  for (let k = 0; k < 12; k++) {
    const P = tryPieces(rand(seed * 7919 + 101 + k * 104729));
    const b = extent(buildRoute(P, 2));
    if (b[2] - b[0] <= TOWN_BOX.w && b[3] - b[1] <= TOWN_BOX.d) return P;
  }
  return DRIVE_IN;
}

/**
 * How big a town's main road may be (m), and where its middle goes: the middle of the fog's grid (../towns/fog.ts,
 * x −240..240, z −240..528), so the side streets round it (up to 170 m off it) fall inside the grid too.
 */
export const TOWN_BOX = { w: 300, d: 440, cx: 0, cz: 150 };

/** [minX, minZ, maxX, maxZ] of a road. */
function extent(R: Route): [number, number, number, number] {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const p of R.pts) { a = Math.min(a, p.x); b = Math.min(b, p.z); c = Math.max(c, p.x); d = Math.max(d, p.z); }
  return [a, b, c, d];
}

function tryPieces(r: () => number): Piece[] {
  const right = r() < 0.5;
  const out: Piece[] = [
    { kind: "street", len: 70 + Math.round(r() * 28), speed: 14 },
    { kind: "street", len: 14, speed: 10 },
    { kind: "roundabout", r: 12, turn: 0.62, speed: 9 },
    // turning right: a quarter more round the island (it stays on your right)
    { kind: "roundabout", r: 15, turn: -1.24 - (right ? Math.PI / 2 : 0), speed: 9 },
    { kind: "roundabout", r: 12, turn: 0.62, speed: 9 },
    { kind: "link", len: 16 + Math.round(r() * 16), speed: 15 },
  ];
  // the lane: three bends, their turns adding up to the way back north (from a right turn: left, first)
  const want = right ? 1.3 + r() * 0.3 : (r() - 0.5) * 0.7;
  const t1 = right ? 0.8 + r() * 0.3 : (r() - 0.5) * 1.0;
  const t2 = (r() - 0.5) * 0.9;
  const t3 = Math.max(-0.75, Math.min(0.75, want - t1 - t2));
  const bend = (t: number): Piece => ({ kind: "lane", r: 85 + Math.round(r() * 30), turn: Math.abs(t) < 0.04 ? 0.04 * (Math.sign(t) || 1) : t, speed: 22 });
  out.push(bend(t1), { kind: "lane", len: 18 + Math.round(r() * 14), speed: 22 }, bend(t2), { kind: "lane", len: 20 + Math.round(r() * 14), speed: 22 }, bend(t3));
  out.push({ kind: "approach", len: 28 + Math.round(r() * 12), speed: 13 });
  out.push(...DRIVE_IN.filter((p) => p.kind === "park"));
  return out;
}

/** A town's main road, built (towns v2). No seed: the fixed DRIVE_IN road. */
export function routeForTown(seed?: number | null): Route {
  const P = townPieces(seed);
  if (seed == null || P === DRIVE_IN) { const R = buildRoute(DRIVE_IN); if (seed != null) R.town = seed; return R; }
  // laid with its middle in the middle of the fog's grid (the same heading: your street still runs north)
  const b = extent(buildRoute(P, 2));
  const R = buildRoute(P, 1, { x: TOWN_BOX.cx - (b[0] + b[2]) / 2, z: TOWN_BOX.cz - (b[1] + b[3]) / 2, h: 0 });
  R.town = seed;
  return R;
}
