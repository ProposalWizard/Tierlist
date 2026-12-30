/**
 * GOAL RECREATION — one real goal (scripts/matchday/goals.mjs) turned into a
 * short scripted move in our 3D world: who stands where, who runs where, the
 * assist, the finish, the keeper's dive, the net and the celebration.
 *
 * Pure DATA from the goal and a seed: every man's path and acts and the ball
 * are functions of t, so the same goal is the same film every time (the
 * cut-scene rule: a script played from t alone). The picture is
 * components/star/GoalRecreate3Dv2.tsx (play3d's people and clips, look H).
 *
 * Pitch frame = play3d's: metres, x across (goal centre CX = 34; the
 * attacker's right is +x), y out from the goal line (y = 0), z up.
 */
import type { Act3 } from "../play3d/player";

const CX = 34;
const G = 9.8;
const NET_Y = -1.85;
const BALL_Z = 0.11;
/** play3d/keeper.ts HAND_REACH: hands past the body on a full stretch. */
const HAND_REACH = 0.66;
/** clearOfKeeper: how far short of the ball his hands stop (m). */
const SHORT_M = 0.35;

export interface RecreateGoal {
  minute: string;
  team: string;
  teamAbbr: string;
  side: "home" | "away";
  scorerName: string;
  assister?: string | null;
  bodyPart: "right foot" | "left foot" | "header" | string;
  situation: "open play" | "corner" | "penalty" | "free kick" | "own goal" | "set piece" | "fast break" | string;
  assistType: "cross" | "through ball" | "headed pass" | "pass" | "corner" | "none" | string;
  startXY: { x: number; y: number };
  goalMouthTarget: string;
  goalMouth: { x: number; z: number };
  score: { home: number; away: number };
  period?: number;
  spotFromText?: boolean;
  text?: string;
  /** Optional, from a reference video (scripts/matchday/overrides): metres he carries a through ball before the shot (it is played to the spot this far back, straight). */
  carry?: number;
  /** Optional: how far off his line the keeper has come by the shot (metres from the goal line). */
  keeperOut?: number;
  /** Optional: which corner flag he celebrates at (x of the flag, 2 or 66). */
  celebX?: number;
}

export interface Kit { shirt: string; trim: string; shorts?: string; socks?: string; pattern?: { kind: "stripes" | "hoops" | "halves" | "sleeves"; colour: string } | null }
export interface RecreateMatch { home: { name: string; abbr: string; kit: Kit }; away: { name: string; abbr: string; kit: Kit }; goals: RecreateGoal[] }

type V2 = { x: number; y: number };
export interface Key { t: number; x: number; y: number }
export interface ActKey { t: number; act: Act3; /** The moment the clip's contact lands (actT = t − at; negative before it shows the wind-up). */ at: number }
export interface DiveKey { t0: number; side: number; up: number; travel: number }
export interface Actor {
  id: string;
  /** 0: the side attacking this goal (the scoring team's kit), 1: the side defending it. */
  team: 0 | 1;
  keeper: boolean;
  path: Key[];
  acts: ActKey[];
  /** Face this point while slow (else his run). */
  faceBall?: boolean;
  dive?: DiveKey;
}
export interface BallState { x: number; y: number; z: number; vx: number; vy: number; vz: number; inNet: boolean }
export interface GoalPlan {
  duration: number;
  /** The film starts here (s of plan time). */
  start: number;
  tContact: number;
  tGoal: number;
  scorer: string;
  actors: Actor[];
  ball(t: number): BallState;
  owner(t: number): string | null;
  /** The slow-motion replay: plan seconds [a, b]. */
  replay: [number, number];
  /** Where the shot was hit and where it went in (for cameras). */
  shotFrom: V2;
  target: { x: number; z: number };
  /** Notes on what is approximate (shown nowhere, read by the build log). */
  notes: string[];
}

