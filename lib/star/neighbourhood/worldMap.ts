/**
 * THE WORLD MAP (28 Nov 2026; Harry 12:47 + 12:50). One connected map, cut from real English places
 * (OpenStreetMap, baked by tools/neighbourhood/bake.py), that every drive, transition clip and backdrop
 * reads, so they all agree on where things are:
 *
 *   your street (HOME district)  →  the junction (the roundabout)  →  the CENTRE (high street: shop,
 *   barber, showroom, boutique)  →  the country road (COUNTRY district)  →  the training compound
 *   (the stadium and the casino are docked on the junction's other two roads; drawn in phase 2)
 *
 * The drive's own road (../drive3d/route.ts) is the spine: each district's chunk is laid along it, its
 * ANCHOR road on the drive's road, and everything of that chunk that would sit on the drive's road, its
 * pavements, the drive's own front row of houses or the roundabout is cut away (`layoutWorld`). Which real
 * place each district is cut from, and its colours, come from the AREA TYPE (./areaTypes.ts), chosen by the
 * club. The `seed` mirrors districts and moves the country one, so two careers in one area type differ.
 *
 * Pure: no three.js (tests/star/neighbourhood.mts runs it in node). ./build.ts draws a layout.
 */
import type { ChunkFile } from "./chunk";
import { AREA_TYPES, builtOr, type AreaTypeId } from "./areaTypes";

export type Zone = "home" | "centre" | "country";
export const ZONES: Zone[] = ["home", "centre", "country"];

/** The bits of a drive route (../drive3d/route.ts Route) the map needs. */
export interface RouteLike {
  pts: { s: number; x: number; z: number; h: number; kind: string }[];
  island: { x: number; z: number; r: number; ringOuter: number };
  length: number;
  /** The roundabout's other roads, their headings out from the island (../drive3d/route.ts Route.arms). */
  arms?: number[];
}

export interface Placement { zone: Zone; chunk: string; x: number; z: number; h: number; mirror: boolean }

export type PlaceId = "home" | "shop" | "barber" | "showroom" | "boutique" | "compound" | "stadium" | "casino";
export interface WorldPlace { id: PlaceId; x: number; z: number; h: number; zone: Zone | "junction"; /** drawn on the map now (phase 1) or only placed */ drawn: boolean }

export interface WorldMap {
  area: AreaTypeId;
  seed: number;
  districts: Placement[];
  places: WorldPlace[];
  /** The two roads off the junction the drive does not take (where the stadium and casino dock). */
  arms: { x0: number; z0: number; x1: number; z1: number }[];
}

/** The drive's road: half its width; its pavements on your street (scene.ts). */
export const DRIVE_ROAD_HALF = 3.5;
export const DRIVE_PAVE = 2.2;
/** The drive's own front row of houses on your street reaches this far from the road line (scene.ts house()). */
export const HOME_CORRIDOR = 24;
/** The centre's pavements, drawn by the map along the drive's road (the drive draws its own only on your street). */
export const CENTRE_PAVE = 2.4;
export const CENTRE_LANE_S = 60;

/** How far from the road features are kept, by quality (the fog hides the rest: drive scene FOG 68/85/120). */
export const REACH = { low: 95, medium: 125, high: 170 } as const;

// ── the route's districts ──

/** Which district each route point is in: your street = home; the roundabout, the link and the first
 *  CENTRE_LANE_S m of the lane beside it = centre; the rest = country. */
export function routeZones(R: RouteLike): Zone[] {
  const linkS = R.pts.filter((p) => p.kind === "link").map((p) => p.s);
  const lo = linkS.length ? Math.min(...linkS) : -1e9, hi = linkS.length ? Math.max(...linkS) + 1 : -1e9;
  return R.pts.map((p) => {
    if (p.kind === "street") return "home";
    if (p.kind === "roundabout" || p.kind === "link") return "centre";
    if (p.kind === "lane" && linkS.length && (Math.abs(p.s - hi) <= CENTRE_LANE_S || Math.abs(p.s - lo) <= CENTRE_LANE_S)) return "centre";
    return "country";
  });
}

const fwdOf = (h: number): [number, number] => [Math.sin(h), Math.cos(h)];
const leftOf = (h: number): [number, number] => [Math.cos(h), -Math.sin(h)];

