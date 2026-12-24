/**
 * MSS FLIGHT CAMERA (Mikey, 3 Dec 2026, rebuilt after he watched the first try).
 *
 * What Mini Soccer Star does, frame by frame (the six clips he sent): after the
 * kick the camera stays on the KICKER'S side. It is a three-quarter view from
 * behind and above the shot, looking down the way the ball is going, and it
 * follows the ball forward, never cutting round to the goal. The ball crosses
 * the picture as it curls, so the curve can be seen. When the ball is in, the
 * camera is near the goal and the result plays out there.
 *
 * This is the plan for that camera, in plain numbers: pure, no three.js, so a
 * test can run it. It reads the frame the 2D match hands over and says where a
 * camera should stand and look. LOOKS ONLY: it never changes what the match
 * decides, and it ends the moment a new chance starts, so it can never sit on
 * top of play you steer.
 *
 * Pitch metres → three: X = x − CX, Y = z (up), Z = y (out from the goal line).
 * The goal being shot at is on the line Z = 0 (the engine's own frame).
 */
import { CX } from "../../pitch";

export interface ShotCamBall { x: number; y: number; z: number; vx: number; vy: number; vz: number; live: boolean }
export interface ShotCamIn {
  /** The match clock (s). */
  t: number;
  dt: number;
  phase: string;
  ball: ShotCamBall | null;
  goalSide: "us" | "them" | null;
  kind?: string;
}
export interface ShotCamPose {
  /** 0..1: how much of this camera to show over the match's own (1 = all of it). */
  w: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  shot: "follow" | "net";
  /** Lean of the camera into a curl (radians; 0 for a straight ball). */
  roll: number;
}

/** A ball faster than this (m/s), on its way to the goal mouth, starts the film. */
export const SHOT_MIN_SPEED = 13;
/** The camera stands this far behind the ball along its path, and this high (m). */
export const FOLLOW_BACK = 7.5;
export const FOLLOW_HEIGHT = 3.4;
/** How fast the camera catches up with the ball (per s): low, so the ball crosses the picture. */
export const FOLLOW_CATCH = 3.2;
/** After the result is up, the camera stays this long (s), then eases back. */
export const HOLD_AFTER_RESULT_S = 1.5;
/** A goal holds longer (s): the camera goes to the net and the word and confetti play. */
export const HOLD_AFTER_GOAL_S = 2.4;
/** The cut round to the net after a goal eases in over this (s). */
export const NET_IN_S = 0.3;
/** Easing back to the match's own camera (s). */
export const EASE_OUT_S = 0.6;
/** A ball slower than this (m/s) for SETTLE_S, or coming back out of the box, ends the film. */
export const SETTLED_SPEED = 3.5;
export const SETTLE_S = 0.6;
/** The film never runs longer than this (s): a safety, never reached in a normal shot. */
export const MAX_S = 8;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Does this ball start the film? Fast, in the attacking third, heading for (or near) the goal mouth. */
export function isShot(b: ShotCamBall | null): boolean {
  if (!b || !b.live) return false;
  const sp = Math.hypot(b.vx, b.vy, b.vz);
  if (sp < SHOT_MIN_SPEED || b.vy > -2 || b.y > 36) return false;
  const x0 = b.x + (b.vx / -b.vy) * b.y;
  return Math.abs(x0 - CX) <= 7;
}

export class ShotCam {
  private on = false;
  private t0 = 0;
  private resultAt = -1;
  private outAt = -1;
  private slowT = 0;
  /** This shot's film has run: no second film until a new chance starts (the ball is still in flight after a save). */
  private spent = false;
  private cx = 0; private cy = 0; private cz = 0;
  /** The ball's heading, smoothed so a curl bends the view gently. */
  private dx = 0; private dz = -1;
  private goalAt = -1;
  private roll = 0;
  private lastBx = 0;

  get active(): boolean { return this.on; }
  reset(): void { this.spent = false; this.stop(); }
  private stop(): void { this.on = false; this.resultAt = -1; this.outAt = -1; this.slowT = 0; this.goalAt = -1; this.roll = 0; }

