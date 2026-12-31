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
import { cageRadius, faceFront, faceFrontMax, headSide, type HeadFit, type V3 } from "./measure";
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

/**
 * Colour and shine on a geometry (non-indexed), and how much of the ink line it gets (`ink`: 1 the clothes' width,
 * 0 none: a stitched seam, an inside wall; a thin arm or strap a fraction).
 */
export function paint(T: Three, g: THREE.BufferGeometry, hex: string, shine: number, ink = 1): THREE.BufferGeometry {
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
  ng.setAttribute("aInk", new T.BufferAttribute(new Float32Array(n).fill(ink), 1));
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
  parts.push({ g: paint(T, shell(kIn, true), col.liner ?? "#1a1b1f", 0, 0), rigid: true });
  // the bottom edge: the padded liner rolled over from inside to out
  const rim = paramSurface(T, NA, 4, (u, v) => {
    const phi = u * Math.PI * 2;
    const a = shellAt(T, phi, cutTheta(T, phi, 1), 1), b = shellAt(T, phi, cutTheta(T, phi, kIn), kIn);
    const t = v, mid = a.clone().lerp(b, t);
    mid.y -= Math.sin(t * Math.PI) * 0.035;
    return mid;
  }, { wrapU: true, out: () => new T.Vector3(0, -1, 0) });
  parts.push({ g: paint(T, rim, col.liner ?? "#1a1b1f", 0, 0.5), rigid: true });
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
  parts.push({ g: paint(T, visorG, col.visor ?? "#10161d", 0.75, 0.4), rigid: true });
  // its seal: a rubber trim round the window, closing the step between the shell and the visor
  const edge: V[] = [];
  for (let k = 0; k < 64; k++) { const [phi, th] = vb(1, (k / 64) * Math.PI * 2); edge.push(onShell(phi, th, 0.022)); }
  parts.push({ g: paint(T, tube(T, edge, 0.03, true, 6), col.trim ?? "#1b1d22", 0, 0.5), rigid: true });
  // two stripes over the top, front (from the visor) to the back of the neck
  for (const sd of [-1, 1]) {
    const st = paramSurface(T, 40, 2, (u, v) => {
      const t = (HELMET.visor.th0 - HELMET.visor.thv - 0.16) + u * (-2.0 - (HELMET.visor.th0 - HELMET.visor.thv - 0.16));
      const xu = sd * (0.1 + v * 0.1);
      const d = new T.Vector3(xu, Math.cos(t), Math.sin(t)).normalize();
      return d.multiplyScalar(1 / helmetF(d.x, d.y, d.z)).add(d.clone().multiplyScalar(0.004));
    });
    parts.push({ g: paint(T, st, col.stripe ?? "#f4f4f2", 0, 0), rigid: true });
  }
  // the chin bar's breathing vents: three dark slots
  for (const k of [-1, 0, 1]) {
    const vent = paramSurface(T, 3, 2, (u, v) => onShell(k * 0.16 + (u - 0.5) * 0.09, visor.th0 + visor.thv + 0.2 + (v - 0.5) * 0.2, 0.004));
    parts.push({ g: paint(T, vent, "#111216", 0, 0), rigid: true });
  }
  const merged = mergeParts(parts);
  if (!merged) return null;
  const pl = placer(T, f.s, f.o);
  merged.geo.applyMatrix4(pl.m);
  return { geo: merged.geo, fit: f, rigid: { id: "helmet", s: f.s, o: [f.o.x, f.o.y, f.o.z], tilt: 0, parts: merged.ranges } };
}

// ═══════════════════════════════════════════════════════════════════════
//  CROWN ITEMS: the cap and the beanie (a crown over a band, pressed hair under it)
// ═══════════════════════════════════════════════════════════════════════
//
// Harry, 3 Dec 2026, on the first v2 cap: it "still struggles" (a bowl on top of the head, turned, a flat plate
// for a peak). Worn the way a cap is worn:
//   - the BAND sits on the skull: its front just over the brows, its sides over the tops of the ears, its back
//     down on the back of the skull (about ear height), so it tips forward ~10° like a real cap;
//   - it is sized to the SKULL there (width and depth of the ring at band height, the ears left out), and the
//     crown is no taller than the skull. Hair is never measured: what stands out is pressed (./cover.ts);
//   - turned to the face: the ears' line and the nose, from the fit table (never the Head bone's axes).
// The shape is modelled once in a unit frame (band: a superellipse of radius 1 at y = 0; crown height 1) and put
// on with ONE matrix: bind = o + Ry(yaw) · Rx(tilt) · diag(W, Hc, D) · unit. Three numbers size it (W, D, Hc), as
// a cap's size, depth and crown height; never a point-by-point mould. The bench checks every head wears the same
// unit shape (RigidInfo.basis holds the matrix's inverse).

