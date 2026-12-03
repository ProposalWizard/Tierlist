/**
 * MSS CELEBRATION CLOSE-UP (Mikey, 3 Dec 2026).
 *
 * Seen in the Mini Soccer Star clips: after a goal the camera comes in on the
 * scorer for his celebration. Here the match camera is moved in on his head
 * along its own line of sight, so he is seen from the side the celebration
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
}
export interface CelebPose {
  /** 0..1: how much of this camera to show over the match's own. */
  w: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}

/** How far from his head the close-up stands (m). */
export const CELEB_DISTANCE = 3.4;
export const CELEB_IN_S = 0.5;
export const CELEB_OUT_S = 0.5;
export const CELEB_FOV = 34;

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
    let w = ease((i.t - this.t0) / CELEB_IN_S);
    if (this.outAt >= 0) w = Math.min(w, ease(1 - (i.t - this.outAt) / CELEB_OUT_S));
    if (this.outAt >= 0 && i.t - this.outAt >= CELEB_OUT_S) { this.reset(); return null; }
    this.lastW = w;
    const h = i.head ?? this.lastHead;
    // along the camera's own line of sight to his head, CELEB_DISTANCE away (never further out than it already is)
    const dx = i.cam[0] - h[0], dy = i.cam[1] - h[1], dz = i.cam[2] - h[2];
    const d = Math.hypot(dx, dy, dz) || 1;
    const dist = Math.min(d, CELEB_DISTANCE);
    return {
      w,
      pos: [h[0] + (dx / d) * dist, Math.max(0.6, h[1] + (dy / d) * dist), h[2] + (dz / d) * dist],
      look: [h[0], h[1] - 0.12, h[2]],
      fov: CELEB_FOV,
    };
  }
}
