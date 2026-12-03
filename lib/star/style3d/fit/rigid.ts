/**
 * RIGID AUTHORED ITEMS: THE GAME WAY (docs/plans/ACCESSORY_FIT.md "v2"; Harry, 3 Dec 2026: "there has to be a
 * better way to do accessories").
 *
 * The first fit (v1) shrink-wrapped each item round whatever lumps a head has: the image-to-3D heads are one fused
 * mesh with the hair baked in, so the kart helmet came out a lumpy balloon moulded on each quiff and bun. Games do
 * it the other way round, and so does this file:
 *
 *   1. Each item is ONE modelled object, the same on every head: a kart helmet is a round smooth shell with a
 *      visor, a chin bar and two stripes; a cap is a six-panel crown with a peak; a beanie a knitted dome with a
 *      folded cuff. They are modelled here in code (an item's own "unit" frame), not measured off anyone.
 *   2. It is put on with one uniform scale and one offset, worked out from a few measured numbers of the head
 *      (style3d/fit/fitData.json: the face, ears, jaw and chin, the brow, the eye line, the side of the head). Never
 *      a point-by-point mould.
 *   3. What still stands out of it (a quiff, a bun, a ponytail) is HAT HAIR: pressed in under it (./cover.ts), or
 *      hidden when it is a separate hair file under a full helmet. The item is sized so the face never needs it.
 *
 * Shapes are analytic (a superellipsoid shell, a superellipse crown), so "inside the item" is a formula: the press
 * and the checks read the same numbers the mesh is built from.
 *
 * Every builder returns geometry in the BIND space (the body file's own), with colour and shine per vertex
 * (toon/accessories.ts accessoryMaterial), and `rigid`: how it was placed (the bench checks every head wears the
 * same shape: tests/star/accessoryFit.mts).
 */
import type * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cageRadius, faceFrontMax, headSide, type HeadFit, type V3 } from "./measure";
import type { Press } from "./cover";

type Three = typeof import("three");
type V = THREE.Vector3;

/** How a rigid item was put on: bind = o + s · R · unit. Parts: vertex ranges that are the item's fixed shape. */
export interface RigidInfo {
  id: string; s: number; o: [number, number, number]; tilt: number; parts: { start: number; count: number }[];
  /** A ring round a limb: its frame's three axes (x, y, z as 9 numbers, bind space): unit = basisᵀ · (bind − o) / s. */
  basis?: number[];
}

const mm = (v: V3): [number, number, number] => [v[0] / 1000, v[1] / 1000, v[2] / 1000];

// ── building blocks ───────────────────────────────────────────────────────

/** Colour and shine on a geometry (non-indexed). */
export function paint(T: Three, g: THREE.BufferGeometry, hex: string, shine: number): THREE.BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  if (ng !== g) g.dispose();
  for (const a of Object.keys(ng.attributes)) if (a !== "position" && a !== "normal") ng.deleteAttribute(a);
  if (!ng.getAttribute("normal")) ng.computeVertexNormals();
  const n = ng.getAttribute("position").count;
  const col = new T.Color(hex).convertSRGBToLinear();
  const C = new Float32Array(n * 3), S = new Float32Array(n).fill(shine);
  for (let i = 0; i < n; i++) { C[i * 3] = col.r; C[i * 3 + 1] = col.g; C[i * 3 + 2] = col.b; }
  ng.setAttribute("color", new T.BufferAttribute(C, 3));
  ng.setAttribute("aShine", new T.BufferAttribute(S, 1));
  return ng;
}

/**
 * A surface over a parameter grid: P(u, v) for u, v in [0, 1] (nu × nv quads), normals from the surface itself
 * (central differences, so a seam where u wraps has no crease), facing away from the origin (`out`: another way
 * out, per point). `flip`: facing the other way (an inside wall).
 */
export function paramSurface(T: Three, nu: number, nv: number, P: (u: number, v: number) => V, o: { flip?: boolean; wrapU?: boolean; up?: V; out?: (p: V) => V } = {}): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], ind: number[] = [];
  const e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    const p = P(u, v);
    const du = P(o.wrapU ? u + e : Math.min(1, u + e), v).sub(P(o.wrapU ? u - e : Math.max(0, u - e), v));
    const dv = P(u, Math.min(1, v + e)).sub(P(u, Math.max(0, v - e)));
    const n = new T.Vector3().crossVectors(du, dv);
    // facing out: away from the item's middle (its unit frame's origin), or the way `out` says
    const away = o.out ? o.out(p) : p.clone();
    if (n.lengthSq() < 1e-14) n.copy(o.up ?? away);
    n.normalize();
    if (n.dot(away) < 0) n.multiplyScalar(-1);
    if (o.flip) n.multiplyScalar(-1);
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
  }
  const W = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    if (o.flip) ind.push(a, b, d, a, d, c); else ind.push(a, d, b, a, c, d);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setIndex(ind);
  // (each triangle's winding against its normals: a patch whose u and v run the other way is turned round)
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3();
  // (by the votes of every triangle with an area: a patch that starts at a point, a visor's middle, has none there)
  let vote = 0;
  const X = new T.Vector3();
  for (let k = 0; k < ind.length; k += 3) {
    A.fromArray(pos, ind[k] * 3); B.fromArray(pos, ind[k + 1] * 3); C.fromArray(pos, ind[k + 2] * 3);
    X.crossVectors(B.sub(A), C.sub(A));
    if (X.lengthSq() < 1e-16) continue;
    N.fromArray(nor, ind[k] * 3).add(new T.Vector3().fromArray(nor, ind[k + 1] * 3)).add(new T.Vector3().fromArray(nor, ind[k + 2] * 3));
    vote += Math.sign(X.dot(N));
  }
  if (vote < 0) {
    for (let k = 0; k < ind.length; k += 3) { const t = ind[k + 1]; ind[k + 1] = ind[k + 2]; ind[k + 2] = t; }
    g.setIndex(ind);
  }
  return g;
}