export interface CrownSpec {
  id: "cap" | "beanie";
  /** The band's superellipse power (2: an ellipse; higher: squarer). */
  n: number;
  /** The crown's radius at height fraction u (0 band, 1 top). */
  prof: (u: number) => number;
  /** Wall thickness (unit, of the band's radius). */
  thk: number;
  /** The band's front: this far above the brow (m). */
  frontUp: number;
  /** The band's back: this far above the ears' middle (m). */
  backUp: number;
  /** Room over the skull (m). */
  clear: number;
  /** The band goes over the ears (a beanie) rather than above them (a cap). */
  coverEars: boolean;
  /** The crown's height: the skull's top over the band × this, at most `maxH` × the band's half width. */
  hScale: number; maxH: number;
  /** (Photo study, 3 Dec 2026) The band's front: a further this × the face's height (eye line + 10 mm to the chin)
   *  over the brow, so it lands where real caps sit on every size of face. */
  frontUpFH?: number;
  /** (Photo study) The skull's top, for the crown's height: never higher than the ears' middle + this × the head's
   *  half width (bald heads measure 1.20 to 1.25; baked hair above that is hat hair, pressed under the crown). */
  skullK?: number;
  /** The peak's length (of the band's half depth, unit frame) and how far it drops per unit of its length; `curve`:
   *  how far its sides bend down (unit frame, at the side, full length). */
  peak?: number; pitch?: number; curve?: number;
}

// The cap's numbers come from the photo study (docs/plans/ACCESSORY_FIT.md "Photo study", tools/accessory-study/):
// real caps sit with the band's front up on the forehead (the edge 0.24 face heights over the brow on men, 0.12 on
// women; ours was 0.11 BELOW it, the peak over the eyes), the crown no wider than the skull needs (1.09 to 1.18 face
// widths; ours 1.36), its top on the skull (baked hair is pressed), and a shorter peak. Round 2: the peak 4.9° down
// and 1.14 face heights long (real 3.5 to 4.1°, 1.01 to 1.13; ours was 12° and 1.26, its sides bent down too far).
export const CAP: CrownSpec = {
  id: "cap", n: 2.4, prof: (u) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, u), 2.15)), 1 / 2.15),
  thk: 0.03, frontUp: 0.004, backUp: 0.005, clear: 0.004, coverEars: false, hScale: 0.86, maxH: 1.1,
  frontUpFH: 0.15, skullK: 1.24, peak: 0.38, pitch: -0.05, curve: 0.12,
};
export const BEANIE: CrownSpec = {
  id: "beanie", n: 2.2, prof: (u) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, u), 2.2)), 1 / 2.2),
  thk: 0.04, frontUp: 0.006, backUp: -0.004, clear: 0.005, coverEars: true, hScale: 1.06, maxH: 1.6,
  // (photo study: a beanie's edge sits 0.29 face heights over the brow on men, 0.17 on women; ours was 0.09)
  frontUpFH: 0.12, skullK: 1.24,
};

/** Where a crown item is, and the matrix that puts its unit shape there. */
export interface CrownFit { o: V; W: number; D: number; Hc: number; yaw: number; tilt: number; m: THREE.Matrix4; inv: THREE.Matrix4 }

const crownF2 = (sp: CrownSpec, x: number, z: number) => Math.pow(Math.pow(Math.abs(x), sp.n) + Math.pow(Math.abs(z), sp.n), 1 / sp.n);
/** The crown's wall in its unit frame at an azimuth and height fraction (k: 1 outer, 1 − thk inner). */
function crownAt(T: Three, sp: CrownSpec, az: number, u: number, k = 1, bump = 0) {
  const d = new T.Vector3(Math.sin(az), 0, Math.cos(az));
  const r = (sp.prof(u) * k * (1 + bump)) / crownF2(sp, d.x, d.z);
  const top = 1 - (1 - k);
  return new T.Vector3(d.x * r, top * u, d.z * r);
}

