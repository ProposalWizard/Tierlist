/**
 * THE KICK CAMERA (Harry, 26 Dec 2026: "ball kick camera is bad"): one take. The match's camera glides down in behind
 * and beside your man to a low view over the ball where it lies, his standing leg and his boot behind the ball in the picture
 * and the whole goal above it; it pushes in while you choose; and it goes out after the ball without a cut.
 * Looks only: the spot you pick, and what comes of it, are the match's own.
 * Written in plain numbers so tests/star/kickCam.mts can check every ball, screen and foot.
 */
export const KICK_CAM = {
  /** The ball, across: at most this share of the height and of the width. */
  ballH: 0.155, ballW: 0.27,
  /** Round from the line to the goal (or your aim) to his kicking side (degrees), give or take, and how far down it looks at the ball. */
  az: 6, azRoom: 16, elev: 13,
  /** The ball's middle, this far down the picture, and this far to the kicking side (share of half the width; minus: his side), give or take. */
  ballFr: 0.685, ballNx: -0.1, ballNxRoom: 0.25,
  /** The edge of him nearest the goal, waiting for the tap (his knees and up: his feet are under it): across (minus: his standing side) and along the aim from the ball (m); and the gap to the near post (degrees). */
  edge: [[-0.08, -0.47], [-0.1, 0.03], [-0.24, -0.02]] as [number, number][], clear: 0.4,
  /** His standing leg's far side, waiting: kept in the picture when the goal leaves room (across, along, m), and how much that matters (a degree out). */
  leg: [-0.44, -0.02] as [number, number], legK: 0.12,
  /** The lens: from, to (degrees), as wide as the goal needs. */
  fov: 48, fovMax: 88,
  /** The posts stand no nearer the side of the picture than this. */
  goalIn: 0.95,
  /** A goal further off than this (m), or further round from the aim than this (degrees), is not what you are aiming at. */
  goalFar: 38, goalOff: 55,
  /** Lowest the lens goes (m); in, out and the wait before it leaves (s); the push while you choose (share, over s). */
  low: 0.3,
  /** ...and never nearer the ball than this (m): he stands beside it, and a leg that close would fill the picture. */
  minD: 1.5,
  /** A screen wider than it is tall has room for all of him: from this far off (m), through a longer lens (degrees), so his head shows and the goal is bigger. */
  wideD: 3.6, wideFov: 42,
  /** The ball under a finger that is held on it: this share of the width and of the height across (but at least and at most so many times larger), after this long, over this long (s). So a small ball is aimed at as finely as a big one. */
  hold: [0.42, 0.27, 1.3, 3.6] as [number, number, number, number], holdAfterS: 0.12, holdS: 0.14,
  /** The strike: the lens opens by this many degrees at full power and closes again over this long (s). */
  punch: 5, punchS: 0.3,
  inS: 0.35, outS: 0.85, stayS: 0.12, push: 0.06, pushS: 3,
};
export type KickCam = typeof KICK_CAM;
export interface KickPose { pos: [number, number, number]; look: [number, number, number]; fov: number; /** the ball across, share of the height */ ball: number; goal: boolean }
type P2 = { x: number; y: number };
/**
 * `ball`, `dir`: pitch metres (the goal line at y 0). `r`: the drawn ball's radius. `foot`: +1 right, -1 left.
 * `near`: 0..1, how far the push has come. Positions come back as pitch x, up, pitch y.
 */
