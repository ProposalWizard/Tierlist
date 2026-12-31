/**
 * WHERE THE TOWN'S HOUSES STAND (driving step 2, 31 Dec 2026; docs/plans/CITY_BUILD.md). Harry said yes to his own
 * street's look for the whole town, so every other street is built like it: a row of houses along each side, their
 * front gardens, the pavement, the road.
 *
 * The town keeps ITS OWN STREETS and stays built up where it was built up: a house goes along a road only where the map had
 * houses on that side. A house of the map that stands away from the roads (a second row, a farm's row) keeps its place and gets
 * a front from the same set. Nothing stands in a road, in a bay, in your street's plots or in another house.
 * Pure: no three.js, no drawing (./town.ts draws it).
 */
import { ROAD_HALF, type Route } from "./route";
import { FRONT_GARDEN, HALF_DEEP } from "./street";
import { lined, rowsOf, type Row, type SkinRoad } from "./roadSkin";

/** A road houses can stand along. `tar: false`: the drive's own road (its tarmac is laid elsewhere). */
export interface Frontage { pts: number[]; half: number; pave: number; tar: boolean; zone: string; kind: "town" | "drive" | "arm" | "ring" | "behind"; /** only this side has a pavement (the ring: its outside) */ only?: 1 | -1; road?: SkinRoad; /** as laid, with its mouths */ rows?: Row[] }
export interface TownBldg { use: number; levels: number; ring: number[] }
export interface Box2 { x: number; z: number; ry: number; hx: number; hz: number }
/** `garden`: it stands on a street with its front garden. `yard`: there is room for a back fence. */
export interface TownLot { x: number; z: number; ry: number; i: number; side: number; garden: boolean; yard: boolean; shop: boolean; /** a shop with nobody against its left (1) or right (2) end wall */ ends?: number; zone: string; half: number; pave: number }
/** A hall, a church, a shed, a barn: the map's own outline as a box, built plainly in the same bricks. */
export interface TownHall extends Box2 { use: number; levels: number; zone: string }
export interface TownPlan { lots: TownLot[]; halls: TownHall[] }

/** A plot's width along its street (metres), and its half. */
export const PLOT = 12.5;
const LOT_HX = 6.1;
const RANK = { drive: 0, behind: 1, town: 2, arm: 3, ring: 4 } as const;

/** Pavements: what the map says; a street of the town without one gets one where people live. */
export const paveOf = (r: SkinRoad, zone: string) => (r.pave > 0 ? Math.max(1.6, r.pave) : zone === "country" ? 0 : 1.8);

/** A laid street's middle line, without the points a straight line has anyway. */
const asLaid = (rows?: Row[]): number[] | null => { if (!rows || rows.length < 2) return null; const o: number[] = []; rows.forEach((w, i) => { const n = o.length, q = rows[i + 1]; if (n < 2 || !q) { o.push(w.x, w.z); return; } const ax = w.x - o[n - 2], az = w.z - o[n - 1], bx = q.x - w.x, bz = q.z - w.z; if (Math.abs(ax * bz - az * bx) > 0.008 * Math.hypot(ax, az) * Math.hypot(bx, bz) || Math.hypot(ax, az) > 24) o.push(w.x, w.z); }); return o; };