/** A tube along points (closed or not), radius r. */
function tube(T: Three, pts: V[], r: number, closed: boolean, seg = 6): THREE.BufferGeometry {
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed, "centripetal"), Math.max(8, pts.length * 2), r, seg, closed);
}

/** Merge parts, keep where each is (the rigid parts' vertex ranges). */
function mergeParts(parts: { g: THREE.BufferGeometry; rigid: boolean }[]): { geo: THREE.BufferGeometry; ranges: { start: number; count: number }[] } | null {
  const ranges: { start: number; count: number }[] = [];
  let at = 0;
  for (const p of parts) { const n = p.g.getAttribute("position").count; if (p.rigid) ranges.push({ start: at, count: n }); at += n; }
  const geo = mergeGeometries(parts.map((p) => p.g), false);
  parts.forEach((p) => p.g.dispose());
  return geo ? { geo, ranges } : null;
}

/** unit → bind: bind = o + s · Rx(tilt) · u. */
function placer(T: Three, s: number, o: V, tilt = 0) {
  const m = new T.Matrix4().makeRotationX(tilt).premultiply(new T.Matrix4().makeScale(s, s, s)).premultiply(new T.Matrix4().makeTranslation(o.x, o.y, o.z));
  const inv = m.clone().invert();
  return { m, inv, toBind: (u: V) => u.clone().applyMatrix4(m), toUnit: (b: V) => b.clone().applyMatrix4(inv) };
}

