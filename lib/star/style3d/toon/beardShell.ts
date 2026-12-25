/**
 * A BEARD WITH DEPTH (25 Dec 2026; Harry, 24 Dec: "painted-on beards").
 *
 * Until now every beard was a stain drawn on the skin. A short, boxed or full beard, a goatee, a chin strap and a
 * moustache are now hair that stands off the face: a fine patch of the man's OWN skin, taken from the surface of
 * his head, pushed outwards (3 mm for a short beard, 9 for a full one, with a chin that hangs for a big one) and
 * sewn onto his body's mesh. So:
 *   - nothing more is drawn: the patch is part of the same mesh (about 800 triangles), and the ink line, the shadow,
 *     the skeleton and the mouth's shapes come with it;
 *   - it is painted as solid hair, the head's own hair colour, with single hairs breaking its edge
 *     (faceIdShader.ts, `#define TOON_BEARD`), and its rim lies in the skin, painted as skin, so there is no step;
 *   - every head has its own ear and chin (BEARD_FIT, measured): the old drawn field was set by eye on one head,
 *     so on the others it reached the ears, or stopped above the chin in a jagged notch.
 * Stubble stays painted (it has no depth), now with the same measures.
 *
 *   wearBeard(T, p, faceId);     // applyToonFaceId calls it, after the mould and before addToonFace
 *   keepBeard(T, p);             // after the body's mesh was swapped (clothes, a cap taken off): sewn on again
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import { faceShapeDeltas } from "../../cutscene/face";
import type { ToonHead } from "./bodies";
import { TOON_FACE_LANDMARKS, type ToonFaceLandmarks } from "./faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "./faceFileLandmarks";
import type { FaceId } from "./faceId";
import { BEARD_AXIS } from "./faceIdShader";

type Three = typeof THREE;

/**
 * Each head's own measures (rest pose, metres): `ear` the front of his ear at the lobe, where a beard stops, and
 * `chin` the real underside of the chin (faceLandmarks.ts chinY is the painted chin's line: 5 cm too high on the
 * three suit heads). Measured on the files, 25 Dec 2026.
 */
export const BEARD_FIT: Partial<Record<ToonHead, { ear: number; chin: number }>> = {
  h1: { ear: 0.05, chin: 1.5047 }, h2: { ear: 0.048, chin: 1.5233 }, h3: { ear: 0.044, chin: 1.5209 }, h4: { ear: 0.058, chin: 1.5143 },
  h5: { ear: 0.05, chin: 1.5247 }, h6: { ear: 0.06, chin: 1.5321 }, h7: { ear: 0.044, chin: 1.5189 }, h8: { ear: 0.044, chin: 1.5209 },
  h9: { ear: 0.044, chin: 1.5256 }, m1: { ear: 0.046, chin: 1.464 }, m2: { ear: 0.06, chin: 1.4987 }, m3: { ear: 0.06, chin: 1.498 },
};
export { BEARD_AXIS };
/** From the middle of the face (0) to the front of the ear (1), this many radians round that line. */
export const BEARD_TURN = 1.2915;

/** A beard's measures, from the FaceId's words. Lengths in metres. */
interface Cut {
  cheeks: boolean; chin: boolean; mous: boolean;
  line: number; strap: number; soul: number;
  /** How far it stands off the cheeks, the chin, the upper lip; how far the chin hangs; how far it goes under the jaw. */
  thick: number; chinThick: number; mousThick: number; drop: number; under: number;
  /** Fuller at the corners of the chin, so a beard is round there whatever the chin under it. */
  wide: number;
  /** The haircut above it is there to be joined (0 a bald or shaved scalp … 1). */
  join: number;
  /** Fades out up the cheek and sideburn. */
  fade: boolean;
}
const LEN = [0, 0.4, 0.6, 0.92, 1, 2] as const;
const at = (x: number, ys: readonly number[]) => {
  for (let i = 1; i < LEN.length; i++) if (x <= LEN[i]) { const t = (x - LEN[i - 1]) / (LEN[i] - LEN[i - 1]); return ys[i - 1] + (ys[i] - ys[i - 1]) * Math.max(0, t); }
  return ys[ys.length - 1];
};
type BeardWords = Pick<FaceId, "beardStyle" | "beardCheek" | "beardChin" | "beardMous" | "beardDensity" | "beardLine" | "beardStrap" | "beardSoul" | "beardLen" | "mouthW" | "lipUp" | "lipLow">;

/** The beard as a shell, or null: stubble and a bare face have none. */
export function beardCut(f: BeardWords, head: ToonHead, join = 1): Cut | null {
  if (f.beardLen < 0.3 || f.beardDensity < 0.5) return null;
  const cheeks = f.beardCheek > 0.4, chin = f.beardChin > 0.4, mous = f.beardMous > 0.4;
  if (!cheeks && !chin && !mous) return null;
  // the three suit heads have a long chin (their file's own beard modelled in): less on top of it
  const k = head === "m1" || head === "m2" || head === "m3" ? 0.62 : 1;
  const L = f.beardLen;
  return {
    cheeks, chin, mous, line: f.beardLine, strap: f.beardStrap, soul: f.beardSoul,
    thick: at(L, [0.002, 0.0026, 0.0036, 0.0075, 0.009, 0.014]), chinThick: at(L, [0.003, 0.004, 0.0055, 0.011, 0.013, 0.02]) * (0.4 + 0.6 * k),
    mousThick: at(L, [0.0022, 0.0028, 0.0034, 0.0046, 0.005, 0.0075]), drop: at(L, [0, 0, 0.001, 0.007, 0.009, 0.034]) * k,
    under: at(L, [0.012, 0.013, 0.014, 0.018, 0.019, 0.022]), wide: cheeks ? at(L, [0, 0.0015, 0.0022, 0.0045, 0.0055, 0.012]) * (k < 1 ? 1.5 : 1) : 0, join, fade: f.beardStyle === "faded",
  };
}

