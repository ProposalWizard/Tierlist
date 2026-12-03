/**
 * MSS SHOT CAMERA (Mikey, 3 Dec 2026): the strike as a short film.
 *
 * Seen in the Mini Soccer Star clips: a quick cut to the ball as it is struck,
 * a camera that chases it through the air, then a low camera behind the goal
 * as it arrives. This is the plan for those three shots, in plain numbers:
 * pure, no three.js, so a test can run it. It reads the frame the 2D match
 * hands over and says where a camera should stand and look. LOOKS ONLY: it
 * never changes what the match decides, and it ends the moment a new chance
 * starts, so it can never sit on top of play you steer.
 *
 * Pitch metres → three: X = x − CX, Y = z (up), Z = y (out from the goal line).
 * The goal being shot at is on the line Z = 0 (the engine's own frame).
 */
import { CX, GOAL_H } from "../../pitch";

export interface ShotCamBall { x: number; y: number; z: number; vx: number; vy: number; vz: number; live: boolean }
export interface ShotCamIn {
  /** The match clock (s). */
  t: number;
  dt: number;
  phase: string;
  ball: ShotCamBall | null;
  goalSide: "us" | "them" | null;
  /** The chance's kind ("free_kick" gets the behind-the-taker camera). */
  kind?: string;
}
export interface ShotCamPose {
  /** 0..1: how much of this camera to show over the match's own (1 = all of it). */
  w: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Which shot: for a test and the frame meter. */
  shot: "closeup" | "chase" | "wall" | "goalend";
}

/** A ball faster than this (m/s), on its way to the goal mouth, starts the film. */
export const SHOT_MIN_SPEED = 13;
/** The close-up cut (s). */
export const CLOSEUP_S = 0.45;
/** A free kick cuts to the close-up for less (s), then the behind-the-taker camera takes the ball over the wall. */
export const FREE_KICK_CLOSEUP_S = 0.3;
/** The chase camera hands over to the goal-end camera when the ball is this near the goal line (m). */
export const GOALEND_AT_Y = 15;
/** After the result is up, the goal-end camera stays this long (s), then eases back. */
export const HOLD_AFTER_RESULT_S = 1.6;
/** Easing back to the match's own camera (s). */
export const EASE_OUT_S = 0.5;
/** A ball slower than this (m/s) for SETTLE_S, or coming back out of the box, ends the goal-end shot. */
export const SETTLED_SPEED = 3.5;
export const SETTLE_S = 0.5;
/** The film never runs longer than this (s): a safety, never reached in a normal shot. */
export const MAX_S = 5;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Does this ball start a shot film? Fast, in the attacking third, heading for (or near) the goal mouth. */
export function isShot(b: ShotCamBall | null): boolean {
  if (!b || !b.live) return false;
  const sp = Math.hypot(b.vx, b.vy, b.vz);
  if (sp < SHOT_MIN_SPEED || b.vy > -2 || b.y > 36) return false;
  // where it crosses the goal line, if it carried straight on
  const x0 = b.x + (b.vx / -b.vy) * b.y;
  return Math.abs(x0 - CX) <= 7;
}

export class ShotCam {
  private on = false;
  private t0 = 0;
  private resultAt = -1;
  private outAt = -1;
  private slowT = 0;
  private freeKick = false;
  /** This shot's film has run: no second film until a new chance starts (the ball is still in flight after a save). */
  private spent = false;
  private sx = 0; private sy = 0;
  private last: ShotCamPose | null = null;
  // chase camera, smoothed
  private cx = 0; private cy = 0; private cz = 0;
  private dirX = 0; private dirZ = 1;

  /** True while the film is running (or easing out). */
  get active(): boolean { return this.on; }

  reset(): void { this.spent = false; this.stop(); }

  private stop(): void { this.on = false; this.resultAt = -1; this.outAt = -1; this.slowT = 0; this.freeKick = false; this.last = null; }

