/**
 * THE MAN ON THE BALL IN THE 3D MATCH: where he stands before a kick, and which
 * moment of the run-up-and-strike clip he is in (Harry, 12 Oct 2026: "We should be
 * using the penalty animations, why is he just stood next to the ball").
 *
 * Picture only. The 2D match (CanvasMatch) decides everything:
 *  - a penalty or a direct free kick: the 2D already stands you a few steps back
 *    (runupStyles.ts standBackFor) and walks you in over the run-up (`runS`). The 3D
 *    plays the real run-up-and-strike capture (`kick_r` / `kick_l`, CMU 11_01) timed
 *    off the 2D's own run-up clock, so the plant lands when the 2D's strike screen opens;
 *  - a corner and open play: the 2D draws no run-up. The 3D stands you behind the ball
 *    in the shot's direction (a ready-to-strike stance, never beside it) and, when the
 *    strike screen opens, plays the last steps of the same clip into the plant.
 * Pure (no three.js): tests/star/setPiece3d.mts.
 */
import { CX } from "../pitch";

export interface P2 { x: number; y: number }

export const SET_PIECE_3D = {
  /** Corner: this far back from the ball, this many degrees off the line behind it (the kick-foot's side). */
  cornerBack: 2.6, cornerAngleDeg: 38,
  /** Open play: a short set stance behind the ball, off to the kick-foot's side so he never stands between the camera and the ball (25 Dec 2026; was 12 degrees). */
  openBack: 1.35, openAngleDeg: 38,
  /** He stands at least this many degrees off the camera's own line to the ball, so he never covers it (clearStance). */
  clearDeg: 36,
  /** ... and only changes side once the stance he wants is this far over on the other one. */
  clearFlipDeg: 14,
  /** The last steps into the ball once the strike screen opens, seconds (corner / open play). */
  cornerApproachS: 1.0, openApproachS: 0.45,
  /** The run-up clip is used for at most this long before the plant (the 2D's walk-in does the rest with the gait). */
  maxRunClipS: 1.2,
};

/** Where the kick goes: the aim's tip, else the goal (a corner: the penalty spot). */
export function shotTarget(kind: string, aim: { from: P2; to: P2 } | null | undefined, ball: P2): P2 {
  if (aim && Math.hypot(aim.to.x - aim.from.x, aim.to.y - aim.from.y) > 0.3) {
    return { x: ball.x + (aim.to.x - aim.from.x), y: ball.y + (aim.to.y - aim.from.y) };
  }
  return kind === "corner" ? { x: CX, y: 11 } : { x: CX, y: 0 };
}

/**
 * The stance: `back` metres behind the ball on the line from the target through it, turned
 * `angleDeg` toward the kick-foot's side (a right-footer comes from his left, as
 * penaltyRunup.ts's sideOf). `foot` +1 right, −1 left.
 */
export function stanceSpot(ball: P2, target: P2, back: number, angleDeg: number, foot: number): P2 {
  let dx = target.x - ball.x, dy = target.y - ball.y;
  const L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L;
  const bx = -dx, by = -dy; // straight back
  const side = foot < 0 ? 1 : -1;
  const a = (angleDeg * Math.PI) / 180, s = side * Math.sin(a), c = Math.cos(a);
  return { x: ball.x + (bx * c + by * s) * back, y: ball.y + (by * c - bx * s) * back };
}

/** The stance for this kind of kick (corner or open play). */
export function stanceFor(kind: string, ball: P2, target: P2, foot: number): P2 {
  const P = SET_PIECE_3D;
  return kind === "corner"
    ? stanceSpot(ball, target, P.cornerBack, P.cornerAngleDeg, foot)
    : stanceSpot(ball, target, P.openBack, P.openAngleDeg, foot);
}

/**
 * The same stance, never between the camera and the ball (the game camera looks from behind him, gameCam.ts):
 * if it would put him within `clearDeg` of the line from the camera to the ball he stands round the ball to that
 * far off it. `back` is the way from the ball towards the camera, on the grass. `side` is the side he is on now
 * (+1 / -1, 0 not yet): he stays on it until the stance is clearly on the other one, so a turning aim never makes
 * him hop from side to side. Returns the spot and the side.
 */
export function clearStance(ball: P2, spot: P2, back: P2, foot: number, side = 0, P = SET_PIECE_3D): { x: number; y: number; side: number } {
  const dx = spot.x - ball.x, dy = spot.y - ball.y, d = Math.hypot(dx, dy);
  const bl = Math.hypot(back.x, back.y);
  if (d < 0.05 || bl < 1e-6) return { x: spot.x, y: spot.y, side };
  const bx = back.x / bl, by = back.y / bl;
  // signed angle from the camera's line to where he would stand
  const a = Math.atan2(bx * dy - by * dx, bx * dx + by * dy) * 180 / Math.PI;
  const own = side || (Math.abs(a) > 4 ? Math.sign(a) : foot < 0 ? -1 : 1);
  const now = Math.sign(a) !== own && Math.abs(a) > P.clearFlipDeg ? -own : own;
  if (Math.sign(a) === now && Math.abs(a) >= P.clearDeg) return { x: spot.x, y: spot.y, side: now };
  const t = (now * P.clearDeg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  return { x: ball.x + (bx * c - by * s) * d, y: ball.y + (by * c + bx * s) * d, side: now };
}

export function approachSFor(kind: string): number {
  return kind === "corner" ? SET_PIECE_3D.cornerApproachS : SET_PIECE_3D.openApproachS;
}

/**
 * A penalty / free kick run-up: the clip time to show, `rem` seconds before the 2D's
 * plant, holding at `hold` (the backswing the strike screen keeps). Null: too early,
 * he is still walking in on the gait.
 */
export function runClipTime(runS: number, t: number, hold: number): number | null {
  const rem = Math.max(0, runS - t);
  const lead = Math.min(hold, SET_PIECE_3D.maxRunClipS);
  return rem <= lead ? hold - rem : null;
}

/** How far into the clip segment (0..1): the share of the way from the 2D's path to the foot-on-ball spot. */
export function runBlend(runS: number, t: number, hold: number): number {
  const rem = Math.max(0, runS - t);
  const lead = Math.min(hold, SET_PIECE_3D.maxRunClipS);
  return rem >= lead ? 0 : 1 - rem / lead;
}

/**
 * May the 3D stand you by the ball, for the kick? In a build-up the match says "aim" too, but the ball is another man's:
 * there you are drawn where the match has you. (Until 31 Dec 2026 you were drawn beside the ball through the whole
 * build-up, running after it from man to man, up to 38 m from your real place.) A cross in the air: you wait where you meet it.
 */
export function ballIsYours(f: { leadIn?: unknown; air?: unknown }): boolean { return !f.leadIn || !!f.air; }

/** A kick from a standing ball: your last steps of the build-up bring you to the side of the ball you kick it from (0: the match's own spot, 1: there). */
export const JOIN_KICK = { fromS: 1.5, byS: 0.1 };
export function joinsKick(lead: { t: number; track: { durS: number }; /** You run on with this ball: you never stand over it. */ runs?: boolean }): number {
  if (lead.runs) return 0;
  const u = Math.max(0, Math.min(1, (lead.t - (lead.track.durS - JOIN_KICK.fromS)) / (JOIN_KICK.fromS - JOIN_KICK.byS)));
  return u * u * (3 - 2 * u);
}
