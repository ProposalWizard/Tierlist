/**
 * YOUR KICK IN THE 3D MATCH, FROM THE TAP TO THE NEXT STEP: which moment of the kick's clip shows at each moment.
 *
 * The 2D match strikes the ball and then holds the picture for a moment (matchFeel.ts: the wind-up and the freeze) before
 * it goes. The 3D used to start the swing as the ball left, so the boot was always late. The match now says how long is
 * left (EngineFrameFigure.kickIn), and the swing is timed backwards from it: the leg comes in, the boot is on the ball in
 * the last picture before it goes, and the follow-through plays out in full into his next step.
 * Pure (no three.js): tests/star/kickFeel.mts.
 */
export const KICK_PLAY = {
  /** Clip seconds a second into the ball, about (a kicking leg is quicker than the capture's); above 1 the boot is at its fastest as it meets it. */
  rate: 1.7, whip: 1.6,
  /** Not seen until now: the swing is picked up this long before the ball (s of clip), by how long the match waits. */
  backMin: 0.1, backMax: 0.26, backPerHold: 1.5,
  /** The match's own wait at the ball, before it is known: from a tap to full power (s). */
  waitMin: 0.02, waitPower: 0.145,
  /** Out of the kick no later than this after the ball (s of clip), his kicking foot about to land (`outEarly` s before the next step's landing). */
  outAfter: 0.5, outEarly: 0.14, outFade: 0.18,
  /** He gets into that step's pace at this rate and slows at this rate (1/s). */
  outInto: 9, outSlow: 1.7,
  /** The 2D's spot for you moves faster than this (m/s): you go with it again, the difference closing at this rate (1/s). */
  joinAbove: 0.6, joinRate: 2.5,
};
type P = typeof KICK_PLAY;

/** The clip's time with `left` seconds to go before the ball leaves: held at `held`, then into the ball, at `contact` when left is 0. */
export function swingTime(contact: number, held: number, left: number, total: number, K: P = KICK_PLAY): number {
  const back = contact - held;
  if (back <= 0 || left <= 0) return contact;
  const whip = Math.min(Math.max(total, 1e-3), back / K.rate);
  if (left >= whip) return held;
  return contact - back * (1 - Math.pow(1 - left / whip, K.whip));
}
/**
 * While the strike screen waits he stands SETTLED: on his standing leg beside the ball, that sole flat, the kicking foot just off the
 * grass behind the ball (it was a held backswing: on a phone the sole of that boot filled the picture). Seconds of clip before contact.
 * `back`: how far the leg is drawn back after the tap. Small, because the camera is right behind it.
 */
export const SETTLED: Record<string, { set: number; back: number }> = {
  kick_r: { set: 0.026, back: 0.045 }, kick_l: { set: 0.026, back: 0.045 }, pass_inside: { set: 0.05, back: 0.068 },
};
/** The clip time of that pose. */
export const settledAt = (clip: string, contact: number): number => contact - (SETTLED[clip] ?? SETTLED.kick_r).set;
/** Seconds the leg takes through to the ball, once drawn back, at most. */
const THROUGH_S = 0.11;
/** From settled: drawn back, then into the ball, there when `left` is 0. */
export function settledSwing(clip: string, contact: number, left: number, total: number, K: P = KICK_PLAY): number {
  if (left <= 0) return contact;
  // (no time to draw it back in a short wait: straight through from where it is)
  const { set, back: far } = SETTLED[clip] ?? SETTLED.kick_r, room = Math.max(0, Math.min(1, (total - 0.12) / 0.08));
  const back = set + (far - set) * room, through = Math.min(THROUGH_S, total * (1 - 0.45 * room));
  if (left < through) return contact - back * (1 - Math.pow(1 - left / through, K.whip));
  const e = Math.max(0, Math.min(1, (total - left) / Math.max(1e-3, total - through)));
  return contact - set - (back - set) * e * e * (3 - 2 * e);
}
/** Where to pick the swing up when he was not in the picture a moment ago (the strike screen covered him). */
export function swingFrom(contact: number, hold: number, K: P = KICK_PLAY): number {
  return Math.max(0, contact - Math.min(K.backMax, Math.max(K.backMin, hold * K.backPerHold)));
}
/** The match's wait at the ball for an aim this hard, before the ball has been struck. */
export const waitFor = (power: number, K: P = KICK_PLAY): number => K.waitMin + K.waitPower * Math.max(0, Math.min(1, power));

/**
 * When the kick hands over to a step: as the kicking foot comes down to its first landing after the ball, never later than
 * `outAfter` (the capture's man stops there and stands; ours goes on).
 */
export function landTime(contact: number, dur: number, plants?: [number, number][], K: P = KICK_PLAY): number {
  const land = plants?.find(([a]) => a > contact + 0.1)?.[0] ?? dur;
  return Math.max(contact + 0.2, Math.min(contact + K.outAfter, land - K.outEarly, dur - 0.05));
}

/** The pace of the steps after a kick (m/s). */
export const OUT_PACE = 1.6;
/** Those steps: his pace now, and whether he is still getting into it. */
export interface OutStep { v: number; into: boolean }
/** One picture of them: into a walk, then slower to a stand. */
export function outStep(o: OutStep, dt: number, K: P = KICK_PLAY): OutStep {
  if (o.into) { const v = o.v + (OUT_PACE - o.v) * (1 - Math.exp(-dt * K.outInto)); return { v, into: Math.abs(v - OUT_PACE) > 0.12 }; }
  const v = o.v * Math.exp(-dt * K.outSlow);
  return { v: v < 0.3 ? 0 : v, into: false };
}
