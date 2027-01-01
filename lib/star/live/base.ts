/**
 * LIVE MATCH: THE BASICS (Mikey, 25 Dec 2026).
 *
 * The live match is a separate, playable 22-man game. It shares nothing that
 * can change the real game: no career, no save, no money, no energy. Its ball
 * and people started as a copy of lib/star/play3d and live here on their own,
 * so nothing done here can move the real match or the training games.
 *
 * Frame: pitch metres. x across (0..68, middle 34), y along (0..105), z up.
 * Team 0 (yours) attacks the goal at y = 0; team 1 attacks y = 105.
 * The picture is X = x - 34, Y = z, Z = y (the same as play3d's).
 *
 * Everything the match knows is one plain object (State), with its own random
 * numbers inside it. So a moment can be copied and played again ("What if?"),
 * and a test can run a whole match with no screen.
 */
import type { Feet } from "./feet";

export const W = 68, L = 105, CX = 34;
export const GOAL_W = 7.32, GOAL_H = 2.44, POST1 = CX - GOAL_W / 2, POST2 = CX + GOAL_W / 2;
export const BALL_R = 0.11, BOX_D = 16.5, BOX_HALF = 20.16, SIX_D = 5.5, SIX_HALF = 9.16, PEN_Y = 11;
export const G = 9.8;
export const STEP = 1 / 60;

export type Side = 0 | 1;
export const other = (t: Side): Side => (t === 0 ? 1 : 0);
/** Metres from a team's OWN goal line (0) to the goal it attacks (105). */
export const U = (t: Side, y: number) => (t === 0 ? L - y : y);
export const Yof = (t: Side, u: number) => (t === 0 ? L - u : u);
/** Across the pitch from a team's own left (0) to its right (68). */
export const V = (t: Side, x: number) => (t === 0 ? x : W - x);
export const Xof = V;
/** The way a team attacks along y. */
export const dirY = (t: Side) => (t === 0 ? -1 : 1);
/** The goal line a team attacks. */
export const goalY = (t: Side) => (t === 0 ? 0 : L);

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const hyp = Math.hypot;
export const smooth = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
export const sig = (x: number) => 1 / (1 + Math.exp(-x));
export function angDiff(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export type Role = "GK" | "LB" | "LCB" | "RCB" | "RB" | "DM" | "LCM" | "RCM" | "LW" | "ST" | "RW";
export const ROLES: Role[] = ["GK", "LB", "LCB", "RCB", "RB", "DM", "LCM", "RCM", "LW", "ST", "RW"];

/** 0..100 each. */
export interface Skills {
  pace: number; power: number; tech: number; pass: number; shoot: number;
  drib: number; def: number; phys: number; head: number; keep: number;
}

/** What the picture shows him doing. */
export type Act =
  | "none" | "touch" | "pass" | "loft" | "shot" | "finesse" | "volley" | "header" | "dive-header" | "overhead"
  | "backheel" | "outside" | "toe" | "chip" | "chest" | "thigh" | "tackle" | "slide" | "stumble" | "fall" | "block"
  | "feint" | "stepover" | "dragback" | "nutmeg" | "cut" | "dive" | "catch" | "smother" | "throw" | "punch" | "throw-in" | "point" | "despair" | "celebrate"
  | "knee-slide" | "airplane" | "backflip" | "statue" | "roar" | "hug" | "applause";

export type RunKind = "behind" | "short" | "overlap" | "near" | "far" | "edge" | "decoy";
export interface Run { kind: RunKind; x: number; y: number; from: number; until: number }

export type GkMode = "set" | "rush" | "dive" | "block" | "down" | "hold";
export interface Gk {
  mode: GkMode; t: number; shot: number; tx: number; tz: number; react: number; x0: number; y0: number; stretch: number; close: number;
  side: number; up: number; prog: number;
}

export interface Man {
  id: number; team: Side; role: Role; slot: number; name: string; num: number;
  you: boolean; keeper: boolean; off: boolean;
  /** Height (m) and build (1 = average). Drawn, and used in the air and shoulder to shoulder. */
  tall: number; build: number;
  x: number; y: number; vx: number; vy: number; face: number;
  sk: Skills; energy: number;
  /** Seconds before he may play the ball again. */
  cool: number;
  /** Seconds he can't act: beaten, stumbling, on the floor. */
  stun: number;
  act: Act; actT: number;
  /** Where he is going, how hard (m/s), and what he looks at. */
  tx: number; ty: number; sp: number; lx: number; ly: number; look: boolean;
  think: number; run: Run | null; runCool: number; mark: number; tackleAt: number;
  yellow: boolean; gk: Gk | null;
  /** Extra acceleration after a trick, seconds. */
  burst: number;
  shield: boolean;
}

export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  /** Side spin (+ bends left of the way it travels), top spin, and the wobble of a knuckleball. */
  spin: number; top: number; knuckle: number;
  inNet: boolean;
}

