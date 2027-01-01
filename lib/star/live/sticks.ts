/**
 * LIVE MATCH: TWO STICKS, TWO FEET (from Leo's dribbling). Hold L2 and the left
 * stick is your left foot, the right stick your right. This reads what the sticks
 * do and says what each foot did: a touch this way this hard, a roll round the
 * ball, a planted foot, or one of the five moves. It only reads; the match
 * (sim.ts) decides what comes of it.
 *
 * "Up" here is the way your man faces, held still while your thumbs are busy.
 *
 * Swipes is the simple version, for a phone, a mouse and the arrow keys: one
 * flick is a touch, and two quick ones are the moves.
 */
import { angDiff, clamp } from "./base";
import type { Trick } from "./feet";

export interface FeetOut { touch(foot: number, right: number, up: number, v: number): void; trick(k: Trick, dir: number, foot: number): void; take(): void }
type V2 = [number, number];
const IDLE = 0, FLICK = 1, HELD = 2, PLANT = 3, ROLL = 4, Q = Math.PI / 2;
interface Foot { ph: number; a: number; a0: number; last: number; sweep: number; t: number; t0: number; rise: number; up: boolean; done: boolean; was: number }
const foot = (): Foot => ({ ph: IDLE, a: 0, a0: 0, last: 0, sweep: 0, t: 0, t0: 0, rise: 0, up: false, done: false, was: 0 });
/** A light thumb on the stick is nothing; the rest is stretched to fill 0..1. */
export const easy = (x: number, y: number): V2 => { const m = Math.hypot(x, y); if (m < 0.12) return [0, 0]; const k = Math.min(1, (m - 0.12) / 0.84) / m; return [x * k, y * k]; };
/** How hard a flick that took this long (s) hits it. */
export const flickPower = (rise: number) => clamp(4.9 - 26 * rise, 1.8, 4.6);