function hash(n: number) { let s = (n * 2654435761) % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/**
 * The map for a route, an area type and a seed. Lays each district's chunk along the route:
 *  home    — the anchor on your street, from the end away from the junction, toward it;
 *  centre  — the anchor on the road out of the junction (the high street starts at the roundabout);
 *  country — the box's middle on the middle of the lane, moved sideways by the seed.
 */
export function worldMapFor(R: RouteLike, area: AreaTypeId, seed = 1, anchorLen: Partial<Record<Zone, number>> = {}, chunks?: Record<string, ChunkFile>): WorldMap {
  const A = AREA_TYPES[builtOr(area)];
  const rnd = hash(seed + 17);
  const P = R.pts;
  const zones = routeZones(R);
  const I = R.island;
  const dIsl = (i: number) => Math.hypot(P[i].x - I.x, P[i].z - I.z);
  const idx = (z: Zone) => P.map((_, i) => i).filter((i) => zones[i] === z);
  const districts: Placement[] = [];
  // home: the street, from its far end toward the junction
  const street = P.map((p, i) => (p.kind === "street" ? i : -1)).filter((i) => i >= 0);
  if (street.length) {
    const a = street[0], b = street[street.length - 1];
    const far = dIsl(a) > dIsl(b) ? a : b, near = far === a ? b : a;
    const h = Math.atan2(P[near].x - P[far].x, P[near].z - P[far].z);
    const len = Math.hypot(P[near].x - P[far].x, P[near].z - P[far].z);
    const shift = Math.max(0, Math.min(120, ((anchorLen.home ?? 300) - len) / 2));
    const [fx, fz] = fwdOf(h);
    districts.push({ zone: "home", chunk: A.chunks.home, x: P[far].x - fx * shift, z: P[far].z - fz * shift, h, mirror: (seed & 1) === 1 });
  }
  // centre: from the junction's side of the link, away from it
  const link = P.map((p, i) => (p.kind === "link" ? i : -1)).filter((i) => i >= 0);
  if (link.length) {
    const a = link[0], b = link[link.length - 1];
    const jn = dIsl(a) < dIsl(b) ? a : b, out = jn === a ? b : a;
    const h = Math.atan2(P[out].x - P[jn].x, P[out].z - P[jn].z);
    const [fx, fz] = fwdOf(h);
    // the stretch of the high street with the most buildings on it starts where the road leaves the junction
    let s0 = 25;
    const C = chunks?.[A.chunks.centre];
    if (C) {
      let best = -1;
      const span = (C.anchorLen || 2000) / 10;
      for (let t = 0; t <= Math.max(0, span - 60); t += 5) {
        let n = 0;
        for (const b of C.bldg) for (let i = 5; i + 1 < b.length; i += 2) { const x = b[i] / 10, z = b[i + 1] / 10; if (Math.abs(x) < 16 && z > t + 10 && z < t + 90) { n++; break; } }
        if (n > best) { best = n; s0 = t; }
      }
    }
    districts.push({ zone: "centre", chunk: A.chunks.centre, x: P[jn].x - fx * s0, z: P[jn].z - fz * s0, h, mirror: (seed & 2) === 2 });
  }
  // country: the middle of the country stretch, moved sideways
  const cty = idx("country");
  if (cty.length) {
    const m = cty[Math.floor(cty.length / 2)];
    const h = P[m].h; const [lx, lz] = leftOf(h), [fx, fz] = fwdOf(h);
    // with the chunk in hand: of a few spots, one of the three with the most of the country (woods, farms,
    // hedgerows) near the road, by the seed; without it, a seeded spot
    const C = chunks?.[A.chunks.country];
    let best = { side: (rnd() - 0.5) * 160, along: 0, turn: (rnd() - 0.5) * 1.2, score: 0 };
    if (C) {
      const near = cty.filter((_, k) => k % 8 === 0).map((i) => P[i]);
      const feats: [number, number][] = [];
      for (const b of C.bldg) feats.push([b[5], b[6]]);
      for (let i = 0; i < C.trees.length; i += 9) feats.push([C.trees[i], C.trees[i + 1]]);
      const tries: (typeof best)[] = [];
      for (const side of [-260, -180, -110, -50, 0, 50, 110, 180, 260]) for (const along of [-150, 0, 150]) for (const turn of [-0.7, 0, 0.7]) {
        const hh = h + turn, [ax, az] = leftOf(hh), [bx, bz] = fwdOf(hh), mm = (seed & 4) === 4 ? -1 : 1;
        const ox = P[m].x + lx * side + fx * along, oz = P[m].z + lz * side + fz * along;
        let score = 0;
        for (const [cx, cz] of feats) {
          const x = cx * 0.1 * mm, z = cz * 0.1; const wx = ox + ax * x + bx * z, wz = oz + az * x + bz * z;
          let d = Infinity; for (const p of near) d = Math.min(d, Math.hypot(p.x - wx, p.z - wz));
          if (d > 16 && d < 90) score++;
        }
        tries.push({ side, along, turn, score });
      }
      tries.sort((a, b) => b.score - a.score);
      best = tries[Math.floor(rnd() * Math.min(3, tries.length))];
    }
    const ox = P[m].x + lx * best.side + fx * best.along, oz = P[m].z + lz * best.side + fz * best.along;
    districts.push({ zone: "country", chunk: A.chunks.country, x: ox, z: oz, h: h + best.turn, mirror: (seed & 4) === 4 });
  }
  // the junction's other two roads (the drive's scene draws them 40 m long: drive3d/scene.ts)
  const rs = P.find((p) => p.kind === "roundabout");
  const arms: WorldMap["arms"] = [];
  if (rs) for (const ha of R.arms ?? [rs.h + Math.PI / 2, rs.h - Math.PI / 2]) {
    const [dx, dz] = fwdOf(ha);
    arms.push({ x0: I.x + dx * (I.ringOuter - 2), z0: I.z + dz * (I.ringOuter - 2), x1: I.x + dx * (I.ringOuter + 38), z1: I.z + dz * (I.ringOuter + 38) });
  }
  const places: WorldPlace[] = [];
  if (street.length) {
    // your house: the first on the left of your street (drive3d/scene.ts GATE_S, set back 15.2 m)
    const s0 = P[street[0]];
    const [lx, lz] = leftOf(s0.h);
    const p6 = P[Math.min(street[street.length - 1], street[0] + 6)];
    places.push({ id: "home", x: p6.x + lx * 15.2, z: p6.z + lz * 15.2, h: s0.h - Math.PI / 2, zone: "home", drawn: true });
  }
  const end = P[P.length - 1];
  places.push({ id: "compound", x: end.x, z: end.z, h: end.h, zone: "country", drawn: true });
  if (arms[0]) places.push({ id: "stadium", x: arms[0].x1, z: arms[0].z1, h: 0, zone: "junction", drawn: false });
  if (arms[1]) places.push({ id: "casino", x: arms[1].x1, z: arms[1].z1, h: 0, zone: "junction", drawn: false });
  return { area: A.id, seed, districts, places, arms };
}

// ── the layout: each district's chunk, in the world, cut round the drive ──

export interface LRoad { kind: string; w: number; pave: number; pts: number[] }
export interface LArea { kind: string; ring: number[] }
export interface LBldg { use: number; levels: number; roof: number; ridge: [number, number]; tint: number; ring: number[]; near: boolean; /** where the nearest road is (for the door) */ road: [number, number] | null }
export interface LTree { x: number; z: number; pine: boolean; d: number }
export interface LLamp { x: number; z: number; ax: number; az: number }
export interface LBarrier { kind: string; pts: number[] }
export interface ZoneLayout { roads: LRoad[]; areas: LArea[]; bldg: LBldg[]; barriers: LBarrier[]; trees: LTree[]; lamps: LLamp[]; /** pavements the map adds along the drive's road (centre) */ pave: number[][] }

export interface Layout {
  map: WorldMap;
  zones: Record<Zone, ZoneLayout>;
  /** The district of a route distance s. */
  zoneAt: (s: number) => Zone;
  /** Is a map road within r m of (x, z)? (the drive drops a front-row house where a side road comes in) */
  roadNear: (x: number, z: number, r: number) => boolean;
  /** Every place's feature counts (for the test and the stats). */
  counts: Record<Zone, { roads: number; bldg: number; trees: number; lamps: number; areas: number; barriers: number }>;
}

export interface LayoutOpts {
  reach?: number;
  /** cap on trees per district (nearest first) */
  maxTrees?: number;
  /** cap on buildings per district (nearest first) */
  maxBldg?: number;
  /** Your street's corridor (m from the road line) kept clear of the map's buildings: the drive's own front row
   *  stands there (HOME_CORRIDOR). A backdrop with no front row of its own passes 0. */
  homeCorridor?: number;
  /** Keep the map's own roads, the anchor too (a backdrop: there is no drive road to lay on top). */
  keepRoads?: boolean;
  /** Boxes kept empty ([x0, z0, x1, z1]): a set's own house and garden. */
  clear?: [number, number, number, number][];
}

/** Distance from (x, z) to the route, and whether the nearest point lies inside a segment (not past an end). */
class RouteDist {
  private segs: number[] = [];
  private grid = new Map<string, number[]>();
  private coarse: number[] = [];
  private zoneOfSeg: Zone[] = [];
  constructor(R: RouteLike, zones: Zone[], private cell = 24, private pad = 28) {
    const P = R.pts;
    for (let i = 0; i < P.length - 1; i += 1) {
      const k = this.segs.length / 4;
      this.segs.push(P[i].x, P[i].z, P[i + 1].x, P[i + 1].z);
      this.zoneOfSeg.push(zones[i]);
      const x0 = Math.min(P[i].x, P[i + 1].x) - pad, x1 = Math.max(P[i].x, P[i + 1].x) + pad;
      const z0 = Math.min(P[i].z, P[i + 1].z) - pad, z1 = Math.max(P[i].z, P[i + 1].z) + pad;
      for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++) for (let gz = Math.floor(z0 / cell); gz <= Math.floor(z1 / cell); gz++) {
        const key = `${gx},${gz}`; let l = this.grid.get(key); if (!l) { l = []; this.grid.set(key, l); } l.push(k);
      }
    }
    for (let i = 0; i < P.length; i += 6) this.coarse.push(i);
    if (this.coarse[this.coarse.length - 1] !== P.length - 1) this.coarse.push(P.length - 1);
    this.P = P;
  }
  private P: RouteLike["pts"];
  private seg(k: number, x: number, z: number): [number, number] {
    const ax = this.segs[k * 4], az = this.segs[k * 4 + 1], bx = this.segs[k * 4 + 2], bz = this.segs[k * 4 + 3];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0;
    const tc = Math.max(0, Math.min(1, t));
    return [Math.hypot(x - ax - dx * tc, z - az - dz * tc), t];
  }
  /** Near distance (≤ pad; else Infinity), and whether it is beside the road rather than past its ends. */
  near(x: number, z: number): { d: number; inside: boolean; px: number; pz: number; s: number; side: number } {
    const l = this.grid.get(`${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`);
    let d = Infinity, inside = false, px = x, pz = z, sAt = 0, side = 0;
    const last = this.segs.length / 4 - 1;
    if (l) for (const k of l) {
      const [dd, t] = this.seg(k, x, z);
      if (dd < d) {
        d = dd; inside = !((k === 0 && t < 0) || (k === last && t > 1));
        const tc = Math.max(0, Math.min(1, t)), ax = this.segs[k * 4], az = this.segs[k * 4 + 1];
        const bx = this.segs[k * 4 + 2], bz = this.segs[k * 4 + 3];
        px = ax + (bx - ax) * tc; pz = az + (bz - az) * tc;
        sAt = this.P[k].s + Math.hypot(bx - ax, bz - az) * tc;
        side = Math.sign((x - ax) * (bz - az) - (z - az) * (bx - ax)) * -1;
      }
    }
    return { d, inside, px, pz, s: sAt, side };
  }
  /** Far distance and district (coarse: every 6th point). */
  far(x: number, z: number): { d: number; zone: Zone } {
    let best = Infinity, bi = 0;
    for (const i of this.coarse) { const p = this.P[i]; const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; bi = i; } }
    return { d: best, zone: this.zoneOfSeg[Math.min(bi, this.zoneOfSeg.length - 1)] };
  }
}

