/**
 * THE GAME CAMERA of the 3D match (Harry, 25 Dec 2026: "Why is the gameplay
 * camera angle not working?").
 *
 * Before, the 3D match showed exactly the 2D's patch of grass (match2dCam.ts): a
 * map from 50 to 110 m away, 55 to 60 degrees down, men about 20 pixels tall. This
 * is a football game's camera: behind and above the ball, looking the way you
 * attack, 22 to 32 degrees down. You stand beside the ball in the lower part of
 * the screen, the men ahead and the goal stand above it, the way to the goal is
 * clear. The map view stays at the far end of the zoom.
 *
 * Only the camera moves. Every man, the ball and the goal keep their one size
 * (size3d.ts). The 2D match still decides everything, and every touch still goes
 * through the grass under the finger (engineView.ts groundAt, to2dClient).
 *
 * A camera here is a CamSpec: a spot on the grass (the ball), the way the camera
 * looks, the angle down, the lens, how big a man at that spot is on the screen, and
 * where on the glass the spot sits. `camFromSpec` turns it into the camera record
 * the rest of the 3D match uses (BcCamera). Everything that moves (a glide from one
 * chance to the next, the flight) moves the spec, so it always moves as one thing.
 *
 * Numbers and where they come from: docs/research/game-cameras-2026-12-25.md.
 * Pure (no three.js): tests/star/gameCam.mts.
 */
import { CX, GOAL_H, GOAL_W } from "../pitch";
import { AIR } from "./airCam";
import { bcProject, type BcCamera, type BcPoint } from "./broadcastCam";
import { BOWL, bowlSpot, groundUnder, screenShare, SET_PIECE_CAM, type Match2DCamera, type SpotOf } from "./match2dCam";
import { clearStance, shotTarget, stanceFor } from "./setPiece3d";
import { MAN_HEIGHT_M, SIZE3D } from "./size3d";

const RAD = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (u: number) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };

export interface CamSpec {
  /** The spot on the grass the camera is hung on (pitch metres). */
  x: number; y: number;
  /** The way it looks along the grass, radians: 0 straight at the goal line, + to the right. */
  yaw: number;
  /** Degrees down from level, at the middle of the screen. */
  elevDeg: number;
  /** The lens, degrees from the top of the screen to the bottom. */
  fov: number;
  /** A 1.8 m man standing on the spot is this share of the screen's height. */
  share: number;
  /** Where the spot sits on the glass: −1 left .. 1 right, 0 top .. 1 bottom. */
  nx: number; fr: number;
}

/**
 * THE GROUND ROUND THE PITCH, as the camera sees it: a value, never a rule. The stadium is the default. A park
 * with nothing round it, or a fenced court, hands in its own (Match3DLayer `ground`, createEngineView `ground`).
 */
export interface CamGround {
  /** The open ground, pitch metres: up to the stands' fronts, to a court's fence, to a park's trees. Whatever the glass shows beyond it counts as "stand and sky". */
  x0: number; x1: number; y0: number; y1: number;
  /** What is at its edge: stands (the camera may hang over them), a fence (it stays inside, or high enough to look over it), or nothing. */
  edge: "stands" | "fence" | "open";
  /** How high the fence is, m (default 4). */
  fenceH?: number;
  /** Stand and sky together: at most about this share of the screen. */
  backMax: number;
}
export const STADIUM_GROUND: CamGround = { x0: BOWL.x0, x1: BOWL.x1, y0: BOWL.y0, y1: BOWL.y1, edge: "stands", backMax: 0.21 };
/** A field with nothing round it: grass 25 m past the lines, then trees and sky. */
export const OPEN_GROUND: CamGround = { x0: CX - 59, x1: CX + 59, y0: -25, y1: 130, edge: "open", backMax: 0.21 };
/** Where a camera may stand, by this ground (match2dCam.ts bowlSpot is the stadium's: over a stand only high enough). Pitch x and y, then how high. */
export function groundSpot(g: CamGround): SpotOf {
  if (g.edge === "stands") return bowlSpot;
  return (x, y, z) => {
    const s = Math.max(g.x0 - x, x - g.x1, g.y0 - y, y - g.y1); // metres outside the fence
    if (g.edge === "open" || s <= -0.5) return "grass";
    return z >= (g.fenceH ?? 4) + 1.1 * Math.max(0, s) ? "stand" : "out";
  };
}

/** What the camera must know about a chance. */
export interface CamChance {
  kind: string;
  /** Where the kick is taken from. */
  ball: BcPoint;
  /** Every man but the keeper, you included (`sid` "you"). */
  men: { sid: string; x: number; y: number; team: string }[];
  keeper: BcPoint | null;
  /** Your kicking foot: +1 right, −1 left. */
  foot: number;
  /** The 3D picture, CSS px. */
  W: number; H: number;
  /** The free glass a full-power drag needs below the ball, CSS px (engineProfile: the 2D canvas's own width decides it). */
  dragPx?: number;
  /** What is round the pitch. Default: the stadium. */
  ground?: CamGround;
  /** A header or volley: the last of the cross, z up (AIR.lateS before you hit it, and the hit itself). You must see the ball coming down. */
  cross?: BcPoint[];
}

export const GAME_CAM = {
  /** Degrees down: never flatter, never steeper than this in open play. */
  elev: [22, 32] as [number, number],
  prefElev: 25,
  /** A header or volley right in front of goal (nearer than 13 m, all of it by 8 m): up to this steep, so an upright phone has grass behind the goal line and not a wall of crowd. */
  airElev: 38,
  /** The lens, degrees top to bottom. */
  fov: [26, 50] as [number, number],
  /** Aimed for when you shoot, and when you pass. Long for a shot: it brings the goal up behind you and leaves out the empty grass and the stand. */
  prefFov: 30, passFov: 38, cornerFov: 46,
  /** You: a man at the ball, share of the screen's height. */
  you: [0.1, 0.21] as [number, number],
  /** Aimed for when you shoot, and when you pass (more team-mates to fit). */
  shotShare: 0.165,
  passShare: 0.13,
  /** The ball sits this far down the screen. */
  ballFr: [0.66, 0.78] as [number, number], prefFr: 0.73,
  /** ... and at most this far off the middle (−1..1). */
  ballNx: 0.45,
  /** The camera turned at most this far off the line it would naturally look along, degrees. */
  yawMax: 32,
  /** Inside this distance (m) the goal must be on the screen: both posts and the bar. */
  goalRange: 35,
  /** The bar sits between these shares down the screen. */
  bar: [0.14, 0.27] as [number, number],
  /** Room at the sides for a man who has to be seen (share of half the width), and at the top and bottom. */
  edgeNx: 0.88, edgeTop: 0.05, edgeBottom: 0.95,
};

/** Kinds where you are there to shoot: bigger, tighter on the goal. The rest are there to pass. */
const SHOT_KINDS = ["one_on_one", "tight_angle", "long_range", "free_kick", "penalty", "header", "volley"];
/** Kinds where the ball goes across into the box: the camera looks at the men in the box, not down the pitch. */
const BOX_KINDS = ["corner", "byline_cross", "cutback"];
const isAir = (kind: string): boolean => kind === "header" || kind === "volley";
export const isShotKind = (kind: string): boolean => SHOT_KINDS.includes(kind);

/**
 * The camera record for a spec. Closed form: the spot's depth follows from how tall a man there has to
 * be on the screen, the camera's place from the spot's place on the glass.
 */
export function camFromSpec(s: CamSpec, W: number, H: number): Match2DCamera {
  const e = s.elevDeg * RAD, se = Math.sin(e), ce = Math.cos(e);
  const tV = Math.tan((s.fov * RAD) / 2), tH = tV * (W / Math.max(1, H));
  // unit vector on the grass from the look point towards the camera (three.js X, Z)
  const ax = -Math.sin(s.yaw), az = Math.cos(s.yaw);
  const up = 1 - 2 * s.fr;
  const h = MAN_HEIGHT_M * SIZE3D.man;
  // how far in front of the lens the spot is, so that a man of height h on it spans `share` of the screen
  const z = (h * (ce + (2 * s.share + up) * tV * se)) / (2 * Math.max(0.002, s.share) * tV);
  const fwd = [-ax * ce, -se, -az * ce], upv = [-ax * se, ce, -az * se], rt = [az, 0, -ax];
  const a = s.nx * tH * z, b = up * tV * z;
  const px = s.x - CX - rt[0] * a - upv[0] * b - fwd[0] * z;
  const py = Math.max(0.6, -(upv[1] * b + fwd[1] * z));
  const pz = s.y - rt[2] * a - upv[2] * b - fwd[2] * z;
  const D = py / se;
  return { tx: px + fwd[0] * D, tz: pz + fwd[2] * D, ax, az, elev: e, elevDeg: s.elevDeg, D, fov: s.fov, k: 1, man: s.share, anchorShare: s.fr, extra: 0, minDepth: 1.5 };
}

/** Where the camera itself is: pitch metres, z up. */
export function camAt(c: Pick<BcCamera, "tx" | "tz" | "ax" | "az" | "elev" | "D">): { x: number; y: number; z: number } {
  const ce = Math.cos(c.elev);
  return { x: c.tx + CX + c.ax * c.D * ce, y: c.tz + c.az * c.D * ce, z: c.D * Math.sin(c.elev) };
}

/** A man on the glass: his middle, half his width (−1..1 units), top and bottom (0..1 down), and his share of the height. */
export interface OnGlass { nx: number; half: number; top: number; bottom: number; share: number; depth: number }
/** Half a man's width with his arms, m. */
const BODY_HALF = 0.3;
export function manOnGlass(c: BcCamera, W: number, H: number, p: BcPoint, h = MAN_HEIGHT_M): OnGlass {
  const f = bcProject(c, W, H, { x: p.x, y: p.y, z: 0 }), t = bcProject(c, W, H, { x: p.x, y: p.y, z: h });
  const tH = Math.tan((c.fov * RAD) / 2) * (W / Math.max(1, H));
  const depth = Math.max(0.05, (f.depth + t.depth) / 2);
  return { nx: (f.nx + t.nx) / 2, half: BODY_HALF / (depth * tH), top: t.fr, bottom: f.fr, share: f.fr - t.fr, depth };
}
/** Is he on the screen: all of him, his middle inside the side margin? */
export function manSeen(g: OnGlass, P = GAME_CAM): boolean {
  return g.depth > 1 && Math.abs(g.nx) <= P.edgeNx && g.bottom <= P.edgeBottom + 0.03 && g.top >= 0.01;
}

