/**
 * RUNNING WITH THE BALL, AND LOSING IT, in the 3D match's dribble run. Pictures only: where the match has him, who tackles him
 * and when are its own.
 *
 * With it: one touch every stride, off the same boot, just before that boot lands. The ball goes on a little quicker than he
 * does, slows on the grass, and he is on it again. (It used to slide along with him as if on a rail.)
 * Losing it: a man at full pace cannot stop dead. He stumbles on past the one who took it, never through him, gets his balance
 * back and turns after him.
 * Pure (no three.js): tests/star/strideRun.mts.
 */
export const ON_BALL = {
  /** At the touch the ball is this far ahead of his hips, and to the side of the boot that touches it (m, a man of normal size). */
  near: 0.62, across: 0.22,
  /** How much quicker than him it leaves the boot. */
  push: 0.35,
  /** The touch comes this much of a stride before the boot lands; the ball is taken up, and let go, over this long (s). */
  early: 0.045, blend: 0.18,
  /** Losing it: how much of his pace goes on, the pace he stumbles on with (m/s), nearest he passes (m), and how soon he stops after (1/s). Under 2 m in all: a phone held upright shows little more to the side. */
  keep: 0.62, out: 1.3, clear: 0.9, stop: 5,
  /** The stumble (s), and how long from the one pace to the other. */
  trip: 0.7, ease: 0.35,
};
type K = typeof ON_BALL;

/** How far ahead of his hips the ball is, `u` of a stride after the touch (0..1), at `v` m/s with strides of `T` s. */
export const touchLead = (u: number, v: number, T: number, P: K = ON_BALL): number => P.near + P.push * v * T * u * (1 - u);

/** Down and up again: he pitches forward (rad) and his arms go out (0..1), `t` s after losing it. Undefined: over. */
export function tripAt(t: number, P: K = ON_BALL): { lean: number; arms: number } | undefined {
  if (t >= P.trip) return undefined;
  const s = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
  return { lean: 0.5 * s(t / 0.2) * (1 - s((t - 0.24) / (P.trip - 0.24))), arms: s(t / 0.16) * (1 - s((t - 0.3) / (P.trip - 0.3))) };
}

/** Which way his pace takes him as he loses it: `vx vy` the pace at once, `px py` the pace it settles to. `man`: who took it. */
export function lostStep(vx: number, vy: number, him: { x: number; y: number }, man: { x: number; y: number } | null, P: K = ON_BALL): { vx: number; vy: number; px: number; py: number } {
  const v = Math.hypot(vx, vy) || 1e-6, dx = vx / v, dy = vy / v;
  let a = 0;
  if (man) {
    // the turn that just takes him clear, away from the side the man is on; none when the man is already behind him or wide
    const mx = man.x - him.x, my = man.y - him.y, ahead = dx * mx + dy * my, side = dx * my - dy * mx, d = Math.hypot(mx, my);
    if (ahead > -0.3) a = (side >= 0 ? -1 : 1) * Math.max(0, Math.min(1.25, Math.asin(Math.min(1, P.clear / Math.max(0.01, d))) + 0.1 - Math.abs(Math.atan2(side, ahead))));
  }
  const go = (t: number, k: number) => ({ x: (dx * Math.cos(t) - dy * Math.sin(t)) * k, y: (dx * Math.sin(t) + dy * Math.cos(t)) * k });
  const now = go(a, v * P.keep), on = go(a, Math.min(P.out, v * P.keep));
  return { vx: now.x, vy: now.y, px: on.x, py: on.y };
}
