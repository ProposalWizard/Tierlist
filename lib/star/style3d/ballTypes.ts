/**
 * THE BALLS THAT CAN COME TO YOU (Harry, 28 Dec 2026: "different kick screens … bouncing ball, high, low, if it's a cross
 * tracking the ball until you have to hit it"). One screen (eyeView.ts) plays them all; a type is only these numbers.
 * In every match since 30 Dec 2026: BALL_MIX says how often each comes in each division. See one: /star-mss-dev?ball=<id>.
 * Pure: no React, no canvas, no random numbers. Test: tests/star/ballTypes.mts.
 */
import type { CrossPath } from "../headerBeat";
import type { AirKind } from "../airControl";
import { airZOf, type AirHeighted } from "../airDrawings";
import type { DribbleLevel } from "../dribbleDeal";
import type { LeadIn } from "../leadIn";
import { CX } from "../pitch";
import type { EyeFeel } from "./eyeView";
import type { MatchScenario } from "../scenarios";

type P2 = { x: number; y: number };

export interface BallType {
  id: string; name: string;
  /** What you do with it, as the match knows it. */
  kind: AirKind;
  /** Where it comes from, from where you hit it (m): to the side it comes from, and towards the goal line. `flag`: the corner flag. */
  side: number; fwd: number; flag?: boolean;
  /** m/s along the ground: with the distance, how long you have, inside `dur` (s, at the top of the ladder). */
  pace: number; dur: readonly [number, number];
  /** How far off the man it comes from may be (m), and who he is: the man the drawing has out wide, him only if he is at the byline, or any team-mate near you. */
  range: readonly [number, number]; from: "wide" | "byline" | "near";
  /** Its height as it leaves him (m), then each stretch of its flight: until this share of the way, to this height, going this much over the straight line between. A stretch that ends at 0 is a bounce. */
  z0: number; arc: { to: number; z: number; over: number }[];
  /** How you meet it (eyeView.ts), so no two kinds look the same as you hit them. */
  eye: EyeFeel;
}
export const BALL_TYPES: readonly BallType[] = [
  { id: "cross", name: "High cross", kind: "volley", side: 25, fwd: 4, pace: 17, range: [17, 40], dur: [1.2, 1.36], from: "wide", z0: 0.3, arc: [{ to: 1, z: 0.9, over: 1.9 }], eye: { side: 14, lean: -7 } },
  { id: "driven", name: "Low driven cross", kind: "volley", side: 23, fwd: 4, pace: 16.5, range: [14, 34], dur: [1.15, 1.45], from: "wide", z0: 0.15, arc: [{ to: 1, z: 0.4, over: 0.7 }], eye: { side: 4, lean: 6, down: 0.12 } },
  { id: "bouncing", name: "Bouncing ball", kind: "volley", side: 12, fwd: 5, pace: 9.5, range: [8, 20], dur: [1.15, 1.6], from: "near", z0: 0.2, arc: [{ to: 0.38, z: 0, over: 1.4 }, { to: 0.74, z: 0, over: 1.15 }, { to: 1, z: 0.5, over: 0.35 }], eye: { side: -10, lean: 3 } },
  { id: "dropping", name: "Dropping from high", kind: "volley", side: 5, fwd: 9, pace: 6.5, range: [8, 20], dur: [1.3, 1.7], from: "near", z0: 0.3, arc: [{ to: 1, z: 1.12, over: 3.2 }], eye: { side: 0 } },
  { id: "rolling", name: "Rolling to you", kind: "volley", side: 9, fwd: 6, pace: 7.5, range: [6, 16], dur: [1.1, 1.5], from: "near", z0: 0, arc: [{ to: 1, z: 0, over: 0 }], eye: { side: -4 } },
  { id: "cutback", name: "Cut-back", kind: "volley", side: 13, fwd: 8, pace: 11, range: [8, 24], dur: [1.1, 1.4], from: "byline", z0: 0, arc: [{ to: 1, z: 0, over: 0 }], eye: { side: 15, lean: 4 } },
  { id: "corner", name: "Corner", kind: "header", side: 0, fwd: 0, flag: true, pace: 17.5, range: [20, 40], dur: [1.5, 1.9], from: "wide", z0: 0, arc: [{ to: 1, z: 1.95, over: 1.9 }], eye: { side: 10, jumpers: 3 } },
  { id: "headcross", name: "Cross to your head", kind: "header", side: 25, fwd: 4, pace: 17, range: [12, 36], dur: [1.2, 1.42], from: "wide", z0: 0.3, arc: [{ to: 1, z: 1.95, over: 1.5 }], eye: { side: 10, lean: 3 } },
];
/** At the bottom of the ladder a ball takes this much longer to reach you than at the top (a high cross: about 1.8 s against 1.35). How long it is good to hit does not change. */
export const SLOW_AT_BOTTOM = 1.33;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Its flight from `from` to `spot`, reaching you `endZ` m up (absent: the type's own height). `level`: 0 the bottom of the ladder … 1 the Premier League. */
export function flightOf(b: BallType, from0: P2, spot0: P2, level = 1, endZ = b.arc[b.arc.length - 1].z, minS = 0): CrossPath {
  const from = { x: from0.x, y: from0.y }, spot = { x: spot0.x, y: spot0.y }; // (copies: the build-up moves the match's own ball about while this runs)
  const durS = Math.max(minS, clamp(Math.hypot(spot.x - from.x, spot.y - from.y) / b.pace, b.dur[0], b.dur[1]) * (SLOW_AT_BOTTOM + (1 - SLOW_AT_BOTTOM) * clamp(level, 0, 1)));
  return {
    durS,
    at(t) {
      const u = clamp(t / durS, 0, 1);
      let a = 0, z = b.z0;
      for (const s of b.arc) { const to = s.to === 1 ? endZ : s.z; if (u <= s.to) { const v = (u - a) / Math.max(1e-6, s.to - a); z = z + (to - z) * v + 4 * s.over * v * (1 - v); break; } a = s.to; z = to; }
      return { x: from.x + (spot.x - from.x) * u, y: from.y + (spot.y - from.y) * u, z: Math.max(0, z) };
    },
  };
}
/** The same from its usual place, on the right (1) or the left (-1): the camera's own checks. */
export function ballPath(b: BallType, spot: P2, side: 1 | -1, level = 1): CrossPath {
  return flightOf(b, b.flag ? { x: side > 0 ? 67.6 : 0.4, y: 0.4 } : { x: clamp(spot.x + side * b.side, 1, 67), y: Math.max(1, spot.y - b.fwd) }, spot, level);
}

// ── WHICH BALL, BY DIVISION (Harry, 30 Dec 2026: "Use all eight") ──
//
// A header stays a header and a first-time hit stays one (the match still decides how many of each), so each column's two halves
// add up to 48 and 52. To change how often a ball comes, change its number here; nothing else.

/** Out of every 100 headers and first-time hits: National League and below, League Two, League One, Championship, Premier League and Europe. */
export const BALL_MIX: Readonly<Record<string, readonly [number, number, number, number, number]>> = {
  headcross: [34, 32, 30, 28, 26], corner: [14, 16, 18, 20, 22],
  rolling: [20, 17, 13, 10, 8], bouncing: [14, 13, 12, 10, 8], cutback: [6, 7, 9, 11, 12],
  cross: [6, 7, 8, 9, 9], driven: [3, 4, 5, 7, 9], dropping: [3, 4, 5, 5, 6],
};
/** The table's column for the level a match is played at (dribbleDeal.ts dribbleLevelFor: your own division, cups too; Europe: the top). */
export const BALL_COLUMN: Readonly<Record<DribbleLevel, number>> = { national: 0, league_two: 1, league_one: 2, championship: 3, premier: 4, europe: 4 };
/** One ball for this kind of chance, `u` a number 0..1. Null: not a header or a first-time hit. */
export function pickBall(kind: string, column: number, u: number): BallType | null {
  const own = BALL_TYPES.filter((b) => b.kind === kind);
  let x = u * own.reduce((n, b) => n + BALL_MIX[b.id][column], 0);
  for (const b of own) if ((x -= BALL_MIX[b.id][column]) < 0) return b;
  return own[own.length - 1] ?? null;
}

// ── FROM THE DRAWING ──
//
// Everyone stands where the team drew them. A ball comes from a man the drawing already has: the one it has out wide, or for a
// short ball a nearer team-mate. A drawing with no such man, or with somebody standing in the ball's way, is not used for that ball.

/** Nobody but the two of you is this near the ball on its way (m), below head height. */
const LANE_M = 0.9, OVER_HEAD = 1.95;
/** It never comes from behind you: he is at most this far round from the goal (a cross; a short ball), so you can watch it in and have the goal in front of you as you hit it. */
const WIDE_TURN = (135 * Math.PI) / 180, NEAR_TURN = (105 * Math.PI) / 180;
/** Which of these team-mates it comes from (the first is the man out wide), or -1. `others`: everyone else but you. */
export function passerFor(b: BallType, ball: P2, mates: readonly P2[], others: readonly P2[], endZ?: number): number {
  let best = -1, bs = Infinity;
  mates.forEach((m, i) => {
    if (i && b.from !== "near") return;
    const d = Math.hypot(m.x - ball.x, m.y - ball.y);
    if (d < b.range[0] || d > b.range[1]) return;
    if (b.flag && !(m.y < 2.7 && Math.min(m.x, 68 - m.x) < 2.7)) return;
    if (b.from === "byline" && !(m.y < 7 && m.y < ball.y - 2)) return;
    if (b.from === "near" && m.y < 4) return; // that is a cut-back
    if (Math.abs(Math.atan2((m.x - ball.x) * -ball.y - (m.y - ball.y) * (CX - ball.x), (m.x - ball.x) * (CX - ball.x) + (m.y - ball.y) * -ball.y)) > (b.from === "near" ? NEAR_TURN : WIDE_TURN)) return;
    const f = flightOf(b, m, ball, 1, endZ), rest = [...mates.filter((q) => q !== m), ...others];
    for (let k = 1; k < 24; k++) {
      const p = f.at((f.durS * k) / 24), left = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (p.z < OVER_HEAD && left > 1.2 && rest.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < LANE_M)) return;
    }
    const s = Math.abs(d - (b.range[0] + b.range[1]) / 2);
    if (s < bs) { bs = s; best = i; }
  });
  return best;
}
/** Can this drawing bring this ball? */
export function drawingBrings(ms: MatchScenario, b: BallType): boolean {
  const crosser = ms.players.find((p) => p.label === "CROSSER");
  if (!crosser) return false;
  const mates = [crosser, ...ms.players.filter((p) => p.side === "teammate" && p !== crosser)];
  return passerFor(b, ms.ball, mates, ms.players.filter((p) => p.side === "opponent")) >= 0;
}
/** A chance as it is served: which ball comes, and how fast (0 the bottom of the ladder … 1 the top). Plain data on the chance, so a replay has it too. */
export interface AirBall { id: string; level: number }
type Run = { pos: P2; to: P2 };
type Served = AirHeighted & { ball: P2; teammates: P2[]; defenders: P2[]; keeper: P2; runner: Run | null; secondaryRunners?: Run[] };
/** Give a served chance this ball: the man it comes from becomes the one who plays it (the two swap places; nobody stands anywhere new). False: it cannot come here. */
export function giveBall(sc: Served, b: BallType, level: number): boolean {
  if (sc.kind !== b.kind) return false;
  const runs = [...(sc.runner ? [sc.runner] : []), ...(sc.secondaryRunners ?? [])], men = [...sc.teammates, ...runs.map((q) => q.pos)];
  const i = sc.teammates.length ? passerFor(b, sc.ball, men, [...sc.defenders, sc.keeper], b.kind === "header" ? airZOf(sc) : undefined) : -1;
  if (i < 0) return false;
  const a = men[0], m = men[i], at = { x: a.x, y: a.y }, run = runs[i - sc.teammates.length];
  a.x = m.x; a.y = m.y; m.x = at.x; m.y = at.y;
  if (run) { run.to.x = at.x; run.to.y = at.y; }
  sc.airBall = { id: b.id, level };
  if (b.kind === "volley") sc.airZ = b.arc[b.arc.length - 1].z; // a header keeps its own height
  return true;
}
/** The served chance's ball, or null (a real moment, an older chance): it comes the way it always has. */
export const ballOf = (sc: AirHeighted): BallType | null => (sc.airBall ? BALL_TYPES.find((b) => b.id === sc.airBall!.id) ?? null : null);
/** Its flight when no build-up played: from the man who plays it. */
export function servedFlight(sc: AirHeighted & { ball: P2; teammates: P2[] }): CrossPath | null {
  const b = ballOf(sc), c = sc.teammates[0];
  return b && c ? flightOf(b, c, sc.ball, sc.airBall!.level, b.kind === "header" ? airZOf(sc) : undefined) : null;
}
/** Nobody is made to run faster than this for a quick ball (m/s); it comes that little bit later instead. */
const TOP_RUN = 9.4;
/** A build-up whose last pass is this chance's ball. The last pass takes the ball's own time and the running fits it: the man who plays it is on the ball as it leaves him, the rest have from just before it too, so a quick ball does not make anybody sprint faster than a man can. */
export function leadWithBall(lead: LeadIn, sc: AirHeighted & { ball: P2 }, keys: readonly string[] = []): LeadIn {
  const b = ballOf(sc), n = lead.passStart?.length ?? 0;
  if (!b || !n || lead.offside) return lead;
  const t0 = lead.passStart![n - 1], was = lead.durS - t0;
  if (!(was > 0.05)) return lead;
  const w = Math.max(n > 1 ? lead.passStart![n - 2] : 0, t0 - 1.5), by = lead.passMen?.[n - 1]?.from;
  let v = 0; // the fastest anybody runs in it
  for (const key of keys) for (let t = w + 0.1; t <= lead.durS; t += 0.1) { const p = lead.posAt(key, t - 0.1), q = lead.posAt(key, t); if (p && q) v = Math.max(v, Math.hypot(p.x - q.x, p.y - q.y) / 0.1); }
  const f = flightOf(b, lead.ballAt(t0), sc.ball, sc.airBall!.level, b.kind === "header" ? airZOf(sc) : undefined, Math.min(was, w + ((lead.durS - w) * v) / TOP_RUN - t0)), z0 = lead.ballAt(t0).z, durS = t0 + f.durS;
  const old = (t: number) => (t <= t0 ? t : t < durS ? t0 + ((t - t0) * was) / f.durS : lead.durS + (t - durS));
  const k = (lead.durS - w) / (durS - w);
  const run = (key: string, t: number) => (f.durS >= was || w >= t0 || !by || key === by || t <= w || t >= durS ? old(t) : w + (t - w) * k);
  return {
    ...lead, durS,
    ballAt: (t) => { if (t <= t0) return lead.ballAt(t); const p = f.at(t - t0); return { ...p, z: p.z + (z0 - b.z0) * Math.max(0, 1 - (t - t0) / 0.12) }; },
    posAt: (key, t) => lead.posAt(key, run(key, t)),
    passEnd: lead.passEnd ? [...lead.passEnd.slice(0, n - 1), durS] : lead.passEnd,
    captionAt: lead.captionAt && ((t) => lead.captionAt!(old(t))),
    onTick: lead.onTick && ((t, done) => lead.onTick!(old(t), done)),
  };
}