/** Where you stand before the kick in the 3D picture (setPiece3d.ts): a penalty or free kick is the 2D's own spot; else beside the ball, clear of a camera looking along `yaw`. */
export function youSpot(ch: Pick<CamChance, "kind" | "ball" | "men" | "foot">, yaw: number): BcPoint {
  const you = ch.men.find((m) => m.sid === "you");
  if ((ch.kind === "penalty" || ch.kind === "free_kick") && you) return { x: you.x, y: you.y };
  return clearStance(ch.ball, stanceFor(ch.kind, ch.ball, shotTarget(ch.kind, null, ch.ball), ch.foot), { x: -Math.sin(yaw), y: Math.cos(yaw) }, ch.foot);
}

/** The team-mates you could give the ball to, most likely first, and how much each one matters to the framing. */
export function passMen(ch: Pick<CamChance, "kind" | "ball" | "men">): { sid: string; x: number; y: number; w: number }[] {
  const out: { sid: string; x: number; y: number; w: number }[] = [];
  const shoot = isShotKind(ch.kind), box = BOX_KINDS.includes(ch.kind);
  for (const m of ch.men) {
    if (m.team !== "us" || m.sid === "you") continue;
    const d = Math.hypot(m.x - ch.ball.x, m.y - ch.ball.y);
    const behind = m.y - ch.ball.y;
    let w = m.sid === "run0" ? 3.4 : m.sid === "follower" ? 0.7 : 1.35;
    if (!box && behind > 2) w *= 0.25; // a man behind you: the edge arrow is enough
    if (d > 34) w *= 0.4;
    if (shoot) w *= 0.5;
    if (isAir(ch.kind)) w *= 0.02; // a header or volley only goes at the goal (AirControlLab)
    out.push({ sid: m.sid, x: m.x, y: m.y, w });
  }
  return out.sort((a, b) => b.w - a.w || Math.hypot(a.x - ch.ball.x, a.y - ch.ball.y) - Math.hypot(b.x - ch.ball.x, b.y - ch.ball.y));
}

/** The way the camera would naturally look for this chance: at the goal when it is near, at the box for a cross, else up the pitch towards both. */
export function naturalYaw(ch: Pick<CamChance, "kind" | "ball" | "men">): number {
  const b = ch.ball;
  const to = (x: number, y: number) => Math.atan2(x - b.x, Math.max(0.5, b.y - y));
  if (BOX_KINDS.includes(ch.kind)) {
    // the men in the box you are looking for, the target first, never behind the goal line
    let sx = CX * 1.5, sy = 8 * 1.5, n = 1.5;
    for (const m of ch.men) if (m.team === "us" && m.sid !== "you" && m.y < 22 && Math.abs(m.x - CX) < 22) { const w = m.sid === "run0" ? 2 : 1; sx += m.x * w; sy += m.y * w; n += w; }
    const tx = sx / n, ty = sy / n;
    return Math.atan2(tx - b.x, b.y - ty);
  }
  const goal = Math.atan2(CX - b.x, Math.max(0.5, b.y));
  const g = Math.hypot(CX - b.x, b.y);
  if (g < 30) return goal;
  // far out: up the pitch, part of the way to the goal and to the men ahead
  const ahead = ch.men.filter((m) => m.team === "us" && m.sid !== "you" && m.y < b.y - 2);
  let mean = 0;
  for (const m of ahead) mean += clamp(to(m.x, m.y), -0.9, 0.9);
  if (ahead.length) mean /= ahead.length;
  const far = clamp(goal * 0.5 + mean * 0.3, -0.6, 0.6);
  return goal + (far - goal) * smooth((g - 30) / 14);
}

/** What a camera shows of a chance: every number the brief asks for. */
export interface Judged {
  /** You, share of the screen's height. */
  you: number;
  ball: { nx: number; fr: number };
  /** Your body from the ball, sideways: share of the screen's width between them (under 0: you cover it). */
  gap: number;
  /** The goal: is all of it on the screen, the share of the width between the posts, the bar's share down the screen. */
  goal: boolean; goalW: number; bar: number;
  /** Stand and sky, share of the screen. */
  stand: number;
  /** The team-mates you could pass to: who is on the screen. */
  mates: { sid: string; on: boolean; share: number }[];
  /** The other men in front of you: how tall they are on the screen (smallest, middle, largest). */
  men: { min: number; mid: number; max: number };
}

/** Share of the screen that is stand or sky: everything that is not the open ground (the stadium: the ground inside the stands' fronts). */
export function standShare(c: BcCamera, W: number, H: number, g: CamGround = STADIUM_GROUND): number {
  return clamp(1 - screenShare(c, W, H, [{ x: g.x0, y: g.y0 }, { x: g.x1, y: g.y0 }, { x: g.x1, y: g.y1 }, { x: g.x0, y: g.y1 }]), 0, 1);
}

/** The drawn ball's half width, m (the ball's one size, size3d.ts). */
const BALL_HALF = 0.11 * SIZE3D.ball;

/** The gap between your body and the ball on the glass, share of the screen's width (under 0: covered). */
export function ballGap(c: BcCamera, W: number, H: number, ball: BcPoint, man: BcPoint): number {
  const b = bcProject(c, W, H, { x: ball.x, y: ball.y, z: BALL_HALF });
  const g = manOnGlass(c, W, H, man);
  if (g.depth > b.depth + 0.2) return 1; // he is behind the ball from here: he cannot cover it
  if (g.top > b.fr + 0.02 || g.bottom < b.fr) return 1;
  const tH = Math.tan((c.fov * RAD) / 2) * (W / Math.max(1, H));
  return (Math.abs(g.nx - b.nx) - g.half - BALL_HALF / (b.depth * tH)) / 2;
}

const GOAL_X = [CX - GOAL_W / 2, CX + GOAL_W / 2];
export function judge(c: BcCamera, ch: CamChance): Judged {
  const { W, H, ball } = ch;
  const b = bcProject(c, W, H, { x: ball.x, y: ball.y, z: 0 });
  const stand = youSpot(ch, Math.atan2(-c.ax, c.az));
  const you = manOnGlass(c, W, H, stand);
  const post = GOAL_X.map((x) => ({ f: bcProject(c, W, H, { x, y: 0, z: 0 }), t: bcProject(c, W, H, { x, y: 0, z: GOAL_H }) }));
  const goal = post.every((p) => [p.f, p.t].every((q) => q.depth > 1 && Math.abs(q.nx) <= 0.98 && q.fr >= 0.01 && q.fr <= 0.98));
  const mates = passMen(ch).map((m) => { const g = manOnGlass(c, W, H, m); return { sid: m.sid, on: manSeen(g), share: g.share }; });
  const sizes = ch.men.filter((m) => m.sid !== "you").map((m) => manOnGlass(c, W, H, m)).filter((g) => manSeen(g) && g.bottom < b.fr + 0.02).map((g) => g.share).sort((p, q) => p - q);
  return {
    you: you.share, ball: { nx: b.nx, fr: b.fr }, gap: ballGap(c, W, H, ball, stand),
    goal, goalW: Math.abs(post[0].t.nx - post[1].t.nx) / 2, bar: (post[0].t.fr + post[1].t.fr) / 2,
    stand: standShare(c, W, H, ch.ground), mates,
    men: { min: sizes[0] ?? 0, mid: sizes[Math.floor(sizes.length / 2)] ?? 0, max: sizes[sizes.length - 1] ?? 0 },
  };
}

/** Outside [a, b], how far, in units of `s`, squared. */
const band = (v: number, a: number, b: number, s: number) => { const d = v < a ? a - v : v > b ? v - b : 0; return (d / s) * (d / s); };

/** The free glass under the ball a full-power drag back needs, share of the screen's height. */
export function dragShare(W: number, H: number, dragPx?: number): number { return (dragPx ?? SET_PIECE_CAM.dragRoomW * W) / Math.max(1, H); }

/** 0 on an upright phone, 1 on a screen clearly wider than it is tall. */
const wideOf = (W: number, H: number) => clamp(W / Math.max(1, H) - 0.6, 0, 1);

/** The lens aimed for: long for a shot; a corner is seen from the edge of the ground, where a long lens would stand outside it. */
const lensFor = (kind: string, P = GAME_CAM): number => (kind === "corner" ? P.cornerFov : isShotKind(kind) && !isAir(kind) ? P.prefFov : P.passFov);