function segDist(x: number, z: number, ax: number, az: number, bx: number, bz: number): [number, number] {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0;
  const tc = Math.max(0, Math.min(1, t));
  return [Math.hypot(x - ax - dx * tc, z - az - dz * tc), t];
}

/** Lay every district's chunk out in the world and cut it round the drive (see the header). */
export function layoutWorld(map: WorldMap, chunks: Record<string, ChunkFile>, R: RouteLike, opts: LayoutOpts = {}): Layout {
  const reach = opts.reach ?? REACH.medium;
  const HC = opts.homeCorridor ?? HOME_CORRIDOR;
  const inClear = (x: number, z: number) => !!opts.clear?.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
  const zonesR = routeZones(R);
  const RD = new RouteDist(R, zonesR);
  const I = R.island;
  const empty = (): ZoneLayout => ({ roads: [], areas: [], bldg: [], barriers: [], trees: [], lamps: [], pave: [] });
  const zones: Record<Zone, ZoneLayout> = { home: empty(), centre: empty(), country: empty() };
  // the street's far end, extended: your house's own corridor carries on a little behind the car
  const street = R.pts.filter((p) => p.kind === "street");
  let ext: [number, number, number, number] | null = null;
  if (street.length) {
    const a = street[0], b = street[street.length - 1];
    const far = Math.hypot(a.x - I.x, a.z - I.z) > Math.hypot(b.x - I.x, b.z - I.z) ? a : b, near = far === a ? b : a;
    const L = Math.hypot(near.x - far.x, near.z - far.z) || 1;
    ext = [far.x, far.z, far.x - (near.x - far.x) / L * 16, far.z - (near.z - far.z) / L * 16];
  }
  const armD = (x: number, z: number) => Math.min(Infinity, ...map.arms.map((a) => segDist(x, z, a.x0, a.z0, a.x1, a.z1)).filter(([, t]) => t >= -0.02 && t <= 1.02).map(([d]) => d));
  const islD = (x: number, z: number) => Math.hypot(x - I.x, z - I.z);

  for (const pl of map.districts) {
    const C = chunks[pl.chunk];
    if (!C) continue;
    const Z = zones[pl.zone];
    const [fx, fz] = fwdOf(pl.h), [lx, lz] = leftOf(pl.h);
    const m = pl.mirror ? -1 : 1;
    const W = (cx: number, cz: number): [number, number] => { const x = cx * 0.1 * m, z = cz * 0.1; return [pl.x + lx * x + fx * z, pl.z + lz * x + fz * z]; };
    const ringOf = (a: number[], from: number) => { const out: number[] = []; for (let i = from; i + 1 < a.length; i += 2) { const [x, z] = W(a[i], a[i + 1]); out.push(x, z); } return out; };
    const mine = (x: number, z: number) => { const f = RD.far(x, z); return f.zone === pl.zone && f.d <= reach; };
    const corridor = pl.zone === "home" ? HC : pl.zone === "centre" ? DRIVE_ROAD_HALF + CENTRE_PAVE + 0.4 : 13;
    /** On the drive's road or too near it (pad), the roundabout (ring margin) or the junction's arms (arm margin). */
    const cut = (x: number, z: number, pad: number, margin = 0) => {
      if (inClear(x, z)) return true;
      if (RD.near(x, z).d < pad) return true;
      if (islD(x, z) < I.ringOuter + margin + 0.5) return true;
      if (armD(x, z) < DRIVE_ROAD_HALF + 0.4 + margin) return true;
      return false;
    };
    // ── roads: densify to 2 m, drop what lies on the drive's road (the anchor: anything beside it) ──
    const anchors = new Set(C.anchorRoads ?? []);
    C.roads.forEach((r, ri) => {
      const [name, wdm, pdm] = C.roadKinds[r[0]];
      const pts = ringOf(r, 1);
      const dense: number[] = [];
      for (let i = 0; i + 3 < pts.length; i += 2) {
        const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
        for (let k = 0; k < n; k++) dense.push(ax + (bx - ax) * k / n, az + (bz - az) * k / n);
      }
      if (pts.length >= 2) dense.push(pts[pts.length - 2], pts[pts.length - 1]);
      const pad = anchors.has(ri) ? 14 : DRIVE_ROAD_HALF + 0.4;
      let run: number[] = [];
      const flush = () => { if (run.length >= 4) Z.roads.push({ kind: name, w: wdm / 10, pave: pl.zone === "country" ? 0 : pdm / 10, pts: run }); run = []; };
      for (let i = 0; i < dense.length; i += 2) {
        const x = dense[i], z = dense[i + 1];
        const n = RD.near(x, z);
        const drop = (!opts.keepRoads && n.d < pad && (n.inside || n.d < 0.6)) || inClear(x, z) || islD(x, z) < I.ringOuter + 0.3 || armD(x, z) < DRIVE_ROAD_HALF + 0.3 || !mine(x, z);
        if (drop) flush(); else run.push(x, z);
      }
      flush();
    });
    // ── ground areas (greens, fields, woods, car parks): whole, if their middle is this district's ──
    for (const a of C.areas) {
      const ring = ringOf(a, 1);
      let cx = 0, cz = 0; for (let i = 0; i < ring.length; i += 2) { cx += ring[i]; cz += ring[i + 1]; } cx /= ring.length / 2; cz /= ring.length / 2;
      if (ring.length >= 6 && mine(cx, cz) && !inClear(cx, cz)) Z.areas.push({ kind: C.areaKinds[a[0]], ring });
    }
    // ── buildings: not in the corridor, the junction or the arms; this district's ──
    for (const b of C.bldg) {
      const ring = ringOf(b, 5);
      if (pl.zone === "centre") {
        // the high street: a frontage that pokes into the pavement is moved back to it (the street stays lined);
        // one that straddles the road goes
        let worst = Infinity;
        for (let i = 0; i < ring.length; i += 2) worst = Math.min(worst, RD.near(ring[i], ring[i + 1]).d);
        if (worst < corridor) {
          let cx = 0, cz = 0; for (let i = 0; i < ring.length; i += 2) { cx += ring[i]; cz += ring[i + 1]; } cx /= ring.length / 2; cz /= ring.length / 2;
          const n = RD.near(cx, cz);
          if (n.d < 3 || !n.inside) continue;
          const ux = (cx - n.px) / n.d, uz = (cz - n.pz) / n.d, sh = corridor - worst + 0.15;
          for (let i = 0; i < ring.length; i += 2) { ring[i] += ux * sh; ring[i + 1] += uz * sh; }
        }
      }
      let cx = 0, cz = 0, bad = false, dmin = Infinity;
      for (let i = 0; i < ring.length; i += 2) {
        const x = ring[i], z = ring[i + 1]; cx += x; cz += z;
        if (cut(x, z, corridor, 4)) { bad = true; break; }
        if (ext && pl.zone === "home" && segDist(x, z, ...ext)[0] < HC) { bad = true; break; }
        dmin = Math.min(dmin, RD.far(x, z).d);
      }
      if (bad) continue;
      cx /= ring.length / 2; cz /= ring.length / 2;
      if (!mine(cx, cz)) continue;
      const rr = b[3] * Math.PI / 180; // the ridge as a heading in the chunk frame
      const [rx, rz] = [Math.sin(rr) * m, Math.cos(rr)];
      Z.bldg.push({ use: b[0], levels: b[1], roof: b[2], ridge: [lx * rx + fx * rz, lz * rx + fz * rz], tint: b[4], ring, near: dmin < 60, road: null });
    }
    // ── the high street: the first row of buildings is drawn up to the pavement, one per stretch of kerb, so the
    // road through the centre is lined (real footprints, moved, never overlapping one another along the kerb) ──
    if (pl.zone === "centre") {
      const mineB = Z.bldg.slice(-1e6);
      const info = mineB.map((b) => {
        let dmin = Infinity, s0 = Infinity, s1 = -Infinity, sideSum = 0, nx = 0, nz = 0;
        for (let i = 0; i < b.ring.length; i += 2) {
          const n = RD.near(b.ring[i], b.ring[i + 1]);
          if (!isFinite(n.d)) continue;
          s0 = Math.min(s0, n.s); s1 = Math.max(s1, n.s); sideSum += n.side;
          if (n.d < dmin) { dmin = n.d; nx = (b.ring[i] - n.px) / (n.d || 1); nz = (b.ring[i + 1] - n.pz) / (n.d || 1); }
        }
        return { b, dmin, s0, s1, side: Math.sign(sideSum), nx, nz };
      }).filter((o) => isFinite(o.dmin)).sort((a, b) => a.dmin - b.dmin);
      const taken: { side: number; s0: number; s1: number }[] = [];
      const free = (o: (typeof info)[number]) => !taken.some((t) => t.side === o.side && o.s0 < t.s1 - 0.5 && o.s1 > t.s0 + 0.5);
      for (const o of info) {
        if (o.dmin <= corridor + 0.4) { taken.push(o); continue; }
        if (o.dmin > 48 || o.s1 - o.s0 > 40 || !free(o)) continue;
        const sh = o.dmin - corridor - 0.15;
        const moved = o.b.ring.map((v, i) => v - (i % 2 ? o.nz : o.nx) * sh);
        let ok = true;
        for (let i = 0; i < moved.length; i += 2) if (cut(moved[i], moved[i + 1], corridor - 0.1, 4)) { ok = false; break; }
        if (!ok) continue;
        o.b.ring.splice(0, o.b.ring.length, ...moved);
        o.b.near = true;
        taken.push(o);
      }
      // the kerb's row: most houses on a high street have a shop downstairs
      for (const t of taken) { const o = t as (typeof info)[number]; if (o.b && o.b.use === 0 && o.b.levels >= 2 && o.b.tint % 5 < 3) o.b.use = 1; }
    }
    // ── hedges, walls, fences: densified, cut like the roads, with a wider berth ──
    for (const br of C.barriers) {
      const pts = ringOf(br, 1);
      let run: number[] = [];
      const flush = () => { if (run.length >= 4) Z.barriers.push({ kind: C.barrierKinds[br[0]], pts: run }); run = []; };
      for (let i = 0; i + 1 < pts.length; i += 2) {
        const nx = i + 3 < pts.length ? pts[i + 2] : pts[i], nz = i + 3 < pts.length ? pts[i + 3] : pts[i + 1];
        const n = Math.max(1, Math.ceil(Math.hypot(nx - pts[i], nz - pts[i + 1]) / 3));
        for (let k = 0; k < (i + 3 < pts.length ? n : 1); k++) {
          const x = pts[i] + (nx - pts[i]) * k / n, z = pts[i + 1] + (nz - pts[i + 1]) * k / n;
          if (cut(x, z, pl.zone === "home" ? HC - 2 : DRIVE_ROAD_HALF + 2.6, 2) || !mine(x, z)) flush(); else run.push(x, z);
        }
      }
      flush();
    }
    // ── trees and lamps ──
    const style = AREA_TYPES[map.area].style;
    const treeGreen = style.green;
    const tr = C.trees;
    for (let i = 0, k = 0; i + 2 < tr.length; i += 3, k++) {
      // the area's greenery: a leafy area keeps every tree and adds none; a bare one drops some
      if (treeGreen < 1 && ((k * 7919) % 100) / 100 > treeGreen) continue;
      const [x, z] = W(tr[i], tr[i + 1]);
      if (cut(x, z, pl.zone === "home" ? HC - 3 : DRIVE_ROAD_HALF + 2.8, 3) || !mine(x, z)) continue;
      Z.trees.push({ x, z, pine: tr[i + 2] === 1, d: RD.far(x, z).d });
    }
    const lp = C.lamps;
    for (let i = 0; i + 1 < lp.length; i += 2) {
      const [x, z] = W(lp[i], lp[i + 1]);
      if (cut(x, z, pl.zone === "home" ? HC - 2 : DRIVE_ROAD_HALF + 0.3, 1) || !mine(x, z)) continue;
      Z.lamps.push({ x, z, ax: x, az: z });
    }
  }
  // the arm of each lamp and the door of each house: toward the nearest map road (or the drive's road)
  for (const zn of ZONES) {
    const Z = zones[zn];
    const grid = new Map<string, number[]>();
    const put = (x: number, z: number) => { const key = `${Math.floor(x / 20)},${Math.floor(z / 20)}`; let l = grid.get(key); if (!l) { l = []; grid.set(key, l); } l.push(x, z); };
    for (const r of Z.roads) for (let i = 0; i + 1 < r.pts.length; i += 2) put(r.pts[i], r.pts[i + 1]);
    // the drive's own road too (the high street's shopfronts face it)
    for (const p of R.pts) put(p.x, p.z);
    const nearestRoad = (x: number, z: number, maxR = 40): [number, number] | null => {
      let best = maxR, out: [number, number] | null = null;
      const gx = Math.floor(x / 20), gz = Math.floor(z / 20);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const l = grid.get(`${gx + a},${gz + b}`); if (!l) continue;
        for (let i = 0; i < l.length; i += 2) { const d = Math.hypot(l[i] - x, l[i + 1] - z); if (d < best) { best = d; out = [l[i], l[i + 1]]; } }
      }
      return out;
    };
    for (const L of Z.lamps) { const n = nearestRoad(L.x, L.z, 12); if (n) { L.ax = n[0]; L.az = n[1]; } }
    for (const b of Z.bldg) {
      let cx = 0, cz = 0; for (let i = 0; i < b.ring.length; i += 2) { cx += b.ring[i]; cz += b.ring[i + 1]; } cx /= b.ring.length / 2; cz /= b.ring.length / 2;
      b.road = nearestRoad(cx, cz, 30);
    }
    // caps: nearest the road first
    if (opts.maxTrees != null && Z.trees.length > opts.maxTrees) Z.trees = Z.trees.sort((a, b) => a.d - b.d).slice(0, opts.maxTrees);
    if (opts.maxBldg != null && Z.bldg.length > opts.maxBldg) Z.bldg = Z.bldg.filter((b) => b.near).concat(Z.bldg.filter((b) => !b.near)).slice(0, opts.maxBldg);
  }
  // the centre's pavements along the drive's road (both sides), as strips of the road line
  {
    const P = R.pts;
    let run: number[] | null = null;
    const runs: number[][] = [];
    for (let i = 0; i < P.length; i++) {
      const inC = zonesR[i] === "centre" && P[i].kind !== "roundabout";
      if (inC) { (run ??= []).push(i); } else if (run) { runs.push(run); run = null; }
    }
    if (run) runs.push(run);
    for (const rr of runs) for (const side of [1, -1]) {
      const strip: number[] = [];
      for (const i of rr) { const p = P[i]; const [ax, az] = leftOf(p.h); strip.push(p.x + ax * side * DRIVE_ROAD_HALF, p.z + az * side * DRIVE_ROAD_HALF, p.x + ax * side * (DRIVE_ROAD_HALF + CENTRE_PAVE), p.z + az * side * (DRIVE_ROAD_HALF + CENTRE_PAVE)); }
      if (strip.length >= 8) zones.centre.pave.push(strip);
    }
    // lamps along them, every 28 m, alternating
    let k = 0;
    for (const rr of runs) for (let j = 4; j < rr.length; j += 14) {
      const p = P[rr[j]]; const side = k++ % 2 ? 1 : -1; const [ax, az] = leftOf(p.h);
      zones.centre.lamps.push({ x: p.x + ax * side * (DRIVE_ROAD_HALF + 0.5), z: p.z + az * side * (DRIVE_ROAD_HALF + 0.5), ax: p.x, az: p.z });
    }
  }
  // the high street's places: the four shop-fronts nearest the drive's road in the centre
  {
    const shops = zones.centre.bldg.map((b) => {
      let cx = 0, cz = 0; for (let i = 0; i < b.ring.length; i += 2) { cx += b.ring[i]; cz += b.ring[i + 1]; } cx /= b.ring.length / 2; cz /= b.ring.length / 2;
      return { b, cx, cz, d: RD.far(cx, cz).d };
    }).filter((s) => s.d < 30).sort((a, b) => (a.b.use === 1 ? 0 : 1) - (b.b.use === 1 ? 0 : 1) || a.d - b.d);
    (["shop", "barber", "showroom", "boutique"] as PlaceId[]).forEach((id, i) => {
      const s = shops[i];
      if (s) map.places.push({ id, x: s.cx, z: s.cz, h: 0, zone: "centre", drawn: true });
    });
  }
  // the grid of map roads on your street (the drive drops a front-row house where one comes in)
  const rg = new Map<string, number[]>();
  for (const r of zones.home.roads) for (let i = 0; i + 1 < r.pts.length; i += 2) {
    const key = `${Math.floor(r.pts[i] / 16)},${Math.floor(r.pts[i + 1] / 16)}`; let l = rg.get(key); if (!l) { l = []; rg.set(key, l); } l.push(r.pts[i], r.pts[i + 1], r.w / 2);
  }
  const roadNear = (x: number, z: number, r: number) => {
    const gx = Math.floor(x / 16), gz = Math.floor(z / 16);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const l = rg.get(`${gx + a},${gz + b}`); if (!l) continue;
      for (let i = 0; i < l.length; i += 3) if (Math.hypot(l[i] - x, l[i + 1] - z) < r + l[i + 2]) return true;
    }
    return false;
  };
  const sOf = R.pts.map((p) => p.s);
  const zoneAt = (s: number) => {
    let lo = 0, hi = sOf.length - 1;
    while (hi - lo > 1) { const mm = (lo + hi) >> 1; if (sOf[mm] <= s) lo = mm; else hi = mm; }
    return zonesR[lo];
  };
  const counts = {} as Layout["counts"];
  for (const zn of ZONES) { const Z = zones[zn]; counts[zn] = { roads: Z.roads.length, bldg: Z.bldg.length, trees: Z.trees.length, lamps: Z.lamps.length, areas: Z.areas.length, barriers: Z.barriers.length }; }
  return { map, zones, zoneAt, roadNear, counts };
}

