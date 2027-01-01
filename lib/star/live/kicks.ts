/**
 * LIVE MATCH: EVERY WAY TO PLAY THE BALL. Shots of every kind, passes along
 * the grass and in the air, first touches, tackles. You and the computer's
 * men use the same ones, so a good striker is good whoever is moving him.
 */
import {
  BALL_R, CX, G, GOAL_H, POST1, POST2, angDiff, clamp, emit, gauss, goalY, hyp, k01, lerp, openXg, rand, speedOf, U,
  type Man, type ShotKind, type State,
} from "./base";
import { airKeep, crossAt, rollSpeed, rollTime } from "./ball";

export const ground = (S: State) => ({ wet: S.rain, wear: S.wear });

export interface ShotSpec { speed: number; err: number; curl: number; low: number; high: number; act: Man["act"]; label: string }
/** speed: how hard against a normal one; err: how wild; curl: its own bend; low..high: the heights it goes for. */
export const SHOTS: Record<ShotKind, ShotSpec> = {
  normal: { speed: 1, err: 1, curl: 0, low: 0.25, high: 1.9, act: "shot", label: "Shot" },
  finesse: { speed: 0.92, err: 1.25, curl: 0.54, low: 0.5, high: 1.95, act: "finesse", label: "Curler" },
  power: { speed: 1.2, err: 1.55, curl: 0, low: 0.5, high: 2.2, act: "shot", label: "Power shot" },
  low: { speed: 1.02, err: 0.9, curl: 0, low: 0.14, high: 0.35, act: "shot", label: "Low drive" },
  chip: { speed: 0.55, err: 1.05, curl: 0, low: 0.9, high: 1.9, act: "chip", label: "Chip" },
  outside: { speed: 0.95, err: 1.35, curl: -1, low: 0.4, high: 1.8, act: "outside", label: "Outside of the foot" },
  knuckle: { speed: 1.1, err: 1.45, curl: 0, low: 0.7, high: 2.1, act: "shot", label: "Knuckleball" },
  toe: { speed: 0.82, err: 1.3, curl: 0, low: 0.13, high: 0.6, act: "toe", label: "Toe poke" },
  backheel: { speed: 0.6, err: 1.8, curl: 0, low: 0.12, high: 0.3, act: "backheel", label: "Backheel" },
  "first-time": { speed: 1.03, err: 1.25, curl: 0, low: 0.2, high: 1.8, act: "shot", label: "First time" },
  "half-volley": { speed: 1.1, err: 1.4, curl: 0, low: 0.3, high: 2.0, act: "shot", label: "Half-volley" },
  volley: { speed: 1.06, err: 1.5, curl: 0, low: 0.4, high: 2.0, act: "volley", label: "Volley" },
  header: { speed: 0.6, err: 1.35, curl: 0, low: 0.4, high: 2.0, act: "header", label: "Header" },
  "diving-header": { speed: 0.66, err: 1.5, curl: 0, low: 0.2, high: 1.3, act: "dive-header", label: "Diving header" },
  overhead: { speed: 0.92, err: 1.9, curl: 0, low: 0.5, high: 2.0, act: "overhead", label: "Overhead kick" },
  penalty: { speed: 0.98, err: 0.7, curl: 0, low: 0.15, high: 1.95, act: "shot", label: "Penalty" },
  "free-kick": { speed: 0.92, err: 0.85, curl: 0.8, low: 1.1, high: 2.05, act: "finesse", label: "Free kick" },
};

/** Which kick suits the ball as it is: on the floor, bouncing, chest high, behind you … */
export function pickKind(S: State, m: Man, dx: number, dy: number, firstTime: boolean): ShotKind {
  const b = S.ball, sp = speedOf(m), aim = Math.atan2(dy, dx), off = Math.abs(angDiff(m.face, aim));
  if (b.z > 1.35) {
    if (off > 2.1 && b.z < 2.1) return "overhead";
    return b.z < 1.75 && sp > 4.2 ? "diving-header" : "header";
  }
  if (b.z > 0.62) return off > 2.1 ? "overhead" : b.z < 1.1 && sp > 5 && b.z > 0.85 ? "diving-header" : "volley";
  if (b.z > 0.24) return "half-volley";
  if (off > 2.2) return "backheel";
  if (nearest(S, m).d < 0.95) return "toe";
  if (hyp(b.x - m.x, b.y - m.y) > 1.15) return "toe";
  return firstTime ? "first-time" : "normal";
}

