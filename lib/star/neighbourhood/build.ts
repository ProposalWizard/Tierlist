/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE NEIGHBOURHOOD, DRAWN (28 Nov 2026). Turns a world-map layout (./worldMap.ts) into a few joined
 * three.js meshes in the houses' and garden's look: brick and render walls with windows (one picture,
 * ./textures.ts), slate and tile roofs (the garden's slate), the garden's hedge and its textured trees
 * (../garden3d/cardTrees.ts), lamp posts, roads and pavements, greens and fields.
 *
 * Cheap by design: per district, one mesh per material (ground areas, roads, walls, roofs, props, hedges,
 * trees: at most 7 draws), so the whole map is at most 21 draws and a view of two districts about 14.
 * A district whose box is past the fog is hidden (`update`). Far buildings drop their chimneys and doors;
 * far trees are the cheap level; Low keeps fewer trees and no far props. No new lights, no shadow map unless
 * the caller has one (High).
 *
 * The API most callers want is `buildNeighbourhood(scene, opts)` (fetch the chunks, lay the map out along a
 * route, draw it, add it to the scene). `drawLayout` draws a layout you already have.
 */
import type { Quality3d } from "../three3d/quality";
import { AREA_TYPES, builtOr, type AreaTypeId } from "./areaTypes";
import { fetchChunk, type ChunkFile } from "./chunk";
import { USE, ROOF } from "./chunk";
import { layoutWorld, worldMapFor, ZONES, REACH, type Layout, type RouteLike, type Zone, type LBldg } from "./worldMap";
import { wallAtlasCanvas, groundGrainCanvas, TILE } from "./textures";
import { addCardTree, cardGeometry, cardMaterial, loadCardAtlas, newCardBin, placeCardsSince } from "../garden3d/cardTrees";
import { hedgeCanvas, slateCanvas } from "../garden3d/textures";

/** Trees kept per district, nearest the road first. */
export const TREES_PER_ZONE: Record<Quality3d, number> = { low: 55, medium: 110, high: 220 };
/** Buildings kept per district (near ones first). */
export const BLDG_PER_ZONE: Record<Quality3d, number> = { low: 110, medium: 200, high: 400 };
/** Draws and triangles the map may add to a full view (Medium; tests/star/neighbourhood.mts). */
export const NB_BUDGET = { medium: { draws: 20, triangles: 40000 }, low: { draws: 14, triangles: 22000 }, high: { draws: 21, triangles: 80000 } } as const;

export interface DrawOpts {
  tier: Quality3d;
  area: AreaTypeId;
  /** Cast shadows (High only: the drive has a shadow map only there). */
  shadows?: boolean;
  /** The renderer (for the tree atlas). Without it the trees are left out. */
  renderer?: any;
  /** The tree atlas already loaded (or {map: null} to count trees without pictures: the test). */
  atlas?: { map: any; nrm: any } | null;
  /** How far districts are drawn (m from the camera to the district's box); the drive's fog + a margin. */
  drawDistance?: number;
  /** Streets someone else draws (the free drive's own tarmac, ../drive3d/roadSkin.ts): `road` = not their tarmac, `pave` = nor their pavement. */
  leaveOut?: { road: Set<unknown>; pave: Set<unknown> };
}

export interface NeighbourhoodBuild {
  group: any;
  layout: Layout;
  /** Hide districts past the draw distance (call each frame with the camera). */
  update: (camera: any) => void;
  /** The map's own draws and triangles in the last view (visible meshes, before frustum culling). */
  stats: () => { draws: number; triangles: number; meshes: number };
  dispose: () => void;
}

// ── geometry buckets ──
interface Bucket { p: number[]; n: number[]; uv: number[]; c: number[]; t: number[] }
const bucket = (): Bucket => ({ p: [], n: [], uv: [], c: [], t: [] });
type V3 = [number, number, number];

function triTo(b: Bucket, a: V3, bb: V3, cc: V3, ua: [number, number], ub: [number, number], uc: [number, number], col: V3, tile = 0, want?: V3) {
  // face the wanted way (or up for ground pieces)
  const ux = bb[0] - a[0], uy = bb[1] - a[1], uz = bb[2] - a[2], vx = cc[0] - a[0], vy = cc[1] - a[1], vz = cc[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
  const w = want ?? [0, 1, 0];
  if (nx * w[0] + ny * w[1] + nz * w[2] < 0) { [bb, cc] = [cc, bb]; [ub, uc] = [uc, ub]; nx = -nx; ny = -ny; nz = -nz; }
  for (const [P, U] of [[a, ua], [bb, ub], [cc, uc]] as [V3, [number, number]][]) {
    b.p.push(P[0], P[1], P[2]); b.n.push(nx, ny, nz); b.uv.push(U[0], U[1]); b.c.push(col[0], col[1], col[2]); b.t.push(tile);
  }
}
function quadTo(b: Bucket, p0: V3, p1: V3, p2: V3, p3: V3, u0: [number, number], u1: [number, number], u2: [number, number], u3: [number, number], col: V3, tile = 0, want?: V3) {
  triTo(b, p0, p1, p2, u0, u1, u2, col, tile, want);
  triTo(b, p0, p2, p3, u0, u2, u3, col, tile, want);
}
function boxTo(b: Bucket, cx: number, cz: number, y0: number, y1: number, len: number, wid: number, dx: number, dz: number, col: V3) {
  // a box `len` along (dx, dz), `wid` across, from y0 to y1
  const L = Math.hypot(dx, dz) || 1; const ax = dx / L, az = dz / L, bx = -az, bz = ax;
  const c = (sa: number, sb: number, y: number): V3 => [cx + ax * sa * len / 2 + bx * sb * wid / 2, y, cz + az * sa * len / 2 + bz * sb * wid / 2];
  const faces: [V3, V3, V3, V3, V3][] = [
    [c(-1, -1, y0), c(1, -1, y0), c(1, -1, y1), c(-1, -1, y1), [-bx, 0, -bz]],
    [c(-1, 1, y0), c(1, 1, y0), c(1, 1, y1), c(-1, 1, y1), [bx, 0, bz]],
    [c(-1, -1, y0), c(-1, 1, y0), c(-1, 1, y1), c(-1, -1, y1), [-ax, 0, -az]],
    [c(1, -1, y0), c(1, 1, y0), c(1, 1, y1), c(1, -1, y1), [ax, 0, az]],
    [c(-1, -1, y1), c(1, -1, y1), c(1, 1, y1), c(-1, 1, y1), [0, 1, 0]],
  ];
  const u: [number, number] = [0.5, 0.5];
  for (const [p0, p1, p2, p3, w] of faces) quadTo(b, p0, p1, p2, p3, u, u, u, u, col, PROP_TILE, w);
}

const hexRGB = (T: any, hex: string): V3 => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };

function ringArea(r: number[]) { let a = 0; const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; } return a / 2; }