export class Sticks {
  private t = 0; private g = [foot(), foot()]; private down = -9; private lf = { on: false, i: 0, x: 0, y: 0, t: -9 }; private push = { on: false, i: 0, until: 0 };
  /** Nothing is being pushed, and nothing has been for a moment. */ get resting() { return this.g.every((g) => g.ph === IDLE) && this.t - this.lf.t > 0.4 && this.quiet > 0.12; } private quiet = 9;
  /** For the picture: which foot is rolling round the ball or planted past it, and where round. */
  show(): { i: number; plant: boolean; a: number } | null { for (const i of [0, 1]) if (this.g[i].ph === ROLL || this.g[i].ph === PLANT) return { i, plant: this.g[i].ph === PLANT, a: this.g[i].a }; return null; }
  clear() { this.g = [foot(), foot()]; this.lf.on = false; this.down = -9; this.push.on = false; this.quiet = 9; }
  /** Both sticks as (right, up), -1..1, after `easy`. */
  step(dt: number, L: V2, R: V2, out: FeetOut) {
    this.t += dt; const st = [L, R]; this.quiet = Math.hypot(...L) > 0.25 || Math.hypot(...R) > 0.25 ? 0 : this.quiet + dt; if (this.push.on && this.t > this.push.until) this.push.on = false;
    // both back, then both forward: over his head
    if (L[1] < -0.55 && R[1] < -0.55) { this.down = this.t; for (const g of this.g) { g.ph = HELD; g.a0 = -Q; } }
    if (L[1] > 0.5 && R[1] > 0.5 && this.t - this.down < 0.5) { this.down = -9; for (const g of this.g) { g.ph = HELD; g.a0 = Q; } out.trick("rainbow", 1, 1); return; }
    for (const i of [0, 1]) this.read(i, st, dt, out); for (const i of [0, 1]) this.g[i].was = Math.hypot(...st[i]);
  }
  private read(i: number, st: V2[], dt: number, out: FeetOut) {
    const g = this.g[i], [x, y] = st[i], m = Math.hypot(x, y), a = Math.atan2(y, x), top = a > 1 && a < 2.14, flick = (ang: number, rise: number) => this.flick(i, ang, rise, st, out); g.t += dt;
    if (g.ph === IDLE) {
      if (m <= 0.25) { g.t0 = 0; return; }
      // the screen only looks sixty times a second: work out when it really went past
      const cross = (at: number) => this.t - dt * clamp((m - at) / Math.max(1e-6, m - g.was), 0, 1); if (!g.t0) g.t0 = cross(0.25);
      if (m > 0.6) Object.assign(g, { ph: FLICK, sweep: 0, t: 0, last: a, a, a0: a, rise: Math.max(0, cross(0.6) - g.t0), up: top, done: false }); return;
    }
    const d = m > 0.38 ? angDiff(g.last, a) : 0;
    if (g.ph === FLICK) {
      if (Math.abs(d) > 1.6) { flick(g.a0, g.rise); Object.assign(g, { last: a, t: 0, sweep: 0, rise: 0, a, a0: a }); return; }
      if (m > 0.38) { g.last = a; g.a = a; g.sweep += d; }
      if (Math.abs(g.sweep) > 0.5 && m > 0.5) { g.ph = ROLL; g.t = 0; return; }
      if (m < 0.38) { g.ph = IDLE; g.t0 = 0; flick(g.a0, g.rise); return; } // let go: that was a kick
      if (Math.sin(g.a0) > 0.78) { if (g.t > 0.15) g.ph = PLANT; return; } // held up: the foot goes past the ball
      if (g.t > (Math.sin(g.a0) < -0.78 ? 0.13 : Math.cos(g.a0) * (i ? -1 : 1) > 0.5 ? 0.09 : 0.06)) { g.ph = HELD; flick(g.a0, g.rise); }
    } else if (g.ph === HELD) {
      const w = angDiff(g.a0, a);
      if (this.push.on && this.push.i === i && m > 0.5 && Math.abs(w) > 0.4 && Math.abs(w) < 1.5 && Math.abs(d) < 1.2) { this.push.on = false; this.lf.on = false; out.take(); Object.assign(g, { ph: ROLL, t: 0.1, done: false, sweep: w, a, last: a, up: top }); return; }
      g.last = a; if (m < 0.35) { g.ph = IDLE; g.t0 = 0; } else if (m > 0.55 && Math.abs(w) > 1.7) { g.a0 = a; flick(a, g.rise); }
    } else if (g.ph === PLANT) {
      if (m < 0.4) { g.ph = IDLE; g.t0 = 0; } else { const w = angDiff(g.a0, a); g.a = a; if (Math.abs(w) > 0.6) Object.assign(g, { last: a, t: 0, sweep: w, ph: ROLL }); }
    } else {
      if (m < 0.35 || Math.abs(d) > 1.6) { g.ph = IDLE; g.t0 = 0; if (!g.done && Math.abs(g.sweep) < 1.25) flick(g.a0 + g.sweep / 2, g.rise); return; } // half way round: a touch after all
      g.last = a; g.a = a; g.sweep += d; if (top) g.up = true;
      if (!g.done && Math.abs(g.sweep) > 1.9 && g.up) { g.done = true; out.trick("stepover", i ? 1 : -1, i); }
      if (Math.abs(g.sweep) > 5.6) { g.sweep = 0; g.up = false; g.done = false; g.t = 0; }
    }
  }
  private flick(i: number, a: number, rise: number, st: V2[], out: FeetOut) {
    const x = Math.cos(a), y = Math.sin(a), l = { ...this.lf }, o = st[1 - i], into = i ? -1 : 1, t = this.t; this.lf = { on: true, i, x, y, t }; if (y > 0.4 && t - this.down < 0.5) return;
    if (x * into > 0.55 && o[1] > 0.55 && Math.abs(o[0]) < 0.65) { this.g[1 - i].ph = HELD; this.g[1 - i].a0 = Q; out.trick("chop", Math.sign(x), i); return; }
    if (l.on && l.i === i && t - l.t < 0.32 && x * l.x < -0.3) { this.lf.on = false; out.trick("elastico", Math.sign(x), i); return; }
    if (l.on && l.i !== i && t - l.t < 0.36 && l.x * (l.i ? -1 : 1) > 0.55 && y > -0.5) { this.lf.on = false; out.trick("croqueta", Math.sign(l.x), i); return; }
    this.push = { on: true, i, until: t + 0.13 }; out.touch(i, x, y, flickPower(rise));
  }
}

/** One thumb, one finger, one mouse or the arrow keys. Ways are (right, up) of the way he faces. */
export class Swipes {
  private l = { t: -9, a: 0, used: true }; private n = 0;
  /** `t`: seconds on any clock. `v`: how hard. */
  flick(t: number, right: number, up: number, v: number, out: FeetOut) {
    const a = Math.atan2(right, up), side = Math.sin(a), l = this.l, near = !l.used && t - l.t < 0.36, turned = Math.abs(angDiff(l.a, a)), foot = side >= 0 ? 1 : 0, dir = side >= 0 ? 1 : -1, was = Math.sin(l.a);
    const trick = (k: Trick, d: number, f: number) => { this.l = { t, a, used: true }; out.trick(k, d, f); };
    if (near && Math.cos(l.a) < -0.7 && up > 0.6 * Math.hypot(right, up)) return trick("rainbow", 1, 1);
    if (near && turned > 2.2 && Math.abs(side) > 0.5) return trick("elastico", dir, was >= 0 ? 1 : 0);
    if (near && turned < 0.7 && Math.abs(side) > 0.6) return trick("croqueta", dir, 1 - foot);
    if (Math.abs(a) > 1.95 && Math.abs(a) < 2.72) return trick("chop", dir, 1 - foot); // back and across
    this.l = { t, a, used: false }; this.n++; out.touch(foot, right, up, v);
  }
  /** Just done one: the way he faces should hold for the next. */
  busy(t: number) { return t - this.l.t < 0.4; }
}
