/**
 * THE STREET NETWORK YOU CAN DRIVE ON (free driving, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md).
 *
 * Harry, 3 Dec: "when you're driving around you're just forced to drive in a certain way."
 *
 * One network made from what the drive already draws: the drive's own road (./route.ts: your street, the
 * roundabout, the high street, the lane, the compound road), the roundabout's ring and its two other roads,
 * and every real street of the world map's districts (../neighbourhood/worldMap.ts layoutWorld: OpenStreetMap
 * roads, cut round the drive's road). Footpaths are left out. Where a map street was cut short beside the
 * drive's road, a short joining piece is added, so you can turn into it.
 *
 * It answers three things, all pure numbers (no three.js; tests/star/freeDrive.mts runs it in node):
 *   - `clamp`: is this spot on a road? If not, the nearest spot that is (the kerb you slide along);
 *   - `path`: the shortest way by road between two spots (the route line on the map);
 *   - `lines`: every road as a line with a width (the mini-map and the full map draw these).
 */
import { at, ROAD_HALF, type Route } from "./route";

/** A map street (../neighbourhood/worldMap.ts LRoad): a line of x, z pairs, its width in metres. */
export interface RoadLike { kind: string; w: number; pts: number[] }

export interface NetLine { pts: number[]; w: number; kind: string; main: boolean; /** you can get to it from the drive's own road */ reach?: boolean }

export interface RoadNet {
  lines: NetLine[];
  /** [minX, minZ, maxX, maxZ] of every road. */
  bounds: [number, number, number, number];
  /** Graph points (x, z pairs) and how many there are. */
  nodes: number[];
  nodeCount: number;
  /** Is (x, z) on a road, with the car's half-width `m` kept inside the kerb? If not: the nearest spot that is.
   *  (nx, nz): the way back in from the kerb (0, 0 when on the road). (tx, tz): the way that road runs here. */
  clamp: (x: number, z: number, m?: number) => { x: number; z: number; hit: boolean; nx: number; nz: number; tx: number; tz: number };
  nearestNode: (x: number, z: number, maxR?: number) => number;
  /** The shortest way by road from one spot to another: x, z pairs (from first), and its length. Null: no way. */
  path: (fx: number, fz: number, tx: number, tz: number) => { pts: number[]; length: number } | null;
  /** Graph points with one road out (dead ends), away from the drive's own road: where a story place can stand. */
  deadEnds: () => { x: number; z: number; h: number; far: number }[];
  /** Can you get from the drive's own road to this graph point? */
  reachable: (node: number) => boolean;
}

/** Roads nobody drives a car down. */
const NOT_FOR_CARS = new Set(["path"]);
/** How near two different roads' points must be to count as joined (m). */
const JOIN = 3.2;
/** A cut-off street end this near another road gets a joining piece (m). */
const BRIDGE = 9;
/** The narrowest road a car fits down (m): a farm track or a service road is drivable at this width. */
const MIN_W = 4.4;

interface Seg { ax: number; az: number; bx: number; bz: number; half: number }