/** The rectangle round a footprint with the least area (its sides along one of its own edges). */
function obb(r: number[]) {
  const n = r.length / 2;
  let best = { area: Infinity, ax: 1, az: 0, u0: 0, u1: 0, v0: 0, v1: 0 };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; let ax = r[j * 2] - r[i * 2], az = r[j * 2 + 1] - r[i * 2 + 1]; const L = Math.hypot(ax, az); if (L < 0.5) continue; ax /= L; az /= L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let k = 0; k < n; k++) { const x = r[k * 2], z = r[k * 2 + 1]; const u = x * ax + z * az, v = -x * az + z * ax; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const area = (u1 - u0) * (v1 - v0);
    if (area < best.area) best = { area, ax, az, u0, u1, v0, v1 };
  }
  return best;
}

interface ZoneBuckets { areas: Bucket; ways: Bucket; walls: Bucket; roofs: Bucket; props: Bucket; hedges: Bucket }
/** Plain-coloured pieces (lamps, chimneys, garden walls) ride in the walls' draw on its near-white render tile. */
const PROP_TILE = TILE.render;

const AREA_COL: Record<string, string> = {
  grass: "#8fb06a", park: "#86ab60", pitch: "#79a856", wood: "#5d7f44", farmland: "#a9ad6a", meadow: "#99b46c", parking: "#8a8c90", yard: "#a29a8c",
};
const AREA_Y: Record<string, number> = { wood: -0.02, farmland: -0.019, meadow: -0.019, grass: -0.017, park: -0.016, pitch: -0.015, parking: -0.013, yard: -0.013 };
const ROAD_COL: Record<string, string> = { path: "#b9ad97", track: "#a89a80", service: "#6e7076" };
const TARMAC = "#666970", PAVING = "#c1bcb2";