  /** One frame. Returns the camera to show over the match's own, or null. */
  update(i: ShotCamIn): ShotCamPose | null {
    const b = i.ball;
    const struck = i.phase === "flight" || i.phase === "result";
    if (!this.on) {
      if (this.spent) { if (!struck) this.spent = false; return null; }
      if (i.phase === "flight" && isShot(b)) this.start(i, b!);
      else return null;
    }
    const age = i.t - this.t0;
    // a new chance, or nothing to follow: out at once, never in the way of play
    if (!struck || age > MAX_S || (i.phase === "flight" && !b)) { this.stop(); this.spent = struck; return null; }
    if (i.phase === "result" && this.resultAt < 0) this.resultAt = i.t;
    // the ball has stopped, or is coming back out (a save and a rebound): hand back to the match's camera
    if (b && age > CLOSEUP_S && this.outAt < 0) {
      this.slowT = Math.hypot(b.vx, b.vy, b.vz) < SETTLED_SPEED ? this.slowT + i.dt : 0;
      if (this.slowT >= SETTLE_S || (b.vy > 2 && b.y > 4)) this.outAt = i.t;
    }
    if (this.resultAt >= 0 && this.outAt < 0 && i.t - this.resultAt >= HOLD_AFTER_RESULT_S) this.outAt = i.t;
    const w = this.outAt >= 0 ? clamp(1 - (i.t - this.outAt) / EASE_OUT_S, 0, 1) : 1;
    if (w <= 0) { this.stop(); this.spent = true; return null; }

    let pose: ShotCamPose;
    if (age < (this.freeKick ? FREE_KICK_CLOSEUP_S : CLOSEUP_S) && b) pose = this.closeup(b);
    else if (this.freeKick && b && b.y > GOALEND_AT_Y && i.phase === "flight") pose = this.wall(b);
    else if (b && b.y > GOALEND_AT_Y && i.phase === "flight") pose = this.chase(i, b);
    else pose = this.goalEnd(b ?? (this.last ? null : null));
    pose.w = w;
    this.last = pose;
    return pose;
  }

  private start(i: ShotCamIn, b: ShotCamBall): void {
    this.on = true; this.t0 = i.t; this.resultAt = -1; this.outAt = -1; this.slowT = 0;
    const sp = Math.hypot(b.vx, b.vy) || 1;
    this.dirX = b.vx / sp; this.dirZ = b.vy / sp;
    this.freeKick = i.kind === "free_kick"; this.sx = b.x; this.sy = b.y;
    this.cx = b.x - CX - this.dirX * 4; this.cy = 2; this.cz = b.y - this.dirZ * 4;
  }

  /** The ball just struck: close behind it, low, looking where it goes. */
  private closeup(b: ShotCamBall): ShotCamPose {
    const sp = Math.hypot(b.vx, b.vy) || 1;
    const dx = b.vx / sp, dz = b.vy / sp;
    return {
      w: 1, shot: "closeup", fov: 52,
      pos: [b.x - CX - dx * 1.7, Math.max(0, b.z) + 0.55, b.y - dz * 1.7],
      look: [b.x - CX + dx * 9, Math.max(0, b.z) + 0.9, b.y + dz * 9],
    };
  }

  /**
   * A free kick: behind the taker, low, the goal ahead. The camera stays put, so the ball rises over
   * the wall in view and the goal-end camera takes over as it drops in.
   */
  private wall(b: ShotCamBall): ShotCamPose {
    const gx = CX - this.sx, gz = -this.sy;
    const len = Math.hypot(gx, gz) || 1;
    const dx = gx / len, dz = gz / len;
    const bx = b.x - CX, by = Math.max(0, b.z), bz = b.y;
    return {
      w: 1, shot: "wall", fov: 46,
      pos: [this.sx - CX - dx * 3, 1.35, this.sy - dz * 3],
      look: [bx * 0.6, by * 0.6 + 1.1 * 0.4, bz * 0.6],
    };
  }

  /** In the air: a camera behind the ball and a little above, easing after it. */
  private chase(i: ShotCamIn, b: ShotCamBall): ShotCamPose {
    const sp = Math.hypot(b.vx, b.vy) || 1;
    const dx = b.vx / sp, dz = b.vy / sp;
    const k = 1 - Math.exp(-7 * Math.max(0, i.dt));
    const wantX = b.x - CX - dx * 5.5, wantY = Math.max(0, b.z) + 2.1, wantZ = b.y - dz * 5.5;
    this.cx += (wantX - this.cx) * k; this.cy += (wantY - this.cy) * k; this.cz += (wantZ - this.cz) * k;
    return {
      w: 1, shot: "chase", fov: 56,
      pos: [this.cx, this.cy, this.cz],
      look: [b.x - CX + dx * 6, Math.max(0, b.z) * 0.8 + 0.8, b.y + dz * 6],
    };
  }

  /** Arriving: low behind the goal, the net in front, the ball coming at the lens. */
  private goalEnd(b: ShotCamBall | null): ShotCamPose {
    const bx = b ? b.x - CX : 0;
    const x = clamp(bx * 0.45, -3.2, 3.2);
    return {
      w: 1, shot: "goalend", fov: 50,
      pos: [x, 1.35, -7.5],
      look: [clamp(bx, -4, 4) * 0.6, GOAL_H * 0.45, 6],
    };
  }
}
