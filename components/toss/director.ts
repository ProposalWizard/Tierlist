/**
 * Where the camera goes: still while you aim, leaning in while the ball is in the air, and three
 * proper shots when you watch a kick back. Only ever reads where things were; never moves them.
 */
import * as T from "three";
import { GARDEN } from "../../lib/toss/sets/garden";
import { BALL_R } from "../../lib/toss/sim";
import type { Level } from "../../lib/toss/types";
import type { Shot } from "./scene/stage";

type V = { x: number; y: number; z: number };
const vec = (p: V) => new T.Vector3(p.x, p.y, p.z), P3 = (a: readonly number[]) => new T.Vector3(a[0], a[1], a[2]);
export const baseShot = (l: Level): Shot => ({ at: P3(l.cam.at), look: P3(l.cam.look), fov: l.cam.fov, sharp: sharpFor(P3(l.cam.at), P3(l.ball), 9) });
/** The ball and the target are sharp; what is far beyond goes soft. */
function sharpFor(eye: T.Vector3, near: V, far: number): [number, number, number] { const d = eye.distanceTo(vec(near)); return [Math.max(0.35, d * 0.62), Math.max(far, d + 3), Math.max(far, d + 3) + 15]; }

// ---------------------------------------------------------------- finding a place to stand
const inside = (x: number, z: number, a: readonly number[], b: readonly number[], m: number) => x > a[0] - m && x < a[1] + m && z > b[0] - m && z < b[1] + m;
/** Is there room for a camera here? */
function free(p: T.Vector3, l: Level): boolean {
  const G = GARDEN; if (p.x < G.fence.left + 0.3 || p.x > G.fence.right - 0.3 || p.z < G.fence.back + 0.35 || p.z > G.house.z - 0.35 || p.y < 0.12) return false;
  if (inside(p.x, p.z, G.shed.x, G.shed.z, 0.3) && p.y < 2.6) return false; if (Math.hypot(p.x - G.tree.at[0], p.z - G.tree.at[1]) < 0.55) return false;
  for (const b of G.beds) if (inside(p.x, p.z, b.x, b.z, 0.12) && p.y < 1.1) return false;
  for (const q of G.props) if (Math.hypot(p.x - q.at[0], p.z - q.at[2]) < 0.6 && p.y < 1.3) return false;
  for (const t of l.toys) { const at = "at" in t ? t.at : null; if (at && Math.hypot(p.x - at[0], p.z - at[2]) < (t.kind === "trampoline" ? t.r + 0.35 : 0.42)) return false; if (t.kind === "washing" && onLine(p, t.from, t.to) < 0.35 && p.y < 2.1) return false; }
  return true;
}
function onLine(p: V, a: readonly number[], b: readonly number[]) { const dx = b[0] - a[0], dz = b[2] - a[2], k = Math.min(1, Math.max(0, ((p.x - a[0]) * dx + (p.z - a[2]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x - a[0] - dx * k, p.z - a[2] - dz * k); }
/** Can the camera see that spot? (shed, tree, washing in the way) */
function sees(from: T.Vector3, to: V, l: Level): boolean {
  const G = GARDEN; for (let i = 1; i < 16; i++) { const k = i / 16, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k, z = from.z + (to.z - from.z) * k; if (inside(x, z, G.shed.x, G.shed.z, 0.04) && y < 2.05) return false; if (Math.hypot(x - G.tree.at[0], z - G.tree.at[1]) < 0.24) return false; if (z > G.house.z) return true; for (const t of l.toys) if (t.kind === "washing" && y < 2 && y > 0.7 && onLine({ x, y, z }, t.from, t.to) < 0.14) return false; }
  return true;
}

export interface Cut { from: number; to: number; rate: number; shot(t: number): Shot }
/**
 * Three shots: low behind the ball as it is struck; from beside the target, watching it come; close
 * on the target as it drops in. Each spot is picked from a ring of places by what it can see.
 */
export function cutsFor(l: Level, path: (t: number) => V, inAt: number, mouth: V, open: V, end: number, sun: T.Vector3): Cut[] {
  const b0 = vec(path(0)), out = vec(path(Math.min(0.12, inAt * 0.3))).sub(b0).setY(0).normalize(), side = new T.Vector3(-out.z, 0, out.x), m = vec(mouth), flat = Math.hypot(m.x - b0.x, m.z - b0.z), a = Math.max(0.34, Math.min(inAt * 0.42, 0.95)), b = Math.max(a + 0.25, inAt - 0.42), up = new T.Vector3(0, 1, 0);
  const lean = side.dot(sun) > 0 ? -1 : 1; // the sun rakes across from the far side
  const pick = (round: T.Vector3, tries: { r: number; y: number }[], score: (p: T.Vector3) => number, from: number) => { let best = b0.clone().addScaledVector(out, -1.2).setY(0.5), top = -1e9; for (const { r, y } of tries) for (let i = 0; i < 24; i++) { const an = from + (i / 24) * Math.PI * 2, p = new T.Vector3(round.x + Math.cos(an) * r, y, round.z + Math.sin(an) * r); if (!free(p, l)) continue; const s = score(p); if (s > top) { top = s; best = p; } } return best; };
  const seen = (p: T.Vector3, from: number, to: number) => { let n = 0; for (let i = 0; i <= 6; i++) if (sees(p, path(from + ((to - from) * i) / 6), l)) n++; return n / 7; };
  const back = out.clone().negate();
  // 1: low in the grass behind the ball
  let c1 = b0.clone().addScaledVector(out, -0.82).addScaledVector(side, 0.34 * lean).setY(0.2); if (!free(c1, l)) c1 = b0.clone().addScaledVector(out, -0.7).addScaledVector(side, -0.3 * lean).setY(0.26);
  // 2: beside the target, the ball coming at you
  const c2 = pick(m, [{ r: 1.25, y: 0.55 }, { r: 1.6, y: 0.8 }, { r: 1.25, y: 1.15 }, { r: 2.1, y: 1.1 }], (p) => { const d = p.clone().sub(m).setY(0).normalize(), facing = d.dot(back); return seen(p, a, b) * 3 - Math.abs(facing - 0.05) * 1.1 - Math.abs(p.y - 0.8) * 0.2; }, 0.2);
  // 3: close on the way in, looking down a little
  const n = vec(open), upward = n.y > 0.5, c3 = pick(m, upward ? [{ r: 0.92, y: m.y + 0.5 }, { r: 1.1, y: m.y + 0.62 }, { r: 1.3, y: m.y + 0.42 }] : [{ r: 1.25, y: Math.max(0.35, m.y + 0.12) }, { r: 1.6, y: Math.max(0.4, m.y + 0.3) }, { r: 2, y: m.y }], (p) => { const d = p.clone().sub(m).setY(0).normalize(); return seen(p, b, inAt) * 3 + (upward ? 0 : d.dot(n) * 1.6 - Math.abs(d.dot(side)) * 0.3) + d.dot(back) * (upward ? 0.5 : 0) - Math.max(0, d.dot(new T.Vector3(sun.x, 0, sun.z).normalize())) * 0.35 + (p.distanceTo(c2) > 0.9 ? 0.4 : 0); }, 0.9);
  const ease = (t: number, p: number, q: number) => { const k = Math.min(1, Math.max(0, (t - p) / (q - p))); return k * k * (3 - 2 * k); };
  const cuts: Cut[] = [
    { from: -0.7, to: a, rate: 0.62, shot: (t) => { const p = vec(path(Math.max(0, t))), k = ease(t, -0.1, a), at = c1.clone().addScaledVector(out, 0.10 * ease(t, -0.7, a)).addScaledVector(up, 0.05 * k), far = b0.clone().addScaledVector(out, Math.min(4, flat * 0.8)).setY(0.55); return { at, look: far.lerp(p, 0.35 + 0.45 * k), fov: 50 - 5 * k, sharp: sharpFor(at, p, 7) }; } },
    { from: a, to: b, rate: 0.5, shot: (t) => { const p = vec(path(t)), k = ease(t, a, b), at = c2.clone().addScaledVector(up, 0.06 * k); return { at, look: p.clone().lerp(m, 0.18 + 0.3 * k), fov: 52 - 6 * k, sharp: sharpFor(at, p, 6) }; } },
    { from: b, to: end, rate: 0.36, shot: (t) => { const p = vec(path(t)), k = ease(t, b, inAt + 0.5), at = c3.clone().lerp(m.clone().setY(c3.y), 0.13 * k), hold = ease(t, inAt - 0.05, inAt + 0.4); return { at, look: m.clone().addScaledVector(up, upward ? 0.1 - 0.16 * k : 0).lerp(p, 0.42 * (1 - hold) + (upward ? 0.05 : 0.2) * hold), fov: 47 - 3 * k, sharp: sharpFor(at, m, 4.5) }; } },
  ];
  return inAt < 0.85 ? [cuts[0], cuts[2]].map((c, i) => (i ? { ...c, from: a } : c)) : cuts;
}

// ---------------------------------------------------------------- the live camera
/** Follows with weight: no snapping, no overshoot. */
export class Lean {
  at = new T.Vector3(); look = new T.Vector3(); fov = 60; private base!: Shot; private shakeK = 0; private punchK = 0; private t = 0; calm = false;
  set(b: Shot) { this.base = b; this.at.copy(b.at); this.look.copy(b.look); this.fov = b.fov; this.shakeK = 0; this.punchK = 0; }
  shake(k: number) { this.shakeK = Math.min(1, this.shakeK + k); }
  punch(k: number) { this.punchK = Math.min(1.5, this.punchK + k); }
  /** `pull` 0..1 while aiming · `ball` while it flies · `near` 0..1 how much this is a moment · `spot` what the moment is about. */
  update(dt: number, o: { pull?: number; ball?: V; near?: number; spot?: V; home?: boolean }): Shot {
    const b = this.base, dir = b.look.clone().sub(b.at).normalize(), at = b.at.clone(), look = b.look.clone(); let fov = b.fov, k = 1 - Math.exp(-dt / (o.home ? 0.085 : 0.26));
    if (o.pull) { at.addScaledVector(dir, -0.10 * o.pull); fov += 1.4 * o.pull; k = 1 - Math.exp(-dt / 0.07); }
    if (o.ball) { const p = vec(o.ball), low = Math.min(1, Math.max(0, (p.y - BALL_R) / 2)); look.lerp(p, 0.16 + 0.1 * low); at.addScaledVector(dir, 0.16); }
    if (o.near && o.spot) { const s = vec(o.spot), d = s.clone().sub(b.at), far = d.length(); d.normalize(); at.addScaledVector(d, Math.min(1.5, far * 0.24) * o.near); look.lerp(s, 0.5 * o.near); fov -= 6 * o.near; }
    if (this.calm) { at.copy(b.at); look.copy(b.look); fov = b.fov; }
    this.at.lerp(at, k); this.look.lerp(look, k); this.fov += (fov - this.fov) * k; this.t += dt; this.shakeK = Math.max(0, this.shakeK - dt * 2.6); this.punchK *= Math.exp(-dt / 0.09);
    const s = this.calm ? 0 : this.shakeK * this.shakeK * 0.02, t = this.t, w = (a: number, c: number) => Math.sin(t * 61 * a + c) * 0.6 + Math.sin(t * 37 * a + c * 2.3) * 0.4, L = this.look.clone(), d = L.distanceTo(this.at);
    L.x += w(1, 0) * s * d; L.y += w(1.13, 1.7) * s * d; return { at: this.at.clone(), look: L, fov: this.fov - (this.calm ? 0 : this.punchK * 2.2), roll: w(0.8, 4) * s * 0.4, sharp: b.sharp };
  }
}
