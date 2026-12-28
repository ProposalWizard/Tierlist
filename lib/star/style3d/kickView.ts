/**
 * THE KICK SCREEN'S CAMERA (Harry, 28 Dec 2026, picked from pictures: "1"): just the ball. The whole ball lies on the grass in
 * the middle, the goal and the keeper (or, for a pass, where it is going) behind it. Your player is not in it, nothing
 * grows or pushes in, and you tap that ball. The camera eases in from the aim and is out again as he strikes, so the kick
 * itself is seen from the play distance. Looks only: the spot you pick, and what comes of it, are the match's own.
 * Written in plain numbers so tests/star/kickCam.mts can check every ball, screen and foot.
 */
export const KICK_CAM = {
  /** The ball across: this share of the picture's width, and at most this of its height; its middle this far down the picture. */
  ballW: 0.36, ballH: 0.275, ballFr: 0.585,
  /** How far down the lens looks at the ball (degrees), and the lens: as wide as both posts need, from, to (degrees). On a wide screen never so open that the edges stretch: this much across, unless the narrowest was that already. */
  elev: 17, fov: [55, 82] as [number, number], across: 82, narrow: 46,
  /** Posts stand no nearer the side of the picture than this. */
  goalIn: 0.8,
  /** A goal further off than this (m), or further round from the aim than this (degrees), is not in it: it shows where the ball is going. */
  goalFar: 40, goalOff: 30,
  /** An aim inside the posts, or this little outside one (degrees), is a shot: the goal stands in the middle. Any other looks where the ball is going, with a goal beside it brought to within this of the middle (degrees), so it is whole or not there. */
  wide: 8, beside: 11,
  /** In from the aim, and out from the tap (s). */
  inS: 0.35, outS: 0.3,
};
export type KickCam = typeof KICK_CAM;
export interface KickPose { pos: [number, number, number]; look: [number, number, number]; fov: number; /** the ball across, share of the height */ ball: number; goal: boolean }
type P2 = { x: number; y: number };
const RAD = Math.PI / 180, CX = 34, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** `ball`, `dir` (the aim): pitch metres, the goal line at y 0. `r`: the drawn ball's radius. Positions come back as pitch x, up, pitch y. */
export function kickCam(ball: P2, dir: P2, r: number, aspect: number, K: KickCam = KICK_CAM): KickPose {
  const l = Math.hypot(dir.x, dir.y) || 1, aim = Math.atan2(dir.x / l, -dir.y / l), toGoal = Math.atan2(CX - ball.x, ball.y), off = wrap(toGoal - aim);
  const goal = Math.hypot(CX - ball.x, ball.y) < K.goalFar && Math.abs(off) < K.goalOff * RAD;
  const posts = [-3.66, 3.66].map((p) => wrap(Math.atan2(CX + p - ball.x, ball.y) - aim)), shot = goal && Math.min(...posts) < K.wide * RAD && Math.max(...posts) > -K.wide * RAD;
  const yaw = shot ? toGoal : goal ? aim + Math.sign(off) * Math.max(0, Math.abs(off) - K.beside * RAD) : aim, dx = Math.sin(yaw), dy = -Math.cos(yaw);
  const wide = goal ? Math.max(...[-3.66, 3.66].map((p) => { const x = CX + p - ball.x, y = -ball.y, ahead = x * dx + y * dy + 1; return ahead > 0.5 ? Math.abs((x * -dy + y * dx) / ahead) : 9; })) / K.goalIn : 0;
  const cap = Math.max(Math.tan((K.narrow * RAD) / 2), Math.tan((K.across * RAD) / 2) / aspect), most = Math.min(cap, Math.tan((K.fov[1] * RAD) / 2)), share = Math.min(K.ballH, K.ballW * aspect), e = K.elev * RAD, bar = Math.max(1, Math.hypot(CX - ball.x, ball.y) - 4 * Math.abs(Math.sin(toGoal)));
  let t = Math.min(most, Math.max(Math.tan((K.fov[0] * RAD) / 2), wide / aspect)), d = 0, tilt = 0;
  for (;;) {
    d = r / (share * t); tilt = e - Math.atan((K.ballFr - 0.5) * 2 * t);
    // ...and the bar under the top of the picture
    if (!goal || t >= most || Math.tan(tilt + Math.atan((2.55 - r - d * Math.sin(e)) / (bar + d))) < 0.97 * t) break;
    t = Math.min(most, t * 1.03);
  }
  const pos: [number, number, number] = [ball.x - dx * d * Math.cos(e), r + d * Math.sin(e), ball.y - dy * d * Math.cos(e)];
  return { pos, look: [pos[0] + dx * Math.cos(tilt), pos[1] - Math.sin(tilt), pos[2] + dy * Math.cos(tilt)], fov: (2 * Math.atan(t)) / RAD, ball: share, goal };
}

/**
 * TURN YOUR HEAD (Harry, 28 Dec 2026: "the ability to turn your head a certain amount each way (improved by vision stat)").
 * It shows more; the kick is the same kick. The ball stays on its spot on the grass. When the turn would take it out of the
 * picture you step round it a little, so more than half of it is always there.
 */
export const LOOK = {
  /** Each way (degrees) at Vision 40 and at 99, evenly in between; up and down. */
  lo: 15, hi: 45, from: 40, to: 99, up: 9,
  /** The ball's middle comes no nearer the side of the picture than this. */
  keep: 0.86,
  /** …nor further round than this (degrees): out there a wide lens pulls it out of round. */
  round: 24,
  /** How quickly the head follows the finger and comes back (s). */
  s: 0.16,
};
export const lookMax = (vision: number): number => LOOK.lo + (LOOK.hi - LOOK.lo) * Math.max(0, Math.min(1, ((Number.isFinite(vision) ? vision : 55) - LOOK.from) / (LOOK.to - LOOK.from)));
/** The kick camera with your head turned `yaw` (+ = right) and `pitch` (+ = up), degrees. */
export function lookRound(p: KickPose, ball: P2, yaw: number, pitch: number, aspect: number): KickPose {
  if (!yaw && !pitch) return p;
  const edge = Math.min(LOOK.round * RAD, Math.atan(LOOK.keep * Math.tan((p.fov / 2) * RAD) * aspect)), y = yaw * RAD, step = Math.sign(y) * Math.max(0, Math.abs(y) - edge);
  const turn = (x: number, z: number, a: number): [number, number] => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
  const [ox, oz] = turn(p.pos[0] - ball.x, p.pos[2] - ball.y, step), [lx, lz] = turn(p.look[0] - p.pos[0], p.look[2] - p.pos[2], y);
  const flat = Math.hypot(lx, lz) || 1, up = Math.atan2(p.look[1] - p.pos[1], flat) + pitch * RAD, pos: [number, number, number] = [ball.x + ox, p.pos[1], ball.y + oz];
  return { ...p, pos, look: [pos[0] + (lx / flat) * Math.cos(up), pos[1] + Math.sin(up), pos[2] + (lz / flat) * Math.cos(up)] };
}