export function nearest(S: State, m: Man): { d: number; m: Man | null } {
  let d = 99, n: Man | null = null;
  for (const q of S.men) { if (q.off || q.team === m.team || q.stun > 0.25) continue; const e = hyp(q.x - m.x, q.y - m.y); if (e < d) { d = e; n = q; } }
  return { d, m: n };
}
/** 0 (all the time in the world) .. 1 (someone on top of him). */
export const pressure = (S: State, m: Man) => clamp(1 - (nearest(S, m).d - 0.7) / 3.2, 0, 1);

export interface ShotAsk { kind: ShotKind; dx: number; dy: number; power: number; curl: number; /** 0 perfect .. 1 awful. */ timing: number; exact?: boolean; /** Under 1: a steadier foot (you, with the aim helping). */ steady?: number; /** Go for this height at the goal. */ high?: number }

/** The flight a shot asks for, with no luck in it: also what the aiming line draws. */
export function shotFlight(S: State, m: Man, a: ShotAsk) {
  const sp = SHOTS[a.kind], b = S.ball, p = clamp(a.power, 0, 1.15);
  const pow = k01(a.kind.includes("header") ? (m.sk.head + m.sk.phys) / 2 : m.sk.power);
  const v = (12 + (13.5 + pow * 6) * Math.min(1, p)) * sp.speed;
  const d0 = hyp(a.dx, a.dy) || 1, ux = a.dx / d0, uy = a.dy / d0;
  // to the goal line, if it is going that way; else a flat strike
  const gy = goalY(m.team), toLine = (gy - b.y) / (uy || 1e-6);
  const d = toLine > 0 && toLine < 60 ? Math.max(3, toLine) : 22;
  const over = Math.max(0, p - 0.94) * 9;
  let h = lerp(sp.low, sp.high, clamp((p - 0.12) / 0.8, 0, 1)) + over * (a.kind === "low" || a.kind === "toe" ? 0.25 : 1);
  if (a.high !== undefined) h = a.high + over;
  if (toLine <= 0 || toLine >= 60) h = 0.6;
  const spin = clamp(a.curl + sp.curl * 0.55 * curlWay(m, ux, uy, b.x), -1.3, 1.3) * (0.45 + k01(m.sk.tech) * 0.55) * 0.95;
  let s = v, T = d / (s * 0.95), vz: number;
  if (a.kind === "chip") {
    // up over the keeper, down under the bar
    T = clamp(0.75 + d * 0.028, 0.8, 1.7); s = d / T / airKeep(T); vz = (h - b.z) / T + 0.5 * G * T;
  } else { T = d / s / airKeep(d / s); vz = (h - b.z) / T + 0.5 * G * T; }
  // a bent ball starts wide and comes back to where it was aimed
  const bend = Math.atan(spin * 0.48 * T / 2 * 0.92);
  const c = Math.cos(bend), n = Math.sin(bend);
  return { vx: (ux * c - uy * n) * s, vy: (ux * n + uy * c) * s, vz, spin, top: a.kind === "power" || a.kind === "volley" ? 0.25 : 0, T, d, h, speed: s };
}
/** A curler starts outside the far post and bends back in: which spin does that from here. */
function curlWay(m: Man, ux: number, uy: number, bx: number) {
  if (Math.abs(uy) < 1e-3) return 0;
  void ux;
  return (bx < CX ? 1 : -1) * (m.team === 0 ? 1 : -1);
}

