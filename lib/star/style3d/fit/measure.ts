/**
 * MEASURING A BODY ONCE (docs/plans/ACCESSORY_FIT.md). Pure: no three, no DOM.
 *
 * Every number here is in the body file's own BIND space (the Body mesh's geometry, in metres, after
 * people3d.ts dequantize): the space the skin shader reads. A socket names the bone it rides on, so at run
 * time it is carried exactly as the skin is (attach.ts: bone · boneInverse · bindMatrix · point). The bigger
 * Style A head (bone scale 1.1), the builds and every clip then come for free: nothing is measured again.
 *
 * Run by scripts/fit3d/measure-bodies.mts for every body file the game ships (the table in fitData.json),
 * and by attach.ts on a body that is not in the table (a body rebuilt to other proportions), so there is
 * ONE way of measuring.
 *
 * Lengths are stored as whole millimetres (the table stays small); directions as thousandths.
 */

export type V3 = [number, number, number];

/** What the measurer reads: the Body mesh's bind-space points and skin, and the file's own meta. */
export interface BodySource {
  pos: ArrayLike<number>;
  /** 4 bone indices and 4 weights per point (weights summing to 1). */
  si: ArrayLike<number>;
  sw: ArrayLike<number>;
  /** The triangles (3 point indices each): the rings are cut through them. */
  idx: ArrayLike<number>;
  /**
   * The same points as a thing held rigidly by one bone sees them, as the person is really built (attach.ts
   * bodySourceOf): a point the neck carries a third of sits where the neck's bigger girth puts it, not where the
   * file has it (Style A scales the head 1.1 and the neck 1.25: a face point weighted to both came 1 cm further
   * forward than the file says, and the old glasses sank into the cheeks of the big-headed builds).
   * Missing: the file's own points.
   */
  posFor?: Record<string, ArrayLike<number>>;
  bones: readonly string[];
  /** The file's meta (scene extras): joints (bind, metres), face lines, hands. */
  joints: Record<string, V3>;
  face: { chinY: number; eyeY: number; browY: number };
  hands?: Record<"L" | "R", { along: V3; palm: V3; thumb: V3; len: number }>;
}

/** A point on a bone: [x, y, z] in bind space (mm) and the bone(s) it rides on with their shares. */
export interface Socket { p: V3; bone: string; w?: [string, number][] }

/** The head: a cage round skull + jaw + the file's own hair, and its landmarks. */
export interface HeadFit {
  bone: string;
  /** The bones that carry the skull above the eyes, the face at eye height, the jaw and chin, with their shares. */
  cw: [string, number][]; fw: [string, number][]; jw: [string, number][];
  /** The cage's centre (mm, bind). */
  c: V3;
  /** Half sizes of the ellipsoid (axis-aligned in bind space) that holds every head point (mm). */
  e: V3;
  /** The radial cage: distance (mm) from `c` to the outermost head point, CAGE_AZ azimuths × CAGE_EL elevations
   *  (azimuth 0 = facing +z, towards +x; elevation from CAGE_EL0 to +90°), row by elevation. */
  cage: number[];
  crown: V3; brow: V3; eye: V3; nose: V3; chin: V3; back: V3;
  earL: V3; earR: V3; jawL: V3; jawR: V3;
  /** The face's front (z, mm from c.z) on a grid: |x − c.x| from 0 to RELIEF_X every RELIEF_STEP (the two sides
   *  folded, the larger kept), y from eyeY − RELIEF_DOWN to eyeY + RELIEF_UP every RELIEF_STEP (rows by y).
   *  −999: nothing there. Read off the triangles, not the points. */
  relief: number[];
  /** The side of the head (|x − c.x|, mm, both sides folded) at four heights (eyeY + 0, 1, 2, 3 × SIDE_STEP: the arm of a pair of glasses rests above the third, where big hair bulges) and z from
   *  c.z + SIDE_Z0 back every SIDE_STEP (rows by height). 0: nothing there. */
  side: number[];
}

export interface RingFit { bone: string; w: [string, number][]; c: V3; axis: V3; ref: V3; ring: number[] }
export interface GripFit { bone: string; p: V3; along: V3; palm: V3; thumb: V3 }