// ── small maths ──
const sub = (a: V2, b: V2): V2 => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a: V2, b: V2): V2 => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a: V2, k: number): V2 => ({ x: a.x * k, y: a.y * k });
const len = (a: V2) => Math.hypot(a.x, a.y);
const norm = (a: V2): V2 => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l }; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const onPitch = (p: V2): V2 => ({ x: clamp(p.x, 0.5, 67.5), y: clamp(p.y, 0.4, 50) });

function rng(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/** Where a man is at t: his keys joined by straight lines, then averaged over ±0.18 s so his speed changes smoothly. */
export function pathAt(path: Key[], t: number): V2 {
  const raw = (tt: number): V2 => {
    if (tt <= path[0].t) return { x: path[0].x, y: path[0].y };
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      if (tt <= b.t) { const k = (tt - a.t) / Math.max(1e-6, b.t - a.t); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
    }
    const l = path[path.length - 1];
    return { x: l.x, y: l.y };
  };
  const W = 0.18, N = 6;
  let x = 0, y = 0;
  for (let i = 0; i <= N; i++) { const p = raw(t - W + (2 * W * i) / N); x += p.x; y += p.y; }
  return { x: x / (N + 1), y: y / (N + 1) };
}

/** A ball struck from `from` (height z0) to `to` (height z1) in `T` seconds, under gravity, bending `curl` metres sideways at the middle. */
function flight(from: V2, z0: number, to: V2, z1: number, T: number, curl = 0) {
  const vz = (z1 - z0 + 0.5 * G * T * T) / T;
  const d = sub(to, from), n = norm({ x: -d.y, y: d.x });
  return (tt: number): BallState => {
    const s = clamp(tt / T, 0, 1);
    const bend = curl * Math.sin(Math.PI * s);
    const dBend = curl * Math.PI * Math.cos(Math.PI * s) / T;
    return {
      x: from.x + d.x * s + n.x * bend, y: from.y + d.y * s + n.y * bend,
      z: z0 + vz * tt - 0.5 * G * tt * tt,
      vx: d.x / T + n.x * dBend, vy: d.y / T + n.y * dBend, vz: vz - G * tt, inNet: false,
    };
  };
}

export interface PlanOptions {
  seed?: number;
  /** Today's goal (M68): the ball never goes through the keeper. A shot he would reach sends him the other way; at the rest his hands stop short of it. Off: the highlight videos, as they were. */
  clearOfKeeper?: boolean;
}

/**
 * The plan for one goal. Plan time 0 is the first moment of the move; the
 * main film shows [start, duration].
 */
export function planGoal(goal: RecreateGoal, o: PlanOptions = {}): GoalPlan {
  const r = rng((o.seed ?? 1) * 7919 + Math.round(goal.startXY.x * 100) + Math.round(goal.startXY.y * 37));
  const notes: string[] = [];
  const sit = goal.situation;
  const pen = sit === "penalty";
  const fk = sit === "free kick";
  const og = sit === "own goal";
  const header = goal.bodyPart === "header";
  const left = goal.bodyPart === "left foot";
  // ── where it was hit and where it went in ──
  let S: V2 = onPitch({ x: goal.startXY.x, y: Math.max(1.2, goal.startXY.y) });
  if (pen) S = { x: CX, y: 11 };
  const Gm = { x: goal.goalMouth.x, y: 0, z: clamp(goal.goalMouth.z, 0.2, 2.15) };
  const u = norm(sub({ x: Gm.x, y: 0 }, S));
  const n: V2 = { x: -u.y, y: u.x };
  /** Which wing the ball comes from: +1 = +x. Crosses and corners come from the far side of the scorer. */
  /** A carried through ball: received R, carried straight to S. */
  const carry = Math.max(0, goal.carry ?? 0);
  const R: V2 = sub(S, mul(u, carry));
  const wing = Math.abs(S.x - CX) > 2 ? (S.x > CX ? -1 : 1) : r() < 0.5 ? -1 : 1;

  const acts: Record<string, ActKey[]> = {};
  const paths: Record<string, Key[]> = {};
  const team: Record<string, 0 | 1> = {};
  const scorer = og ? "og" : "scorer";

  // ── the assist: who plays it, from where, how ──
  type Assist = { from: V2; kind: "ground" | "loft" | "none" | "header"; T: number; z1: number; by: string | null; dribble?: boolean };
  const contactZ = header ? 1.95 : sit === "corner" || sit === "set piece" || goal.assistType === "cross" ? 0.45 : BALL_Z;
  let as: Assist;
  if (pen || fk) as = { from: S, kind: "none", T: 0, z1: BALL_Z, by: null };
  else if (sit === "corner") as = { from: { x: CX + wing * 33.6, y: 0.6 }, kind: "loft", T: 1.35, z1: contactZ, by: "assist" };
  else if (sit === "set piece") as = { from: onPitch({ x: CX + wing * 22, y: 27 }), kind: "loft", T: 1.4, z1: contactZ, by: "assist" };
  else if (goal.assistType === "cross" || og) as = { from: onPitch({ x: CX + wing * 25, y: clamp(S.y + 4, 7, 20) }), kind: "loft", T: 1.1, z1: og ? 0.4 : contactZ, by: "assist" };
  else if (goal.assistType === "headed pass") as = { from: add(S, add(mul(n, wing * 4.5), mul(u, -1.5))), kind: "header", T: 0.6, z1: contactZ, by: "assist" };
  else if (goal.assistType === "through ball" || sit === "fast break") as = { from: onPitch(add(S, add(mul(u, -17 - carry), mul(n, carry > 0 ? 0 : (r() < 0.5 ? -1 : 1) * 6)))), kind: "ground", T: 0, z1: BALL_Z, by: "assist" };
  else if (goal.assister) as = { from: onPitch(add(S, add(mul(u, -8), mul(n, (S.x > CX ? -1 : 1) * 8)))), kind: header ? "loft" : "ground", T: header ? 1.0 : 0, z1: contactZ, by: "assist" };
  else as = { from: onPitch(add(S, mul(u, -9))), kind: "none", T: 0, z1: BALL_Z, by: null, dribble: true };
  const carried = carry > 0 && as.kind === "ground";
  if (as.kind === "ground") as.T = carried ? clamp(len(sub(R, as.from)) / 18, 0.45, 1.6) : clamp(len(sub(S, as.from)) / 15, 0.45, 1.4);

  // ── the timeline ──
  const tAssist = 1.4;
  const tRecv = tAssist + as.T;
  const tCarry = carried ? carry / 8 : 0; // a sprint with the ball (Harry: "the speed is too slow")
  const tC = as.kind === "none" ? (pen || fk ? 1.7 : 1.9) : tAssist + as.T + tCarry;
  const speed = header ? 13 : pen ? 24 : fk ? 23 : og ? 15 : S.y < 7 ? 19 : 25;
  const C3 = { x: S.x, y: S.y, z: as.kind === "none" ? BALL_Z : as.z1 };
  const shotLen = Math.hypot(Gm.x - C3.x, Gm.y - C3.y, Gm.z - C3.z);
  const Tshot = shotLen / speed;
  const tGoal = tC + Tshot;
  const duration = tGoal + 1.9;
  const start = Math.max(0, (as.kind === "none" ? tC - 1.6 : carried ? tAssist - 0.1 : tAssist - 0.9));

  // the ball: before the assist, after it, the finish, the net
  const assistBall = as.kind === "loft" || as.kind === "header"
    ? flight(as.from, as.kind === "header" ? 1.9 : BALL_Z, S, as.z1, as.T)
    : as.kind === "ground" ? flight(as.from, BALL_Z, carried ? R : S, BALL_Z, as.T) : null;
  const curl = fk ? (Gm.x > S.x ? 1 : -1) * 1.6 : 0;
  const shot = flight(S, C3.z, { x: Gm.x, y: 0 }, Gm.z, Tshot, curl);
  // ── the scorer ──
  const footOff = header ? 0.15 : 0.5; // his body stands this far behind the ball at the contact
  const body = sub(S, mul(u, footOff));
  let runDir: V2;
  if (pen || fk) runDir = norm(add(u, mul(n, (left ? 1 : -1) * 0.7)));
  else if (as.kind === "loft" || as.kind === "header") runDir = norm(add(u, mul(n, wing * 0.6)));
  else if (as.kind === "ground" && goal.assistType === "through ball") runDir = u;
  else runDir = norm(add(u, mul(n, wing * 0.3)));
  const runLen = pen ? 3.2 : fk ? 2.6 : as.dribble ? 9 : header ? 6 : 7.5;
  const runT = pen || fk ? 1.0 : as.dribble ? 1.9 : 1.35;
  const s0 = onPitch(sub(carried ? R : body, mul(runDir, runLen)));
  // celebration: off towards the nearest corner flag
  const celebSide = (S.x > CX ? 1 : -1) * (r() < 0.25 ? -1 : 1);
  const celeb = onPitch({ x: goal.celebX ?? (celebSide > 0 ? 66 : 2), y: clamp(S.y * 0.4, 1, 12) });
  const after = add(body, mul(u, 1.1));
  const toCel = norm(sub(celeb, after));
  paths[scorer] = carried ? [
    { t: 0, ...s0 }, { t: tRecv - runT, ...s0 }, { t: tRecv, ...sub(R, mul(u, 0.4)) }, { t: tC, ...body },
    { t: tC + 0.45, ...after },
    { t: tGoal + 0.35, ...add(after, mul(toCel, 0.6)) },
    { t: tGoal + 1.25, ...add(after, mul(toCel, 5)) },
    { t: tGoal + 1.6, ...add(after, mul(toCel, 5.6)) },
  ] : [
    { t: 0, ...s0 }, { t: tC - runT, ...s0 }, { t: tC, ...body },
    { t: tC + 0.45, ...after },
    { t: tGoal + 0.35, ...add(after, mul(toCel, 0.6)) },
    { t: tGoal + 1.25, ...add(after, mul(toCel, 5)) },
    { t: tGoal + 1.6, ...add(after, mul(toCel, 5.6)) },
  ];
  team[scorer] = og ? 1 : 0;
  const finish: Act3 = og ? "touch" : header ? "header" : contactZ > 0.6 ? "volley" : "shot";
  acts[scorer] = [{ t: tC - (og ? 0.05 : 0.3), act: finish, at: tC }, ...(og ? [] : [{ t: tGoal + 1.15, act: "celebrate" as Act3, at: tGoal + 1.15 }])];
  if (left) notes.push("left foot: the strike clip is mirrored");

  // ── the assister ──
  if (as.by) {
    const id = "assist";
    team[id] = 0;
    const a = as.from;
    const setPiece = sit === "corner" || sit === "set piece";
    if (setPiece) {
      // a short run-up to a still ball
      const back = onPitch(sub(a, mul(norm(sub(S, a)), 2.2)));
      paths[id] = [{ t: 0, ...back }, { t: tAssist - 0.75, ...back }, { t: tAssist - 0.05, ...sub(a, mul(norm(sub(S, a)), 0.45)) }, { t: tAssist + 0.6, ...a }];
    } else {
      const dir = norm(sub(S, a));
      const a0 = onPitch(sub(a, mul(dir, 5)));
      paths[id] = [{ t: 0, ...a0 }, { t: tAssist, ...sub(a, mul(dir, 0.5)) }, { t: tAssist + 1.2, ...add(a, mul(dir, 2.4)) }, { t: tAssist + 3, ...add(a, mul(dir, 4)) }];
    }
    acts[id] = [{ t: tAssist - 0.2, act: as.kind === "loft" ? "loft" : as.kind === "header" ? "header" : "pass", at: tAssist }];
  }

  // ── the defenders and the keeper ──
  const k0: V2 = { x: CX + clamp((S.x - CX) * 0.16, -1.2, 1.2), y: pen ? 0.25 : clamp(0.6 + S.y * 0.05, 0.6, 1.6) };
  const short = o.clearOfKeeper ? SHORT_M : 0;
  // clearOfKeeper measures to the ball as it passes HIM (he can be metres off his line), not where it crosses the line
  const kAt = goal.keeperOut && !pen ? { x: CX + (S.x - CX) * 0.12, y: clamp(goal.keeperOut, 1, 6) } : k0;
  const past = short ? Gm.x + (S.x - Gm.x) * clamp(kAt.y / Math.max(0.5, S.y), 0, 1) - kAt.x : Gm.x - k0.x;
  let side = Math.sign(past) || 1;
  const reachWant = Math.abs(past);
  const wrongWay = reachWant < (short ? HAND_REACH + 0.9 + short : 0.9);
  if (wrongWay) { const coin = r() < 0.5 ? -1 : 1; side = short ? -side : coin; }
  const travel = wrongWay ? 1.2 : clamp(reachWant - HAND_REACH - 0.9 - short, 0, 2.2);
  if (goal.keeperOut && !pen) {
    // he comes off his line towards the ball as the man runs through
    const kOut = { x: CX + (S.x - CX) * 0.12, y: clamp(goal.keeperOut, 1, 6) };
    paths.keeper = [{ t: 0, ...k0 }, { t: Math.max(0.2, tC - 1.6), ...k0 }, { t: tC - 0.05, ...kOut }, { t: tC, ...kOut }];
  } else paths.keeper = [{ t: 0, ...k0 }, { t: tC, ...k0 }];
  team.keeper = 1;
  acts.keeper = [];
  const dive: DiveKey = { t0: tC + 0.14, side, up: wrongWay ? 0.25 : clamp((Gm.z - 0.4) / 2, 0, 1), travel };
  // a shot at the keeper's own body height and close to him he would save: the plan never asks him to

  const defs: { id: string; at: V2; to: V2; t1: number; t0?: number }[] = [];
  const offLine = (p: V2, m = 1.5): V2 => {
    // keep a man off the shot's line (from S to the goal) by m metres
    const d = sub(p, S), along = d.x * u.x + d.y * u.y, across = d.x * n.x + d.y * n.y;
    if (along > -0.5 && along < len(sub({ x: Gm.x, y: 0 }, S)) + 0.5 && Math.abs(across) < m) return add(p, mul(n, (Math.sign(across) || 1) * (m - Math.abs(across))));
    return p;
  };
  if (pen) {
    // everyone outside the box, by the D
    const xs = [-14, -9, -5, 5, 9, 14];
    xs.forEach((dx, i) => {
      const id = i % 2 ? `d${i}` : `m${i}`;
      const p = { x: CX + dx, y: 18 + (i % 3) * 0.8 };
      defs.push({ id, at: p, to: { x: p.x * 0.9 + CX * 0.1, y: 15.5 }, t1: tC + 0.6 });
      team[id] = i % 2 ? 1 : 0;
    });
  } else if (fk) {
    // the wall, 9.15 m from the ball, across the line to the near half of the goal
    const wallC = add(S, mul(u, 9.15));
    for (let i = 0; i < 4; i++) {
      const p = add(wallC, mul(n, (i - 1.5) * 0.62 + (curl > 0 ? -0.6 : 0.6)));
      defs.push({ id: `w${i}`, at: p, to: p, t1: 1 });
      team[`w${i}`] = 1;
    }
    defs.push({ id: "m1", at: onPitch(add(S, add(mul(n, 4), mul(u, 5)))), to: onPitch(add(S, add(mul(n, 4), mul(u, 7)))), t1: tC + 0.8 });
    team.m1 = 0;
  } else {
    // the man marking the scorer: a step late, beside him
    const mk = -sign(n.x * celebSide || 1);
    if (carried) {
      // a high, flat back four on his starting line; the pass goes between the centre backs (d1 right, d2 left),
      // who chase closest; the full backs start wider and finish wider and further behind (the reference clip)
      const line = (side: number, out: number, lag: number, id: string) =>
        defs.push({ id, at: onPitch(add(s0, mul(n, side))), to: onPitch(add(body, add(mul(n, out), mul(u, -lag)))), t1: tC + 0.1, t0: tRecv - 1.0 });
      line(2.4, 1.3, 1.2, "d1"); line(-2.6, -1.6, 2.2, "d2"); line(13, 5.5, 6.5, "d4"); line(-12, -7, 8, "d5");
    } else
    defs.push({ id: "d1", at: add(s0, add(mul(n, 1.6 * mk), mul(u, 1.2))), to: offLine(add(body, add(mul(n, 1.3 * mk), mul(u, 0.9))), 1.3), t1: tC + 0.1 });
    // a centre-half covering in front of goal (on a carried through ball: one more chasing, behind on his left)
    if (!carried) defs.push({ id: "d2", at: offLine({ x: CX - wing * 2.5, y: clamp(S.y * 0.55, 3, 9) }), to: offLine({ x: CX - wing * 1.5, y: clamp(S.y * 0.4, 2.5, 7) }), t1: tC + 0.3 });
    if (as.by) {
      // one closing the assister down
      const a = as.from, dirG = norm(sub({ x: CX, y: 0 }, a));
      defs.push({ id: "d3", at: onPitch(add(a, mul(dirG, 4.5))), to: onPitch(add(a, mul(dirG, 2.2))), t1: tAssist + 0.2 });
    }
    if (sit === "corner" || sit === "set piece" || as.kind === "loft") {
      defs.push({ id: "d4", at: offLine({ x: CX + wing * 3.5, y: 6.5 }), to: offLine({ x: CX + wing * 3, y: 5.5 }), t1: tC });
      defs.push({ id: "m1", at: offLine({ x: CX - wing * 4.5, y: 9 }), to: offLine({ x: CX - wing * 3.5, y: 4.5 }), t1: tC });
      defs.push({ id: "d5", at: offLine({ x: CX - wing * 5, y: 8 }), to: offLine({ x: CX - wing * 4, y: 4 }), t1: tC });
    } else {
      // a team-mate running in support
      if (carried) defs.push({ id: "m1", at: onPitch(add(s0, add(mul(n, -9), mul(u, -4)))), to: onPitch(add(body, add(mul(n, -9), mul(u, -11)))), t1: tC + 0.2, t0: tRecv - 1.35 });
      else defs.push({ id: "m1", at: onPitch(add(s0, mul(n, -wing * 7))), to: onPitch(offLine(add(body, add(mul(n, -wing * 6), mul(u, 2.5))))), t1: tC + 0.2 });
    }
    for (const d of defs) team[d.id] = d.id.startsWith("m") ? 0 : 1;
  }
  for (const d of defs) {
    paths[d.id] = [{ t: 0, ...d.at }, { t: d.t0 ?? Math.max(0.3, d.t1 - 1.6), ...d.at }, { t: d.t1, ...d.to }, { t: d.t1 + 1.5, ...add(d.to, mul(norm(sub(d.to, d.at)), 0.6)) }];
    acts[d.id] = [];
  }

  function sign(v: number) { return v < 0 ? -1 : 1; }

  // ── keep everyone apart (RUL-3D-005): push a man's whole path off anyone within 1.1 m ──
  const ids = Object.keys(paths);
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (let t = 0; t <= duration; t += 0.1) {
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i], b = ids[j];
        const pa = pathAt(paths[a], t), pb = pathAt(paths[b], t);
        const d = len(sub(pa, pb));
        if (d < 1.5) {
          // move the one who matters less (never the scorer, then never the assister or keeper)
          const rank = (id: string) => (id === scorer ? 3 : id === "assist" || id === "keeper" ? 2 : 1);
          const mv = rank(a) >= rank(b) ? b : a, still = mv === a ? b : a;
          const pm = pathAt(paths[mv], t), ps = pathAt(paths[still], t);
          const away = norm(len(sub(pm, ps)) > 1e-3 ? sub(pm, ps) : n);
          const k = 1.55 - d;
          paths[mv] = paths[mv].map((q) => ({ t: q.t, ...onPitch({ x: q.x + away.x * k, y: q.y + away.y * k }) }));
          moved = true;
        }
      }
    }
    if (!moved) break;
  }

  // ── the ball at t ──
  const owner = (t: number): string | null => {
    if (as.dribble && t < tC) return scorer;
    if (carried && t >= tRecv && t < tC) return scorer;
    if (as.by && as.kind !== "header" && !(sit === "corner" || sit === "set piece") && t < tAssist) return "assist";
    return null;
  };
  const netT = (0 - NET_Y) / Math.max(1, Math.abs(shot(Tshot).vy)); // time from the line to the back of the net
  const ball = (t: number): BallState => {
    if (t < tC) {
      if (as.dribble) {
        const p = pathAt(paths[scorer], t), q = pathAt(paths[scorer], t + 0.05);
        const f = norm(sub(q, p).x || sub(q, p).y ? sub(q, p) : u);
        return { x: p.x + f.x * 0.6, y: p.y + f.y * 0.6, z: BALL_Z, vx: (q.x - p.x) / 0.05, vy: (q.y - p.y) / 0.05, vz: 0, inNet: false };
      }
      if (carried && t >= tRecv) {
        const p = pathAt(paths[scorer], t), q = pathAt(paths[scorer], t + 0.05);
        const f = len(sub(q, p)) > 1e-4 ? norm(sub(q, p)) : u;
        return { x: p.x + f.x * 0.6, y: p.y + f.y * 0.6, z: BALL_Z, vx: (q.x - p.x) / 0.05, vy: (q.y - p.y) / 0.05, vz: 0, inNet: false };
      }
      if (as.kind === "none" || t < tAssist) {
        if (as.by && owner(t) === "assist") {
          const p = pathAt(paths.assist, t), q = pathAt(paths.assist, t + 0.05);
          const f = norm(len(sub(q, p)) > 1e-4 ? sub(q, p) : norm(sub(S, as.from)));
          return { x: p.x + f.x * 0.55, y: p.y + f.y * 0.55, z: BALL_Z, vx: (q.x - p.x) / 0.05, vy: (q.y - p.y) / 0.05, vz: 0, inNet: false };
        }
        const at = as.kind === "none" ? S : as.from;
        return { x: at.x, y: at.y, z: as.kind === "header" ? 1.9 : BALL_Z, vx: 0, vy: 0, vz: 0, inNet: false };
      }
      return assistBall!(t - tAssist);
    }
    if (t < tGoal) return shot(t - tC);
    const end = shot(Tshot);
    const s = t - tGoal;
    if (s < netT) return { ...end, x: end.x + end.vx * s, y: end.y + end.vy * s, z: Math.max(BALL_Z, end.z + end.vz * s - 4.9 * s * s), inNet: true };
    // in the back of the net: drops, a small bounce, rolls back a little
    const at = { x: end.x + end.vx * netT, y: NET_Y, z: Math.max(BALL_Z, end.z + end.vz * netT - 4.9 * netT * netT) };
    const q = s - netT;
    const zDrop = at.z - 4.9 * q * q;
    let z = zDrop;
    if (zDrop < BALL_Z) { const tf = Math.sqrt(Math.max(0, (at.z - BALL_Z) / 4.9)); const q2 = q - tf; const v = 4.9 * tf * 0.35 * 2; z = Math.max(BALL_Z, BALL_Z + v * q2 - 4.9 * q2 * q2); }
    return { x: at.x, y: Math.min(-0.4, NET_Y + 0.5 * Math.min(q, 0.8)), z, vx: 0, vy: q < 0.8 ? 0.5 : 0, vz: 0, inNet: true };
  };

  const actors: Actor[] = ids.map((id) => ({
    id, team: team[id], keeper: id === "keeper", path: paths[id], acts: acts[id] ?? [],
    faceBall: id !== scorer || true, dive: id === "keeper" ? dive : undefined,
  }));
  return {
    duration, start, tContact: tC, tGoal, scorer, actors, ball, owner,
    replay: [Math.max(start, tC - 0.45), tGoal + 0.3],
    shotFrom: S, target: { x: Gm.x, z: Gm.z }, notes,
  };
}