function buildHouse(T: any, Z: ZoneBuckets, b: LBldg, style: (typeof AREA_TYPES)[AreaTypeId]["style"], tier: Quality3d) {
  const ring = b.ring;
  const n = ring.length / 2;
  if (n < 3) return;
  const A = ringArea(ring);
  const storey = b.use === USE.flats || b.use === USE.shop ? style.storey + 0.2 : style.storey;
  const levels = b.use === USE.church ? 2.6 : b.use === USE.farm ? 1.8 : b.use === USE.shed ? 0.95 : b.levels;
  const E = levels * storey + 0.3, base = -0.2;
  // the building's own colour: its tint picks from the area's walls; renders get the render tiles
  const wallHex = style.walls[b.tint % style.walls.length];
  const isRender = ((b.tint * 37 + Math.round(Math.abs(A))) % 100) / 100 < style.render || /^#(e|f|d)/i.test(wallHex);
  const wc = hexRGB(T, b.use === USE.shed ? "#b8a890" : b.use === USE.farm ? "#9c7a5a" : wallHex);
  const roofHex = style.roofs[(b.tint * 3 + 1) % style.roofs.length];
  const rc = hexRGB(T, b.use === USE.farm ? "#6b6f72" : roofHex);
  const tWin = isRender ? TILE.renderWin : TILE.brickWin, tPlain = isRender ? TILE.render : TILE.brick, tDoor = isRender ? TILE.renderDoor : TILE.brickDoor;
  // the wall that faces the road (the door goes there)
  let frontEdge = -1;
  if (b.road && (b.use === USE.house || b.use === USE.shop)) {
    let best = Infinity;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; const mx = (ring[i * 2] + ring[j * 2]) / 2, mz = (ring[i * 2 + 1] + ring[j * 2 + 1]) / 2; const d = Math.hypot(mx - b.road[0], mz - b.road[1]); if (d < best && Math.hypot(ring[j * 2] - ring[i * 2], ring[j * 2 + 1] - ring[i * 2 + 1]) > 2.5) { best = d; frontEdge = i; } }
  }
  // ── walls ──
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = ring[i * 2], z0 = ring[i * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1];
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue;
    let nx = (z1 - z0) / L, nz = -(x1 - x0) / L; if (A < 0) { nx = -nx; nz = -nz; }
    const want: V3 = [nx, 0, nz];
    const wall = (y0: number, y1: number, tile: number, bayW: number, v0: number, v1: number) => {
      const u = L < 2 ? L / bayW : Math.max(1, Math.round(L / bayW));
      quadTo(Z.walls, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [0, v0], [u, v0], [u, v1], [0, v1], wc, tile, want);
    };
    const short = L < 2.2;
    if (b.use === USE.shed || b.use === USE.farm) { wall(base, E, tPlain, 3, 0, Math.max(1, levels)); continue; }
    if (short) { wall(base, E, tPlain, 3, 0, levels); continue; }
    if (b.use === USE.shop && i === frontEdge) {
      wall(base, storey, (b.tint & 1) ? TILE.shopB : TILE.shop, 4.2, 0, 1);
      if (levels > 1) wall(storey, E, tWin, 3, 1, levels);
      continue;
    }
    if (i === frontEdge && levels >= 1) {
      wall(base, storey, tDoor, 4.5, 0, 1);
      if (levels > 1) wall(storey, E, tWin, 3, 1, levels);
      continue;
    }
    wall(base, E, tWin, 3, 0, levels);
  }
  // ── roof ──
  const o = obb(ring);
  const fill = Math.abs(A) / Math.max(1e-3, o.area);
  // the ridge: of the box's two sides, the one nearest the street's direction (baked per building)
  const alongU = Math.abs(o.ax * b.ridge[0] + o.az * b.ridge[1]) >= Math.abs(-o.az * b.ridge[0] + o.ax * b.ridge[1]);
  let flat = b.roof === ROOF.flat || fill < 0.72 || (o.u1 - o.u0) > 40 || (o.v1 - o.v0) > 40;
  if (b.use === USE.church || b.use === USE.farm) flat = fill < 0.6;
  const roofUv = (x: number, z: number): [number, number] => [x / 2.2, z / 2.2];
  if (flat) {
    const contour: any[] = []; for (let i = 0; i < n; i++) contour.push(new T.Vector2(ring[i * 2], ring[i * 2 + 1]));
    const tris = T.ShapeUtils.triangulateShape(contour, []);
    const y = E + 0.04;
    const dark = rc.map((c) => c * 0.75) as V3;
    for (const [a, bb, cc] of tris) {
      const P = (k: number): V3 => [ring[k * 2], y, ring[k * 2 + 1]];
      triTo(Z.roofs, P(a), P(bb), P(cc), roofUv(ring[a * 2], ring[a * 2 + 1]), roofUv(ring[bb * 2], ring[bb * 2 + 1]), roofUv(ring[cc * 2], ring[cc * 2 + 1]), dark, 0);
    }
    // a parapet lip so the edge reads
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n; const x0 = ring[i * 2], z0 = ring[i * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1];
      const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.3) continue;
      let nx = (z1 - z0) / L, nz = -(x1 - x0) / L; if (A < 0) { nx = -nx; nz = -nz; }
      quadTo(Z.walls, [x0, E, z0], [x1, E, z1], [x1, E + 0.35, z1], [x0, E + 0.35, z0], [0, 0.9], [Math.max(1, Math.round(L / 3)), 0.9], [Math.max(1, Math.round(L / 3)), 1], [0, 1], wc, tPlain, [nx, 0, nz]);
    }
    return;
  }
  // R along the ridge, C across it
  const [Rx, Rz] = alongU ? [o.ax, o.az] : [-o.az, o.ax];
  const [Cx, Cz] = alongU ? [-o.az, o.ax] : [o.ax, o.az];
  // a point is u*(ax, az) + v*(-az, ax): along u, R = (ax, az) and C = (-az, ax); along v, R = (-az, ax) and C = (ax, az)
  const [cc0, cc1] = alongU ? [o.v0, o.v1] : [o.u0, o.u1];
  const [rr0, rr1] = alongU ? [o.u0, o.u1] : [o.v0, o.v1];
  const P = (r: number, c: number, y: number): V3 => [Rx * r + Cx * c, y, Rz * r + Cz * c];
  const over = b.use === USE.shed ? 0.15 : 0.3;
  const halfW = (cc1 - cc0) / 2, cm = (cc0 + cc1) / 2;
  const rise = Math.min((halfW + over) * (b.use === USE.church ? 1.1 : 0.78), b.use === USE.church ? 7 : 4.2);
  const ridgeY = E + rise * (halfW / (halfW + over));
  const eaveY = E - rise * (over / (halfW + over));
  const R0 = rr0 - over, R1 = rr1 + over, C0 = cc0 - over, C1 = cc1 + over;
  const hip = b.roof === ROOF.hip && (rr1 - rr0) > 1.2;
  if (!hip) {
    for (const C of [C0, C1]) quadTo(Z.roofs, P(R0, C, eaveY), P(R1, C, eaveY), P(R1, cm, ridgeY), P(R0, cm, ridgeY), roofUv(R0, 0), roofUv(R1, 0), roofUv(R1, halfW * 1.3), roofUv(R0, halfW * 1.3), rc);
    // the gable ends, in the wall's own picture
    for (const r of [rr0, rr1]) {
      const sgn = r === rr0 ? -1 : 1;
      triTo(Z.walls, P(r, cc0, E), P(r, cc1, E), P(r, cm, ridgeY), [0, 0], [(cc1 - cc0) / 3, 0], [(cc1 - cc0) / 6, rise / storey], wc, tPlain, [Rx * sgn, 0, Rz * sgn]);
    }
  } else {
    const inset = Math.min(halfW + over, (R1 - R0) / 2 - 0.05);
    const a = R0 + inset, bb = R1 - inset;
    for (const C of [C0, C1]) quadTo(Z.roofs, P(R0, C, eaveY), P(R1, C, eaveY), P(bb, cm, ridgeY), P(a, cm, ridgeY), roofUv(R0, 0), roofUv(R1, 0), roofUv(bb, halfW * 1.3), roofUv(a, halfW * 1.3), rc);
    triTo(Z.roofs, P(R0, C0, eaveY), P(R0, C1, eaveY), P(a, cm, ridgeY), roofUv(C0, 0), roofUv(C1, 0), roofUv(cm, halfW * 1.3), rc);
    triTo(Z.roofs, P(R1, C0, eaveY), P(R1, C1, eaveY), P(bb, cm, ridgeY), roofUv(C0, 0), roofUv(C1, 0), roofUv(cm, halfW * 1.3), rc);
  }
  // a chimney on near houses
  if (b.near && tier !== "low" && b.use === USE.house && (rr1 - rr0) > 4) {
    // on the ridge: a hipped roof's ridge starts further in (over the slope the chimney hung in the air)
    const inn = hip ? Math.min((rr1 - rr0) / 2, halfW + 0.3) : 0.9, r = (b.tint & 1) ? rr0 + inn : rr1 - inn;
    const [x, , z] = P(r, cm + 0.3, 0);
    boxTo(Z.props, x, z, ridgeY - 0.8, ridgeY + 0.9, 0.7, 0.55, Rx, Rz, hexRGB(T, "#8c4d3a"));
    boxTo(Z.props, x, z, ridgeY + 0.9, ridgeY + 1.05, 0.8, 0.65, Rx, Rz, hexRGB(T, "#6f6a64"));
  }
}

