/**
 * HEADERS AND VOLLEYS IN THE GAME: THE CROSS AND ITS CAMERA (M25 / M26, 25 Dec 2026).
 *
 * You hit an air chance on the pitch, on one clock: the cross is struck at
 * t = 0 and reaches you at D (lib/star/airControl.ts has the controls). This
 * file says which part of a build-up that cross is, where the cross comes from
 * when no build-up played, and how close the camera is.
 *
 * Pure: no React, no canvas, no random numbers. Test: tests/star/airControl.mts.
 */
import type { Vec2, Viewport } from "./canvasEngine";
import { airZOf, type AirHeighted } from "./airDrawings";
import { syntheticCross, type CrossPath } from "./headerBeat";
import { CX, GOAL_W } from "./pitch";
import { servedFlight } from "./style3d/ballTypes";

/** You always see at least this much of the cross (s), so there is time to read it. */
export const AIR_MIN_SEEN_S = 1.1;

/** Which part of a build-up is the cross to you: its last pass. t0 = struck, D = seconds until it reaches you. */
export function airCrossClock(lead: { durS: number; passStart?: number[] }): { t0: number; D: number } {
  const ps = lead.passStart ?? [];
  const from = ps.length ? ps[ps.length - 1] : lead.durS - 1.5;
  const t0 = Math.max(0, Math.min(from, lead.durS - AIR_MIN_SEEN_S));
  return { t0, D: lead.durS - t0 };
}

type AirChance = AirHeighted & {
  ball: Vec2; teammates: { x: number; y: number }[];
  /** The ball is thrown up from here (the kit man in the header drill), not crossed. */
  airFrom?: Vec2;
};

/** Seconds a short throw is in the air, and how high it goes over its two ends (m). */
export const THROW_S = 1.25;
export const THROW_UP_M = 1.3;

/** A gentle throw from close by: hand height, up, and down to where you meet it. */
export function shortThrow(from: Vec2, to: Vec2, endZ: number): CrossPath {
  const z0 = 1.3;
  return {
    durS: THROW_S,
    at(t) {
      const u = Math.max(0, Math.min(1, t / THROW_S));
      return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u, z: z0 + (endZ - z0) * u + 4 * THROW_UP_M * u * (1 - u) };
    },
  };
}

/** The ball coming to you when no build-up played it: thrown from close by, crossed from the crosser, or lofted in from the side. */
export function airPathFor(sc: AirChance): CrossPath {
  if (sc.airFrom) return shortThrow(sc.airFrom, sc.ball, airZOf(sc));
  const own = servedFlight(sc);
  if (own) return own;
  const cross = syntheticCross(sc);
  if (cross) return cross;
  const c = sc.teammates[0], near = c && Math.hypot(c.x - sc.ball.x, c.y - sc.ball.y) >= 2.5 ? c : null;
  const side = sc.ball.x < CX ? -1 : 1;
  return shortThrow(near ?? { x: sc.ball.x + side * 9, y: sc.ball.y + 5 }, sc.ball, airZOf(sc));
}

/** Past you, the ball carries on at this share of its speed (a mis-timed one is still in the picture). */
export const PAST_YOU_K = 0.5;
/** Where the ball is t seconds after the cross was struck, past D too. */
export function airBallAt(path: CrossPath, t: number): { x: number; y: number; z: number } {
  const D = path.durS;
  if (t <= D) return path.at(Math.max(0, t));
  const a = path.at(D), b = path.at(D - 0.05), s = t - D, k = (s / 0.05) * PAST_YOU_K;
  return { x: a.x + (a.x - b.x) * k, y: a.y + (a.y - b.y) * k, z: Math.max(0.11, a.z - 4.9 * s * s - 1.5 * s) };
}
/** A late hit is met this far past the spot at most (m). */
export const LATE_SHIFT_MAX_M = 0.6;

// ── The camera ──

/** The close frame: at least this much pitch across (the chance's own frame is 27 m). */
export const AIR_CLOSE_W = 18;
/** Room outside the ball and the posts (m). */
const SIDE_M = 2.6;

/** Both frames start at least this far behind the goal line, so the whole goal and the keeper are always in the picture (m). */
export const AIR_TOP_Y = -4.5;

/** The goal, the ball and you, close. Never wider than the chance's own frame `base`. `hw` = the picture's height / width. */
export function airCloseFrame(ball: Vec2, base: Viewport, hw: number): Viewport {
  const y1 = Math.min(base.y1, AIR_TOP_Y);
  const x1 = Math.min(CX - GOAL_W / 2, ball.x) - SIDE_M, x2 = Math.max(CX + GOAL_W / 2, ball.x) + SIDE_M;
  const deep = (ball.y + 8 - y1) / Math.max(0.5, hw);
  const w = Math.min(base.x2 - base.x1, Math.max(AIR_CLOSE_W, x2 - x1, deep));
  const cx = (x1 + x2) / 2;
  return { x1: cx - w / 2, x2: cx + w / 2, y1, y2: y1 + w * hw };
}

/** The widest the first frame goes to have the crosser in it (m). */
export const AIR_WIDE_MAX = 40;
/** The frame as the cross is struck, when no build-up played: the crosser and the goal. */
export function airWideFrame(from: Vec2, ball: Vec2, base: Viewport, hw: number): Viewport {
  const y1 = Math.min(base.y1, AIR_TOP_Y);
  const x1 = Math.min(CX - GOAL_W / 2, ball.x, from.x) - SIDE_M, x2 = Math.max(CX + GOAL_W / 2, ball.x, from.x) + SIDE_M;
  const w = Math.min(AIR_WIDE_MAX, Math.max(base.x2 - base.x1, x2 - x1));
  // Too wide to fit: the crosser stays in, the far post may not.
  const cx = x2 - x1 <= w ? (x1 + x2) / 2 : from.x > CX ? x2 - w / 2 : x1 + w / 2;
  return { x1: cx - w / 2, x2: cx + w / 2, y1, y2: y1 + w * hw };
}

/** 0 = the wide frame, 1 = the close one: it starts in once the cross is up and is there before you hit it. */
export function airCamK(t: number, D: number): number {
  const u = Math.max(0, Math.min(1, (t - 0.12 * D) / (0.55 * D)));
  return u * u * (3 - 2 * u);
}
/** The build-up's own camera, slid across so the man who crosses it is in the picture as he does (k 0..1 of the way). */
export function keepIn(v: Viewport, p: Vec2, k: number, m = 3): Viewport {
  const dx = p.x < v.x1 + m ? p.x - m - v.x1 : p.x > v.x2 - m ? p.x + m - v.x2 : 0;
  return dx ? { ...v, x1: v.x1 + dx * k, x2: v.x2 + dx * k } : v;
}
/** How far that slide is in, t seconds from the cross (t < 0: before it). */
export function crosserK(t: number): number {
  const u = Math.max(0, Math.min(1, (t + 0.9) / 0.6));
  return u * u * (3 - 2 * u);
}
export const mixFrame = (a: Viewport, b: Viewport, k: number): Viewport => ({
  x1: a.x1 + (b.x1 - a.x1) * k, x2: a.x2 + (b.x2 - a.x2) * k, y1: a.y1 + (b.y1 - a.y1) * k, y2: a.y2 + (b.y2 - a.y2) * k,
});
/** Is the ball leaving this frame (within a metre of its edge, or past it)? The goal end does not count. */
export const nearEdge = (p: Vec2, v: Viewport): boolean => p.x < v.x1 + 1 || p.x > v.x2 - 1 || p.y > v.y2 - 1;
