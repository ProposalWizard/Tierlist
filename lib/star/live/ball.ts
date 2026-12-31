/**
 * LIVE MATCH: THE BALL. Started as a copy of lib/star/play3d/ball.ts (the same
 * flight, bounce, roll, posts and net) and grown to a whole pitch: a goal at
 * each end, a wet pitch, and the knuckleball's wobble.
 */
import { BALL_R, CX, G, GOAL_H, L, POST1, POST2, W, type Ball } from "./base";

const AIR_DRAG = 0.12, ROLL = 1.9, BOUNCE_VZ = 0.62, BOUNCE_H = 0.86, CURL = 0.48, FRAME_R = 0.06, FRAME_BOUNCE = 0.62, NET = 1.9;
const SUB = 1 / 240;

export type BallHit = "bounce" | "post" | "goal" | "over";
export interface Ground { wet: number; wear: number }

export function newBall(x = CX, y = L / 2): Ball { return { x, y, z: BALL_R, vx: 0, vy: 0, vz: 0, spin: 0, top: 0, knuckle: 0, inNet: false }; }

/** Move the ball. `goals` off: only the grass (for looking ahead). */
export function moveBall(b: Ball, dt: number, gr: Ground, goals: boolean, out: BallHit[], t = 0) {
  let left = dt;
  while (left > 1e-9) { const h = Math.min(SUB, left); left -= h; sub(b, h, gr, goals, out, t); t += h; }
}

function sub(b: Ball, dt: number, gr: Ground, goals: boolean, out: BallHit[], t: number) {
  const y0 = b.y, air = b.z > BALL_R + 0.02;
  if (air) {
    if (b.spin) { const ax = b.spin * CURL * b.vy, ay = -b.spin * CURL * b.vx; b.vx += ax * dt; b.vy += ay * dt; }
    if (b.knuckle) { const s = Math.hypot(b.vx, b.vy) || 1, a = Math.sin(t * 11 + b.knuckle * 7) * 5.5 * Math.min(1, s / 22); b.vx += -b.vy / s * a * dt; b.vy += b.vx / s * a * dt; }
    const k = 1 - AIR_DRAG * dt; b.vx *= k; b.vy *= k;
    b.vz -= b.top * 3.2 * dt;
  }
  b.vz -= G * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  let bounced = false;
  if (b.z <= BALL_R) {
    b.z = BALL_R;
    if (b.vz < -0.7) {
      const keep = Math.min(0.97, BOUNCE_H * (1 + gr.wet * 0.09) * (1 + b.top * 0.1));
      if (b.vz < -1.6) out.push("bounce");
      b.vz = -b.vz * (BOUNCE_VZ - gr.wet * 0.08);
      b.vx *= keep; b.vy *= keep; b.spin *= 0.55; b.knuckle = 0; b.top *= 0.5; bounced = true;
    } else b.vz = 0;
  }
  if (!bounced && b.z <= BALL_R + 0.03 && b.vz <= 0.01) {
    const s = Math.hypot(b.vx, b.vy), drop = ROLL * (1 - gr.wet * 0.28 + gr.wear * 0.18) * dt;
    if (s <= drop) { b.vx = 0; b.vy = 0; b.spin = 0; } else { const f = (s - drop) / s; b.vx *= f; b.vy *= f; }
  }
  if (!goals) return;
  // work at the near goal: the far one is the same thing turned round
  const far = b.y > L / 2;
  if (far) { flip(b); }
  goalEnd(b, far ? L - y0 : y0, dt, out);
  if (far) { flip(b); }
}
function flip(b: Ball) { b.y = L - b.y; b.vy = -b.vy; b.x = W - b.x; b.vx = -b.vx; }

