/**
 * THE BALL of Read the Game's physics rounds. No three.js, no picture: the same steps that
 * decide the answer are the steps the player then watches.
 *
 * Size, gravity and the clock are the shared ones (lib/star/play3d/constants.ts). The air is
 * real: drag grows with the square of the speed and a spinning ball bends, with numbers
 * close to those measured on real footballs. The shapes it hits come from lib/toss/shapes.ts.
 *
 * Metres. x to the right, y up, z towards us. A goal stands on z = 0 and the pitch is z > 0.
 */
import { BALL_R, G, STEP } from "../../star/play3d/constants";
import { type Collider, hit, touch } from "../../toss/shapes";
import { type V3, v3 } from "../../toss/vec";

export { BALL_R, G, STEP };
/** 430 g, 22 cm across, air at sea level: half the density x the ball's face / its weight. */
const AIR = (0.5 * 1.2 * Math.PI * BALL_R * BALL_R) / 0.43;
/** Drag of a football: about 0.5 when slow, 0.2 past 15 m/s when the air behind it closes up. */
const cd = (v: number) => 0.2 + 0.28 / (1 + Math.exp((v - 13) / 1.6));

/** What a ball keeps of its speed into a surface (e), how much slide turns to spin (grip), and how it slows a roll (m/s2). */
export type Ground = "grass" | "wet" | "concrete" | "sand" | "wood" | "mud" | "mat";
export type Stuff = Ground | "steel" | "net" | "plastic" | "van" | "brick" | "hoop" | "man" | "rubber" | "bin";
export const STUFF: Record<Stuff, { e: number; grip: number; mu: number; roll: number }> = {
  grass: { e: 0.62, grip: 0.4, mu: 0.6, roll: 1.9 }, wet: { e: 0.55, grip: 0.2, mu: 0.25, roll: 1.5 }, concrete: { e: 0.8, grip: 0.5, mu: 0.6, roll: 0.5 },
  sand: { e: 0.22, grip: 0.9, mu: 0.9, roll: 9 }, wood: { e: 0.84, grip: 0.5, mu: 0.6, roll: 0.4 }, mud: { e: 0.32, grip: 0.8, mu: 0.8, roll: 5 }, mat: { e: 0.93, grip: 0.3, mu: 0.5, roll: 1.5 },
  steel: { e: 0.66, grip: 0.3, mu: 0.35, roll: 0.6 }, net: { e: 0.05, grip: 0.7, mu: 0.7, roll: 4 }, plastic: { e: 0.5, grip: 0.35, mu: 0.4, roll: 0.9 }, bin: { e: 0.3, grip: 0.4, mu: 0.5, roll: 2 },
  van: { e: 0.58, grip: 0.3, mu: 0.35, roll: 0.7 }, brick: { e: 0.76, grip: 0.5, mu: 0.6, roll: 0.8 }, hoop: { e: 0.6, grip: 0.4, mu: 0.5, roll: 1 }, man: { e: 0.3, grip: 0.5, mu: 0.5, roll: 2 }, rubber: { e: 0.78, grip: 0.6, mu: 0.8, roll: 1.2 },
};
export interface Kick { p: V3; v: V3; w: V3 }
export interface Bit { c: Collider; stuff: Stuff; name: string }
export interface World { ground: Ground; bits: Bit[]; /** flat boxes that count as "in", seen from above */ mouths?: { name: string; x: number; y: number; z: number; r: number; /** a long one: half its length */ w?: number }[]; goal?: boolean }
export type Note = { t: number; what: string; stuff: Stuff; speed: number; p: V3 } | { t: number; what: string; stuff?: undefined; speed: number; p: V3 };

/** One slice of free flight. */
export function fly(b: Kick, dt: number) {
  const { p, v, w } = b, s = Math.hypot(v.x, v.y, v.z), k = AIR * cd(s) * s, m = AIR * BALL_R * 0.6, d = Math.exp(-dt / 5); // lift: about 0.6 of the ball's face speed over its flight speed; the spin dies slowly
  const ax = m * (w.y * v.z - w.z * v.y), ay = m * (w.z * v.x - w.x * v.z), az = m * (w.x * v.y - w.y * v.x);
  v.x += (ax - k * v.x) * dt; v.y += (ay - k * v.y - G) * dt; v.z += (az - k * v.z) * dt;
  p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; w.x *= d; w.y *= d; w.z *= d;
}
export const copyKick = (k: Kick): Kick => ({ p: { ...k.p }, v: { ...k.v }, w: { ...k.w } });

const SUB = 5, H = STEP / SUB;
export interface Flight { /** x y z at every step (120 a second) */ path: Float32Array; notes: Note[]; n: number; secs: number; end: V3; /** in which mouth, or "goal" */ in: string | null; inAt: number; /** first time it touches the ground */ land: { t: number; p: V3 } | null; spin: V3 }

