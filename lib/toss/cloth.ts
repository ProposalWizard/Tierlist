/**
 * Cloth that a ball can really hit: a sheet of small weights held by threads. The ball pushes
 * the weights, the weights take the push out of the ball, so washing soaks up speed and a net
 * bulges without a line of special-case code. Used for the washing and the goal's net.
 */
import { BALL_R } from "../star/play3d/constants";
import type { V3 } from "./vec";
import type { Ball } from "./sim";

export interface ClothSpec {
  /** Weights across and down. */
  nx: number; ny: number;
  /** Where weight (i, j) starts. */
  at: (i: number, j: number) => V3;
  /** Held fast? */
  pin: (i: number, j: number) => boolean;
  /** Is there cloth here? (a shirt is not a rectangle) */
  has?: (i: number, j: number) => boolean;
  /** All of it, weighed in footballs. */
  mass: number;
  /** How much of its own motion it keeps in a second. */
  keep: number;
  /** Thread slack: 1 = as laid out. */
  slack?: number;
  rounds: number;
}

export class Cloth {
  readonly nx: number; readonly ny: number;
  readonly x: Float64Array; private o: Float64Array; private fixed: Uint8Array; readonly live: Uint8Array;
  private link: Int32Array; private rest: Float64Array;
  private m: number; private keep: number; private rounds: number;
  /** A round bound for a quick skip, and the one it hung in at the start. */
  private c: V3 = { x: 0, y: 0, z: 0 }; private R = 0; private c0: V3; private R0: number;

  constructor(s: ClothSpec) {
    const n = s.nx * s.ny; this.nx = s.nx; this.ny = s.ny; this.keep = s.keep; this.rounds = s.rounds;
    this.x = new Float64Array(n * 3); this.o = new Float64Array(n * 3); this.fixed = new Uint8Array(n); this.live = new Uint8Array(n);
    let count = 0;
    for (let j = 0; j < s.ny; j++) for (let i = 0; i < s.nx; i++) {
      const k = j * s.nx + i, p = s.at(i, j);
      this.x[k * 3] = p.x; this.x[k * 3 + 1] = p.y; this.x[k * 3 + 2] = p.z;
      this.live[k] = !s.has || s.has(i, j) ? 1 : 0; this.fixed[k] = this.live[k] && s.pin(i, j) ? 1 : 0; count += this.live[k];
    }
    this.o.set(this.x); this.m = s.mass / Math.max(1, count);
    const L: number[] = [], D: number[] = [], sl = s.slack ?? 1;
    const tie = (a: number, b: number) => {
      if (!this.live[a] || !this.live[b]) return;
      L.push(a, b); D.push(sl * Math.hypot(this.x[a * 3] - this.x[b * 3], this.x[a * 3 + 1] - this.x[b * 3 + 1], this.x[a * 3 + 2] - this.x[b * 3 + 2]));
    };
    for (let j = 0; j < s.ny; j++) for (let i = 0; i < s.nx; i++) {
      const k = j * s.nx + i;
      if (j + 1 < s.ny) tie(k, k + s.nx);
      if (i + 1 < s.nx) tie(k, k + 1);
      if (i + 1 < s.nx && j + 1 < s.ny) { tie(k, k + s.nx + 1); tie(k + 1, k + s.nx); }
    }
    this.link = Int32Array.from(L); this.rest = Float64Array.from(D);
    this.bound(); this.c0 = { ...this.c }; this.R0 = this.R;
  }

  private bound() {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9; const X = this.x;
    for (let k = 0; k < this.live.length; k++) if (this.live[k]) { const x = X[k * 3], y = X[k * 3 + 1], z = X[k * 3 + 2]; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; if (z < e) e = z; if (z > f) f = z; }
    this.c = { x: (a + b) / 2, y: (c + d) / 2, z: (e + f) / 2 }; this.R = Math.hypot(b - a, d - c, f - e) / 2;
  }

  /** Is the ball within `far` metres of any of it? (`home`: of where it first hung) */
  nearTo(p: V3, far: number, home = false) { const c = home ? this.c0 : this.c, dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, R = (home ? this.R0 : this.R) + far; return dx * dx + dy * dy + dz * dz < R * R; }

