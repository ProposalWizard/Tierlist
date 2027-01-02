/**
 * THE CAMERA MAN. Every picture of the game that is not a map comes from here: standing still while
 * you aim, following the ball, and the walk from one kick to the next. It keeps three promises, and
 * tests/toss/camera.mts holds it to them over many landings of every level:
 *   the ball is always in the picture;
 *   whatever you need to see is in focus;
 *   the way from one kick to the next is one smooth turn round the ball, never through a wall.
 * It only reads where things are. Nothing here can change what the ball does.
 */
import * as T from "three";
import { SETS } from "../../lib/toss/sets";
import type { Sim } from "../../lib/toss/sim";
import type { ToyBody } from "../../lib/toss/toybody";
import type { Level, P3 } from "../../lib/toss/types";
import { PHONE, Sight } from "../../lib/toss/view";
import { ALL_SHARP, baseShot, Lean } from "./director";
import type { Shot } from "./scene/stage";

type V = { x: number; y: number; z: number };
const TAU = Math.PI * 2, wrap = (a: number) => a - TAU * Math.round(a / TAU), W = new T.Vector3();
export const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * k * (k * (k * 6 - 15) + 10); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Turn just enough that this spot stays inside the picture (`x`, `lo`, `hi`: how near the edges it may come, as shares of the way out). */
export function inShot(s: Shot, p: V, x = 0.7, lo = -0.86, hi = 0.74): Shot {
  const d = W.copy(s.look).sub(s.at), far = d.length(), yaw = Math.atan2(d.x, -d.z), pitch = Math.asin(d.y / far), q = { x: p.x - s.at.x, y: p.y - s.at.y, z: p.z - s.at.z }, flat = Math.hypot(q.x, q.z), t = Math.tan((s.fov * Math.PI) / 360);
  const low = Math.atan(lo * t), high = Math.atan(hi * t), up = Math.atan2(q.y, flat), P = up - pitch < low ? up - low : up - pitch > high ? up - high : pitch, off = Math.asin(Math.min(1, (x * t * PHONE * Math.max(0.1, Math.cos(up - P))) / Math.max(0.05, Math.cos(up)))), turn = wrap(Math.atan2(q.x, -q.z) - yaw), Y = flat < 0.05 ? yaw : yaw + Math.sign(turn) * Math.max(0, Math.abs(turn) - off);
  if (P === pitch && Y === yaw) return s; const c = Math.cos(P); return { ...s, look: new T.Vector3(s.at.x + Math.sin(Y) * c * far, s.at.y + Math.sin(P) * far, s.at.z - Math.cos(Y) * c * far) };
}

/** How far the middle of a picture is from the way to this spot: across and up, radians. */
function off(s: Shot, p: V): [number, number] { const d = W.copy(s.look).sub(s.at), y = Math.atan2(d.x, -d.z), u = Math.atan2(d.y, Math.hypot(d.x, d.z)), a = p.x - s.at.x, b = p.y - s.at.y, c = p.z - s.at.z; return [wrap(y - Math.atan2(a, -c)), u - Math.atan2(b, Math.hypot(a, c))]; }

/**
 * From the end of one kick to the start of the next: round the ball, by whichever side is clear, over
 * the top of things if both are not. It is planned once, from the whole way the ball is still going to roll.
 */