/** How bad a framing is for a chance (0 = everything asked for). */
function cost(s: CamSpec, ch: CamChance, yaw0: number, mates: ReturnType<typeof passMen>, P = GAME_CAM): number {
  const { W, H, ball } = ch, you = youSpot(ch, s.yaw);
  const c = camFromSpec(s, W, H);
  const shoot = isShotKind(ch.kind);
  let k = 0;
  // the shape of the shot itself: an ordinary angle and lens, turned little, the ball near the middle
  const want = shoot ? P.shotShare : P.passShare;
  k += (Math.log(s.share / want) / 0.3) ** 2 * 0.9 + band(s.share, P.you[0], P.you[1], 0.01) * 0.5;
  k += ((s.elevDeg - P.prefElev - (elevMax(ch, P) - P.elev[1])) / 5) ** 2 * 0.25 + ((s.fov - lensFor(ch.kind, P)) / 9) ** 2 * 0.25;
  k += ((s.yaw - yaw0) / (20 * RAD)) ** 2 * 0.45 + (s.nx / 0.35) ** 2 * 0.2 + ((s.fr - P.prefFr) / 0.03) ** 2 * 0.1;
  // you: all of you on the screen, the ball clear of you
  const y = manOnGlass(c, W, H, you);
  k += band(Math.abs(y.nx) + y.half * 1.5, 0, 0.94, 0.06) * 3 + band(y.bottom, 0, 0.955, 0.02) * 1.5; // 1.5: his arms hang wide of his body
  const gap = ballGap(c, W, H, ball, you);
  k += band(gap, 0.045, 9, 0.03) * 2;
  // the line from the ball towards the goal stays clear of you too
  const b = bcProject(c, W, H, { x: ball.x, y: ball.y, z: 0 });
  const g0 = bcProject(c, W, H, { x: CX, y: 0, z: 0 });
  if (g0.depth > 1 && y.depth < b.depth && !BOX_KINDS.includes(ch.kind)) for (const u of [0.15, 0.3, 0.45]) {
    const lf = b.fr + (g0.fr - b.fr) * u, ln = b.nx + (g0.nx - b.nx) * u;
    if (lf > y.top && lf < y.bottom) k += band(Math.abs(ln - y.nx) - y.half, 0.03, 9, 0.08) * 0.8;
  }
  // the goal, when it is near: both posts and the bar on the screen, big enough, in its place
  const dist = Math.hypot(ball.x - CX, ball.y);
  const near = clamp(((shoot ? P.goalRange + 6 : P.goalRange) - dist) / 6, 0, 1) * (BOX_KINDS.includes(ch.kind) ? 0.45 : 1);
  if (near > 0) {
    let off = 0, bar = 0, lo = Infinity, hi = -Infinity;
    for (const x of GOAL_X) {
      const t = bcProject(c, W, H, { x, y: 0, z: GOAL_H }), f = bcProject(c, W, H, { x, y: 0, z: 0 });
      if (t.depth < 1) { off += 2; continue; }
      off += Math.max(0, Math.abs(t.nx) - 0.94) + Math.max(0, Math.abs(f.nx) - 0.94) + Math.max(0, 0.03 - t.fr) * 6;
      bar += t.fr / 2; lo = Math.min(lo, t.nx); hi = Math.max(hi, t.nx);
    }
    if (off > 0) k += near * (3 + off * 10) * (isAir(ch.kind) ? 5 : 1);
    k += near * band(bar, P.bar[0], P.bar[1], 0.035) * 1.2;
    k += near * band((hi - lo) / 2, 0.27, 0.72, 0.08) * 0.6;
    // a wide screen has room for everybody without turning: a shot looks at the goal, not past it
    if (shoot) k += near * wideOf(W, H) * band(Math.abs(hi + lo) / 2, 0, 0.22, 0.12) * 0.8;
  }
  // the ball coming down to you, clear of the edges
  for (const p of ch.cross ?? []) {
    const q = bcProject(c, W, H, p);
    if (q.depth < 1) { k += 6; continue; }
    k += band(Math.abs(q.nx), 0, 0.9, 0.12) * 1.2 + band(q.fr, 0.06, 0.95, 0.04) * 1.2;
  }
  // no wall of crowd
  const ground = ch.ground ?? STADIUM_GROUND;
  k += band(standShare(c, W, H, ground), 0, ground.backMax, 0.035) * (isAir(ch.kind) ? 9 : 1.6);
  // the men you can pass to
  for (const m of mates) {
    const g = manOnGlass(c, W, H, m);
    const over = Math.max(0, Math.abs(g.nx) - P.edgeNx) + Math.max(0, g.bottom - P.edgeBottom) * 2 + Math.max(0, P.edgeTop - g.top) * 2 + (g.depth < 1 ? 3 : 0);
    if (over > 0) k += m.w * (0.75 + Math.min(1.2, over * 0.9));
    // seen, but behind you: no use
    else if (g.depth > y.depth && Math.abs(g.nx - y.nx) < y.half + g.half * 0.3 && g.bottom > y.top && g.top < y.bottom) k += m.w * 0.5;
    // too small to read
    k += m.w * band(g.share, 0.05, 9, 0.02) * 0.4;
  }
  // nobody else in front of the ball, nobody filling the lens
  for (const m of ch.men) {
    if (m.sid === "you") continue;
    const g = manOnGlass(c, W, H, m);
    if (g.depth < b.depth && g.depth > 0.5) {
      const d = ballGap(c, W, H, ball, m);
      k += band(d, 0.02, 9, 0.03) * 1.5;
      if (g.share > 0.26 && Math.abs(g.nx) < 1.1 && g.top < 1) k += ((g.share - 0.26) / 0.05) ** 2 * 0.6;
    }
  }
  if (ch.keeper && near > 0) { const g = manOnGlass(c, W, H, ch.keeper); if (!manSeen(g)) k += near * 1.2; }
  // inside the stadium (or the court's fence)
  const at = camAt(c);
  if (groundSpot(ground)(at.x, at.y, at.z) === "out") k += 14 + Math.max(0, ground.x0 - at.x, at.x - ground.x1, ground.y0 - at.y, at.y - ground.y1) * 0.5;
  return k;
}

/** The steepest the camera may look down for this chance. */
export function elevMax(ch: Pick<CamChance, "kind" | "ball">, P = GAME_CAM): number {
  return P.elev[1] + (isAir(ch.kind) ? (P.airElev - P.elev[1]) * clamp((13 - Math.hypot(ch.ball.x - CX, ch.ball.y)) / 5, 0, 1) : 0);
}

/** The limits of a spec for a chance (the ball's spot leaves room for a full drag). */
function limits(ch: CamChance, yaw0: number, P = GAME_CAM): { lo: number[]; hi: number[] } {
  const frMax = Math.min(P.ballFr[1], 1 - dragShare(ch.W, ch.H, ch.dragPx));
  const wide = wideOf(ch.W, ch.H);
  return {
    lo: [yaw0 - P.yawMax * RAD, P.elev[0], P.fov[0], 0.097, -P.ballNx, Math.min(P.ballFr[0], frMax)],
    hi: [yaw0 + P.yawMax * RAD, elevMax(ch, P), P.fov[1], 0.24, P.ballNx, frMax],
  };
}

/**
 * The camera for a chance: a rough look round every side and size, then small steps downhill from the
 * best few. About 700 framings tried, 2 to 4 thousandths of a second; done once when the chance starts.
 */
export function solveGameCam(ch: CamChance, P = GAME_CAM): CamSpec {
  const yaw0 = naturalYaw(ch);
  const mates = passMen(ch);
  const { lo, hi } = limits(ch, yaw0, P);
  const spec = (v: number[]): CamSpec => ({ x: ch.ball.x, y: ch.ball.y, yaw: v[0], elevDeg: v[1], fov: v[2], share: v[3], nx: v[4], fr: v[5] });
  const at = (v: number[]) => cost(spec(v), ch, yaw0, mates, P);
  const tries: { v: number[]; k: number }[] = [];
  const fr = clamp(P.prefFr, lo[5], hi[5]);
  for (const dy of [-22, -11, 0, 11, 22]) for (const e of [24, 29]) for (const f of [lensFor(ch.kind, P) - 4, lensFor(ch.kind, P) + 6]) for (const sh of [0.165, 0.13, 0.1]) for (const nx of [-0.34, 0, 0.34]) {
    const v = [yaw0 + dy * RAD, e, f, sh, nx, fr];
    tries.push({ v, k: at(v) });
  }
  tries.sort((a, b) => a.k - b.k);
  // the best, and the best that looks from clearly another side
  const starts = [tries[0]];
  const other = tries.find((t) => Math.abs(t.v[0] - tries[0].v[0]) > 15 * RAD || Math.abs(t.v[4] - tries[0].v[4]) > 0.5);
  if (other) starts.push(other);
  let best = tries[0];
  for (const s of starts) {
    let v = s.v.slice(), k = s.k;
    const step = [6 * RAD, 2.5, 5, 0.018, 0.17, 0.02];
    for (let r = 0; r < 6; r++) {
      for (let pass = 0; pass < 2; pass++) {
        let moved = false;
        for (let i = 0; i < 6; i++) for (const sg of [1, -1]) {
          const w = v.slice(); w[i] = clamp(w[i] + sg * step[i], lo[i], hi[i]);
          if (w[i] === v[i]) continue;
          const kw = at(w);
          if (kw < k - 1e-9) { v = w; k = kw; moved = true; }
        }
        if (!moved) break;
      }
      for (let i = 0; i < 6; i++) step[i] *= 0.55;
    }
    if (k < best.k) best = { v, k };
  }
  const out = spec(best.v);
  // a corner on a wide screen: you go to the side of the picture and the lens comes in, so the box is bigger and the stand behind the goal line is out of it (21% of the picture down to 8%)
  if (ch.kind === "corner" && ch.W > ch.H) return { ...out, fov: Math.max(36, out.fov * 0.8), nx: ch.ball.x < CX ? -P.ballNx : P.ballNx };
  return out;
}

/** From one spec to another, share `u` of the way (the size by its log, the turn by the short way round). */
export function mixSpec(a: CamSpec, b: CamSpec, u: number): CamSpec {
  const L = (p: number, q: number) => p + (q - p) * u;
  let d = b.yaw - a.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  return { x: L(a.x, b.x), y: L(a.y, b.y), yaw: a.yaw + d * u, elevDeg: L(a.elevDeg, b.elevDeg), fov: L(a.fov, b.fov), share: Math.exp(L(Math.log(a.share), Math.log(b.share))), nx: L(a.nx, b.nx), fr: L(a.fr, b.fr) };
}

/**
 * FURTHER BACK (camZoom.ts: ZOOM_HOME while you aim, a little less as the ball is played). `z` 0 is `s` itself, 1 the size
 * of the whole scenario (`far`, match2dCam.ts). The play still fills the picture: the ball keeps its place on the glass, the
 * camera looks down a little steeper so the stand starts near the top and not half way down, and it never goes so far
 * back that the picture's bottom edge shows what is behind the stands.
 * The 3D match is framed like Score! Hero and Mini Soccer Star (Harry, 28 Dec 2026: "think score hero and mini soccer stars - the
 * 2d will still be nss vibes"): behind you, looking at the goal, you 13 to 15% of the picture when you shoot, 9 to 11% when you pass.
 */
