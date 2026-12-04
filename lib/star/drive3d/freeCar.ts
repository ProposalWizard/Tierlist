/**
 * YOUR CAR, STEERED BY YOU (free driving, 3 Dec 2026). Our own simple car again, no physics library:
 * where it is, which way it points, its speed (minus = reversing) and the front wheels' angle.
 *
 *   go    +1 = accelerate, −1 = brake, then reverse once you have stopped
 *   turn  +1 = full left, −1 = full right (less lock the faster you go, so a thumb cannot spin it)
 *
 * It can never leave the road: each step the street network (./freeRoads.ts clamp) moves it back inside the
 * kerb, and it loses speed (a lot head-on, a little when it only brushes along). Pure and fixed-step.
 */
import type { RoadNet } from "./freeRoads";

export interface FreeCar {
  x: number; z: number;
  /** Heading: it points along (sin yaw, cos yaw); a left turn raises it. */
  yaw: number;
  /** m/s, minus = reversing. */
  v: number;
  /** Front wheel angle (radians, + = left). */
  steer: number;
  yawRate: number;
  accel: number;
  /** Metres driven (for the wheels' spin), and seconds scraping a kerb. */
  rolled: number;
  kerb: number;
}

export interface FreeInput { go: number; turn: number }

export const FREE = {
  maxV: 21, maxReverse: 5, accel: 4.2, brake: 9, coast: 1.3, reverseAccel: 2.6,
  lock: 0.55, steerRate: 2.6, grip: 6.5, wheelbase: 2.6,
};

/** How far the nose and the tail are from the car's middle (m). */
const NOSE = 1.75;

export function startFreeCar(x: number, z: number, yaw: number): FreeCar {
  return { x, z, yaw, v: 0, steer: 0, yawRate: 0, accel: 0, rolled: 0, kerb: 0 };
}

export function stepFreeCar(c: FreeCar, input: FreeInput, net: RoadNet, dt: number, wheelbase = FREE.wheelbase): FreeCar {
  const go = Math.max(-1, Math.min(1, input.go)), turn = Math.max(-1, Math.min(1, input.turn));
  const v0 = c.v;
  // ── speed ──
  if (go > 0.05) {
    if (c.v < -0.2) c.v = Math.min(0, c.v + FREE.brake * go * dt);
    else c.v = Math.min(FREE.maxV, c.v + FREE.accel * go * (1 - 0.55 * Math.max(0, c.v) / FREE.maxV) * dt);
  } else if (go < -0.05) {
    if (c.v > 0.25) c.v = Math.max(0, c.v + FREE.brake * go * dt);
    else c.v = Math.max(-FREE.maxReverse, c.v + FREE.reverseAccel * go * dt);
  } else {
    const d = FREE.coast * dt;
    c.v = Math.abs(c.v) <= d ? 0 : c.v - Math.sign(c.v) * d;
  }
  // ── the wheel: less lock at speed (sideways grip), eased ──
  const lock = Math.min(FREE.lock, Math.atan((FREE.grip * wheelbase) / Math.max(1, c.v * c.v)));
  const want = turn * lock;
  const ds = FREE.steerRate * dt;
  c.steer += Math.max(-ds, Math.min(ds, want - c.steer));
  // ── move (bicycle model) ──
  const rate = (c.v / wheelbase) * Math.tan(c.steer);
  c.yawRate = rate;
  c.yaw += rate * dt;
  const nx = c.x + Math.sin(c.yaw) * c.v * dt, nz = c.z + Math.cos(c.yaw) * c.v * dt;
  // ── the kerb ──
  const k = net.clamp(nx, nz);
  // the end that leads (the nose, or the tail in reverse) stays inside the kerb too, so the car never noses onto a pavement
  const lead = c.v >= 0 ? NOSE : -NOSE;
  const ex = k.x + Math.sin(c.yaw) * lead, ez = k.z + Math.cos(c.yaw) * lead;
  const e = net.clamp(ex, ez, 0.3);
  if (e.hit) { const k2 = net.clamp(k.x + (e.x - ex), k.z + (e.z - ez)); k.x = k2.x; k.z = k2.z; if (!k.hit) { k.hit = true; k.nx = e.nx; k.nz = e.nz; } }
  if (k.hit) {
    // how squarely you met it: −1 = head-on, 0 = brushing along
    const into = (k.nx * Math.sin(c.yaw) + k.nz * Math.cos(c.yaw)) * Math.sign(c.v || 1);
    const lose = into < -0.55 ? 7 : into < -0.2 ? 2.2 : 0.5;
    c.v *= Math.max(0, 1 - lose * dt);
    c.kerb += dt;
  } else c.kerb = 0;
  c.x = k.x; c.z = k.z;
  c.rolled += c.v * dt;
  c.accel = dt > 0 ? (c.v - v0) / dt : 0;
  return c;
}

/** The pedals and wheel that follow a route line by themselves (the headless test's driver, and "drive me there"). */
export function followInput(c: FreeCar, pts: number[], cruise = 11): FreeInput & { left: number } {
  // the point of the line nearest you, then one a few metres on
  let bi = 0, best = Infinity;
  for (let i = 0; i + 1 < pts.length; i += 2) { const d = Math.hypot(pts[i] - c.x, pts[i + 1] - c.z); if (d < best) { best = d; bi = i; } }
  let left = 0;
  for (let i = bi; i + 3 < pts.length; i += 2) left += Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]);
  let ahead = 5 + Math.abs(c.v) * 0.7, ti = bi;
  while (ti + 3 < pts.length && ahead > 0) { ahead -= Math.hypot(pts[ti + 2] - pts[ti], pts[ti + 3] - pts[ti + 1]); ti += 2; }
  let da = Math.atan2(pts[ti] - c.x, pts[ti + 1] - c.z) - c.yaw;
  while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  // facing the wrong way on a road too narrow to swing round: back up, wheel the other way
  // (nearly straight behind you: always the same way round, or the wheel flips each step and you never turn)
  if (Math.abs(da) > 2.0 && left > 8) return { go: -1, turn: Math.abs(da) > 2.8 ? -1 : -Math.sign(da), left };
  const want = Math.min(cruise, Math.sqrt(2 * 3.5 * Math.max(0, left - 1.5)), Math.abs(da) > 0.5 ? 5 : cruise);
  return { go: c.v < want - 0.3 ? 1 : c.v > want + 0.6 ? -1 : 0, turn: Math.max(-1, Math.min(1, da * 2.2)), left };
}
