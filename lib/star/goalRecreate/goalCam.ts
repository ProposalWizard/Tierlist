/**
 * THE CAMERA FOR THE STRIKE OF TODAY'S GOAL (M68, 29 Dec 2026). The film used to
 * cut behind the net on the strike, so on a phone nobody saw the ball go in and
 * the keeper was cut off at the side. This one is high behind the scorer, a
 * little to the side the middle of the pitch is on: it closes in with the ball
 * and always has the ball, the line it crosses and the keeper in the picture.
 *
 * Pure: from where the ball is, nothing kept between frames. Pitch metres
 * (plan.ts): x across, y out from the goal line, z up.
 * Checked on every goal in the daily list: tests/star/dailyGoalFilm.mts.
 */
type P = { x: number; y: number; z: number };

const CX = 34;
export const GOAL_CAM = {
  /** Metres behind the ball at the strike, and up. */
  back: 6.5, up: 5.2,
  /** Never nearer the goal than this: a phone's narrow picture still holds the goal's width. */
  near: 17,
  /** The share of the way it has closed in by the time the ball is in. */
  close: 0.3,
  /** Metres to the side of straight behind him, towards the middle. */
  aside: 3.4,
  fovTall: 56, fovWide: 52,
};

/** `from` where it was struck, `goalX` where it goes in, `ball` now. */
export function goalCam(from: { x: number; y: number }, goalX: number, ball: P, tall: boolean): { pos: P; look: P; fov: number } {
  const dx = from.x - goalX, dy = Math.max(0.5, from.y), D = Math.hypot(dx, dy);
  const k0 = Math.max(0, Math.min(1, 1 - Math.max(0, ball.y) / dy)), k = k0 * k0 * (3 - 2 * k0);
  const side = Math.abs(dx) > 0.5 ? -Math.sign(dx) : 1; // towards the middle from a wide spot
  const far = Math.max(GOAL_CAM.near, D + GOAL_CAM.back);
  const a = Math.atan2(dx, dy) + side * Math.asin(GOAL_CAM.aside / far);
  const dist = Math.max(GOAL_CAM.near, far * (1 - GOAL_CAM.close * k));
  const mouth: P = { x: goalX * 0.6 + CX * 0.4, y: 0, z: 1.1 };
  const w = 0.25 + 0.75 * k;
  return {
    pos: { x: goalX + Math.sin(a) * dist, y: Math.cos(a) * dist, z: GOAL_CAM.up },
    look: { x: ball.x + (mouth.x - ball.x) * w, y: ball.y + (mouth.y - ball.y) * w, z: 1 },
    fov: tall ? GOAL_CAM.fovTall : GOAL_CAM.fovWide,
  };
}