// ── The surface: his own skin, cut in upright slices ──────────────────────

/** A point on the skin: four of the mesh's own points and how much of each. */
interface Spot { i: [number, number, number, number]; w: [number, number, number, number] }
type Cross = readonly [number, number, number];           // a mesh edge (its two points) and where along it
interface Slice { rho: number[]; y: number[]; s: number[]; link: { a: Cross; b: Cross }[] }

/** The outline of the head in one upright plane through the axis, from above the eyes' height down to the neck. */
function slicer(rest: ArrayLike<number>, index: ArrayLike<number>, cx: number, zA: number, mouthY: number, top: number, bottom: number) {
  const X = (i: number) => rest[i * 3], Y = (i: number) => rest[i * 3 + 1], Z = (i: number) => rest[i * 3 + 2];
  const tris: number[] = [];
  const weld = new Map<number, number>(), byPlace = new Map<string, number>();
  const w = (i: number) => {
    let v = weld.get(i);
    if (v === undefined) { const k = `${Math.round(X(i) * 2e4)},${Math.round(Y(i) * 2e4)},${Math.round(Z(i) * 2e4)}`; v = byPlace.get(k); if (v === undefined) { v = i; byPlace.set(k, i); } weld.set(i, v); }
    return v;
  };
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t], b = index[t + 1], c = index[t + 2];
    const lo = Math.min(Y(a), Y(b), Y(c)), hi = Math.max(Y(a), Y(b), Y(c));
    if (hi < bottom || lo > top || Math.max(Z(a), Z(b), Z(c)) < zA - 0.02 || Math.abs(X(a) - cx) > 0.2) continue;
    tris.push(a, b, c);
  }
  return (theta: number): Slice | null => {
    const sn = Math.sin(theta), cs = Math.cos(theta);
    const side = (i: number) => (X(i) - cx) * cs - (Z(i) - zA) * sn;
    const pt = new Map<string, [number, number]>();
    const next = new Map<string, { to: string; a: Cross; b: Cross }[]>();
    for (let t = 0; t < tris.length; t += 3) {
      const v = [tris[t], tris[t + 1], tris[t + 2]];
      const sd = [side(v[0]), side(v[1]), side(v[2])];
      if ((sd[0] < 0) === (sd[1] < 0) && (sd[1] < 0) === (sd[2] < 0)) continue;
      const got: { k: string; c: Cross }[] = [];
      for (let e = 0; e < 3; e++) {
        const p = v[e], q = v[(e + 1) % 3], sp = sd[e], sq = sd[(e + 1) % 3];
        if ((sp < 0) === (sq < 0)) continue;
        const f = sp / (sp - sq);
        const x = X(p) + (X(q) - X(p)) * f - cx, y = Y(p) + (Y(q) - Y(p)) * f, z = Z(p) + (Z(q) - Z(p)) * f - zA;
        const rho = x * sn + z * cs;
        if (rho <= 0) continue;
        const a = w(p), b = w(q), k = a < b ? `${a}_${b}` : `${b}_${a}`;
        if (a === b) continue;
        pt.set(k, [rho, y]);
        got.push({ k, c: [p, q, f] });
      }
      if (got.length !== 2 || got[0].k === got[1].k) continue;
      const put = (from: typeof got[0], to: typeof got[0]) => { const l = next.get(from.k); const o = { to: to.k, a: from.c, b: to.c }; if (l) l.push(o); else next.set(from.k, [o]); };
      put(got[0], got[1]); put(got[1], got[0]);
    }
    // where the outline passes the mouth's height, furthest out
    let start: { from: string; o: { to: string; a: Cross; b: Cross } } | null = null, far = 0;
    next.forEach((l, from) => { const P = pt.get(from)!; if (P[1] < mouthY) return; for (const o of l) { const Q = pt.get(o.to)!; if (Q[1] < mouthY && Math.max(P[0], Q[0]) > far) { far = Math.max(P[0], Q[0]); start = { from, o }; } } });
    if (!start) return null;
    const S = start as { from: string; o: { to: string; a: Cross; b: Cross } };
    const walk = (a: string, b: string, stop: (y: number) => boolean) => {
      const out: { k: string; a: Cross; b: Cross }[] = [];
      let prev = a, cur = b;
      for (let n = 0; n < 90; n++) {
        const o = (next.get(cur) ?? []).find((q) => q.to !== prev);
        if (!o) break;
        out.push({ k: o.to, a: o.a, b: o.b });
        prev = cur; cur = o.to;
        if (stop(pt.get(cur)![1])) break;
      }
      return out;
    };
    const down = walk(S.from, S.o.to, (y) => y < bottom), up = walk(S.o.to, S.from, (y) => y > top);
    const keys = [...up.map((u) => u.k).reverse(), S.from, S.o.to, ...down.map((d) => d.k)];
    const link = [...up.map((u) => ({ a: u.b, b: u.a })).reverse(), { a: S.o.a, b: S.o.b }, ...down.map((d) => ({ a: d.a, b: d.b }))];
    const rho = keys.map((k) => pt.get(k)![0]), y = keys.map((k) => pt.get(k)![1]);
    const s = [0];
    for (let n = 1; n < keys.length; n++) s.push(s[n - 1] + Math.hypot(rho[n] - rho[n - 1], y[n] - y[n - 1]));
    const n0 = up.length, z0 = s[n0] + (s[n0 + 1] - s[n0]) * Math.min(1, Math.max(0, (y[n0] - mouthY) / Math.max(1e-6, y[n0] - y[n0 + 1])));
    return { rho, y, s: s.map((v) => v - z0), link };
  };
}
const seg = (P: Slice, s: number) => { let k = 0; while (k < P.s.length - 2 && P.s[k + 1] < s) k++; const d = P.s[k + 1] - P.s[k]; return { k, f: d > 1e-9 ? Math.min(1, Math.max(0, (s - P.s[k]) / d)) : 0 }; };
const yAt = (P: Slice, s: number) => { const { k, f } = seg(P, s); return P.y[k] + (P.y[k + 1] - P.y[k]) * f; };
/** The first place the outline reaches height y: upwards from the mouth for a height above it, else downwards. */
function sAtY(P: Slice, y: number): number {
  const m = P.s.findIndex((v) => v > 0);
  if (m < 1) return 0;
  if (y >= yAt(P, 0)) { for (let k = m - 1; k >= 0; k--) if (P.y[k] >= y) { const a = k, b = k + 1; const f = (P.y[a] - y) / Math.max(1e-9, P.y[a] - P.y[b]); return P.s[a] + (P.s[b] - P.s[a]) * Math.min(1, Math.max(0, f)); } return P.s[0]; }
  for (let k = m; k < P.y.length; k++) if (P.y[k] <= y) { const f = (P.y[k - 1] - y) / Math.max(1e-9, P.y[k - 1] - P.y[k]); return P.s[k - 1] + (P.s[k] - P.s[k - 1]) * Math.min(1, Math.max(0, f)); }
  return P.s[P.s.length - 1];
}
function spotAt(P: Slice, s: number): Spot {
  const { k, f } = seg(P, s);
  const { a, b } = P.link[k];
  return { i: [a[0], a[1], b[0], b[1]], w: [(1 - f) * (1 - a[2]), (1 - f) * a[2], f * (1 - b[2]), f * b[2]] };
}

