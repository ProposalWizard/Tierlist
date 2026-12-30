/**
 * lib/mb/roam.ts — walking about on the world map (Mikey, 26 Dec 2026: "you're allowed to go within the pathway anywhere
 * you want … once you go close enough, then you get the ability to go into the level … you're not tied together").
 * Pure rules: where the paths run, where you may stand, and which stop you are at. The picture is mapview.ts.
 */
import { MAPS, openPath, route, type Trip } from "./map";
export interface P { x: number; z: number }
export interface Walker extends P { vx: number; vz: number; /** which way he faces */ ry: number }
/** Half the width of a path, the size of the clearing at a stop, how close counts as being there, and walking speed. */
export const HALF = 1.3, CLEAR = 2.5, NEAR = 2.1, PACE = 8.2;
export const spotOf = (w: number, i: number): P => ({ x: MAPS[w].nodes[i].x, z: MAPS[w].nodes[i].z });
const STEPS = 22, made = new Map<string, P[]>();
/** The middle of a path, as points from one end to the other: a gentle S, so nothing on the map is a straight line. */
export function curve(w: number, e: number): P[] {
  const k = `${w},${e}`, old = made.get(k); if (old) return old; const [a, b, bow] = MAPS[w].edges[e], p = spotOf(w, a), q = spotOf(w, b), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
  const out = Array.from({ length: STEPS + 1 }, (_, i) => { const u = i / STEPS, off = bow * (Math.sin(u * Math.PI) * 0.45 + Math.sin(u * Math.PI * 2) * 0.62); return { x: p.x + dx * u - (dz / l) * off, z: p.z + dz * u + (dx / l) * off }; }); made.set(k, out); return out;
}
/** How far a spot is from a line of points, and the nearest spot on it. */
export function nearest(l: P[], x: number, z: number): { d: number; x: number; z: number; u: number } { let best = { d: 1e9, x, z, u: 0 }; for (let i = 0; i < l.length - 1; i++) { const p = l[i], q = l[i + 1], dx = q.x - p.x, dz = q.z - p.z, u = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), a = p.x + dx * u, b = p.z + dz * u, d = Math.hypot(x - a, z - b); if (d < best.d) best = { d, x: a, z: b, u: (i + u) / (l.length - 1) }; } return best; }
/** The stops and paths that can be walked now, starting from where everybody comes in. */
export function reach(t: Trip): { stops: boolean[]; paths: boolean[] } {
  const m = MAPS[t.world], stops = m.nodes.map(() => false), paths = m.edges.map(() => false), q = [0]; stops[0] = true;
  while (q.length) { const c = q.shift()!; m.edges.forEach(([a, b], e) => { const o = a === c ? b : b === c ? a : -1; if (o < 0 || !openPath(t, t.world, c, o)) return; paths[e] = true; if (!stops[o]) { stops[o] = true; q.push(o); } }); }
  return { stops, paths };
}
/** The nearest place he may stand to here. */
export function keepOn(t: Trip, x: number, z: number, r = reach(t)): P {
  let best = 1e9, bx = x, bz = z; const w = t.world, see = (px: number, pz: number, d: number, R: number) => { if (d - R >= best) return; best = d - R; if (d <= R) { bx = x; bz = z; } else { bx = px + ((x - px) / d) * R; bz = pz + ((z - pz) / d) * R; } };
  r.stops.forEach((on, i) => { if (on) { const p = spotOf(w, i); see(p.x, p.z, Math.hypot(x - p.x, z - p.z), CLEAR); } }); r.paths.forEach((on, e) => { if (on) { const n = nearest(curve(w, e), x, z); see(n.x, n.z, n.d, HALF); } }); return { x: bx, z: bz };
}
/** The stop he is at, or -1. */
export function stopAt(w: number, x: number, z: number): number { return MAPS[w].nodes.findIndex((n) => Math.hypot(n.x - x, n.z - z) < NEAR); }
/** One step of walking: the stick is -1 to 1 each way. He slides along the edge of the path instead of sticking to it. */
export function stroll(t: Trip, p: Walker, sx: number, sz: number, dt: number, r = reach(t)) {
  const l = Math.hypot(sx, sz), k = 1 - Math.exp(-(l > 0.1 ? 14 : 18) * dt), c = l > 1 ? 1 / l : 1; p.vx += (sx * c * PACE - p.vx) * k; p.vz += (sz * c * PACE - p.vz) * k; if (Math.hypot(p.vx, p.vz) < 0.02) p.vx = p.vz = 0;
  const x0 = p.x, z0 = p.z, to = keepOn(t, p.x + p.vx * dt, p.z + p.vz * dt, r); p.x = to.x; p.z = to.z; if (dt > 0) { const mx = (p.x - x0) / dt, mz = (p.z - z0) / dt; if (Math.hypot(mx, mz) < Math.hypot(p.vx, p.vz) * 0.98) { p.vx = mx; p.vz = mz; } } if (Math.hypot(p.vx, p.vz) > 0.6) p.ry = Math.atan2(-p.vz, p.vx);
}
/** The way to a stop from here, for a tap or a click on it. */
export function wayTo(t: Trip, from: P, to: number): P[] {
  const w = t.world, m = MAPS[w], r = reach(t); if (!r.stops[to]) return []; let c = stopAt(w, from.x, from.z); const out: P[] = [];
  if (c < 0) { let e = -1, d = 1e9, u = 0; r.paths.forEach((on, i) => { if (!on) return; const n = nearest(curve(w, i), from.x, from.z); if (n.d < d) { d = n.d; e = i; u = n.u; } }); if (e < 0) return []; const [a, b] = m.edges[e], len = (i: number) => route(t, w, i, to).length * 2, end = to === a ? a : to === b ? b : len(a) + u < len(b) + 1 - u ? a : b, l = curve(w, e), i = Math.round(u * (l.length - 1)); out.push(...(end === a ? l.slice(0, i).reverse() : l.slice(i + 1))); c = end; }
  for (const n of c === to ? [] : route(t, w, c, to)) { const e = m.edges.findIndex(([a, b]) => (a === c && b === n) || (b === c && a === n)); if (e < 0) return []; const l = curve(w, e); out.push(...(m.edges[e][0] === c ? l : [...l].reverse())); c = n; } out.push(spotOf(w, to)); return out;
}

