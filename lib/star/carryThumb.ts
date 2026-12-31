/**
 * THE THUMB ON THE RUN: is this a steer or a flick? One finger does both. It rides the stick (a ring round where it
 * landed) and he runs that way; a snap of it, or a swipe right out past the ring, or a quick swipe and lift, is a move.
 * Pure: glass pixels in, `w` the phone's width. False ones on plain steering: tests/star/carryThumb.mts.
 */
export interface ThumbAt { x: number; y: number; t: number }
export const THUMB = {
  /** The ring (shares of the width). */
  ring: 0.12,
  /** A snap: this far inside this long (ms), and out past the ring; or a hard one, this far, anywhere (straight back over the middle). */
  snap: 0.11, snapMs: 110, hard: 0.2,
  /** A slower swipe: this far inside this long, and it ends this many rings out, having gone outwards all the way. */
  swipe: 0.13, swipeMs: 280, out: 1.4,
  /** Down, across and up again inside this long, this far: always a move. */
  tap: 0.07, tapMs: 380,
  /** How much of the last path is kept (ms). */
  keep: 300,
};
/** A finger that landed on the ball: a pull and let go is a kick, but one this quick is nobody aiming, it is a swipe at him: a move. Straight back towards you is how you shoot, so there only the very quickest (ms). */
export const BALL_SWIPE = { ms: 260, backMs: 220, back: 35, lateMs: 200, lateBack: 60 };
/** A finger that has been on the ball a while (it steered from there), and then snaps sideways or on and lets go: a move too. Anything pulled back towards you is a kick. */
export function snapOffBall(path: ThumbAt[], now: number, w: number): { x: number; y: number } | null {
  const e = path[path.length - 1], o = path.find((h) => now - h.t <= BALL_SWIPE.lateMs); if (!o || !e) return null;
  const dx = e.x - o.x, dy = e.y - o.y;
  return Math.hypot(dx, dy) >= THUMB.swipe * w && Math.abs((Math.atan2(dx, dy) * 180) / Math.PI) >= BALL_SWIPE.lateBack ? { x: dx, y: dy } : null;
}
export function swipeOnBall(ms: number, dx: number, dy: number, w: number): boolean {
  if (Math.hypot(dx, dy) < THUMB.tap * w) return false;
  const back = Math.abs((Math.atan2(dx, dy) * 180) / Math.PI) < BALL_SWIPE.back;
  return ms <= (back ? BALL_SWIPE.backMs : BALL_SWIPE.ms);
}
/** While it is down. `hist`: where it has been, newest last; `c`: the middle of the stick. */
export function flickOf(hist: ThumbAt[], c: { x: number; y: number }, w: number): { x: number; y: number } | null {
  const e = hist[hist.length - 1], T = THUMB;
  for (const [far, ms, out, grow] of [[T.hard, T.snapMs, 0, 0], [T.snap, T.snapMs, T.out, 0.45], [T.swipe, T.swipeMs, T.out, 0.7]] as const) {
    const o = hist.find((h) => e.t - h.t <= ms); if (!o) continue;
    const dx = e.x - o.x, dy = e.y - o.y, l = Math.hypot(dx, dy);
    if (l < far * w) continue;
    const r = Math.hypot(e.x - c.x, e.y - c.y), r0 = Math.hypot(o.x - c.x, o.y - c.y);
    if (out && (r < out * T.ring * w || r - r0 < far * w * grow)) continue;
    return { x: dx, y: dy };
  }
  return null;
}
/** As it lifts: a short swipe, whatever its speed. `down`: where and when it landed. */
export function swipeOf(down: ThumbAt, up: ThumbAt, w: number): { x: number; y: number } | null {
  const dx = up.x - down.x, dy = up.y - down.y;
  return up.t - down.t <= THUMB.tapMs && Math.hypot(dx, dy) >= THUMB.tap * w ? { x: dx, y: dy } : null;
}
/** After a flick the rest of the same swipe is not another: over once the thumb has all but stopped, or has turned back. */
export function flickOver(hist: ThumbAt[], did: { x: number; y: number }, w: number): boolean {
  const e = hist[hist.length - 1], o = hist.find((h) => e.t - h.t <= 60) ?? e, dt = e.t - o.t;
  if (dt < 12) return false;
  const vx = (e.x - o.x) / dt, vy = (e.y - o.y) / dt, v = Math.hypot(vx, vy), l = Math.hypot(did.x, did.y) || 1;
  return v < 0.00035 * w || (vx * did.x + vy * did.y) / (v * l) < 0.5;
}

