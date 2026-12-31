/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE HOUSE GROUND DETAIL — the fourth part of the house look (3 Dec 2026), after the light
 * (./baseline.ts), the surfaces (./materials.ts) and the scenery (./scenery.ts).
 *
 * Harry on the scenery stills: "still flat concrete, pathing and nuance needed." So every outdoor area can
 * ask for the things that tell you where people walk and how old a place is:
 *
 *     const gd = houseGround(THREE, scene, { area: "karting", tier, mats });
 *     gd.path([[0, 0], [4, 6], [5, 14]], { kind: "gravel", width: 1.6 });    // a path along a curve, soft edges
 *     gd.path(points, { kind: "worn", width: 0.9 });                           // a desire line across grass
 *     gd.edge(points, { side: 1 });                                            // worn soil where grass meets a hard edge
 *     gd.grime(points, { side: -1 });                                          // the dark band at a wall's or fence's foot
 *     gd.kerb(points, { road: 1 });                                            // kerb stones with a chamfer, the gutter
 *     gd.slabs(x0, x1, z0, z1, { joint: 3.5 });                                // concrete slabs, expansion joints
 *     gd.mark("manhole", x, z, 0.7); gd.marks(box, 12, ["oil", "crack"]);      // marks: oil, cracks, drains...
 *     gd.line(points, { width: 0.12, dash: [2, 2] });                          // a painted line, worn at its edges
 *     gd.done();                                                               // join it all: two draws
 *
 * EVERYTHING LIES ON A SURFACE as one see-through mesh with ONE painted picture (./groundCanvases.ts
 * groundAtlasCanvas): one material, one draw for all of an area's paths, edges, grime and marks. The
 * solid pieces (kerb stones, slabs) are one more draw in the house concrete. Nothing is downloaded.
 * Low quality: the same pieces, the colour picture at half size, no shine map.
 *
 * Heights: a piece lies `y` metres over the ground (default 1.2 cm) and is drawn pushed towards the camera
 * (polygon offset), so it never flickers against the ground under it.
 */
import type { Quality3d } from "../three3d/quality";
import type { HouseMaterials } from "./materials";
import { ATLAS_SLOTS, MARKS, MARKS_W, MARKS_X, STRIPS, groundAtlasCanvas, groundRoughCanvas, type MarkKind, type StripKind } from "./groundCanvases";

type XZ = [number, number];

export interface GroundOptions { area: string; tier: Quality3d; mats: HouseMaterials; seed?: number }
export interface PathOpts {
  /** "gravel": a park path. "dirt": packed earth. "worn": a desire line across grass. "edge"/"grime"/"gutter"/"line": see their own calls. */
  kind?: StripKind;
  /** Metres across (default 1.6; a desire line 0.9). */
  width?: number;
  /** Turn the points into a smooth curve (default true). */
  smooth?: boolean;
  /** Metres over the ground (default 0.012). */
  y?: number;
  /** A colour over the picture (default white = the picture's own). */
  tint?: string;
  /** How solid, 0..1 (default 1). */
  opacity?: number;
  /** Fade in and out over this many metres at the two ends (default 1; 0 = cut square). */
  fade?: number;
}
export interface GroundKit {
  /** A strip along a curve through `points`, with soft edges (see PathOpts). */
  path(points: XZ[], o?: PathOpts): void;
  /** Worn soil where grass meets a hard edge: lies on the grass, along `points`, on `side` (+1 left of the walking direction, -1 right). Tufts go with it (scenery.tuftsAlong). */
  edge(points: XZ[], o?: { side?: 1 | -1; width?: number; y?: number; tint?: string }): void;
  /** The dark band at the foot of a wall or fence along `points`: up the wall on its `side`, and on the ground in front of it. */
  grime(points: XZ[], o?: { side?: 1 | -1; h?: number; ground?: number; out?: number; opacity?: number; wallOnly?: boolean; groundOnly?: boolean }): void;
  /** Kerb stones along `points` (0.9 m stones, a chamfer on the road side, a hair of joint between them), and the gutter on the road's side (`road`: +1 left, -1 right). */
  kerb(points: XZ[], o?: { road?: 1 | -1; w?: number; h?: number; colour?: string; gutter?: number; smooth?: boolean; /** Seen from a car, not from your knees: one piece a stone, its road side and top only (6 triangles, not 48). */ far?: boolean }): void;
  /** Concrete slabs over [x0, x1] x [z0, z1] with expansion joints every `joint` metres, each slab its own tone, darker at its edges. */
  slabs(x0: number, x1: number, z0: number, z1: number, o?: { joint?: number; colour?: string; y?: number; seed?: number }): void;
  /** One mark (oil, crack, rain stain, worn earth, a drain grate, a manhole cover), `size` metres, turned `turn`. */
  mark(kind: MarkKind, x: number, z: number, size: number, o?: { turn?: number; y?: number; tint?: string; opacity?: number; stretch?: number }): void;
  /** `n` marks scattered over a box [x0, x1, z0, z1] (`skip` leaves a spot out). */
  marks(box: [number, number, number, number], n: number, kinds: MarkKind[], o?: { size?: [number, number]; skip?: (x: number, z: number) => boolean; y?: number; seed?: number; opacity?: number }): void;
  /** A painted line along `points`, worn at its edges; `dash`: [on, off] metres. */
  line(points: XZ[], o?: { width?: number; dash?: [number, number]; y?: number; tint?: string; smooth?: boolean }): void;
  /** Join everything into its meshes and add them to the scene. Call once, after the last piece. */
  done(): void;
  /** Draws and triangles this kit added (after done). */
  stats(): GroundNote;
}
export interface GroundNote { area: string; tier: Quality3d; draws: number; triangles: number; pieces: number }
const NOTES = new Map<string, GroundNote>();
export function areaGround(): GroundNote[] { return Array.from(NOTES.values()); }