/** The head's skull and face, as points (bind, m): the measured cage in each direction, and its landmarks. */
function headSamples(T: Three, h: HeadFit, keep: (az: number, el: number) => boolean): V[] {
  const c = new T.Vector3(...mm(h.c));
  const out: V[] = [];
  for (let el = -70; el <= 90; el += 7.5) for (let az = 0; az < 360; az += 11.25) {
    if (!keep(az, el)) continue;
    const e = (el * Math.PI) / 180, a = (az * Math.PI) / 180;
    const d = new T.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
    out.push(c.clone().addScaledVector(d, cageRadius(h, d.x, d.y, d.z)));
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
//  THE KART HELMET: a full-face shell (superellipsoid), a tinted visor, a chin bar, two stripes
// ═══════════════════════════════════════════════════════════════════════

/** The helmet as modelled (its unit frame: x across, y up, z forward; about 1 = half the head's width). */
export const HELMET = {
  a: [1.0, 1.07, 1.16] as [number, number, number], n: 2.3,
  /** The shell's thickness (unit; ~1.2 cm on a man's head). */
  thk: 0.07,
  /** The bottom edge, by azimuth (0 = the front): under the chin in front, up behind over the nape. */
  cut: (az: number) => -0.86 + 0.26 * (1 - Math.cos(az)) / 2,
  /** The visor: a rounded window at the eyes, ±66° round the front, ±20° up and down (direction angles). */
  visor: { phi: (70 * Math.PI) / 180, th0: Math.PI / 2 + 0.04, thv: 0.29 },
  /** Clearance from the face, ears, jaw and chin to the inside of the shell (m). */
  clear: 0.014,
} as const;

/** The superellipsoid's "radius" measure: 1 on the outer shell (homogeneous: F(k v) = k F(v)). */
export const helmetF = (x: number, y: number, z: number) => {
  const { a, n } = HELMET;
  return Math.pow(Math.pow(Math.abs(x / a[0]), n) + Math.pow(Math.abs(y / a[1]), n) + Math.pow(Math.abs(z / a[2]), n), 1 / n);
};
const dirOf = (T: Three, phi: number, th: number) => new T.Vector3(Math.sin(th) * Math.sin(phi), Math.cos(th), Math.sin(th) * Math.cos(phi));
/** The shell's surface (scale k: 1 outer, 1 − thk inner) along a direction. */
const shellAt = (T: Three, phi: number, th: number, k: number) => { const d = dirOf(T, phi, th); return d.multiplyScalar(k / helmetF(d.x, d.y, d.z)); };
/** The polar angle where the shell (scale k) reaches the bottom edge at an azimuth. */
function cutTheta(T: Three, phi: number, k: number) {
  let lo = 0, hi = Math.PI;
  const y = HELMET.cut(phi);
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (shellAt(T, phi, m, k).y > y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/** Where the helmet goes on this head: one scale and one offset (bind, metres). */
export function fitHelmet(T: Three, h: HeadFit): { s: number; o: V } {
  const c = new T.Vector3(...mm(h.c)), eye = new T.Vector3(...mm(h.eye)), chin = new T.Vector3(...mm(h.chin));
  // the skull and face it must hold with room: everything up to the forehead all round, and the face higher up
  // in front. (Above, at the back and top, there is only skull and hair: what stands out there is pressed.)
  const pts = [
    ...headSamples(T, h, (az, el) => el <= 12 || (Math.cos((az * Math.PI) / 180) > 0.35 && el <= 40)),
    ...[h.chin, h.nose, h.jawL, h.jawR, h.earL, h.earR, h.brow, h.eye].map((v) => new T.Vector3(...mm(v))),
  ];
  const visorY = shellAt(T, 0, HELMET.visor.th0, 1).y;
  const kIn = 1 - HELMET.thk;
  let best = { s: Infinity, o: new T.Vector3() };
  for (let dz = -0.04; dz <= 0.0401; dz += 0.004) {
    let s = 0.17;
    const o = new T.Vector3();
    for (let it = 0; it < 10; it++) {
      o.set(c.x, eye.y - visorY * s, c.z + dz);
      let need = 0;
      for (const q of pts) {
        const d = q.clone().sub(o);
        const u = d.clone().add(d.clone().normalize().multiplyScalar(HELMET.clear));
        // below the bottom edge (the neck under the jaw at the back): not inside the shell
        const phi = Math.atan2(d.x, d.z);
        if (d.y / s < HELMET.cut(phi) + 0.06) continue;
        need = Math.max(need, helmetF(u.x, u.y, u.z) / kIn);
      }
      // the chin well above the bottom edge
      need = Math.max(need, (eye.y - chin.y + 0.012) / (visorY - (HELMET.cut(0) + 0.07)));
      s = Math.max(0.12, Math.min(0.28, need));
    }
    if (s < best.s) best = { s, o: o.clone() };
  }
  return best;
}

/** A point of the helmet's unit frame → its press (just inside the inner shell, `m` metres in). */
export function helmetPress(T: Three, f: { s: number; o: V }, m = 0.006): Press {
  const kIn = 1 - HELMET.thk, lim = kIn - m / f.s;
  return (v) => {
    const u = v.clone().sub(f.o).divideScalar(f.s);
    const phi = Math.atan2(u.x, u.z);
    if (u.y < HELMET.cut(phi) + 0.04) return null;
    const F = helmetF(u.x, u.y, u.z);
    if (F <= lim) return null;
    return u.multiplyScalar(lim / F).multiplyScalar(f.s).add(f.o);
  };
}

export interface HelmetColours { shell: string; visor?: string; trim?: string; stripe?: string; liner?: string }

/** The helmet, modelled, placed on this head (bind space): one geometry with colours, and how it was placed. */
export function buildHelmet(T: Three, h: HeadFit, col: HelmetColours, opts: { low?: boolean } = {}): { geo: THREE.BufferGeometry; fit: { s: number; o: V }; rigid: RigidInfo } | null {
  const f = fitHelmet(T, h);
  const NA = opts.low ? 48 : 72, NR = opts.low ? 22 : 34;
  const { visor } = HELMET;
  const kIn = 1 - HELMET.thk;
  const parts: { g: THREE.BufferGeometry; rigid: boolean }[] = [];
  const shell = (k: number, flip: boolean) => paramSurface(T, NA, NR, (u, v) => {
    const phi = u * Math.PI * 2;
    // rows bunched towards the bottom edge (the shape changes fastest there)
    return shellAt(T, phi, cutTheta(T, phi, k) * Math.pow(v, 0.85), k);
  }, { wrapU: true, flip, up: new T.Vector3(0, 1, 0) });
  parts.push({ g: paint(T, shell(1, false), col.shell, 0.28), rigid: true });
  parts.push({ g: paint(T, shell(kIn, true), col.liner ?? "#1a1b1f", 0.05), rigid: true });
  // the bottom edge: the padded liner rolled over from inside to out
  const rim = paramSurface(T, NA, 4, (u, v) => {
    const phi = u * Math.PI * 2;
    const a = shellAt(T, phi, cutTheta(T, phi, 1), 1), b = shellAt(T, phi, cutTheta(T, phi, kIn), kIn);
    const t = v, mid = a.clone().lerp(b, t);
    mid.y -= Math.sin(t * Math.PI) * 0.035;
    return mid;
  }, { wrapU: true, out: () => new T.Vector3(0, -1, 0) });
  parts.push({ g: paint(T, rim, col.liner ?? "#1a1b1f", 0.05), rigid: true });
  // the visor: a rounded window (a superellipse in the direction angles), tinted, standing 5 to 13 mm off the shell
  const vb = (r: number, q: number) => {
    const cx = Math.cos(q), sy = Math.sin(q);
    const x = Math.sign(cx) * Math.pow(Math.abs(cx), 0.5), y = Math.sign(sy) * Math.pow(Math.abs(sy), 0.5);
    return [visor.phi * r * x, visor.th0 + visor.thv * r * y] as const;
  };
  const onShell = (phi: number, th: number, off: number) => {
    const p = shellAt(T, phi, th, 1);
    const n = p.clone().normalize();
    return p.addScaledVector(n, off);
  };
  const visorG = paramSurface(T, 48, 8, (u, v) => {
    const [phi, th] = vb(v, u * Math.PI * 2);
    return onShell(phi, th, 0.03 + 0.045 * (1 - v * v));
  }, { wrapU: true, up: new T.Vector3(0, 0, 1) });
  parts.push({ g: paint(T, visorG, col.visor ?? "#10161d", 0.75), rigid: true });
  // its seal: a rubber trim round the window, closing the step between the shell and the visor
  const edge: V[] = [];
  for (let k = 0; k < 64; k++) { const [phi, th] = vb(1, (k / 64) * Math.PI * 2); edge.push(onShell(phi, th, 0.022)); }
  parts.push({ g: paint(T, tube(T, edge, 0.03, true, 6), col.trim ?? "#1b1d22", 0.2), rigid: true });
  // two stripes over the top, front (from the visor) to the back of the neck
  for (const sd of [-1, 1]) {
    const st = paramSurface(T, 40, 2, (u, v) => {
      const t = (HELMET.visor.th0 - HELMET.visor.thv - 0.16) + u * (-2.0 - (HELMET.visor.th0 - HELMET.visor.thv - 0.16));
      const xu = sd * (0.1 + v * 0.1);
      const d = new T.Vector3(xu, Math.cos(t), Math.sin(t)).normalize();
      return d.multiplyScalar(1 / helmetF(d.x, d.y, d.z)).add(d.clone().multiplyScalar(0.004));
    });
    parts.push({ g: paint(T, st, col.stripe ?? "#f4f4f2", 0.5), rigid: true });
  }
  // the chin bar's breathing vents: three dark slots
  for (const k of [-1, 0, 1]) {
    const vent = paramSurface(T, 3, 2, (u, v) => onShell(k * 0.16 + (u - 0.5) * 0.09, visor.th0 + visor.thv + 0.2 + (v - 0.5) * 0.2, 0.004));
    parts.push({ g: paint(T, vent, "#111216", 0.1), rigid: true });
  }
  const merged = mergeParts(parts);
  if (!merged) return null;
  const pl = placer(T, f.s, f.o);
  merged.geo.applyMatrix4(pl.m);
  return { geo: merged.geo, fit: f, rigid: { id: "helmet", s: f.s, o: [f.o.x, f.o.y, f.o.z], tilt: 0, parts: merged.ranges } };
}

// ═══════════════════════════════════════════════════════════════════════
//  CROWN ITEMS: the cap and the beanie (a crown over a brim line, pressed hair under it)
// ═══════════════════════════════════════════════════════════════════════

export interface CrownSpec {
  id: "cap" | "beanie";
  /** The crown's height over the brim's front (unit: 1 = the brim's half width). */
  H: number;
  /** The brim's half widths, across and front to back, and its superellipse power. */
  ax: number; az: number; n: number;
  /** The crown's radius at height fraction u (0 brim, 1 top). */
  prof: (u: number) => number;
  /** The brim line's height (unit) by azimuth (0 = the front). */
  brim: (az: number) => number;
  /** Tipped back (rad, negative: the front up). */
  tilt: number;
  /** The brim's front sits this far over the brow (m). */
  overBrow: number;
  /** Room over the skull (m). */
  clear: number;
  /** Wall thickness (unit: ~3 to 4.5 mm). */
  thk: number;
}

export const CAP: CrownSpec = {
  id: "cap", H: 0.8, ax: 1, az: 1.13, n: 2.3,
  prof: (u) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, u), 2.4)), 1 / 2.4 + 0.08),
  brim: () => 0, tilt: -0.14, overBrow: 0.026, clear: 0.004, thk: 0.022,
};
export const BEANIE: CrownSpec = {
  id: "beanie", H: 0.98, ax: 1, az: 1.12, n: 2.2,
  prof: (u) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, u), 2.1)), 1 / 2.1 + 0.05),
  brim: (az) => -0.2 * Math.abs(Math.sin(az / 2)), tilt: -0.05, overBrow: 0.012, clear: 0.005, thk: 0.032,
};

