/**
 * THE BUILD-UP CAMERA AIMS BETWEEN THE TWO MEN (card M46, 28 Dec 2026).
 *
 * The build-up's one smooth glide (leadIn.ts glideCamera) only looked at the
 * ball, so the man who hit the pass, or the man it was for, was off the glass
 * for more than 0.3 s in 58% of build-ups. This takes that glide and bends it,
 * while a pass travels, just far enough that both men and the ball are on the
 * glass (the 20° tilt crops the near corners, and that is allowed for):
 *   1. for every 60th of a second, where the middle of the picture may be so
 *      that all three are in it: the ball first, then the receiver, then the
 *      passer, when there is no room for all;
 *   2. the smoothest path through those limits that stays near the glide and
 *      lands exactly on the chance's own frame (no jump at the hand-over);
 *   3. wider only when the pass is too long to fit, never past PASS_WIDE_MAX_M
 *      across nor PASS_WIDE_MAX x the chance's own size.
 * Measured: scripts/fhr/pass-in-view.mts; pinned: tests/star/passCamera.mts.
 */
import { cameraTilt, canvasToScreen, screenToCanvas, tiltFor } from "./cameraTilt";
import type { Vec2, Viewport } from "./canvasEngine";

/** The widest the picture goes to hold a long pass (m across the screen): a man is never under about 14 px tall. */
export const PASS_WIDE_MAX_M = 42;
/** …and never more than this × the chance's own size (a tight one-on-one is about 14 m across). */
export const PASS_WIDE_MAX = 2;
/** The passer may slip out this long (s) before his pass arrives. */
const PASSER_GO_S = 0.1;
/** The receiver counts from this long (s) before the pass is hit, with this much slack (m) at first. */
const AHEAD_S = 0.4, AHEAD_SLACK_M = 10;
/** Room kept beside a man (m), above his feet (his body) and below them. */
const SIDE_M = 0.8, HEAD_M = 1.8, FEET_M = 0.8;
/**
 * How smooth the bend is (s), how firmly it holds the men and the ball against
 * the glide's pull, and how long before the landing they start to let go (s).
 * From firm to gentle: the first one whose speed never changes by more than MAX_KICK px/s from one
 * 60th to the next (a 366 px screen) is used, so it never jerks.
 */
const SOFTER = [[0.4, 300, 0.5], [0.45, 250, 0.6], [0.5, 200, 0.65], [0.5, 200, 0.75], [0.5, 200, 0.85], [0.5, 200, 0.95], [0.5, 180, 1.05], [0.55, 150, 1.1], [0.6, 100, 1.1], [0.7, 80, 1.1], [0.9, 60, 1.1], [1.2, 30, 1.1]]
  .map(([smoothS, hold, letGoS]) => ({ smoothS, hold, letGoS }));
const MAX_KICK = 52, GLIDE_W = 0.2, FIXED_W = 1e8;
/** A called offside: how long the picture takes to come to rest at the end (s), and how firmly. */
const REST_S = 0.7, REST_HOLD = 0.05;
/** The same for the width. */
const ZOOM = { smoothS: 0.35, hold: 100, letGoS: 0.5 };

/** Who hits a pass and who it is for (posAt keys), for each of passStart; null: a carry. */
export type PassMen = { from: string; to: string } | null;

export interface PassPlanIn {
  /** Seconds a sample, and the last sample. */
  step: number; n: number;
  chance: Viewport;
  /** The sample the camera is on the chance's frame from (null: it never lands, a called offside). */
  land: number | null;
  /** The glide: its middle and its width (m) at each sample. */
  cx: number[]; cy: number[]; w: number[];
  ballAt(t: number): Vec2;
  posAt(key: string, t: number): Vec2 | null;
  passStart: readonly number[]; passEnd: readonly number[]; passMen: readonly PassMen[];
  smooth(v: number[], sigma: number): number[];
}

interface Want { p: Vec2; ball: boolean; slack: number }