/** How far a spot is from the nearest path or clearing: below 0 is on it. */
export function offWay(w: number, x: number, z: number): number { let d = 9; for (const n of MAPS[w].nodes) d = Math.min(d, Math.hypot(n.x - x, n.z - z) - CLEAR); MAPS[w].edges.forEach((_, e) => { d = Math.min(d, nearest(curve(w, e), x, z).d - HALF); }); return d; }
/** What is this high above the ground hides the ground this much further back, seen from the map's camera. */ export const BEHIND = 0.75;
/** Where the signpost of a stop goes: beside the clearing, off every path, and never in front of one (Mikey, 28 Dec 2026: "it's covering the pathway … that's not great"). */
export function signAt(w: number, i: number): P {
  const n = MAPS[w].nodes[i]; let best = 1e9, out = { x: 0, z: 2.95 }; for (const r of [3.05, 3.4, 3.8, 4.2]) for (let k = 0; k < 48; k++) { const q = (k / 48) * Math.PI * 2, x = Math.sin(q) * r, z = Math.cos(q) * r; let c = (r - 3) * 0.6 + (1 - Math.abs(Math.sin(q))) * 0.5; for (const dx of [-0.65, 0, 0.75]) { if (offWay(w, n.x + x + dx, n.z + z) < 0.15) c += 6; for (const y of [0.9, 1.4, 2.1]) if (offWay(w, n.x + x + dx, n.z + z - y * BEHIND) < -0.1) c += 3; } MAPS[w].nodes.forEach((m) => { c += Math.max(0, (m.kind === "castle" ? 4.9 : 2.9) - Math.hypot(n.x + x - m.x - m.ox, n.z + z - m.z - m.oz)) * 2; c += Math.max(0, 2.9 - Math.hypot(n.x + x - m.x - m.ox, (n.z + z - m.z - m.oz) * 0.6 - 1.4)) * 0.4; }); c += Math.max(0, 2.2 - nearest(MAPS[w].stream.map(([a, b]) => ({ x: a, z: b })), n.x + x, n.z + z).d) * 2; if (c < best) { best = c; out = { x, z }; } } return out;
}