  /** One step. `wind` is a push in m/s² at a point; returns how fast the ball first met it (0 = it did not). */
  step(dt: number, g: number, wind: ((x: number, y: number, z: number) => V3) | null, ball: Ball | null): number {
    const X = this.x, O = this.o, n = this.live.length, keep = Math.pow(this.keep, dt), d2 = dt * dt;
    for (let k = 0; k < n; k++) {
      if (!this.live[k] || this.fixed[k]) continue;
      const a = k * 3; let fx = 0, fy = -g, fz = 0;
      if (wind) { const w = wind(X[a], X[a + 1], X[a + 2]); fx += w.x; fy += w.y; fz += w.z; }
      const vx = (X[a] - O[a]) * keep, vy = (X[a + 1] - O[a + 1]) * keep, vz = (X[a + 2] - O[a + 2]) * keep;
      O[a] = X[a]; O[a + 1] = X[a + 1]; O[a + 2] = X[a + 2];
      X[a] += vx + fx * d2; X[a + 1] += vy + fy * d2; X[a + 2] += vz + fz * d2;
    }
    let met = 0;
    const R = BALL_R + 0.012;
    let near = false;
    if (ball) near = this.nearTo(ball.p, R + 0.3);
    const L = this.link, D = this.rest, m = L.length / 2;
    for (let r = 0; r < this.rounds; r++) {
      for (let q = 0; q < m; q++) {
        const a = L[q * 2], b = L[q * 2 + 1], fa = this.fixed[a], fb = this.fixed[b]; if (fa && fb) continue;
        const i = a * 3, j = b * 3, dx = X[j] - X[i], dy = X[j + 1] - X[i + 1], dz = X[j + 2] - X[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
        const k = (d - D[q]) / d; if (k < 0 && k > -0.4) { /* threads only pull hard; they push back softly */ const s = k * 0.12; const wa = fa ? 0 : fb ? 1 : 0.5, wb = fb ? 0 : fa ? 1 : 0.5; X[i] += dx * s * wa; X[i + 1] += dy * s * wa; X[i + 2] += dz * s * wa; X[j] -= dx * s * wb; X[j + 1] -= dy * s * wb; X[j + 2] -= dz * s * wb; continue; }
        const wa = fa ? 0 : fb ? 1 : 0.5, wb = fb ? 0 : fa ? 1 : 0.5;
        X[i] += dx * k * wa; X[i + 1] += dy * k * wa; X[i + 2] += dz * k * wa; X[j] -= dx * k * wb; X[j + 1] -= dy * k * wb; X[j + 2] -= dz * k * wb;
      }
      if (near && ball) {
        const { p, v } = ball;
        for (let k = 0; k < n; k++) {
          if (!this.live[k]) continue;
          const a = k * 3, dx = X[a] - p.x, dy = X[a + 1] - p.y, dz = X[a + 2] - p.z, q = dx * dx + dy * dy + dz * dz;
          if (q >= R * R) continue;
          const d = Math.sqrt(q) || 1e-6, ux = dx / d, uy = dy / d, uz = dz / d, pen = R - d;
          const into = v.x * ux + v.y * uy + v.z * uz; if (into > met) met = into;
          if (this.fixed[k]) { p.x -= ux * pen; p.y -= uy * pen; p.z -= uz * pen; if (into > 0) { v.x -= ux * into; v.y -= uy * into; v.z -= uz * into; } continue; }
          X[a] += ux * pen; X[a + 1] += uy * pen; X[a + 2] += uz * pen;
          // the push this weight took comes out of the ball
          const j = Math.min((this.m * pen) / dt, Math.max(0, into) * 0.5);
          v.x -= ux * j; v.y -= uy * j; v.z -= uz * j;
        }
      }
    }
    if (met > 0 && ball) { const s = Math.pow(0.25, dt); ball.w.x *= s; ball.w.y *= s; ball.w.z *= s; }
    if (near) this.bound();
    return met;
  }
}