// ── The patch ─────────────────────────────────────────────────────────────

interface Vert { spot: Spot; /** metres inside the patch's own rim */ d: number; /** the same for the paint (a rim that joins the hair is no edge) */ dp: number; /** how solid the hair is */ cover: number; /** push off the skin, along the skin's own normal; and in bind space */ push: number; down: number; fwd: number; out: number; row: number; col: number }
interface Sheet { rows: number; cols: number; v: Vert[]; skip?: (r: number, c: number) => boolean }

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The patch reaches this far past the painted edge of the hair. */
const RIM = 0.003;
/** How far the skin between two places on a slice stands out past the straight line between them. */
function bulge(P: Slice, s0: number, s1: number): number {
  const at_ = (s: number) => { const { k, f } = seg(P, s); return [P.rho[k] + (P.rho[k + 1] - P.rho[k]) * f, P.y[k] + (P.y[k + 1] - P.y[k]) * f]; };
  const A = at_(s0), B = at_(s1), ux = B[0] - A[0], uy = B[1] - A[1], L = Math.hypot(ux, uy) || 1;
  let m = 0;
  // (outwards: going down the outline, away from the head's middle is to the left of the way we go)
  for (let q = 1; q < 6; q++) { const C = at_(s0 + ((s1 - s0) * q) / 6); m = Math.max(m, ((C[1] - A[1]) * ux - (C[0] - A[0]) * uy) / L); }
  return m;
}

/** The cheek line (the hair's upper edge) at w: from the mouth's corner up to the sideburn. The shader's stubble uses the same line. */
export function cheekLine(w: number, mouthY: number, eyeY: number, line: number, strap: number): number {
  const yC = mix(mouthY + 0.002, mouthY + 0.026, line) - 0.016 * strap;
  const rise = Math.pow(smooth(0.28, 0.9, w), 1.7);
  return mix(yC, eyeY + 0.002, rise) - 0.006 * Math.sin(Math.PI * smooth(0.22, 0.84, w)) - 0.012 * strap * Math.sin(Math.PI * smooth(0.18, 0.84, w));
}

const LAID = new Map<string, Sheet[]>();