export interface BodyFit {
  v: number;
  head: HeadFit;
  neck: RingFit;
  waist: RingFit;
  wristL: RingFit; wristR: RingFit;
  gripL: GripFit; gripR: GripFit;
  shoulderL: Socket; shoulderR: Socket;
  footL: Socket; footR: Socket;
}

export const FIT_VERSION = 1;
export const CAGE_AZ = 16, CAGE_EL = 9, CAGE_EL0 = -70;
export const RELIEF_X = 75, RELIEF_STEP = 15, RELIEF_DOWN = 75, RELIEF_UP = 45;
export const SIDE_Z0 = 105, SIDE_STEP = 15, SIDE_N = 13;
export const RING_N = 16;

const mm = (m: number) => Math.round(m * 1000);
const dir = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [Math.round((v[0] / l) * 1000), Math.round((v[1] / l) * 1000), Math.round((v[2] / l) * 1000)]; };
const P3 = (x: number, y: number, z: number): V3 => [mm(x), mm(y), mm(z)];

/** The share of a bone in a point's weights. */
function share(s: BodySource, i: number, b: number) { let w = 0; for (let q = 0; q < 4; q++) if (s.si[i * 4 + q] === b) w += s.sw[i * 4 + q]; return w; }

/** The biggest shares among some points (bone names), normalised: the four kept. */
function shares(s: BodySource, idx: number[]): [string, number][] {
  const acc = new Map<number, number>();
  for (const i of idx) for (let q = 0; q < 4; q++) { const w = s.sw[i * 4 + q]; if (w > 0) acc.set(s.si[i * 4 + q], (acc.get(s.si[i * 4 + q]) ?? 0) + w); }
  const top = Array.from(acc.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = top.reduce((t, e) => t + e[1], 0) || 1;
  return top.map(([b, w]) => [s.bones[b], Math.round((w / sum) * 1000) / 1000]);
}

/**
 * The head's points: everything the Head bone moves half or more, and the jaw and chin under it, which most
 * files weight to the neck (the kart helmet's first fit missed them: it sat on top of the head like a cap).
 * The jaw: the front half, down to just under the chin line, inside the skull's own width and depth.
 */
export function headPoints(s: BodySource): number[] {
  const hb = s.bones.indexOf("Head");
  const n = s.pos.length / 3;
  const core: number[] = [];
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) {
    if (hb < 0 || share(s, i, hb) < 0.5) continue;
    core.push(i);
    for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], s.pos[i * 3 + k]); hi[k] = Math.max(hi[k], s.pos[i * 3 + k]); }
  }
  if (!core.length) return core;
  const cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2, hx = (hi[0] - lo[0]) / 2, hz = (hi[2] - lo[2]) / 2;
  const nz = s.joints.neck?.[2] ?? cz;
  const out = core.slice();
  for (let i = 0; i < n; i++) {
    const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2];
    if (y >= lo[1] || y < s.face.chinY - 0.012 || z < nz + 0.02) continue;
    if (((x - cx) / hx) ** 2 + ((z - cz) / hz) ** 2 > 1) continue;
    out.push(i);
  }
  return out;
}