const crownF2 = (sp: CrownSpec, x: number, z: number) => Math.pow(Math.pow(Math.abs(x / sp.ax), sp.n) + Math.pow(Math.abs(z / sp.az), sp.n), 1 / sp.n);
/** The crown's wall in its unit frame at an azimuth and height fraction (k: 1 outer, 1 − thk/s inner). */
function crownAt(T: Three, sp: CrownSpec, az: number, u: number, k = 1) {
  const d = new T.Vector3(Math.sin(az), 0, Math.cos(az));
  const r = (sp.prof(u) * k) / crownF2(sp, d.x, d.z);
  const yb = sp.brim(az), top = sp.H - (1 - k);
  return new T.Vector3(d.x * r, yb + (top - yb) * u, d.z * r);
}

/** Where a crown item goes on this head: one scale and one offset. */
export function fitCrown(T: Three, h: HeadFit, sp: CrownSpec): { s: number; o: V } {
  const c = new T.Vector3(...mm(h.c)), brow = new T.Vector3(...mm(h.brow));
  // the skull where the crown's wall sits on it (the band over the brim line): measured all round
  const pts = headSamples(T, h, (_az, el) => el >= -20 && el <= 75);
  const front = new T.Vector3(0, sp.brim(0), 1 / crownF2(sp, 0, 1));
  const R = new T.Matrix4().makeRotationX(sp.tilt), Ri = R.clone().invert();
  const fy = front.clone().applyMatrix4(R).y;
  let best = { s: Infinity, o: new T.Vector3() };
  for (let dz = -0.03; dz <= 0.0301; dz += 0.005) {
    let s = 0.14;
    const o = new T.Vector3();
    for (let it = 0; it < 12; it++) {
      o.set(c.x, brow.y + sp.overBrow - fy * s, c.z + dz);
      let need = 0.08;
      for (const q of pts) {
        const u = q.clone().sub(o).applyMatrix4(Ri);
        const az = Math.atan2(u.x, u.z), yb = sp.brim(az) * s;
        const t = (u.y - yb) / ((sp.H - sp.brim(az)) * s);
        if (t < 0 || t > 0.5) continue;
        need = Math.max(need, (crownF2(sp, u.x, u.z) + sp.clear) / Math.max(0.05, sp.prof(t) - sp.thk));
      }
      s = Math.max(0.1, Math.min(0.24, need));
    }
    if (s < best.s) best = { s, o: o.clone() };
  }
  return best;
}