/** The patch for one head file and one beard (worked out once, then kept: the same men come back scene after scene). */
function layPatch(key: string, rest: ArrayLike<number>, index: ArrayLike<number>, lm: ToonFaceLandmarks, fit: { ear: number; chin: number }, c: Cut, mouthW: number, lipUp: number, lipLow: number, mouthY: number): Sheet[] {
  const had = LAID.get(key);
  if (had) return had;
  const eyeY = (lm.eyes[0][1] + lm.eyes[1][1]) / 2, cx = (lm.eyes[0][0] + lm.eyes[1][0]) / 2;
  const zA = fit.ear - BEARD_AXIS;
  const slice = slicer(rest, index, cx, zA, mouthY, eyeY + 0.03, fit.chin - 0.05);
  const front = lm.mouth[3] - zA;
  const turnAt = (x: number) => Math.atan2(Math.abs(x), front - 13 * x * x);
  const memo = new Map<number, Slice | null>();
  const cut = (th: number) => { const k = Math.round(th * 1e5); let P = memo.get(k); if (P === undefined) { P = slice(th); memo.set(k, P); } return P; };
  const lipK = (x: number) => Math.sqrt(Math.max(0, 1 - (x / mouthW) * (x / mouthW)));
  const pointOf = (sp: Spot, out: number[] = [0, 0, 0]) => { for (let a = 0; a < 3; a++) out[a] = sp.i.reduce((q, i, n) => q + rest[i * 3 + a] * sp.w[n], 0); return out; };
  const toEdge = (p: number[], edge: number[][]) => {
    let best = Infinity;
    for (let k = 1; k < edge.length; k++) {
      const A = edge[k - 1], B = edge[k], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
      const L = ux * ux + uy * uy + uz * uz;
      const t = L > 1e-12 ? Math.min(1, Math.max(0, ((p[0] - A[0]) * ux + (p[1] - A[1]) * uy + (p[2] - A[2]) * uz) / L)) : 0;
      best = Math.min(best, Math.hypot(p[0] - A[0] - ux * t, p[1] - A[1] - uy * t, p[2] - A[2] - uz * t));
    }
    return best;
  };
  const sheets: Sheet[] = [];

  // ── the jaw and chin (and the cheeks): from the cheek line, round the mouth's corner, under the lower lip, down under the jaw ──
  if (c.cheeks || c.chin) {
    const xs = [0, 0.22, 0.44, 0.66, 0.86, 1].map((k) => k * mouthW).concat([mouthW + 0.0045, mouthW + 0.0105]);
    const fr = xs.map(turnAt);
    const last = fr[fr.length - 1];
    let pos: number[];
    if (c.cheeks) {
      pos = fr.slice();
      const to = 0.86 * BEARD_TURN, n = 9;
      for (let k = 1; k <= n; k++) pos.push(last + ((to - last) * k) / n);
      pos.push(0.915 * BEARD_TURN, 0.96 * BEARD_TURN, BEARD_TURN);
    } else pos = fr.concat([turnAt(mouthW + 0.0165), turnAt(mouthW + 0.0225)]);
    const thetas = [...pos.slice(1).reverse().map((t) => -t), ...pos];
    const P = thetas.map(cut);
    if (P.every(Boolean)) {
      const S = P as Slice[], half = pos.length - 1;
      const wOf = (k: number) => Math.abs(thetas[k]) / BEARD_TURN;
      // the lower edge, slice by slice: under the chin; along the jaw to the ear; never down the neck. Then evened out
      const low = S.map((s, k) => {
        const w = wOf(k);
        const yJaw = mix(fit.chin + 0.002, mouthY + 0.012, smooth(0.374, 0.9, w)) - 0.018;
        let neck = Infinity;
        for (let n = 0; n < s.y.length; n++) if (s.s[n] > 0 && s.y[n] > fit.chin - 0.035) neck = Math.min(neck, s.rho[n]);
        let lim = s.s[s.s.length - 1], tip = -1;
        for (let n = 1; n < s.y.length; n++) {
          if (s.s[n] <= 0.004) continue;
          const dr = s.rho[n] - s.rho[n - 1], dy = s.y[n] - s.y[n - 1];
          if (tip < 0 && s.y[n] < yJaw + 0.034 && -dr > 0.9 * Math.abs(dy) && s.s[n] - s.s[n - 1] > 0.002) tip = s.s[n - 1];
          if (s.y[n] < yJaw) { lim = Math.min(lim, sAtY(s, yJaw)); break; }
          if (s.rho[n] < neck + 0.006 && dr <= 0) { lim = Math.min(lim, s.s[n]); break; }
        }
        if (tip > 0 && w < 0.5) lim = Math.min(lim, tip + c.under);
        return { lim, tip };
      });
      let lims = low.map((l, k) => (l.lim + low[low.length - 1 - k].lim) / 2);
      for (let pass = 0; pass < 4; pass++) lims = lims.map((v, k) => (k === 0 || k === lims.length - 1 ? v : 0.25 * lims[k - 1] + 0.5 * v + 0.25 * lims[k + 1]));
      // the upper edge
      const tops = S.map((s, k) => {
        const w = wOf(k), n = Math.abs(k - half), x = n < xs.length ? xs[n] : 1;
        const ku = lipK(Math.min(x, mouthW));
        const under = mouthY - lipLow * Math.pow(ku, 0.85) - (1 - c.soul) * 0.0065 * ku * ku + RIM * mix(-0.2, 1, c.soul);
        const line = c.cheeks ? cheekLine(w, mouthY, eyeY, c.line, c.strap) + RIM : mouthY + 0.004;
        const y = c.strap > 0.5 ? Math.min(line, mix(fit.chin + 0.022, line, smooth(0.1, 0.4, w))) : mix(under, line, smooth(mouthW - 0.001, mouthW + 0.008, x));
        return Math.min(sAtY(s, y), lims[k] - 0.014);
      });
      const offs = [0, 0.002, 0.005, 0.0095], rows = offs.length * 2 + 3;
      const sOf = (k: number, r: number) => {
        const S0 = tops[k], L = lims[k] - S0, q = Math.min(1, L / 0.036);
        if (r < 4) return S0 + offs[r] * q;
        if (r >= rows - 4) return lims[k] - offs[rows - 1 - r] * q;
        return mix(S0 + offs[3] * q, lims[k] - offs[3] * q, (r - 3) / 4);
      };
      const v: Vert[] = [], pts: number[][] = [];
      for (let k = 0; k < S.length; k++) for (let r = 0; r < rows; r++) { const spot = spotAt(S[k], sOf(k, r)); v.push({ spot, d: 0, dp: 0, cover: 1, push: 0, down: 0, fwd: 0, out: 0, row: r, col: k }); pts.push(pointOf(spot)); }
      const P3 = (k: number, r: number) => pts[k * rows + r];
      const topE = S.map((_, k) => P3(k, 0)), botE = S.map((_, k) => P3(k, rows - 1));
      const sideE = [0, S.length - 1].map((k) => Array.from({ length: rows }, (_, r) => P3(k, r)));
      // (a rim that runs up into his hair is no edge: the hair goes on)
      const hairy = (k: number) => c.join > 0.5 && c.cheeks && wOf(k) > 0.84;
      const openTop = [topE.filter((_, k) => k <= half && !hairy(k)), topE.filter((_, k) => k >= half && !hairy(k))];
      for (let k = 0; k < S.length; k++) for (let r = 0; r < rows; r++) {
        const o = v[k * rows + r], p = pts[k * rows + r], w = wOf(k), x = Math.abs(p[0] - cx);
        let dTop = toEdge(p, topE), dSide = c.cheeks ? Math.min(toEdge(p, sideE[0]), toEdge(p, sideE[1])) : Infinity;
        const dBot = toEdge(p, botE);
        let dTopP = Math.min(toEdge(p, openTop[0]), toEdge(p, openTop[1]));
        if (!c.cheeks) {
          // a goatee: narrower down to the chin, round its corners
          const tG = Math.min(1, Math.max(0, (p[1] - fit.chin) / Math.max(0.01, mouthY - fit.chin)));
          const wG = (mouthW + 0.0085) * (1 - 0.4 * Math.pow(1 - tG, 1.6));
          dSide = wG + RIM - x; dTop = Math.min(dTop, Infinity); dTopP = dTop;
        }
        o.d = Math.min(dTop, dBot, dSide);
        o.dp = Math.min(dTopP, dBot, dSide);
        // how far it stands off: rising from the rim, more on the chin
        const chinK = Math.exp(-((x / 0.03) ** 2)) * smooth(mouthY - 0.012, mouthY - 0.034, p[1]);
        const jawK = 0.75 + 0.25 * smooth(0.2, 0.7, r / (rows - 1));
        // (the sideburn is close-cut hair: it thins up to where it meets the haircut)
        const burn = 1 - 0.45 * smooth(0.62, 0.95, w) * smooth(mouthY + 0.03, eyeY - 0.01, p[1]);
        const H = mix(c.thick * jawK * burn, c.chinThick, chinK);
        const e = Math.min(1, Math.max(0, (o.d - 0.0014) / (0.004 + H * 0.55)));
        const over = o.d <= 0.0004 ? 0 : Math.max(r > 0 ? bulge(S[k], sOf(k, r - 1), sOf(k, r)) : 0, r < rows - 1 ? bulge(S[k], sOf(k, r), sOf(k, r + 1)) : 0);
        o.push = o.d <= 0.0004 ? -0.0007 : 0.0003 + over + H * (1 - (1 - e) * (1 - e));
        // the chin's own hang: most at the chin's tip, none at the rim under it
        const tip = low[k].tip > 0 ? low[k].tip : lims[k] - c.under;
        const sHere = sOf(k, r);
        const hang = sHere <= tip ? smooth(tops[k] + 0.006, tip, sHere) : 1 - smooth(tip + 0.002, lims[k], sHere) * 0.9;
        const wide = Math.exp(-((x / 0.036) ** 4));
        o.down = c.drop * hang * wide * e; o.fwd = c.drop * 0.22 * hang * wide * e;
        o.out = c.wide * Math.exp(-(((x - 0.031) / 0.017) ** 2)) * smooth(mouthY - 0.006, mouthY - 0.04, p[1]) * e * Math.sign(p[0] - cx);
        o.cover = c.fade ? mix(1, 0.3, smooth(0.62, 0.9, w) * smooth(mouthY + 0.012, eyeY - 0.03, p[1])) : 1;
      }
      const skip = c.cheeks ? undefined : (r: number, k: number) => [v[k * rows + r], v[k * rows + r + 1], v[(k + 1) * rows + r], v[(k + 1) * rows + r + 1]].every((q) => q.d < -0.001);
      sheets.push({ rows, cols: S.length, v, skip });
    }
  }

  // ── the moustache: two lobes that follow the upper lip, low in the groove under the nose, drooping to the beard ──
  if (c.mous) {
    const joinA = c.cheeks || c.chin;
    const end = mouthW + (joinA ? 0.0095 : 0.0065);
    const xs = [0, 0.0028, 0.0065, 0.011, 0.016, 0.0215, 0.027].filter((x) => x < mouthW - 0.002).concat([mouthW, (mouthW + end) / 2, end]);
    const pos = xs.map(turnAt), thetas = [...pos.slice(1).reverse().map((t) => -t), ...pos];
    const P = thetas.map(cut);
    if (P.every(Boolean)) {
      const S = P as Slice[], half = pos.length - 1, rows = 6;
      // (it grows down over the upper lip: the shader draws that lip thinner in a beard, by as much)
      const lipTop = (x: number) => mouthY + lipUp * 0.55 * Math.pow(lipK(x), 0.7) * (1 - 0.22 * Math.exp(-((x / mouthW) ** 2) / 0.03));
      // the nose's underside, slice by slice: where the outline above the lip turns forward
      const nose = S.map((s) => { const m = s.s.findIndex((q) => q > 0); for (let n = m - 1; n > 0; n--) { const dr = s.rho[n - 1] - s.rho[n], dy = s.y[n - 1] - s.y[n]; if (s.y[n] > mouthY + 0.006 && dr > 0.7 * Math.abs(dy) && Math.hypot(dr, dy) > 0.002) return s.y[n]; } return Infinity; });
      const room = Math.min(...nose.slice(half - 2, half + 3), mouthY + 0.03) - lipTop(0.006);
      const tall = Math.min(0.0125, Math.max(0.005, room - 0.002)) * (0.86 + 0.14 * smooth(0.4, 1, c.mousThick / 0.005));
      // [across, above the lip line] of the hair's upper edge
      const curve: [number, number][] = [[0, 0.42], [0.003, 0.5], [0.0095, 1], [0.017, 0.95], [0.025, 0.7]];
      const topY = (x: number) => {
        for (let k = 1; k < curve.length; k++) if (x <= curve[k][0]) { const t = smooth(0, 1, (x - curve[k - 1][0]) / (curve[k][0] - curve[k - 1][0])); return mix(lipTop(curve[k - 1][0]) + tall * curve[k - 1][1], lipTop(curve[k][0]) + tall * curve[k][1], t); }
        const x0 = curve[curve.length - 1][0], y0 = lipTop(x0) + tall * 0.7;
        return mix(y0, mouthY + (joinA ? 0.0005 : -0.001), smooth(x0, end, x) * 0.8 + 0.2 * Math.min(1, (x - x0) / (end - x0)));
      };
      const xOf = (k: number) => xs[Math.abs(k - half)];
      const short: number[] = [];
      const ends = S.map((s, k) => {
        const x = xOf(k);
        const yT = Math.min(topY(x) + RIM, nose[k] + 0.0006);
        short.push(topY(x) + RIM - yT);
        const yB = x < mouthW * 0.72 ? lipTop(x) - RIM : mix(lipTop(mouthW * 0.72) - RIM, mouthY - (joinA ? 0.013 : 0.007), smooth(mouthW * 0.72, end, x));
        const a = sAtY(s, yT);
        return [a, Math.max(a + 0.005, sAtY(s, yB))] as const;
      });
      const fr = [0, 0.14, 0.36, 0.62, 0.86, 1];
      const v: Vert[] = [], pts: number[][] = [];
      for (let k = 0; k < S.length; k++) for (let r = 0; r < rows; r++) { const spot = spotAt(S[k], mix(ends[k][0], ends[k][1], fr[r])); v.push({ spot, d: 0, dp: 0, cover: 1, push: 0, down: 0, fwd: 0, out: 0, row: r, col: k }); pts.push(pointOf(spot)); }
      const rim: number[][] = [], topRim = S.map((_, k) => pts[k * rows]);
      for (let r = 1; r < rows; r++) rim.push(pts[(S.length - 1) * rows + r]);
      for (let k = S.length - 2; k >= 0; k--) rim.push(pts[k * rows + rows - 1]);
      for (let r = rows - 2; r >= 0; r--) rim.push(pts[r]);
      rim.unshift(topRim[S.length - 1]);
      const jaw = sheets[0];
      for (let n = 0; n < v.length; n++) {
        const o = v[n], p = pts[n], x = Math.abs(p[0] - cx);
        const dTop = toEdge(p, topRim), dRest = toEdge(p, rim);
        o.d = Math.min(dTop, dRest);
        const lobe = mix(0.5, 1, smooth(0.001, 0.009, x)) * mix(1, 0.62, smooth(mouthW * 0.75, end, x));
        const e = Math.min(1, Math.max(0, (o.d - 0.0012) / 0.0036));
        o.push = o.d <= 0.0004 ? -0.0007 : 0.0003 + c.mousThick * lobe * (1 - (1 - e) * (1 - e));
        o.down = 0.0012 * e * lobe;
        o.dp = Math.min(dTop + short[o.col], dRest);
      }
      if (jaw) {
        const J = jaw.v.map((q) => pointOf(q.spot)), own = jaw.v.map((q) => q.dp), lip = v.map((q) => q.dp);
        const lift = (p: number[], at_: number[][], d: number[]) => { let near = Infinity, best = 0; for (let n = 0; n < at_.length; n++) { const dd = (at_[n][0] - p[0]) ** 2 + (at_[n][1] - p[1]) ** 2 + (at_[n][2] - p[2]) ** 2; if (dd < near) { near = dd; best = d[n]; } } return near < 0.0065 ** 2 ? best : 0; };
        v.forEach((q, n) => { q.dp = Math.max(q.dp, lift(pts[n], J, own)); });
        jaw.v.forEach((q, n) => { if (Math.abs(J[n][0] - cx) < end + 0.012 && J[n][1] > mouthY - 0.03) q.dp = Math.max(q.dp, lift(J[n], pts, lip)); });
      }
      sheets.push({ rows, cols: S.length, v });
    }
  }
  LAID.set(key, sheets);
  if (LAID.size > 40) LAID.delete(LAID.keys().next().value as string);
  return sheets;
}