/** Ribbon along a polyline (x,z pairs), `half` either side, at y. */
function ribbonTo(b: Bucket, pts: number[], half: number, y: number, col: V3) {
  const n = pts.length / 2; if (n < 2) return;
  const nrm: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), c = Math.min(n - 1, i + 1);
    let dx = pts[c * 2] - pts[a * 2], dz = pts[c * 2 + 1] - pts[a * 2 + 1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    nrm.push([-dz, dx]);
  }
  for (let i = 0; i < n - 1; i++) {
    const [ax, az] = [pts[i * 2], pts[i * 2 + 1]], [bx, bz] = [pts[i * 2 + 2], pts[i * 2 + 3]];
    const [na, nb] = [nrm[i], nrm[i + 1]];
    const p0: V3 = [ax + na[0] * half, y, az + na[1] * half], p1: V3 = [ax - na[0] * half, y, az - na[1] * half];
    const p2: V3 = [bx - nb[0] * half, y, bz - nb[1] * half], p3: V3 = [bx + nb[0] * half, y, bz + nb[1] * half];
    const uv = (p: V3): [number, number] => [p[0] / 7, p[2] / 7];
    quadTo(b, p0, p1, p2, p3, uv(p0), uv(p1), uv(p2), uv(p3), col);
  }
  // a round-ish cap at each end so joins overlap cleanly (a square one, half a width on)
}

