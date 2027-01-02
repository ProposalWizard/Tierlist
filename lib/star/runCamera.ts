/**
 * THE CAMERA THROUGH YOUR RUN (B14b, Harry, 21 Oct 2026: "why does ur
 * generated game look so weird and small?").
 *
 * Measured first (scripts/star-sandbox/camera-run.mjs, the real career match
 * at 390x844): B14's run never moved the camera. The half-pitch picture in
 * the B14 still is the ordinary long-range chance framing (33 m across, 68 m
 * down, men 17.8 px tall), the same before and during the run. What B14 did
 * add was a CUT when the ball came back: the catch re-framed the chance from
 * scratch (33.3 m -> 32.2 m across, the bottom edge 2.3 m higher, about 25 px
 * on the phone, in one frame).
 *
 * So, for the run:
 *   - the chance's own framing is kept, at the same size (men stay the size
 *     they were at your kick);
 *   - the camera follows the run: it pans only as far as it needs to keep
 *     you, the ball and the goal in the picture, and never past the chance's
 *     play area (the engine's "out" line); it widens a little only when the
 *     three cannot fit (M30, runCamWant below);
 *   - when the ball comes back, the camera you were watching stays. It widens
 *     only if you, the ball and the goal would not all be on the glass, only
 *     as much as that needs, and it eases there (never a cut). The men are
 *     kept their size while it widens (the zoom divides back, as Zoom does).
 *
 * Pure: viewports in pitch metres in, viewports out.
 */
import type { Vec2, Viewport } from "./canvasEngine";
import { tiltFor, canvasToScreen, screenToCanvas } from "./cameraTilt";
import { POST_L, POST_R } from "./pitch";

/** Room kept round you and the ball, metres: across, toward goal, behind. */
export const RUN_CAM_SIDE_M = 3;
export const RUN_CAM_TOP_M = 3;
export const RUN_CAM_BOTTOM_M = 4;
/** How fast the follow closes the gap (1/s) and its top speed (m/s). */
export const RUN_CAM_RATE = 4;
export const RUN_CAM_MAX_MS = 9;
/** The widen when the ball comes back: how long it eases (s). */
export const BACK_EASE_S = 0.5;

const W = (v: Viewport) => v.x2 - v.x1;
const Hh = (v: Viewport) => v.y2 - v.y1;

/** Pan `cam` (same size) so every point sits inside it with the margins; then keep it inside `bounds` if given. */
export function panToKeep(cam: Viewport, pts: Vec2[], bounds?: Viewport | null, side = RUN_CAM_SIDE_M, top = RUN_CAM_TOP_M, bottom = RUN_CAM_BOTTOM_M): Viewport {
  let dx = 0, dy = 0;
  if (pts.length) {
    const minX = Math.min(...pts.map((p) => p.x)) - side, maxX = Math.max(...pts.map((p) => p.x)) + side;
    const minY = Math.min(...pts.map((p) => p.y)) - top, maxY = Math.max(...pts.map((p) => p.y)) + bottom;
    if (minX < cam.x1) dx = minX - cam.x1; else if (maxX > cam.x2) dx = maxX - cam.x2;
    if (minY < cam.y1) dy = minY - cam.y1; else if (maxY > cam.y2) dy = maxY - cam.y2;
  }
  if (bounds) {
    // Never further past the play area than it already was (the follow only pans inside the engine's "out" line).
    dx = Math.max(Math.min(0, bounds.x1 - cam.x1), Math.min(Math.max(0, bounds.x2 - cam.x2), dx));
    dy = Math.max(Math.min(0, bounds.y1 - cam.y1), Math.min(Math.max(0, bounds.y2 - cam.y2), dy));
  }
  const out = { x1: cam.x1 + dx, x2: cam.x2 + dx, y1: cam.y1 + dy, y2: cam.y2 + dy };
  return out;
}

/** One frame of the follow: `cur` moves toward `want` (same size) at RUN_CAM_RATE, never faster than RUN_CAM_MAX_MS. */
export function followStep(cur: Viewport, want: Viewport, dt: number): Viewport {
  const dx = (want.x1 + want.x2) / 2 - (cur.x1 + cur.x2) / 2, dy = (want.y1 + want.y2) / 2 - (cur.y1 + cur.y2) / 2;
  const d = Math.hypot(dx, dy);
  if (d < 1e-4) return cur;
  const step = Math.min(d, d * (1 - Math.exp(-RUN_CAM_RATE * dt)), RUN_CAM_MAX_MS * dt);
  const k = step / d;
  return { x1: cur.x1 + dx * k, x2: cur.x2 + dx * k, y1: cur.y1 + dy * k, y2: cur.y2 + dy * k };
}

/** Is every point inside `cam` with `m` metres to spare? */
export function holds(cam: Viewport, pts: Vec2[], m = 1.5): boolean {
  return pts.every((p) => p.x >= cam.x1 + m && p.x <= cam.x2 - m && p.y >= cam.y1 + m && p.y <= cam.y2 - m);
}

