/**
 * PRO CLUBS CAMERA — the third-person "be the player" camera of FIFA / EA FC
 * Pro Clubs: behind and above ONE man, following his run, looking up the
 * pitch the way he attacks, with the ball pulled into the frame when it is
 * coming to him. Harry, 2 Dec 2026: "which we need to put into the game anyway".
 *
 * Pure and reusable: no three.js. Feed it the man, the ball and where he
 * attacks each frame; it hands back a camera position and a look-at point in
 * PITCH metres (play3d's frame: x across, y out from the goal line, z up).
 * Convert with `toThree` for a play3d scene (X = x − CX, Y = z, Z = y).
 *
 * First use: the goal recreations (/star-goal-recreate2-dev). Not wired into
 * the career game yet.
 */

export interface ProClubsCamTune {
  /** Metres behind him. */
  back: number;
  /** Metres up. */
  up: number;
  /** The look point: metres ahead of him, at this height. */
  ahead: number;
  lookUp: number;
  /** How far the look point leans to the ball (0..1) when the ball is within `ballRange` m. */
  ballLean: number;
  ballRange: number;
  /** How much his own run turns the camera (0 = always faces the attack, 1 = always behind his run). */
  runFollow: number;
  /** Smoothing rates (1/s): position, look point, heading. */
  posRate: number;
  lookRate: number;
  turnRate: number;
  /** Field of view (degrees) for a tall phone picture and a wide one. */
  fovTall: number;
  fovWide: number;
}

/** The EA FC Pro Clubs default ("Pro Clubs: Classic"), measured by eye: about 6 m back, 3 m up, the head a third down the picture. */
export const PRO_CLUBS_CAM: ProClubsCamTune = {
  back: 7.0, up: 3.3, ahead: 9, lookUp: 1.0,
  ballLean: 0.35, ballRange: 30, runFollow: 0.35,
  posRate: 5, lookRate: 6, turnRate: 3.2,
  fovTall: 62, fovWide: 48,
};

export interface ProClubsCamInput {
  /** The man (pitch metres) and his velocity (m/s). */
  you: { x: number; y: number; vx: number; vy: number };
  ball: { x: number; y: number; z: number };
  /** Where he attacks (the goal centre). */
  attack: { x: number; y: number };
}

export interface ProClubsCamState {
  heading: number;
  pos: { x: number; y: number; z: number };
  look: { x: number; y: number; z: number };
  started: boolean;
}

export function makeProClubsCam(): ProClubsCamState {
  return { heading: -Math.PI / 2, pos: { x: 0, y: 0, z: 0 }, look: { x: 0, y: 0, z: 0 }, started: false };
}

const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** The heading he would want now: towards the attack, turned partly with his run. */
export function proClubsHeading(i: ProClubsCamInput, tune: ProClubsCamTune = PRO_CLUBS_CAM): number {
  const toGoal = Math.atan2(i.attack.y - i.you.y, i.attack.x - i.you.x);
  const sp = Math.hypot(i.you.vx, i.you.vy);
  if (sp < 1.2) return toGoal;
  const run = Math.atan2(i.you.vy, i.you.vx);
  // never swing more than 70° off the attack (a run across the box keeps the goal in the picture)
  const d = Math.max(-1.22, Math.min(1.22, wrap(run - toGoal)));
  return toGoal + d * tune.runFollow * Math.min(1, sp / 5);
}

/** One frame: moves the state and returns the camera (pitch metres). */
export function stepProClubsCam(s: ProClubsCamState, i: ProClubsCamInput, dt: number, tune: ProClubsCamTune = PRO_CLUBS_CAM) {
  const want = proClubsHeading(i, tune);
  if (!s.started) s.heading = want;
  else s.heading = wrap(s.heading + wrap(want - s.heading) * ease(tune.turnRate, dt));
  const fx = Math.cos(s.heading), fy = Math.sin(s.heading);
  const pos = { x: i.you.x - fx * tune.back, y: i.you.y - fy * tune.back, z: tune.up };
  let look = { x: i.you.x + fx * tune.ahead, y: i.you.y + fy * tune.ahead, z: tune.lookUp };
  const bd = Math.hypot(i.ball.x - i.you.x, i.ball.y - i.you.y);
  if (bd > 1.5 && bd < tune.ballRange) {
    const k = tune.ballLean * (1 - bd / tune.ballRange);
    look = { x: look.x + (i.ball.x - look.x) * k, y: look.y + (i.ball.y - look.y) * k, z: look.z + (Math.min(i.ball.z, 4) - look.z) * k };
  }
  if (!s.started) { s.pos = pos; s.look = look; s.started = true; }
  else {
    const kp = ease(tune.posRate, dt), kl = ease(tune.lookRate, dt);
    s.pos = { x: s.pos.x + (pos.x - s.pos.x) * kp, y: s.pos.y + (pos.y - s.pos.y) * kp, z: s.pos.z + (pos.z - s.pos.z) * kp };
    s.look = { x: s.look.x + (look.x - s.look.x) * kl, y: s.look.y + (look.y - s.look.y) * kl, z: s.look.z + (look.z - s.look.z) * kl };
  }
  return { pos: s.pos, look: s.look, heading: s.heading };
}

/** Pitch metres → a play3d three.js point. */
export function toThree(p: { x: number; y: number; z: number }, cx: number): [number, number, number] {
  return [p.x - cx, p.z, p.y];
}

/** The field of view for a picture this shape. */
export function proClubsFov(aspect: number, tune: ProClubsCamTune = PRO_CLUBS_CAM): number {
  return aspect < 0.8 ? tune.fovTall : tune.fovWide;
}
