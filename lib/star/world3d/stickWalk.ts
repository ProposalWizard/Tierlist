/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STICK AND THE KEYS FOR THE WORLD KIT'S PLACES (3 Dec 2026).
 *
 * Harry: "When you get to the training compound, you can't even click to move anymore. And that happens in
 * quite a few areas." The house, garden, street, shop and casino each have a stick, the keys and a tap. The
 * world kit's places (the compound, its gym, reception and canteen, the story rooms) had only the tap: one
 * missed tap and you stand still, with no other way to move.
 *
 * So the same stick (components/star/Shop3D.tsx `Stick`) and WASD / the arrows work here too. The stick
 * steers a point a few steps ahead of you (up on the stick = the way the camera looks); you walk to it on the
 * same legs, round the same walls and people as a tap (Npc.walkTo), so nothing about how a person moves is
 * new. Pushed right over, you jog. Let go and you stop.
 *
 * Also here: `reachableToward`, for a tap the path finder cannot take (a roof, a fenced pitch, past the edge):
 * the nearest floor on the line back towards you, so the tap walks you that way instead of doing nothing.
 */
import { clearLine, freeAt, reachableToward, type WalkGrid, type XZ } from "../tapWalk";
export { reachableToward };
import type { Npc, NpcWorld } from "./npc";

const KEY_VEC: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
/** Under this the stick is at rest; over JOG it is a jog. */
export const STICK_REST = 0.12;
export const STICK_JOG = 0.85;
/** How far ahead of you the stick's point is (m), and how often it is moved (s). */
export const STICK_AHEAD = 2.4;
export const STICK_EVERY = 0.12;

/** The way to walk on the floor for a stick at (sx, sy), the camera looking along (fx, fz): a unit vector, or null at rest. */
export function stickHeading(sx: number, sy: number, fx: number, fz: number): XZ | null {
  const fl = Math.hypot(fx, fz);
  if (fl < 1e-6 || Math.hypot(sx, sy) < 1e-6) return null;
  const ax = fx / fl, az = fz / fl;
  // up = the camera's way; right = a quarter turn clockwise seen from above
  const dx = ax * sy - az * sx, dz = az * sy + ax * sx;
  const dl = Math.hypot(dx, dz);
  return dl < 1e-6 ? null : [dx / dl, dz / dl];
}

/**
 * Can you walk from `from` to `to`? As clearLine, except that when you stand on a spot the grid calls blocked (just
 * out of the car, against a wall after a tap), the first stretch up to the first free floor is allowed, so the stick
 * can walk you OUT of it. Found 3 Dec 2026: after the drive in you stood beside the car on a blocked cell and the keys
 * and the stick did nothing at all.
 */
export function clearLeaving(grid: WalkGrid, from: XZ, to: XZ): boolean {
  if (freeAt(grid, from[0], from[1])) return clearLine(grid, from, to);
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.max(1, Math.ceil(d / (grid.cell * 0.4)));
  let out = false;
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    const ok = freeAt(grid, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t);
    if (ok) out = true; else if (out) return false;
  }
  return out;
}

/** Where the stick sends you from `from` heading `u`: straight on if the floor is clear, else along the wall (one axis at a time); null: boxed in. */
export function stickTarget(grid: WalkGrid, from: XZ, u: XZ): XZ | null {
  const tries: [number, number, number][] = [[u[0], u[1], STICK_AHEAD], [u[0], u[1], 1.0], [Math.sign(u[0]), 0, 1.0], [0, Math.sign(u[1]), 1.0]];
  for (const [ax, az, far] of tries) {
    if (!ax && !az) continue;
    const to: XZ = [from[0] + ax * far, from[1] + az * far];
    if (freeAt(grid, to[0], to[1]) && clearLeaving(grid, from, to)) return to;
  }
  return null;
}

export interface StickWalk {
  /** The on-screen stick: x right, y up, each -1..1. */
  set(x: number, y: number): void;
  /** Once a frame, before `you.update`. */
  step(dt: number): void;
  dispose(): void;
  /** The last frame, for the test scripts: the push, whether you may walk, the point it aimed at, whether the walk took it. */
  last(): { push: number; can: boolean; to: XZ | null; took: boolean; free: boolean };
}

export function makeStickWalk(o: {
  /** three.js, for one scratch vector. */
  THREE: any; camera: any; you: Npc; world: NpcWorld; grid: WalkGrid;
  /** May you walk now (not in a scripted moment, a mini-game, a fade through a door)? */
  can: () => boolean;
  /** The first push: shut the cards, as a tap on the floor does. */
  onStart: () => void;
}): StickWalk {
  let stick = { x: 0, y: 0 };
  const keys = new Set<string>();
  let on = false, wait = 0;
  let seen = { push: 0, can: false, to: null as XZ | null, took: false, free: false };
  const dir = new o.THREE.Vector3();
  const typing = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable);
  const kd = (e: KeyboardEvent) => { if (!KEY_VEC[e.code] || typing(e.target)) return; keys.add(e.code); if (e.code.startsWith("Arrow")) e.preventDefault(); };
  const ku = (e: KeyboardEvent) => { keys.delete(e.code); };
  const blur = () => { keys.clear(); };
  window.addEventListener("keydown", kd); window.addEventListener("keyup", ku); window.addEventListener("blur", blur);
  const now = (): { x: number; y: number } => {
    let x = stick.x, y = stick.y;
    keys.forEach((k) => { const v = KEY_VEC[k]; x += v[0]; y += v[1]; });
    const m = Math.hypot(x, y);
    return m > 1 ? { x: x / m, y: y / m } : { x, y };
  };
  return {
    set(x, y) { stick = { x, y }; },
    step(dt) {
      const s = now(), push = Math.hypot(s.x, s.y);
      const can = o.can();
      if (push < STICK_REST || !can) {
        if (on) { on = false; if (can && !o.you.seated) o.you.stop(); }
        return;
      }
      if (!on) {
        on = true; wait = 0;
        o.onStart();
        if (o.you.seated) { o.you.leave(); return; }
      }
      if (o.you.seated) return;
      wait -= dt;
      if (wait > 0) return;
      wait = STICK_EVERY;
      o.camera.getWorldDirection(dir);
      const u = stickHeading(s.x, s.y, dir.x, dir.z);
      const to = u && stickTarget(o.grid, [o.you.x, o.you.z], u);
      seen = { push, can, to, took: !!to && o.you.walkTo(o.world, to, { run: push > STICK_JOG }), free: freeAt(o.grid, o.you.x, o.you.z) };
    },
    last: () => ({ ...seen }),
    dispose() { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("blur", blur); },
  };
}