/** The whole life of one kick, to rest. */
export function flight(kick: Kick, world: World, most = 9): Flight {
  const b = copyKick(kick), { p, v, w } = b, path: number[] = [p.x, p.y, p.z], notes: Note[] = [], last = new Map<string, number>(), { bits, ground } = world;
  let t = 0, rest = 0, got: string | null = null, gotAt = -1, land: Flight["land"] = null;
  const meet = (d: number, nx: number, ny: number, nz: number, stuff: Stuff, what: string) => {
    const S = STUFF[stuff]; p.x += nx * d; p.y += ny * d; p.z += nz * d;
    const vn = v.x * nx + v.y * ny + v.z * nz, was = last.get(what) ?? -9; last.set(what, t);
    if (vn < 0) {
      const into = -vn, j = (1 + (into < 0.5 ? 0 : S.e)) * into; v.x += nx * j; v.y += ny * j; v.z += nz * j;
      const tx = v.x - (v.x * nx + v.y * ny + v.z * nz) * nx, ty = v.y - (v.x * nx + v.y * ny + v.z * nz) * ny, tz = v.z - (v.x * nx + v.y * ny + v.z * nz) * nz;
      const ux = tx - BALL_R * (w.y * nz - w.z * ny), uy = ty - BALL_R * (w.z * nx - w.x * nz), uz = tz - BALL_R * (w.x * ny - w.y * nx), u = Math.hypot(ux, uy, uz);
      if (u > 1e-5) { const g = Math.min(S.grip * 0.4 * u, S.mu * j) / u, jx = -ux * g, jy = -uy * g, jz = -uz * g, k = 1.5 / BALL_R; v.x += jx; v.y += jy; v.z += jz; w.x -= (ny * jz - nz * jy) * k; w.y -= (nz * jx - nx * jz) * k; w.z -= (nx * jy - ny * jx) * k; }
      if (t - was > 0.06 && into > 0.6) notes.push({ t, what, stuff, speed: into, p: { ...p } });
    }
    if (ny > 0.6 && Math.abs(vn) < 0.5) { const s = Math.hypot(v.x, v.z); if (s > 1e-5) { const c = Math.min(s, S.roll * H) / s; v.x -= v.x * c; v.z -= v.z * c; } const a = Math.min(1, 14 * H); w.x += (v.z / BALL_R - w.x) * a; w.z += (-v.x / BALL_R - w.z) * a; w.y -= w.y * a * 0.4; }
  };
  // the middle and size of every part, in the world: far ones are skipped a whole step at a time
  const mid = bits.map(({ c }) => { const m = c.f.m, b = c.bc; return [m[0] * b.x + m[1] * b.y + m[2] * b.z + c.f.p.x, m[3] * b.x + m[4] * b.y + m[5] * b.z + c.f.p.y, m[6] * b.x + m[7] * b.y + m[8] * b.z + c.f.p.z, c.br]; }); let close: Bit[] = [];
  for (let i = 0; i < most / STEP; i++) {
    const go = BALL_R + 0.05 + Math.hypot(v.x, v.y, v.z) * STEP * 1.3; close = []; for (let j = 0; j < bits.length; j++) { const q = mid[j], r = q[3] + go, dx = p.x - q[0], dy = p.y - q[1], dz = p.z - q[2]; if (dx * dx + dy * dy + dz * dz < r * r) close.push(bits[j]); }
    for (let s = 0; s < SUB; s++) {
      const z0 = p.z, y0 = p.y; fly(b, H); t += H;
      if (p.y < BALL_R) { if (!land) land = { t, p: { x: p.x, y: 0, z: p.z } }; meet(BALL_R - p.y, 0, 1, 0, ground, "ground"); }
      for (const q of close) if (touch(q.c, p, BALL_R)) meet(hit.d, hit.nx, hit.ny, hit.nz, q.stuff, q.name);
      if (!got && world.goal && z0 > -BALL_R && p.z <= -BALL_R && Math.abs(p.x) < 3.66 && p.y < 2.44) { got = "goal"; gotAt = t; }
      if (!got && world.mouths) for (const m of world.mouths) if (y0 > m.y && p.y <= m.y && (m.w ? Math.abs(p.x - m.x) < m.w && Math.abs(p.z - m.z) < m.r : Math.hypot(p.x - m.x, p.z - m.z) < m.r)) { got = m.name; gotAt = t; }
    }
    path.push(p.x, p.y, p.z);
    rest = Math.hypot(v.x, v.y, v.z) < 0.15 ? rest + STEP : 0;
    if (rest > 0.25 || Math.abs(p.x) > 60 || p.z < -14 || p.z > 60) break;
  }
  return { path: Float32Array.from(path), notes, n: path.length / 3, secs: (path.length / 3 - 1) * STEP, end: { ...p }, in: got, inAt: gotAt, land, spin: { ...kick.w } };
}
/** Where the ball is t seconds after the kick. */
export function at(f: Flight, t: number): V3 {
  const u = Math.max(0, Math.min(f.n - 1.001, t / STEP)), i = Math.floor(u), k = u - i, P = f.path, q = (o: number) => P[i * 3 + o] + (P[Math.min(f.n - 1, i + 1) * 3 + o] - P[i * 3 + o]) * k;
  return v3(q(0), q(1), q(2));
}
/** A kick in football words: metres a second, degrees up, degrees to the right, turns a second of side spin (+ bends left) and back spin. */
export function strike(p: V3, speed: number, up: number, right: number, side = 0, back = 0): Kick {
  const a = (up * Math.PI) / 180, r = (right * Math.PI) / 180, f = speed * Math.cos(a), w = 2 * Math.PI;
  return { p: { ...p }, v: v3(f * Math.sin(r), speed * Math.sin(a), -f * Math.cos(r)), w: v3(Math.cos(r) * back * w, side * w, Math.sin(r) * back * w) };
}
/** Is the answer safe? The same kick a hair harder, softer, higher or wider must end the same way. */
export function steady<T>(kick: Kick, world: World, read: (f: Flight) => T, by = 0.004): boolean {
  const want = read(flight(kick, world));
  for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const k = copyKick(kick); k.v.x *= 1 + by * a; k.v.z *= 1 + by * a; k.v.y *= 1 + by * b; k.v.x += c * by * 12; if (read(flight(k, world)) !== want) return false; }
  return true;
}
