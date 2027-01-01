/**
 * LIVE MATCH: YOUR FEET (from Leo's dribbling, docs/leo-dribbling on his branch).
 * The ball moves out and in with your stride, one touch a full stride. A touch
 * really knocks it away: it rolls on the grass by itself, you run after it and
 * your body turns to follow. Five moves are short pushes in a row, then a knock.
 *
 * Everything here is numbers about you (or your friend) kept in S.feet, so it
 * can be copied, sent and turned round like the rest of the match. Nothing here
 * is luck. Who falls for it is sim.ts's business.
 *
 * Angles are ways on the pitch: (cos a, sin a). "Right" of a way is a + 90 degrees.
 */
import { BALL_R, angDiff, clamp, hyp, k01, lerp, smooth, speedOf, type Ctl, type Man, type State } from "./base";

export type Trick = "chop" | "croqueta" | "elastico" | "rainbow" | "stepover";
export const TRICKS: Trick[] = ["chop", "croqueta", "elastico", "rainbow", "stepover"];
/** What the ball is doing. */
export const AT = 0, PUSH = 1, MOVE = 2, AWAY = 3;
export interface Feet {
  /** How far through your stride you are, 0..2 pi. It is 0 when your foot meets the ball. */
  ph: number;
  /** The way from you to the ball. */
  oa: number;
  /** AT your feet, a foot PUSHing it now, in the middle of a MOVE, or AWAY and you are after it. */
  on: number; /** Seconds into that. */ t: number;
  /** Which foot (0 left, 1 right), the way it pushes, and how hard (m/s). */
  i: number; a: number; v: number;
  /** The move: which, to which side (1 right), the way you faced, your speed then, and how far off the ball was. */
  k: number; dir: number; f: number; sp: number; d0: number;
  /** You can't take it again before this (S.t). */
  free: number;
  /** Your body is turning to this way, until then (S.t). */
  ty: number; end: number;
  /** Seconds since your last running touch, and since your last stepover. */
  job: number; over: number;
  /** When you last knocked it, and the last man it went past. */
  kt: number; nut: number;
  /** Your foot came round to the ball on this step. */
  tick: number;
}
export const newFeet = (): Feet => ({ ph: 0, oa: 0, on: 0, t: 0, i: 1, a: 0, v: 0, k: -1, dir: 1, f: 0, sp: 0, d0: 0, free: 0, ty: 0, end: 0, job: 9, over: 9, kt: -9, nut: -1, tick: 0 });

const TAU = Math.PI * 2;
/** One stride is longer the faster you go. */
export const strideRate = (sp: number) => sp / (0.55 + 0.115 * sp) * 1.9478;
export function stride(F: Feet, sp: number, dt: number) { F.ph += strideRate(sp) * dt; if (F.ph >= TAU) { F.ph -= TAU; F.tick = 1; } F.job = Math.min(9, F.job + dt); F.over = Math.min(9, F.over + dt); }

/** How far the ball gets from you over a stride: short at a jog, a good way at a sprint, and less the better you dribble. */
export function reach(sp: number, drib: number) { const loose = lerp(1.28, 0.78, k01(drib)), run = smooth((sp - 5.6) / 1.5); return sp > 0.7 ? loose * lerp(0.05 + 0.022 * sp, 0.62, run) : 0; }
const HOLD = 0.6;