/** Every road houses can stand along: the town's, the drive's own road through the centre, the roundabout's other arms, the ring. */
export function frontages(R: Route, zones: { zone: string; roads: SkinRoad[] }[], zoneAt: (s: number) => string, behind: SkinRoad | null, runs?: Map<SkinRoad, Row[]>): Frontage[] {
  const out: Frontage[] = [];
  for (const { zone, roads } of zones) for (const r of roads) if (lined(r) && r.pts.length >= 4) out.push({ pts: asLaid(runs?.get(r)) ?? r.pts, half: r.w / 2, pave: r === behind ? Math.max(1.5, r.pave) : paveOf(r, zone), tar: true, zone, kind: r === behind ? "behind" : "town", road: r, rows: runs?.get(r) });
  // the drive's road: from the end of your street to the end of the centre, but not round the roundabout
  let run: number[] = [];
  const shut = () => { if (run.length >= 6) out.push({ pts: run, half: ROAD_HALF, pave: 2.4, tar: false, zone: "centre", kind: "drive" }); run = []; };
  for (const p of R.pts) {
    const on = p.kind !== "street" && p.kind !== "park" && Math.hypot(p.x - R.island.x, p.z - R.island.z) > R.island.ringOuter - 1 && (zoneAt(p.s) === "centre" || Math.hypot(p.x - R.island.x, p.z - R.island.z) < R.island.ringOuter + 26);
    if (!on) shut(); else if (!run.length || Math.hypot(p.x - run[run.length - 2], p.z - run[run.length - 1]) > 1.9) run.push(p.x, p.z);
  }
  shut();
  // the street behind your gate counts from your gate: its first house stands next to yours
  for (const f of out) if (f.kind === "behind" && Math.hypot(f.pts[0] - R.pts[0].x, f.pts[1] - R.pts[0].z) > Math.hypot(f.pts[f.pts.length - 2] - R.pts[0].x, f.pts[f.pts.length - 1] - R.pts[0].z)) { const q: number[] = []; for (let i = f.pts.length - 2; i >= 0; i -= 2) q.push(f.pts[i], f.pts[i + 1]); f.pts = q; }
  const I = R.island;
  for (const h of R.arms) out.push({ pts: [I.x + Math.sin(h) * (I.ringOuter - 1), I.z + Math.cos(h) * (I.ringOuter - 1), I.x + Math.sin(h) * (I.ringOuter + 37), I.z + Math.cos(h) * (I.ringOuter + 37)], half: ROAD_HALF, pave: 2, tar: false, zone: "centre", kind: "arm" });
  const ring: number[] = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; ring.push(I.x + Math.sin(a) * I.ringOuter, I.z + Math.cos(a) * I.ringOuter); }
  out.push({ pts: ring, half: 0, pave: 2.2, tar: false, zone: "centre", kind: "ring", only: -1 });
  return out;
}

const bound = (pts: number[]): [number, number, number, number] => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < pts.length; i += 2) { a = Math.min(a, pts[i]); b = Math.max(b, pts[i]); c = Math.min(c, pts[i + 1]); d = Math.max(d, pts[i + 1]); } return [a, b, c, d]; };
const inside = (b: number[], x: number, z: number, m: number) => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m;

/** Off a road's middle: how far to the nearest point of it. */
export function offLine(pts: number[], x: number, z: number): number {
  let b = Infinity;
  for (let i = 0; i + 3 < pts.length; i += 2) { const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return b;
}

const axes = (b: Box2) => { const c = Math.cos(b.ry), s = Math.sin(b.ry); return { u: [c, -s] as const, v: [s, c] as const }; };
/** Do two boxes overlap by more than `slack`? */
export function overlap(a: Box2, b: Box2, slack = 0.05): boolean {
  const A = axes(a), B = axes(b), dx = b.x - a.x, dz = b.z - a.z;
  for (const [x, z] of [A.u, A.v, B.u, B.v]) {
    const r = Math.abs(A.u[0] * x + A.u[1] * z) * a.hx + Math.abs(A.v[0] * x + A.v[1] * z) * a.hz + Math.abs(B.u[0] * x + B.u[1] * z) * b.hx + Math.abs(B.v[0] * x + B.v[1] * z) * b.hz;
    if (Math.abs(dx * x + dz * z) > r - slack) return false;
  }
  return true;
}
/** A footprint as a box: its longest wall gives the way it lies. */
export function boxOf(ring: number[]): Box2 {
  const n = ring.length / 2; let L = 0, h = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = ring[j * 2] - ring[i * 2], dz = ring[j * 2 + 1] - ring[i * 2 + 1], l = Math.hypot(dx, dz); if (l > L) { L = l; h = Math.atan2(-dz, dx); } }
  const c = Math.cos(h), s = Math.sin(h); let a = 1e9, b = -1e9, e = 1e9, f = -1e9;
  for (let i = 0; i < n; i++) { const x = ring[i * 2], z = ring[i * 2 + 1], u = x * c - z * s, v = x * s + z * c; a = Math.min(a, u); b = Math.max(b, u); e = Math.min(e, v); f = Math.max(f, v); }
  const u = (a + b) / 2, v = (e + f) / 2, hx = (b - a) / 2, hz = (f - e) / 2, x = u * c + v * s, z = -u * s + v * c;
  return hx >= hz ? { x, z, ry: h, hx, hz } : { x, z, ry: h + Math.PI / 2, hx: hz, hz: hx };
}
/** The point `x` along a box's front and `z` out of it. */
export const inBox = (b: { x: number; z: number; ry: number }, x: number, z: number): [number, number] => { const c = Math.cos(b.ry), s = Math.sin(b.ry); return [b.x + c * x + s * z, b.z - s * x + c * z]; };