export type ShotKind =
  | "normal" | "finesse" | "power" | "low" | "chip" | "outside" | "knuckle" | "toe" | "backheel"
  | "first-time" | "half-volley" | "volley" | "header" | "diving-header" | "overhead" | "penalty" | "free-kick";

export type EventKind =
  | "kickoff" | "pass" | "shot" | "goal" | "save" | "catch" | "post" | "block" | "deflect" | "tackle" | "miss-tackle" | "foul" | "yellow" | "red"
  | "offside" | "corner" | "throw-in" | "goal-kick" | "free-kick" | "penalty" | "handball" | "touch" | "heavy" | "header" | "bounce"
  | "skill" | "beaten" | "lunge" | "wide" | "call" | "dummy" | "half" | "full" | "interception" | "clear" | "whistle" | "net" | "spill" | "point" | "info";
export interface Ev { t: number; k: EventKind; who?: number; to?: number; team?: Side; n?: number; s?: string }

/** A club's own way of playing. line: metres higher (or deeper); press: 0..1 more men after the ball; room: how loosely they mark; shadow: their best defender follows you; keep: they'd rather pass than run. */
export interface Way { line?: number; press?: number; room?: number; shadow?: boolean; keep?: number }
export type RestartKind = "kickoff" | "throw-in" | "goal-kick" | "corner" | "free-kick" | "penalty";
export interface Restart {
  kind: RestartKind; team: Side; x: number; y: number; taker: number; t: number;
  /** Everyone is in place. */
  ready: boolean;
  /** A quick one is on (free kicks, the first moments). */
  quick: boolean; wall: number[]; direct: boolean;
}

export interface PassInfo { from: number; to: number; x: number; y: number; t: number; eta: number; loft: boolean; through: boolean }
export interface ShotInfo { by: number; seq: number; t: number; kind: ShotKind; xg: number; on: boolean; x: number; z: number; saved: boolean }

/** What the other side has noticed about you (Defenders learn you). */
export interface Habits { left: number; right: number; skill: number; fake: number; shotL: number; shotR: number; penL: number; penR: number; penC: number; early: number }

export interface TeamStats { shots: number; on: number; goals: number; passes: number; passOk: number; corners: number; fouls: number; poss: number; xg: number; saves: number; tackles: number; offsides: number }
export interface YouStats {
  goals: number; assists: number; shots: number; on: number; passes: number; passOk: number; beaten: number; lost: number;
  tackles: number; xg: number; keyPasses: number; duelsWon: number; duelsLost: number; touches: number; dist: number; top: number;
}

/** Your thumbs. */
export interface Ctl { mx: number; my: number; sprint: boolean; shield: boolean; /** Held: run at the man with the ball and stay in his way. */ press?: boolean; /** Seconds since you last touched a control. */ idle?: number; /** Your sticks are your feet just now: no running, you glide. */ feet?: boolean }
export interface Queued { kind: ShotKind | "auto"; dx: number; dy: number; power: number; curl: number; at: number; hold: boolean }