export function buildRoadNet(R: Route, roads: RoadLike[] = [], opts: { carHalf?: number } = {}): RoadNet {
  const carHalf = opts.carHalf ?? 0.95;
  const lines: NetLine[] = [];
  // ── the drive's own road, to the compound road's end (the scene draws it 80 m past the way in) ──
  {
    const pts: number[] = [];
    for (const p of R.pts) { if (p.s > R.gateS) break; if (Math.round(p.s) % 2 === 0) pts.push(p.x, p.z); }
    const e = at(R, R.gateS);
    for (let d = 0; d <= 80; d += 4) pts.push(e.x + Math.sin(e.h) * d, e.z + Math.cos(e.h) * d);
    lines.push({ pts, w: ROAD_HALF * 2, kind: "drive", main: true });
  }
  // ── the roundabout's ring and its two other roads ──
  {
    const I = R.island;
    const mid = (I.r + I.ringOuter) / 2, half = (I.ringOuter - I.r) / 2;
    const ring: number[] = [];
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; ring.push(I.x + Math.sin(a) * mid, I.z + Math.cos(a) * mid); }
    lines.push({ pts: ring, w: half * 2, kind: "ring", main: true });
    // its other roads (towns v2: straight over, or right with the road straight on free; ./route.ts arms)
    for (const ha of R.arms ?? []) {
      const dx = Math.sin(ha), dz = Math.cos(ha);
      const arm: number[] = [];
      for (let d = mid; d <= I.ringOuter + 38; d += 3) arm.push(I.x + dx * d, I.z + dz * d);
      lines.push({ pts: arm, w: ROAD_HALF * 2, kind: "arm", main: true });
    }
  }
  const own = lines.length;
  for (const r of roads) if (!NOT_FOR_CARS.has(r.kind) && r.pts.length >= 4) lines.push({ pts: r.pts.slice(), w: Math.max(MIN_W, r.w), kind: r.kind, main: false });

  // ── graph points: every point of every line ──
  const nodes: number[] = [];
  const lineOf: number[] = [];
  const adj: number[][] = [];
  const first: number[] = [], last: number[] = [];
  lines.forEach((L, li) => {
    first.push(nodes.length / 2);
    for (let i = 0; i + 1 < L.pts.length; i += 2) { nodes.push(L.pts[i], L.pts[i + 1]); lineOf.push(li); adj.push([]); }
    last.push(nodes.length / 2 - 1);
  });
  const N = () => nodes.length / 2;
  const link = (a: number, b: number) => {
    if (a === b) return;
    const d = Math.hypot(nodes[a * 2] - nodes[b * 2], nodes[a * 2 + 1] - nodes[b * 2 + 1]);
    adj[a].push(b, d); adj[b].push(a, d);
  };
  lines.forEach((_, li) => { for (let n = first[li]; n < last[li]; n++) link(n, n + 1); });
  // points of different roads that touch
  const CELL = 8;
  const ng = new Map<number, number[]>();
  const key = (gx: number, gz: number) => gx * 100003 + gz;
  for (let n = 0; n < N(); n++) { const k = key(Math.floor(nodes[n * 2] / CELL), Math.floor(nodes[n * 2 + 1] / CELL)); let l = ng.get(k); if (!l) { l = []; ng.set(k, l); } l.push(n); }
  const near = (x: number, z: number, r: number, skipLine: number): [number, number] => {
    let best = r, bi = -1;
    const g0x = Math.floor((x - r) / CELL), g1x = Math.floor((x + r) / CELL), g0z = Math.floor((z - r) / CELL), g1z = Math.floor((z + r) / CELL);
    for (let gx = g0x; gx <= g1x; gx++) for (let gz = g0z; gz <= g1z; gz++) {
      const l = ng.get(key(gx, gz)); if (!l) continue;
      for (const m of l) { if (lineOf[m] === skipLine) continue; const d = Math.hypot(nodes[m * 2] - x, nodes[m * 2 + 1] - z); if (d < best) { best = d; bi = m; } }
    }
    return [bi, best];
  };
  const n0 = N();
  const gaps: Seg[] = [];
  for (let n = 0; n < n0; n++) {
    const [m] = near(nodes[n * 2], nodes[n * 2 + 1], JOIN, lineOf[n]);
    if (m < 0 || m < n) continue;
    link(n, m);
    // two roads that meet a little apart: the gap between them is road too
    const d = Math.hypot(nodes[m * 2] - nodes[n * 2], nodes[m * 2 + 1] - nodes[n * 2 + 1]);
    if (d > 0.4) gaps.push({ ax: nodes[n * 2], az: nodes[n * 2 + 1], bx: nodes[m * 2], bz: nodes[m * 2 + 1], half: Math.min(lines[lineOf[n]].w, lines[lineOf[m]].w) / 2 });
  }
  // a cut-off end beside another road: a joining piece (drawn on the map, drivable, and a way through)
  const bridges: Seg[] = [];
  for (let li = own; li < lines.length; li++) for (const n of [first[li], last[li]]) {
    const x = nodes[n * 2], z = nodes[n * 2 + 1];
    const [m, d] = near(x, z, BRIDGE, li);
    if (m < 0 || d <= JOIN) continue;
    link(n, m);
    bridges.push({ ax: x, az: z, bx: nodes[m * 2], bz: nodes[m * 2 + 1], half: Math.min(lines[li].w / 2, 2.6) });
  }

  // ── the ground you may drive on: every piece of every line, in a grid ──
  const segs: Seg[] = [];
  for (const L of lines) for (let i = 0; i + 3 < L.pts.length; i += 2) segs.push({ ax: L.pts[i], az: L.pts[i + 1], bx: L.pts[i + 2], bz: L.pts[i + 3], half: L.w / 2 });
  for (const g of gaps) segs.push(g);
  for (const b of bridges) { segs.push(b); lines.push({ pts: [b.ax, b.az, b.bx, b.bz], w: b.half * 2, kind: "join", main: false }); }
  const SC = 12;
  const sg = new Map<number, number[]>();
  let mnx = 1e9, mnz = 1e9, mxx = -1e9, mxz = -1e9;
  segs.forEach((s, i) => {
    const pad = s.half + 1;
    mnx = Math.min(mnx, s.ax, s.bx); mxx = Math.max(mxx, s.ax, s.bx); mnz = Math.min(mnz, s.az, s.bz); mxz = Math.max(mxz, s.az, s.bz);
    for (let gx = Math.floor((Math.min(s.ax, s.bx) - pad) / SC); gx <= Math.floor((Math.max(s.ax, s.bx) + pad) / SC); gx++)
      for (let gz = Math.floor((Math.min(s.az, s.bz) - pad) / SC); gz <= Math.floor((Math.max(s.az, s.bz) + pad) / SC); gz++) {
        const k = key(gx, gz); let l = sg.get(k); if (!l) { l = []; sg.set(k, l); } l.push(i);
      }
  });

  const clamp: RoadNet["clamp"] = (x, z, m = carHalf) => {
    // the piece you are deepest inside (or nearest the edge of)
    let best = Infinity, px = x, pz = z, room = 0, bi = -1;
    const scan = (l: number[] | undefined) => {
      if (!l) return;
      for (const i of l) {
        const s = segs[i];
        const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz;
        const t = L2 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2)) : 0;
        const qx = s.ax + dx * t, qz = s.az + dz * t;
        const allow = Math.max(0.6, s.half - m);
        const over = Math.hypot(x - qx, z - qz) - allow;
        if (over < best) { best = over; px = qx; pz = qz; room = allow; bi = i; }
      }
    };
    const gx = Math.floor(x / SC), gz = Math.floor(z / SC);
    scan(sg.get(key(gx, gz)));
    if (best > 0) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) scan(sg.get(key(gx + a, gz + b)));
    let tx = 0, tz = 0;
    if (bi >= 0) { const s = segs[bi], L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (L > 1e-6) { tx = (s.bx - s.ax) / L; tz = (s.bz - s.az) / L; } }
    if (best <= 0) return { x, z, hit: false, nx: 0, nz: 0, tx, tz };
    if (!isFinite(best)) {
      // far off every road (should not happen: you can never leave one): the nearest graph point
      const n = nearestNode(x, z, 1e9);
      return { x: nodes[n * 2], z: nodes[n * 2 + 1], hit: true, nx: 0, nz: 0, tx, tz };
    }
    const d = Math.hypot(x - px, z - pz) || 1;
    const ux = (x - px) / d, uz = (z - pz) / d;
    return { x: px + ux * room, z: pz + uz * room, hit: true, nx: -ux, nz: -uz, tx, tz };
  };

  const nearestNode: RoadNet["nearestNode"] = (x, z, maxR = 60) => {
    let [m] = near(x, z, Math.min(maxR, 14), -1);
    if (m >= 0) return m;
    let best = maxR; m = -1;
    for (let n = 0; n < N(); n++) { const d = Math.hypot(nodes[n * 2] - x, nodes[n * 2 + 1] - z); if (d < best) { best = d; m = n; } }
    return m;
  };

  // which graph points you can reach from the drive's own road
  const reach = new Uint8Array(N());
  { const q = [first[0]]; reach[first[0]] = 1; while (q.length) { const n = q.pop()!; const a = adj[n]; for (let i = 0; i < a.length; i += 2) if (!reach[a[i]]) { reach[a[i]] = 1; q.push(a[i]); } } }

  lines.forEach((L, li) => { L.reach = li < first.length ? !!reach[first[li]] : true; });

  const path: RoadNet["path"] = (fx, fz, tx, tz) => {
    const a = nearestNode(fx, fz), b = nearestNode(tx, tz);
    if (a < 0 || b < 0) return null;
    const n = N();
    const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
    // a small binary heap of [dist, node]
    const hd: number[] = [], hn: number[] = [];
    const push = (d: number, v: number) => { let i = hd.length; hd.push(d); hn.push(v); while (i > 0) { const p = (i - 1) >> 1; if (hd[p] <= d) break; hd[i] = hd[p]; hn[i] = hn[p]; i = p; } hd[i] = d; hn[i] = v; };
    const pop = (): [number, number] => {
      const d0 = hd[0], v0 = hn[0]; const d = hd.pop()!, v = hn.pop()!;
      if (hd.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hd.length) break; if (c + 1 < hd.length && hd[c + 1] < hd[c]) c++; if (hd[c] >= d) break; hd[i] = hd[c]; hn[i] = hn[c]; i = c; } hd[i] = d; hn[i] = v; }
      return [d0, v0];
    };
    dist[a] = 0; push(0, a);
    while (hd.length) {
      const [d, v] = pop();
      if (d > dist[v]) continue;
      if (v === b) break;
      const e = adj[v];
      for (let i = 0; i < e.length; i += 2) { const nd = d + e[i + 1]; if (nd < dist[e[i]]) { dist[e[i]] = nd; prev[e[i]] = v; push(nd, e[i]); } }
    }
    if (!isFinite(dist[b])) return null;
    const out: number[] = [];
    for (let v = b; v >= 0; v = prev[v]) out.push(nodes[v * 2 + 1], nodes[v * 2]);
    out.reverse();
    return { pts: out, length: dist[b] };
  };

  const deadEnds: RoadNet["deadEnds"] = () => {
    const P = R.pts;
    const out: { x: number; z: number; h: number; far: number }[] = [];
    for (let n = 0; n < N(); n++) {
      if (!reach[n] || adj[n].length !== 2 || lines[lineOf[n]].main) continue;
      const x = nodes[n * 2], z = nodes[n * 2 + 1], m = adj[n][0];
      let far = Infinity; for (let i = 0; i < P.length; i += 5) far = Math.min(far, Math.hypot(P[i].x - x, P[i].z - z));
      // facing out of the dead end, back the way you came
      out.push({ x, z, h: Math.atan2(nodes[m * 2] - x, nodes[m * 2 + 1] - z), far });
    }
    return out;
  };

  return { lines, bounds: [mnx, mnz, mxx, mxz], nodes, nodeCount: N(), clamp, nearestNode, path, deadEnds, reachable: (n) => !!reach[n] };
}
