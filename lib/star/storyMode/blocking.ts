/**
 * WHO STANDS WHERE when a scene opens, and the way somebody walks (round the desk, not through it). Pure.
 * Test: tests/star/storyStage.mts.
 */
import { LOCATIONS, type LocationPreset } from "../cutscene/presets/locations";
import type { Vec3 } from "../cutscene/types";
import type { StoryScene } from "./types";
import { beside, far, sideOf, spotOf, step, towards, type Seat, type Spot } from "./marks";

export interface Stand { pos: Vec3; yaw: number; seat?: Seat; /** Not here yet (he comes in later), or gone. */ off: boolean; mark: string }
/** A director's note on where somebody starts: another mark or point, another way, not here yet. */
export interface Start { at?: string | Vec3; yaw?: number; seat?: Seat | null; off?: boolean }

const loc = (id: string): LocationPreset | undefined => (LOCATIONS as Record<string, LocationPreset | undefined>)[id];

/** Everybody of the cast, on his mark: never two in one place, and two who are about to talk half turned to each other. */
export function blocking(scene: StoryScene, location: string, notes: Record<string, Start> = {}): Map<string, Stand> {
  const out = new Map<string, Stand>(), side = sideOf(location), lost: string[] = [];
  const first = new Map<string, string>();
  for (const x of scene.steps) if (x.t === "dir" && x.args[0] && !first.has(x.args[0]) && ["enter", "exit", "move", "pose", "clip"].includes(x.verb)) first.set(x.args[0], x.verb);
  const taken = () => Array.from(out.values()).filter((o) => !o.off).map((o) => o.pos);
  for (const c of scene.cast) {
    const n = notes[c.id] ?? {}, mark = typeof n.at === "string" ? n.at : c.at ?? "";
    let s: Spot | null = Array.isArray(n.at) ? { pos: [...n.at] as Vec3, yaw: n.yaw ?? side + 180 } : mark ? spotOf(location, mark) : null;
    if (!s) { lost.push(c.id); continue; }
    const off = n.off ?? first.get(c.id) === "enter";
    if (!off && !Array.isArray(n.at) && taken().some((p) => far(p, s!.pos) < 0.6)) s = beside(s, null, taken(), side);
    out.set(c.id, { pos: s.pos, yaw: n.yaw ?? s.yaw, seat: n.seat === null ? undefined : n.seat ?? s.seat, off, mark });
  }
  // no such mark here: next to the first one who has a place, in front of the camera
  for (const id of lost) {
    const near = Array.from(out.values()).find((o) => !o.off), L = loc(location);
    const at: Spot = near ? { pos: near.pos, yaw: near.yaw } : { pos: L?.establish ? [L.establish.look[0], 0, L.establish.look[2]] : [0, 0, 0], yaw: side + 180 };
    const s = near ? beside(at, null, taken(), side) : at;
    out.set(id, { pos: s.pos, yaw: s.yaw, off: first.get(id) === "enter", mark: "" });
  }
  const here = Array.from(out.entries()).filter(([, o]) => !o.off);
  for (const [id, me] of here) {
    if (me.seat || notes[id]?.yaw !== undefined) continue;
    const him = here.filter(([k, o]) => k !== id && far(o.pos, me.pos) < 2.6).sort((a, b) => far(a[1].pos, me.pos) - far(b[1].pos, me.pos))[0];
    if (him) me.yaw = towards(me.pos, him[1].pos, me.yaw);
  }
  return out;
}

interface Box { x0: number; x1: number; z0: number; z1: number }
const inside = (p: Vec3, b: Box) => p[0] > b.x0 && p[0] < b.x1 && p[2] > b.z0 && p[2] < b.z1;
/** Does the way from a to b cross the box? */
function cuts(a: Vec3, b: Vec3, r: Box): boolean {
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[a[0], b[0] - a[0], r.x0, r.x1], [a[2], b[2] - a[2], r.z0, r.z1]] as const) {
    if (Math.abs(d) < 1e-6) { if (p <= lo || p >= hi) return false; continue; }
    const u = (lo - p) / d, v = (hi - p) / d;
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  return t1 - t0 > 1e-4;
}

