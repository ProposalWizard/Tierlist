/**
 * THE KICK ON THE RUN (lib/star/carry.ts), FROM THE PULL TO THE BALL. While you pull back, time is slow and he is on his way into
 * the kick: the last bound, his leg drawn back, his shoulders coming round to where you aim. Letting go puts his standing foot down
 * and brings the leg through, so that the boot is on the ball in the last picture before it goes. All of it is one clip (kick_r or
 * kick_l) played through once, never a pose held. How he stands to the ball is the clip's own stride (engineView's `strode`).
 * Pure (no three.js): tests/star/carryKick.mts. The follow-through and the step out of it are every kick's (kickPlay.ts).
 */
export const CARRY_KICK = {
  /** The run turns into the clip here (s before the boot meets the ball: his last push off the kicking foot), over this long (s). */
  enter: 0.4, fade: 0.16,
  /** The pull brings him this near to the ball (s before contact): a soft one, and at full power (the leg further back); `snap` of the way at once (over about `tau` s), the rest in slow motion, there after `slow` s. */
  soft: 0.1, hard: 0.15, snap: 0.45, tau: 0.12, slow: 0.8,
  /** He gets from where he ran to his place behind the ball in about this long (s); his body comes round to the aim at this rate (1/s), this far at most (radians). */
  place: 0.52, round: 7, most: 1.1,
  /** From letting go to the ball: this long (s). The leg is already back, so a hard one takes it at `pace` (clip s a second); a snatched pull goes quicker, never later than `longest`. */
  least: 0.075, longest: 0.105, pace: 1.6,
  /** The leg is this much quicker at the ball than as it sets off. */
  whip: 1.45,
  /** Pulled in the middle of a trick: the rest of the trick goes at this pace (time is at 0.3), so his boots get to the ball. */
  finish: 0.75,
  /** His balancing arm against the capture's: this much lower, and this much more bend at the elbow (degrees). */
  armDown: 24, elbow: 55,
  /** He takes it with the other foot when that saves him this much going round the ball (m). */
  swap: 0.3,
  /** His chest up against the clip's own lean, degrees: running with the ball, and coming into the kick (less at the end: the clip comes up by itself). */
  tallRun: 9, tallKick: 12, tallEnd: 2,
};
type C = typeof CARRY_KICK;

/** Seconds of clip still to go to the ball, `age` seconds into a pull of this power: his legs go on in slow motion, and a long pull still creeps nearer. */
export function pullBack(age: number, power: number, K: C = CARRY_KICK): number {
  const to = K.soft + (K.hard - K.soft) * Math.max(0, Math.min(1, power));
  const a = Math.max(0, age);
  return to + (K.enter - to) * (K.snap * Math.exp(-a / K.tau) + (1 - K.snap) * Math.max(0, 1 - a / K.slow)) - 0.015 * (1 - Math.exp(-Math.max(0, a - K.slow)));
}
/** How long the leg takes from there (s): the match holds the ball this long (CanvasMatch: a kick on the run). */
export const throughS = (back: number, K: C = CARRY_KICK): number => Math.min(K.longest, Math.max(K.least, back / K.pace));
/** After letting go with `back` s of clip to go: what is still to go with `left` of `total` seconds left. */
export function through(back: number, left: number, total: number, K: C = CARRY_KICK): number {
  if (left <= 0) return 0;
  const u = 1 - Math.min(1, left / Math.max(1e-3, total)), a = 2 / (1 + K.whip); // the pace goes from a to a * whip
  return back * (1 - (a * u + (1 - a) * u * u));
}
/** How much of the way he still has to his place behind the ball. */
export const placeLeft = (age: number, K: C = CARRY_KICK): number => { const u = Math.max(0, Math.min(1, age / K.place)); return 1 - u * u * (3 - 2 * u); };
/** The way he faces for this aim: round to it, but never further than a man can turn on the run. */
export function facesAim(run: number, aim: number | null, K: C = CARRY_KICK): number {
  if (aim === null) return run;
  let d = aim - run;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return run + Math.max(-K.most, Math.min(K.most, d));
}
