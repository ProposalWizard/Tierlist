/**
 * TWO MEN ARE NEVER IN ONE PLACE (RUL-3D-005; 30 Dec 2026). On your dribble run every man you had beaten came after you to the
 * same spot, and two or three of them stood inside each other and inside you. Here the men nobody is touching the ball with
 * step aside for each other and for you. The picture only: the run, its tackles and who gets past are the match's and never
 * read this. You, the keeper and a man in the middle of a move, a tackle or a kick are never moved: the others go round them.
 */
export const APART = {
  /** Middle to middle (m, at a man's own size): shoulder to shoulder, his arms going; and from you. */
  gap: 0.78, you: 0.95,
  /** How hard they step aside (per second of the overlap), at most (m/s), and how quickly a man goes back to his own spot. */
  push: 16, max: 4, back: 1.4,
};
export interface Stands { x: number; y: number; /** His size (1: life). */ size: number; /** Never moved. */ holds: boolean; you?: boolean }

/** How far each man steps aside this frame (m). */
export function stepAside(men: Stands[], dt: number, A = APART): { x: number; y: number }[] {
  const out = men.map(() => ({ x: 0, y: 0 }));
  for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) {
    const a = men[i], b = men[j];
    if (a.holds && b.holds) continue;
    const gap = (a.you || b.you ? A.you : A.gap) * (a.size + b.size) / 2, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= gap) continue;
    // on the very same spot: apart across the pitch, always the same way for the same two
    const ux = d > 0.02 ? dx / d : 1, uy = d > 0.02 ? dy / d : 0, v = (gap - d) * A.push, ka = b.holds ? 1 : a.holds ? 0 : 0.5;
    out[i].x -= ux * v * ka; out[i].y -= uy * v * ka;
    out[j].x += ux * v * (1 - ka); out[j].y += uy * v * (1 - ka);
  }
  for (const o of out) { const v = Math.hypot(o.x, o.y), k = (v > A.max ? A.max / v : 1) * dt; o.x *= k; o.y *= k; }
  return out;
}

/** Both at once, never faster than `max`: out of the others' way and out of the lens's. */
export const both = (a: Spot, b: Spot, dt: number, most = APART.max): Spot => { const x = a.x + b.x, y = a.y + b.y, k = Math.min(1, (most * dt) / (Math.hypot(x, y) || 1)); return { x: x * k, y: y * k }; };

/**
 * A MAN YOU HAVE BEATEN IS OUT OF IT (30 Dec 2026): he drops off until he is `back` metres behind you, then jogs after you, out to
 * the side he is on, and never in the strip between the lens and you, so that you and the ball are always in full view.
 */
export const BEATEN = {
  /** Behind you (m), and how far out to the side the first, the second .. man goes. */
  back: 3.2, wide: [1.9, 3.1, 4.3], deep: 0.9,
  /** No faster than a jog after you, and this fast out to the side (m/s). */
  jog: 3.6, side: 2.6,
  /** Nobody's middle nearer than this to the line from the lens to you (m, at a man's own size; the ball is by your feet), and how fast he clears it. */
  clear: 1.25, off: 3.4,
};
export interface Spot { x: number; y: number }

/** Where he is seen from: `behind` you along the line to the lens (m), and `out` to the side of it (m, + to the right of the lens). */
export function seenFrom(lens: Spot, you: Spot, him: Spot) {
  const dx = lens.x - you.x, dy = lens.y - you.y, far = Math.hypot(dx, dy) || 1, bx = dx / far, by = dy / far, hx = him.x - you.x, hy = him.y - you.y;
  return { behind: hx * bx + hy * by, out: hx * -by + hy * bx, far, bx, by };
}

/** The way a beaten man wants to go now (m/s): out to his own side, and after you once you are clear of him. `nth`: how many are already on that side. */
export function dropOff(lens: Spot, you: Spot, him: Spot, side: 1 | -1, nth: number, away: number, size = 1, B = BEATEN): Spot {
  const s = seenFrom(lens, you, him), back = (B.back + (nth % 2) * B.deep) * size, wide = B.wide[Math.min(nth, B.wide.length - 1)] * size;
  const o = Math.max(-B.side, Math.min(B.side, (side * wide - s.out) * 2.2)), gap = s.behind - back;
  const go = Math.max(0, Math.min(B.jog, gap * 1.6 + (gap > 0 ? Math.max(0, away) : 0)));
  return { x: s.bx * -go - s.by * o, y: s.by * -go + s.bx * o };
}

/** How far he steps this frame to clear the strip between the lens and you (m; 0 when he is not in it). */
export function clearLens(lens: Spot, you: Spot, him: Spot, side: 1 | -1, dt: number, size = 1, B = BEATEN): Spot {
  const s = seenFrom(lens, you, him), need = B.clear * size;
  if (s.behind < 0.15 || s.behind > s.far || Math.abs(s.out) >= need) return { x: 0, y: 0 };
  const on = Math.abs(s.out) > 0.25 ? Math.sign(s.out) : side, step = on * Math.min(B.off, (need - on * s.out) * 8 + 0.3) * dt;
  return { x: -s.by * step, y: s.bx * step };
}
