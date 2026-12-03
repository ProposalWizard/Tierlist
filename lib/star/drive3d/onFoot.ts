/**
 * YOU ON FOOT, AND ON THE BIKE (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "On foot and by bike").
 *
 * Two small movers, both pure and fixed-step, both kept out of things by ./walkGround.ts:
 *
 *   the WALKER  a push (0..1) and a heading from the thumb, or from the tap-to-move path. A gentle push walks
 *               (1.45 m/s), a full push jogs (3.2 m/s). He turns smoothly and moves the way he faces, so he
 *               never slides sideways. At a wall he slides along it.
 *   the BIKE    the car's own thumb (go, turn), a bicycle on two wheels: up to 6 m/s (a jog is 3.2, the car 21),
 *               it leans into a turn. It may ride on roads, pavements, paths and grass, never into a thing.
 */
import { BIKE_R, BODY_R, type Solid, type WalkGround } from "./walkGround";

export const WALK_V = 1.45;
export const JOG_V = 3.2;
/** A push past this is a jog. */
export const JOG_PUSH = 0.72;

export interface Walker { x: number; z: number; yaw: number; v: number; /** yaw speed (rad/s), for the smooth turn */ w: number; /** metres walked */ walked: number }
export const startWalker = (x: number, z: number, yaw: number): Walker => ({ x, z, yaw, v: 0, w: 0, walked: 0 });

/** How fast a push asks him to go (m/s): nothing under a tenth, a walk, then a jog past JOG_PUSH. */
export function speedForPush(push: number): number {
  const p = Math.max(0, Math.min(1.1, push));
  if (p < 0.1) return 0;
  if (p < JOG_PUSH) return WALK_V * Math.min(1, 0.55 + (p - 0.1) / (JOG_PUSH - 0.1) * 0.45);
  return JOG_V * Math.min(1.08, 0.86 + (p - JOG_PUSH) / (1 - JOG_PUSH) * 0.14);
}

const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/** One step. `yaw`: the way he wants to go; `push`: how hard. `extra`: things that move (your parked car, the bike). */
export function stepWalker(w: Walker, want: { yaw: number; push: number }, ground: WalkGround, dt: number, extra?: Solid[]): Walker {
  const target = speedForPush(want.push);
  // speed: up in about a third of a second, down a little quicker
  const acc = target > w.v ? 6.5 : 9;
  w.v += Math.max(-acc * dt, Math.min(acc * dt, target - w.v));
  if (target > 0) {
    // turn: quick from a stand, eased when moving (no snap)
    const da = wrap(want.yaw - w.yaw);
    const rate = w.v < 0.4 ? 9 : 6.5;
    const turn = Math.max(-rate * dt, Math.min(rate * dt, da));
    w.yaw = wrap(w.yaw + turn);
    w.w = turn / Math.max(dt, 1e-6);
    // facing well away from where he wants to go: he slows to turn (never runs sideways)
    const off = Math.abs(da);
    if (off > 1.2) w.v = Math.min(w.v, WALK_V * 0.5);
  } else w.w = 0;
  if (w.v > 1e-3) {
    const nx = w.x + Math.sin(w.yaw) * w.v * dt, nz = w.z + Math.cos(w.yaw) * w.v * dt;
    const m = ground.move(w.x, w.z, nx, nz, BODY_R, extra);
    const went = Math.hypot(m.x - w.x, m.z - w.z);
    // against a wall he only covers the ground he really covers (the stride follows: no moonwalk)
    if (m.hit) w.v = Math.min(w.v, went / Math.max(dt, 1e-6) + 0.25);
    w.x = m.x; w.z = m.z; w.walked += went;
  }
  return w;
}

// ───────────────────────── the bike ─────────────────────────

export const BIKE = { maxV: 6, accel: 2.6, brake: 6.5, coast: 0.7, maxReverse: 0.9, lock: 0.5, steerRate: 2.4, grip: 5.2, wheelbase: 1.05, wheelR: 0.34 };

export interface Bike {
  x: number; z: number; yaw: number;
  v: number; steer: number; yawRate: number;
  /** Lean into the turn (radians, + = to the left). */
  lean: number;
  /** Metres ridden (the wheels and the pedals turn with it). */
  rolled: number;
  /** The cranks' angle (radians): they turn only while you pedal. */
  crank: number;
}
export const startBike = (x: number, z: number, yaw: number): Bike => ({ x, z, yaw, v: 0, steer: 0, yawRate: 0, lean: 0, rolled: 0, crank: 0 });

export function stepBike(b: Bike, input: { go: number; turn: number }, ground: WalkGround, dt: number, extra?: Solid[]): Bike {
  const go = Math.max(-1, Math.min(1, input.go)), turn = Math.max(-1, Math.min(1, input.turn));
  if (go > 0.05) b.v = Math.min(BIKE.maxV, b.v + BIKE.accel * go * (1 - 0.5 * Math.max(0, b.v) / BIKE.maxV) * dt);
  else if (go < -0.05) { if (b.v > 0.15) b.v = Math.max(0, b.v + BIKE.brake * go * dt); else b.v = Math.max(-BIKE.maxReverse, b.v + 1.5 * go * dt); }
  else { const d = BIKE.coast * dt; b.v = Math.abs(b.v) <= d ? 0 : b.v - Math.sign(b.v) * d; }
  const lock = Math.min(BIKE.lock, Math.atan((BIKE.grip * BIKE.wheelbase) / Math.max(1, b.v * b.v)));
  const ds = BIKE.steerRate * dt;
  b.steer += Math.max(-ds, Math.min(ds, turn * lock - b.steer));
  const rate = (b.v / BIKE.wheelbase) * Math.tan(b.steer);
  b.yawRate = rate;
  b.yaw = wrap(b.yaw + rate * dt);
  const nx = b.x + Math.sin(b.yaw) * b.v * dt, nz = b.z + Math.cos(b.yaw) * b.v * dt;
  const m = ground.move(b.x, b.z, nx, nz, BIKE_R, extra);
  const went = Math.hypot(m.x - b.x, m.z - b.z) * Math.sign(b.v || 1);
  if (m.hit) b.v *= Math.max(0, 1 - 4 * dt);
  b.x = m.x; b.z = m.z;
  b.rolled += went;
  // the pedals: one turn of the cranks is about 4.6 m of road; they stop when you coast or brake
  if (go > 0.05 && b.v > 0.05) b.crank += (Math.abs(went) / 4.6) * Math.PI * 2;
  // the lean a real rider needs for this turn (v² / (g r)), eased; none when stopped
  const need = Math.atan((b.v * rate) / 9.8);
  b.lean += (Math.max(-0.42, Math.min(0.42, need)) - b.lean) * Math.min(1, dt * 6);
  return b;
}