/** Where a crown item goes on this head: the band on the skull, sized by its width, depth and height. */
export function fitCrown(T: Three, h: HeadFit, sp: CrownSpec, skullBack?: (y: number) => number | null): CrownFit {
  const c = new T.Vector3(...mm(h.c));
  const eL = new T.Vector3(...mm(h.earL)), eR = new T.Vector3(...mm(h.earR)), nose = new T.Vector3(...mm(h.nose));
  const eyeY = h.eye[1] / 1000;
  // turned to the face: the ears' line across, the nose forward (each from the table), the two agreed
  const lat = eL.clone().sub(eR);
  const yawE = Math.atan2(-lat.z, lat.x), yawN = Math.atan2(nose.x - c.x, nose.z - c.z);
  const yaw = (yawE + yawN) / 2;
  const ry = new T.Matrix4().makeRotationY(yaw), ryi = ry.clone().invert();
  const L = (v: V) => v.clone().sub(c).applyMatrix4(ryi);
  const browL = L(new T.Vector3(...mm(h.brow)));
  const earY = (eL.y + eR.y) / 2 - c.y, earZ = (L(eL).z + L(eR).z) / 2;
  // the band's front: on the brow's line, just above it; its back: the back of the skull at about ear height
  const FH = (h.eye[1] + 10 - h.chin[1]) / 1000;
  const yF = browL.y + sp.frontUp + (sp.frontUpFH ?? 0) * FH;
  // (raised onto the forehead, the band's front follows the forehead back from the brow: the cage at that height,
  // never in front of the brow, so a fringe does not push it out)
  let zF = browL.z + sp.clear;
  if (sp.frontUpFH) {
    let z = browL.z;
    for (let it = 0; it < 6; it++) { const d = new T.Vector3(0, yF, z).applyMatrix4(ry); const r = cageRadius(h, d.x, d.y, d.z); z = Math.sqrt(Math.max(0, r * r - yF * yF)); }
    zF = Math.min(browL.z, z) + sp.clear;
  }
  const yB = earY + sp.backUp;
  let el = Math.asin(Math.max(-0.9, Math.min(0.9, yB / 0.15))), rB = 0.15;
  for (let it = 0; it < 6; it++) {
    const d = new T.Vector3(0, Math.sin(el), -Math.cos(el)).applyMatrix4(ry);
    rB = cageRadius(h, d.x, d.y, d.z);
    el = Math.asin(Math.max(-0.95, Math.min(0.95, yB / rB)));
  }
  let zB = -Math.cos(el) * rB - sp.clear;
  // (the cage is coarse and holds the ears' and the hair's reach: behind it stood up to 6 cm off the skull. The head's own points there decide)
  const own = skullBack?.(c.y + yB); if (own != null) zB = Math.max(zB, own - c.z - sp.clear - 0.004);
  const a = Math.atan2(yF - yB, zF - zB);
  const D = Math.hypot(zF - zB, yF - yB) / 2;
  const oL = new T.Vector3(0, (yF + yB) / 2, (zF + zB) / 2);
  // its width: the side of the skull all along the band (the ears left out for a cap), each place inside the oval
  let W = 0.06;
  // (the side table reaches 3 cm over the eyes; the band's front now sits higher, where the skull is no wider, so
  // the table's top row is a safe width there; the cage is no help: it holds the ears)
  for (let z = zB + 0.3 * D; z <= zF - 0.3 * D; z += 0.005) {
    if (!sp.coverEars && Math.abs(z - earZ) < 0.03) continue;
    const yz = oL.y + (z - oL.z) * Math.tan(a);
    const yAbs = Math.min(eyeY + 0.03, Math.max(eyeY, c.y + yz));
    const side = headSide(h, eyeY, yAbs, c.z + z);
    if (!side) continue;
    const q = Math.min(0.95, Math.abs(z - oL.z) / D);
    W = Math.max(W, (side + sp.clear) / Math.pow(1 - Math.pow(q, sp.n), 1 / sp.n));
  }
  if (sp.coverEars) for (const e of [eL, eR]) W = Math.max(W, Math.abs(L(e).x) + 0.004);
  // (locs or a big fringe down the sides are hair, not skull: they are pressed in under it, or the cap was a third wider than his head)
  else W = Math.min(W, Math.abs(eL.x - eR.x) / 2);
  // (all of that is where the LINING goes: the outer wall is the wall's thickness further out)
  W /= 1 - sp.thk;
  const Dw = D / (1 - sp.thk);
  // its height: the skull's top over the band (hair counted only up to maxH: what is over it is pressed)
  let top = cageRadius(h, 0, 1, 0);
  if (sp.skullK) top = Math.min(top, earY + sp.skullK * Math.max(cageRadius(h, 1, 0, 0), cageRadius(h, -1, 0, 0)));
  const Hc = Math.min(((top - oL.y) * Math.cos(a)) * sp.hScale + sp.clear, sp.maxH * W) / (1 - sp.thk);
  const o = c.clone().add(oL.clone().applyMatrix4(ry));
  const tilt = -a;
  const m = new T.Matrix4().makeScale(W, Hc, Dw).premultiply(new T.Matrix4().makeRotationX(tilt)).premultiply(new T.Matrix4().makeRotationY(yaw)).premultiply(new T.Matrix4().makeTranslation(o.x, o.y, o.z));
  return { o, W, D: Dw, Hc, yaw, tilt, m, inv: m.clone().invert() };
}