/**
 * The crown's press. Above the brim: inside the crown (`m` in). Under the brim line: a fringe standing out in
 * front goes back under the peak; a separate hair file's strands (`hair`) are drawn in to come out from under the
 * edge and hang as they did 6 cm lower, so long hair falls from under it instead of being cut at its edge.
 */
export function crownPress(T: Three, sp: CrownSpec, f: { s: number; o: V }, m = 0.004): Press {
  const pl = placer(T, f.s, f.o, sp.tilt);
  const mu = m / f.s;
  return (v, hair) => {
    const u = pl.toUnit(v);
    const az = Math.atan2(u.x, u.z), yb = sp.brim(az);
    const F = crownF2(sp, u.x, u.z);
    if (u.y <= yb + 0.004 / f.s) {
      if (hair) {
        const below = yb - u.y, low = yb - 0.06 / f.s;
        if (u.y < low || F < 1e-4) return null;
        const allow = 1 - mu + Math.max(0, below) * 0.45;
        if (F <= allow) return null;
        const k = Math.min(1, (u.y - low) / (0.035 / f.s));
        const to = F + (allow - F) * k * k * (3 - 2 * k);
        return pl.toBind(new T.Vector3(u.x * (to / F), u.y, u.z * (to / F)));
      }
      // the band at the brim line, all round: inside the wall (the sides and back too, not only the fringe)
      if (u.y > yb - 0.003 / f.s) {
        const rIn = 1 - mu - sp.thk;
        return F <= rIn ? null : pl.toBind(new T.Vector3(u.x * (rIn / F), u.y, u.z * (rIn / F)));
      }
      if (u.y < yb - 0.014 / f.s || F <= 1 - mu || Math.cos(az) < 0.2) return null;
      return pl.toBind(new T.Vector3(u.x * ((1 - mu) / F), u.y, u.z * ((1 - mu) / F)));
    }
    // inside the lining exactly as it is modelled (crownAt with k = 1 − thk: its top thk lower, its radius × k)
    const k1 = 1 - sp.thk, topIn = sp.H - sp.thk;
    const y = Math.min(u.y, topIn - mu * 1.5);
    const t = (y - yb) / (topIn - yb);
    const rMax = Math.max(0, sp.prof(t) * k1 - mu);
    if (F <= rMax && y === u.y) return null;
    const k = F > rMax ? rMax / Math.max(F, 1e-6) : 1;
    return pl.toBind(new T.Vector3(u.x * k, y, u.z * k));
  };
}

export interface CrownColours { main: string; second: string; detail: string; shine: number }