export interface PlanInput {
  R: Route; roads: Frontage[];
  /** Lanes, tracks and paths: a house never stands on one. */
  ways: { pts: number[]; half: number; /** a footpath: the high street's shops may stand across it */ foot?: boolean }[];
  bldg: { zone: string; b: TownBldg }[];
  /** Plots already built on (your street). */
  taken: Box2[];
  /** A place's bay or anything else to keep clear of: x, z, reach. */
  clear: [number, number, number][];
}

export function planTown(o: PlanInput): TownPlan {
  const lots: TownLot[] = [], halls: TownHall[] = [], full: Box2[] = [...o.taken];
  const drive: number[] = []; for (const p of o.R.pts) if (!drive.length || Math.hypot(p.x - drive[drive.length - 2], p.z - drive[drive.length - 1]) > 2.9) drive.push(p.x, p.z);
  const live = o.bldg.filter((q) => q.b.use <= 2 && q.b.ring.length >= 6), I = o.R.island;
  const streets = o.roads.filter((f) => f.kind !== "ring" && f.kind !== "drive").map((f) => [f, bound(f.pts)] as const);
  /** Is this box clear of every road (its own is measured to the pavement's back edge) and every way? */
  const roadClear = (b: Box2, own: Frontage | null, lane = 0.6) => {
    const P: [number, number][] = [[b.x, b.z]]; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) P.push(inBox(b, u * b.hx, v * b.hz));
    for (const [x, z] of P) {
      if (offLine(drive, x, z) < ROAD_HALF + (own?.kind === "drive" ? own.pave - 0.2 : 2.3)) return false;
      if (Math.hypot(x - I.x, z - I.z) < I.ringOuter + 2.6) return false;
      for (const [f, b] of streets) if (inside(b, x, z, f.half + f.pave + 1) && offLine(f.pts, x, z) < f.half + f.pave + (f === own ? -0.25 : 0.4)) return false;
      for (const w of o.ways) if (!(w.foot && own?.kind === "drive") && offLine(w.pts, x, z) < w.half + lane) return false;
      for (const [cx, cz, r] of o.clear) if (Math.hypot(x - cx, z - cz) < r) return false;
    }
    return true;
  };
  const free = (b: Box2, slack = 0.05) => full.every((f) => (f.x - b.x) ** 2 + (f.z - b.z) ** 2 > 900 || !overlap(f, b, slack));
  // the drive's own road first (the shops), then the town's streets, the longest first
  const len = (f: Frontage) => { let l = 0; for (let i = 0; i + 3 < f.pts.length; i += 2) l += Math.hypot(f.pts[i + 2] - f.pts[i], f.pts[i + 3] - f.pts[i + 1]); return l; };
  const order = o.roads.filter((f) => f.kind !== "ring").sort((a, b) => RANK[a.kind] - RANK[b.kind] || len(b) - len(a));
  const yards: TownLot[] = [];
  for (const f of order) for (const side of [1, -1]) {
    const L = len(f), shop = f.kind === "drive", garden = shop ? 0.6 : FRONT_GARDEN, off = f.half + f.pave + garden + HALF_DEEP, at = (s: number) => { let q = s; for (let i = 0; i + 3 < f.pts.length; i += 2) { const dx = f.pts[i + 2] - f.pts[i], dz = f.pts[i + 3] - f.pts[i + 1], l = Math.hypot(dx, dz); if (q <= l || i + 5 >= f.pts.length) return { x: f.pts[i] + (dx * q) / l, z: f.pts[i + 1] + (dz * q) / l, h: Math.atan2(dx, dz) }; q -= l; } return { x: f.pts[0], z: f.pts[1], h: 0 }; };
    let i = 0;
    for (let s = 5.5; s < L - 4; ) {
      // the way the road runs over the width of the plot, not at one point of a bend
      const a = at(Math.max(0, s - 5)), b = at(Math.min(L, s + 5)), m = at(s), h = Math.atan2(b.x - a.x, b.z - a.z);
      const x = m.x + Math.cos(h) * off * side, z = m.z - Math.sin(h) * off * side, ry = h + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
      const house: Box2 = { x, z, ry, hx: shop ? 5 : LOT_HX, hz: HALF_DEEP }, plot: Box2 = { ...house, hz: HALF_DEEP + garden / 2 }; [plot.x, plot.z] = inBox(house, 0, garden / 2);
      const near = live.some(({ b: q }) => { for (let k = 0; k < q.ring.length; k += 2) if (Math.hypot(q.ring[k] - x, q.ring[k + 1] - z) < 13) return true; return false; });
      // (the high street, and your own block behind your gate, are built up whatever the map had)
      const mine = shop || f.kind === "behind" && Math.hypot(x - o.R.pts[0].x, z - o.R.pts[0].z) < 46;
      if ((near || mine) && free(plot) && roadClear(plot, f)) {
        const lot: TownLot = { x, z, ry, i, side, garden: !shop, yard: false, shop, zone: f.zone, half: f.half, pave: f.pave }; lots.push(lot); full.push(plot); if (!shop) yards.push(lot); i++; s += shop ? 10.05 : PLOT;
      } else s += shop ? 0.15 : 1;
    }
  }
  // what is left of the map's own houses, on their own ground
  let n = 0;
  const line = (x: number, z: number) => { let b = Infinity, w: [number, number] = [0, 0]; for (const f of [...o.roads, { pts: drive } as Frontage]) for (let i = 0; i + 1 < f.pts.length; i += 2) { const d = Math.hypot(f.pts[i] - x, f.pts[i + 1] - z); if (d < b) { b = d; w = [f.pts[i] - x, f.pts[i + 1] - z]; } } return w; };
  for (const { zone, b } of o.bldg) {
    if (b.ring.length < 6) continue; const q = boxOf(b.ring);
    if (b.use > 2) { if (free({ ...q, hx: q.hx - 0.4, hz: q.hz - 0.4 }) && roadClear(q, null, 0.1)) { halls.push({ ...q, use: b.use, levels: b.levels, zone }); full.push(q); } continue; }
    const k = Math.max(1, Math.round((q.hx * 2) / 12.3)), way = line(q.x, q.z), face = way[0] * Math.sin(q.ry) + way[1] * Math.cos(q.ry) >= 0 ? q.ry : q.ry + Math.PI;
    for (let j = 0; j < k; j++) {
      const [x, z] = inBox(q, (j - (k - 1) / 2) * 12.35, 0), box: Box2 = { x, z, ry: face, hx: LOT_HX, hz: HALF_DEEP + 0.4 };
      if (free(box) && roadClear(box, null, 0.3)) { lots.push({ x, z, ry: face, i: n++, side: 1, garden: false, yard: false, shop: false, zone, half: 0, pave: 0 }); full.push(box); }
    }
  }
  // which end walls of the shops can be seen
  for (const l of lots) if (l.shop) { l.ends = 0; for (const [side, bit] of [[-1, 1], [1, 2]]) { const [x, z] = inBox(l, side * 5.95, 0); if (!lots.some((q) => q !== l && inside2(q, x, z))) l.ends += bit; } }
  // a back garden with its fence, where nothing stands there
  for (const l of yards) { const y: Box2 = { x: 0, z: 0, ry: l.ry, hx: 6, hz: 2.6 }; [y.x, y.z] = inBox(l, 0, -HALF_DEEP - 3.2); if (free(y) && roadClear(y, null)) { l.yard = true; full.push(y); } }
  return { lots, halls };
}