function goalEnd(b: Ball, y0: number, dt: number, out: BallHit[]) {
  const hit = FRAME_R + BALL_R;
  if (b.z < GOAL_H + FRAME_R && Math.abs(b.y) < hit + 0.06) {
    for (const px of [POST1, POST2]) {
      const dx = b.x - px, d = Math.hypot(dx, b.y);
      if (d < hit && d > 1e-6) {
        const nx = dx / d, ny = b.y / d, vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { b.vx -= (1 + FRAME_BOUNCE) * vn * nx; b.vy -= (1 + FRAME_BOUNCE) * vn * ny; b.spin *= 0.3; b.knuckle = 0; out.push("post"); }
        b.x = px + nx * hit; b.y = ny * hit;
      }
    }
  }
  if (b.x > POST1 - FRAME_R && b.x < POST2 + FRAME_R) {
    const dz = b.z - GOAL_H, d = Math.hypot(b.y, dz);
    if (d < hit && d > 1e-6) {
      const ny = b.y / d, nz = dz / d, vn = b.vy * ny + b.vz * nz;
      if (vn < 0) { b.vy -= (1 + FRAME_BOUNCE) * vn * ny; b.vz -= (1 + FRAME_BOUNCE) * vn * nz; b.spin *= 0.3; b.knuckle = 0; out.push("post"); }
      b.y = ny * hit; b.z = GOAL_H + nz * hit;
    }
  }
  if (y0 > 0 && b.y <= 0 && !b.inNet) {
    if (b.x > POST1 && b.x < POST2 && b.z < GOAL_H) { b.inNet = true; out.push("goal"); } else out.push("over");
  }
  if (b.inNet) {
    const k = Math.max(0, 1 - 3.2 * dt); b.vx *= k; b.vy *= k;
    const back = -NET + BALL_R;
    if (b.y < back) { b.y = back; b.vy = Math.abs(b.vy) * 0.12; }
    if (b.y > -BALL_R && b.vy > 0) { b.vy = -b.vy * 0.2; b.y = -BALL_R; }
    if (b.x < POST1 + BALL_R) { b.x = POST1 + BALL_R; b.vx = Math.abs(b.vx) * 0.2; }
    if (b.x > POST2 - BALL_R) { b.x = POST2 - BALL_R; b.vx = -Math.abs(b.vx) * 0.2; }
    const roof = GOAL_H * (1 + b.y / NET) - BALL_R;
    if (b.z > roof) { b.z = Math.max(BALL_R, roof); if (b.vz > 0) b.vz = 0; }
  }
}

export interface PathPt { t: number; x: number; y: number; z: number }
/** The way the ball is going, every 0.1 s. */
export function lookAhead(b: Ball, gr: Ground, seconds = 3, t0 = 0): PathPt[] {
  const c = { ...b }, o: PathPt[] = [{ t: 0, x: c.x, y: c.y, z: c.z }], none: BallHit[] = [];
  for (let i = 1; i <= seconds * 10; i++) { coarse(c, 0.1, gr, t0 + i * 0.1); o.push({ t: i * 0.1, x: c.x, y: c.y, z: c.z }); }
  void none;
  return o;
}
/** Where the ball really crosses a line across the pitch: the same flight it is about to fly. null: it never gets there. */
export function crossAt(b: Ball, gr: Ground, y: number): PathPt | null {
  const c = { ...b, knuckle: 0 }, none: BallHit[] = [], s = Math.sign(y - b.y); if (!s || s * b.vy < 1) return null;
  for (let t = 0; t < 3; t += 1 / 60) { const x0 = c.x, y0 = c.y, z0 = c.z; sub(c, 1 / 60, gr, false, none, t); if (s * (c.y - y) >= 0) { const k = (y - y0) / (c.y - y0 || 1e-6); return { t: t + k / 60, x: x0 + (c.x - x0) * k, y, z: z0 + (c.z - z0) * k }; } if (s * c.vy < 0.3) return null; }
  return null;
}
/** Looking ahead in bigger steps (it is only a guess, and 22 men read it). */
function coarse(b: Ball, dt: number, gr: Ground, t: number) { const none: BallHit[] = []; for (let i = 0; i < 4; i++) sub(b, dt / 4, gr, false, none, t); }

/** Speed to leave the foot at so a ball along the grass gets d metres and is still rolling at `arrive`. */
export const rollSpeed = (d: number, arrive: number, gr: Ground) => Math.sqrt(arrive * arrive + 2 * ROLL * (1 - gr.wet * 0.28 + gr.wear * 0.18) * d);
export const rollTime = (d: number, v0: number, gr: Ground) => {
  const a = ROLL * (1 - gr.wet * 0.28 + gr.wear * 0.18), disc = v0 * v0 - 2 * a * d;
  return disc <= 0 ? v0 / a : (v0 - Math.sqrt(disc)) / a;
};
export const airKeep = (T: number) => 1 - AIR_DRAG * T / 2;