/** The whole of it, one place for the match and its test: what a move of the thumb to `at` is. Changes `st`. */
export interface Thumb { cx: number; cy: number; hist: ThumbAt[]; down: ThumbAt; did: { x: number; y: number } | null; any: boolean }
export const thumbDown = (at: ThumbAt): Thumb => ({ cx: at.x, cy: at.y, hist: [{ ...at }], down: { ...at }, did: null, any: false });
export function thumbMove(st: Thumb, at: ThumbAt, w: number): { x: number; y: number } | null {
  // a thumb that has lain still: its last place counts up to now
  const last = st.hist[st.hist.length - 1]; if (at.t - last.t > 60) st.hist = [{ x: last.x, y: last.y, t: at.t - 16 }];
  st.hist.push(at);
  while (st.hist.length > 1 && at.t - st.hist[0].t > THUMB.keep) st.hist.shift();
  if (st.did) { if (!flickOver(st.hist, st.did, w)) return null; st.did = null; st.hist = st.hist.slice(-2); return null; }
  const f = flickOf(st.hist, { x: st.cx, y: st.cy }, w);
  if (!f) return null;
  // the stick is out that way now, so he keeps going
  const l = Math.hypot(f.x, f.y), R = THUMB.ring * w;
  st.cx = at.x - (f.x / l) * R; st.cy = at.y - (f.y / l) * R; st.hist = [at]; st.did = f; st.any = true;
  return f;
}
/** As it lifts: a short swipe on its own, or a quick pull from the stick that ends in the air (straight back over the middle, most of all). */
export function thumbUp(st: Thumb, at: ThumbAt, w: number): { x: number; y: number } | null {
  if (st.did) return null;
  const s = st.any ? null : swipeOf(st.down, at, w); if (s) return s;
  const o = st.hist.find((h) => at.t - h.t <= THUMB.swipeMs), dx = o ? at.x - o.x : 0, dy = o ? at.y - o.y : 0;
  return Math.hypot(dx, dy) >= THUMB.swipe * w ? { x: dx, y: dy } : null;
}

/** THE OTHER THUMB (the right half): it only does moves. A swipe this far (share of the width) is one, at any speed; another needs it to stop or turn first. */
export const SKILL_SWIPE = 0.11;
export interface Swipe { from: ThumbAt; hist: ThumbAt[]; did: { x: number; y: number } | null }
export const swipeDown = (at: ThumbAt): Swipe => ({ from: { ...at }, hist: [{ ...at }], did: null });
export function swipeMove(s: Swipe, at: ThumbAt, w: number): { x: number; y: number } | null {
  s.hist.push(at); while (s.hist.length > 1 && at.t - s.hist[0].t > THUMB.keep) s.hist.shift();
  if (s.did) { if (flickOver(s.hist, s.did, w)) { s.did = null; s.from = at; s.hist = [at]; } return null; }
  const dx = at.x - s.from.x, dy = at.y - s.from.y;
  if (Math.hypot(dx, dy) < SKILL_SWIPE * w) return null;
  return (s.did = { x: dx, y: dy });
}

/** Its radius, as a share of the pitch's shorter side (the same as the touch's). */
export const STICK_R = 0.13;
/** Where it rests in a pitch this big: bottom left, clear of the phone's edges and of your man in the middle. `safe`: the phone's own left edge. */
export function stickRest(w: number, h: number, safe = 0): { x: number; y: number; r: number } {
  const r = Math.min(w, h) * STICK_R;
  return { x: Math.max(r + 14, safe + r + 8), y: h * 0.78, r };
}