/** Solve (lam·D2'D2 + diag(w)) c = w·target: the smoothest path near its targets; `still` (per sample) also holds it from moving on to the next one. */
function smoothest(target: number[], w: number[], lam: number, still?: number[]): number[] {
  const m = target.length;
  const d0 = new Array<number>(m).fill(0), d1 = new Array<number>(m).fill(0), d2 = new Array<number>(m).fill(0);
  for (let i = 0; i < m; i++) d0[i] = w[i];
  for (let i = 0; i + 2 < m; i++) {
    d0[i] += lam; d0[i + 1] += 4 * lam; d0[i + 2] += lam;
    d1[i] -= 2 * lam; d1[i + 1] -= 2 * lam; d2[i] += lam;
  }
  if (still) for (let i = 0; i + 1 < m; i++) { d0[i] += still[i]; d0[i + 1] += still[i]; d1[i] -= still[i]; }
  // LDL' of a five-diagonal matrix.
  const D = new Array<number>(m), a = new Array<number>(m).fill(0), b = new Array<number>(m).fill(0), y = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    D[i] = d0[i] - (i > 0 ? a[i - 1] * a[i - 1] * D[i - 1] : 0) - (i > 1 ? b[i - 2] * b[i - 2] * D[i - 2] : 0);
    a[i] = i + 1 < m ? (d1[i] - (i > 0 ? a[i - 1] * b[i - 1] * D[i - 1] : 0)) / D[i] : 0;
    b[i] = i + 2 < m ? d2[i] / D[i] : 0;
    y[i] = w[i] * target[i] - (i > 0 ? a[i - 1] * y[i - 1] : 0) - (i > 1 ? b[i - 2] * y[i - 2] : 0);
  }
  const c = new Array<number>(m);
  for (let i = m - 1; i >= 0; i--) c[i] = y[i] / D[i] - (i + 1 < m ? a[i] * c[i + 1] : 0) - (i + 2 < m ? b[i] * c[i + 2] : 0);
  return c;
}