export class Trip {
  readonly secs: number; private a: [number, number, number]; private turn: number; private lift: number; /** 1 = it comes closer evenly; more = it comes close first and walks round then */ private close = 1; private r1: number; private h1: number; private yaw0: number; private pitch0: number; private p0: V; private p1: V; private via: T.CatmullRomCurve3 | null = null; t = 0;
  /** `ball(t)`: where it is t seconds from now. `least`: do not be quicker than this (the ball is still rolling). */
  constructor(private from: Shot, to: Shot, ball: (t: number) => V, sight: Sight, o: { least?: number; most?: number; via?: P3[]; rest?: V; but?: string[] } = {}) {
    const p0 = ball(0), p1 = o.rest ?? ball(99), A = from.at.clone().sub(p0 as T.Vector3), B = to.at.clone().sub(p1 as T.Vector3); this.p0 = { ...p0 }; this.p1 = { ...p1 };
    const r0 = Math.hypot(A.x, A.z), az0 = Math.atan2(A.x, A.z), r1 = Math.hypot(B.x, B.z), az1 = Math.atan2(B.x, B.z), near = r0 < 0.4 || r1 < 0.4 ? 0 : wrap(az1 - az0); this.a = [az0, r0, A.y]; this.r1 = r1; this.h1 = B.y;
    [this.yaw0, this.pitch0] = off(from, p0); const [y1, q1] = off(to, p1), face = (x: Shot) => { const d = x.look.clone().sub(x.at); return Math.atan2(d.x, -d.z); }, yaw = wrap(face(to) - face(from));
    if (o.via?.length) this.via = new T.CatmullRomCurve3([from.at.clone(), ...o.via.map((q) => new T.Vector3(...q)), to.at.clone()], false, "centripetal");
    let best = 1e9, turn = near, lift = 0, close = 1; const long = near > 0 ? near - TAU : near + TAU, est = Math.max(o.least ?? 0, 1.6);
    if (!this.via) for (const tu of r0 < 0.4 || r1 < 0.4 ? [near] : [near, long]) for (const li of [0, 0.7, 1.5, 2.6, 4, 6]) for (const cl of [1, 2.4, 0.5]) { this.close = cl; let bad = 0; for (let i = 1; i < 22; i++) { const e = i / 22, at = this.place(e, tu, li, W), b = ball(e * est); if (!sight.open(at, 0.12)) bad += 5; else if (!sight.clear(at, b, o.but)) bad += 1.4; } const cost = bad + Math.abs(tu) * 1.1 + li * 0.35 + Math.abs(cl - 1) * 0.3; if (cost < best) { best = cost; turn = tu; lift = li; close = cl; } }
    this.turn = turn; this.lift = lift; this.close = close;
    const walk = Math.hypot(to.at.x - from.at.x, to.at.y - from.at.y, to.at.z - from.at.z) + Math.abs(turn) * (r0 + r1) * 0.35, want = Math.max(0.75, Math.abs(near ? turn - (y1 - this.yaw0) : yaw) / 0.8, Math.abs(turn) / 0.85, Math.abs(q1 - this.pitch0) / 0.8, 0.42 * Math.sqrt(walk)); this.secs = Math.max(o.least ?? 0, Math.min(o.most ?? 9, want));
  }
  private place(e: number, turn: number, lift: number, out: T.Vector3): T.Vector3 {
    const [az0, r0, h0] = this.a, az = az0 + turn * e, bow = Math.sin(Math.PI * e), r = mix(r0, this.r1, 1 - (1 - e) ** this.close) + bow * (Math.abs(turn) > 0.6 ? Math.max(0, 1.7 - Math.min(r0, this.r1)) * 0.6 : 0), x = mix(this.p0.x, this.p1.x, e), y = mix(this.p0.y, this.p1.y, e), z = mix(this.p0.z, this.p1.z, e);
    return out.set(x + Math.sin(az) * r, y + mix(h0, this.h1, e) + bow * lift, z + Math.cos(az) * r);
  }
  private pace = 1;
  /** A finger is down: be there soon. */
  rush() { this.pace = Math.max(1, (this.secs - this.t) / 0.3); }
  get done() { return this.t >= this.secs; }
  /** How far along, 0..1. */
  get k() { return Math.min(1, this.t / this.secs); }
  /** `to`: where it is going, now (it may ride on something). `ball`: where the ball is, now. */
  step(dt: number, to: Shot, ball: V): Shot {
    this.t += dt * this.pace; const e = smooth(this.k); if (e >= 1) return to; const at = this.via ? this.via.getPoint(e) : this.place(e, this.turn, this.lift, new T.Vector3()), end = this.via ? this.via.points[this.via.points.length - 1] : this.place(1, this.turn, this.lift, new T.Vector3()); at.addScaledVector(W.copy(to.at).sub(end), e);
    const [y1, q1] = off(to, ball), q = W.copy(ball as T.Vector3).sub(at), yaw = Math.atan2(q.x, -q.z) + this.yaw0 + wrap(y1 - this.yaw0) * e, pitch = Math.atan2(q.y, Math.hypot(q.x, q.z)) + mix(this.pitch0, q1, e), c = Math.cos(pitch), far = Math.max(2, q.length()); // always so far off the ball, whichever way round it is walking
    return this.calm(inShot({ at, look: new T.Vector3(at.x + Math.sin(yaw) * c * far, at.y + Math.sin(pitch) * far, at.z - Math.cos(yaw) * c * far), fov: mix(this.from.fov, to.fov, e), sharp: ALL_SHARP }, ball, 0.7, -0.93, 0.74), ball, dt, e);
  }
  private head: [number, number] | null = null;
  /** A ball that bounces about must not shake the camera: its head turns after it a little late, and is exact again by the end. */
  private calm(s: Shot, ball: V, dt: number, e: number): Shot {
    const d = W.copy(s.look).sub(s.at), far = d.length(), y = Math.atan2(d.x, -d.z), p = Math.asin(d.y / far), f = this.from, g = f.look.clone().sub(f.at), h = (this.head ??= [Math.atan2(g.x, -g.z), Math.asin(g.y / g.length())]), k0 = 1 - Math.exp(-dt / 0.16), k = k0 + (1 - k0) * e ** 6; h[0] += wrap(y - h[0]) * k; h[1] += (p - h[1]) * k;
    const c = Math.cos(h[1]); const out = inShot({ ...s, look: new T.Vector3(s.at.x + Math.sin(h[0]) * c * far, s.at.y + Math.sin(h[1]) * far, s.at.z - Math.cos(h[0]) * c * far) }, ball, 0.93, -0.96, 0.93); if (e < 1) { const o = W.copy(out.look).sub(out.at); h[0] = Math.atan2(o.x, -o.z); h[1] = Math.asin(o.y / o.length()); } return out;
  }
}