function measureHead(s: BodySource): HeadFit {
  const pts = headPoints(s);
  const P = (i: number): V3 => [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]];
  const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (const i of pts) { const p = P(i); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } }
  const c: V3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const half: V3 = [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2];
  // the ellipsoid that holds every point: the box's half sizes grown by the worst point's normalised distance
  let worst = 0;
  for (const i of pts) { const p = P(i); worst = Math.max(worst, Math.hypot((p[0] - c[0]) / half[0], (p[1] - c[1]) / half[1], (p[2] - c[2]) / half[2])); }
  const e: V3 = [half[0] * worst, half[1] * worst, half[2] * worst];
  // the radial cage
  const cage = new Array(CAGE_AZ * CAGE_EL).fill(0);
  const elStep = (90 - CAGE_EL0) / (CAGE_EL - 1);
  for (const i of pts) {
    const p = P(i), dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
    const r = Math.hypot(dx, dy, dz);
    if (r < 1e-6) continue;
    const az = ((Math.atan2(dx, dz) * 180) / Math.PI + 360) % 360, el = (Math.asin(dy / r) * 180) / Math.PI;
    const ai = Math.round(az / (360 / CAGE_AZ)) % CAGE_AZ, ei = Math.round((el - CAGE_EL0) / elStep);
    if (ei < 0 || ei >= CAGE_EL) continue;
    cage[ei * CAGE_AZ + ai] = Math.max(cage[ei * CAGE_AZ + ai], r);
  }
  // empty cells: the largest of the neighbours (a few passes)
  for (let pass = 0; pass < 4; pass++) for (let ei = 0; ei < CAGE_EL; ei++) for (let ai = 0; ai < CAGE_AZ; ai++) {
    if (cage[ei * CAGE_AZ + ai] > 0) continue;
    let m = 0;
    for (const [de, da] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const e2 = ei + de; if (e2 < 0 || e2 >= CAGE_EL) continue; m = Math.max(m, cage[e2 * CAGE_AZ + ((ai + da + CAGE_AZ) % CAGE_AZ)]); }
    cage[ei * CAGE_AZ + ai] = m;
  }
  // a point is in a cell's cone but between its centre lines: each cell is the largest of itself and its 8 neighbours
  const grown = cage.map((_, k) => {
    const ei = Math.floor(k / CAGE_AZ), ai = k % CAGE_AZ;
    let m = 0;
    for (let de = -1; de <= 1; de++) for (let da = -1; da <= 1; da++) { const e2 = ei + de; if (e2 < 0 || e2 >= CAGE_EL) continue; m = Math.max(m, cage[e2 * CAGE_AZ + ((ai + da + CAGE_AZ) % CAGE_AZ)]); }
    return mm(m);
  });

  const { chinY, eyeY, browY } = s.face;
  const best = (f: (p: V3) => boolean, score: (p: V3) => number): V3 | null => {
    let b: V3 | null = null, bs = -Infinity;
    for (const i of pts) { const p = P(i); if (!f(p)) continue; const sc = score(p); if (sc > bs) { bs = sc; b = p; } }
    return b;
  };
  const cx = c[0];
  const crown = best(() => true, (p) => p[1])!;
  const brow = best((p) => Math.abs(p[1] - browY) < 0.01 && Math.abs(p[0] - cx) < 0.02, (p) => p[2]) ?? [cx, browY, hi[2]];
  const eye = best((p) => Math.abs(p[1] - eyeY) < 0.008 && Math.abs(p[0] - cx) < 0.05, (p) => p[2]) ?? [cx, eyeY, hi[2]];
  const nose = best((p) => p[1] > chinY && p[1] < browY && Math.abs(p[0] - cx) < 0.02, (p) => p[2]) ?? [cx, eyeY - 0.03, hi[2]];
  const chin = best((p) => p[2] > c[2] && Math.abs(p[0] - cx) < 0.025, (p) => -p[1]) ?? [cx, chinY, hi[2]];
  const back = best((p) => Math.abs(p[1] - eyeY) < 0.012 && Math.abs(p[0] - cx) < 0.03, (p) => -p[2]) ?? [cx, eyeY, lo[2]];
  const ear = (sd: 1 | -1) => best((p) => p[1] > eyeY - 0.035 && p[1] < eyeY + 0.012 && p[2] < c[2] + 0.03 && p[2] > c[2] - 0.06 && (p[0] - cx) * sd > 0, (p) => (p[0] - cx) * sd) ?? [cx + sd * half[0], eyeY, c[2]];
  const jaw = (sd: 1 | -1) => best((p) => p[1] > chinY && p[1] < chinY + 0.05 && p[2] < nose[2] - 0.03 && (p[0] - cx) * sd > 0, (p) => (p[0] - cx) * sd - Math.abs(p[1] - chinY - 0.025) * 0.5) ?? [cx + sd * half[0] * 0.8, chinY + 0.02, c[2]];

  // the face's front, a relief map: the surface's own z over a grid of x (both sides folded: |x|) and y, read off
  // the triangles (a cell between two points still gets the surface there); and the side of the head (|x| over a
  // grid of height and depth: glasses' arms, ear pieces)
  const RX = Math.round(RELIEF_X / RELIEF_STEP) + 1, RY = Math.round((RELIEF_DOWN + RELIEF_UP) / RELIEF_STEP) + 1;
  const relief = new Array(RX * RY).fill(-999);
  const side = new Array(4 * SIDE_N).fill(0);
  const inHead = new Uint8Array(s.pos.length / 3);
  for (const i of pts) inHead[i] = 1;
  /** Over one triangle, a grid in two of its axes (a, b), the third (h) at each grid point inside it. */
  const scan = (A: V3, B: V3, C: V3, ia: number, ib: number, ih: number, a0: number, b0: number, step: number, na: number, nb: number, out: (ka: number, kb: number, h: number) => void) => {
    const det = (B[ia] - A[ia]) * (C[ib] - A[ib]) - (C[ia] - A[ia]) * (B[ib] - A[ib]);
    if (Math.abs(det) < 1e-12) return;
    const lo = (k: number, o: number) => Math.max(0, Math.ceil((Math.min(A[k], B[k], C[k]) - o) / step)), hi = (k: number, o: number, n: number) => Math.min(n - 1, Math.floor((Math.max(A[k], B[k], C[k]) - o) / step));
    for (let ka = lo(ia, a0); ka <= hi(ia, a0, na); ka++) for (let kb = lo(ib, b0); kb <= hi(ib, b0, nb); kb++) {
      const pa = a0 + ka * step, pb = b0 + kb * step;
      const u = ((pa - A[ia]) * (C[ib] - A[ib]) - (C[ia] - A[ia]) * (pb - A[ib])) / det;
      const v = ((B[ia] - A[ia]) * (pb - A[ib]) - (pa - A[ia]) * (B[ib] - A[ib])) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      out(ka, kb, A[ih] + (B[ih] - A[ih]) * u + (C[ih] - A[ih]) * v);
    }
  };
  const st = RELIEF_STEP / 1000, sst = SIDE_STEP / 1000;
  for (let f = 0; f + 2 < s.idx.length; f += 3) {
    const a = s.idx[f], b = s.idx[f + 1], d = s.idx[f + 2];
    if (!inHead[a] || !inHead[b] || !inHead[d]) continue;
    const A = P(a), B = P(b), C = P(d);
    for (const sd of [1, -1]) {
      // folded about the middle: |x| (the same face either side, so one half is kept)
      const fA: V3 = [(A[0] - cx) * sd, A[1], A[2]], fB: V3 = [(B[0] - cx) * sd, B[1], B[2]], fC: V3 = [(C[0] - cx) * sd, C[1], C[2]];
      scan(fA, fB, fC, 0, 1, 2, 0, eyeY - RELIEF_DOWN / 1000, st, RX, RY, (kx, ky, z) => { if (z > c[2]) relief[ky * RX + kx] = Math.max(relief[ky * RX + kx], mm(z - c[2])); });
      // the side: depth (c.z + SIDE_Z0 backwards) and height (eyeY + 0, 10, 20 mm), |x| the outermost
      const gA: V3 = [fA[0], A[1], c[2] + SIDE_Z0 / 1000 - A[2]], gB: V3 = [fB[0], B[1], c[2] + SIDE_Z0 / 1000 - B[2]], gC: V3 = [fC[0], C[1], c[2] + SIDE_Z0 / 1000 - C[2]];
      scan(gA, gB, gC, 2, 1, 0, 0, eyeY, sst, SIDE_N, 4, (kz, ky, x) => { if (x > 0) side[ky * SIDE_N + kz] = Math.max(side[ky * SIDE_N + kz], mm(x)); });
    }
  }
  // how each part of the head is carried (the bones and their shares): an item that sits on a part takes that
  // part's shares, so it moves exactly as the skin under it in every pose (a face point is carried partly by the
  // neck: an item all on the Head bone slid off the face as the head turned)
  const part = (f: (p: V3) => boolean) => { const ix = pts.filter((i) => f(P(i))); return shares(s, ix.length ? ix : pts); };
  const cw = part((p) => p[1] > eyeY + 0.02);
  const fw = part((p) => Math.abs(p[1] - eyeY) < 0.02 && p[2] > c[2] + 0.02);
  const jw = part((p) => p[1] < chinY + 0.03 && p[2] > c[2]);
  return {
    bone: "Head", cw, fw, jw, c: P3(...c), e: P3(...e), cage: grown,
    crown: P3(...crown), brow: P3(...brow), eye: P3(...eye), nose: P3(...nose), chin: P3(...chin), back: P3(...back),
    earL: P3(...ear(1)), earR: P3(...ear(-1)), jawL: P3(...jaw(1)), jawR: P3(...jaw(-1)),
    relief, side,
  };
}