export const PULL_BACK = {
  /** The stand ahead starts this far down the picture, no further: a strip of crowd over the goal, the rest is pitch (Harry, 28 Dec 2026: "too much crowd in a lot of these shots"). */
  crowd: 0.14,
  /** First the camera looks down a little steeper, at most this (degrees); then the whole picture aims lower, so the ball comes up the glass, by at most `lift` (never past `ballMin` down it), */
  elevMax: 29, lift: 0.12, ballMin: 0.58,
  /** and the bar of the goal ahead stays at least this far down. */
  bar: 0.07,
  /** All of that is in by this zoom (camZoom.ts: 0 the closest the game's own camera goes, 1 the whole chance). */
  full: 0.03,
  /** A corner looks down this steeply (degrees): any flatter and the stand behind you fills the bottom of the picture. */
  cornerElev: 40,
  /** Metres outside the ground the bottom of the picture may show. */
  out: 3,
  /** A chance this near the goal (m) shows both posts before you strike: the picture steps back for them, to this zoom at most and never over `goalMul` times yours. */
  goalNear: 27, goalZoom: 0.34, goalMul: 2,
};
export function pullBack(s: CamSpec, far: BcCamera, z: number, W: number, H: number, ground: CamGround = STADIUM_GROUND, playing = false, ball: BcPoint | null = null): Match2DCamera {
  const P = PULL_BACK;
  // a corner is seen from outside the pitch: a step back shows the crowd behind you, so it steps back far less and looks down more
  const corner = s.y < 3 && Math.abs(s.x - CX) > 28, inBy = smooth(z / P.full);
  if (corner) z = Math.pow(z, 1.5);
  const reachOf = (x: number, y: number, fx: number, fy: number) => Math.max(1, Math.min(fx > 1e-6 ? (ground.x1 - x) / fx : fx < -1e-6 ? (ground.x0 - x) / fx : Infinity, fy < -1e-6 ? (ground.y0 - y) / fy : fy > 1e-6 ? (ground.y1 - y) / fy : Infinity));
  const spot = { x: s.x, y: s.y }, g = manOnGlass(far, W, H, spot), end = Math.max(0.008, Math.min(s.share, g.share));
  // the stand ahead: where a line from the ball, the way the camera looks, leaves the ground
  const fx = Math.sin(s.yaw), fy = -Math.cos(s.yaw);
  const reach = reachOf(s.x, s.y, fx, fy);
  const edge = { x: s.x + fx * reach, y: s.y + fy * reach };
  const outside = (c: BcCamera) => { let o = 0; for (const nx of [-0.9, 0, 0.9]) { const q = groundUnder(c, W, H, nx, -1); o = q ? Math.max(o, ground.x0 - q.x, q.x - ground.x1, ground.y0 - q.y, q.y - ground.y1) : 99; } return o; };
  const at = (t: number): Match2DCamera => {
    const share = 1 / (1 / s.share + (1 / end - 1 / s.share) * t), fov = s.fov + (far.fov - s.fov) * t, nx = s.nx + (clamp(g.nx, -0.5, 0.5) - s.nx) * t;
    const make = (elevDeg: number, fr: number) => camFromSpec({ ...s, share, fov, nx, elevDeg, fr }, W, H);
    const starts = (c: BcCamera) => { const q = bcProject(c, W, H, edge); return q.depth > 1 ? q.fr : -1; };
    const from = s.elevDeg + (Math.max(s.elevDeg, (far.elev / RAD)) - s.elevDeg) * t * 0.5, top = Math.max(from, P.elevMax);
    let lo = from, hi = top;
    if (starts(make(lo, s.fr)) <= P.crowd) hi = lo;
    else if (starts(make(hi, s.fr)) > P.crowd) lo = hi;
    else for (let n = 0; n < 8; n++) { const m = (lo + hi) / 2; if (starts(make(m, s.fr)) > P.crowd) lo = m; else hi = m; }
    const barsOf = (c: BcCamera) => [CX - GOAL_W / 2, CX + GOAL_W / 2].map((x) => bcProject(c, W, H, { x, y: 0, z: GOAL_H })).filter((q) => q.depth > 1);
    if (corner) {
      const fr = Math.max(s.fr, 0.72), over = (e: number) => barsOf(make(e, fr)).some((q) => q.fr < P.bar);
      let a = from, b = Math.max(from, P.cornerElev);
      if (over(a)) b = a; else if (over(b)) for (let n = 0; n < 8; n++) { const m = (a + b) / 2; if (over(m)) b = m; else a = m; } else a = b;
      return make(from + (a - from) * inBy, s.fr + (fr - s.fr) * inBy);
    }
    const e = from + (hi - from) * smooth(t / P.full), c = make(e, s.fr);
    // aim lower: the stand's foot to `crowd`, as long as the bar of a goal ahead and the ball keep their room
    const bars = barsOf(c);
    const spare = Math.min(P.lift, s.fr - P.ballMin, starts(c) - P.crowd, ...bars.map((q) => q.fr - P.bar + 3 * Math.max(0, Math.abs(q.nx) - 1)));
    if (spare <= 0) return c;
    // never so low that the crowd behind you comes in at the bottom (a corner)
    const full = make(e, s.fr - spare * smooth(t / P.full)), most = Math.max(P.out, outside(c));
    if (outside(full) <= most) return full;
    let a = 0, b = spare * smooth(t / P.full);
    for (let n = 0; n < 7; n++) { const m = (a + b) / 2; if (outside(make(e, s.fr - m)) <= most) a = m; else b = m; }
    return make(e, s.fr - a);
  };
  /** A ball in play near the edge of the glass takes the picture with it, softly. */
  const keep = (c: Match2DCamera): Match2DCamera => {
    if (!playing || !ball || ball.y < 0 || ball.x < 0 || ball.x > 2 * CX) return c;
    const q = bcProject(c, W, H, ball); if (!(q.depth > 1)) return c;
    const dn = q.nx - soft(q.nx, -0.86, 0.86, 0.2), df = q.fr - soft(q.fr, 0.1, 0.86, 0.1), tan = Math.tan((c.fov * RAD) / 2) * q.depth, side = dn * tan * (W / H), up = (2 * df * tan) / Math.max(0.3, Math.sin(c.elev));
    return { ...c, tx: c.tx - c.az * side + -c.ax * up, tz: c.tz + c.ax * side + -c.az * up };
  };
  if (!playing && Math.hypot(s.x - CX, s.y) < P.goalNear) {
    const posts = (t: number) => { const k = at(t); return [CX - GOAL_W / 2, CX + GOAL_W / 2].every((x) => { const q = bcProject(k, W, H, { x, y: 0, z: 0 }); return q.depth > 1 && Math.abs(q.nx) < 0.97; }); };
    const top = Math.max(z, Math.min(P.goalZoom, z * P.goalMul));
    if (!posts(z) && posts(top)) { let a = z, b = top; for (let n = 0; n < 6; n++) { const m = (a + b) / 2; if (posts(m)) b = m; else a = m; } z = b; }
  }
  const c = keep(at(z)), room = Math.max(P.out, outside(camFromSpec(s, W, H)));
  if (outside(c) <= room) return c;
  let lo = 0, hi = z;
  for (let n = 0; n < 7; n++) { const m = (lo + hi) / 2; if (outside(at(m)) <= room) lo = m; else hi = m; }
  return keep(at(lo));
}

// ── fingers and edges: what is under a press, and who is off the screen ────────────────────────

/** Points on the glass here are CSS px from the picture's top left. */
export interface Glass { X: number; Y: number }
export function toGlass(c: BcCamera, W: number, H: number, p: BcPoint): Glass & { depth: number } {
  const q = bcProject(c, W, H, p);
  return { X: (q.nx + 1) / 2 * W, Y: q.fr * H, depth: q.depth };
}

/** A man under a finger: from his feet to his head on the glass. */
export interface PickMan { sid: string; feet: Glass; head: Glass; depth: number }
/**
 * The man a press picks: the nearest body on the glass within `px` of the finger (feet to head, so a press on
 * his chest is him). Two bodies both under the finger: the one standing nearer the camera, the one you see.
 */
export function pickMan(men: PickMan[], X: number, Y: number, px: number): string | null {
  let best: string | null = null, score = Infinity;
  for (const m of men) {
    if (!(m.depth > 0.5)) continue;
    const vx = m.head.X - m.feet.X, vy = m.head.Y - m.feet.Y, l2 = vx * vx + vy * vy || 1;
    const u = clamp(((X - m.feet.X) * vx + (Y - m.feet.Y) * vy) / l2, 0, 1);
    const d = Math.hypot(X - (m.feet.X + vx * u), Y - (m.feet.Y + vy * u));
    if (d > px) continue;
    // on the body itself (a sixth of his height either side of the line) counts as a direct hit
    const body = Math.sqrt(l2) / 6;
    const k = Math.max(0, d - body) + m.depth * 0.001;
    if (k < score) { score = k; best = m.sid; }
  }
  return best;
}

/** Your run at them: the men of theirs still in front of you and near enough to matter (an arrow on the edge of the picture for one it does not show). */
export const closingMen = <M extends { sid: string; x: number; y: number; team: string }>(you: BcPoint, men: readonly M[]): M[] =>
  men.filter((m) => m.team === "them" && you.y - m.y > -0.5 && you.y - m.y < 14).sort((a, b) => Math.abs(you.y - a.y) - Math.abs(you.y - b.y));

/** Room kept clear at the glass's edges for the match's own buttons and lines, CSS px: sides, top, bottom. */
export const EDGE_MARK = { side: 15, top: 60, bottom: 118, size: 9 };
/**
 * Where the small arrow for a man off the screen goes: on the edge, on the way to him from the middle of the
 * picture, pointing at him (radians on the glass, 0 to the right, + down). Null: he is on the screen.
 */
export function edgeMark(c: BcCamera, W: number, H: number, p: BcPoint, E = EDGE_MARK): (Glass & { ang: number }) | null {
  const g = manOnGlass(c, W, H, p);
  const chest = bcProject(c, W, H, { x: p.x, y: p.y, z: 1 });
  if (g.depth > 1 && Math.abs(chest.nx) - g.half * 0.4 < 1 && chest.fr > 0.01 && g.top < 0.985) return null;
  // the way to him on the grass, from the spot in the middle of the picture (true even for a man behind the camera)
  const mid = { x: c.tx + CX, y: c.tz };
  const dx = p.x - mid.x, dy = p.y - mid.y;
  // the camera's own right and forward on the grass; forward is up on the glass, squashed by the angle down
  const r = dx * c.az - dy * c.ax, f = -(dx * c.ax + dy * c.az);
  let vx = r, vy = -f * Math.sin(c.elev);
  const l = Math.hypot(vx, vy) || 1;
  vx /= l; vy /= l;
  const x0 = W / 2, y0 = H / 2;
  // a wide, short picture: somebody off to a side goes on that side's edge, never adrift above the bottom margin
  if (W > H && Math.abs(vx) > 0.4) {
    const bottom = Math.min(E.bottom, H * 0.22);
    return { X: vx > 0 ? W - E.side : E.side, Y: Math.max(E.top, Math.min(H - bottom, y0 + (vy / Math.abs(vx)) * (W / 2 - E.side))), ang: Math.atan2(vy, vx) };
  }
  const tx = vx > 0 ? (W - E.side - x0) / vx : vx < 0 ? (E.side - x0) / vx : Infinity;
  const ty = vy > 0 ? (H - E.bottom - y0) / vy : vy < 0 ? (E.top - y0) / vy : Infinity;
  const t = Math.min(tx, ty);
  return { X: x0 + vx * t, Y: y0 + vy * t, ang: Math.atan2(vy, vx) };
}

