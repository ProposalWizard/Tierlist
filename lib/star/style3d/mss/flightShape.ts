/**
 * MSS BALL FLIGHT SHAPE (Mikey, 3 Dec 2026): "the way the ball moves in the air,
 * the speed, the curve and the weight".
 *
 * Mini Soccer Star's shots arc higher and bend further than a real ball does, so
 * the curve reads at a glance, and they hang a little. This changes only WHERE
 * THE 3D PICTURE DRAWS the ball (and its trail). The match's ball, the keeper's
 * reach and every result stay exactly as the engine has them: the drawn ball
 * leaves the engine's path by `CURVE` times its sideways bend and `LIFT` times
 * its height, and comes back onto the engine's path as it reaches the goal
 * line (over the last `BLEND_M` metres), so what the keeper reaches for and
 * what goes in are the same ball.
 *
 * Pure, no three.js. Pitch metres: x across, y out from the goal line, z up.
 */
export const CURVE = 2.2;
export const LIFT = 1.45;
/** The drawn ball is back on the engine's path this far (m) from the goal line. */
export const BLEND_M = 7;
/** A ball this fast (m/s) heading at the goal starts a shot. */
const SHOT_SPEED = 13;

export interface FlightBall { x: number; y: number; z: number; vx: number; vy: number; vz: number; live: boolean }
export interface Pos3 { x: number; y: number; z: number }

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (u: number) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };

export class FlightShape {
  private on = false;
  private ox = 0; private oy = 0; private hx = 0; private hy = -1;

  reset(): void { this.on = false; }

  /** The drawn position for this frame's ball. Anything that is not a shot in flight draws as it is. */
  shape(b: FlightBall | null, phase: string): Pos3 | null {
    if (!b) { this.on = false; return null; }
    const as: Pos3 = { x: b.x, y: b.y, z: b.z };
    if (phase !== "flight" || !b.live) { if (phase !== "result") this.on = false; return as; }
    const sp = Math.hypot(b.vx, b.vy);
    if (!this.on) {
      if (sp < SHOT_SPEED || b.vy > -2 || b.y > 40) return as;
      this.on = true; this.ox = b.x; this.oy = b.y; this.hx = b.vx / sp; this.hy = b.vy / sp;
    }
    // how far the engine's ball has bent off the straight line it was struck along (m, signed)
    const rx = b.x - this.ox, ry = b.y - this.oy;
    const along = rx * this.hx + ry * this.hy;
    const px = -this.hy, py = this.hx; // across the heading (unit)
    const bend = rx * px + ry * py; // how far across the heading the ball is
    // out to the full effect over the first metres, back to nothing at the goal line
    const fade = smooth(along / 4) * smooth(b.y / BLEND_M);
    const extra = bend * (CURVE - 1) * fade;
    return {
      x: b.x + px * extra,
      y: b.y + py * extra,
      z: b.z + b.z * (LIFT - 1) * fade,
    };
  }
}