/** A ring of radii round an axis through `c`: the outermost point of the band |t| < halfBand at RING_N angles. */
function ring(s: BodySource, c: V3, axis: V3, ref: V3, halfBand: number, rMax: number, only?: (i: number) => boolean): { ring: number[]; idx: number[] } {
  const al = Math.hypot(...axis); const a: V3 = [axis[0] / al, axis[1] / al, axis[2] / al];
  // ref made square to the axis
  const rd = ref[0] * a[0] + ref[1] * a[1] + ref[2] * a[2];
  let x: V3 = [ref[0] - a[0] * rd, ref[1] - a[1] * rd, ref[2] - a[2] * rd];
  const xl = Math.hypot(...x) || 1; x = [x[0] / xl, x[1] / xl, x[2] / xl];
  const y: V3 = [a[1] * x[2] - a[2] * x[1], a[2] * x[0] - a[0] * x[2], a[0] * x[1] - a[1] * x[0]];
  const R = new Array(RING_N).fill(0), idx: number[] = [];
  const n = s.pos.length / 3;
  const T = new Float32Array(n), U = new Float32Array(n), Vv = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const d: V3 = [s.pos[i * 3] - c[0], s.pos[i * 3 + 1] - c[1], s.pos[i * 3 + 2] - c[2]];
    T[i] = d[0] * a[0] + d[1] * a[1] + d[2] * a[2];
    U[i] = d[0] * x[0] + d[1] * x[1] + d[2] * x[2]; Vv[i] = d[0] * y[0] + d[1] * y[1] + d[2] * y[2];
  }
  const put = (u: number, v: number) => {
    const r = Math.hypot(u, v);
    if (r > rMax) return;
    const k = Math.round(((Math.atan2(v, u) / (Math.PI * 2)) + 1) * RING_N) % RING_N;
    R[k] = Math.max(R[k], r);
  };
  // the points inside the band
  for (let i = 0; i < n; i++) if (Math.abs(T[i]) <= halfBand && (!only || only(i)) && Math.hypot(U[i], Vv[i]) <= rMax) { idx.push(i); put(U[i], Vv[i]); }
  // and the surface itself, cut at the band's middle and both edges (a low-poly arm has a ring of points only every
  // few cm: the points alone left half the wrist empty)
  for (let f = 0; f + 2 < s.idx.length; f += 3) {
    const tri = [s.idx[f], s.idx[f + 1], s.idx[f + 2]];
    if (only && !tri.some((i) => only(i))) continue;
    for (const t0 of [-halfBand, 0, halfBand]) for (let e = 0; e < 3; e++) {
      const i = tri[e], j = tri[(e + 1) % 3];
      const ti = T[i] - t0, tj = T[j] - t0;
      if ((ti > 0) === (tj > 0) || ti === tj) continue;
      const k = ti / (ti - tj);
      put(U[i] + (U[j] - U[i]) * k, Vv[i] + (Vv[j] - Vv[i]) * k);
    }
  }
  // gaps: straight between the nearest filled angles either side
  const filled = R.map((r, k) => {
    if (r > 0) return r;
    let a0 = 1, a1 = 1;
    while (a0 < RING_N && !R[(k - a0 + RING_N) % RING_N]) a0++;
    while (a1 < RING_N && !R[(k + a1) % RING_N]) a1++;
    const r0 = R[(k - a0 + RING_N) % RING_N], r1 = R[(k + a1) % RING_N];
    return (r0 * a1 + r1 * a0) / (a0 + a1);
  });
  return { ring: filled.map(mm), idx };
}