/** The glide, bent to keep the passer, the receiver and the ball in the picture. */
export function aimAtThePass(o: PassPlanIn): { cx: number[]; cy: number[]; w: number[] } {
  const { chance, n, step } = o;
  const cw = chance.x2 - chance.x1, ch = chance.y2 - chance.y1;
  const ex = (chance.x1 + chance.x2) / 2, ey = (chance.y1 + chance.y2) / 2;
  // What the glass shows of the picture: everything side-on; upright, less and less of the sides toward the bottom.
  const t = cw > ch ? null : tiltFor(cameraTilt(), 1, ch / cw);
  const top = t ? Math.max(0, screenToCanvas(t, 0.5, 0, 1, ch / cw).sy) : 0;
  const bottom = t ? Math.min(1, screenToCanvas(t, 0.5, ch / cw, 1, ch / cw).sy) : 1;
  const halfAt = (fy: number) => {
    if (!t) return 0.5;
    const k = canvasToScreen(t, 1, Math.min(bottom, Math.max(top, fy)), 1, ch / cw).X - 0.5;
    return Math.min(0.5, 0.25 / Math.max(0.1, k));
  };
  // Who must be in it at each sample: the ball always; the two men while the pass travels.
  const want: Want[][] = [];
  for (let i = 0; i <= n; i++) {
    const at = i * step, list: Want[] = [{ p: o.ballAt(at) as Vec2, ball: true, slack: 0 }];
    for (let k = 0; k < o.passMen.length; k++) {
      const m = o.passMen[k];
      if (!m || at < o.passStart[k] - AHEAD_S || at > o.passEnd[k]) continue;
      const slack = Math.max(0, (o.passStart[k] - at) / AHEAD_S) * AHEAD_SLACK_M;
      for (const key of at > o.passEnd[k] - PASSER_GO_S ? [m.to] : [m.to, m.from]) { const p = o.posAt(key, at); if (p) list.push({ p, ball: false, slack }); }
    }
    want.push(list);
  }
  const widest = Math.max(1, Math.min(PASS_WIDE_MAX, PASS_WIDE_MAX_M / Math.min(cw, ch)));
  const land = o.land === null ? null : Math.max(0, Math.min(n, o.land));
  const pad = 40; // samples held on the chance's frame past the landing, so it arrives at rest
  /** The limits for one axis at one sample, tightened man by man; a man with no room left pulls to the nearest edge. */
  const limits = (spans: [number, number][]): [number, number] => {
    let lo = -Infinity, hi = Infinity;
    for (const [a, b] of spans) {
      if (a > hi) lo = hi; else if (b < lo) hi = lo;
      else { lo = Math.max(lo, a); hi = Math.min(hi, b); }
    }
    return [lo, hi];
  };
  const bend = (glide: number[], end: number, lim: (i: number) => [number, number], { smoothS, hold: firm, letGoS } = SOFTER[0]): number[] => {
    const lam = Math.pow(smoothS / step, 4);
    const L = glide.map((_, i) => lim(i));
    const len = land === null ? n + 1 : land + pad;
    const target: number[] = [], w: number[] = [];
    for (let i = 0; i < len; i++) { const fixed = land !== null && i >= land; target.push(fixed ? end : glide[i]); w.push(fixed ? FIXED_W : GLIDE_W); }
    // A called offside lands on no chance, but its picture is the one kept: it comes to rest there.
    const still = land === null ? glide.map((_, i) => lam * REST_HOLD * Math.max(0, 1 - ((n - i) * step) / REST_S) ** 3) : undefined;
    let c = target.slice();
    for (let it = 0; it < 14; it++) {
      const tg = target.slice(), ww = w.slice();
      for (let i = 0; i < Math.min(len, land ?? n + 1); i++) {
        const [lo, hi] = L[i], e = c[i] < lo + 1e-3 ? lo : c[i] > hi - 1e-3 ? hi : null;
        if (e === null) continue;
        const hold = firm * (land === null ? 1 : Math.min(1, (land - i) * step / letGoS) ** 2);
        tg[i] = (GLIDE_W * glide[i] + hold * e) / (GLIDE_W + hold); ww[i] = GLIDE_W + hold;
      }
      c = smoothest(tg, ww, lam, still);
    }
    return glide.map((_, i) => (land !== null && i >= land ? end : c[i]));
  };
  // The width: the glide's own, wider where the men and the ball need it, by the same smoothest path.
  const own = o.w.map((w) => w / cw);
  const widen = (need: number[]) => {
    const c = bend(own, 1, (i) => [Math.min(Math.max(widest, own[i]), need[i]), Math.max(widest, own[i])], ZOOM);
    return c.map((v, i) => Math.max(own[i], v));
  };
  const z0 = widen(want.map((list) => {
    const xs = list.map((q) => q.p.x), ys = list.map((q) => q.p.y), slack = Math.max(...list.map((q) => q.slack));
    return Math.max((Math.max(...xs) - Math.min(...xs) + 2 * SIDE_M - slack) / (2 * halfAt((top + bottom) / 2) * cw),
      (Math.max(...ys) - Math.min(...ys) + HEAD_M + FEET_M - slack) / ((bottom - top) * ch));
  }));
  let cx = o.cx, cy = o.cy, z = z0;
  for (const soft of SOFTER) {
    z = z0;
    for (let round = 0; round < 3; round++) {
      cy = bend(o.cy, ey, (i) => limits(want[i].map(({ p, ball, slack }) => [p.y - (bottom - 0.5) * z[i] * ch + FEET_M - slack, p.y - (top - 0.5) * z[i] * ch - (ball ? FEET_M : HEAD_M) + slack])), soft);
      cx = bend(o.cx, ex, (i) => limits(want[i].map(({ p, slack }) => {
        const half = halfAt((p.y - cy[i]) / (z[i] * ch) + 0.5) * z[i] * cw - SIDE_M + slack;
        return [p.x - half, p.x + half];
      })), soft);
      if (round === 2) break;
      // Still not all in from where the picture really is: a little wider there.
      z = widen(want.map((list, i) => Math.max(z[i], ...list.filter((q) => !q.slack).map(({ p }) => {
        const dy = p.y - cy[i], fy = dy / (z[i] * ch) + 0.5;
        return Math.max((Math.abs(p.x - cx[i]) + SIDE_M * 0.5) / (halfAt(fy) * cw), dy > 0 ? (dy + FEET_M * 0.5) / ((bottom - 0.5) * ch) : (-dy + HEAD_M * 0.5) / ((0.5 - top) * ch));
      }))));
    }
    const k = 366 / Math.min(cw, ch) / step;
    let kick = 0;
    for (let i = 2; i <= (land ?? n); i++) kick = Math.max(kick, Math.hypot(cx[i] - 2 * cx[i - 1] + cx[i - 2], cy[i] - 2 * cy[i - 1] + cy[i - 2]) * k);
    const ballIn = want.every(([b], i) => Math.abs(b.p.x - cx[i]) < z[i] * cw / 2 && Math.abs(b.p.y - cy[i]) < z[i] * ch / 2);
    if (kick <= MAX_KICK && ballIn) return { cx, cy, w: z.map((q) => q * cw) };
  }
  // None is smooth with the ball always in it: the glide as it was.
  return { cx: o.cx, cy: o.cy, w: o.w };
}
