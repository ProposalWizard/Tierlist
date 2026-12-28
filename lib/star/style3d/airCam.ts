/**
 * THE HEADER AND VOLLEY CAMERA'S NUMBERS, on their own.
 * No imports: the match itself reads two of them (CanvasMatch.tsx), and it must not load the 3D camera to do so
 * (the career's first download; scripts/size-guard.mjs). gameCam.ts uses them and passes them on.
 */

/**
 * A CROSS TO YOU (headers and volleys). The picture opens on the man who crosses it, travels in ahead of the ball and
 * stands still on the chance's own view (you, the goal, room for the ball to come down in) before you hit it. On the
 * way in it stands further back while the ball is still far from you, so the ball is seen coming.
 */
export const AIR = {
  /** The chance's own view has the ball in it from this long before it reaches you (s). */
  lateS: 0.24,
  /** In a build-up the camera goes to the man who will cross it this long before he does (s); without one there is AIR_LAB_PRE_S (CanvasMatch). */
  beforeS: 0.7,
  /** From the crosser to you: done by this share of the cross. */
  inBy: 0.7,
  /** The furthest back it stands for the ball: you, share of the height. */
  minShare: 0.075,
  /** The crosser stands this far towards his own side of the picture as he strikes it, so it already looks in at the box. */
  openNx: 0.45, openElev: 37, openFr: 0.56,
  /** How closely the camera keeps to that way in (s). */
  s: 0.13,
  /** Out of the build-up's own view it starts this softly (s), for this long (s). */
  softS: 0.4, softFor: 0.35,
};