// ── Sewn on ───────────────────────────────────────────────────────────────

interface Sewn { words: BeardWords; exactMouth: number; mouthDy: number }
type Bearded = Person3D & { beardOn?: Sewn | null };

/** A longer list with the patch's values after the body's own (the same kind of numbers as the file's). */
function grow(T: Three, a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, n0: number, vals: Float32Array): THREE.BufferAttribute {
  const size = a.itemSize, m = vals.length / size;
  const Kind = (a.array as Float32Array).constructor as { new(n: number): Float32Array };
  const out = new T.BufferAttribute(new Kind((n0 + m) * size), size, a.normalized);
  const src = a.array as Float32Array;
  if (!(a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) (out.array as Float32Array).set(src.subarray(0, n0 * size));
  else for (let i = 0; i < n0; i++) for (let k = 0; k < size; k++) out.setComponent(i, k, a.getComponent(i, k));
  for (let i = 0; i < m; i++) for (let k = 0; k < size; k++) out.setComponent(n0 + i, k, vals[i * size + k]);
  return out;
}

/** The body's own mesh without a patch sewn on before (its first points and triangles). */
interface Cutoff { points: number; tris: number }

/**
 * Sew this man's beard on (or take it off: stubble, a clean face). Returns true when a beard is worn as a shell.
 * `mouth`: half the drawn mouth's width and the lips' heights on this head, in metres (faceIdApply.ts has them).
 */
export function wearBeard(T: Three, p: Person3D, f: BeardWords & { mouthDy?: number }, mouth: { w: number; up: number; low: number }): boolean {
  const head = p.toonHead, fit = head ? BEARD_FIT[head] : undefined;
  const file = p.meta.file ?? "";
  const lm = TOON_FACE_FILE_LANDMARKS[file] ?? (head ? TOON_FACE_LANDMARKS[head] : undefined);
  const scalp = ((p.u as Record<string, { value: { x: number } }>).uHairCut?.value.x ?? 0);
  const c = fit && lm && head && !/^toon-[wk]\d/.test(file) ? beardCut(f, head, scalp > 0.75 ? 0 : 1) : null;
  (p as Bearded).beardOn = c ? { words: { ...f, mouthW: mouth.w, lipUp: mouth.up, lipLow: mouth.low }, exactMouth: mouth.w, mouthDy: f.mouthDy ?? 0 } : null;
  const geo0 = p.body.geometry;
  const off = (geo0.userData as { beard?: Cutoff }).beard;
  if (!c || !fit || !lm) {
    bareFace(T, p);
    return false;
  }
  const n0 = off?.points ?? geo0.getAttribute("position").count;
  const idx0 = geo0.index!, t0 = off?.tris ?? idx0.count;
  const restA = geo0.getAttribute("aRest") as THREE.BufferAttribute | undefined;
  const posA = geo0.getAttribute("position") as THREE.BufferAttribute, norA = geo0.getAttribute("normal") as THREE.BufferAttribute;
  const rest = new Float32Array(n0 * 3);
  { const src = restA ?? posA; for (let i = 0; i < n0; i++) { rest[i * 3] = src.getX(i); rest[i * 3 + 1] = src.getY(i); rest[i * 3 + 2] = src.getZ(i); } }
  const index = new Uint32Array(t0); for (let i = 0; i < t0; i++) index[i] = idx0.getX(i);
  const mouthY = lm.mouth[1] + (f.mouthDy ?? 0), mw = Math.min(mouth.w, ((lm.eyes[1][0] - lm.eyes[0][0]) / 2) * 0.9);
  const q = (v: number) => Math.round(v * 1e4);
  // (the triangles are part of the key: a body under modelled clothes has lost some, and its points are other points)
  const key = [file || head, n0, t0, f.beardStyle, q(f.beardLen), q(f.beardLine), q(mw), q(mouth.up), q(mouth.low), q(f.mouthDy ?? 0), c.join].join("|");
  const sheets = layPatch(key, rest, index, lm, fit, c, mw, mouth.up, mouth.low, mouthY);
  const m = sheets.reduce((s, h) => s + h.v.length, 0);
  if (!m) return false;

  // where each point goes: his skin (as his own face is moulded), pushed off it
  const P = new Float32Array(m * 3), N = new Float32Array(m * 3), R = new Float32Array(m * 3), B = new Float32Array(m * 2);
  const tris: number[] = [];
  const blend = (a: { getComponent(i: number, k: number): number }, sp: Spot, k: number) => sp.i.reduce((s, i, n) => s + a.getComponent(i, k) * sp.w[n], 0);
  const skinN = new Float32Array(m * 3);
  let o = 0;
  for (const h of sheets) {
    const base = o;
    for (const v of h.v) {
      let nx = blend(norA, v.spot, 0), ny = blend(norA, v.spot, 1), nz = blend(norA, v.spot, 2);
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      skinN.set([nx, ny, nz], o * 3);
      P[o * 3] = blend(posA, v.spot, 0) + nx * v.push + v.out; P[o * 3 + 1] = blend(posA, v.spot, 1) + ny * v.push - v.down; P[o * 3 + 2] = blend(posA, v.spot, 2) + nz * v.push + v.fwd;
      for (let k = 0; k < 3; k++) R[o * 3 + k] = v.spot.i.reduce((s, i, n) => s + rest[i * 3 + k] * v.spot.w[n], 0);
      B[o * 2] = 100 + v.dp * 1000; B[o * 2 + 1] = v.cover;
      o++;
    }
    const at_ = (r: number, k: number) => base + k * h.rows + r;
    for (let k = 0; k < h.cols - 1; k++) for (let r = 0; r < h.rows - 1; r++) {
      if (h.skip?.(r, k)) continue;
      const a = at_(r, k), b = at_(r + 1, k), d = at_(r, k + 1), e = at_(r + 1, k + 1);
      // (columns run from his right to his left, rows down: outwards is this way round; the shorter diagonal)
      const D = (i: number, j: number) => (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2;
      if (D(a, e) <= D(b, d)) tris.push(a, b, e, a, e, d); else tris.push(a, b, d, b, e, d);
    }
  }
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, d] = [tris[t], tris[t + 1], tris[t + 2]];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[d * 3] - P[a * 3], vy = P[d * 3 + 1] - P[a * 3 + 1], vz = P[d * 3 + 2] - P[a * 3 + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, d]) { N[i * 3] += x; N[i * 3 + 1] += y; N[i * 3 + 2] += z; }
  }
  for (let i = 0; i < m; i++) {
    const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
    // at the rim the skin's own way of facing, so the light runs on across it
    const k = smooth(100.5, 103.5, B[i * 2]);
    const x = mix(skinN[i * 3], N[i * 3] / l, k), y = mix(skinN[i * 3 + 1], N[i * 3 + 1] / l, k), z = mix(skinN[i * 3 + 2], N[i * 3 + 2] / l, k), l2 = Math.hypot(x, y, z) || 1;
    N[i * 3] = x / l2; N[i * 3 + 1] = y / l2; N[i * 3 + 2] = z / l2;
  }

  const geo = new T.BufferGeometry();
  const spots = sheets.flatMap((h) => h.v.map((v) => v.spot));
  for (const [name, a] of Object.entries(geo0.attributes) as [string, THREE.BufferAttribute][]) {
    if (name === "aBeard") continue;
    let vals: Float32Array;
    if (name === "position") vals = P; else if (name === "normal") vals = N; else if (name === "aRest") vals = R;
    else if (name === "skinIndex") continue;
    else if (name === "skinWeight") {
      const si = geo0.getAttribute("skinIndex") as THREE.BufferAttribute;
      vals = new Float32Array(m * 4); const ids = new Float32Array(m * 4);
      spots.forEach((sp, i) => {
        const w = new Map<number, number>();
        sp.i.forEach((v, n) => { for (let k = 0; k < 4; k++) { const x = a.getComponent(v, k) * sp.w[n]; if (x > 0) w.set(si.getComponent(v, k), (w.get(si.getComponent(v, k)) ?? 0) + x); } });
        const top = Array.from(w.entries()).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((s, x) => s + x[1], 0) || 1;
        top.forEach(([b, x], k) => { ids[i * 4 + k] = b; vals[i * 4 + k] = x / sum; });
      });
      geo.setAttribute("skinIndex", grow(T, si, n0, ids));
    } else { vals = new Float32Array(m * a.itemSize); spots.forEach((sp, i) => { for (let k = 0; k < a.itemSize; k++) vals[i * a.itemSize + k] = blend(a, sp, k); }); }
    geo.setAttribute(name, grow(T, a, n0, vals));
  }
  if (!restA) { const r = new Float32Array((n0 + m) * 3); r.set(rest); r.set(R, n0 * 3); geo.setAttribute("aRest", new T.BufferAttribute(r, 3)); }
  const b2 = new Float32Array((n0 + m) * 2); b2.set(B, n0 * 2);
  geo.setAttribute("aBeard", new T.BufferAttribute(b2, 2));
  const all = n0 + m > 65535 ? new Uint32Array(t0 + tris.length) : new Uint16Array(t0 + tris.length);
  all.set(index); tris.forEach((v, k) => { all[t0 + k] = v + n0; });
  geo.setIndex(new T.BufferAttribute(all, 1));
  geo.userData = { ...geo0.userData, beard: { points: n0, tris: t0 } satisfies Cutoff };
  // a face that already moves (the barber, with a place open): the patch takes the mouth's shapes too
  const mp = geo0.morphAttributes.position, mn = geo0.morphAttributes.normal;
  if (mp?.length) {
    const L = { eyes: [[lm.iris[0][0], lm.iris[0][1]], [lm.iris[1][0], lm.iris[1][1]]] as [[number, number], [number, number]], eyeZ: lm.eyeZ, browY: lm.browY, mouthY: lm.mouth[1], mouthZ: lm.mouth[3], mouthW: lm.mouth[2], nose: lm.nose, chinY: lm.chinY };
    const tmp = new Float32Array(mp.length * 3), D = mp.map(() => new Float32Array(m * 3));
    for (let i = 0; i < m; i++) { faceShapeDeltas(L, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], tmp); for (let s = 0; s < mp.length; s++) D[s].set(tmp.subarray(s * 3, s * 3 + 3), i * 3); }
    geo.morphAttributes.position = mp.map((a, s) => grow(T, a as THREE.BufferAttribute, n0, D[s]));
    if (mn?.length) geo.morphAttributes.normal = mn.map((a) => grow(T, a as THREE.BufferAttribute, n0, new Float32Array(m * 3)));
    geo.morphTargetsRelative = geo0.morphTargetsRelative;
  }
  geo.boundingSphere = geo0.boundingSphere?.clone() ?? null;
  p.body.geometry = geo; p.outline.geometry = geo;
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (!mat.defines || mat.defines.TOON_BEARD === undefined || mat.defines.TOON_AREST === undefined) { mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "", TOON_BEARD: "" }; mat.needsUpdate = true; }
  return true;
}