/** The other person's side of everything that is about "you" (two.ts). */
export type Pal = Pick<State, "you" | "human" | "ctl" | "queued" | "call" | "dummy" | "lunge" | "lungeOk" | "slide" | "seen" | "still" | "straight" | "wayA" | "habits" | "feet" | "me" | "rival" | "rivalDuels" | "help">;
export interface State {
  seed: number; r: number; t: number;
  /** The match clock in seconds (0..5400 plus added time), and which half. */
  clock: number; half: 1 | 2; added: number; over: boolean;
  /** Somebody has to go through: level at full time means extra time, next goal wins; still level, penalties (who won them). */
  knock?: boolean; golden?: boolean; pens?: Side;
  /** Two people in one match: the other one, and who kicked off first. */
  pal?: Pal; first?: Side;
  /** Clock seconds a second of play is worth. */
  rate: number;
  score: [number, number]; men: Man[]; ball: Ball;
  owner: number; last: number; lastTeam: Side; prevToucher: number;
  /** Since when he has had it. */
  ownT: number;
  pass: PassInfo | null; shot: ShotInfo | null; shotSeq: number;
  /** Who was offside when the ball was last played. */
  offs: number[];
  phase: "play" | "dead" | "goal" | "break" | "end";
  phaseT: number; restart: Restart | null; kickTeam: Side;
  /** You are playing him (false: the computer moves him, the ball is far away). */
  human: boolean; you: number; ctl: Ctl; queued: Queued | null;
  /** Your call: where you want it, until when. */
  call: { x: number; y: number; until: number; space: boolean } | null;
  /** A dummy: let the next ball run past you. */
  dummy: number;
  /** A foul on you waiting for your answer (stay up or go down). */
  adv: { by: number; until: number; x: number; y: number; hard: number; box: boolean } | null;
  /** A man going in on you: you can see it coming and get out of the way. */
  lunge: { by: number; t0: number; at: number; vx: number; vy: number; /** He was in your path when he went. */ front?: boolean } | null;
  /** No new challenge on you before this. */
  lungeOk: number;
  /** Your slide: until when, and whether it has met anything. */
  slide: { until: number; hit: boolean } | null;
  /** How much the game helps you: 1 plenty .. 0 none. */
  help: number; /** When you last had the ball (or play stopped). */ seen?: number; /** How the other side plays (see Way). */ way?: Way; /** Which lesson this is: no offside, and your team-mate behaves. */ lesson?: string; /** Seconds you have stood still with the ball. */ still?: number; /** Seconds you have sprinted the same way with it, and which way. */ straight?: number; wayA?: number;
  /** Your feet and the ball (feet.ts). */ feet: Feet;
  habits: Habits; rival: number; rivalDuels: [number, number];
  momentum: number; rain: number; wear: number;
  ev: Ev[]; stats: [TeamStats, TeamStats]; me: YouStats;
  /** Team plan, refreshed ten times a second. */
  plan: [Plan, Plan]; planT: number;
  scorer: number; assist: number; lastPasser: number;
  /** Practice: no clock, no half time, ends when the ball is dead. */
  practice: boolean;
  /** How strong the computer is overall (0.8 easy .. 1.2 hard). */
  level: number; /** The road's climb: 0 the first club .. 1 the last. Not set in lessons and practice. */ edge?: number; /** Your signature moves (career.ts). */ perks?: string[];
  /** The other side is a man short, or yours: only for the picture and the talk. */
  lastMinute: boolean;
  /** Seconds since the ball was last near a goal, a shot, or changed hands: keeps the game moving. */
  quiet: number;
}
export interface Plan { chase: number; chase2: number; cover: number; line: number; press: number; marks: number[]; hasBall: boolean }

export function rand(S: State): number {
  S.r = (S.r + 0x6d2b79f5) | 0;
  let t = Math.imul(S.r ^ (S.r >>> 15), 1 | S.r);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function gauss(S: State): number {
  let u = 0; while (u < 1e-9) u = rand(S);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand(S));
}
export const k01 = (v: number) => clamp(v, 0, 100) / 100;
export function emit(S: State, k: EventKind, o: Omit<Ev, "t" | "k"> = {}) { S.ev.push({ t: S.t, k, ...o }); if (S.ev.length > 400) S.ev.splice(0, 200); }

export const top = (m: Man) => (6.5 + m.sk.pace * 0.0235) * (0.87 + 0.13 * m.energy);
export const speedOf = (m: Man) => hyp(m.vx, m.vy);
export const distTo = (m: Man, x: number, y: number) => hyp(m.x - x, m.y - y);
export const live = (m: Man) => !m.off;
/** Roughly how long he needs to get to a point, from the way he is moving now. */
export function reachTime(m: Man, x: number, y: number, slack = 0.6): number {
  // where he drifts to in the first moment, then flat out
  const dx = x - (m.x + m.vx * 0.22), dy = y - (m.y + m.vy * 0.22);
  const d = Math.max(0, hyp(dx, dy) - slack);
  return 0.16 + d / (top(m) * 0.86) + Math.max(0, m.stun);
}

/** The chance a shot from here goes in, before anyone gets in the way (fitted to real shots). */
export function openXg(t: Side, x: number, y: number): number {
  const gy = goalY(t), dy = Math.max(0.3, Math.abs(y - gy)), d = hyp(x - CX, dy);
  const a = Math.abs(Math.atan2(POST2 - x, dy) - Math.atan2(POST1 - x, dy));
  return sig(-0.95 - 0.115 * d + 1.45 * a);
}
/** How dangerous it is to have the ball here (0..about 0.4). */
export function threat(t: Side, x: number, y: number): number {
  const u = U(t, y);
  return 0.62 * openXg(t, x, y) * (u > 60 ? 1 : 0.3) + 0.006 + 0.065 * smooth((u - 8) / 84);
}
