/**
 * THE KICK CAMERA (Harry, 26 Dec 2026: "ball kick camera is bad"): one take. The match's camera glides down in behind
 * and beside your man to a low view over the ball where it lies, his standing leg and his boot behind the ball in the picture
 * and the whole goal above it; it pushes in while you choose; and it goes out after the ball without a cut.
 * Looks only: the spot you pick, and what comes of it, are the match's own.
 * Written in plain numbers so tests/star/kickCam.mts can check every ball, screen and foot.
 */
import { MAN_HEIGHT_M } from "./size3d";
export const KICK_CAM = {
  /**
   * HOW FAR BACK: a man at the ball is this share of the picture's height (tall screen, wide screen). Harry, 28 Dec 2026,
   * four times over: "ball shot still looks too zoomed in". All of him, the goal, the men and plenty of grass; the ball is
   * small until a finger is on it. `off`: no kick camera at all, the aiming camera stays.
   */
  man: [0.27, 0.38] as [number, number], off: false,
  /** ...or down to this share of that, when standing further off is what gets the goal in. */
  shrink: 0.9,
  /** Round from the line to the goal (or your aim) to his kicking side (degrees), give or take; and how far down it looks at the ball: from, to (up, it sees the goal over him). */
  az: 6, azRoom: 18, elev: [11, 46] as [number, number],
  /** The ball's middle, this far down the picture (tall screen, wide screen), and this far to the kicking side (share of half the width), give or take. */
  ballFr: [0.7, 0.72] as [number, number], ballNx: 0.12, ballNxRoom: 0.4,
  /** HIM, waiting: his edge nearest the goal, from the boot to the hair (across from the ball (minus: his standing side), along the aim, m; up, share of a man). None of it stands in front of the goal. */
  edge: [[-0.08, -0.45, 0.05], [0.06, -0.12, 0.44], [0.02, -0.2, 0.61], [-0.12, -0.35, 0.8], [-0.2, -0.32, 1.02]] as [number, number, number][],
  /** ...and the rest of him, which stays in the picture: hair, far elbow, far boot. */
  body: [[-0.36, -0.35, 1.05], [-1.08, -0.35, 0.62], [-0.6, -0.1, 0]] as [number, number, number][],
  /** The lens: from, to (degrees), as wide as the goal needs. */
  fov: 46, fovMax: 84,
  /** Posts and he stand no nearer the side of the picture than this. */
  goalIn: 0.95,
  /** A goal further off than this (m), or further round from the aim than this (degrees), is not what you are aiming at. */
  goalFar: 38, goalOff: 55,
  /** Lowest the lens goes (m), and never nearer the ball than this (m). */
  low: 0.3, minD: 1.9,
  /** A screen wider than it is tall: from this far off (m), through a longer lens (degrees). */
  wideD: 3.6, wideFov: 40,
  /** The ball under a finger that is held on it: this share of the width and of the height across (but at least and at most so many times larger), after this long, over this long (s). So a small ball is aimed at as finely as a big one. */
  hold: [0.27, 0.125, 1.3, 24] as [number, number, number, number], holdAfterS: 0.03, holdS: 0.13,
  /** The strike: the lens opens by this many degrees at full power and closes again over this long (s). */
  punch: 5, punchS: 0.3,
  inS: 0.35, outS: 0.85, stayS: 0.12, push: 0, pushS: 3,
};
export type KickCam = typeof KICK_CAM;
export interface KickPose { pos: [number, number, number]; look: [number, number, number]; fov: number; /** the ball across, share of the height */ ball: number; goal: boolean }
type P2 = { x: number; y: number };
/** The keeper, and the men who may stand in front of him (where they are as the view is picked). */
export interface KickMen { keeper: P2 | null; others: P2[] }
/**
 * `ball`, `dir`: pitch metres (the goal line at y 0). `r`: the drawn ball's radius. `foot`: +1 right, -1 left.
 * `near`: 0..1, how far the push has come. Positions come back as pitch x, up, pitch y.
 */