function strip(T: Three, g: THREE.BufferGeometry, off: Cutoff): THREE.BufferGeometry {
  const o = new T.BufferGeometry();
  const none = new Float32Array(0);
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) if (name !== "aBeard") o.setAttribute(name, grow(T, a, off.points, none));
  for (const k of Object.keys(g.morphAttributes) as ("position" | "normal")[]) o.morphAttributes[k] = g.morphAttributes[k]!.map((a) => grow(T, a as THREE.BufferAttribute, off.points, none));
  o.morphTargetsRelative = g.morphTargetsRelative;
  o.setIndex(new T.BufferAttribute((g.index!.array as Uint16Array).slice(0, off.tris), 1));
  o.userData = { ...g.userData, beard: undefined };
  o.boundingSphere = g.boundingSphere?.clone() ?? null;
  return o;
}

/** The body's mesh without the beard sewn on it (it stays his: keepBeard puts it back). */
export function bareFace(T: Three, p: Person3D): void {
  const off = (p.body.geometry.userData as { beard?: Cutoff }).beard;
  if (off) { const bare = strip(T, p.body.geometry, off); p.body.geometry = bare; p.outline.geometry = bare; }
}
/** His beard sewn on again, after something swapped the body's mesh for one without it (modelled clothes, a cap taken off). */
export function keepBeard(T: Three, p: Person3D): void {
  const on = (p as Bearded).beardOn;
  if (!on || (p.body.geometry.userData as { beard?: Cutoff }).beard) return;
  wearBeard(T, p, { ...on.words, mouthDy: on.mouthDy }, { w: on.exactMouth, up: on.words.lipUp, low: on.words.lipLow });
}