/** The ball AT your feet, under a foot, or in a move. Moves it. True: it has just been let go. */
export function guide(S: State, m: Man, dt: number, away: number | null): boolean {
  const F = S.feet, b = S.ball; let gone = false; const N = 2, h = dt / N, x1 = m.x, y1 = m.y;
  for (let n = 1; n <= N && !gone; n++) {
    const back = dt - n * h, px = x1 - m.vx * back, py = y1 - m.vy * back; F.t += h;
    if (F.on === PUSH) {
      const ux = Math.cos(F.a), uy = Math.sin(F.a), rear = Math.abs(angDiff(m.face, F.a)) > 2.2, v = Math.min(2.3, F.v); b.vx = 0.96 * m.vx + v * ux; b.vy = 0.96 * m.vy + v * uy;
      if (F.t >= (rear ? 0.1 : Math.abs(Math.sin(angDiff(m.face, F.a))) > 0.5 ? 0.13 : 0.05)) { const k = rear ? 0.55 : 0.94; knock(S, m, k * m.vx + F.v * ux, k * m.vy + F.v * uy, 0, 0); gone = true; }
    } else if (F.on === MOVE) gone = move(S, m, px, py, h);
    else hold(S, m, px, py, h, away);
    b.x += b.vx * h; b.y += b.vy * h; if (F.on === MOVE && F.k === 3) b.z = Math.max(BALL_R, b.z + b.vz * h);
    apart(S, px, py);
  }
  if (!gone && !(F.on === MOVE && F.k === 3)) { b.z += (BALL_R - b.z) * (1 - Math.exp(-dt * 9)); b.vz = 0; }
  b.spin = 0; b.top = 0; b.knuckle = 0; b.inNet = false; return gone;
}
/** It is never inside your legs. */
export function apart(S: State, px: number, py: number) { const b = S.ball, d = hyp(b.x - px, b.y - py); if (d < 0.3 && b.z < 0.5 && !(S.feet.on === MOVE)) { const q = (0.3 - d) / (d || 1); b.x += (b.x - px) * q; b.y += (b.y - py) * q; } }

/** Close control: pulled towards a spot in front of you that goes out and in with your stride. */
function hold(S: State, m: Man, px: number, py: number, h: number, away: number | null) {
  const F = S.feet, b = S.ball, sp = speedOf(m), run = sp > 0.7 && away === null, want = away ?? m.face, e = angDiff(F.oa, want);
  F.oa = norm(F.oa + clamp(e * 16 * h, -12.5 * h, 12.5 * h));
  let D = (away === null ? HOLD : 0.5) + (run ? reach(sp, m.sk.drib) * Math.sin(F.ph / 2) : 0); D *= 1 - 0.3 * Math.min(1, Math.abs(e) / 2);
  const s = away !== null ? 0 : run ? 0.1 : 0.07, ux = Math.cos(F.oa), uy = Math.sin(F.oa); let gx = (px + ux * D - uy * s - b.x) * 15, gy = (py + uy * D + ux * s - b.y) * 15; const g = hyp(gx, gy); if (g > 6.5) { gx *= 6.5 / g; gy *= 6.5 / g; }
  const k = Math.min(1, 28 * h); b.vx += (m.vx + gx - b.vx) * k; b.vy += (m.vy + gy - b.vy) * k;
}
const norm = (a: number) => (a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a);

/** Let it go: it rolls by itself now, and you go after it. */
export function knock(S: State, m: Man, vx: number, vy: number, up: number, free: number) {
  const F = S.feet, b = S.ball, v = hyp(vx - m.vx, vy - m.vy); b.vx = vx; b.vy = vy; b.vz = up; if (up) b.z = Math.max(b.z, BALL_R + 0.03); b.spin = b.top = b.knuckle = 0;
  F.on = AWAY; F.t = 0; F.free = S.t + (free || (v > 2.6 ? 0.2 : 0.1)); F.kt = S.t; F.nut = -1; S.last = m.id; S.lastTeam = m.team;
  if (hyp(vx, vy) > 1.2) { F.ty = Math.atan2(vy, vx); F.end = S.t + 0.75; }
}