// ═════════════════════════════════ the pavements ═════════════════════════════════

const inside2 = (l: TownLot, x: number, z: number) => { const c = Math.cos(l.ry), s = Math.sin(l.ry), dx = x - l.x, dz = z - l.z; return Math.abs(c * dx - s * dz) < (l.shop ? 5 : LOT_HX) + 0.2 && Math.abs(s * dx + c * dz) < HALF_DEEP; };

/** A few metres of pavement: its stones' own measure along the street (`u` across, `v` along, metres). */
export interface PaveBit { pos: number[]; nrm: number[]; uv: number[]; top: number }
export const PAVE_Y = 0.12;

/**
 * Raised pavements along every street with a kerb down to the road. They stop short of where another road comes in, and
 * from there the corner is laid as one piece, right round it from kerb to kerb (`corners`).
 */
export function townPaves(R: Route, roads: Frontage[]): PaveBit[] {
  const out: PaveBit[] = [], I = R.island, drive: number[] = [];
  for (const p of R.pts) if (!drive.length || Math.hypot(p.x - drive[drive.length - 2], p.z - drive[drive.length - 1]) > 1.9) drive.push(p.x, p.z);
  const cutters = [...roads.filter((f) => f.kind !== "ring" && f.kind !== "drive").map((f) => ({ f, pts: f.pts, half: f.half })), { f: null as Frontage | null, pts: drive, half: ROAD_HALF }].map((c) => ({ ...c, b: bound(c.pts) }));
  const NEAR = 3.4, CELL = 0.8, zone = new Set<number>(), mark = (x: number, z: number) => { const a = Math.floor(x / CELL), b = Math.floor(z / CELL), n = Math.ceil(4.4 / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= n * n) zone.add((a + i + 4096) * 8192 + b + j + 4096); };
  roads.forEach((f, k) => {
    if (f.pave <= 0) return;
    const rows = (f.rows ?? rowsOf(f.pts, f.half, f.pave, 0, () => false)), y = PAVE_Y + (k % 9) * 0.0011;
    const on = (x: number, z: number) => { // this near another road the corner takes over
      if (f.kind !== "ring" && Math.hypot(x - I.x, z - I.z) < I.ringOuter + NEAR) return true;
      for (const c of cutters) { if (c.f === f || (f.kind === "drive" && !c.f)) continue; if (f.kind === "behind" && !c.f && f.rows) continue; const h = c.half + NEAR; if (!inside(c.b, x, z, h + 1.8)) continue; if (offLine(c.pts, x, z) < h) return true;
        // where a street opens out into the one it meets
        const w = c.f?.rows; if (w) for (const q of w) if (q.half > c.half + 0.05 && Math.hypot(q.x - x, q.z - z) < q.half + NEAR) return true; }
      return false;
    };
    for (const side of [1, -1] as const) {
      if (f.only && f.only !== side) continue;
      type P = { x: number; z: number; nx: number; nz: number; half: number; w: number; s: number };
      const at = (a: Row, b: Row, t: number): P => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: a.nx + (b.nx - a.nx) * t, nz: a.nz + (b.nz - a.nz) * t, half: a.half + (b.half - a.half) * t, w: f.kind === "behind" ? Math.max(1.5, a.pave + (b.pave - a.pave) * t) : f.pave, s: (a.v + (b.v - a.v) * t) * 8 });
      const cut = (p: P) => [0.12, 0.5, 0.9].some((t) => on(p.x + p.nx * side * (p.half + p.w * t), p.z + p.nz * side * (p.half + p.w * t)));
      let run: P[] = [];
      const lay = () => {
        // straight stretches in long pieces, never longer than 12 m (each is drawn only when it is in the picture)
        const r: P[] = []; run.forEach((p, i) => { const q = r[r.length - 1], n = run[i + 1]; if (!q || !n || p.s - q.s > 10 || q.nx * n.nx + q.nz * n.nz < 0.9985 || Math.abs(p.half - n.half) > 0.02) r.push(p); }); run = [];
        if (r.length < 2 || r[r.length - 1].s - r[0].s < 0.8) return;
        let bit: PaveBit = { pos: [], nrm: [], uv: [], top: 0 }, from = r[0].s; const side_: [number[], number[], number[]] = [[], [], []];
        const E = (p: P, t: number, yy: number) => [p.x + p.nx * side * (p.half + p.w * t), yy, p.z + p.nz * side * (p.half + p.w * t)];
        const put = (to: [number[], number[], number[]], q: number[][], n: number[], uv: number[][]) => { const a = q[0], b = q[1], c = q[2], g = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], ok = g[0] * n[0] + g[1] * n[1] + g[2] * n[2] > 0; for (const i of ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { to[0].push(...q[i]); to[1].push(...n); to[2].push(...uv[i]); } };
        const shut = () => { if (!bit.pos.length) return; bit.top = bit.pos.length / 9; bit.pos.push(...side_[0]); bit.nrm.push(...side_[1]); bit.uv.push(...side_[2]); side_.forEach((q) => { q.length = 0; }); out.push(bit); bit = { pos: [], nrm: [], uv: [], top: 0 }; };
        for (let i = 0; i + 1 < r.length; i++) {
          const a = r[i], b = r[i + 1];
          put([bit.pos, bit.nrm, bit.uv], [E(a, 0, y), E(b, 0, y), E(b, 1, y), E(a, 1, y)], [0, 1, 0], [[0, a.s], [0, b.s], [b.w, b.s], [a.w, a.s]]);
          put(side_, [E(a, 0, 0), E(b, 0, 0), E(b, 0, y), E(a, 0, y)], [-a.nx * side, 0, -a.nz * side], [[0, a.s], [0, b.s], [0.12, b.s], [0.12, a.s]]);
          if (b.s - from > 9) { shut(); from = b.s; }
        }
        for (const [p, d] of [[r[0], -1], [r[r.length - 1], 1]] as const) put(side_, [E(p, 0, 0), E(p, 1, 0), E(p, 1, y), E(p, 0, y)], [-p.nz * d, 0, p.nx * d], [[0, 0], [p.w, 0], [p.w, 0.12], [0, 0.12]]);
        if (bit.pos.length) shut(); else if (out.length) { const l = out[out.length - 1]; l.pos.push(...side_[0]); l.nrm.push(...side_[1]); l.uv.push(...side_[2]); }
      };
      let was = false;
      for (let i = 0; i < rows.length; i++) {
        const p = at(rows[i], rows[i], 0), c = cut(p); if (c) mark(p.x + p.nx * side * (p.half + p.w / 2), p.z + p.nz * side * (p.half + p.w / 2));
        // the very spot where the other road starts or stops
        if (i && c !== was) { let a = 0, b = 1; for (let q = 0; q < 5; q++) { const m = (a + b) / 2; if (cut(at(rows[i - 1], rows[i], m)) === was) a = m; else b = m; } run.push(at(rows[i - 1], rows[i], was ? b : a)); if (c) lay(); }
        if (!c) run.push(p); was = c;
      }
      lay();
    }
  });
  corners(R, roads, zone, CELL, out);
  return out;
}

