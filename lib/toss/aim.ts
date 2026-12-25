/**
 * From thumb to kick. The pull is a slingshot: pull away from where you want it to go. The
 * picture's own camera turns the way you pulled into a line on the ground, so the ball leaves
 * exactly opposite your thumb on the glass. Used by the game, the robot and the driver alike.
 */
import { forward } from "./sim";
import type { Kick, Level } from "./types";
import { clamp, cross, dot, norm, sub, v3, type V3 } from "./vec";

/** A full pull, as a share of the screen's height. */
export const FULL = 0.235;
/** Less than this share of a full pull is "changed my mind". */
export const DEAD = 0.09;
/** Never kick further round than this. */
const MAX_YAW = 1.15;

export interface Eye { at: V3; f: V3; r: V3; u: V3; tan: number }
export function eye(l: Level, portraitTall = 1): Eye {
  const at = v3(...l.cam.at), f = norm(sub(v3(...l.cam.look), at)), r = norm(cross(f, v3(0, 1, 0)));
  return { at, f, r, u: cross(r, f), tan: Math.tan((l.cam.fov * Math.PI) / 360) * portraitTall };
}
/** World point → screen, in units of half the screen's height from the middle (x right, y up). */
export function project(e: Eye, p: V3): { x: number; y: number; d: number } { const q = sub(p, e.at), d = dot(q, e.f); return { x: dot(q, e.r) / (d * e.tan), y: dot(q, e.u) / (d * e.tan), d }; }

/** A pull (shares of the screen's height, x right, y DOWN the glass) → the kick. Null = let go of nothing. */
export function pull(l: Level, dx: number, dy: number, sx = 0, sy = 0): Kick | null {
  const L = Math.hypot(dx, dy), power = L / FULL; if (power < DEAD || dy < L * 0.12) return null;
  const e = eye(l), b = v3(l.ball[0], l.ball[1], l.ball[2]), s = project(e, b);
  // a second point on the glass, opposite the pull, dropped onto the ground
  const k = 0.04 / L, px = s.x - dx * k * 2, py = s.y + dy * k * 2;
  const ray = v3(e.f.x + (e.r.x * px + e.u.x * py) * e.tan, e.f.y + (e.r.y * px + e.u.y * py) * e.tan, e.f.z + (e.r.z * px + e.u.z * py) * e.tan);
  const t = (b.y - e.at.y) / ray.y, gx = e.at.x + ray.x * t - b.x, gz = e.at.z + ray.z * t - b.z, w = forward(l);
  const yaw = Math.atan2(gx * w.r.x + gz * w.r.z, gx * w.f.x + gz * w.f.z);
  return tidyKick({ power: Math.min(1, (power - DEAD) / (1 - DEAD)), yaw: clamp(yaw, -MAX_YAW, MAX_YAW), sx: l.spin ? sx : 0, sy: l.spin ? sy : 0 });
}

/** The pull that gives a kick (for the robot's "steady thumb" and the driver). */
export function unpull(l: Level, k: Kick): { dx: number; dy: number } {
  const e = eye(l), b = v3(l.ball[0], l.ball[1], l.ball[2]), { f, r } = forward(l), c = Math.cos(k.yaw), s = Math.sin(k.yaw);
  const a = project(e, b), q = project(e, v3(b.x + (f.x * c + r.x * s) * 0.3, b.y, b.z + (f.z * c + r.z * s) * 0.3)), L = (k.power * (1 - DEAD) + DEAD) * FULL;
  const x = q.x - a.x, y = q.y - a.y, m = Math.hypot(x, y) || 1; return { dx: (-x / m) * L, dy: (y / m) * L };
}

/** Rounded once, so the same kick can be written down, sent and played again to the last bounce. */
export const tidyKick = (k: Kick): Kick => ({ power: Math.round(clamp(k.power, 0, 1) * 4096) / 4096, yaw: Math.round(k.yaw * 8192) / 8192, sx: Math.round(clamp(k.sx, -1, 1) * 64) / 64, sy: Math.round(clamp(k.sy, -1, 1) * 64) / 64 });
