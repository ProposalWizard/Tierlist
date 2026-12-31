/**
 * YOUR VOLLEY AND YOUR HEADER, in the 3D match. Pictures only: when the cross gets to you, how well you timed it and where the
 * ball goes are the match's own. This says which move he makes, where in it he is, and where he must stand so that his boot or
 * his forehead is on the ball at the very spot the match has it. (Until 28 Dec 2026 he only walked while the ball flew off.)
 *
 * Measured on a man whose leg is `LEG` long; everything goes with the man's own leg, so a man of any height fits.
 * Pure (no three.js): tests/star/airStrike.mts.
 */
export type AirClip = "volley" | "bicycle_kick" | "header_stand" | "header_diving";
/** The leg (hip to ankle, m) of the man these were measured on. */
export const AIR_LEG = 0.756;
export interface AirMove {
  /** The ball's middle from his root when he hits it (m): to his left, up, in front. */
  ball: [number, number, number];
  /** With his boot: the ankle from the ball's middle (m, his own directions). */
  ankle?: [number, number, number];
  /** How far he may be lifted, or held lower, to get to it (m). */
  up: number; down: number;
  /** His feet are off the grass this long before and after the hit (s). */
  off: number;
  /** He has his back to the goal. */
  back?: boolean;
}
export const AIR_MOVES: Record<AirClip, AirMove> = {
  volley: { ball: [0.13, 0.66, 0.8], ankle: [-0.03, -0.1, -0.21], up: 0.35, down: 0, off: 0.22 },
  bicycle_kick: { ball: [-0.2, 1.83, -0.31], up: 0.3, down: 0.6, off: 0.3, back: true },
  header_stand: { ball: [0, 1.92, 0.5], up: 0.62, down: 0.26, off: 0.32 },
  header_diving: { ball: [0, 1.22, 0.95], up: 0.5, down: 0.45, off: 0.2 },
};
export const AIR_HIT = {
  /** He starts into it at most this long before the ball gets there (s). */
  lead: 0.5,
  /** On time, he is this short of the hit as the ball gets to him (s of the clip): the match's freeze is then on the contact itself. */
  lag: 0.03,
  /** The leg is brought onto the ball over this long before the hit, and let go after (s of the clip). */
  meet: 0.13, leave: 0.1,
  /** Missed: this far past the hit, then back to this far short of it (s of the clip). */
  over: 0.06, again: 0.12,
  /** A header held too long: he waits in the air this long after the ball got to him, then comes down whatever you do (s). */
  hang: 0.13,
};
/** Which move: `move` is the match's own pick (lib/star/aerialMoves.ts), `z` how high the ball is met (m). */
export function airClipFor(kind: string, move: string | null | undefined, z: number): AirClip | null {
  if (kind === "volley") return move === "bicycle" || move === "scorpion" ? "bicycle_kick" : "volley";
  if (kind === "header") return move === "divingHeader" || (!move && z < 1.3) ? "header_diving" : "header_stand";
  return null;
}
/** Where in the clip he is with the ball `left` s away from him. Late on it: he comes down again. */
export const airClipAt = (contact: number, left: number, swings = false): number => {
  if (left >= 0) return Math.max(0, contact - AIR_HIT.lag - left);
  // a header held past the ball: no man hangs in the air. He comes down at his own pace, his arms with him (until 30 Dec 2026 he hung there, arms out, for as long as you held)
  if (!swings) return contact - AIR_HIT.lag + Math.max(0, -left - AIR_HIT.hang);
  // let go of too late: the leg goes a little past the ball it has missed, then is drawn back for the one the match gives him, so the boot comes at it from behind, never back through it
  const e = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); }, o = AIR_HIT.over, k = AIR_HIT.again;
  return contact - AIR_HIT.lag + (AIR_HIT.lag + o) * e(-left / 0.08) - (o + k) * e((-left - 0.08) / 0.26);
};
/** ...and while the match holds the ball on his boot: `held` s to go of `total`, from where he was in it (`from`). At once at the ball, then he leans on it. */
export const airHitAt = (contact: number, held: number, total: number, from = contact - AIR_HIT.lag): number => { const u = total > 0.01 ? Math.max(0, Math.min(1, held / total)) : 0; return contact - (contact - from) * u * u * u; };
/** Where his root goes for the hit (pitch m), facing `yaw` (0 = towards +y, + to his left), and how far he is lifted. `size`: his leg against AIR_LEG; `left`: off his left foot; `more`: the drawn ball's radius over the 11 cm these were measured with. */
export function airStand(clip: AirClip, ball: { x: number; y: number; z: number }, yaw: number, size: number, left = false, more = 0): { x: number; y: number; up: number } {
  const m = AIR_MOVES[clip], [r, h, f] = m.ball, l = (left ? -r : r) * size, a = f * size + (m.back ? -more : more), c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: ball.x - (l * c + a * s), y: ball.y - (-l * s + a * c), up: Math.max(-m.down * size, Math.min(m.up * size, ball.z - h * size - (m.ankle ? 0.35 * size : 0))) };
}
/** Where his ankle goes, from the ball's middle (m, his own directions): behind the ball, so that the boot stops at its skin. */
export function airAnkle(clip: AirClip, size: number, left = false, more = 0): [number, number, number] {
  const a = AIR_MOVES[clip].ankle ?? [0, 0, 0], d = Math.hypot(...a) || 1, k = size + more / d;
  return [a[0] * k * (left ? -1 : 1), a[1] * k, a[2] * k];
}
/** How much of that lift he has, `t` s from the hit (before: below 0): up and down again, nothing with his feet on the grass. */
export const airLift = (clip: AirClip, t: number): number => Math.max(0, 1 - (t / AIR_MOVES[clip].off) ** 2);
/** How much of the way his boot is brought to the ball, `t` s from the hit. */
export const airMeet = (t: number): number => { const v = Math.max(0, 1 - (t < 0 ? -t / AIR_HIT.meet : t / AIR_HIT.leave)); return v * v * (3 - 2 * v); };