/** Strike it. Returns the angle it went off by (radians). */
export function shoot(S: State, m: Man, a: ShotAsk): number {
  const f = shotFlight(S, m, a), sp = SHOTS[a.kind], b = S.ball;
  const air = a.kind === "header" || a.kind === "diving-header";
  const skill = k01(air ? m.sk.head : a.kind === "penalty" ? (m.sk.shoot + m.sk.tech) / 2 : m.sk.shoot * 0.65 + m.sk.tech * 0.35);
  const press = a.kind === "penalty" || a.kind === "free-kick" ? 0 : pressure(S, m);
  const run = clamp(speedOf(m) / 9, 0, 1);
  const body = clamp((Math.abs(angDiff(m.face, Math.atan2(a.dy, a.dx))) - 0.7) / 1.6, 0, 1) * (a.kind === "backheel" || a.kind === "overhead" ? 0 : 1);
  const P = m.you ? S.perks : undefined, mine = P ? (P.includes("curler") && (a.kind === "finesse" || Math.abs(a.curl) > 0.3) ? 0.65 : 1) * (P.includes("clutch") && S.clock > 4500 ? 0.65 : 1) * (P.includes("fox") && f.d < 13 ? 0.6 : 1) : 1;
  // degrees, one standard deviation
  const sd = (0.75 + (1 - skill) * 3.6) * sp.err * (m.you && S.perks?.includes("rocket") ? 0.9 : 1 + clamp((f.d - 20) * 0.05, 0, 0.8)) * (1 + press * 1.25 + run * 0.3 + body * 1.1 + a.timing * 1.9 + Math.max(0, a.power - 0.8) * 1.1) * (1 + (1 - m.energy) * 0.35) * (a.steady ?? 1) * mine * (m.you && !S.practice && !S.lesson ? 1 + clamp(((S.straight ?? 0) - 1) / 0.7, 0, 1) * 3.2 : 1); // flat out for a while: no time to set himself. Ease off, cut inside or take a touch first
  const off = gauss(S) * sd * Math.PI / 180, c = Math.cos(off), n = Math.sin(off);
  const gy = goalY(m.team), xg = openXg(m.team, b.x, b.y) * (air ? 0.62 : 1);
  b.vx = f.vx * c - f.vy * n; b.vy = f.vx * n + f.vy * c;
  const upErr = gauss(S) * sd * 0.02 * f.speed;
  b.vz = Math.max(b.z > 0.5 ? -9 : 0, f.vz + upErr + a.timing * 1.2 * rand(S));
  const soft = 1 - a.timing * 0.25 - press * 0.1; b.vx *= soft; b.vy *= soft;
  b.spin = f.spin; b.top = f.top; b.knuckle = a.kind === "knuckle" ? 0.5 + rand(S) : 0; b.inNet = false; b.z = Math.max(b.z, BALL_R + 0.01);
  S.owner = -1; S.last = m.id; S.lastTeam = m.team; S.pass = null; S.shotSeq++;
  // where it will cross the line, for the keeper and the counting
  const X = crossAt(b, ground(S), gy), T = X ? X.t : -1, x = X?.x ?? 0, z = X?.z ?? 9, on = !!X && x > POST1 && x < POST2 && z < GOAL_H;
  const near = U(m.team, b.y) > 58 && T > 0 && Math.abs(x - CX) < 14;
  S.shot = { by: m.id, seq: S.shotSeq, t: S.t, kind: a.kind, xg: a.kind === "penalty" ? 0.77 : xg, on, x, z, saved: false };
  if (near) {
    const st = S.stats[m.team]; st.shots++; st.xg += S.shot.xg; if (on) st.on++;
    if (m.id === S.you) { S.me.shots++; S.me.xg += S.shot.xg; if (on) S.me.on++; noteShot(S, x); }
    if (S.lastPasser === S.you && m.id !== S.you) S.me.keyPasses++;
  }
  m.act = sp.act; m.actT = 0; m.cool = 0.4; m.shield = false;
  S.quiet = 0;
  emit(S, "shot", { who: m.id, team: m.team, s: a.kind, n: f.speed });
  return off;
}
function noteShot(S: State, x: number) { if (x < CX) S.habits.shotL++; else S.habits.shotR++; }

/** Everyone in front of the ball when it is played: offside if they are the first to touch it. */
export function markOffside(S: State, by: Man) { if (S.lesson) { S.offs = []; return; }
  S.offs = [];
  const line = offLine(S, by.team);
  const bu = U(by.team, S.ball.y);
  for (const q of S.men) if (!q.off && q.team === by.team && q !== by && U(q.team, q.y) > Math.max(line, bu, 52.5) + 0.12) S.offs.push(q.id);
}
/** The second-last man of the other side, from the attackers' side (u). */
export function offLine(S: State, t: 0 | 1): number {
  let a = 0, b = 0;
  for (const q of S.men) { if (q.off || q.team === t) continue; const u = U(t, q.y); if (u > a) { b = a; a = u; } else if (u > b) b = u; }
  return b;
}

export interface PassAsk { /** Seconds the runner needs: it is weighted to meet him. */ meet?: number; to: number; x: number; y: number; loft: boolean; through?: boolean; cross?: boolean; act?: Man["act"]; exact?: boolean }

export function passArrive(d: number) { return clamp(3.4 + d * 0.2, 4.2, 9.5); }
export function passTime(S: State, d: number, loft: boolean) {
  if (loft) return 0.75 + d * 0.036;
  return rollTime(d, rollSpeed(d, passArrive(d), ground(S)), ground(S));
}

