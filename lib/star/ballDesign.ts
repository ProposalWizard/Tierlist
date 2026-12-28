/**
 * WHICH BALL YOU PLAY WITH (list item O37, 25 Dec 2026).
 *
 * Four Star Pass rewards are match balls. The one you use in the Locker (`career.equippedRewards.ball`) is the ball
 * in every match and drill, in 2D (matchBall.ts), in 3D (three3d/realBall.ts) and in the big "where do you strike it"
 * picture (public/star/balls/, made by tools/balls/). No choice = the plain black and white one.
 *
 * The page sets it once for the career on screen; the drawing code reads it. Cut scenes keep the plain ball.
 */
export type BallDesign = "scuffed" | "star" | "european" | "golden";

/** Star Pass card id → the ball it is. */
export const BALL_DESIGNS: Record<string, BallDesign> = {
  "pass-scuffed-ball": "scuffed", "pass-star-ball": "star", "pass-european-ball": "european", "pass-golden-ball": "golden",
};

let now: BallDesign | null = null;
/** The career on screen plays with this card's ball (undefined: the plain one). */
export function setBallCard(card: string | undefined): void {
  now = (card && BALL_DESIGNS[card]) || null;
}
export function ballDesign(): BallDesign | null {
  return now;
}
/** The big picture of the ball you play with. */
export function ballPicture(d: BallDesign | null = now): string {
  return d ? `/star/balls/${d}-ball.webp` : "/star/ball.webp";
}

/** Inside a five-pointed star of outer radius 1 (its point up, +y)? Above 0 inside, below 0 outside, about the
 *  distance to the edge. Both balls with stars use it. */
export function starAt(x: number, y: number, inner = 0.46): number {
  const step = Math.PI / 5;
  const a = Math.abs(((((Math.atan2(x, y) + step) % (2 * step)) + 2 * step) % (2 * step)) - step);
  const r = Math.hypot(x, y), qx = r * Math.cos(a), qy = r * Math.sin(a);
  const px = inner * Math.cos(step) - 1, py = inner * Math.sin(step);
  return (px * qy - py * (qx - 1)) / Math.hypot(px, py);
}