function measureRing(s: BodySource, c: V3, axis: V3, ref: V3, halfBand: number, rMax: number, only?: (i: number) => boolean): RingFit {
  const { ring: r, idx } = ring(s, c, axis, ref, halfBand, rMax, only);
  const w = shares(s, idx);
  return { bone: w[0]?.[0] ?? "Hips", w, c: P3(...c), axis: dir(axis), ref: dir(ref), ring: r };
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The source as a thing on this bone sees it (BodySource.posFor). */
const seenBy = (s: BodySource, bone: string): BodySource => (s.posFor?.[bone] ? { ...s, pos: s.posFor[bone] } : s);

/** Measure a whole body (bind space). Throws on a file without the joints it needs. */
export function measureBody(src: BodySource): BodyFit {
  const s = src;
  const J = (n: string): V3 => { const j = s.joints[n]; if (!j) throw new Error(`no joint ${n}`); return j; };
  const head = measureHead(seenBy(src, "Head"));
  // the neck: a level ring half way between the neck joint and the chin
  const nk = J("neck"), hd = J("Head");
  const neckC: V3 = [nk[0], (nk[1] + Math.min(hd[1], s.face.chinY)) / 2, nk[2]];
  // (only the points the named bones carry most of: an arm hanging by the hip is not the waist, the hip not the wrist)
  const mostly = (names: string[]) => { const bi = names.map((b) => s.bones.indexOf(b)).filter((b) => b >= 0); return (i: number) => bi.reduce((t, b) => t + share(s, i, b), 0) >= 0.5; };
  const arms = mostly(["LeftArm", "LeftForeArm", "LeftHand", "RightArm", "RightForeArm", "RightHand", "LeftShoulder", "RightShoulder"]);
  const neck = measureRing(seenBy(src, "neck"), neckC, [0, 1, 0], [0, 0, 1], 0.012, 0.11, mostly(["neck", "Head", "Spine"]));
  const hips = J("Hips");
  const waist = measureRing(s, [hips[0], hips[1] + 0.06, hips[2]], [0, 1, 0], [0, 0, 1], 0.015, 0.3, (i) => !arms(i));
  // the hand's frame: the file's own (meta.hands), checked against the mesh. On a body whose hand is round and
  // thick (w2 since women v2, 3 Dec 2026) the file's frame came out turned ~40° (its length taken for its width), so a
  // phone lay across her fingers and into her hip. When the file's "along" is more than 20° off the line from the
  // wrist to the fingertips, the frame is measured from the mesh: along that line, palm the thin way, toward the body.
  const handFrame = (S: "Left" | "Right", k: "L" | "R") => {
    const hf = s.hands?.[k] ?? { along: [0, -1, 0] as V3, palm: [k === "L" ? -1 : 1, 0, 0] as V3, thumb: [0, 0, 1] as V3, len: 0.19 };
    const h = J(`${S}Hand`), bi = s.bones.map((b, i) => (b.startsWith(`${S}Hand`) ? i : -1)).filter((i) => i >= 0);
    const pts: V3[] = [];
    for (let i = 0; i < s.pos.length / 3; i++) if (bi.reduce((t, b) => t + share(s, i, b), 0) >= 0.5) pts.push([s.pos[i * 3] - h[0], s.pos[i * 3 + 1] - h[1], s.pos[i * 3 + 2] - h[2]]);
    if (pts.length < 30) return hf;
    const far = Math.max(...pts.map((d) => Math.hypot(...d)));
    const tips = pts.filter((d) => Math.hypot(...d) > far * 0.85);
    const tip = norm3(tips.reduce((a, d) => add(a, d), [0, 0, 0] as V3));
    if (dot3(tip, norm3(hf.along)) > Math.cos((20 * Math.PI) / 180)) return hf;
    // the thin way across: the least spread of the points in the plane square to the hand's length
    const ref: V3 = Math.abs(tip[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
    const e1 = norm3(add(ref, tip, -dot3(ref, tip))), e2 = cross3(tip, e1);
    const c = pts.reduce((a, d) => add(a, d, 1 / pts.length), [0, 0, 0] as V3);
    let a11 = 0, a12 = 0, a22 = 0;
    for (const d of pts) { const q = add(d, c, -1), u = dot3(q, e1), v = dot3(q, e2); a11 += u * u; a12 += u * v; a22 += v * v; }
    const th = 0.5 * Math.atan2(2 * a12, a11 - a22) + Math.PI / 2; // the axis of least spread
    let palm = norm3(add(add([0, 0, 0], e1, Math.cos(th)), e2, Math.sin(th)));
    if (palm[0] * (k === "L" ? -1 : 1) < 0) palm = [-palm[0], -palm[1], -palm[2]];
    let thumb = cross3(tip, palm);
    if (thumb[2] < 0) thumb = [-thumb[0], -thumb[1], -thumb[2]];
    return { along: tip, palm, thumb, len: Math.max(...pts.map((d) => dot3(d, tip))) };
  };
  const frames = { L: handFrame("Left", "L"), R: handFrame("Right", "R") };
  const wrist = (S: "Left" | "Right", k: "L" | "R") => {
    const h = J(`${S}Hand`), f = J(`${S}ForeArm`);
    const a = sub(h, f); const al = Math.hypot(...a);
    const an: V3 = [a[0] / al, a[1] / al, a[2] / al];
    const c = add(h, an, -0.035);
    // the back of the hand: away from the palm (the file's own hand frame)
    const palm = frames[k].palm;
    return measureRing(seenBy(src, `${S}ForeArm`), c, an, [-palm[0], -palm[1], -palm[2]], 0.02, 0.075, mostly([`${S}ForeArm`, `${S}Hand`]));
  };
  const grip = (S: "Left" | "Right", k: "L" | "R"): GripFit => {
    const s = seenBy(src, `${S}Hand`);
    const h = J(`${S}Hand`);
    const hf = frames[k];
    // the hand's own points (its bone and its fingers'): the palm's surface along the palm direction
    const hb = s.bones.indexOf(`${S}Hand`);
    let palmOut = 0.012, n = 0;
    const N = s.pos.length / 3;
    for (let i = 0; i < N; i++) {
      if (hb < 0 || share(s, i, hb) < 0.5) continue;
      const d: V3 = [s.pos[i * 3] - h[0], s.pos[i * 3 + 1] - h[1], s.pos[i * 3 + 2] - h[2]];
      const t = d[0] * hf.along[0] + d[1] * hf.along[1] + d[2] * hf.along[2];
      if (t < hf.len * 0.15 || t > hf.len * 0.5) continue;
      palmOut = Math.max(palmOut, d[0] * hf.palm[0] + d[1] * hf.palm[1] + d[2] * hf.palm[2]);
      n++;
    }
    // the grip: the middle of the palm, just off its skin (a held thing's surface rests there)
    const p = add(add(h, hf.along, hf.len * 0.4), hf.palm, palmOut + (n ? 0.004 : 0.01));
    return { bone: `${S}Hand`, p: P3(...p), along: dir(hf.along), palm: dir(hf.palm), thumb: dir(hf.thumb) };
  };
  const shoulder = (S: "Left" | "Right"): Socket => {
    const a = J(`${S}Arm`);
    let top = a[1];
    const N = s.pos.length / 3;
    for (let i = 0; i < N; i++) if (Math.hypot(s.pos[i * 3] - a[0], s.pos[i * 3 + 2] - a[2]) < 0.04 && s.pos[i * 3 + 1] < a[1] + 0.12) top = Math.max(top, s.pos[i * 3 + 1]);
    return { p: P3(a[0], top, a[2]), bone: `${S}Shoulder` };
  };
  const foot = (S: "Left" | "Right"): Socket => {
    const f = J(`${S}Foot`);
    let lo = f[1];
    const N = s.pos.length / 3;
    for (let i = 0; i < N; i++) if (Math.hypot(s.pos[i * 3] - f[0], s.pos[i * 3 + 2] - f[2]) < 0.06) lo = Math.min(lo, s.pos[i * 3 + 1]);
    return { p: P3(f[0], lo, f[2]), bone: `${S}Foot` };
  };
  return {
    v: FIT_VERSION, head, neck, waist,
    wristL: wrist("Left", "L"), wristR: wrist("Right", "R"),
    gripL: grip("Left", "L"), gripR: grip("Right", "R"),
    shoulderL: shoulder("Left"), shoulderR: shoulder("Right"),
    footL: foot("Left"), footR: foot("Right"),
  };
}

// ── reading the table back (pure helpers shared by attach.ts and the tests) ──

/** mm → m. */
export const m3 = (v: V3): V3 => [v[0] / 1000, v[1] / 1000, v[2] / 1000];
export const d3 = (v: V3): V3 => [v[0] / 1000, v[1] / 1000, v[2] / 1000];

/** The cage's radius (m) along a direction from its centre (bind space), interpolated between cells. */
export function cageRadius(h: HeadFit, dx: number, dy: number, dz: number): number {
  const r = Math.hypot(dx, dy, dz) || 1;
  const az = ((Math.atan2(dx, dz) * 180) / Math.PI + 360) % 360;
  const el = Math.max(CAGE_EL0, Math.min(90, (Math.asin(dy / r) * 180) / Math.PI));
  const fa = az / (360 / CAGE_AZ), fe = (el - CAGE_EL0) / ((90 - CAGE_EL0) / (CAGE_EL - 1));
  const a0 = Math.floor(fa) % CAGE_AZ, a1 = (a0 + 1) % CAGE_AZ, ta = fa - Math.floor(fa);
  const e0 = Math.min(CAGE_EL - 1, Math.floor(fe)), e1 = Math.min(CAGE_EL - 1, e0 + 1), te = fe - Math.floor(fe);
  const C = (e: number, a: number) => h.cage[e * CAGE_AZ + a];
  return ((C(e0, a0) * (1 - ta) + C(e0, a1) * ta) * (1 - te) + (C(e1, a0) * (1 - ta) + C(e1, a1) * ta) * te) / 1000;
}

/** The face's front (bind z, metres) at a point of the face plane, or null where the face has nothing. */
export function faceFront(h: HeadFit, eyeY: number, x: number, y: number): number | null {
  const RX = Math.round(RELIEF_X / RELIEF_STEP) + 1, RY = Math.round((RELIEF_DOWN + RELIEF_UP) / RELIEF_STEP) + 1;
  // the grid's cells either side of the point (the surface between them may stand further out)
  const fx = (Math.abs(x - h.c[0] / 1000) * 1000) / RELIEF_STEP, fy = ((y - eyeY) * 1000 + RELIEF_DOWN) / RELIEF_STEP;
  let best: number | null = null;
  for (const xi of [Math.floor(fx), Math.ceil(fx)]) for (const yi of [Math.floor(fy), Math.ceil(fy)]) {
    if (xi < 0 || xi >= RX || yi < 0 || yi >= RY) continue;
    const z = h.relief[yi * RX + xi];
    if (z > -999 && (best === null || z > best)) best = z;
  }
  return best === null ? null : (h.c[2] + best) / 1000;
}

/** The deepest of the face's front over a box of the face plane (metres, bind z), or null. */
export function faceFrontMax(h: HeadFit, eyeY: number, x0: number, x1: number, y0: number, y1: number): number | null {
  let best: number | null = null;
  for (let x = x0; x <= x1 + 1e-6; x += RELIEF_STEP / 2000) for (let y = y0; y <= y1 + 1e-6; y += RELIEF_STEP / 2000) {
    const z = faceFront(h, eyeY, x, y);
    if (z !== null && (best === null || z > best)) best = z;
  }
  return best;
}

/** The side of the head (|x| from the cage centre, metres; both sides folded) at a height above the eye line and a bind z. */
export function headSide(h: HeadFit, eyeY: number, y: number, z: number): number {
  const fy = ((y - eyeY) * 1000) / SIDE_STEP, fz = ((h.c[2] / 1000 - z) * 1000 + SIDE_Z0) / SIDE_STEP;
  let m = 0;
  // the cells round the point (the arm passes between them)
  for (const yy of [Math.floor(fy), Math.ceil(fy)]) for (const zi of [Math.floor(fz), Math.ceil(fz)]) {
    if (yy < 0 || yy > 3 || zi < 0 || zi >= SIDE_N) continue;
    m = Math.max(m, h.side[yy * SIDE_N + zi] ?? 0);
  }
  return m / 1000;
}

/** A ring's radius (m) at an angle (radians from its `ref`, towards axis × ref). */
export function ringRadius(r: RingFit, ang: number): number {
  const f = (((ang / (Math.PI * 2)) % 1) + 1) % 1 * RING_N;
  const k0 = Math.floor(f) % RING_N, k1 = (k0 + 1) % RING_N, t = f - Math.floor(f);
  return (r.ring[k0] * (1 - t) + r.ring[k1] * t) / 1000;
}
