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

/** How fast a man you have beaten comes after you: no faster than you once he is at your back, and he stops when you do. `d`: how far off he is; `away`: your own pace away from him. */
export const chasePace = (d: number, away: number, most: number, size = 1): number => Math.max(0, Math.min(most, (d - 1.35 * size) * 2.5 + Math.max(0, away)));