/**
 * The crown's press. Above the band: inside the crown's lining (`m` in). Under the band: a fringe standing out in
 * front goes back under the peak; a separate hair file's strands (`hair`) are drawn in to come out from under the
 * edge and hang as they did lower, so long hair falls from under it instead of being cut at its edge. A ponytail
 * out of the back (hair well clear of the back wall, low on the crown) is left as it is: it comes out of the
 * cap's back as it would through the opening over the strap.
 */
export function crownPress(T: Three, sp: CrownSpec, f: CrownFit, m = 0.004): Press {
  const mr = m / Math.min(f.W, f.D), my = m / f.Hc;
  const toUnit = (b: V) => b.clone().applyMatrix4(f.inv), toBind = (u: V) => u.clone().applyMatrix4(f.m);
  const k1 = 1 - sp.thk, topIn = 1 - sp.thk;
  // a ponytail's points: behind, and outside the cap (beyond its back wall, or above its top)
  const isPony = (u: V, az: number, F: number) => Math.cos(az) < -0.2 && (F > 1.12 || u.y > 1.02);
  let drop = 0;
  const press: Press = (v, hair) => {
    const u = toUnit(v);
    let az = Math.atan2(u.x, u.z);
    let F = crownF2(sp, u.x, u.z);
    let moved = false;
    // a ponytail out of the back, low on the crown: left as it hangs (it comes out of the back as through the
    // opening over the strap). A HIGH ponytail (its root on top of the head, above the cap) is moved down and a little
    // back as one piece (prepare() measured how far), so it too comes out of the back opening instead of being
    // pressed into the crown with only its loose ends left outside.
    if (hair && drop > 0 && isPony(u, az, F)) {
      const w = new T.Vector3(u.x, u.y - drop, u.z - 0.25 * drop);
      const Fw = crownF2(sp, w.x, w.z), clearF = sp.prof(Math.max(0, Math.min(1, w.y))) + 0.05;
      // (over the crown's top nothing is "clear" of it: the ponytail's root there is pressed in like any hair. The
      // photo study's lower crown left the root standing out of the top of a high ponytail.)
      if (w.y < 0 || (Fw >= clearF && w.y < 0.95)) return toBind(w);
      if (Fw > 0.5) return toBind(new T.Vector3(w.x * (clearF / Fw), w.y, w.z * (clearF / Fw)));
      u.copy(w); moved = true; az = Math.atan2(u.x, u.z); F = crownF2(sp, u.x, u.z);
    } else if (hair && Math.cos(az) < -0.55 && F > 1.12 && u.y > 0.004 / f.Hc && u.y < 0.55) return null;
    if (u.y <= 0.004 / f.Hc) {
      if (hair) {
        const below = -u.y, low = -0.06 / f.Hc;
        if (u.y < low || F < 1e-4) return null;
        const allow = 1 - mr + Math.max(0, below) * (f.Hc / f.W) * 0.45;
        if (F <= allow) return null;
        const k = Math.min(1, (u.y - low) / (0.035 / f.Hc));
        const to = F + (allow - F) * k * k * (3 - 2 * k);
        return toBind(new T.Vector3(u.x * (to / F), u.y, u.z * (to / F)));
      }
      // the band, all round: inside the wall (and 6 mm under its edge: the band presses the tops of the ears)
      if (u.y > -0.006 / f.Hc) {
        const rIn = k1 - mr;
        return F <= rIn ? null : toBind(new T.Vector3(u.x * (rIn / F), u.y, u.z * (rIn / F)));
      }
      if (u.y < -0.014 / f.Hc || F <= 1 - mr || Math.cos(az) < 0.2) return null;
      return toBind(new T.Vector3(u.x * ((1 - mr) / F), u.y, u.z * ((1 - mr) / F)));
    }
    az = Math.atan2(u.x, u.z); F = crownF2(sp, u.x, u.z);
    // inside the lining exactly as it is modelled (crownAt with k = 1 − thk)
    const y = Math.min(u.y, topIn - my * 1.5);
    const rMax = Math.max(0, sp.prof(y / topIn) * k1 - mr);
    if (F <= rMax && y === u.y) return moved ? toBind(u) : null; // (a ponytail point brought down is inside now: it still moves)
    const k = F > rMax ? rMax / Math.max(F, 1e-6) : 1;
    return toBind(new T.Vector3(u.x * k, y, u.z * k));
  };
  // (the cap only: it lets a ponytail out of the opening at the back. Not yet the beanie, see ACCESSORY_FIT.md)
  if (sp.id === "cap") press.prepare = (pts) => {
    const u = new T.Vector3();
    let top = -Infinity;
    for (let i = 0; i < pts.length; i += 3) {
      u.set(pts[i], pts[i + 1], pts[i + 2]).applyMatrix4(f.inv);
      const az = Math.atan2(u.x, u.z), F = crownF2(sp, u.x, u.z);
      if (Math.cos(az) < -0.2 && F > 1.12 && u.y > top) top = u.y; // (how high the hair stands out behind: not how tall it is on top)
    }
    drop = top > 0.75 ? top - 0.45 : 0;
  };
  return press;
}