/** The cap or the beanie, modelled, placed on this head (bind space). */
export function buildCrown(T: Three, h: HeadFit, sp: CrownSpec, col: CrownColours): { geo: THREE.BufferGeometry; fit: { s: number; o: V }; rigid: RigidInfo } | null {
  const f = fitCrown(T, h, sp);
  const NA = 56, NE = 14;
  const kIn = 1 - sp.thk;
  const parts: { g: THREE.BufferGeometry; rigid: boolean }[] = [];
  const wall = (k: number, flip: boolean, u0 = 0) => paramSurface(T, NA, NE, (a, e) => crownAt(T, sp, a * Math.PI * 2, u0 + (1 - u0) * Math.sin((e * Math.PI) / 2), k), { wrapU: true, flip, up: new T.Vector3(0, 1, 0) });
  if (sp.id === "cap") {
    parts.push({ g: paint(T, wall(1, false), col.main, 0.08), rigid: true });
    parts.push({ g: paint(T, wall(kIn, true), col.second, 0.05), rigid: true });
    // the edge joining the two walls at the brim
    parts.push({ g: paint(T, paramSurface(T, NA, 1, (a, e) => crownAt(T, sp, a * Math.PI * 2, 0, 1 + (kIn - 1) * e), { wrapU: true, out: () => new T.Vector3(0, -1, 0) }), col.main, 0.08), rigid: true });
    // six panel seams
    const seamHex = `#${new T.Color(col.main).multiplyScalar(0.72).getHexString()}`;
    for (let k = 0; k < 6; k++) {
      const az = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const line: V[] = [];
      for (let e = 0; e <= 12; e++) { const p = crownAt(T, sp, az, Math.sin((e / 12) * Math.PI / 2), 1); line.push(p.addScaledVector(p.clone().setY(0).normalize(), 0.006)); }
      parts.push({ g: paint(T, tube(T, line, 0.007, false, 4), seamHex, 0.05), rigid: true });
    }
    // the button on top
    const btn = new T.SphereGeometry(0.05, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); btn.translate(0, sp.H - 0.004, 0);
    parts.push({ g: paint(T, btn, col.main, col.shine), rigid: true });
    // the peak: from the front of the brim, forward and curved down at its sides, stiff (a thickness)
    const PEAK = 0.62, span = 1.05, PT = 0.03;
    const peakAt = (x: number, t: number, under: number) => {
      const az = x * span, b = crownAt(T, sp, az, 0, 1);
      const k = Math.abs(x);
      const len = PEAK * Math.pow(Math.max(0, 1 - Math.pow(k, 2.2)), 0.5) * t;
      return b.add(new T.Vector3(Math.sin(az) * 0.3 * len, -len * 0.1 - k * k * (0.03 + len * 0.35) - under, len));
    };
    parts.push({ g: paint(T, paramSurface(T, 24, 6, (x, t) => peakAt(x * 2 - 1, t, 0), { out: () => new T.Vector3(0, 1, 0) }), col.main, col.shine * 0.4), rigid: true });
    parts.push({ g: paint(T, paramSurface(T, 24, 6, (x, t) => peakAt(x * 2 - 1, t, PT), { flip: true, out: () => new T.Vector3(0, 1, 0) }), col.second, col.shine * 0.3), rigid: true });
    const rim: V[] = [];
    for (let k = 0; k <= 24; k++) rim.push(peakAt((k / 24) * 2 - 1, 1, PT / 2));
    parts.push({ g: paint(T, tube(T, rim, PT / 2 + 0.003, false, 6), col.main, col.shine * 0.4), rigid: true });
    // a small round badge on the front panel (no brand: a plain disc in the detail colour)
    const bp = crownAt(T, sp, 0, 0.3, 1), bn = crownAt(T, sp, 0, 0.33, 1).sub(crownAt(T, sp, 0, 0.27, 1)).normalize();
    const nB = new T.Vector3().crossVectors(new T.Vector3(1, 0, 0), bn).normalize();
    const badge = new T.CylinderGeometry(0.075, 0.075, 0.01, 20);
    badge.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(1, 0, 0), nB, new T.Vector3().crossVectors(new T.Vector3(1, 0, 0), nB)).setPosition(bp.addScaledVector(nB, 0.006)));
    parts.push({ g: paint(T, badge, col.detail, col.shine * 0.5), rigid: true });
  } else {
    // a knitted dome: ribs as stripes of light and shade round it, a folded cuff, the inside dark
    const ribs = wall(1, false, 0.22);
    const pos = ribs.getAttribute("position") as THREE.BufferAttribute;
    const base = new T.Color(col.main).convertSRGBToLinear(), dark = base.clone().multiplyScalar(0.8);
    const g = paint(T, ribs, col.main, 0.03);
    const C = g.getAttribute("color") as THREE.BufferAttribute, P = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i += 3) {
      // a whole triangle one shade (crisp ribs): by its middle's azimuth
      const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
      const rib = Math.floor(((Math.atan2(x, z) / (Math.PI * 2)) + 1) * NA) % 2;
      const c = rib ? base : dark;
      for (let k = 0; k < 3; k++) C.setXYZ(i + k, c.r, c.g, c.b);
    }
    void pos;
    parts.push({ g, rigid: true });
    parts.push({ g: paint(T, wall(kIn, true), "#1c1d21", 0.02), rigid: true });
    // the cuff: a fold standing 7 mm off the dome, from the brim to a quarter up
    const CUFF = 0.24, out = 0.05;
    const cuff = paramSurface(T, NA, 4, (a, e) => { const az = a * Math.PI * 2, p = crownAt(T, sp, az, e * CUFF, 1); const r = p.clone().setY(0).normalize(); return p.addScaledVector(r, out * Math.sin(Math.PI * (0.15 + 0.7 * e)) + 0.012); }, { wrapU: true });
    parts.push({ g: paint(T, cuff, col.second, 0.04), rigid: true });
    const lip: V[] = [], low: V[] = [];
    for (let k = 0; k < NA; k++) { const az = (k / NA) * Math.PI * 2; const p = crownAt(T, sp, az, CUFF, 1); const q = crownAt(T, sp, az, 0, 1); lip.push(p.addScaledVector(p.clone().setY(0).normalize(), 0.018)); low.push(q.addScaledVector(q.clone().setY(0).normalize(), 0.012)); }
    parts.push({ g: paint(T, tube(T, lip, 0.03, true, 5), col.second, 0.04), rigid: true });
    parts.push({ g: paint(T, tube(T, low, 0.022, true, 5), col.second, 0.04), rigid: true });
    // the pompom (small, from level 3)
    const pom = new T.IcosahedronGeometry(0.17, 1); pom.translate(0, sp.H + 0.1, 0);
    parts.push({ g: paint(T, pom, col.detail, 0.03), rigid: true });
  }
  const merged = mergeParts(parts);
  if (!merged) return null;
  merged.geo.applyMatrix4(placer(T, f.s, f.o, sp.tilt).m);
  return { geo: merged.geo, fit: f, rigid: { id: sp.id, s: f.s, o: [f.o.x, f.o.y, f.o.z], tilt: sp.tilt, parts: merged.ranges } };
}