export function kickCam(ball: P2, dir: P2, r: number, foot: number, aspect: number, K: KickCam = KICK_CAM, near = 0, men?: KickMen): KickPose {
  // the view is picked once, and the push goes straight in along it: one move, never a hop to another view
  const key = [ball.x, ball.y, dir.x, dir.y, r, foot, aspect].join();
  if (last?.key !== key || last.K !== K) last = { key, K, pose: solve(ball, dir, r, foot, aspect, K, men) };
  const p = last.pose, grow = 1 + K.push * near;
  if (grow === 1) return p;
  const go = (at: number, to: number) => (to - at) * (1 - 1 / grow), dx = go(p.pos[0], ball.x), up = Math.max(K.low - p.pos[1], go(p.pos[1], r)), dy = go(p.pos[2], ball.y);
  return { ...p, pos: [p.pos[0] + dx, p.pos[1] + up, p.pos[2] + dy], look: [p.look[0] + dx, p.look[1] + up, p.look[2] + dy], ball: p.ball * grow };
}
let last: { key: string; K: KickCam; pose: KickPose } | null = null;
function solve(ball: P2, dir: P2, r: number, foot: number, aspect: number, K: KickCam, men?: KickMen): KickPose {
  const l = Math.hypot(dir.x, dir.y) || 1, fx = dir.x / l, fy = dir.y / l, side = foot < 0 ? -1 : 1;
  const RAD = Math.PI / 180, aim = Math.atan2(fx, -fy), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const toGoal = Math.atan2(34 - ball.x, ball.y), gd = Math.hypot(34 - ball.x, ball.y), isGoal = gd < K.goalFar && Math.abs(wrap(toGoal - aim)) < K.goalOff * RAD;
  // at goal he looks at the goal, whichever corner you aim for; else the way you aim
  const base = isGoal ? toGoal : aim, wide = Math.max(0, Math.min(1, (aspect - 1) / 0.4)), mix = (a: number, b: number) => a + (b - a) * wide, sh0 = (mix(K.man[0], K.man[1]) * 2 * r) / MAN_HEIGHT_M;
  const minD = mix(K.minD, K.wideD), fov0 = mix(K.fov, K.wideFov), fr = mix(K.ballFr[0], K.ballFr[1]);
  /** Points of him on the pitch: x, y, up. */
  const at = ([across, along, up]: [number, number, number]) => [ball.x + fx * along - fy * across * side, ball.y + fy * along + fx * across * side, up * MAN_HEIGHT_M];
  const edge = K.edge.flatMap((q, i) => i ? [0.25, 0.5, 0.75, 1].map((w) => at(q.map((v, k) => K.edge[i - 1][k] + (v - K.edge[i - 1][k]) * w) as [number, number, number])) : [at(q)]), body = K.body.map(at), keeper = isGoal ? men?.keeper : null;
  let best: KickPose | null = null, bestCost = Infinity;
  for (let n = -6; n <= 6; n++) {
    const az = base - side * (K.az + (K.azRoom * n) / 6) * RAD; // the way the camera looks at the ball: from his kicking side
    const sa = Math.sin(az), ca = Math.cos(az);
    for (let u = 0; u <= 7; u++) {
      const el = K.elev[0] + ((K.elev[1] - K.elev[0]) * u) / 7;
      for (let z = 0; z <= 2; z++) for (let fov = fov0; fov <= K.fovMax; fov += 3) {
        const sh = sh0 * (1 - ((1 - K.shrink) * z) / 2);
        const tV = Math.tan((fov * RAD) / 2), tH = tV * aspect, d = Math.max(minD, r / (sh * tV)), e = Math.max(el * RAD, Math.asin(Math.min(0.9, (K.low - r) / d)));
        const cx = ball.x - sa * d * Math.cos(e), cy = ball.y + ca * d * Math.cos(e), cz = r + d * Math.sin(e);
        // him in front of the goal: from the lens past the edge of him on to the goal line, how much of the goal is behind him (m), and whether the keeper is
        let cover = 0, blind = 0;
        if (isGoal) {
          const kx = keeper?.x ?? 34, ky = Math.max(0, keeper?.y ?? 0.8), post = side > 0 ? 30.34 : 37.66;
          for (const [x, y, z] of edge) {
            const t = cy / Math.max(0.2, cy - y), gx = cx + (x - cx) * t, gz = cz + (z - cz) * t;
            if (gz < 0.05 || gz > 2.4) continue;
            cover = Math.max(cover, Math.min(7.32, (gx - post) * side));
            const kt = (cy - ky) / Math.max(0.2, cy - y);
            blind = Math.max(blind, Math.min(1, ((cx + (x - cx) * kt - kx) * side + 0.75) / 0.6));
          }
        }
        let hid = 0; // a man in front of the keeper
        if (keeper) for (const m of men!.others) {
          if (m.y <= keeper.y + 0.3 || m.y >= cy - 0.5) continue;
          const t = (cy - keeper.y) / (cy - m.y); // (his shoulders, seen on the keeper's line)
          hid = Math.max(hid, Math.max(0, 1 - Math.abs(cx + (m.x - cx) * t - keeper.x) / (0.35 + 0.3 * t)));
        }
        // a man just past him, his body run into yours in the picture: a little further round and both read
        if (men) for (const m of men.others) {
          const ay = ball.y - fy * 0.3 - fx * 0.35 * side, ax = ball.x - fx * 0.3 + fy * 0.35 * side, dy = cy - ay, along = (m.x - cx) * sa + (cy - m.y) * ca, mine = (ax - cx) * sa + dy * ca;
          if (along < mine + 0.2 || along > mine + 6) continue;
          const sideOf = (x: number, y: number, far: number) => ((x - cx) * ca - (cy - y) * sa) / far;
          hid = Math.max(hid, 0.6 * Math.max(0, 1 - Math.abs(sideOf(m.x, m.y, along) - sideOf(ax, ay, mine)) * mine / 0.8));
        }
        const down = e - Math.atan((2 * fr - 1) * tV), sd = Math.sin(down), cd = Math.cos(down);
        const fixed = Math.max(0, cover) * 1.4 + Math.max(0, blind) * 4 + hid * 2.2 + (Math.max(0, fov - fov0) / 26) ** 1.5 * 2 + (Math.abs(n) / 6) * 0.5 + (u / 7) * 1 + z * 0.12;
        if (fixed >= bestCost) continue;
        for (let m = -6; m <= 6; m++) { // the ball a little more to one side or the other: whichever keeps the goal and him in
          const nx = K.ballNx + (K.ballNxRoom * m) / 6, yaw = az - side * Math.atan(nx * tH), sy = Math.sin(yaw), cw = Math.cos(yaw);
          /** How far out of the picture a spot is (share of half of it). */
          const out = (x: number, y: number, z: number, lim: number) => {
            const ax = x - cx, ay = cy - y, az2 = z - cz, f = ax * sy + ay * cw, dep = f * cd - az2 * sd;
            if (dep < 0.1) return 3;
            return Math.max(0, Math.abs(ax * cw - ay * sy) / (dep * tH) - lim) + Math.max(0, Math.abs(az2 * cd + f * sd) / (dep * tV) - 0.96);
          };
          let over = 0, him = 0;
          if (isGoal) for (const x of [30.34, 37.66]) over += out(x, 0, 2.44, K.goalIn);
          for (const [x, y, z] of body) him += out(x, y, z, K.goalIn);
          const cost = fixed + over * 30 + him * 22 + (Math.abs(m) / 6) * 0.5;
          if (cost >= bestCost) continue;
          bestCost = cost;
          best = { pos: [cx, cz, cy], look: [cx + sy * 20 * cd, cz - 20 * sd, cy - cw * 20 * cd], fov, ball: r / (d * tV), goal: isGoal && over < 0.02 && cover < 0.1 };
        }
      }
    }
  }
  return best!;
}