/**
 * The ball is back: the camera to settle on. `cam` itself when you, the ball
 * and the goal already fit; else the smallest same-shape widen of it (about
 * its own middle, then panned the least) that holds them all with `m` to spare.
 */
export function widenToHold(cam: Viewport, pts: Vec2[], m = 1.5): Viewport {
  if (!pts.length || holds(cam, pts, m)) return cam;
  const minX = Math.min(...pts.map((p) => p.x)) - m, maxX = Math.max(...pts.map((p) => p.x)) + m;
  const minY = Math.min(...pts.map((p) => p.y)) - m, maxY = Math.max(...pts.map((p) => p.y)) + m;
  const most = Math.max(1, RUN_CAM_MAX_ACROSS_M / Math.min(W(cam), Hh(cam)));
  const k = Math.min(most, Math.max(1, (maxX - minX) / W(cam), (maxY - minY) / Hh(cam)));
  const cx = (cam.x1 + cam.x2) / 2, cy = (cam.y1 + cam.y2) / 2;
  const w = W(cam) * k, h = Hh(cam) * k;
  const grown = { x1: cx - w / 2, x2: cx + w / 2, y1: cy - h / 2, y2: cy + h / 2 };
  // At its widest and still too small for all: the first two (you and the ball) win.
  return panToKeep(panToKeep(grown, pts, null, m, m, m), pts.slice(0, 2), null, m, m, m);
}

/** Between two cameras at t (0..1), eased in and out. */
export function easeCam(a: Viewport, b: Viewport, t: number): Viewport {
  const u = Math.max(0, Math.min(1, t)), s = u * u * (3 - 2 * u);
  return { x1: a.x1 + (b.x1 - a.x1) * s, x2: a.x2 + (b.x2 - a.x2) * s, y1: a.y1 + (b.y1 - a.y1) * s, y2: a.y2 + (b.y2 - a.y2) * s };
}

/** Room kept round the ball and the posts while the move plays on, metres. */
export const RUN_CAM_BALL_M = 1.6;
export const RUN_CAM_GOAL_M = 0.6;
/** The widest the run's camera goes, metres across: the match's own full zoom-out,
 *  a man about 16 px tall on a 390 px phone (M30: "a smallest size for the players"). */
export const RUN_CAM_MAX_ACROSS_M = 38;
/** How far ahead of the ball it looks (s). */
export const RUN_CAM_LEAD_S = 0.5;
/** The fastest an edge of the picture moves while it widens (m/s). */
export const RUN_CAM_EDGE_MS = 12;
/** How fast it widens (1/s): slower than the pan, so it never pumps. */
export const RUN_CAM_WIDEN_RATE = 2.5;

/**
 * THE MOVE PLAYS ON: where the camera should be (M30, 24 Dec 2026: "only move
 * the camera enough to keep you, the ball and the goal in view"). It pans, and
 * only when all three cannot fit does it widen, never past RUN_CAM_MAX_ACROSS_M
 * and never turning. Past that you win, then the ball, then the goal. All of it
 * on the glass: an upright chance is tipped back, which crops its near corners,
 * so the room at a man's row is measured there, not on the flat canvas.
 */