// ═══════════════════════════════════════════════════════════════════════
//  SUNGLASSES: one modelled front (two lenses, rims, a bridge), two arms on hinges
// ═══════════════════════════════════════════════════════════════════════

/** The glasses as modelled at scale 1 (metres, a 13.4 cm wide front). */
export const GLASSES = { lensW: 0.05, lensH: 0.03, bridge: 0.014, frame: 0.0034, rimD: 0.0045, half: 0.0674, armH: 0.0045, armT: 0.0024, clear: 0.01 } as const;

export interface GlassesColours { frame: string; lens: string; arm: string; shine: number }

/**
 * Sunglasses on this head (bind space). Placed by: the side of the head at the temples (the scale: the front's
 * outer edge 4 mm outside them), the eye line (height), the face's front behind each lens (depth, 10 mm clear: a cheek half carried by the neck rises 3 to 5 mm toward the lens when the head turns).
 * The arms swing out on their hinges just enough to clear the side of the head (one angle), then run straight
 * back to over the ear and bend down behind it.
 */
export function buildGlasses(T: Three, h: HeadFit, eyeY: number, col: GlassesColours): { geo: THREE.BufferGeometry; rigid: RigidInfo } | null {
  const G = GLASSES;
  const cx = h.c[0] / 1000, cz = h.c[2] / 1000;
  const ey = h.eye[1] / 1000;
  const temples = Math.max(headSide(h, eyeY, ey + 0.004, h.eye[2] / 1000 - 0.03), headSide(h, eyeY, ey + 0.004, h.eye[2] / 1000 - 0.045));
  const s = Math.max(0.85, Math.min(1.45, (temples + 0.004) / G.half));
  const lensX = (G.bridge / 2 + G.frame + G.lensW / 2) * s, lw = G.lensW * s, lh = G.lensH * s;
  const ly = ey + 0.003;
  // the face behind each lens and its frame (brow, cheek, nose side): the lens plane 10 mm in front of all of it
  const zBox = faceFrontMax(h, eyeY, cx + lensX - lw / 2 - G.frame * s - 0.004, cx + lensX + lw / 2 + G.frame * s + 0.004, ly - lh / 2 - G.frame * s - 0.008, ly + lh / 2 + G.frame * s + 0.01);
  const zNose = faceFrontMax(h, eyeY, cx, cx + 0.008, ly - 0.004, ly + 0.012);
  if (zBox === null) return null;
  const zl = Math.max(zBox + G.clear, (zNose ?? zBox) + 0.005);
  const o = new T.Vector3(cx, ly, zl);
  const parts: { g: THREE.BufferGeometry; rigid: boolean }[] = [];
  // ── the front, modelled at scale 1 round (0,0,0), then scaled and moved ──
  const front: THREE.BufferGeometry[] = [];
  const LX = G.bridge / 2 + G.frame + G.lensW / 2;
  for (const sd of [-1, 1]) {
    const lens = roundedPlate(T, G.lensW, G.lensH, 0.011, 0.0022); lens.rotateY(sd * 0.06); lens.translate(sd * LX, 0, 0);
    front.push(paint(T, lens, col.lens, 1));
    const rim = roundedRing(T, G.lensW + G.frame * 2, G.lensH + G.frame * 2, 0.012, G.frame, G.rimD); rim.rotateY(sd * 0.06); rim.translate(sd * LX, 0, G.rimD / 2 - 0.0011);
    front.push(paint(T, rim, col.frame, col.shine));
    // the hinge block on the outer corner
    const hinge = new T.BoxGeometry(0.004, G.armH + 0.0016, 0.007); hinge.translate(sd * (G.half - 0.0015), 0.006, -0.0025);
    front.push(paint(T, hinge, col.frame, col.shine));
  }
  const bridge = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-G.bridge / 2 - 0.001, 0.007, 0), new T.Vector3(0, 0.011, 0.0015), new T.Vector3(G.bridge / 2 + 0.001, 0.007, 0)), 8, 0.0021, 6, false);
  front.push(paint(T, bridge, col.frame, col.shine));
  const fg = mergeGeometries(front.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
  front.forEach((g) => g.dispose());
  fg.applyMatrix4(new T.Matrix4().makeScale(s, s, s).premultiply(new T.Matrix4().makeTranslation(o.x, o.y, o.z)));
  parts.push({ g: fg, rigid: true });
  // ── the arms: straight bars on the hinges, swung out to clear the head, bent down behind the ear ──
  const armY = ly + 0.006 * s;
  const ear = Math.min(h.earL[2], h.earR[2]) / 1000;
  const zEnd = ear - 0.006;
  for (const sd of [-1, 1]) {
    const hx = G.half * s + G.armT / 2, hz = zl - 0.0035;
    // the one swing angle: the arm's inner face 4 mm off the side of the head all along it (room for the head to turn on its neck)
    let ang = 0;
    for (let k = 1; k <= 12; k++) {
      const z = hz + ((zEnd - hz) * k) / 12;
      const need = headSide(h, eyeY, armY, z) + 0.004 + G.armT / 2 - hx;
      if (need > 0) ang = Math.max(ang, Math.atan2(need, hz - z));
    }
    const len = (hz - zEnd) / Math.cos(ang);
    const dirA = new T.Vector3(sd * Math.sin(ang), 0, -Math.cos(ang));
    const p0 = new T.Vector3(cx + sd * hx, armY, hz), p1 = p0.clone().addScaledVector(dirA, len);
    const p2 = p1.clone().addScaledVector(dirA, 0.016).add(new T.Vector3(0, -0.02, 0));
    parts.push({ g: paint(T, flatBar(T, [p0, p0.clone().lerp(p1, 0.5), p1, p1.clone().lerp(p2, 0.5), p2], G.armH, G.armT), col.arm, col.shine), rigid: false });
  }
  const merged = mergeParts(parts);
  if (!merged) return null;
  return { geo: merged.geo, rigid: { id: "glasses", s, o: [o.x, o.y, o.z], tilt: 0, parts: merged.ranges } };
}