/**
 * The spot of grass a finger means. Above the horizon there is no grass: the finger is brought back towards
 * `from` (the ball on the glass) until it is on some, so a drag up the screen still aims where it points.
 */
export function grassToward(at: (X: number, Y: number) => BcPoint | null, from: Glass, X: number, Y: number): BcPoint | null {
  const g = at(X, Y);
  if (g) return g;
  let lo = 0, hi = 1, best: BcPoint | null = null;
  for (let k = 0; k < 12; k++) {
    const u = (lo + hi) / 2, q = at(from.X + (X - from.X) * u, from.Y + (Y - from.Y) * u);
    if (q) { best = q; lo = u; } else hi = u;
  }
  return best;
}

// ── the director: one camera from the first pass of the build-up to the net ─────────────────────

export interface DirectorBall { x: number; y: number; z: number; vx: number; vy: number; vz: number; live: boolean }
export interface DirectorIn {
  /** The match clock, s. */
  t: number;
  phase: string;
  kind: string;
  W: number; H: number; dragPx?: number;
  ground?: CamGround;
  ball: DirectorBall | null;
  /** A live chance: the spot you meet the pass (the ball is still rolling to it). */
  grabAt?: BcPoint | null;
  men: CamChance["men"];
  keeper: BcPoint | null;
  foot: number;
  /** The build-up before a chance is playing: how fixed the picture is on the chance (0..1), and where the chance will have everybody. */
  lead?: { lock: number; ball: BcPoint; men: CamChance["men"]; keeper: BcPoint | null; /** The whole build-up, known before it plays, and how far in it is (s): the camera plans one move for all of it (planLead). */ t?: number; track?: LeadTrack; /** It ends in a run with the ball: the run's own first view (playCam.ts carryStart), so the goal is there already and nothing swings round when it is yours. */ runEnd?: () => CamSpec } | null;
  /** A finger is on the picture: the camera holds still. */
  finger: boolean;
  goal: "us" | "them" | null;
  /** The first frame of a new chance after a break: the picture cuts to it. */
  cut: boolean;
  /** A cross to you, from the moment it is struck (t = 0) until it reaches you at the spot (t = D); before it is struck t < 0. `from`: where it is struck. `late`: where it is AIR.lateS before it gets to you. */
  air?: { t: number; D: number; spot: BcPoint; from: BcPoint; late: BcPoint } | null;
  /** Your dribble run, on or just over (phase "result"): the line to reach (its y), the run's own clock against real time, and your latest skill move's number (0: none yet). `men` "you" is the match's own spot for you. */
  run?: { line: number; rate: number; move: number } | null;
}

export const DIRECTOR = {
  /** How long the camera takes to settle, s: from one chance to the next, after a cut, following the build-up, following a shot, following a pass. */
  glideS: 0.34, cutS: 0.5, leadS: 0.42, shotS: 0.42, passS: 0.55, netS: 0.4,
  /** Every new move starts at this share of its pace and comes up to it in this long (s), so nothing starts with a jerk. */
  startPace: 0.4, startS: 0.26,
  /** A cut opens this much further back and comes in to its place. */
  cutBack: 0.93,
  /** The chance over with the ball in the last third: the picture's middle stays this near the goal's middle, and this far up from the line (m). */
  outX: 9, outY: 11,
  /** A finger down before the camera has arrived: it finishes this fast (s), then holds. */
  fingerS: 0.07,
  /** The slow drift while nothing happens: degrees either way, share of the size, and how long it takes to start (s). */
  driftDeg: 0.55, driftSize: 0.01, driftInS: 1.6,
  /** A shot is followed no nearer the goal line than this (m), from a little steeper: grass and goal, not a wall of crowd. */
  shotStopY: 11.5, shotElev: 26, shotFr: 0.65,
  /** The build-up: further back, a little steeper, so the passes read. */
  leadShare: 0.095, leadElev: 29, leadFov: 48,
  /** A pass: this much of the way from you to the ball is the middle of the picture; the size it may shrink to. */
  passMid: 0.62, passMin: 0.062, passElev: 28,
  /** A goal: the whole goal across the screen. */
  netElev: 21, netShare: 0.114, netFr: 0.44,
};

/**
 * THE DRIBBLE RUN: low and close behind you, because your feet are the whole point. It hangs on the match's own spot
 * for you, never on the drawn man: during a skill move he is drawn up to 2 m behind that spot and a step to the side
 * of it, then catches it up. So the camera goes sideways to the spot on a soft spring, and gives way a little for the
 * second a move lasts, always by the same curve. Both were measured over real runs with the real moves on a body: he
 * is a quarter to a third of the height all the way, and off the edge of a phone never (tests/star/gameCam.mts keeps
 * it so). It looks up the pitch and never turns with a move.
 */
export const RUN_CAM = {
  /** An upright phone and a wide screen: degrees down, the lens, your share of the height, how far down your boots are. */
  tall: { elevDeg: 20, fov: 54, share: 0.3, fr: 0.7 },
  wide: { elevDeg: 18, fov: 56, share: 0.28, fr: 0.69 },
  /** Steeper by this much by the time you reach the line (degrees): grass and goal, not a wall of crowd. */
  nearElev: 3,
  /** Sideways it gets to you this late (s). Up the pitch it keeps your pace, but takes this long (s) to pick it up or lose it, so it never starts or stops with a jerk. */
  sideS: 0.24, paceS: 0.22,
  /** A move costs him about this much time (s); the camera gives him that room: this fast in, this fast out, for this long (s). */
  giveS: 0.14, giveIn: 0.36, giveOut: 0.6, giveFor: 0.5,
  /** The men in front of you, within these metres ahead and to the side, are kept in the picture: it comes back for them, to this size at least. */
  menAhead: 14, menSide: 6.5, minShare: 0.245, sizeS: 0.9,
  /** Turned towards the goal by at most this (degrees), and only slowly (s). */
  yawMax: 7, yawS: 1.6,
  /** In from the chance's camera, this long (s), setting off and arriving gently (its long lens is a good way back from this one). From further away than this (m): a cut to the high view behind you, and down from there. */
  inS: 0.95, glideMax: 26, over: { elevDeg: 27, share: 0.115, fr: 0.66 },
  /** The run is over: up and back over this long (s), to see where you have got to. */
  endS: 1.1, end: { elevDeg: 24, share: 0.185, fr: 0.68 },
};

export { AIR };

/** `v` as it is inside [a, b]; outside, it bends over and never gets more than `r` past. */
const soft = (v: number, a: number, b: number, r: number) => (v < a ? a - r * (1 - Math.exp(-(a - v) / r)) : v > b ? b + r * (1 - Math.exp(-(v - b) / r)) : v);

/** Fast, in the attacking third, heading for the goal mouth or near it. */
export function isShotBall(b: DirectorBall | null): boolean {
  if (!b || !b.live) return false;
  const sp = Math.hypot(b.vx, b.vy, b.vz);
  if (sp < 11 || b.vy > -2 || b.y > 42) return false;
  return Math.abs(b.x + (b.vx / -b.vy) * b.y - CX) <= 8;
}

/** A build-up as the camera needs it: how long it is, and at each moment the ball, the man who has it (null: it is on its way), and you. `lastPass`: when the ball to you is struck. */
export interface LeadTrack { durS: number; lastPass: number; /** When that ball reaches you. */ gets?: number; ballAt(t: number): BcPoint; holderAt(t: number): BcPoint | null; youAt(t: number): BcPoint | null }

/**
 * THE BUILD-UP'S ONE MOVE (Harry, 31 Dec 2026: "the animations look all over the place, from the live start to the play").
 * The build-up is known from its first frame, so the whole move is worked out then: with the ball, a little ahead of it, and
 * over to you before it gets there, landing on the chance's own camera. The ball and the man who has it are inside the picture
 * at every step: first the picture slides for them, and only where that is not enough does it step back. Everything is smoothed
 * over time, so there is one move and no jerk.
 */