/** A move: the ball under your feet for a moment, then away. */
function move(S: State, m: Man, px: number, py: number, h: number): boolean {
  const F = S.feet, b = S.ball, fx = Math.cos(F.f), fy = Math.sin(F.f), rx = -fy * F.dir, ry = fx * F.dir, t = F.t;
  const go = (fw: number, sd: number, up: number, free: number) => { knock(S, m, fx * fw + rx * sd, fy * fw + ry * sd, up, free); return true; }, roll = (fw: number, sd: number) => { b.vx = 0.96 * m.vx + rx * sd + fx * fw; b.vy = 0.96 * m.vy + ry * sd + fy * fw; return false; };
  switch (TRICKS[F.k]) {
    case "chop": return t > 0.17 ? go(Math.max(1.4, 0.36 * F.sp), 4.7, 0, 0.24) : roll(-2.4, 3.3);
    case "croqueta": return t < 0.1 ? roll(0, 4.6) : go(Math.max(2.4, F.sp) + 2.4, 1.3, 0, 0.16);
    case "elastico": return go(Math.max(1.6, 0.9 * F.sp) + 1, 4.3, 0, 0);
    case "rainbow": {
      const u = t / 0.3, d = F.d0 - Math.min(1, 1.5 * u) * (F.d0 + 0.5); b.vx = (px + d * fx - b.x) * 30 + m.vx; b.vy = (py + d * fy - b.y) * 30 + m.vy; b.vz = u > 0.66 ? (BALL_R + (u - 0.66) * 1.235 - b.z) * 30 : 0; void h;
      return u >= 1 ? go(Math.max(1.2, F.sp) + 1.25, 0, 6.9, 0.7) : false;
    }
  }
  F.on = AT; return false;
}
/** Begin one. The ball must be at your feet or only just away. */
export function begin(S: State, m: Man, k: Trick, dir: number, i: number, f: number) {
  const F = S.feet; if (k === "stepover") { F.over = 0; F.i = i; F.dir = dir; return; }
  F.on = MOVE; F.t = 0; F.k = TRICKS.indexOf(k); F.dir = dir; F.i = i; F.f = f; F.sp = Math.max(0, m.vx * Math.cos(f) + m.vy * Math.sin(f)); F.d0 = hyp(S.ball.x - m.x, S.ball.y - m.y);
}

/**
 * Running after your own touch: the speed you want and how quickly you get it.
 * Your stick bends the run a little. Push right away from the ball and you are
 * in charge again (null).
 */
export function follow(S: State, m: Man, c: Ctl, cap: number): { x: number; y: number; acc: number } | null {
  const b = S.ball, mag = Math.min(1, hyp(c.mx, c.my)), stick = mag > 0.2 && !c.feet; let tx = b.x, ty = b.y, q = 0.05;
  do { const k = (1 - 0.09 * q) * q; tx = b.x + k * b.vx; ty = b.y + k * b.vy; if (hyp(tx - m.x, ty - m.y) - 0.6 <= q * cap) break; q += 0.08; } while (q < 1.8);
  // arrive behind it, on the way it is going
  const bs = hyp(b.vx, b.vy), wx = stick ? c.mx / mag : bs > 1 ? b.vx / bs : Math.cos(m.face), wy = stick ? c.my / mag : bs > 1 ? b.vy / bs : Math.sin(m.face); let dx = tx - wx * 0.5 - m.x, dy = ty - wy * 0.5 - m.y; const l = hyp(dx, dy) || 1; dx /= l; dy /= l;
  const ok = stick ? dx * wx + dy * wy : 0; if (stick && ok < -0.35 && S.feet.t > 0.25) return null;
  let v = stick ? (clamp(1.25 * ok + 0.125, 0, 1) * (cap - 5.2) + 5.2) * Math.max(0.6, mag) : c.feet ? 6.2 : 5.2; v = Math.max(v, Math.min(cap, bs + 1.8)); /* quick enough to get there */ if (stick && ok > 0.2) { dx = dx * 0.85 + wx * 0.15; dy = dy * 0.85 + wy * 0.15; }
  if (l < 0.7) { const k = l / 0.7; return { x: b.vx + (v * dx - b.vx) * k, y: b.vy + (v * dy - b.vy) * k, acc: 30 }; }
  return { x: v * dx, y: v * dy, acc: S.feet.t < 0.5 ? 24 : 20 };
}
/** Near enough, low enough and slow enough to have it back. */
export function regained(S: State, m: Man) { const F = S.feet, b = S.ball; return S.t > F.free && hyp(b.x - m.x, b.y - m.y) < 0.86 && b.z < 0.75 && hyp(b.vx - m.vx, b.vy - m.vy) < 9; }
export function settleFeet(S: State, m: Man) { const F = S.feet, b = S.ball; F.on = AT; F.t = 0; F.oa = Math.atan2(b.y - m.y, b.x - m.x); if (b.z > 0.2) b.vz *= 0.2; }
