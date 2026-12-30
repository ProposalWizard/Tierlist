/**
 * Where the camera goes: still while you aim, leaning in while the ball is in the air, and three
 * proper shots when you watch a kick back. Only ever reads where things were; never moves them.
 */
import * as T from "three";
import { SETS } from "../../lib/toss/sets";
import { BALL_R } from "../../lib/toss/sim";
import { type Collider, touch } from "../../lib/toss/shapes";
import type { SetId, Level, Ride } from "../../lib/toss/types";
import type { Shot } from "./scene/stage";

type V = { x: number; y: number; z: number };
const vec = (p: V) => new T.Vector3(p.x, p.y, p.z), P3 = (a: readonly number[]) => new T.Vector3(a[0], a[1], a[2]);
type Base = Shot & { ride?: Ride[] };
export const baseShot = (l: Level): Base => ({ at: P3(l.cam.at), look: P3(l.cam.look), fov: l.cam.fov, sharp: sharpFor(P3(l.cam.at), P3(l.ball), ...(DEEP[l.set] ?? [9, 15])), ride: l.ride && [{ by: l.ball, at: l.cam.at, look: l.cam.look, hold: 0.8, fov: l.cam.fov }, ...l.ride] });
/** Moving along with a ball on a long run: it only ever goes forward, one place at a time, so a ball that rolls back or takes a short cut never throws the camera about. */
class Rider {
  k = 0; constructor(private r: Ride[]) {}
  /** Every tick of the ball's flight. */
  pass(p: V) { const i = Math.floor(this.k); if (i >= this.r.length - 1) return; const a = this.r[i].by, b = this.r[i + 1].by, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = ((p.x - a[0]) * d[0] + (p.y - a[1]) * d[1] + (p.z - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); this.k = Math.max(this.k, Math.min(i + 1, i + t)); }
  shot(p: V): { at: T.Vector3; look: T.Vector3; fov: number } {
    const r = this.r, i = Math.min(r.length - 2, Math.floor(this.k)), k = this.k - i, a = r[i], b = r[i + 1], q = (n: number, g: (x: Ride) => readonly number[]) => { const at = (j: number) => g(r[Math.min(r.length - 1, Math.max(0, j))])[n]; const m = (j: number) => (at(j + 1) - at(j - 1)) / 2, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * at(i) + (k3 - 2 * k2 + k) * m(i) * 0.7 + (3 * k2 - 2 * k3) * at(i + 1) + (k3 - k2) * m(i + 1) * 0.7; };
    const see = (x: Ride) => vec(p).lerp(P3(x.look ?? [p.x, p.y, p.z]), x.look ? x.hold ?? 0.5 : 0); return { at: new T.Vector3(q(0, (x) => x.at), q(1, (x) => x.at), q(2, (x) => x.at)), look: see(a).lerp(see(b), k), fov: (a.fov ?? 60) + ((b.fov ?? 60) - (a.fov ?? 60)) * k };
  }
  end() { this.k = this.r.length - 1; }
}
/** The ball and the target are sharp; what is far beyond goes soft. */
function sharpFor(eye: T.Vector3, near: V, far: number, deep = 15): [number, number, number] { const d = eye.distanceTo(vec(near)); return [Math.max(0.35, d * 0.62), Math.max(far, d + 3), Math.max(far, d + 3) + deep]; }
/** Worlds with something worth seeing a long way off: sharp to here, soft this much further on. */
const DEEP: { [K in SetId]?: [number, number] } = { street: [24, 130] };

// ---------------------------------------------------------------- finding a place to stand
const walls = new Map<string, Collider[]>(), near = (l: Level, p: V, r: number) => { let w = walls.get(l.set); if (!w) walls.set(l.set, (w = SETS[l.set]!.parts())); return w.some((c) => touch(c, p, r)); };
/** Is there room for a camera here? */
function free(p: T.Vector3, l: Level): boolean {
  const S = SETS[l.set]!; if (S.room ? !S.room(p) : p.y < 0.12 || p.x < S.ground.x0 || p.x > S.ground.x1 || p.z < S.ground.z0 || p.z > S.ground.z1 || near(l, p, 0.28)) return false;
  for (const t of l.toys) { const at = "at" in t ? t.at : null; if (at && Math.hypot(p.x - at[0], p.z - at[2]) < (t.kind === "trampoline" ? t.r + 0.35 : 0.42) && Math.abs(p.y - at[1]) < 3) return false; if (t.kind === "washing" && onLine(p, t.from, t.to) < 0.35 && p.y < 2.1) return false; }
  return true;
}
function onLine(p: V, a: readonly number[], b: readonly number[]) { const dx = b[0] - a[0], dz = b[2] - a[2], k = Math.min(1, Math.max(0, ((p.x - a[0]) * dx + (p.z - a[2]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x - a[0] - dx * k, p.z - a[2] - dz * k); }
/** Can the camera see that spot? */
function sees(from: T.Vector3, to: V, l: Level): boolean {
  const S = SETS[l.set]!, far = from.distanceTo(vec(to)), n = Math.max(16, Math.ceil(far / 0.25)); for (let i = 1; i < n; i++) { const k = i / n, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k, z = from.z + (to.z - from.z) * k; if (S.blocks ? S.blocks(x, y, z) : near(l, { x, y, z }, 0.03)) return false; if (l.set === "garden" && z > 6.5) return true; for (const t of l.toys) if (t.kind === "washing" && y < 2 && y > 0.7 && onLine({ x, y, z }, t.from, t.to) < 0.14) return false; }
  return true;
}

/** Turn just enough that the ball stays inside the picture. */
function holding(at: T.Vector3, look: T.Vector3, p: V, most: number): T.Vector3 { const a = look.clone().sub(at), b = vec(p).sub(at), an = a.angleTo(b); return an <= most ? look : at.clone().add(a.normalize().lerp(b.normalize(), 1 - most / an).multiplyScalar(at.distanceTo(vec(p)))); }

export interface Cut { from: number; to: number; rate: number; shot(t: number): Shot }
/**
 * Three shots: low behind the ball as it is struck; from beside the target, watching it come; close
 * on the target as it drops in. Each spot is picked from a ring of places by what it can see.
 */
export function cutsFor(l: Level, path: (t: number) => V, inAt: number, mouth: V, open: V, end: number, sun: T.Vector3, reveals?: Level["reveals"]): Cut[] {
  if (reveals) { // the last shot pulls back to what the kick has done
    const cuts = cutsFor(l, path, inAt, mouth, open, inAt + 0.45, sun), on = cuts[cuts.length - 1], from = inAt + 0.45, { cam, secs } = reveals; let a: Shot | null = null;
    return [...cuts, { from, to: from + secs + 0.9, rate: 1, shot: (t) => { a ??= on.shot(from); const x = Math.min(1, (t - from) / secs), k = x * x * (3 - 2 * x); return { at: a.at.clone().lerp(P3(cam.at), k), look: a.look.clone().lerp(P3(cam.look), k), fov: a.fov + (cam.fov - a.fov) * k, sharp: [0.4, 80, 120] }; } }];
  }
  const b0 = vec(path(0)), out = vec(path(Math.min(0.12, inAt * 0.3))).sub(b0).setY(0).normalize(), side = new T.Vector3(-out.z, 0, out.x), m = vec(mouth), flat = Math.hypot(m.x - b0.x, m.z - b0.z), a = Math.max(0.34, Math.min(inAt * 0.42, 0.95)), b = Math.max(a + 0.25, inAt - 0.42), up = new T.Vector3(0, 1, 0);
  const base = Math.max(0, b0.y - BALL_R), tall = Math.max(0, m.y - 1), drop = open.y > 0.5 ? 0 : Math.min(0, m.y - 0.7), /* a goal on a lower roof has its own floor */ rolling = !!l.ride && l.toys.some((t) => t.id === l.target && (t.kind === "bus" || t.kind === "train")), lean = side.dot(sun) > 0 ? -1 : 1; // the sun rakes across from the far side
  const pick = (round: T.Vector3, tries: { r: number; y: number }[], score: (p: T.Vector3) => number, from: number) => { let best = b0.clone().addScaledVector(out, -1.2).setY(0.5), top = -1e9; for (const { r, y } of tries) for (let i = 0; i < 24; i++) { const an = from + (i / 24) * Math.PI * 2, p = new T.Vector3(round.x + Math.cos(an) * r, y, round.z + Math.sin(an) * r); if (!free(p, l)) continue; const s = score(p); if (s > top) { top = s; best = p; } } return best; };
  const seen = (p: T.Vector3, from: number, to: number) => { let n = 0; for (let i = 0; i <= 6; i++) if (sees(p, path(from + ((to - from) * i) / 6), l)) n++; return n / 7; };
  const back = out.clone().negate();
  // 1: low in the grass behind the ball
  let c1 = b0.clone().addScaledVector(out, -0.82).addScaledVector(side, 0.34 * lean).setY(base + 0.2); if (!free(c1, l)) c1 = b0.clone().addScaledVector(out, -0.7).addScaledVector(side, -0.3 * lean).setY(base + 0.26);
  // 2: beside the target, the ball coming at you
  const c2 = pick(m, [{ r: 1.25, y: 0.55 }, { r: 1.6, y: 0.8 }, { r: 1.25, y: 1.15 }, { r: 2.1, y: 1.1 }].map((o) => ({ r: o.r, y: o.y + tall + drop })), (p) => { const d = p.clone().sub(m).setY(0).normalize(), facing = d.dot(back); return seen(p, a, b) * 3 - Math.abs(facing - 0.05) * 1.1 - Math.abs(p.y - 0.8 - tall - drop) * 0.2; }, 0.2);
  // 3: close on the way in, looking down a little
  const n = vec(open), upward = n.y > 0.5, c3 = pick(m, rolling ? [{ r: 3.4, y: m.y + 1.5 }, { r: 4.2, y: m.y + 1.9 }] : upward ? [{ r: 0.92, y: m.y + 0.5 }, { r: 1.1, y: m.y + 0.62 }, { r: 1.3, y: m.y + 0.42 }] : [{ r: 1.25, y: Math.max(0.35 + drop, m.y + 0.12) }, { r: 1.6, y: Math.max(0.4 + drop, m.y + 0.3) }, { r: 2, y: m.y }], (p) => { const d = p.clone().sub(m).setY(0).normalize(); return seen(p, b, inAt) * 3 + (upward ? 0 : d.dot(n) * 1.6 - Math.abs(d.dot(side)) * 0.3) + d.dot(back) * (upward ? 0.5 : 0) - Math.max(0, d.dot(new T.Vector3(sun.x, 0, sun.z).normalize())) * 0.35 + (p.distanceTo(c2) > 0.9 ? 0.4 : 0); }, 0.9);
  const ease = (t: number, p: number, q: number) => { const k = Math.min(1, Math.max(0, (t - p) / (q - p))); return k * k * (3 - 2 * k); };
  const cuts: Cut[] = [
    { from: -0.7, to: a, rate: 0.62, shot: (t) => { const p = vec(path(Math.max(0, t))), k = ease(t, -0.1, a), at = c1.clone().addScaledVector(out, 0.10 * ease(t, -0.7, a)).addScaledVector(up, 0.05 * k), far = b0.clone().addScaledVector(out, Math.min(4, flat * 0.8)).setY(base + 0.55); return { at, look: holding(at, far.lerp(p, 0.35 + 0.45 * k), p, 0.09), fov: 50 - 5 * k, sharp: sharpFor(at, p, 7) }; } },
    { from: a, to: b, rate: 0.5, shot: (t) => { const p = vec(path(t)), k = ease(t, a, b), at = c2.clone().addScaledVector(up, 0.06 * k); return { at, look: holding(at, p.clone().lerp(m, 0.18 + 0.3 * k), p, 0.16), fov: 52 - 6 * k, sharp: sharpFor(at, p, 6) }; } },
    { from: b, to: end, rate: 0.36, shot: (t) => { const p = vec(path(t)), k = ease(t, b, inAt + 0.5), at = c3.clone().lerp(m.clone().setY(c3.y), 0.13 * k), hold = ease(t, inAt - 0.05, inAt + 0.4); if (rolling) { if (t > inAt) at.add(p.clone().sub(vec(path(inAt))).setY(0)); return { at, look: p, fov: 47 - 3 * k, sharp: sharpFor(at, p, 6) }; } return { at, look: holding(at, m.clone().addScaledVector(up, upward ? 0.1 - 0.16 * k : 0).lerp(p, 0.42 * (1 - hold) + (upward ? 0.05 : 0.2) * hold), m, 0.3), fov: 47 - 3 * k, sharp: sharpFor(at, m, 4.5) }; } },
  ];
  if (l.ride) { // the long way: go along with it, then the last shot
    const r = new Rider(baseShot(l).ride!), ks: number[] = []; for (let t = 0; t <= end + 0.1; t += 0.05) { r.pass(path(t)); ks.push(r.k); } const last = Math.max(a + 0.4, inAt - 0.3);
    const eye0 = P3(l.cam.at), look0 = P3(l.cam.look), start: Cut = { ...cuts[0], shot: (t) => { const p = vec(path(Math.max(0, t))), k = ease(t, -0.7, a), at = eye0.clone().lerp(b0, 0.16 + 0.10 * k); return { at, look: look0.clone().lerp(p, 0.42 + 0.16 * k), fov: l.cam.fov - 6 * k, sharp: sharpFor(at, p, 9) }; } }; // where you kicked it from, a little nearer
    let eye: T.Vector3 | null = null, was = 0; return [start, { from: a, to: last, rate: 0.8, shot: (t) => { const i = Math.min(ks.length - 2, Math.max(0, Math.floor(t / 0.05))), p = path(t); r.k = ks[i] + (ks[i + 1] - ks[i]) * Math.min(1, t / 0.05 - i); const s = r.shot(p); if (eye && t > was && t - was < 0.2) eye.lerp(s.at, 1 - Math.exp(-(t - was) / 0.16)); else eye = s.at.clone(); was = t; return { at: eye.clone(), look: s.look, fov: s.fov, sharp: sharpFor(eye, vec(p), 7) }; } }, { ...cuts[2], from: last }];
  }
  const aim = l.toys.find((t) => t.id === l.target); if (aim && (aim.kind === "dish" || aim.kind === "lamp" || aim.kind === "power")) { // something to strike, not to drop into: go up after the ball from where you kicked it, and stop short
    const eye0 = P3(l.cam.at), look0 = P3(l.cam.look), far = eye0.distanceTo(m), stop = Math.max(0, 1 - 3.4 / far); return [{ from: -0.7, to: end, rate: 0.55, shot: (t) => { const p = vec(path(Math.min(inAt, Math.max(0, t)))), k = ease(t, -0.2, inAt), at = eye0.clone().lerp(m, 0.12 + (stop - 0.12) * k).addScaledVector(up, 0.35 * k); return { at, look: look0.clone().lerp(p, 0.35 + 0.45 * k).lerp(m, 0.75 * k * k), fov: l.cam.fov + (50 - l.cam.fov) * k, sharp: sharpFor(at, p, 40, 120) }; } }];
  }
  return inAt < 0.85 ? [cuts[0], cuts[2]].map((c, i) => (i ? { ...c, from: a } : c)) : cuts;
}

// ---------------------------------------------------------------- the live camera
const ZERO: V = { x: 0, y: 0, z: 0 };
/** Follows with weight: no snapping, no overshoot. */
export class Lean {
  at = new T.Vector3(); look = new T.Vector3(); fov = 60; private base!: Base; private rider: Rider | null = null; private last: V = { x: 0, y: 0, z: 0 }; private shakeK = 0; private punchK = 0; private t = 0; calm = false;
  set(b: Base) { this.base = b; this.rider = b.ride ? new Rider(b.ride) : null; this.at.copy(b.at); this.look.copy(b.look); this.fov = b.fov; this.shakeK = 0; this.punchK = 0; }
  shake(k: number) { this.shakeK = Math.min(1, this.shakeK + k); }
  punch(k: number) { this.punchK = Math.min(1.5, this.punchK + k); }
  /** `pull` 0..1 while aiming · `ball` while it flies · `near` 0..1 how much this is a moment · `spot` what the moment is about. */
  update(dt: number, o: { pull?: number; ball?: V; near?: number; spot?: V; home?: boolean; /** how far the ball's seat has been carried: a ride's own places stay put in the world */ off?: V; /** 0..1: go and look at this, close up (a hidden button that has opened) */ prize?: { p: V; k: number } }): Shot {
    const b = this.base, dir = b.look.clone().sub(b.at).normalize(), at = b.at.clone(), look = b.look.clone(); let fov = b.fov, k = 1 - Math.exp(-dt / (o.home ? 0.085 : 0.26));
    if (this.rider) { // a long run
      const D = o.off ?? ZERO, world = (p: V): V => ({ x: p.x + D.x, y: p.y + D.y, z: p.z + D.z }); if (!o.home && o.off && this.rider.k === 0) { const [a, ...more] = b.ride!, mv = (p: Ride["by"]): Ride["by"] => [p[0] + D.x, p[1] + D.y, p[2] + D.z]; this.rider = new Rider([{ ...a, by: mv(a.by), at: mv(a.at), look: a.look && mv(a.look) }, ...more]); }
      const r = this.rider; if (o.home) { if (r.k > 0) this.set(b); } else { if (o.ball) { this.last = world(o.ball); r.pass(this.last); } else if (o.near && o.spot) { this.last = world(o.spot); if (!r.k) r.end(); } const s = r.shot(this.last); if (r.k > 0) { at.copy(s.at).sub(vec(D)); look.copy(s.look).sub(vec(D)); fov = s.fov; k = 1 - Math.exp(-dt / 0.16); if (o.near && o.spot) { look.lerp(vec(o.spot), 0.35 * o.near); fov -= 5 * o.near; } o = {}; } }
    }
    if (o.pull) { at.addScaledVector(dir, -0.10 * o.pull); fov += 1.4 * o.pull; k = 1 - Math.exp(-dt / 0.07); }
    if (o.ball) { const p = vec(o.ball), low = Math.min(1, Math.max(0, (p.y - BALL_R) / 2)); look.lerp(p, 0.16 + 0.1 * low); at.addScaledVector(dir, 0.16); }
    if (o.near && o.spot) { const s = vec(o.spot), d = s.clone().sub(b.at), far = d.length(); d.normalize(); at.addScaledVector(d, Math.min(1.5, far * 0.24) * o.near); look.lerp(s, 0.5 * o.near); fov -= 6 * o.near; }
    if (o.prize?.k) { const s = vec(o.prize.p), d = b.at.clone().sub(s), far = d.length(), e = o.prize.k; at.lerp(s.clone().addScaledVector(d.normalize(), Math.min(far, 2.5)), e); look.lerp(s, e); fov += (46 - fov) * e; k = 1 - Math.exp(-dt / 0.17); }
    if (this.calm && !this.rider?.k) { at.copy(b.at); look.copy(b.look); fov = b.fov; }
    this.at.lerp(at, k); this.look.lerp(look, k); this.fov += (fov - this.fov) * k; this.t += dt; this.shakeK = Math.max(0, this.shakeK - dt * 2.6); this.punchK *= Math.exp(-dt / 0.09);
    const s = this.calm ? 0 : this.shakeK * this.shakeK * 0.02, t = this.t, w = (a: number, c: number) => Math.sin(t * 61 * a + c) * 0.6 + Math.sin(t * 37 * a + c * 2.3) * 0.4, L = this.look.clone(), d = L.distanceTo(this.at);
    L.x += w(1, 0) * s * d; L.y += w(1.13, 1.7) * s * d; return { at: this.at.clone(), look: L, fov: this.fov - (this.calm ? 0 : this.punchK * 2.2), roll: w(0.8, 4) * s * 0.4, sharp: b.sharp };
  }
}