export const LEAD_PLAN = {
  hz: 20,
  /** How far round each moment the ball's path is smoothed (s), and the fixes for it (an upright phone sees less to the sides, so they are bigger and take longer there than on a wide screen). */
  followS: 0.5, fixS: 0.52, fixWideS: 0.3,
  /** It starts for you this long before the ball to you is struck (s), and is there this long before it reaches you. */
  earlyS: 2.0, thereS: 0.25,
  /** The room it keeps: across (of half the picture), from the top and the bottom. You are in from this long before the ball to you is struck (s). */
  nx: 0.78, top: 0.15, bottom: 0.86, youS: 0.5,
  /** It never steps back further than this size of man; for you and a long ball to you together, this. */
  minShare: 0.05, youShare: 0.018,
  /** The goal (the near post and the keeper) is in from this long before the ball reaches you (s) and stays in; where that would need men smaller than this it comes in later, once, and is never seen to go out again. */
  goalS: 2.2, goalShare: 0.028, goalNx: 0.9,
};
/** `v` smoothed over `sig` samples; past its ends it is the end itself. */
function blur(v: number[], sig: number): number[] {
  const R = Math.ceil(3 * sig), k: number[] = [];
  let sum = 0;
  for (let j = -R; j <= R; j++) { const w = Math.exp(-(j * j) / (2 * sig * sig)); k.push(w); sum += w; }
  return v.map((_, i) => { let a = 0; for (let j = -R; j <= R; j++) a += v[clamp(i + j, 0, v.length - 1)] * k[j + R]; return a / sum; });
}
export function planLead(L: LeadTrack, open: (b: BcPoint) => CamSpec, end: CamSpec, W: number, H: number, P = LEAD_PLAN, goal: BcPoint[] = []): (t: number) => CamSpec {
  const n = Math.max(2, Math.ceil(L.durS * P.hz) + 1), tail = Math.ceil(P.hz * 0.6), T = (i: number) => Math.min(L.durS, i / P.hz), N = n + tail;
  const ball = Array.from({ length: N }, (_, i) => L.ballAt(T(i)));
  const fx = blur(ball.map((b) => b.x), P.followS * P.hz), fy = blur(ball.map((b) => b.y), P.followS * P.hz);
  const from = Math.max(0, Math.min(L.lastPass - P.earlyS, L.durS - 1.6)), there = Math.max(from + 0.5, L.durS - P.thereS), youIn = L.lastPass - P.youS;
  const base = fx.map((x, i) => mixSpec(open({ x, y: fy[i] }), end, smooth((T(i) - from) / (there - from))));
  const youAlso: boolean[] = [];
  const must = ball.map((b, i): BcPoint[] => {
    const t = T(i), h = L.holderAt(t), you = t >= youIn ? L.youAt(t) : null, out: BcPoint[] = [{ x: b.x, y: b.y, z: Math.max(0.1, b.z ?? 0) }];
    youAlso.push(!!you);
    for (const m of [h, you]) if (m) out.push({ x: m.x, y: m.y, z: 0 }, { x: m.x, y: m.y, z: MAN_HEIGHT_M });
    return out;
  });
  const goalAt: boolean[] = ball.map(() => false);
  /** Where those points are on the glass: left, right, top, bottom, and the spot's depth against theirs. */
  const box = (s: CamSpec, pts: BcPoint[]) => {
    const c = camFromSpec(s, W, H), d0 = bcProject(c, W, H, { x: s.x, y: s.y, z: 0 }).depth;
    // how far each side is over, and what sliding the spot by that much slides the man there by (things nearer the lens slide more)
    let l = 9, r = -9, t = 9, b = -9, gl = 1, gr = 1, gt = 1, gb = 1;
    for (const p of pts) { const q = bcProject(c, W, H, p), g = q.depth / d0; if (!(q.depth > 1)) return null; if (q.nx < l) { l = q.nx; gl = g; } if (q.nx > r) { r = q.nx; gr = g; } if (q.fr < t) { t = q.fr; gt = g; } if (q.fr > b) { b = q.fr; gb = g; } }
    return { l, r, t, b, gl, gr, gt, gb };
  };
  const fits = (s: CamSpec, pts: BcPoint[]) => { const q = box(s, pts); return !!q && q.r - q.l <= 2 * P.nx && q.b - q.t <= P.bottom - P.top; };
  // the goal: back from the end for as long as it and they all fit (and only if the picture it ends on has it)
  const q0 = goal.length ? box(end, goal) : null;
  if (q0 && q0.r < P.goalNx && q0.l > -P.goalNx && q0.t > 0.02) {
    const g0 = Math.max(0, Math.floor(((L.gets ?? L.durS) - P.goalS) * P.hz));
    for (let i = N - 1; i >= g0; i--) { const all = [...must[i], ...goal]; if (i < n && !fits({ ...base[i], share: Math.min(P.goalShare, base[i].share) }, all)) break; if (i < n) goalAt[i] = true; }
    must.forEach((m, i) => { if (goalAt[i]) m.unshift(...goal); });
  }
  // (1) the size: only smaller where the picture could not hold them wherever it slid
  const need = base.map((s, i) => {
    const holds = (share: number) => { const q = box({ ...s, share }, must[i]); return !!q && q.r - q.l <= 2 * P.nx && q.b - q.t <= P.bottom - P.top; };
    if (i >= n || holds(s.share)) return 0;
    // too far apart to have everybody: you wait, the ball and the man on it do not
    if (youAlso[i] && !holds(P.youShare)) { must[i].length -= 2; if (holds(s.share)) return 0; }
    let lo = Math.min(youAlso[i] ? P.youShare : P.minShare, s.share), hi = s.share;
    for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (holds(m)) lo = m; else hi = m; }
    return Math.log(lo / s.share);
  });
  const FIX = W > H ? P.fixWideS : P.fixS;
  const R = Math.ceil(FIX * P.hz * 1.5), low = need.map((_, i) => { let m = 0; for (let j = Math.max(0, i - R); j <= Math.min(N - 1, i + R); j++) m = Math.min(m, need[j]); return m; });
  blur(low, FIX * P.hz).forEach((d, i) => { base[i].share *= Math.exp(d); });
  // (2) the slide: again and again a smooth push towards whoever is still out, each a little shorter than the last
  for (let k = 0; k < 20; k++) {
    const sg = FIX * (1 - 0.3 * Math.min(1, k / 14));
    let most = 0;
    const dn: number[] = [], df: number[] = [];
    base.forEach((s, i) => {
      const q = i < n ? box(s, must[i]) : null;
      const over = (hi: number, lo: number) => Math.abs(hi) > Math.abs(lo) ? hi : lo;
      const a = q ? over(q.r > P.nx ? (P.nx - q.r) * q.gr : 0, q.l < -P.nx ? (-P.nx - q.l) * q.gl : 0) : 0, b = q ? over(q.b > P.bottom ? (P.bottom - q.b) * q.gb : 0, q.t < P.top ? (P.top - q.t) * q.gt : 0) : 0;
      dn.push(a); df.push(b); most = Math.max(most, Math.abs(a), Math.abs(b));
    });
    if (most < 0.01) break;
    const u = blur(dn, sg * P.hz), v = blur(df, sg * P.hz);
    base.forEach((s, i) => { s.nx += u[i] * 1.2; s.fr += v[i] * 1.2; });
  }
  // (3) the last of the unevenness out of it, all eight numbers at once
  const V = base.map(toV), done = V[0].map((_, j) => blur(V.map((v) => v[j]), P.hz * 0.12));
  return (t) => { const a = clamp(t * P.hz, 0, N - 1), i = Math.min(N - 2, Math.floor(a)), u = a - i; return fromV(done.map((v) => v[i] + (v[i + 1] - v[i]) * u)); };
}

/** One step of a soft spring (critically damped, stable for any step: the usual game "smooth damp"): the number and its speed. */
function damp(v: number, d: number, want: number, T: number, dt: number): [number, number] {
  if (dt <= 0) return [v, d];
  const om = 2 / Math.max(0.01, T), x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const e = v - want, tmp = (d + om * e) * dt;
  return [want + (e + tmp) * ex, (d - om * tmp) * ex];
}
/** A number that goes where it is sent on that spring. */
class Soft {
  constructor(public v: number, public d = 0) {}
  to(want: number, T: number, dt: number): number { [this.v, this.d] = damp(this.v, this.d, want, T, dt); return this.v; }
}

const KEYS = ["x", "y", "yaw", "elevDeg", "fov", "share", "nx", "fr"] as const;
/** A spec as eight plain numbers (the size by its log), and back. */
const toV = (s: CamSpec): number[] => KEYS.map((k) => (k === "share" ? Math.log(s.share) : s[k]));
const fromV = (v: number[]): CamSpec => ({ x: v[0], y: v[1], yaw: v[2], elevDeg: v[3], fov: v[4], share: Math.exp(v[5]), nx: v[6], fr: v[7] });

/**
 * One camera, always. Each frame says where the camera should be (`want`) and how fast it may get there;
 * the camera moves there like a weight on a soft spring (critically damped: starts gently, stops gently,
 * never swings past), so a glide that is interrupted carries on smoothly from where it is.
 */
export class GameDirector {
  private cur: number[] | null = null;
  private vel: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
  private lastT = 0;
  private aimKey = "";
  private aim: CamSpec | null = null;
  private struck: { x: number; y: number } | null = null;
  private shot = false;
  private flightT = 0;
  private idle = 0;
  private driftT = 0;
  private settleT = 0;
  private mode = "";
  private modeT = 0;
  /** The dribble run: its place sideways and up the pitch, the room it gives, its size, its turn and your pace, each on a soft spring; your last spot; the move on and since when; the run over since when; how far the picture still is from the run's own view, and how fast that shrinks. */
  private run: { x: Soft; up: Soft; give: Soft; size: Soft; yaw: Soft; pace: Soft; y: number; move: number; since: number; over: number; off: number[]; offV: number[]; inT: number } | null = null;
  private ran = false;
  private plan: { track: LeadTrack; W: number; H: number; at: (t: number) => CamSpec } | null = null;
  /** The spec on the screen this frame, drift and all (for tests and the test page). */
  now: CamSpec | null = null;
  /** The same before the ball pulls it about: from further back (pullBack) there is room, and only a ball near the edge moves the picture. */
  play: CamSpec | null = null;

  /** The chance's own camera (held through the aim), or null before the first chance. */
  get chance(): CamSpec | null { return this.aim; }
  reset(): void { this.cur = null; this.aim = null; this.aimKey = ""; this.plan = null; this.struck = null; this.shot = false; this.idle = 0; this.settleT = 0; this.mode = ""; this.modeT = 0; this.now = null; this.run = null; this.ran = false; }

  /** The camera for this chance: worked out once, held until the ball or the screen is somewhere else. */
  private solve(i: DirectorIn, ball: BcPoint, men: CamChance["men"], keeper: BcPoint | null, cross?: BcPoint[]): CamSpec {
    const key = `${i.kind}|${ball.x.toFixed(1)},${ball.y.toFixed(1)}|${i.W}x${i.H}`;
    if (!this.aim || key !== this.aimKey) {
      this.aim = solveGameCam({ kind: i.kind, ball: { x: ball.x, y: ball.y }, men, keeper, foot: i.foot, W: i.W, H: i.H, dragPx: i.dragPx, ground: i.ground, cross });
      this.aimKey = key;
    }
    return this.aim;
  }