/** A flat bar along a path: `h` tall (world up), `t` thick. */
function flatBar(T: Three, path: V[], h: number, t: number): THREE.BufferGeometry {
  const pos: number[] = [], ind: number[] = [];
  const up = new T.Vector3(0, 1, 0), d = new T.Vector3(), side = new T.Vector3();
  path.forEach((p, i) => {
    d.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize();
    side.crossVectors(up, d).normalize().multiplyScalar(t / 2);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(p.x + side.x * sx, p.y + (h / 2) * sy, p.z + side.z * sx);
  });
  for (let i = 0; i < path.length - 1; i++) for (let f = 0; f < 4; f++) { const a = i * 4 + f, b = i * 4 + ((f + 1) % 4); ind.push(a, b, b + 4, a, b + 4, a + 4); }
  const L = (path.length - 1) * 4;
  ind.push(0, 2, 1, 0, 3, 2, L, L + 1, L + 2, L, L + 2, L + 3);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(ind);
  const ng = g.toNonIndexed(); g.dispose(); ng.computeVertexNormals();
  return ng;
}
function roundedPlate(T: Three, w: number, h: number, r: number, d: number): THREE.BufferGeometry {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r * 0.6); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r * 0.6); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -d / 2);
  return g;
}
function roundedRing(T: Three, w: number, h: number, r: number, f: number, d: number): THREE.BufferGeometry {
  const shape = (W: number, H: number, R: number, cw: boolean) => {
    const pts: [number, number][] = [], x = -W / 2, y = -H / 2;
    const seg = (cx: number, cy: number, a0: number) => { for (let k = 0; k <= 4; k++) { const a = a0 + (k / 4) * (Math.PI / 2); pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } };
    seg(x + W - R, y + R, -Math.PI / 2); seg(x + W - R, y + H - R, 0); seg(x + R, y + H - R, Math.PI / 2); seg(x + R, y + R, Math.PI);
    if (cw) pts.reverse();
    const s = new T.Path(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p);
    return s;
  };
  const outer = new T.Shape(shape(w, h, r, false).getPoints());
  outer.holes.push(shape(w - f * 2, h - f * 2, Math.max(0.002, r - f), true));
  const g = new T.ExtrudeGeometry(outer, { depth: d, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -d / 2);
  return g;
}

// ═══════════════════════════════════════════════════════════════════════
//  A RING ROUND A LIMB: the watch's strap, the headphones' band (a superellipse, one scale, one centre)
// ═══════════════════════════════════════════════════════════════════════

/**
 * The smallest uniform scale of an authored oval (half axes ax along x, ay along y, power n) that holds every
 * point of a cross-section (2D, metres) `clear` outside, round a centre: the middle of the section's extents.
 */
export function fitOval(pts: [number, number][], ax: number, ay: number, n: number, clear: number): { cx: number; cy: number; s: number } {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let s = 0;
  for (const [x, y] of pts) {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) || 1;
    const ux = dx + (dx / r) * clear, uy = dy + (dy / r) * clear;
    s = Math.max(s, Math.pow(Math.pow(Math.abs(ux / ax), n) + Math.pow(Math.abs(uy / ay), n), 1 / n));
  }
  return { cx, cy, s };
}
/** The oval's point at an angle (radians from +x towards +y). */
export function ovalAt(ax: number, ay: number, n: number, s: number, q: number): [number, number] {
  const c = Math.cos(q), sn = Math.sin(q);
  const F = Math.pow(Math.pow(Math.abs(c / ax), n) + Math.pow(Math.abs(sn / ay), n), 1 / n);
  return [(c * s) / F, (sn * s) / F];
}
