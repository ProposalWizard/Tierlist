/**
 * YOUR CAR, STEERED BY YOU (free driving, 3 Dec 2026; made quick and easy 30 Dec 2026, docs/plans/CITY_BUILD.md 1a).
 * Our own simple car, no physics library: where it is, which way it points, its speed along that way (minus =
 * reversing) and how fast it is sliding sideways.
 *
 *   go    +1 = accelerate, −1 = brake, then reverse once you have stopped
 *   turn  +1 = full left, −1 = full right
 *
 * Built for one thumb. Hold and steer is enough for every corner: full lock at speed scrubs the car down to the speed
 * it can turn at, by itself. With the thumb in the middle it straightens along the road. Thrown in, the tail steps out
 * a little and comes back. A kerb never stops it: the car turns along the kerb and carries on.
 *
 * It can never leave the road: each step the street network (./freeRoads.ts clamp) moves it back inside the kerb.
 * Pure and fixed-step. It asks the world only `clamp`, so any map that answers that can use it.
 */
import type { RoadNet } from "./freeRoads";
import type { DriveCarId } from "./cars";

export interface FreeCar {
  x: number; z: number;
  /** Heading: it points along (sin yaw, cos yaw); a left turn raises it. */
  yaw: number;
  /** m/s along the heading, minus = reversing. */
  v: number;
  /** m/s sideways (+ = to its left): the slide. */
  side: number;
  /** Front wheel angle (radians, + = left): what the wheels show. */
  steer: number;
  /** The thumb, eased (−1..1). */
  turn: number;
  yawRate: number;
  accel: number;
  /** Metres driven (for the wheels' spin), and seconds against a kerb. */
  rolled: number;
  kerb: number;
  /** Seconds since it last touched one, and how hard the last touch was (0..1, set on the step it happens, else 0). */
  clear: number;
  /** Which way is in from the kerb last touched. */
  kx: number; kz: number;
  bump: number;
  /** How much the tail is out (0..1): marks, dust and the tyres' sound read it. */
  slide: number;
}

export interface FreeInput { go: number; turn: number }

/** How one car drives. Plain numbers: change a row, feel the difference. */
export interface Handling {
  /** Top speed (m/s; × 2.24 = mph). */
  top: number;
  /** Push off the line (m/s²). */
  zip: number;
  /** Brakes (m/s²). */
  brake: number;
  /** How hard it can corner (m/s² sideways). */
  grip: number;
  /** How quickly the wheel follows the thumb (full lock in 1/dart seconds). */
  dart: number;
  /** How far the tail comes out when you throw it in (0 = never, 1 = a lot). */
  slide: number;
  /** How much the body leans and dips (1 = the hatch). */
  lean: number;
}

export const HANDLING: Record<DriveCarId, Handling> = {
  hatch:   { top: 26, zip: 9.5,  brake: 16, grip: 16, dart: 8,   slide: 0.5,  lean: 1 },    // light and keen
  family:  { top: 26, zip: 8.2,  brake: 15, grip: 14, dart: 6.5, slide: 0.3,  lean: 1.2 },  // calm, does as it is told
  suv:     { top: 27, zip: 8.8,  brake: 14, grip: 12, dart: 5.5, slide: 0.35, lean: 1.7 },  // heavy, leans, runs wide
  classic: { top: 23, zip: 6.8,  brake: 12, grip: 12, dart: 6,   slide: 1,    lean: 1.5 },  // slow, loose, hangs its tail out
  sports:  { top: 32, zip: 12.5, brake: 20, grip: 19, dart: 10,  slide: 0.6,  lean: 0.7 },  // sharp
  super:   { top: 36, zip: 16,   brake: 23, grip: 21, dart: 11,  slide: 0.55, lean: 0.5 },  // a rocket, flat through corners
};

/** The same for every car. */
export const FREE = {
  maxV: HANDLING.hatch.top, maxReverse: 6, reverseAccel: 6, coast: 3.2,
  /** The tightest circle (m), and how far the front wheels turn to look at (radians). */
  tight: 4.8, lock: 0.55,
  /** How fast a slide dies away (1/s) with the tail in. */
  bite: 9,
  /** The slowest a kerb leaves you while you are still pressing go (m/s). */
  kerbFloor: 3,
};

/** How far the nose and the tail are from the car's middle (m). */
const NOSE = 1.75;
/** This long without touching the kerb and the next touch is a new one (s). */
const KERB_GAP = 0.15;