export function runCamWant(cam: Viewport, o: { you: Vec2; ball?: { pos: Vec2; vel: Vec2 } | null; area?: Viewport | null; tiltDeg?: number; turned?: boolean }): Viewport {
  const goal = [{ x: POST_L, y: 0 }, { x: POST_R, y: 0 }];
  // A ball past the goal line (in the net, or behind) never pulls the camera after it.
  // Where it will be in RUN_CAM_LEAD_S counts too, so a firm pass does not outrun the picture.
  const at = (u: number) => ({ x: o.ball!.pos.x + o.ball!.vel.x * u, y: Math.max(0, o.ball!.pos.y + o.ball!.vel.y * u) });
  const bound = (p: Vec2) => (o.area ? { x: Math.max(o.area.x1, Math.min(o.area.x2, p.x)), y: Math.max(o.area.y1, Math.min(o.area.y2, p.y)) } : p);
  const ball = o.ball ? [at(0), bound(at(RUN_CAM_LEAD_S))] : [];
  const w0 = W(cam), h0 = Hh(cam), a = o.area;
  const t = o.turned ? null : tiltFor(o.tiltDeg ?? 0, 1, h0 / w0);
  // The canvas row at the bottom of the glass, and the share of the width cropped off each side at a row.
  const lowRow = t ? screenToCanvas(t, 0.5, t.H, 1, t.H).sy : 1;
  const cropAt = (v: Viewport, y: number) => {
    if (!t) return 0;
    const row = Math.min(lowRow, Math.max(0, (y - v.y1) / Hh(v)));
    return Math.max(0, W(v) * screenToCanvas(t, 0, canvasToScreen(t, 0.5, row, 1, t.H).Y, 1, t.H).sx);
  };
  const keep = (v: Viewport, pts: Vec2[], side: number, top: number, bottom: number): Viewport => {
    if (!pts.length) return v;
    const down = panToKeep(v, pts, null, -1e6, top, bottom + Hh(v) * (1 - lowRow));
    return panToKeep(down, pts, null, side + Math.max(...pts.map((p) => cropAt(down, p.y))), -1e6, -1e6);
  };
  // Never further past the play area (the engine's "out" line) than the glass
  // itself crops, or than the camera already is; wider than the area: centred on it.
  const inside = (v: Viewport): Viewport => {
    if (!a) return v;
    const lim = (lo: number, hi: number, v1: number, size: number) => (hi - lo < size ? (lo + hi - size) / 2 : Math.max(lo, Math.min(hi - size, v1)));
    const c = cropAt(v, o.you.y), low = Hh(v) * (1 - lowRow);
    const x1 = lim(Math.min(a.x1 - c, cam.x1), Math.max(a.x2 + c, cam.x2), v.x1, W(v));
    const y1 = lim(Math.min(a.y1, cam.y1), Math.max(a.y2 + low, cam.y2), v.y1, Hh(v));
    return { x1, x2: x1 + W(v), y1, y2: y1 + Hh(v) };
  };
  const place = (v0: Viewport): Viewport => {
    let v = keep(v0, goal, RUN_CAM_GOAL_M, RUN_CAM_GOAL_M, RUN_CAM_GOAL_M);
    v = keep(v, ball, RUN_CAM_BALL_M, RUN_CAM_BALL_M, RUN_CAM_BALL_M);
    return inside(keep(v, [o.you], RUN_CAM_SIDE_M, RUN_CAM_TOP_M, RUN_CAM_BOTTOM_M));
  };
  const shows = (v: Viewport, p: Vec2) => {
    const c = cropAt(v, p.y), low = Hh(v) * (1 - lowRow), m = 0.4;
    return p.x >= v.x1 + c + m && p.x <= v.x2 - c - m && p.y >= v.y1 + m && p.y <= v.y2 - low - m;
  };
  const max = Math.max(1, RUN_CAM_MAX_ACROSS_M / Math.min(w0, h0));
  for (let k = 1; ; k = Math.min(max, k + 0.02)) {
    const w = w0 * k, h = h0 * k, cx = (cam.x1 + cam.x2) / 2;
    // Widened from the goal end, where the picture hangs.
    const v = place({ x1: cx - w / 2, x2: cx + w / 2, y1: cam.y1, y2: cam.y1 + h });
    if (k >= max || [...goal, ...ball, o.you].every((p) => shows(v, p))) return v;
  }
}

/** One frame of the run's camera toward `want`: followStep's pan, and the widen eased at RUN_CAM_WIDEN_RATE (it never comes back in). */
export function followRun(cur: Viewport, want: Viewport, dt: number): Viewport {
  const k = W(want) / W(cur);
  if (!(k > 1 + 1e-6)) return followStep(cur, want, dt);
  const most = Math.max(Math.abs(want.x1 - cur.x1), Math.abs(want.x2 - cur.x2), Math.abs(want.y1 - cur.y1), Math.abs(want.y2 - cur.y2));
  const u = Math.min(1 - Math.exp(-RUN_CAM_WIDEN_RATE * dt), (RUN_CAM_EDGE_MS * dt) / most);
  const mix = (a: number, b: number) => a + (b - a) * u;
  return { x1: mix(cur.x1, want.x1), x2: mix(cur.x2, want.x2), y1: mix(cur.y1, want.y1), y2: mix(cur.y2, want.y2) };
}

/** THE 2D RUN WITH THE BALL: about this much pitch top to bottom (m), this much of it ahead of you. The old dribble showed 40 m (Mikey, 21 Oct 2026: 29 was "so zoomed in"); the build-up before it shows about 62. */
export const RUN_2D = { deep: 44, ahead: 30, rate: 2.2 } as const;
/** From wherever the build-up left the picture, in to you and then with you. The goal is in it from 30 m. Never wider than it was. */
export function runCloser(cur: Viewport, o: { you: Vec2; ahead: Vec2 }, dt: number): Viewport {
  const h0 = Hh(cur), h = Math.min(h0, RUN_2D.deep), w = (W(cur) / h0) * h, u = 1 - Math.exp(-RUN_2D.rate * dt), mix = (a: number, b: number) => a + (b - a) * u;
  const x1 = (o.you.x + o.ahead.x) / 2 - w / 2, y1 = Math.max(-4, o.you.y - RUN_2D.ahead * (h / RUN_2D.deep));
  return { x1: mix(cur.x1, x1), x2: mix(cur.x2, x1 + w), y1: mix(cur.y1, y1), y2: mix(cur.y2, y1 + h) };
}