  update(i: ShotCamIn): ShotCamPose | null {
    const b = i.ball;
    const struck = i.phase === "flight" || i.phase === "result";
    if (!this.on) {
      if (this.spent) { if (!struck) this.spent = false; return null; }
      if (i.phase === "flight" && isShot(b)) this.start(i, b!);
      else return null;
    }
    const age = i.t - this.t0;
    if (!struck || age > MAX_S || (i.phase === "flight" && !b)) { this.stop(); this.spent = struck; return null; }
    if (i.phase === "result" && this.resultAt < 0) this.resultAt = i.t;
    if (b) this.lastBx = b.x - CX;
    if (i.phase === "result" && i.goalSide && this.goalAt < 0) this.goalAt = i.t;
    // the ball has stopped, or is coming back out (a save and a rebound): hand back to the match's camera
    if (b && age > 0.5 && this.outAt < 0) {
      this.slowT = Math.hypot(b.vx, b.vy, b.vz) < SETTLED_SPEED ? this.slowT + i.dt : 0;
      if (this.slowT >= SETTLE_S || (b.vy > 2 && b.y > 4)) this.outAt = i.t;
    }
    if (this.resultAt >= 0 && this.outAt < 0 && i.t - this.resultAt >= (this.goalAt >= 0 ? HOLD_AFTER_GOAL_S : HOLD_AFTER_RESULT_S)) this.outAt = i.t;
    const w = this.outAt >= 0 ? clamp(1 - (i.t - this.outAt) / EASE_OUT_S, 0, 1) : 1;
    if (w <= 0) { this.stop(); this.spent = true; return null; }
    const pose = this.follow(i, b);
    // a goal: the camera goes to the net, from the side the ball went in, to see the net move and the word
    if (this.goalAt >= 0) {
      const m = clamp((i.t - this.goalAt) / NET_IN_S, 0, 1), e = m * m * (3 - 2 * m);
      const side = this.lastBx >= 0 ? 1 : -1;
      const net = { pos: [side * 10.5, 2.4, 9] as [number, number, number], look: [this.lastBx * 0.4, 1.2, -0.4] as [number, number, number], fov: 50 };
      for (let k = 0; k < 3; k++) { pose.pos[k] += (net.pos[k] - pose.pos[k]) * e; pose.look[k] += (net.look[k] - pose.look[k]) * e; }
      pose.fov += (net.fov - pose.fov) * e;
      if (e >= 1) pose.shot = "net";
    }
    pose.w = w;
    return pose;
  }

  private start(i: ShotCamIn, b: ShotCamBall): void {
    this.on = true; this.t0 = i.t; this.resultAt = -1; this.outAt = -1; this.slowT = 0;
    const sp = Math.hypot(b.vx, b.vy) || 1;
    this.dx = b.vx / sp; this.dz = b.vy / sp;
    // the camera starts where the kicker's side view already is: behind and above the ball
    this.cx = b.x - CX - this.dx * FOLLOW_BACK; this.cy = FOLLOW_HEIGHT; this.cz = b.y - this.dz * FOLLOW_BACK;
  }

  /** Behind and above the ball, looking the way it is going, easing after it. */
  private follow(i: ShotCamIn, b: ShotCamBall | null): ShotCamPose {
    if (b) {
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 2) {
        const kd = 1 - Math.exp(-4 * Math.max(0, i.dt));
        this.dx += (b.vx / sp - this.dx) * kd; this.dz += (b.vy / sp - this.dz) * kd;
        const l = Math.hypot(this.dx, this.dz) || 1; this.dx /= l; this.dz /= l;
      }
      // lean into the curl: how fast the ball's heading is turning, smoothed (a straight ball leans nothing)
      const turn = (b.vx / sp) * this.dz - (b.vy / sp) * this.dx;
      this.roll += (clamp(turn * 0.9, -0.12, 0.12) - this.roll) * (1 - Math.exp(-6 * Math.max(0, i.dt)));
      const k = 1 - Math.exp(-FOLLOW_CATCH * Math.max(0, i.dt));
      const bx = b.x - CX, bz = b.y, bz2 = Math.max(0, b.z);
      this.cx += (bx - this.dx * FOLLOW_BACK - this.cx) * k;
      this.cy += (FOLLOW_HEIGHT + bz2 * 0.3 - this.cy) * k;
      this.cz += (bz - this.dz * FOLLOW_BACK - this.cz) * k;
      return {
        w: 1, shot: "follow", fov: 52, roll: this.roll,
        pos: [this.cx, this.cy, this.cz],
        look: [bx + this.dx * 6, bz2 * 0.6 + 0.9, bz + this.dz * 6],
      };
    }
    return { w: 1, shot: "follow", fov: 52, roll: 0, pos: [this.cx, this.cy, this.cz], look: [this.cx + this.dx * 12, 1.2, this.cz + this.dz * 12] };
  }
}