export function kickCam(ball: P2, dir: P2, r: number, foot: number, aspect: number, K: KickCam = KICK_CAM, near = 0): KickPose {
  // the view is picked once, and the push goes straight in along it: one move, never a hop to another view
  const key = [ball.x, ball.y, dir.x, dir.y, r, foot, aspect].join();
  if (last?.key !== key || last.K !== K) last = { key, K, pose: solve(ball, dir, r, foot, aspect, K) };
  const p = last.pose, grow = 1 + K.push * near;
  if (grow === 1) return p;
  const go = (at: number, to: number) => (to - at) * (1 - 1 / grow), dx = go(p.pos[0], ball.x), up = Math.max(K.low - p.pos[1], go(p.pos[1], r)), dy = go(p.pos[2], ball.y);
  return { ...p, pos: [p.pos[0] + dx, p.pos[1] + up, p.pos[2] + dy], look: [p.look[0] + dx, p.look[1] + up, p.look[2] + dy], ball: p.ball * grow };
}
let last: { key: string; K: KickCam; pose: KickPose } | null = null;
function solve(ball: P2, dir: P2, r: number, foot: number, aspect: number, K: KickCam): KickPose {
  const l = Math.hypot(dir.x, dir.y) || 1, fx = dir.x / l, fy = dir.y / l, side = foot < 0 ? -1 : 1;
  const RAD = Math.PI / 180, aim = Math.atan2(fx, -fy), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const toGoal = Math.atan2(34 - ball.x, ball.y), gd = Math.hypot(34 - ball.x, ball.y), isGoal = gd < K.goalFar && Math.abs(wrap(toGoal - aim)) < K.goalOff * RAD;
  // at goal he looks at the goal, whichever corner you aim for; else the way you aim
  const base = isGoal ? toGoal : aim, sh = Math.min(K.ballH, K.ballW * aspect);
  // the edge of him nearest the goal: his standing leg and the foot behind the ball (metres from the ball, along and across the aim)
  const edge = K.edge.map(([across, along]) => ({ x: ball.x + fx * along - fy * across * side, y: ball.y + fy * along + fx * across * side }));
  const leg = { x: ball.x + fx * K.leg[1] - fy * K.leg[0] * side, y: ball.y + fy * K.leg[1] + fx * K.leg[0] * side };
  const wide = Math.max(0, Math.min(1, (aspect - 1) / 0.4)), minD = K.minD + (K.wideD - K.minD) * wide, fov0 = K.fov + (K.wideFov - K.fov) * wide;
  let best: KickPose | null = null, bestCost = Infinity;
  for (let n = -5; n <= 5; n++) {
    const az = base - side * (K.az + (K.azRoom * n) / 5) * RAD; // the way the camera looks at the ball: from his kicking side
    for (let fov = fov0; fov <= K.fovMax; fov += 2) {
      const tV = Math.tan((fov * RAD) / 2), tH = tV * aspect, d = Math.max(minD, r / (sh * tV)), e = Math.max(K.elev * RAD, Math.asin(Math.min(0.9, (K.low - r) / d)));
      const cx = ball.x - Math.sin(az) * d * Math.cos(e), cy = ball.y + Math.cos(az) * d * Math.cos(e), cz = r + d * Math.sin(e);
      const down = e - Math.atan((2 * K.ballFr - 1) * tV), half = Math.atan(tH * K.goalIn);
      const posts = [30.34, 37.66].map((x) => wrap(Math.atan2(x - cx, cy) - az) * side); // from the ball's bearing, + to his kicking side
      const him = Math.max(...edge.map((q) => wrap(Math.atan2(q.x - cx, cy - q.y) - az) * side));
      const legAt = wrap(Math.atan2(leg.x - cx, cy - leg.y) - az) * side;
      const hidden = isGoal ? Math.max(0, him + K.clear * RAD - Math.min(...posts)) : 0;
      for (let m = -7; m <= 7; m++) { // the ball a little more to one side or the other: whichever keeps the goal in (past the usual room only when nothing else will)
        const nx = K.ballNx + (K.ballNxRoom * m) / 4, t = -Math.atan(nx * tH);
        const over = isGoal ? Math.max(0, ...posts.map((q) => Math.abs(q - t) - half)) : 0;
        const cost = (over + hidden) * 100 + ((fov - fov0) / 26) * 0.7 + (Math.abs(n) / 5) * 0.5 + (Math.abs(m) / 4) * 0.6 + (Math.max(0, t - Math.atan(tH) - legAt) / RAD) * K.legK;
        if (cost >= bestCost) continue;
        bestCost = cost;
        const yaw = az + side * t;
        best = { pos: [cx, cz, cy], look: [cx + Math.sin(yaw) * 20 * Math.cos(down), cz - 20 * Math.sin(down), cy - Math.cos(yaw) * 20 * Math.cos(down)], fov, ball: r / (d * tV), goal: isGoal && over + hidden <= 1e-6 };
      }
    }
  }
  return best!;
}