export function pass(S: State, m: Man, a: PassAsk) {
  const b = S.ball, sk = k01(m.sk.pass), pr = pressure(S, m);
  const dx = a.x - b.x, dy = a.y - b.y, d = Math.max(0.6, hyp(dx, dy));
  const turn = clamp((Math.abs(angDiff(m.face, Math.atan2(dy, dx))) - 1.2) / 1.6, 0, 1);
  const sd = (0.7 + (1 - sk) * 3.6) * (1 + pr * 0.7 + turn * 0.9) * (a.exact ? 0.32 : m.team === 1 && S.human ? 1 + S.help * ((S.edge === undefined ? 1.3 : 0.9 - S.edge * 0.7) + clamp((S.t - (S.seen ?? 0) - 10) / 10, 0, 1.4)) : 1); // the longer they keep it from you, the looser they get
  const off = gauss(S) * sd * Math.PI / 180, len = 1 + gauss(S) * (0.012 + (1 - sk) * 0.07) * (1 + pr * 0.4) * (a.exact ? 0.4 : 1);
  const c = Math.cos(off), n = Math.sin(off), ux = (dx * c - dy * n) / d, uy = (dx * n + dy * c) / d;
  markOffside(S, m);
  let eta: number;
  if (!a.loft) {
    const v = rollSpeed(d * len, a.through ? a.meet !== undefined ? clamp(d / Math.max(0.5, a.meet) * 0.62, 2.6, Math.min(6, passArrive(d))) : Math.min(6, passArrive(d)) : passArrive(d), ground(S));
    b.vx = ux * v; b.vy = uy * v; b.vz = 0; b.z = BALL_R; b.spin = 0; b.top = 0.3; eta = rollTime(d, v, ground(S));
  } else {
    const T = a.cross ? 0.8 + d * 0.026 : clamp(a.meet ?? 0, 0.75 + d * 0.036, 1.1 + d * 0.05), v = d * len / T / airKeep(T);
    // a cross drops to head height; a long ball drops to the chest
    const z1 = a.cross ? 1.75 : 0.9;
    b.vx = ux * v; b.vy = uy * v; b.vz = (z1 - b.z) / T + 0.5 * G * T; b.z = Math.max(b.z, BALL_R + 0.01); b.top = 0; b.knuckle = 0; eta = T;
    b.spin = 0;
  }
  b.inNet = false; b.knuckle = 0;
  S.owner = -1; S.last = m.id; S.lastTeam = m.team; S.shot = null; S.lastPasser = m.id;
  S.pass = { from: m.id, to: a.to, x: b.x + ux * d * len, y: b.y + uy * d * len, t: S.t, eta, loft: a.loft, through: !!a.through };
  m.act = a.act ?? (a.loft ? "loft" : "pass"); m.actT = 0; m.cool = 0.35; m.shield = false;
  S.stats[m.team].passes++; if (m.id === S.you) S.me.passes++;
  if (S.call && a.to === S.you) S.call = null;
  emit(S, "pass", { who: m.id, to: a.to, team: m.team, n: d, s: a.cross ? "cross" : a.through ? "through" : a.loft ? "long" : "short" });
}

/** Hoof it. */
export function clear(S: State, m: Man, x: number, y: number) {
  const b = S.ball, dx = x - b.x, dy = y - b.y, d = Math.max(8, hyp(dx, dy)), T = 1 + d * 0.03, v = d / T, off = gauss(S) * 0.12, c = Math.cos(off), n = Math.sin(off);
  markOffside(S, m);
  b.vx = (dx * c - dy * n) / d * v; b.vy = (dx * n + dy * c) / d * v; b.vz = 0.5 * G * T; b.z = Math.max(b.z, 0.12); b.spin = 0; b.top = 0; b.knuckle = 0;
  S.owner = -1; S.last = m.id; S.lastTeam = m.team; S.pass = null; S.shot = null; S.lastPasser = -1;
  m.cool = 0.4; m.act = b.z > 1.3 ? "header" : "loft"; m.actT = 0;
  emit(S, "clear", { who: m.id, team: m.team });
}

/**
 * A first touch. Good ones go where he wants to go next (`ax`,`ay`: your thumb,
 * or the way he means to turn); poor ones get away from him.
 */