/** The points of the way there after `from`, the last one `to`: round whatever solid stands between. */
export function wayRound(location: string, from: Vec3, to: Vec3, room = 0.34, people: Vec3[] = []): Vec3[] {
  const boxes: Box[] = (loc(location)?.solids ?? []).filter((s) => s.max[1] > 0.12 && s.min[1] < 1.5)
    .map((s) => ({ x0: s.min[0] - room, x1: s.max[0] + room, z0: s.min[2] - room, z1: s.max[2] + room }))
    // (nobody walks through somebody)
    .concat(people.map((p) => ({ x0: p[0] - 0.46, x1: p[0] + 0.46, z0: p[2] - 0.46, z1: p[2] + 0.46 })))
    // (a man at a desk or on a sofa is inside its box's edge: that one does not stop him)
    .filter((b) => !inside(from, b) && !inside(to, b));
  const clear = (a: Vec3, b: Vec3) => !boxes.some((r) => cuts(a, b, r));
  if (clear(from, to)) return [to];
  const pts: Vec3[] = [from, to], e = 0.02;
  for (const b of boxes) for (const p of [[b.x0 - e, 0, b.z0 - e], [b.x1 + e, 0, b.z0 - e], [b.x0 - e, 0, b.z1 + e], [b.x1 + e, 0, b.z1 + e]] as Vec3[]) if (!boxes.some((r) => inside(p, r))) pts.push(p);
  const cost = pts.map(() => Infinity), via = pts.map(() => -1), done = pts.map(() => false);
  cost[0] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < pts.length; k++) if (!done[k] && cost[k] < Infinity && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0 || i === 1) break;
    done[i] = true;
    for (let k = 0; k < pts.length; k++) if (!done[k] && clear(pts[i], pts[k])) { const c = cost[i] + far(pts[i], pts[k]); if (c < cost[k]) { cost[k] = c; via[k] = i; } }
  }
  if (cost[1] === Infinity) return people.length ? wayRound(location, from, to, room) : [to];
  const way: Vec3[] = [];
  for (let i = 1; i > 0; i = via[i]) way.unshift(pts[i]);
  return way;
}
export const lengthOf = (from: Vec3, way: Vec3[]): number => way.reduce((s, p, i) => s + far(i ? way[i - 1] : from, p), 0);
/** The rest of a way when only `left` metres of it are still to go. */
export function restOf(from: Vec3, way: Vec3[], left: number): { from: Vec3; way: Vec3[] } {
  let over = lengthOf(from, way) - left, at = from;
  for (let i = 0; i < way.length; i++) {
    const d = far(at, way[i]);
    if (over < d) { const k = d ? over / d : 0; return { from: [at[0] + (way[i][0] - at[0]) * k, at[1], at[2] + (way[i][2] - at[2]) * k], way: way.slice(i) }; }
    over -= d; at = way[i];
  }
  return { from: at, way: [way[way.length - 1]] };
}

/** Where people come from and go to when the script does not say: outside the picture, or through the door. */
const WAY_OUT: Record<string, Vec3> = {
  rec: [-23.6, 0, 0.8], cage: [0, 0, 9], carwash: [9, 0, 3], busstop: [9, 0, 1.5], street: [12, 0, 2], terrace: [12, 0, 2], carpark: [10, 0, 6],
  pitch: [-34, 0, 40], "training-ground": [-13, 0, 6.5], tunnel: [0.4, 0, -1.2], canteen: [0, 0, 5], office: [1.9, 0, 3.2], lounge: [2.3, 0, 3.1], "dressing-room": [0, 0, 3.4], "press-room": [2.6, 0, -1.2],
};
/** The way out of a place. */
export function wayOut(location: string, from: Vec3): Vec3 {
  const door = spotOf(location, "door") ?? spotOf(location, "gate");
  if (WAY_OUT[location]) return WAY_OUT[location];
  if (door) return step(door.pos, door.yaw + 180, 0.9);
  return step(from, sideOf(location) + 90, 8);
}