// the pictures: kept for the page's life, shared by every area
let ATLAS: { tex: any; size: number } | null = null;
let ROUGH: any = null;

function rand(seed: number) { let s = (seed * 2654435761) % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/** A smooth curve through the points (Catmull-Rom), sampled about every `step` metres. */
export function smoothPath(pts: XZ[], step = 0.5): XZ[] {
  if (pts.length < 3) return densify(pts, step);
  const out: XZ[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function densify(pts: XZ[], step: number): XZ[] {
  const out: XZ[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
/** Distances along a polyline, and the left-hand normal at each point (averaged at the corners). */
function frame(pts: XZ[]): { d: number[]; nx: number[]; nz: number[] } {
  const d = [0], nx: number[] = [], nz: number[] = [];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    // left of the walking direction (x, z) → (-z, x)... with +y up and looking along +t, left is (tz, -tx)
    nx.push(tz); nz.push(-tx);
  }
  return { d, nx, nz };
}

export function houseGround(T: any, scene: any, o: GroundOptions): GroundKit {
  const low = o.tier === "low";
  const note: GroundNote = { area: o.area, tier: o.tier, draws: 0, triangles: 0, pieces: 0 };
  NOTES.set(o.area, note);
  if (typeof window !== "undefined") (window as any).__houseGround = note;
  // the see-through layer: positions, normals, uv, colour with alpha
  const D = { p: [] as number[], n: [] as number[], uv: [] as number[], c: [] as number[] };
  // the solid layer (kerbs, slabs): the house concrete with tones
  const S = { p: [] as number[], n: [] as number[], uv: [] as number[], c: [] as number[] };
  const col = (hex: string | undefined) => { const c = new T.Color(hex ?? "#ffffff"); return [c.r, c.g, c.b]; };
  const sl = 1 / ATLAS_SLOTS, m = 0.004;
  const stripU = (k: StripKind, u: number) => STRIPS[k].x * sl + m + u * (STRIPS[k].w * sl - 2 * m);
  /** One vertex of the see-through layer. */
  const dv = (x: number, y: number, z: number, n: number[], u: number, v: number, c: number[], a: number) => { D.p.push(x, y, z); D.n.push(n[0], n[1], n[2]); D.uv.push(u, v); D.c.push(c[0], c[1], c[2], a); };
  /**
   * The last triangle added to a layer faces the way of its normal (front side out): swap two corners if
   * not. Without this a piece laid right-to-left would show its back, lit from below (dark).
   */
  const orient = (L: { p: number[]; n: number[]; uv: number[]; c: number[] }, cs: number) => {
    const i = L.p.length - 9, P = L.p;
    const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * L.n[i] + cy * L.n[i + 1] + cz * L.n[i + 2] >= 0) return;
    const swap = (arr: number[], w: number, base: number) => { for (let k = 0; k < w; k++) { const a = base + w + k, b = base + 2 * w + k, t = arr[a]; arr[a] = arr[b]; arr[b] = t; } };
    swap(L.p, 3, i); swap(L.n, 3, i); swap(L.uv, 2, (i / 9) * 6); swap(L.c, cs, (i / 9) * 3 * cs);
  };
  const UP = [0, 1, 0];
  /** v in the picture (its own 0..1 up the canvas: three's flipY puts canvas row 0 at v = 1). */
  const vOf = (t: number) => 1 - t;

  /**
   * A strip along a polyline, `w0`..`w1` metres to the left (negative: right), cut wherever the picture's
   * copy ends so it repeats cleanly. u runs 0 at w0 to 1 at w1.
   */
  const ribbon = (pts: XZ[], kind: StripKind, w0: number, w1: number, y: number, tint: number[], alpha: number, fade: number, vertical?: { h: number; out: number }) => {
    if (pts.length < 2) return;
    const { d, nx, nz } = frame(pts), L = STRIPS[kind].metres, total = d[d.length - 1];
    // the cut points: every sample, plus every whole copy of the picture
    const cuts: number[] = [...d];
    for (let k = 1; k * L < total; k++) cuts.push(k * L);
    cuts.sort((a, b) => a - b);
    const at = (s: number) => {
      let i = 0; while (i < d.length - 2 && d[i + 1] < s) i++;
      const t = d[i + 1] > d[i] ? (s - d[i]) / (d[i + 1] - d[i]) : 0;
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      let ax = nx[i] + (nx[i + 1] - nx[i]) * t, az = nz[i] + (nz[i + 1] - nz[i]) * t; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;
      return { x, z, ax, az };
    };
    const fadeA = (s: number) => fade > 0 ? Math.min(1, s / fade, (total - s) / fade) : 1;
    for (let i = 0; i < cuts.length - 1; i++) {
      const s0 = cuts[i], s1 = cuts[i + 1];
      if (s1 - s0 < 1e-4) continue;
      const k = Math.floor((s0 + 1e-5) / L), v0 = s0 / L - k, v1 = Math.min(1, s1 / L - k);
      const A = at(s0), B = at(s1), a0 = alpha * fadeA(s0), a1 = alpha * fadeA(s1);
      const corner = (P: typeof A, w: number, h: number) => vertical ? [P.x + P.ax * vertical.out, y + h, P.z + P.az * vertical.out] : [P.x + P.ax * w, y, P.z + P.az * w];
      const vs = vertical ? Math.sign(vertical.out) || 1 : 1;
      const nrm = (P: typeof A) => vertical ? [P.ax * vs, 0, P.az * vs] : UP;
      const q: [typeof A, number, number, number, number][] = vertical
        ? [[A, 0, 0, v0, a0], [B, 0, 0, v1, a1], [B, 0, vertical.h, v1, a1], [A, 0, vertical.h, v0, a0]]
        : [[A, w0, 0, v0, a0], [B, w0, 0, v1, a1], [B, w1, 0, v1, a1], [A, w1, 0, v0, a0]];
      const vtx = q.map(([P, w, h, v, a], j) => ({ p: corner(P, w, h), n: nrm(P), u: stripU(kind, j < 2 ? 0 : 1), v: vOf(v), a }));
      for (const tri of [[0, 1, 2], [0, 2, 3]]) { for (const j of tri) { const V = vtx[j]; dv(V.p[0], V.p[1], V.p[2], V.n, V.u, V.v, tint, V.a); } orient(D, 4); }
    }
    note.pieces++;
  };

  const kit: GroundKit = {
    path(points, po = {}) {
      const pts = po.smooth === false ? densify(points, 0.5) : smoothPath(points, 0.4);
      const w = po.width ?? (po.kind === "worn" ? 0.9 : 1.6);
      ribbon(pts, po.kind ?? "gravel", -w / 2, w / 2, po.y ?? 0.012, col(po.tint), po.opacity ?? 1, po.fade ?? 1);
    },
    edge(points, eo = {}) {
      const pts = smoothPath(points, 0.4), s = eo.side ?? 1, w = eo.width ?? 0.45;
      ribbon(pts, "edge", 0, s * w, eo.y ?? 0.011, col(eo.tint), 1, 0.6);
    },
    grime(points, go = {}) {
      const pts = densify(points, 0.5), s = go.side ?? 1, a = go.opacity ?? 0.85;
      // up the wall (a hair off its face) ...
      if (!go.groundOnly) ribbon(pts.map(([x, z]) => [x, z]), "grime", 0, 0, 0, col("#ffffff"), a, 0, { h: go.h ?? 0.45, out: s * (go.out ?? 0.012) });
      // ... and on the ground in front of it
      if (!go.wallOnly) ribbon(pts, "grime", s * (go.out ?? 0.012), s * (go.ground ?? 0.55), 0.011, col("#ffffff"), a * 0.85, 0);
    },
    kerb(points, ko = {}) {
      const pts = ko.smooth ? smoothPath(points, 0.3) : densify(points, 0.3);
      const road = ko.road ?? 1, w = ko.w ?? 0.15, h = ko.h ?? 0.12, ch = 0.03;
      const { d, nx, nz } = frame(pts), total = d[d.length - 1];
      const base = col(ko.colour ?? "#c9c5bb"), r = rand(77 + pts.length);
      // the stone's cross-section, from the road side's foot round to the far side's foot: [across (towards the
      // road = +), up]; a chamfer on the road side's top edge, a small one on the far side
      const prof: [number, number][] = [[w / 2, -0.02], [w / 2, h - ch], [w / 2 - ch, h], [-w / 2 + 0.01, h], [-w / 2, h - 0.01], [-w / 2, -0.02]];
      if (ko.far) prof.length = 4;
      const stone = 0.915, gap = 0.006, n = Math.max(1, Math.round(total / stone)), len = total / n;
      const at = (s: number) => {
        let i = 0; while (i < d.length - 2 && d[i + 1] < s) i++;
        const t = d[i + 1] > d[i] ? (s - d[i]) / (d[i + 1] - d[i]) : 0;
        return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, z: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, ax: (nx[i] + (nx[i + 1] - nx[i]) * t) * road, az: (nz[i] + (nz[i + 1] - nz[i]) * t) * road };
      };
      const sv = (P: number[], N: number[], u: number, v: number, c: number[]) => { S.p.push(P[0], P[1], P[2]); S.n.push(N[0], N[1], N[2]); S.uv.push(u, v); S.c.push(c[0], c[1], c[2]); };
      for (let k = 0; k < n; k++) {
        const s0 = k * len + gap / 2, s1 = (k + 1) * len - gap / 2;
        // each stone a little different (cut from different batches), the odd one darker
        const tone = 0.88 + r() * 0.16 - (r() < 0.12 ? 0.1 : 0), c = [base[0] * tone, base[1] * tone, base[2] * tone];
        const steps = ko.far ? 1 : Math.max(1, Math.ceil((s1 - s0) / 0.3));
        for (let j = 0; j < steps; j++) {
          const A = at(s0 + ((s1 - s0) * j) / steps), B = at(s0 + ((s1 - s0) * (j + 1)) / steps);
          const ua = s0 + ((s1 - s0) * j) / steps, ub = s0 + ((s1 - s0) * (j + 1)) / steps;
          let vAcc = 0;
          for (let e = 0; e < prof.length - 1; e++) {
            const [a0, h0] = prof[e], [a1, h1] = prof[e + 1];
            const seg = Math.hypot(a1 - a0, h1 - h0);
            // the face's normal: across and up, from the profile's own slope (outward)
            const fnA = h1 - h0, fnU = -(a1 - a0), fl = Math.hypot(fnA, fnU) || 1;
            const N = [ (A.ax * fnA) / fl, fnU / fl, (A.az * fnA) / fl ];
            const P = (Q: typeof A, a: number, hh: number) => [Q.x + Q.ax * a, hh, Q.z + Q.az * a];
            // the chamfer edges catch light: a touch paler; the foot a touch darker (contact)
            const k0 = h0 < 0.02 ? 0.78 : e === 1 ? 1.06 : 1, k1 = h1 < 0.02 ? 0.78 : e === 1 ? 1.06 : 1;
            const c0 = [c[0] * k0, c[1] * k0, c[2] * k0], c1 = [c[0] * k1, c[1] * k1, c[2] * k1];
            sv(P(A, a0, h0), N, ua, vAcc, c0); sv(P(B, a0, h0), N, ub, vAcc, c0); sv(P(B, a1, h1), N, ub, vAcc + seg, c1); orient(S, 3);
            sv(P(A, a0, h0), N, ua, vAcc, c0); sv(P(B, a1, h1), N, ub, vAcc + seg, c1); sv(P(A, a1, h1), N, ua, vAcc + seg, c1); orient(S, 3);
            vAcc += seg;
          }
        }
        if (ko.far) continue;
        // the stone's two ends (the joint's faces), flat
        for (const [s, sign] of [[s0, -1], [s1, 1]] as [number, number][]) {
          const Q = at(s), tx = -Q.az * road, tz = Q.ax * road; // along the kerb
          const N = [(tx * sign), 0, (tz * sign)];
          const ring = prof.map(([a, hh]) => [Q.x + Q.ax * a, hh, Q.z + Q.az * a]);
          for (let e = 1; e < ring.length - 1; e++) { sv(ring[0], N, 0, 0, c); sv(ring[e], N, 0.1, 0.1, c); sv(ring[e + 1], N, 0.1, 0.2, c); orient(S, 3); }
        }
      }
      // the gutter: a damp, gritty channel on the road side, along the stones' foot
      const gw = ko.gutter ?? 0.35;
      if (gw > 0) ribbon(pts, "gutter", road * w / 2, road * (w / 2 + gw), 0.013, col("#ffffff"), 0.9, 0);
      note.pieces++;
    },
    slabs(x0, x1, z0, z1, so = {}) {
      const J = so.joint ?? 3.5, y = so.y ?? 0.01, r = rand(so.seed ?? 31), base = col(so.colour ?? "#c3c1bb");
      const nx = Math.max(1, Math.round((x1 - x0) / J)), nz = Math.max(1, Math.round((z1 - z0) / J));
      const jw = 0.008, e = 0.05;
      const sv = (x: number, yy: number, z: number, c: number[]) => { S.p.push(x, yy, z); S.n.push(0, 1, 0); S.uv.push(x, z); S.c.push(c[0], c[1], c[2]); };
      const quad = (ax: number, az: number, bx: number, bz: number, yy: number, ca: number[][]) => {
        // ca: colours at (ax,az) (bx,az) (bx,bz) (ax,bz)
        sv(ax, yy, az, ca[0]); sv(ax, yy, bz, ca[3]); sv(bx, yy, bz, ca[2]);
        sv(ax, yy, az, ca[0]); sv(bx, yy, bz, ca[2]); sv(bx, yy, az, ca[1]);
      };
      // the joints: one dark sheet under the slabs, seen in the gaps
      const dark = [base[0] * 0.3, base[1] * 0.3, base[2] * 0.3];
      quad(x0, z0, x1, z1, y - 0.004, [dark, dark, dark, dark]);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const ax = x0 + ((x1 - x0) * i) / nx + (i ? jw : 0), bx = x0 + ((x1 - x0) * (i + 1)) / nx - (i < nx - 1 ? jw : 0);
        const az = z0 + ((z1 - z0) * j) / nz + (j ? jw : 0), bz = z0 + ((z1 - z0) * (j + 1)) / nz - (j < nz - 1 ? jw : 0);
        // each slab poured on its own day: its own tone; its edges a little darker (the arris, dirt in the joint)
        const t = 0.9 + r() * 0.16, c = [base[0] * t, base[1] * t, base[2] * t], ce = [c[0] * 0.84, c[1] * 0.84, c[2] * 0.84];
        const xs = [ax, ax + e, bx - e, bx], zs = [az, az + e, bz - e, bz];
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
          const inner = (p: number, q: number) => (p === 1 || p === 2) && (q === 1 || q === 2);
          const cc = (p: number, q: number) => inner(p, q) ? c : ce;
          quad(xs[a], zs[b], xs[a + 1], zs[b + 1], y, [cc(a, b), cc(a + 1, b), cc(a + 1, b + 1), cc(a, b + 1)]);
        }
      }
      note.pieces++;
    },
    mark(kind, x, z, size, mo = {}) {
      const i = MARKS.indexOf(kind), turn = mo.turn ?? 0, st = mo.stretch ?? 1;
      const u0 = MARKS_X * sl + m, u1 = (MARKS_X + MARKS_W) * sl - m, t0 = i / 8 + 0.004, t1 = (i + 1) / 8 - 0.004;
      const c = Math.cos(turn), s = Math.sin(turn), hx = (size * st) / 2, hz = size / 2, y = mo.y ?? 0.014, tint = col(mo.tint), a = mo.opacity ?? 1;
      const P = (lx: number, lz: number) => [x + lx * c + lz * s, z - lx * s + lz * c];
      const q: [number, number, number, number][] = [[-hx, -hz, u0, vOf(t0)], [hx, -hz, u1, vOf(t0)], [hx, hz, u1, vOf(t1)], [-hx, hz, u0, vOf(t1)]];
      for (const tri of [[0, 2, 1], [0, 3, 2]]) { for (const j of tri) { const [lx, lz, u, v] = q[j], [px, pz] = P(lx, lz); dv(px, y, pz, UP, u, v, tint, a); } orient(D, 4); }
      note.pieces++;
    },
    marks(box, n, kinds, mo = {}) {
      const r = rand(mo.seed ?? 13), [x0, x1, z0, z1] = box, [s0, s1] = mo.size ?? [0.6, 1.6];
      for (let k = 0, put = 0; k < n * 4 && put < n; k++) {
        const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(), kind = kinds[Math.floor(r() * kinds.length) % kinds.length], size = s0 + (s1 - s0) * r(), turn = r() * 6.28, op = 0.55 + r() * 0.45;
        if (mo.skip?.(x, z)) continue;
        kit.mark(kind, x, z, size, { turn, y: (mo.y ?? 0.013) + put * 0.00002, opacity: (mo.opacity ?? 1) * op, stretch: kind.startsWith("crack") ? 1.6 : 1 });
        put++;
      }
    },
    line(points, lo = {}) {
      const pts = lo.smooth ? smoothPath(points, 0.4) : densify(points, 0.5), w = lo.width ?? 0.12;
      if (!lo.dash) { ribbon(pts, "line", -w / 2, w / 2, lo.y ?? 0.014, col(lo.tint), 1, 0); return; }
      // dashed: cut the line into its dashes
      const { d } = frame(pts), total = d[d.length - 1], [on, off] = lo.dash;
      for (let s = 0; s < total; s += on + off) {
        const a = s, b = Math.min(total, s + on), seg: XZ[] = [];
        for (let i = 0; i < pts.length; i++) if (d[i] > a && d[i] < b) seg.push(pts[i]);
        const pt = (q: number) => { let i = 0; while (i < d.length - 2 && d[i + 1] < q) i++; const t = d[i + 1] > d[i] ? (q - d[i]) / (d[i + 1] - d[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t] as XZ; };
        ribbon([pt(a), ...seg, pt(b)], "line", -w / 2, w / 2, lo.y ?? 0.014, col(lo.tint), 1, 0);
      }
    },
    done() {
      if (D.p.length) {
        const size = low ? 512 : 1024;
        if (!ATLAS || ATLAS.size < size) {
          const t = new T.CanvasTexture(groundAtlasCanvas(size));
          t.colorSpace = T.SRGBColorSpace; t.anisotropy = low ? 2 : 8;
          ATLAS = { tex: t, size };
        }
        if (!low && !ROUGH) { ROUGH = new T.CanvasTexture(groundRoughCanvas(512)); ROUGH.colorSpace = T.NoColorSpace; ROUGH.anisotropy = 4; }
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(D.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(D.n, 3));
        g.setAttribute("uv", new T.Float32BufferAttribute(D.uv, 2)); g.setAttribute("color", new T.Float32BufferAttribute(D.c, 4));
        g.computeBoundingSphere();
        const mat = new T.MeshStandardMaterial({
          map: ATLAS.tex, roughnessMap: low ? null : ROUGH, roughness: 1, metalness: 0, vertexColors: true,
          transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
        });
        mat.name = "house:groundDetail";
        const me = new T.Mesh(g, mat);
        me.receiveShadow = true; me.renderOrder = 1;
        scene.add(me);
        note.draws++; note.triangles += D.p.length / 9;
      }
      if (S.p.length) {
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(S.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(S.n, 3));
        g.setAttribute("uv", new T.Float32BufferAttribute(S.uv, 2)); g.setAttribute("color", new T.Float32BufferAttribute(S.c, 3));
        g.computeBoundingSphere();
        const me = new T.Mesh(g, o.mats.concrete({ colour: "#ffffff", tones: true }));
        me.receiveShadow = true; me.castShadow = !low;
        scene.add(me);
        note.draws++; note.triangles += S.p.length / 9;
      }
    },
    stats: () => ({ ...note }),
  };
  return kit;
}