/**
 * The drive BACK runs the same roads the other way, but its route starts at its own origin (the compound
 * end). The map is always laid along the drive IN; this is the move from the IN frame to a leg's frame, so the
 * way home shows the very same houses. `sToIn` turns a distance along the back leg into one along the IN.
 */
export interface LegFrame { rotY: number; x: number; z: number; toLeg: (x: number, z: number) => [number, number]; toIn: (x: number, z: number) => [number, number]; sToIn: (s: number) => number }
export function legFrame(Rin: RouteLike, startS: number): LegFrame {
  const P = Rin.pts;
  let a = P[0]; for (const p of P) if (Math.abs(p.s - startS) < Math.abs(a.s - startS)) a = p;
  const th = -(a.h + Math.PI);
  const c = Math.cos(th), s = Math.sin(th);
  // three's rotation.y by th: (x, z) -> (x c + z s, -x s + z c)
  const rot = (x: number, z: number): [number, number] => [x * c + z * s, -x * s + z * c];
  const [tx, tz] = rot(-a.x, -a.z);
  return {
    rotY: th, x: tx, z: tz,
    toLeg: (x, z) => { const [rx, rz] = rot(x, z); return [rx + tx, rz + tz]; },
    toIn: (x, z) => { const dx = x - tx, dz = z - tz; return [dx * c - dz * s, dx * s + dz * c]; },
    sToIn: (sb) => a.s - sb,
  };
}

/** A club's map seed: the same layout every visit, a different one per club (a transfer reshuffles it). */
export function mapSeedOf(club: string): number {
  let h = 2166136261;
  for (let i = 0; i < club.length; i++) { h ^= club.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 997 + 1;
}