  update(i: DirectorIn): CamSpec | null {
    const gap = i.t - this.lastT, dt = this.cur ? clamp(gap, 0, 0.1) : 0;
    this.lastT = i.t;
    if (i.run) return this.runUpdate(i, i.run, dt, gap);
    if (this.run) { this.run = null; this.ran = true; }
    if (gap > 0.6) this.ran = false; // something else was on in between
    const b = i.ball;
    const aiming = i.phase === "aim" || i.phase === "runup" || i.phase === "contact";
    let want: CamSpec | null = null, T = DIRECTOR.glideS, mode = "aim";
    if (i.air && b && i.phase === "aim" && !i.lead?.track) {
      mode = "air";
      want = this.airSpec(i, i.air, b);
      T = AIR.s + (i.lead ? AIR.softS * (1 - smooth(this.modeT / AIR.softFor)) : 0);
      if (i.cut && !i.lead) this.cur = null;
      this.struck = null; this.shot = false; this.flightT = 0; this.settleT = 0; this.ran = false;
    } else if (i.lead && b) {
      mode = "lead";
      const end = this.solve(i, i.lead.ball, i.lead.men, i.lead.keeper);
      if (i.lead.track) return this.leadUpdate(i, i.lead.track, i.lead.t ?? 0, end, dt);
      want = mixSpec(this.leadSpec(i, b), end, smooth(i.lead.lock));
      T = DIRECTOR.leadS + (DIRECTOR.glideS - DIRECTOR.leadS) * i.lead.lock;
      this.struck = null; this.shot = false;
    } else if (aiming) {
      const at = i.grabAt ?? (i.phase === "aim" || !this.aim ? b : null);
      want = at ? this.solve(i, at, i.men, i.keeper) : this.aim;
      this.struck = null; this.shot = false; this.flightT = 0;
      // after a break the picture cuts to the new chance; out of a run it carries on into it, if it is not too far
      const on = this.ran && !!this.cur && !!want && Math.hypot(this.cur[0] - want.x, this.cur[1] - want.y) < RUN_CAM.glideMax;
      if (on) this.settleT = 2 * DIRECTOR.cutS;
      else if (i.cut && want) this.cur = null;
      if (i.cut) T = DIRECTOR.cutS;
      this.ran = false;
    } else if (i.phase === "flight" || i.phase === "result") {
      this.flightT += dt;
      if (b && !this.struck) this.struck = { x: b.x, y: b.y };
      if (!this.shot && i.phase === "flight" && isShotBall(b)) this.shot = true;
      if (i.goal) { want = this.netSpec(i, b); T = DIRECTOR.netS; mode = "net"; }
      else if (this.shot) { want = this.shotSpec(i, b); T = DIRECTOR.shotS; mode = "shot"; }
      else { want = this.passSpec(i, b); T = DIRECTOR.passS; mode = "pass"; }
    } else mode = this.mode;
    if (mode === "aim") mode = this.aimKey;
    if (mode !== this.mode) { this.mode = mode; this.modeT = 0; } else this.modeT += dt;
    if (!want) want = this.cur ? fromV(this.cur) : this.aim;
    if (!want) return null;
    const w = toV(want);
    if (!this.cur) {
      // a cut: open a touch further back, then settle
      this.cur = w.slice(); this.vel = this.vel.map(() => 0);
      if (i.cut || i.lead) this.cur[5] += Math.log(DIRECTOR.cutBack);
      this.settleT = DIRECTOR.cutS;
    }
    if (aiming && this.settleT > 0) { T = Math.max(T, DIRECTOR.cutS); this.settleT -= dt; }
    // the turn, the short way round
    while (w[2] - this.cur[2] > Math.PI) this.cur[2] += 2 * Math.PI;
    while (w[2] - this.cur[2] < -Math.PI) this.cur[2] -= 2 * Math.PI;
    const holding = aiming && !i.lead && !i.air && i.finger;
    if (holding) T = DIRECTOR.fingerS;
    else T /= DIRECTOR.startPace + (1 - DIRECTOR.startPace) * smooth(this.modeT / DIRECTOR.startS);
    this.spring(w, T, dt);
    // the slow drift: only while you are to act and nothing is happening; a finger freezes it where it is
    if (aiming && !i.lead && !i.air && !i.finger) { this.idle = Math.min(1, this.idle + dt / DIRECTOR.driftInS); this.driftT += dt * this.idle; }
    else if (!aiming || i.lead || i.air) this.idle = Math.max(0, this.idle - dt / 0.4);
    const s = fromV(this.cur), k = smooth(this.idle);
    if (k > 0) {
      s.yaw += DIRECTOR.driftDeg * RAD * k * Math.sin(this.driftT * 0.55);
      s.share *= 1 + DIRECTOR.driftSize * k * Math.sin(this.driftT * 0.38 + 0.6);
    }
    this.play = s;
    this.now = !aiming && b ? this.keepBall(s, i, b) : s;
    return this.now;
  }

  /** The build-up, on its one planned move (planLead). Where it ends, and how fast it was going, is where the chance's camera carries on from. */
  private leadUpdate(i: DirectorIn, track: LeadTrack, t: number, end: CamSpec, dt: number): CamSpec {
    if (!this.plan || this.plan.track !== track || this.plan.W !== i.W || this.plan.H !== i.H) {
      const air = i.kind === "header" || i.kind === "volley", k = i.lead!.keeper, spot = i.lead!.ball, near = (spot.x < CX ? -1 : 1) * (GOAL_W / 2);
      if (i.lead!.runEnd) end = i.lead!.runEnd();
      const goal: BcPoint[] = air ? [] : [{ x: CX + near, y: 0, z: 0 }, ...(i.lead!.runEnd ? [{ x: CX - near, y: 0, z: 0 }] : []), ...(k ? [{ x: k.x, y: k.y, z: 0 }] : [])];
      this.plan = { track, W: i.W, H: i.H, at: planLead(track, (b) => this.leadSpec(i, { ...b, z: 0, vx: 0, vy: 0, vz: 0, live: false }), end, i.W, i.H, air ? { ...LEAD_PLAN, youS: -0.45 * (track.durS - track.lastPass) } : LEAD_PLAN, goal) }; // (out of the air you see it from your own eyes from just before it is struck)
    }
    const w = toV(this.plan.at(t)), was = this.cur;
    if (was) while (w[2] - was[2] > Math.PI) w[2] -= 2 * Math.PI;
    if (was) while (w[2] - was[2] < -Math.PI) w[2] += 2 * Math.PI;
    if (was && dt > 0 && this.mode === "lead") this.vel = w.map((v, k) => (v - was[k]) / dt); else if (dt > 0 || !was) this.vel = this.vel.map(() => 0);
    this.cur = w; this.mode = "lead"; this.modeT = 0; this.struck = null; this.shot = false; this.settleT = 0; this.ran = false;
    this.play = this.now = fromV(w);
    return this.now;
  }
  /** Somebody else had the camera (running with the ball: playCam.ts CarryCam): it carries on from what was on the screen, at the pace it had. */
  hold(s: CamSpec, dt: number): void {
    const w = toV(s), was = this.cur;
    if (was) while (w[2] - was[2] > Math.PI) w[2] -= 2 * Math.PI;
    if (was) while (w[2] - was[2] < -Math.PI) w[2] += 2 * Math.PI;
    if (was && dt > 0) this.vel = w.map((v, k) => clamp((v - was[k]) / dt, -40, 40));
    this.cur = w; this.play = this.now = s; this.mode = "carry"; this.modeT = 0; this.struck = null; this.shot = false; this.flightT = 0;
  }
  /** How fast its spot is moving over the grass, m/s. */
  get pace(): { x: number; y: number } { return { x: this.vel[0], y: this.vel[1] }; }
  /** Tell it the time while somebody else has the camera. */
  tick(t: number): void { this.lastT = t; this.run = null; this.ran = false; }

  /**
   * The ball never leaves the picture: when a fast one outruns the camera, the whole picture slides after it,
   * softly (it starts to give well before the edge), on top of the camera's own glide.
   */
  private keepBall(s: CamSpec, i: DirectorIn, b: DirectorBall): CamSpec {
    const out = { ...s };
    for (let k = 0; k < 2; k++) {
      const c = camFromSpec(out, i.W, i.H);
      const q = bcProject(c, i.W, i.H, { x: b.x, y: b.y, z: Math.max(0.1, b.z) }), at = bcProject(c, i.W, i.H, { x: out.x, y: out.y, z: 0 });
      if (!(q.depth > 1) || !(at.depth > 1)) return out;
      const dn = soft(q.nx, -0.66, 0.66, 0.24) - q.nx, df = soft(q.fr, 0.16, 0.8, 0.1) - q.fr;
      if (Math.abs(dn) < 1e-3 && Math.abs(df) < 1e-3) break;
      // sliding the picture's spot by this much slides something nearer the lens by more, further by less
      const g = q.depth / at.depth;
      out.nx += dn * g; out.fr += df * g;
    }
    return out;
  }

  private spring(want: number[], T: number, dt: number): void {
    const cur = this.cur!;
    if (dt <= 0) return;
    for (let k = 0; k < cur.length; k++) [cur[k], this.vel[k]] = damp(cur[k], this.vel[k], want[k], T, dt);
  }