// ---------------------------------------------------------------- focus
/** What a level needs you to see: every toy, every target of every kick, and the still things its stars ask for. */
export class Needs {
  private still: V[] = [];
  constructor(level: Level, private toys: ToyBody[], more: V[] = []) {
    this.still.push(...more); for (const s of level.stars) for (const n of s.need) if ("star" in n) this.still.push({ x: n.star[0], y: n.star[1], z: n.star[2] }); const all = [level, ...(level.then ?? [])]; for (const n of all) { this.still.push({ x: n.ball[0], y: n.ball[1], z: n.ball[2] }); if (n.aim) this.still.push({ x: n.aim[0], y: n.aim[1], z: n.aim[2] }); }
    const names = new Set((level.trick ?? level.stars).flatMap((s) => s.need.flatMap((n) => ("off" in n ? [n.off] : "not" in n ? n.not : "does" in n ? [n.does] : [])))), m = toys.find((t) => t.id === level.target)?.mouth()?.p ?? { x: level.ball[0], y: 0, z: level.ball[2] };
    for (const id of Array.from(names)) { let near: V | null = null, d = 1e9; for (const c of SETS[level.set]!.parts()) if (c.toy === id && c.br < 6) { const q = { x: c.f.p.x + c.bc.x, y: c.f.p.y + c.bc.y, z: c.f.p.z + c.bc.z }, e = Math.hypot(q.x - m.x, q.y - m.y, q.z - m.z); if (e < d) { d = e; near = q; } } if (near && d < 14) this.still.push(near); }
  }
  set(toys: ToyBody[]) { this.toys = toys; }
  /** Every spot that has to be sharp now. */
  all(ball: V): V[] { const out = [ball, ...this.still]; for (const t of this.toys) { const m = t.mouth(); if (m) out.push(m.p); if (t.parts.length) out.push(t.parts[0].f.p, t.parts[t.parts.length - 1].f.p); } return out; }
}
/** Sharp from your nose to a good way past the furthest thing that matters; only what is far behind that goes gently soft. */
export function focus(eye: V, needs: V[]): [number, number, number] { let far = 0; for (const p of needs) far = Math.max(far, Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z)); const to = Math.max(14, far * 1.15 + 4); return [0.01, to, to + Math.max(60, to * 2.5)]; }
/** How soft a spot is drawn, 0..1: the same sum as `blurOf` in scene/glsl.ts. */
export const softAt = ([, y, z]: readonly number[], eye: V, p: V) => { const k = Math.min(1, Math.max(0, (Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) - y) / (z - y))); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- one kick after another
/** A kick that has been worked out: where the ball is at every moment, and what came of it. */
export interface Kicked { at(t: number): V; readonly over: boolean; readonly inAt: number; readonly end: number; readonly closest: number; readonly near: boolean }
export interface Follow { play: number; f: Kicked; /** how far the ball's seat has been carried */ carry: V; rides: boolean; mouth: V | null; /** there is another kick after this one */ rolls: boolean; won: boolean; prize?: { p: V; k: number } }
export class Rig {
  readonly lean = new Lean(); trip: Trip | null = null; needs: Needs | null = null; last: Shot | null = null;
  lay(l: Level, sim: Sim, more: V[] = []) { this.trip = null; this.next = null; this.drone = l.chase && { ...l.chase, k: 0, yaw: 0, at: new T.Vector3(), look: new T.Vector3(), still: false }; this.up = this.upTo = 0; this.eyes = new Sight(l, sim.toys); this.but = [l.target, ...(l.on ? [l.on] : [])]; this.lean.set(baseShot(l)); this.needs = new Needs(l, sim.toys, more); this.last = this.lean.update(0, {}); return this.last; }
  /** Standing still, or on the way here. `seat`: how far the ball's seat has ridden. */
  aiming(dt: number, pull: number | undefined, seat: V, ball: V): Shot { const to = carried(this.lean.update(dt, { pull, home: true }), seat); return (this.last = this.walk(dt, to, ball)); }
  private walk(dt: number, to: Shot, ball: V): Shot { if (!this.trip) return to; const s = this.trip.step(dt, to, ball); if (this.trip.done) this.trip = null; return s; }
  /** From here on the camera goes with the ball, even if it was still on its way here (or had flown in over the world first). */
  kicked() { this.trip = null; this.next = null; if (this.drone) { this.drone.k = 0; this.drone.still = false; } }
  private drone: (NonNullable<Level["chase"]> & { k: number; yaw: number; at: T.Vector3; look: T.Vector3; still: boolean }) | undefined;
  /** Right behind the ball, all the way; then it hangs in the air and watches it drop in. */
  private chase(dt: number, b: V, m: V): Shot {
    const D = this.drone!, L = this.last!, x = m.x - b.x, z = m.z - b.z, far = Math.hypot(x, z); if (!D.k) { D.yaw = Math.atan2(x, -z); D.look.copy(L.look); } if (far < D.stop || (x * Math.sin(D.yaw) - z * Math.cos(D.yaw)) < 0) D.still = true; else D.yaw += wrap(Math.atan2(x, -z) - D.yaw) * (1 - Math.exp(-dt / 0.4)); D.k += dt;
    if (!D.still) { const to = W.set(b.x - Math.sin(D.yaw) * D.back, b.y + D.up, b.z + Math.cos(D.yaw) * D.back); if (D.k <= dt) D.at.copy(L.at); D.at.lerp(to, 1 - Math.exp(-dt / (0.34 - 0.27 * smooth(D.k / 1.1)))); }
    const e = D.still ? 0.5 : 0.62, want = new T.Vector3(mix(b.x, m.x, e), mix(b.y, m.y, e), mix(b.z, m.z, e)); D.look.lerp(want, 1 - Math.exp(-dt / 0.22)); return inShot({ at: D.at.clone(), look: D.look.clone(), fov: L.fov + (D.fov - L.fov) * (1 - Math.exp(-dt / 0.5)), sharp: ALL_SHARP }, b, 0.6, -0.6, 0.5);
  }
  /** The ball is on its way. */
  following(dt: number, o: Follow): Shot {
    const { f, play, carry: c } = o, less = (p: V) => ({ x: p.x - c.x, y: p.y - c.y, z: p.z - c.z }), b = f.at(play);
    if (this.drone && o.mouth) return (this.last = this.chase(dt, b, o.mouth));
    if (this.next) return (this.last = this.trip ? this.walk(dt, this.next, b) : inShot(this.next, b, 0.9, -0.95, 0.9));
    const near = o.rolls ? 0 : f.over && (f.inAt >= 0 || f.near) ? Math.min(1, Math.max(0, (play - ((f.inAt >= 0 ? f.inAt : f.closest) - 0.55)) / 0.4)) : 0;
    const s = carried(this.lean.update(dt, { ball: o.won ? undefined : less(b), near, spot: o.mouth ? less(o.mouth) : undefined, off: o.rides ? c : undefined, prize: o.prize && { p: less(o.prize.p), k: o.prize.k } }), c);
    const h = this.crane(dt, s, f, play, o.won); s.at.y += h; s.look.y += h * 0.35; this.last = this.hold(dt, s, o.won || (o.prize?.k ?? 0) > 0.3 ? null : f.at(Math.min(f.end || play, play + 0.05))); return this.last;
  }
  private eyes: Sight | null = null; private but: string[] = []; private up = 0; private upTo = 0; private look_ = 0;
  /** Something is about to get between you and the ball: rise until you can see over it. */
  private crane(dt: number, s: Shot, f: Kicked, play: number, won: boolean): number {
    this.look_ -= dt; if (this.eyes && this.look_ <= 0 && !won) { this.look_ = 0.1; if (f.inAt < 0 || play < f.inAt) { const p = f.at(play + 0.2), q = f.at(play), A = new T.Vector3(); let h = 0; for (const x of [0, 0.35, 0.7, 1.1, 1.6, 2.2, 3]) { A.copy(s.at); A.y += x; if (x && !this.eyes.open(A, 0.1)) { h = this.upTo; break; } h = x; if (this.eyes.clear(A, p, this.but) && this.eyes.clear(A, q, this.but)) break; if (x === 3) h = this.upTo; } this.upTo = h > this.upTo ? h : Math.max(h, this.upTo - 0.12); } }
    this.up += (this.upTo - this.up) * (1 - Math.exp(-dt / (this.upTo > this.up ? 0.16 : 0.5))); return this.up;
  }
  private yaw = 0; private pitch = 0;
  /** The ball never leaves the picture. The turn that needs comes and goes gently, so it is felt as following, not as a jerk. */
  private hold(dt: number, s: Shot, p: V | null): Shot {
    const d = s.look.clone().sub(s.at), far = d.length(), y0 = Math.atan2(d.x, -d.z), p0 = Math.asin(d.y / far); let wy = 0, wp = 0; if (p) { const h = inShot(s, p), e = h.look.clone().sub(h.at).normalize(); wy = wrap(Math.atan2(e.x, -e.z) - y0); wp = Math.asin(e.y) - p0; }
    const go = (is: number, to: number) => (Math.abs(to) > Math.abs(is) && to * is >= 0 ? to : is + (to - is) * (1 - Math.exp(-dt / 0.3))); this.yaw = go(this.yaw, wy); this.pitch = go(this.pitch, wp); if (Math.abs(this.yaw) + Math.abs(this.pitch) < 1e-4) return s; const Y = y0 + this.yaw, P = p0 + this.pitch, c = Math.cos(P); return { ...s, look: new T.Vector3(s.at.x + Math.sin(Y) * c * far, s.at.y + Math.sin(P) * far, s.at.z - Math.cos(Y) * c * far) };
  }
  private next: Shot | null = null;
  /** It is in and there is another kick: set off for it now, while the ball is still rolling to where it will stop. `left`: seconds until it does. */
  onward(to: Level, sim: Sim, o: { ball: (t: number) => V; rest: V; left: number; via?: P3[]; most?: number }) { this.next = shotOf(to); this.trip = new Trip(this.last!, this.next, o.ball, new Sight(to, sim.toys), { least: o.left, via: o.via, rest: o.rest, but: to.on ? [to.on] : [], most: o.most }); this.yaw = this.pitch = 0; }
  /** The ball has stopped: this kick is the one now. The walk goes on if it is not there yet. */
  arrive(l: Level, sim: Sim, more: V[] = []) { this.drone = l.chase && { ...l.chase, k: 0, yaw: 0, at: new T.Vector3(), look: new T.Vector3(), still: false }; const there = !!this.next; this.next = null; this.up = this.upTo = 0; this.eyes = new Sight(l, sim.toys); this.but = [l.target, ...(l.on ? [l.on] : [])]; this.lean.set(baseShot(l)); this.lean.update(0, {}); this.yaw = this.pitch = 0; this.needs = new Needs(l, sim.toys, more); return there; }
  focus(s: Shot, ball: V): Shot { return this.needs ? { ...s, sharp: focus(s.at, this.needs.all(ball)) } : s; }
}
/** The ball is carried to its next spot while the camera walks: from here, to there. */
export const carriedBall = (from: V, to: V, secs = 1.6) => { const a = { ...from }, b = { ...to }; return (t: number): V => { const e = smooth(Math.min(1, t / secs)); return { x: mix(a.x, b.x, e), y: mix(a.y, b.y, e), z: mix(a.z, b.z, e) }; }; };
const shotOf = (l: Level): Shot => { const { at, look, fov } = baseShot(l); return { at, look, fov, sharp: ALL_SHARP }; };
export function carried(s: Shot, d: V): Shot { if (d.x || d.y || d.z) { s.at.add(d as T.Vector3); s.look.add(d as T.Vector3); } return s; }