export function firstTouch(S: State, m: Man, ax: number, ay: number): boolean {
  const b = S.ball, rel = hyp(b.vx - m.vx, b.vy - m.vy, b.vz), tech = k01(m.sk.tech), pr = pressure(S, m);
  const hard = rel / (15 + tech * 17) + (b.z > 1.35 ? 0.3 : b.z > 0.7 ? 0.12 : 0) + pr * 0.13 + S.rain * 0.05;
  const clean = rand(S) < clamp(1.38 - hard, 0.15, 0.99);
  const a = hyp(ax, ay);
  const high = b.z;
  if (clean) {
    // kill it, or take it on the way he is going
    const push = Math.min(1, a) * (1.2 + speedOf(m) * 0.42);
    const ux = a > 0.1 ? ax / a : Math.cos(m.face), uy = a > 0.1 ? ay / a : Math.sin(m.face);
    b.x = m.x + ux * 0.5; b.y = m.y + uy * 0.5; b.z = high > 0.7 ? Math.min(high, 0.7) : BALL_R; b.vz = 0;
    b.vx = m.vx * 0.85 + ux * push; b.vy = m.vy * 0.85 + uy * push;
    m.cool = 0.16;
    S.owner = m.id; S.ownT = S.t;
  } else {
    const an = Math.atan2(b.vy, b.vx) + (rand(S) - 0.5) * 1.9, s = clamp(rel * (0.2 + rand(S) * 0.22), 1.8, 6.5);
    b.vx = m.vx * 0.5 + Math.cos(an) * s; b.vy = m.vy * 0.5 + Math.sin(an) * s; b.vz = high > 0.6 ? 1.2 + rand(S) * 1.5 : 0.3;
    m.cool = 0.3; S.owner = -1;
    emit(S, "heavy", { who: m.id, team: m.team });
  }
  b.spin = 0; b.top = 0; b.knuckle = 0;
  m.act = high > 1.4 ? "header" : high > 1.0 ? "chest" : high > 0.55 ? "thigh" : "touch"; m.actT = 0;
  S.last = m.id; S.lastTeam = m.team;
  return clean;
}

/** Knock it on ahead of him as he runs. Faster means further: a poor dribbler loses it at a sprint. */
export function dribbleTouch(S: State, m: Man, ux: number, uy: number, close: number) {
  const b = S.ball, sp = speedOf(m), dr = k01(m.sk.drib), pr = pressure(S, m);
  let len = (0.34 + 0.13 * sp) * (1 - close * 0.35) * (1 + gauss(S) * (0.05 + (1 - dr) * 0.16)) * (1 + S.wear * 0.12);
  const loose = rand(S) < (0.002 + (1 - dr) * 0.02) * (sp > 6 ? 1 : 0.35) * (1 + pr * 1.4 + S.rain * 0.4);
  if (loose) { len *= 2.4; emit(S, "heavy", { who: m.id, team: m.team }); }
  const u = Math.sqrt(2 * 1.9 * Math.max(0.05, len));
  b.x = lerp(b.x, m.x + ux * 0.42, 0.75); b.y = lerp(b.y, m.y + uy * 0.42, 0.75);
  if (b.z < 0.4) b.z = BALL_R;
  b.vx = ux * (sp + u); b.vy = uy * (sp + u); b.vz = 0; b.spin = 0; b.top = 0;
  m.cool = 0.13; S.last = m.id; S.lastTeam = m.team;
  if (m.id === S.you) S.me.touches++;
  if (m.act === "none" || m.actT > 0.5) { m.act = "touch"; m.actT = 0; }
}

/** Is the way from the ball to a point clear? Smallest gap in seconds between the ball and the first man to get there. */
export function laneMargin(S: State, t: 0 | 1, x: number, y: number, loft: boolean, eta: number): number {
  const b = S.ball, dx = x - b.x, dy = y - b.y, d = hyp(dx, dy);
  let worst = 3;
  const n = loft ? 1 : 5;
  for (const q of S.men) {
    if (q.off || q.team === t || q.stun > 0.5) continue;
    // too far away to matter
    if (hyp(q.x - (b.x + dx / 2), q.y - (b.y + dy / 2)) > d / 2 + 12) continue;
    for (let i = 1; i <= n; i++) {
      const f = loft ? 1 : i / n, px = b.x + dx * f, py = b.y + dy * f, tb = eta * (loft ? 1 : f * (0.72 + 0.28 * f));
      const gap = Math.max(0, hyp(px - q.x - q.vx * 0.2, py - q.y - q.vy * 0.2) - 0.55) / 6.4 + 0.12 - tb;
      if (gap < worst) worst = gap;
    }
  }
  return worst;
}