  /** The dribble run's own view this frame (RUN_CAM), and the way into it from wherever the picture was. */
  private runUpdate(i: DirectorIn, run: NonNullable<DirectorIn["run"]>, dt: number, gap: number): CamSpec {
    const R = RUN_CAM, first = !this.run;
    const w = toV(this.runSpec(i, run, dt)), r = this.run!;
    if (first) {
      if (!this.cur || gap > 0.6 || Math.hypot(this.cur[0] - w[0], this.cur[1] - w[1]) > R.glideMax) {
        const o = fromV(w);
        this.cur = toV({ ...o, ...R.over }); this.vel = this.vel.map(() => 0);
      }
      else if (this.now) this.cur = toV(this.now); // from the picture as it was shown, or it hops 16 cm in one frame
      while (w[2] - this.cur[2] > Math.PI) this.cur[2] += 2 * Math.PI;
      while (w[2] - this.cur[2] < -Math.PI) this.cur[2] -= 2 * Math.PI;
      r.off = this.cur.map((v, k) => v - w[k]); r.offV = this.vel.slice();
    }
    const was = this.cur!;
    r.inT += dt;
    const q = clamp(r.inT / R.inS, 0, 1), left = 1 - q * q * q * (q * (6 * q - 15) + 10), on = r.inT * Math.exp(-r.inT / 0.15);
    this.cur = w.map((v, k) => v + (r.off[k] + r.offV[k] * on) * left);
    if (dt > 0 && !first) this.vel = this.cur.map((v, k) => (v - was[k]) / dt);
    this.mode = "run"; this.modeT = 0; this.idle = 0; this.struck = null; this.shot = false;
    this.now = fromV(this.cur);
    return this.now;
  }
  private runSpec(i: DirectorIn, run: NonNullable<DirectorIn["run"]>, dt: number): CamSpec {
    const R = RUN_CAM, k = clamp((i.W / Math.max(1, i.H) - 0.62) / 0.9, 0, 1), P = R.tall, Q = R.wide;
    const base = { elevDeg: P.elevDeg + (Q.elevDeg - P.elevDeg) * k, fov: P.fov + (Q.fov - P.fov) * k, share: P.share + (Q.share - P.share) * k, fr: P.fr + (Q.fr - P.fr) * k };
    const you = i.men.find((m) => m.sid === "you") ?? { x: this.run?.x.v ?? CX, y: this.run?.y ?? 48 };
    const goalYaw = (x: number, y: number) => clamp(Math.atan2(CX - x, y + 8) * 0.6, -R.yawMax * RAD, R.yawMax * RAD);
    if (!this.run) this.run = { x: new Soft(you.x), up: new Soft(you.y), give: new Soft(0), size: new Soft(base.share), yaw: new Soft(goalYaw(you.x, you.y)), pace: new Soft(0), y: you.y, move: run.move, since: 9, over: 0, off: [], offV: [], inT: 0 };
    const r = this.run, clock = dt * run.rate; // it slows with the run
    if (clock > 0) r.pace.to(clamp((r.y - you.y) / clock, 0, 9), R.paceS, clock);
    r.y = you.y;
    r.up.to(you.y - r.pace.v * R.paceS, R.paceS, clock); // the spring alone would trail you by your pace times its time
    r.since += clock;
    if (run.move !== r.move) { r.move = run.move; r.since = 0; }
    const giving = r.since < R.giveFor;
    r.give.to(giving ? r.pace.v * R.giveS : 0, giving ? R.giveIn : R.giveOut, clock);
    r.x.to(you.x, R.sideS, clock);
    r.yaw.to(goalYaw(r.x.v, you.y), R.yawS, clock);
    const elevDeg = base.elevDeg + R.nearElev * smooth((run.line + 18 - you.y) / 18);
    const at = (share: number): CamSpec => ({ x: r.x.v, y: r.up.v + r.give.v, yaw: r.yaw.v, elevDeg, fov: base.fov, share, nx: 0, fr: base.fr });
    // back a little when the men coming at you stand wide of each other
    const front = i.men.filter((m) => m.team === "them" && m.y < you.y - 1 && m.y > you.y - R.menAhead && Math.abs(m.x - r.x.v) < R.menSide);
    let share = base.share;
    const fits = () => { const c = camFromSpec(at(share), i.W, i.H); return front.every((m) => { const g = manOnGlass(c, i.W, i.H, m); return Math.abs(g.nx) + g.half < 0.97; }); };
    while (share > R.minShare && !fits()) share -= 0.01;
    r.size.to(share, R.sizeS, clock);
    const s = at(r.size.v);
    if (i.phase !== "result") return s;
    // it is over: up and back, turning to the goal
    r.over = Math.min(1, r.over + dt / R.endS);
    return mixSpec(s, { ...s, ...R.end, y: Math.max(6, you.y - 1), yaw: clamp(Math.atan2(CX - s.x, you.y + 2), -0.5, 0.5) }, smooth(r.over));
  }

  /** The build-up: behind the ball, further back, looking the way we attack. */
  private leadSpec(i: DirectorIn, b: DirectorBall): CamSpec {
    const g = Math.atan2(CX - b.x, Math.max(14, b.y));
    return { x: clamp(b.x, 8, 60), y: Math.max(4, b.y), yaw: g * 0.55, elevDeg: DIRECTOR.leadElev, fov: DIRECTOR.leadFov, share: DIRECTOR.leadShare, nx: 0, fr: 0.62 };
  }
  /** A cross to you (AIR): from the crosser to the chance's own view, further back for as long as the ball needs it. */
  private airSpec(i: DirectorIn, a: NonNullable<DirectorIn["air"]>, b: DirectorBall): CamSpec {
    const end = this.solve(i, a.spot, i.lead?.men ?? i.men, i.lead?.keeper ?? i.keeper, [a.late, { x: a.spot.x, y: a.spot.y, z: 1.6 }]);
    const sees = (share: number) => { const q = bcProject(camFromSpec({ ...end, share }, i.W, i.H), i.W, i.H, { x: b.x, y: b.y, z: b.z }); return q.depth > 1 && Math.abs(q.nx) <= 0.9 && q.fr >= 0.04; };
    let share = end.share;
    if (a.t < a.D && !sees(share)) {
      let lo = Math.min(AIR.minShare, end.share), hi = end.share;
      for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (sees(m)) lo = m; else hi = m; }
      share = lo;
    }
    const open = this.leadSpec(i, { ...b, x: a.from.x, y: a.from.y });
    open.x = a.from.x; open.y = Math.max(2, a.from.y); open.elevDeg = AIR.openElev; open.fr = AIR.openFr; open.nx = clamp((a.from.x - a.spot.x) / 12, -1, 1) * AIR.openNx;
    return mixSpec(open, { ...end, share }, smooth(a.t / (AIR.inBy * a.D)));
  }
  /** A shot: after it, behind and above, stopping short of the goal line, the goal growing across the picture. */
  private shotSpec(i: DirectorIn, b: DirectorBall | null): CamSpec {
    const a = this.aim ?? this.leadSpec(i, b ?? { x: CX, y: 20, z: 0, vx: 0, vy: 0, vz: 0, live: false });
    const s0 = this.struck ?? { x: a.x, y: a.y };
    const stop = Math.min(s0.y, DIRECTOR.shotStopY);
    const y = Math.max(stop, Math.min(s0.y, b ? b.y : stop));
    const gone = s0.y > stop + 0.5 ? (s0.y - y) / (s0.y - stop) : 1;
    // sideways with the ball, easing to a place from which the whole goal is in front
    // (over, or gone wide: the goal stays in the middle of it, not the ball)
    const room = i.phase === "result" || (b && b.y < 0) ? 3 : 12, bx = b ? clamp(b.x, CX - room, CX + room) : a.x;
    const x = s0.x + (bx - s0.x) * 0.6 * gone;
    const yaw = Math.atan2(CX - x, Math.max(6, y));
    const far = clamp((s0.y - 8) / 10, 0, 1); // struck from close to the line: keep the angle it was struck from
    return { x, y, yaw: a.yaw + (yaw - a.yaw) * 0.75 * far, elevDeg: a.elevDeg + (DIRECTOR.shotElev - a.elevDeg) * (0.35 + 0.65 * far), fov: a.fov, share: Math.max(a.share, 0.14), nx: a.nx * (1 - 0.8 * gone), fr: a.fr + (DIRECTOR.shotFr - a.fr) * gone };
  }
  /** A pass, a cross, a loose ball: the ball and you both stay on the screen, from further back when they are far apart. */
  private passSpec(i: DirectorIn, b: DirectorBall | null): CamSpec {
    const a = this.aim ?? fromV(this.cur ?? toV(this.leadSpec(i, b ?? { x: CX, y: 30, z: 0, vx: 0, vy: 0, vz: 0, live: false })));
    const you = i.men.find((m) => m.sid === "you");
    if (!b) return this.cur ? fromV(this.cur) : a;
    // where the ball is going to be in a moment, so the picture leads it instead of trailing it
    const ahead = 0.25;
    const q = { x: clamp(b.x + b.vx * ahead, 1, 67), y: clamp(b.y + b.vy * ahead, -1, 104) };
    // over, or out: the picture stays with the goal and the box, it does not run after the ball into a corner
    if (i.phase === "result" || b.y < 0 || b.x < 0 || b.x > 2 * CX) { const w = smooth((40 - q.y) / 15); q.x += (clamp(q.x, CX - DIRECTOR.outX, CX + DIRECTOR.outX) - q.x) * w; q.y += (Math.max(q.y, DIRECTOR.outY) - q.y) * w; }
    // you count less and less as the ball gets far from you (a cross from the corner: the box is the picture)
    const d = you ? Math.hypot(you.x - b.x, you.y - b.y) : 99, hold = smooth((36 - d) / 16);
    const near = you && hold > 0.35 ? you : null, mid = 1 - (1 - DIRECTOR.passMid) * hold;
    const m = you ? { x: you.x + (q.x - you.x) * mid, y: you.y + (q.y - you.y) * mid } : q;
    const g = Math.hypot(CX - m.x, m.y);
    const goalYaw = Math.atan2(CX - m.x, Math.max(5, m.y));
    // it keeps the way it was looking, and comes round to the goal as the ball gets near it
    const turn = smooth((34 - g) / 22) * 0.8;
    const out: CamSpec = { x: m.x, y: Math.max(3, m.y), yaw: a.yaw + (goalYaw - a.yaw) * turn, elevDeg: DIRECTOR.passElev, fov: a.fov, share: Math.min(a.share, 0.13), nx: 0, fr: 0.6 };
    const keep: BcPoint[] = [{ x: b.x, y: b.y, z: 0 }, { x: b.x, y: b.y, z: Math.max(0.3, b.z) }];
    if (near) keep.push({ x: near.x, y: near.y, z: 0 }, { x: near.x, y: near.y, z: 1.8 });
    const fits = (share: number) => {
      const c = camFromSpec({ ...out, share }, i.W, i.H);
      return keep.every((p) => { const r = bcProject(c, i.W, i.H, p); return r.depth > 1 && Math.abs(r.nx) <= 0.84 && r.fr >= 0.07 && r.fr <= 0.9; });
    };
    if (!fits(out.share)) {
      let lo = DIRECTOR.passMin, hi = out.share;
      for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
      out.share = lo;
    }
    return out;
  }
  /** A goal: in on the net, the whole goal across the screen, from the side it was scored from. */
  private netSpec(i: DirectorIn, b: DirectorBall | null): CamSpec {
    const a = this.cur ? fromV(this.cur) : this.aim!;
    const wide = clamp(i.W / Math.max(1, i.H), 0.4, 2.2);
    const yaw = clamp(a.yaw, -50 * RAD, 50 * RAD);
    const bx = b ? clamp(b.x, CX - 3, CX + 3) : CX;
    const out: CamSpec = { x: CX + (bx - CX) * 0.2, y: 0, yaw, elevDeg: DIRECTOR.netElev, fov: a.fov, share: Math.min(0.2, DIRECTOR.netShare * (wide / 0.528)), nx: 0, fr: DIRECTOR.netFr };
    // as near as it can be with both posts on the screen (turned, the near post is the one that leaves)
    const posts: BcPoint[] = [-1, 1].flatMap((k) => [{ x: CX + k * 3.75, y: 0, z: 0 }, { x: CX + k * 3.75, y: 0, z: 2.5 }]);
    for (let k = 0; k < 12 && !posts.every((p) => Math.abs(bcProject(camFromSpec(out, i.W, i.H), i.W, i.H, p).nx) <= 0.93); k++) out.share *= 0.97;
    return out;
  }
}
