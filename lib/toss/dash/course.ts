/**
 * HOME FOR TEA: the course. Down the street, round the skip, and home. Everything that stands on it is
 * placed here; race.ts runs it. Places are metres in the Street's own frame (lib/toss/sets/street.json).
 */
import type { Kick, Level, P3 } from "../types";
import { clamp } from "../vec";

export const START_Z = 10.2, BEND = -26, TOP = -40.2, R = 2.4, STAND_Z = 3.3;
/** Your bedroom window and the one next door, upstairs in the houses behind the wall: middle x, low and high edge, half width, and how far the wall is. */
export const MINE = { x: -1.05, w: 0.6, y: [3.42, 4.7] as const, z: 19.2 }, THEIRS = { x: 3.3, w: 0.47, y: [3.42, 4.7] as const, z: 19.2 };

const ease = (k: number) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
/** The line down the middle, a point every 10 cm. */
const STEP = 0.1, line: [number, number][] = (() => {
  const raw: [number, number][] = [];
  for (let z = START_Z + 3; z > TOP; z -= 0.02) raw.push([R * ease((BEND - z) / (BEND - TOP - 1.5)), z]);
  for (let a = 0; a < Math.PI; a += 0.008) raw.push([R * Math.cos(a), TOP - R * Math.sin(a)]);
  for (let z = TOP; z < STAND_Z + 3; z += 0.02) raw.push([-R * (1 - ease((z - TOP - 0.4) / 6.4)), z]);
  const out: [number, number][] = [raw[0]]; let left = STEP;
  for (let i = 1; i < raw.length; i++) { let [x, z] = raw[i - 1]; const [X, Z] = raw[i]; let d = Math.hypot(X - x, Z - z); while (d >= left) { const k = left / d; x += (X - x) * k; z += (Z - z) * k; d -= left; out.push([x, z]); left = STEP; } left -= d; }
  return out;
})();
const at = (i: number) => line[clamp(i, 0, line.length - 1)];
export interface Way { x: number; z: number; /** the way it goes here */ fx: number; fz: number }
/** `s` metres along: where that is and which way it goes. */
export function way(s: number): Way {
  const q = clamp(s + 3, 0, (line.length - 2) * STEP) / STEP, i = Math.floor(q), k = q - i, a = at(i), b = at(i + 1), p = at(i - 3), n = at(i + 4), dx = n[0] - p[0], dz = n[1] - p[1], l = Math.hypot(dx, dz) || 1;
  return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, fx: dx / l, fz: dz / l };
}
/** How far along the way out (or the way home) a place is. */
const find = (z: number, home: boolean) => { let best = 0, d = 1e9; line.forEach((p, i) => { const s = i * STEP - 3; if (home !== s > MID) return; const e = Math.abs(p[1] - z); if (e < d) { d = e; best = s; } }); return best; };
const MID = START_Z - TOP + (Math.PI * R) / 2 + 0.3;
export const out = (z: number) => find(z, false), home = (z: number) => find(z, true);
/** The turn, and where you stop for the last kick. */
export const TURN = [out(TOP), home(TOP)] as const, END = home(STAND_Z);

/** How far to each side there is room at `s` (left, right of the line, as you run). `tight`: only what is solid. */
export function room(s: number): [number, number] {
  const w = way(s), side = w.fz < 0 ? 1 : -1; if (s > TURN[0] - 2.2 && s < TURN[1] + 1.6) return [-0.35, 0.6];
  let lo = -2.55, hi = 2.55; if (w.z < -23.9 && w.z > -30) hi = 1.0; if (w.z < -29.9 && w.z > -36.3) lo = -1.0; if (w.z < CAR.z + 2.7 && w.z > CAR.z - 3) lo = -0.2; const a = (lo - w.x) * side, b = (hi - w.x) * side, r: [number, number] = a < b ? [a, b] : [b, a]; if (s > TURN[0] - 2.5 && s < TURN[1] + 2.5) r[0] = Math.max(r[0], -0.3); /* wide of the skip */ if (s > END - 5) r[0] = Math.max(r[0], -0.6); /* and the kerb at the end is Deano's side */ return r;
}