/** The corners: everywhere marked that is off every road and no further from one than its pavement is wide. */
function corners(R: Route, roads: Frontage[], zone: Set<number>, CELL: number, out: PaveBit[]) {
  type S = { x: number; z: number; half: number; pave: number };
  const I = R.island, shop = roads.filter((f) => f.kind === "drive"), lines: S[][] = roads.filter((f) => f.kind !== "ring" && f.kind !== "drive").map((f) => f.rows ? f.rows.map((q) => ({ x: q.x, z: q.z, half: q.half, pave: f.kind === "behind" ? Math.max(1.5, q.pave) : f.pave })) : f.pts.flatMap((x, i) => (i % 2 ? [] : [{ x, z: f.pts[i + 1], half: f.half, pave: f.pave }])));
  lines.push(R.pts.filter((_, i) => i % 2 === 0).map((p) => ({ x: p.x, z: p.z, half: ROAD_HALF, pave: p.kind === "street" ? 2.2 : shop.some((f) => offLine(f.pts, p.x, p.z) < 0.5) ? 2.4 : 0 })));
  const grid = new Map<number, [S, S][]>(), G = 10, key = (a: number, b: number) => (a + 512) * 1024 + b + 512;
  for (const l of lines) for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], m = 8; for (let x = Math.floor((Math.min(a.x, b.x) - m) / G); x <= Math.floor((Math.max(a.x, b.x) + m) / G); x++) for (let z = Math.floor((Math.min(a.z, b.z) - m) / G); z <= Math.floor((Math.max(a.z, b.z) + m) / G); z++) { const k = key(x, z), q = grid.get(k); if (q) q.push([a, b]); else grid.set(k, [[a, b]]); } }
  /** g: metres off the nearest road's edge; h: metres inside a pavement's back edge; t: the way that road runs. */
  type F = { x: number; z: number; g: number; h: number; t: number };
  const seen = new Map<number, F>(), field = (i: number, j: number): F => {
    const k = (i + 4096) * 8192 + j + 4096, was = seen.get(k); if (was) return was;
    const x = i * CELL, z = j * CELL, D = Math.hypot(x - I.x, z - I.z) - I.ringOuter, f: F = { x, z, g: D, h: 2.2 - D, t: Math.atan2(x - I.x, z - I.z) + Math.PI / 2 };
    for (const [a, b] of grid.get(key(Math.floor(x / G), Math.floor(z / G))) ?? []) { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)), d = Math.hypot(x - a.x - dx * u, z - a.z - dz * u) - a.half - (b.half - a.half) * u; if (d < f.g) { f.g = d; f.t = Math.atan2(dx, dz); } f.h = Math.max(f.h, a.pave > 0 ? a.pave - d : -9); }
    seen.set(k, f); return f;
  };
  const mix = (a: F, b: F, k: "g" | "h"): F => { const q = a[k] / (a[k] - b[k]); return { x: a.x + (b.x - a.x) * q, z: a.z + (b.z - a.z) * q, g: k === "g" ? 0 : a.g + (b.g - a.g) * q, h: k === "h" ? 0 : a.h + (b.h - a.h) * q, t: a.t }; };
  const clip = (p: F[], k: "g" | "h") => { const o: F[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (a[k] >= 0) o.push(a); if (a[k] >= 0 !== b[k] >= 0) o.push(mix(a, b, k)); }); return o; };
  const Y = PAVE_Y + 0.011, bits = new Map<string, { top: PaveBit; side: [number[], number[], number[]] }>();
  zone.forEach((k) => {
    const i = Math.floor(k / 8192) - 4096, j = (k % 8192) - 4096, q = [field(i, j), field(i, j + 1), field(i + 1, j + 1), field(i + 1, j)]; if (q.every((f) => f.g < 0) || q.every((f) => f.h < 0)) return;
    // the stones run along the nearest road
    const t = q[0].t, sx = Math.sin(t), sz = Math.cos(t), uv = (f: F, y = 0) => [f.x * sz - f.z * sx + y, f.x * sx + f.z * sz], n = `${Math.floor((i * CELL) / 9)},${Math.floor((j * CELL) / 9)}`; let b = bits.get(n); if (!b) { b = { top: { pos: [], nrm: [], uv: [], top: 0 }, side: [[], [], []] }; bits.set(n, b); }
    for (const T of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
      const p = clip(clip(T, "g"), "h"); if (p.length < 3) continue;
      for (let a = 1; a + 1 < p.length; a++) for (const f of [p[0], p[a], p[a + 1]]) { b.top.pos.push(f.x, Y, f.z); b.top.nrm.push(0, 1, 0); b.top.uv.push(...uv(f)); }
      for (let a = 0; a < p.length; a++) { const e = p[a], f = p[(a + 1) % p.length]; if (e.g > 1e-6 || f.g > 1e-6) continue; const L = Math.hypot(f.x - e.x, f.z - e.z); if (L < 0.01) continue; const nx = -(f.z - e.z) / L, nz = (f.x - e.x) / L; for (const [v, y] of [[e, 0], [f, 0], [f, Y], [e, 0], [f, Y], [e, Y]] as const) { b.side[0].push(v.x, y, v.z); b.side[1].push(nx, 0, nz); b.side[2].push(...uv(v, y)); } }
    }
  });
  bits.forEach(({ top, side }) => { if (!top.pos.length) return; top.top = top.pos.length / 9; top.pos.push(...side[0]); top.nrm.push(...side[1]); top.uv.push(...side[2]); out.push(top); });
}