export interface CrownColours { main: string; second: string; detail: string; shine: number }

/** The cap or the beanie, modelled, placed on this head (bind space). */
export function buildCrown(T: Three, h: HeadFit, sp: CrownSpec, col: CrownColours, skullBack?: (y: number) => number | null): { geo: THREE.BufferGeometry; fit: CrownFit; rigid: RigidInfo } | null {
  const f = fitCrown(T, h, sp, skullBack);
  const NA = 64, NE = 16;
  const kIn = 1 - sp.thk;
  const parts: { g: THREE.BufferGeometry; rigid: boolean }[] = [];
  const wall = (k: number, flip: boolean, u0 = 0, bump?: (az: number, u: number) => number) =>
    paramSurface(T, NA * (bump ? 3 : 1), NE, (a, e) => { const az = a * Math.PI * 2, u = u0 + (1 - u0) * Math.sin((e * Math.PI) / 2); return crownAt(T, sp, az, u, k, bump ? bump(az, u) : 0); }, { wrapU: true, flip, up: new T.Vector3(0, 1, 0) });
  const shade = (hex: string, k: number) => `#${new T.Color(hex).multiplyScalar(k).getHexString()}`;
  if (sp.id === "cap") {
    parts.push({ g: paint(T, wall(1, false), col.main, 0), rigid: true });
    parts.push({ g: paint(T, wall(kIn, true), shade(col.main, 0.55), 0, 0), rigid: true });
    // the band's edge joining the two walls (the sweatband's line)
    parts.push({ g: paint(T, paramSurface(T, NA, 1, (a, e) => crownAt(T, sp, a * Math.PI * 2, 0, 1 + (kIn - 1) * e), { wrapU: true, out: () => new T.Vector3(0, -1, 0) }), shade(col.main, 0.8), 0, 0), rigid: true });
    // six panel seams (stitched lines: no ink of their own)
    for (let k = 0; k < 6; k++) {
      const az = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const line: V[] = [];
      for (let e = 0; e <= 14; e++) { const p = crownAt(T, sp, az, 0.02 + 0.97 * Math.sin((e / 14) * Math.PI / 2), 1); line.push(p.addScaledVector(p.clone().setY(0).normalize(), 0.004)); }
      parts.push({ g: paint(T, tube(T, line, 0.008, false, 4), shade(col.main, 0.62), 0, 0), rigid: true });
    }
    // the button on top
    const btn = new T.SphereGeometry(0.075, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); btn.translate(0, 0.985, 0);
    parts.push({ g: paint(T, btn, col.main, 0, 0.6), rigid: true });
    // the peak (the bill): off the band's front, forward and a little down, curved down at its sides (pre-curved,
    // as a cap comes), with a thickness and a rolled edge. x across (−1 … 1), t out (0 at the band, 1 the tip).
    const A = 1.12, PEAK = sp.peak ?? 0.58, PITCH = sp.pitch ?? 0.12, CURVE = sp.curve ?? 0.5, PT = 0.045;
    const peakAt = (x: number, t: number, under: number) => {
      const az = x * A, b = crownAt(T, sp, az, 0, 1);
      const k = Math.abs(x);
      const len = PEAK * Math.pow(Math.max(0, 1 - Math.pow(k, 2.4)), 0.55) * t;
      return new T.Vector3(b.x + Math.sin(az) * 0.25 * len, 0.03 - PITCH * len - CURVE * x * x * (len / PEAK) - under, b.z + len);
    };
    parts.push({ g: paint(T, paramSurface(T, 32, 8, (x, t) => peakAt(x * 2 - 1, t, 0), { out: () => new T.Vector3(0, 1, 0) }), col.main, 0), rigid: true });
    parts.push({ g: paint(T, paramSurface(T, 32, 8, (x, t) => peakAt(x * 2 - 1, t, PT), { flip: true, out: () => new T.Vector3(0, 1, 0) }), col.second, 0), rigid: true });
    const rim: V[] = [];
    for (let k = 0; k <= 32; k++) rim.push(peakAt((k / 32) * 2 - 1, 1, PT / 2));
    parts.push({ g: paint(T, tube(T, rim, PT / 2 + 0.004, false, 6), col.main, 0), rigid: true });
    // a small round badge on the front panel (no brand: a plain disc in the detail colour)
    const bp = crownAt(T, sp, 0, 0.34, 1), bn = crownAt(T, sp, 0, 0.37, 1).sub(crownAt(T, sp, 0, 0.31, 1)).normalize();
    const nB = new T.Vector3().crossVectors(new T.Vector3(1, 0, 0), bn).normalize();
    const badge = new T.CylinderGeometry(0.12, 0.12, 0.012, 24);
    badge.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(1, 0, 0), nB, new T.Vector3().crossVectors(new T.Vector3(1, 0, 0), nB)).setPosition(bp.addScaledVector(nB, 0.006)));
    parts.push({ g: paint(T, badge, col.detail, col.shine * 0.5, 0.5), rigid: true });
  } else {
    // a knitted dome: real ribs (the wall rises and falls round it, 40 ribs), each rib a shade, a folded cuff
    const NR = 40, ribK = (az: number) => 0.5 + 0.5 * Math.cos(az * NR);
    const g = paint(T, wall(1, false, 0.2, (az, u) => 0.014 * ribK(az) * (1 - u * u)), col.main, 0);
    const C = g.getAttribute("color") as THREE.BufferAttribute, P = g.getAttribute("position") as THREE.BufferAttribute;
    const base = new T.Color(col.main).convertSRGBToLinear(), dark = base.clone().multiplyScalar(0.84);
    for (let i = 0; i < P.count; i++) {
      const c = ribK(Math.atan2(P.getX(i), P.getZ(i))) > 0.5 ? base : dark;
      C.setXYZ(i, c.r, c.g, c.b);
    }
    parts.push({ g, rigid: true });
    parts.push({ g: paint(T, wall(kIn, true), shade(col.second, 0.5), 0, 0), rigid: true });
    // the cuff: a fold standing off the dome from the band to a quarter up, ribbed the same way
    const CUFF = 0.24, out = 0.05;
    const cuff = paramSurface(T, NA * 3, 4, (a, e) => { const az = a * Math.PI * 2, p = crownAt(T, sp, az, e * CUFF, 1); const r = p.clone().setY(0).normalize(); return p.addScaledVector(r, out * Math.sin(Math.PI * (0.15 + 0.7 * e)) + 0.014 + 0.012 * ribK(az)); }, { wrapU: true });
    const cg = paint(T, cuff, col.second, 0);
    const CC = cg.getAttribute("color") as THREE.BufferAttribute, CP = cg.getAttribute("position") as THREE.BufferAttribute;
    const b2 = new T.Color(col.second).convertSRGBToLinear(), d2 = b2.clone().multiplyScalar(0.84);
    for (let i = 0; i < CP.count; i++) { const c = ribK(Math.atan2(CP.getX(i), CP.getZ(i))) > 0.5 ? b2 : d2; CC.setXYZ(i, c.r, c.g, c.b); }
    parts.push({ g: cg, rigid: true });
    const lip: V[] = [], low: V[] = [];
    for (let k = 0; k < NA; k++) { const az = (k / NA) * Math.PI * 2; const p = crownAt(T, sp, az, CUFF, 1); const q = crownAt(T, sp, az, 0, 1); lip.push(p.addScaledVector(p.clone().setY(0).normalize(), 0.02)); low.push(q.addScaledVector(q.clone().setY(0).normalize(), 0.014)); }
    parts.push({ g: paint(T, tube(T, lip, 0.03, true, 5), col.second, 0), rigid: true });
    parts.push({ g: paint(T, tube(T, low, 0.022, true, 5), col.second, 0), rigid: true });
    // the pompom
    const pom = new T.IcosahedronGeometry(0.2, 2); pom.translate(0, 1.1, 0);
    // (it sits ON the crown: its underside hung through it, into a tall head)
    { const q = pom.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0.985) q.setY(i, 0.985); }
    parts.push({ g: paint(T, pom, col.detail, 0), rigid: true });
  }
  const merged = mergeParts(parts);
  if (!merged) return null;
  merged.geo.applyMatrix4(f.m);
  // (the unit frame back from bind: the matrix's inverse, rows; the bench compares heads in it)
  const e = f.inv.elements; // column-major
  const basis = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]];
  const o0 = new T.Vector3(0, 0, 0).applyMatrix4(f.m);
  return { geo: merged.geo, fit: f, rigid: { id: sp.id, s: 1, o: [o0.x, o0.y, o0.z], tilt: 0, parts: merged.ranges, basis } };
}