/** What is on the road. `x` and `z` in the street. */
export const BINS: { id: string; x: number; z: number; yaw: number; blue?: true }[] = [
  { id: "bin1", x: 1.75, z: 1.6, yaw: 14 }, { id: "bin2", x: -0.75, z: 1.0, yaw: -22, blue: true },
  { id: "bin3", x: 0.15, z: -19.0, yaw: 30 }, { id: "bin4", x: 1.15, z: -11.6, yaw: 168, blue: true }, { id: "bin5", x: -0.55, z: -10.2, yaw: 200 },
];
export const PUDDLES: { x: number; z: number; rx: number; rz: number }[] = [{ x: 1.35, z: -1.9, rx: 1.0, rz: 1.25 }, { x: -1.1, z: -20.6, rx: 1.05, rz: 1.5 }, { x: 1.5, z: -5.6, rx: 0.95, rz: 1.4 }];
/** The van turning round: its tail is over the pavement, its nose goes to and fro. */
export const VAN = { x: -1.3, z: -8.6, go: 0.34, secs: 2.6 }, VAN_GONE = 30;
/** The car asleep under its cover: a springboard on the way home. */
export const CAR = { x: -1.5, z: -15.4 };
export const SKIP = { x: 0, z: TOP };
export const CAT = { x: 0.35, z: -23.2 };
/** The fruit outside the shop, and how it rolls when Deano clips it. */
export const SPILL = { z: -0.6, x: -3.0 }, ORANGES = 9;
/** Where Deano stands and waits for you. */
export const DARE = { s: home(-27.4), x: -0.6 };

/** The places a shortcut opens: from `a` to `b` everything slows down and a pull is a kick. */
export interface Gap { id: "van" | "car" | "window"; a: number; b: number; reach: [number, number]; loft: [number, number]; look: P3; up: number; back: number; fov: number }
export const GAPS: Gap[] = [
  { id: "van", a: out(-1.9), b: out(-4.4), reach: [5, 17], loft: [30, 46], look: [0.1, 1.2, -9], up: 2.5, back: 3.6, fov: 64 },
  { id: "car", a: home(-22.9), b: home(-20.3), reach: [8, 18], loft: [46, 52], look: [-1.1, 0.9, -14], up: 2.5, back: 3.6, fov: 64 },
  { id: "window", a: END - 2.2, b: 1e9, reach: [16, 25.5], loft: [37, 43], look: [MINE.x * 0.8, 2.9, 19], up: 2.0, back: 4.7, fov: 58 },
];

/** Deano's own line: how far off the middle he runs (+ = his right), by how far along he is. */
export const DEANO: [number, number][] = [[0, -0.9], [out(4.6), -0.5], [out(3), -0.2], [out(1), 1.0], [out(-0.6), -1.9], [out(-3), -1.0], [out(-7), 2.1], [out(-10.5), 2.1], [out(-15), 1.0], [out(-19), 1.5], [out(-23), 1.3], [out(-27), 0.2], [out(-33), 0.2], [TURN[0], 0.3], [TURN[1], 0.3], [DARE.s - 3, 0.6], [DARE.s, -DARE.x], [DARE.s + 3, -0.3], [home(-20), -1.6], [home(-12), -2.0], [home(-7), -2.1], [home(-3), -1.5], [home(0), -0.95], [END, -1.1]];
export const lane = (keys: [number, number][], s: number) => { let i = keys.findIndex((k) => k[0] > s); if (i < 0) return keys[keys.length - 1][1]; if (!i) return keys[0][1]; const a = keys[i - 1], b = keys[i]; return a[1] + (b[1] - a[1]) * ease((s - a[0]) / (b[0] - a[0])); };

/** A kick out of the run is the game's own kick: this is the level it is struck in. */
export function spot(l: Level, g: Gap, ball: { x: number; y: number; z: number }, w: { x: number; z: number; fx: number; fz: number }): Level {
  const look = g.look, dx = look[0] - ball.x, dz = look[2] - ball.z, d = Math.hypot(dx, dz) || 1; void w;
  return { ...l, ball: [ball.x, ball.y, ball.z], cam: { at: [ball.x - (dx / d) * g.back, g.up, ball.z - (dz / d) * g.back], look, fov: g.fov }, reach: g.reach, loft: g.loft, bend: 0 };
}
/** The wide-open window forgives a shaky thumb: a pull that is nearly straight is drawn towards it, more after every miss. The dots show what you will get. */
export function kind(g: Gap, k: Kick, tries: number): Kick { const a = g.id === "window" ? 0.24 : 0, d = Math.abs(k.yaw); return !a || d > a ? k : { ...k, yaw: k.yaw * (1 - Math.min(0.9, 0.55 + 0.12 * tries) * (1 - (d / a) ** 2)) }; }