const clamp1 = (x: number) => Math.max(-1, Math.min(1, x));
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const ease01 = (x: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export function startFreeCar(x: number, z: number, yaw: number): FreeCar {
  return { x, z, yaw, v: 0, side: 0, steer: 0, turn: 0, yawRate: 0, accel: 0, rolled: 0, kerb: 0, clear: 9, kx: 0, kz: 0, bump: 0, slide: 0 };
}

/** Nearer to the road's edge than this (m, from the car's middle) you are beside the kerb. */
const BESIDE = 1.45;

/** The speed a car can hold on full lock (m/s): it scrubs down to about this in a tight corner. */
export const cornerSpeed = (H: Handling) => Math.sqrt(H.grip * 6.2);

export function stepFreeCar(c: FreeCar, input: FreeInput, net: Pick<RoadNet, "clamp">, dt: number, H: Handling = HANDLING.hatch): FreeCar {
  const go = clamp1(input.go), want = clamp1(input.turn);
  const v0 = c.v;
  // ── the wheel: follows the thumb, quicker coming back to the middle than going out ──
  const back = Math.abs(want) < Math.abs(c.turn) || want * c.turn < 0;
  const ds = H.dart * (back ? 1.5 : 1) * dt;
  c.turn += Math.max(-ds, Math.min(ds, want - c.turn));
  const T = Math.abs(c.turn);

  // ── speed ──
  const vc = cornerSpeed(H), over = ease01(c.v, vc, vc + 5) * T * T;
  if (go > 0.05) {
    if (c.v < -0.2) c.v = Math.min(0, c.v + H.brake * go * dt);
    else c.v += H.zip * go * Math.max(0, 1 - Math.pow(Math.max(0, c.v) / H.top, 1.6)) * (1 - over) * dt;
  } else if (go < -0.05) {
    if (c.v > 0.25) c.v = Math.max(0, c.v + H.brake * go * dt);
    else c.v = Math.max(-FREE.maxReverse, c.v + FREE.reverseAccel * go * dt);
  } else {
    // thumb off: it slows by itself, gently at first
    const d = (FREE.coast + Math.abs(c.v) * 0.12) * dt;
    c.v = Math.abs(c.v) <= d ? 0 : c.v - Math.sign(c.v) * d;
  }
  // full lock at speed: the tyres scrub you down to a speed the corner can take
  if (c.v > vc) c.v = Math.max(vc, c.v - over * H.brake * 0.75 * dt);

  // ── turning ──
  const sp = Math.abs(c.v);
  const thrown = H.slide * ease01(T, 0.72, 1) * ease01(sp, vc * 0.95, vc + 5);
  let rate = c.turn * Math.min(sp / FREE.tight, H.grip / Math.max(1, sp)) * (1 + 0.25 * thrown) * (c.v < 0 ? -1 : 1);

  const here = net.clamp(c.x, c.z);
  // thumb in the middle: it straightens along the road, so a straight line needs no holding
  if (T < 0.15 && c.v > 2 && (here.tx || here.tz)) {
    let a = wrap(Math.atan2(here.tx, here.tz) - c.yaw);
    if (a > Math.PI / 2) a -= Math.PI; else if (a < -Math.PI / 2) a += Math.PI;
    if (Math.abs(a) < 0.7) rate += a * 2.6 * (1 - T / 0.15) * Math.min(1, c.v / 7);
  }
  // beside a kerb, holding the thumb into it only leans you against it: the nose never points in further than the gap
  // left, so there is no bouncing off and on (at a side street there is no kerb here, and you turn in freely)
  {
    const by = net.clamp(c.x, c.z, BESIDE), touching = c.clear < 0.3;
    if (by.hit || touching) {
      const s = c.v < 0 ? -1 : 1, gap = Math.max(0, BESIDE - 0.95 - Math.hypot(by.x - c.x, by.z - c.z));
      const wx = by.hit ? by.nx : c.kx, wz = by.hit ? by.nz : c.kz;
      const into = -(wx * Math.sin(c.yaw) + wz * Math.cos(c.yaw)) * s;
      const toward = Math.sign(-wx * Math.cos(c.yaw) + wz * Math.sin(c.yaw)) * s;
      if (rate * toward > 0) rate = toward * Math.min(Math.abs(rate), Math.max(0, (touching ? 0 : gap * 0.25) - into) * 9);
    }
  }
  c.yawRate = rate;
  c.yaw += rate * dt;

  // ── the slide: the car's own way of travelling catches up with the way it points ──
  {
    const cs = Math.cos(rate * dt), sn = Math.sin(rate * dt);
    // turning the nose left leaves the old speed pointing to the right of it
    const v = c.v * cs + c.side * sn, side = c.side * cs - c.v * sn;
    const bite = FREE.bite * (1 - 0.68 * thrown);
    const keep = Math.exp(-bite * dt);
    c.side = side * keep;
    // what the tyres take off the slide mostly goes back into going forward
    c.v = Math.sign(v || 1) * Math.min(Math.max(Math.abs(v), Math.abs(v0)), Math.sqrt(v * v + (side * side - c.side * c.side) * 0.85));
    if (Math.abs(c.side) < 0.01) c.side = 0;
  }
  const slip = sp > 3 ? Math.abs(Math.atan2(c.side, sp)) : 0;
  c.slide += (ease01(slip, 0.1, 0.24) - c.slide) * Math.min(1, dt * 12);

  // ── move ──
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  const nx = c.x + (fx * c.v + fz * c.side) * dt, nz = c.z + (fz * c.v - fx * c.side) * dt;

  // ── the kerb ──
  const k = net.clamp(nx, nz);
  let hit = k.hit, wx = k.nx, wz = k.nz;
  // the end that leads (the nose, or the tail in reverse) stays inside the kerb too, so the car never noses onto a pavement
  const lead = c.v >= 0 ? NOSE : -NOSE;
  const ex = k.x + fx * lead, ez = k.z + fz * lead;
  const e = net.clamp(ex, ez, 0.3);
  if (e.hit) { const k2 = net.clamp(k.x + (e.x - ex), k.z + (e.z - ez)); k.x = k2.x; k.z = k2.z; if (!hit) { hit = true; wx = e.nx; wz = e.nz; } }
  c.bump = 0;
  c.clear += dt;
  if (hit) {
    const s = c.v < 0 ? -1 : 1;
    // how squarely you are pointing at it: 0 = along it, 1 = head-on
    const into = Math.max(0, -(wx * fx + wz * fz) * s);
    if (c.clear > KERB_GAP) {
      // the knock: head-on costs about half your speed, a brush almost nothing
      c.bump = Math.min(1, (0.15 + into) * sp / 14);
      c.v *= 1 - 0.55 * into * into;
      c.kerb = 0;
    }
    c.clear = 0; c.kerb += dt; c.kx = wx; c.kz = wz;
    c.side *= Math.exp(-14 * dt);
    // a scrape costs a little all the time; pressing on, it never drags you to a stop
    const drag = (1.2 + 9 * into) * dt;
    const floor = go > 0.05 && s > 0 ? Math.min(Math.abs(c.v), FREE.kerbFloor) : 0;
    c.v = s * Math.max(floor, Math.abs(c.v) - drag);
  } else if (c.clear > KERB_GAP) c.kerb = 0;
  // turn along it: the way you are already going, or head-on, the way you are steering (else the shorter way)
  if (hit || c.clear < 0.07) {
    const s = c.v < 0 ? -1 : 1, into = -(c.kx * fx + c.kz * fz) * s;
    if (into > 0.02) {
      let tx = -c.kz, tz = c.kx;
      const along = (tx * fx + tz * fz) * s;
      const left = tx * fz - tz * fx > 0 ? 1 : -1; // is this way a left turn from here?
      if (Math.abs(along) < 0.3 && T > 0.2 ? left !== Math.sign(c.turn) : along < 0) { tx = -tx; tz = -tz; }
      const a = wrap(Math.atan2(tx * s, tz * s) - c.yaw);
      const r = (1.6 + 5.2 * into) * Math.min(1, 0.35 + sp / 6) * dt;
      const d = Math.max(-r, Math.min(r, a));
      c.yaw += d; c.yawRate += d / dt;
    }
  }

  c.x = k.x; c.z = k.z;
  c.steer = c.turn * FREE.lock * Math.min(1, 9 / Math.max(6, sp));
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
  // (once backing up, keep on until you nearly face it, or you rock to and fro for ever)
  if (Math.abs(da) > (c.v < -0.4 ? 1.1 : 2.0) && left > 8) return { go: -1, turn: Math.abs(da) > 2.8 ? -1 : -Math.sign(da), left };
  const want = Math.min(cruise, Math.sqrt(2 * 3.5 * Math.max(0, left - 1.5)), Math.abs(da) > 0.5 ? 5 : cruise);
  return { go: c.v < want - 0.3 ? 1 : c.v > want + 0.6 ? -1 : 0, turn: Math.max(-1, Math.min(1, da * 2.2)), left };
}