// ═══════════════════════════════════════════════════════════════════════
//  SUNGLASSES: one modelled front (two lenses, rims, a bridge), two arms on hinges
// ═══════════════════════════════════════════════════════════════════════

/** The glasses as modelled at scale 1 (metres, a 13.4 cm wide front). */
export const GLASSES = { lensW: 0.054, lensH: 0.033, bridge: 0.012, frame: 0.0034, rimD: 0.0045, half: 0.0702, armH: 0.0045, armT: 0.0024, clear: 0.002, wrap: 0.24 } as const;

export interface GlassesColours { frame: string; lens: string; arm: string; shine: number }

/**
 * Sunglasses on this head (bind space). Placed by: the side of the head at the temples (the scale: the front's
 * outer edge 4 mm outside them), the eye line (height), the face's front behind each lens (depth, 10 mm clear: a cheek half carried by the neck rises 3 to 5 mm toward the lens when the head turns).
 * The arms swing on their hinges just enough to clear the temple, rest on the top of the ear and bend down behind it.
 * `earFront`: the front of this head's ear (beardFit.ts), when it is known.
 */
export function buildGlasses(T: Three, h: HeadFit, eyeY: number, col: GlassesColours, earFront?: number): { geo: THREE.BufferGeometry; rigid: RigidInfo } | null {
  const G = GLASSES;
  const cx = h.c[0] / 1000, cz = h.c[2] / 1000;
  const ey = h.eye[1] / 1000;
  const temples = Math.max(...[0.004, 0.012].flatMap((y) => [0.02, 0.03, 0.045].map((z) => headSide(h, eyeY, ey + y, h.eye[2] / 1000 - z))));
  const s = Math.max(0.85, Math.min(1.45, (temples + 0.0105) / G.half));
  const lensX = (G.bridge / 2 + G.frame + G.lensW / 2) * s, lw = G.lensW * s, lh = G.lensH * s;
  const ly = ey - 0.003;
  // the front leans as real ones do, the top against the brow, the bottom by the cheek: of all leans the one that brings the lenses nearest his
  // eyes with G.clear to spare over the brow, cheek and nose side behind them
  const pts: [number, number][] = [], hw = lw / 2 + G.frame * s, hh = lh / 2 + G.frame * s, mw = hw + 0.004, mh = hh + 0.004;
  // (a face carried more by the neck moves more under them as the head turns: a little more room there)
  const clear = G.clear + 0.06 * Math.max(0, (h.fw.find(([b]) => b === "neck")?.[1] ?? 0) - 0.2);
  for (let x = -mw; x <= mw + 1e-6; x += mw / 6) {
    let was: number | null = null;   // (under the measured heights: as far out as the last one)
    for (let y = mh; y >= -mh - 1e-6; y -= mh / 5) { const z = faceFront(h, eyeY, cx + lensX + x, ly + y) ?? was; if (z != null) { was = z; pts.push([y, z + clear + Math.max(-hw, Math.min(hw, x)) * G.wrap]); } }
  }
  for (let y = -0.004; y <= 0.012; y += 0.004) { const z = faceFront(h, eyeY, cx, ly + y); if (z != null) pts.push([y, z + 0.003 + (clear - G.clear)]); }
  if (!pts.length) return null;
  let lean = 0, zl = Infinity;
  for (let k = -4; k <= 4; k++) { const m = k * 0.03, z = Math.max(...pts.map(([y, q]) => q - y * m)); if (z < zl - 1e-5) { zl = z; lean = m; } }
  const tilt = Math.atan(lean);
  const o = new T.Vector3(cx, ly, zl);
  const parts: { g: THREE.BufferGeometry; rigid: boolean }[] = [];
  // ── the front, modelled at scale 1 round (0,0,0), then scaled and moved ──
  const front: THREE.BufferGeometry[] = [];
  const LX = G.bridge / 2 + G.frame + G.lensW / 2;
  for (const sd of [-1, 1]) {
    const lens = roundedPlate(T, G.lensW, G.lensH, 0.011, 0.0022); lens.rotateY(sd * G.wrap); lens.translate(sd * LX, 0, 0);
    front.push(paint(T, lens, col.lens, 1, 0));
    const rim = roundedRing(T, G.lensW + G.frame * 2, G.lensH + G.frame * 2, 0.012, G.frame, G.rimD); rim.rotateY(sd * G.wrap); rim.translate(sd * LX, 0, G.rimD / 2 - 0.0011);
    front.push(paint(T, rim, col.frame, col.shine, 0.3));
    // the hinge block on the outer corner
    const hinge = new T.BoxGeometry(0.004, G.armH + 0.0016, 0.007); hinge.translate(sd * (G.half - 0.0015), 0.006, -0.0025);
    front.push(paint(T, hinge, col.frame, col.shine, 0));
  }
  const bridge = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-G.bridge / 2 - 0.001, 0.007, 0), new T.Vector3(0, 0.011, 0.0015), new T.Vector3(G.bridge / 2 + 0.001, 0.007, 0)), 8, 0.0021, 6, false);
  front.push(paint(T, bridge, col.frame, col.shine, 0.25));
  const fg = mergeGeometries(front.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
  front.forEach((g) => g.dispose());
  fg.applyMatrix4(new T.Matrix4().makeScale(s, s, s).premultiply(new T.Matrix4().makeRotationX(tilt)).premultiply(new T.Matrix4().makeTranslation(o.x, o.y, o.z)));
  parts.push({ g: fg, rigid: true });
  // ── the arms (25 Dec 2026, Harry: "glasses not on ears"): off the hinge along the temple, over the notch where the top of
  //    the ear meets the head, and down behind it. They used to swing out round the whole ear and stop in the air ──
  const armY = ly + 0.006 * s;
  const tip = Math.min(h.earL[2], h.earR[2]) / 1000, k = Math.min(1, (h.earL[0] - h.earR[0]) / 246);     // (a smaller head has smaller ears)
  const ef = earFront ?? tip + 0.049 * k, yTop = eyeY + 0.026 * k, zb = tip - 0.02 * k;   // (the ear's front, the arm's height over it, and just behind it)
  for (const sd of [-1, 1]) {
    const hx = G.half * s + G.armT / 2, hz = zl - 0.0035 - 0.022 * G.wrap * s + (armY - ly) * lean, z1 = ef + 0.005;
    // the swing on the hinge: the arm's inner face 12.5 mm off the temple (it swells that much as the head turns) all the way to the ear
    let ang = 0;
    for (let q = 1; q <= 12; q++) {
      const z = hz + ((z1 - hz) * q) / 12;
      ang = Math.max(ang, Math.atan2(headSide(h, eyeY, armY + ((yTop - armY) * q) / 12, z) + 0.0125 + G.armT / 2 - hx, hz - z));
    }
    const x1 = hx + Math.tan(ang) * (hz - z1), P = (x: number, y: number, z: number) => new T.Vector3(cx + sd * x, y, z);
    // over the top of the ear, close by the head, then down behind it
    const by = (y: number, z: number) => headSide(h, eyeY, y, z) + 0.007 + G.armT / 2;
    const path = [P(hx, armY, hz), P((hx + x1) / 2, (armY + yTop) / 2 + 0.001, (hz + z1) / 2), P(x1, yTop, z1), P((x1 + by(yTop, tip + 0.01)) / 2, yTop + 0.001, (z1 + tip) / 2), P(by(yTop, tip), yTop, tip), P(by(yTop - 0.006 * k, zb), yTop - 0.006 * k, zb), P(by(yTop - 0.03 * k, zb - 0.008), yTop - 0.03 * k, zb - 0.008)];
    parts.push({ g: paint(T, flatBar(T, path, G.armH, G.armT), col.arm, col.shine, 0.2), rigid: false });
  }
  const merged = mergeParts(parts);
  if (!merged) return null;
  return { geo: merged.geo, rigid: { id: "glasses", s, o: [o.x, o.y, o.z], tilt, parts: merged.ranges } };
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
