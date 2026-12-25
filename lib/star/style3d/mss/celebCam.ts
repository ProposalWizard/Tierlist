/**
 * MSS CELEBRATION CLOSE-UP (Mikey, 3 Dec 2026).
 *
 * Seen in the Mini Soccer Star clips: after a goal the camera comes in on the
 * scorer for his celebration. In the 3D match since 25 Dec 2026: the match
 * camera (../gameCam.ts) shows the ball in the net first, then this one takes
 * over and goes with him to the corner. Here a level camera stands on the match camera's
 * side of him, so he is seen from the side the celebration
 * clips were made to be watched from (the name on the shirt faces the match
 * camera). It eases in, holds while the celebration lasts, and eases out.
 *
 * Pure, no three.js. LOOKS ONLY: it only ever moves the picture's camera.
 */
export interface CelebIn {
  /** The match clock (s). */
  t: number;
  /** The 2D match's own celebration is on (EngineFrame.celebrating). */
  celebrating: boolean;
  /** Where the match camera is now (three coordinates). */
  cam: [number, number, number];
  /** The scorer's head (three coordinates), or null when he is not on screen. */
  head: [number, number, number] | null;
  /** Seconds left of the celebration (the crowd cut starts near the end). */
  left?: number;
  /** Switch the crowd cut on. */
  crowd?: boolean;
}
export interface CelebPose {
  /** 0..1: how much of this camera to show over the match's own. */
  w: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Which view this frame is: the close-up on him, or the cut to the crowd. */
  view: "closeup" | "crowd";
}

/** How far from his head the close-up stands (m). */
export const CELEB_DISTANCE = 4.6;
/** The ball in the net is looked at for this long (s) before the camera leaves it for him. */
export const CELEB_WAIT_S = 0.75;
export const CELEB_IN_S = 0.65;
export const CELEB_OUT_S = 0.5;
export const CELEB_FOV = 38;
/** The crowd cut: this many seconds before the celebration ends, for this long, from a camera low on the touchline. */
export const CROWD_FROM_LEFT_S = 1.1;
export const CROWD_FOV = 56;

const ease = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

export class CelebCam {
  private t0 = -1;
  private outAt = -1;
  private lastW = 0;
  private lastHead: [number, number, number] | null = null;

  get active(): boolean { return this.t0 >= 0; }
  reset(): void { this.t0 = -1; this.outAt = -1; this.lastW = 0; this.lastHead = null; }

  update(i: CelebIn): CelebPose | null {
    if (i.celebrating && i.head) {
      if (this.t0 < 0) { this.t0 = i.t; this.outAt = -1; }
      this.lastHead = i.head;
    } else if (this.t0 >= 0 && this.outAt < 0) this.outAt = i.t;
    if (this.t0 < 0 || !this.lastHead) return null;
    let w = ease((i.t - this.t0 - CELEB_WAIT_S) / CELEB_IN_S);
    if (this.outAt >= 0) w = Math.min(w, ease(1 - (i.t - this.outAt) / CELEB_OUT_S));
    if (this.outAt >= 0 && i.t - this.outAt >= CELEB_OUT_S) { this.reset(); return null; }
    this.lastW = w;
    const h = i.head ?? this.lastHead;
    // on the match camera's own side of him (so the shirt faces it), but LOW: a level camera, not one looking down
    // on his head. CELEB_DISTANCE out along the ground, a little above his head, looking at his chest.
    let hx = i.cam[0] - h[0], hz = i.cam[2] - h[2];
    const hl = Math.hypot(hx, hz);
    if (hl < 0.01) { hx = 0; hz = 1; } else { hx /= hl; hz /= hl; }
    const dist = CELEB_DISTANCE;
    // the crowd cut: near the end the camera goes low beside him and looks up at the stand behind the goal
    if (i.crowd && i.left !== undefined && i.left <= CROWD_FROM_LEFT_S && i.celebrating) {
      return { w, view: "crowd", pos: [h[0] + hx * 2.2, 0.9, h[2] + hz * 2.2], look: [h[0] - hx * 14, 4.2, h[2] - hz * 14], fov: CROWD_FOV };
    }
    return {
      w, view: "closeup",
      pos: [h[0] + hx * dist, h[1] + 0.25, h[2] + hz * dist],
      look: [h[0], h[1] - 0.45, h[2]],
      fov: CELEB_FOV,
    };
  }
}