function hedgeTo(b: Bucket, pts: number[], h: number, w: number) {
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.2) continue;
    const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
    const u0 = 0, u1 = L / 2;
    const col: V3 = [1, 1, 1];
    for (const s of [1, -1]) quadTo(b, [ax + nx * s, -0.05, az + nz * s], [bx + nx * s, -0.05, bz + nz * s], [bx + nx * s, h, bz + nz * s], [ax + nx * s, h, az + nz * s], [u0, 0], [u1, 0], [u1, h / 2], [u0, h / 2], col, 0, [nx * s, 0, nz * s]);
    quadTo(b, [ax + nx, h, az + nz], [bx + nx, h, bz + nz], [bx - nx, h, bz - nz], [ax - nx, h, az - nz], [u0, 0], [u1, 0], [u1, w / 2], [u0, w / 2], col);
  }
}

function geometry(T: any, b: Bucket, withTile = false) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(b.n, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(b.uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(b.c, 3));
  if (withTile) g.setAttribute("tile", new T.Float32BufferAttribute(b.t, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

/** The wall material: the atlas, a tile per face (attribute `tile`), repeating inside its tile. */
function wallMaterial(T: any, map: any) {
  const m = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = (sh: any) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float tile;\nvarying float vTile;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvTile = tile;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vTile;").replace("#include <map_fragment>", `
  {
    float ti = floor(vTile + 0.5);
    vec2 org = vec2(mod(ti, 4.0) * 0.25, 0.5 - floor(ti / 4.0) * 0.5);
    vec2 f = 0.006 + fract(vMapUv) * 0.988;
    vec4 sampledDiffuseColor = textureGrad(map, org + f * vec2(0.25, 0.5), dFdx(vMapUv) * vec2(0.25, 0.5), dFdy(vMapUv) * vec2(0.25, 0.5));
    diffuseColor *= sampledDiffuseColor;
  }`);
  };
  m.customProgramCacheKey = () => "nb-wall-atlas-v1";
  return m;
}

/** Draw a layout. Returns the group (not yet in a scene) and its controls. */
export async function drawLayout(T: any, L: Layout, opts: DrawOpts): Promise<NeighbourhoodBuild> {
  const style = AREA_TYPES[builtOr(opts.area)].style;
  const group = new T.Group(); group.name = "neighbourhood";
  const disp: any[] = [];
  const keep = <X>(x: X): X => { disp.push(x); return x; };
  const tex = (c: HTMLCanvasElement, rep = true) => { const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  const wallT = tex(wallAtlasCanvas()); wallT.wrapS = wallT.wrapT = T.ClampToEdgeWrapping;
  const grainT = tex(groundGrainCanvas());
  const slateT = tex(slateCanvas());
  const hedgeT = tex(hedgeCanvas());
  const mats = {
    areas: keep(new T.MeshStandardMaterial({ map: grainT, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })),
    walls: keep(wallMaterial(T, wallT)),
    roofs: keep(new T.MeshStandardMaterial({ map: slateT, vertexColors: true, roughness: 0.85, side: T.DoubleSide })),
    hedges: keep(new T.MeshStandardMaterial({ map: hedgeT, vertexColors: true, roughness: 1, color: "#c9dcb0" })),
  };
  const atlas = opts.atlas !== undefined ? opts.atlas : opts.renderer ? await loadCardAtlas(T, opts.renderer).catch(() => null) : null;
  const treeMat = atlas ? keep(cardMaterial(T, atlas.map, opts.tier === "low" ? null : atlas.nrm)) : null;
  const zoneGroups: { g: any; box: any }[] = [];
  const lampCol = hexRGB(T, "#4a4f55"), lampHead = hexRGB(T, "#f3efd8");
  for (const zn of ZONES) {
    const Zl = L.zones[zn];
    // one ground draw (greens, fields, roads, pavements: the roads sit higher), walls carry the props
    const ground = bucket(), walls = bucket();
    const Z: ZoneBuckets = { areas: ground, ways: ground, walls, roofs: bucket(), props: walls, hedges: bucket() };
    // ground areas
    for (const a of Zl.areas) {
      const n = a.ring.length / 2; if (n < 3) continue;
      const contour: any[] = []; for (let i = 0; i < n; i++) contour.push(new T.Vector2(a.ring[i * 2], a.ring[i * 2 + 1]));
      let tris: number[][] = [];
      try { tris = T.ShapeUtils.triangulateShape(contour, []); } catch { continue; }
      const kind = a.kind === "grass" || a.kind === "park" ? a.kind : a.kind;
      const col = hexRGB(T, kind === "parking" && opts.leaveOut ? "#57504f" : kind === "grass" ? style.lawn : AREA_COL[kind] ?? "#8fb06a");
      const y = AREA_Y[kind] ?? -0.017;
      for (const [i0, i1, i2] of tris) {
        const P = (k: number): V3 => [a.ring[k * 2], y, a.ring[k * 2 + 1]];
        const U = (k: number): [number, number] => [a.ring[k * 2] / 7, a.ring[k * 2 + 1] / 7];
        triTo(Z.areas, P(i0), P(i1), P(i2), U(i0), U(i1), U(i2), col);
      }
    }
    // roads and their pavements (paths and tracks below roads, pavements below both)
    for (const r of Zl.roads) if (r.pave > 0 && !opts.leaveOut?.pave.has(r)) ribbonTo(Z.ways, r.pts, r.w / 2 + r.pave, 0.035, hexRGB(T, PAVING));
    for (const r of Zl.roads) {
      if (opts.leaveOut?.road.has(r)) continue;
      const col = hexRGB(T, ROAD_COL[r.kind] ?? TARMAC);
      ribbonTo(Z.ways, r.pts, r.w / 2, r.kind === "path" || r.kind === "track" ? 0.05 : 0.065, col);
    }
    for (const s of Zl.pave) {
      // [inner x, z, outer x, z] along the drive's road: a strip at the drive's own pavement height
      for (let i = 0; i + 7 < s.length; i += 4) {
        const p0: V3 = [s[i], 0.12, s[i + 1]], p1: V3 = [s[i + 2], 0.12, s[i + 3]], p2: V3 = [s[i + 6], 0.12, s[i + 7]], p3: V3 = [s[i + 4], 0.12, s[i + 5]];
        const uv = (p: V3): [number, number] => [p[0] / 7, p[2] / 7];
        quadTo(Z.ways, p0, p1, p2, p3, uv(p0), uv(p1), uv(p2), uv(p3), hexRGB(T, PAVING));
        // the kerb's face, toward the road
        quadTo(Z.ways, [s[i], 0.0, s[i + 1]], [s[i + 4], 0.0, s[i + 5]], [s[i + 4], 0.12, s[i + 5]], [s[i], 0.12, s[i + 1]], [0, 0], [0.3, 0], [0.3, 0.02], [0, 0.02], hexRGB(T, "#9d988e"), 0, [s[i] - s[i + 2], 0, s[i + 1] - s[i + 3]]);
      }
    }
    // buildings
    for (const b of Zl.bldg) buildHouse(T, Z, b, style, opts.tier);
    // lamps
    for (const lp of Zl.lamps) {
      let dx = lp.ax - lp.x, dz = lp.az - lp.z; const L2 = Math.hypot(dx, dz);
      if (L2 < 0.01) { dx = 1; dz = 0; } else { dx /= L2; dz /= L2; }
      boxTo(Z.props, lp.x, lp.z, -0.05, 5.2, 0.12, 0.12, dx, dz, lampCol);
      boxTo(Z.props, lp.x + dx * 0.42, lp.z + dz * 0.42, 5.1, 5.2, 0.9, 0.1, dx, dz, lampCol);
      boxTo(Z.props, lp.x + dx * 0.75, lp.z + dz * 0.75, 4.98, 5.1, 0.42, 0.2, dx, dz, lampHead);
    }
    // hedges, garden walls, fences
    for (const br of Zl.barriers) {
      if (br.kind === "hedge" && opts.tier !== "low") hedgeTo(Z.hedges, br.pts, zn === "country" ? 1.8 : 1.3, zn === "country" ? 1.1 : 0.7);
      else if (br.kind === "hedge") {
        // Low: plain green boxes in the walls' draw (one draw less a district)
        const col = hexRGB(T, "#3d6a32");
        for (let i = 0; i + 3 < br.pts.length; i += 2) {
          const ax = br.pts[i], az = br.pts[i + 1], bx = br.pts[i + 2], bz = br.pts[i + 3];
          const L2 = Math.hypot(bx - ax, bz - az); if (L2 < 0.2) continue;
          boxTo(Z.props, (ax + bx) / 2, (az + bz) / 2, -0.05, zn === "country" ? 1.8 : 1.3, L2 + 0.1, zn === "country" ? 1.1 : 0.7, bx - ax, bz - az, col);
        }
      }
      else if (opts.tier !== "low" || zn !== "country") {
        const col = hexRGB(T, br.kind === "wall" ? "#9a5a44" : "#7a5a3c");
        for (let i = 0; i + 3 < br.pts.length; i += 2) {
          const ax = br.pts[i], az = br.pts[i + 1], bx = br.pts[i + 2], bz = br.pts[i + 3];
          const L2 = Math.hypot(bx - ax, bz - az); if (L2 < 0.2) continue;
          boxTo(Z.props, (ax + bx) / 2, (az + bz) / 2, -0.05, br.kind === "wall" ? 1.1 : 1.3, L2 + 0.05, br.kind === "wall" ? 0.28 : 0.06, bx - ax, bz - az, col);
        }
      }
    }
    // join and add
    const zg = new T.Group(); zg.name = `nb-${zn}`;
    const add = (b: Bucket, mat: any, name: string, tile = false, shadow = false) => {
      if (!b.p.length) return;
      const m = new T.Mesh(keep(geometry(T, b, tile)), mat); m.name = name;
      m.castShadow = !!opts.shadows && shadow; m.receiveShadow = !!opts.shadows; m.matrixAutoUpdate = false; m.updateMatrix();
      zg.add(m);
    };
    add(ground, mats.areas, "ground"); add(walls, mats.walls, "walls", true, true);
    add(Z.roofs, mats.roofs, "roofs", false, true); add(Z.hedges, mats.hedges, "hedges");
    // trees (the garden's textured trees), near ones at the fuller level
    if (treeMat && Zl.trees.length) {
      const bin = newCardBin();
      let seed = 101 + ZONES.indexOf(zn) * 977;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (const t of Zl.trees) {
        const from = bin.p.length / 9;
        const lod = opts.tier === "low" ? 2 : t.d < 26 ? 1 : 2;
        addCardTree(T, bin, { h: 1.3, w: 0.8, pine: t.pine, seed: Math.floor(rnd() * 1e6), lod: lod as 1 | 2 });
        placeCardsSince(bin, from, t.x, 0, t.z, (zn === "country" ? 8 + rnd() * 5 : 6.5 + rnd() * 4) / 1.3, rnd() * 6.28);
      }
      const tm = new T.Mesh(keep(cardGeometry(T, bin)), treeMat); tm.name = "trees"; tm.castShadow = !!opts.shadows; tm.matrixAutoUpdate = false; tm.updateMatrix();
      zg.add(tm);
    }
    if (!zg.children.length) continue;
    const box = new T.Box3().setFromObject(zg);
    group.add(zg);
    zoneGroups.push({ g: zg, box });
  }
  const drawDistance = opts.drawDistance ?? REACH[opts.tier] + 10;
  const tmp = new T.Vector3();
  let last = { draws: 0, triangles: 0, meshes: 0 };
  const update = (camera: any) => {
    camera.getWorldPosition(tmp);
    const inv = new T.Matrix4().copy(group.matrixWorld).invert();
    const p = tmp.clone().applyMatrix4(inv);
    let draws = 0, triangles = 0, meshes = 0;
    for (const z of zoneGroups) {
      const d = z.box.distanceToPoint(p);
      z.g.visible = d < drawDistance;
      if (z.g.visible) for (const m of z.g.children) { draws++; meshes++; triangles += m.geometry.attributes.position.count / 3; }
    }
    last = { draws, triangles, meshes };
  };
  return {
    group, layout: L, update, stats: () => last,
    dispose: () => { group.removeFromParent(); for (const d of disp) d.dispose?.(); },
  };
}

export interface BuildOpts extends DrawOpts {
  /** The drive's route (../drive3d/route.ts buildRoute(DRIVE_IN)): the map's spine, always the drive IN. */
  route: RouteLike;
  seed?: number;
  /** Already fetched chunks (tests, a second build). */
  chunks?: Record<string, ChunkFile>;
}

/** Fetch the area type's chunks (cached by the browser). */
export async function fetchAreaChunks(area: AreaTypeId): Promise<Record<string, ChunkFile>> {
  const A = AREA_TYPES[builtOr(area)];
  const ids = Array.from(new Set(Object.values(A.chunks)));
  const files = await Promise.all(ids.map((id) => fetchChunk(id)));
  const out: Record<string, ChunkFile> = {};
  ids.forEach((id, i) => { out[id] = files[i]; });
  return out;
}

/** Lay the map out along a route (pure; also used by the tests). */
export function layoutFor(route: RouteLike, area: AreaTypeId, chunks: Record<string, ChunkFile>, tier: Quality3d, seed = 1): Layout {
  const A = AREA_TYPES[builtOr(area)];
  const map = worldMapFor(route, A.id, seed, { home: (chunks[A.chunks.home]?.anchorLen ?? 3000) / 10, centre: (chunks[A.chunks.centre]?.anchorLen ?? 2000) / 10 }, chunks);
  return layoutWorld(map, chunks, route, { reach: REACH[tier], maxTrees: TREES_PER_ZONE[tier], maxBldg: BLDG_PER_ZONE[tier] });
}

/**
 * THE API: build the neighbourhood for a route and add it to `scene`. `T` is three.js.
 * Returns the controls (call `update(camera)` each frame; `dispose()` when the scene goes).
 */
export async function buildNeighbourhood(T: any, scene: any, opts: BuildOpts): Promise<NeighbourhoodBuild> {
  const chunks = opts.chunks ?? await fetchAreaChunks(opts.area);
  const L = layoutFor(opts.route, opts.area, chunks, opts.tier, opts.seed ?? 1);
  const nb = await drawLayout(T, L, opts);
  scene.add(nb.group);
  return nb;
}

export type { Zone };
