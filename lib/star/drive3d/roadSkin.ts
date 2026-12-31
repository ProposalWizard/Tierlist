/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE TOWN'S STREETS IN THE SAME TARMAC AS YOURS (driving 1a, 30 Dec 2026). They were a flat grey with no lines, and
 * your own street stopped dead where it met them. Now every street is laid with the drive's road picture (edge lines,
 * long dashes), joined into the same one draw. The lines stop where two streets cross, as they do on a real road; the
 * street behind your front gate runs into yours with its lines, its width, its pavements and its kerbs matching.
 * Straight stretches use long pieces, so the whole town costs a few hundred triangles. No three.js at import.
 */
import { at, ROAD_HALF, type Route } from "./route";

export interface SkinRoad { kind: string; w: number; pave: number; pts: number[] }

/** Streets that get the lines (lanes behind houses, tracks and paths keep their own look). */
export const lined = (r: SkinRoad) => r.w >= 5 && !["path", "track", "service"].includes(r.kind);

export interface Row { x: number; z: number; nx: number; nz: number; half: number; y: number; v: number; plain: boolean; pave: number }

/** The road's rows: a cut every few metres, more in bends, with "plain" where another street is on top of it. */
export function rowsOf(pts: number[], half: number, pave: number, y: number, crossed: (x: number, z: number) => boolean): Row[] {
  // every 2 m first
  const P: [number, number][] = [];
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const dx = pts[i + 2] - pts[i], dz = pts[i + 3] - pts[i + 1], n = Math.max(1, Math.round(Math.hypot(dx, dz) / 2));
    for (let k = 0; k < n; k++) P.push([pts[i] + (dx * k) / n, pts[i + 1] + (dz * k) / n]);
  }
  P.push([pts[pts.length - 2], pts[pts.length - 1]]);
  const all: Row[] = []; let s = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    all.push({ x: P[i][0], z: P[i][1], nx: (b[1] - a[1]) / L, nz: -(b[0] - a[0]) / L, half, pave, y, v: s / 8, plain: crossed(P[i][0], P[i][1]) });
  }
  return all;
}

/** Leaves out rows a straight line would draw anyway (never more than 16 m, never where the lines start or stop). */
function thin(rows: Row[]): Row[] {
  const out: Row[] = [];
  rows.forEach((r, i) => {
    const p = out[out.length - 1], q = rows[i + 1];
    if (!p || !q || q.plain !== r.plain || rows[i - 1].plain !== r.plain || r.half !== q.half || r.y !== q.y || Math.hypot(r.x - p.x, r.z - p.z) > 14 || p.nx * q.nx + p.nz * q.nz < 0.9995) out.push(r);
  });
  return out;
}

export interface RoadSkin { /** the middle of the street behind your gate, from the first crossing up to your start (x, z, heading): your block's other houses stand along it */ back: { x: number; z: number; h: number }[]; pos: number[]; nrm: number[]; uv: number[]; /** the pavement strips of the street behind your gate */ pave: { pos: number[]; nrm: number[] }; /** its kerbs, as runs for the ground kit; `side` +1 = its own left */ kerbs: { run: [number, number][]; side: 1 | -1 }[]; /** the street that runs into yours */ behind: SkinRoad | null; /** every street as it is laid, end to end, with its mouths (the pavements follow its edges: ./townPlan.ts) */ runs: Map<SkinRoad, Row[]> }

/** `R`: the drive's road. `roads`: every street of the town. */
export function roadSkin(R: Route, roads: SkinRoad[], paveW = 2.2): RoadSkin {
  const out: RoadSkin = { pos: [], nrm: [], uv: [], pave: { pos: [], nrm: [] }, kerbs: [], behind: null, back: [], runs: new Map() };
  const S = at(R, 0), fx = Math.sin(S.h), fz = Math.cos(S.h);
  const mine = roads.filter(lined);
  // the street straight behind your gate: its end nearest your start, close in line
  let best = 7; let flip = false;
  for (const r of mine) for (const e of [0, 1]) {
    const n = r.pts.length, x = e ? r.pts[n - 2] : r.pts[0], z = e ? r.pts[n - 1] : r.pts[1];
    const along = (x - S.x) * fx + (z - S.z) * fz, side = Math.abs((x - S.x) * fz - (z - S.z) * fx), d = Math.hypot(x - S.x, z - S.z);
    if (along < 0.5 && side < 1.2 && d < best) { best = d; out.behind = r; flip = !e; }
  }
  const tri = (o: { pos: number[]; nrm: number[] }, uv: number[] | null, a: number[], b: number[], c: number[]) => {
    // always facing up
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0, T = up ? [a, b, c] : [a, c, b];
    for (const p of T) { o.pos.push(p[0], p[1], p[2]); o.nrm.push(0, 1, 0); uv?.push(p[3], p[4]); }
  };
  const quad = (o: { pos: number[]; nrm: number[] }, uv: number[] | null, A: Row, B: Row, a: number, b: number, ua: number, ub: number, y: number | null) => {
    // a, b: how far across, as a share of the road's half width (road) or metres past its edge (pavement)
    const P = (r: Row, t: number, u: number) => { const d = y === null ? r.half * t : Math.sign(t) * (r.half + Math.abs(t) - 1e-3); return [r.x + r.nx * d, y ?? r.y, r.z + r.nz * d, u, r.v]; };
    const p = P(A, a, ua), q = P(A, b, ub), s = P(B, a, ua), t = P(B, b, ub);
    tri(o, uv, p, q, s); tri(o, uv, q, t, s);
  };
  // which other street is on this spot
  const cell = new Map<string, [number, number, number, number][]>();
  mine.forEach((r, k) => { for (const w of rowsOf(r.pts, r.w / 2, 0, 0, () => false)) { const key = `${Math.floor(w.x / 8)},${Math.floor(w.z / 8)}`; let l = cell.get(key); if (!l) cell.set(key, (l = [])); l.push([w.x, w.z, w.half, k]); } });
  const over = (k: number, reach: number) => (x: number, z: number) => {
    const gx = Math.floor(x / 8), gz = Math.floor(z / 8);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of cell.get(`${gx + a},${gz + b}`) ?? []) if (q[3] !== k && Math.hypot(q[0] - x, q[1] - z) < q[2] + reach) return true;
    return false;
  };
  // what a street can run into: every other street, the drive's own road, its roundabout and the roundabout's arms
  const big: [number, number, number][] = [];
  for (const p of R.pts) if (Math.round(p.s) % 2 === 0) big.push([p.x, p.z, ROAD_HALF]);
  big.push([R.island.x, R.island.z, R.island.ringOuter]);
  for (const h of R.arms) for (let d = 0; d < 38; d += 2) big.push([R.island.x + Math.sin(h) * (R.island.ringOuter + d), R.island.z + Math.cos(h) * (R.island.ringOuter + d), ROAD_HALF]);
  /** The road an end meets: how far from the end to just inside its edge, and which way. */
  const meets = (k: number, x: number, z: number, ix: number, iz: number): { d: number; ux: number; uz: number } | null => {
    // (it may stop a good way short, if the road it is heading for lies straight on)
    const hl = Math.hypot(x - ix, z - iz) || 1, hx = (x - ix) / hl, hz = (z - iz) / hl; let b = 14, m: { d: number; ux: number; uz: number } | null = null;
    const see = (px: number, pz: number, half: number) => { const D = Math.hypot(px - x, pz - z), gap = D - half; if (gap < b && (gap < 6 || ((px - x) * hx + (pz - z) * hz) / D > 0.7)) { b = gap; m = { d: Math.max(0, gap + 1.2), ux: D ? (px - x) / D : 0, uz: D ? (pz - z) / D : 0 }; } };
    for (const q of big) see(q[0], q[1], q[2]);
    const gx = Math.floor(x / 8), gz = Math.floor(z / 8);
    for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) for (const q of cell.get(`${gx + a},${gz + c}`) ?? []) if (q[3] !== k) see(q[0], q[1], q[2]);
    return m;
  };
  mine.forEach((r, k) => {
    const isBehind = r === out.behind;
    let pts = r.pts;
    if (isBehind) {
      if (flip) { const f: number[] = []; for (let i = pts.length - 2; i >= 0; i -= 2) f.push(pts[i], pts[i + 1]); pts = f; }
      pts = [...pts, S.x, S.z];
    }
    // an end that stops short of the road it meets is drawn right up to it, and opens out like a real junction's mouth
    const n = pts.length, m0 = meets(k, pts[0], pts[1], pts[2], pts[3]), m1 = isBehind ? null : meets(k, pts[n - 2], pts[n - 1], pts[n - 4], pts[n - 3]);
    if (m0 && m0.d > 0.3) pts = [pts[0] + m0.ux * m0.d, pts[1] + m0.uz * m0.d, ...pts];
    if (m1 && m1.d > 0.3) { const q = pts.length; pts = [...pts, pts[q - 2] + m1.ux * m1.d, pts[q - 1] + m1.uz * m1.d]; }
    let rows = rowsOf(pts, r.w / 2, r.pave, 0.058 + (k % 6) * 0.0012, over(k, 1.6));
    {
      const end = rows[rows.length - 1].v * 8;
      for (const w of rows) for (const [m, d] of [[m0, w.v * 8], [m1, end - w.v * 8]] as const) if (m && d < 5) { w.half += 1.7 * (1 - d / 5) ** 2; w.plain = true; }
    }
    if (isBehind) {
      // it swings gently into line with yours over its last 34 m (it used to come in a little to one side, so the lines
      // had a kink beside your car)
      { const end = rows[rows.length - 1].v * 8; for (const w of rows) {
        const d = end - w.v * 8; if (d > 34) continue;
        const q = d / 34, k = q * q * (3 - 2 * q), al = (w.x - S.x) * fx + (w.z - S.z) * fz, off = (w.x - S.x) * fz - (w.z - S.z) * fx;
        w.x = S.x + fx * al + fz * off * k; w.z = S.z + fz * al - fx * off * k;
        const nx = w.nx * k + fz * (1 - k), nz = w.nz * k - fx * (1 - k), L = Math.hypot(nx, nz) || 1; w.nx = nx / L; w.nz = nz / L;
      } }
      // the last 16 m: as wide, as high and with its dashes in step with yours
      const end = rows[rows.length - 1].v;
      for (const w of rows) { const d = (end - w.v) * 8, t = Math.max(0, 1 - d / 16); w.half += (ROAD_HALF - w.half) * t; w.pave += (paveW - w.pave) * t; w.y *= 1 - t; w.v -= end; if (d < 6) w.plain = false; }
      const lastRow = rows[rows.length - 1]; lastRow.nx = fz; lastRow.nz = -fx;
      // raised pavements and kerbs, back to the first street that crosses
      const crossed = over(k, 3.4);
      let from = rows.length - 1; while (from > 0 && !crossed(rows[from - 1].x, rows[from - 1].z) && (end * 8 + rows[from].v * 8 >= 0) && -rows[from].v * 8 < 60) from--;
      const bit = rows.slice(from), pv = thin(bit);
      out.back = bit.map((w) => ({ x: w.x, z: w.z, h: Math.atan2(-w.nz, w.nx) }));
      for (const side of [1, -1] as const) {
        for (let i = 0; i + 1 < pv.length; i++) quad(out.pave, null, pv[i], pv[i + 1], side * 1e-3, side * Math.max(1.5, pv[i].pave), 0, 0, 0.12);
        // real kerb stones on the first few metres (they are heavy); beyond, the pavement's own edge down to the road
        for (let i = 0; i + 1 < pv.length; i++) { const E = (w: Row, y: number) => [w.x + w.nx * side * w.half, y, w.z + w.nz * side * w.half]; const n = [-pv[i].nx * side, 0, -pv[i].nz * side], q = [E(pv[i], 0), E(pv[i + 1], 0), E(pv[i + 1], 0.12), E(pv[i], 0.12)]; for (const k of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { out.pave.pos.push(...q[k]); out.pave.nrm.push(...n); } }
        out.kerbs.push({ side, run: bit.slice(-6).map((w) => [w.x + w.nx * side * (w.half - 0.02), w.z + w.nz * side * (w.half - 0.02)]) });
      }
    }
    out.runs.set(r, rows);
    rows = thin(rows);
    for (let i = 0; i + 1 < rows.length; i++) {
      const A = rows[i], B = rows[i + 1];
      // where streets cross: the same tarmac without its lines (the clean half between the edge line and the dashes, mirrored)
      if (A.plain || B.plain) { quad(out, out.uv, A, B, -1, 0, 0.15, 0.46, null); quad(out, out.uv, A, B, 0, 1, 0.46, 0.15, null); }
      else quad(out, out.uv, A, B, -1, 1, 0, 1, null);
    }
  });
  // the lanes behind the houses: the same tarmac without lines
  for (const r of roads) if (r.kind === "service" && r.pts.length >= 4) { const w = thin(rowsOf(r.pts, r.w / 2, 0, 0.05, () => true)); for (let i = 0; i + 1 < w.length; i++) quad(out, out.uv, w[i], w[i + 1], -1, 1, 0.15, 0.46, null); }
  return out;
}
