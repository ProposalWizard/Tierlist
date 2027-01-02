/**
 * MIND THE WINDOW: THE BALL.
 *
 * Own physics, no three.js, no DOM: a fixed step, so the same kick always gives the same
 * flight. Ball size, gravity, grass and the step itself come from the one shared file every
 * fully 3D game uses (lib/star/play3d/constants.ts: RUL-3D-001, RUL-3D-008).
 *
 * The world is a list of colliders (shapes.ts) and toys (toys.ts) that move on a clock which
 * starts again at every retry. Everything that happens is told as an event; the stars
 * (stars.ts), the sounds and the camera only ever read events and positions.
 */
import { AIR_DRAG, BALL_R, CURL_K, G, MIN_BOUNCE_VZ, STEP } from "../star/play3d/constants";
import { SURF } from "./surfaces";
import { type Collider, hit, pointVel, touch } from "./shapes";
import { buildToys, type ToyBody } from "./toys";
import { SETS, type SetRules } from "./sets";
import type { Ev, Kick, Level } from "./types";
import { type V3, clamp, copy, cross, DEG, dot, lerp, v3 } from "./vec";

export { BALL_R, STEP };
/** Sub-steps in one step: at 20 m/s the ball moves 4 cm between checks, a third of its radius. */
const SUB = 4;
const H = STEP / SUB;
/** Spin that the shared CURL_K was tuned for, in radians a second. */
const SPIN_UNIT = 60;
const MAGNUS = CURL_K / SPIN_UNIT;
/** A hollow ball: how much of the slide a full grip takes out. */
const HOLLOW = 0.4;
/** The most sideways spin and the most over/under spin the little ball can give. */
export const SIDE_SPIN = 88, OVER_SPIN = 58;
/** A flight never lasts longer than this. */
export const MAX_T = 11;

export interface Ball { p: V3; v: V3; w: V3 }
/** How hard the world pulls (1 = Earth, 0.18 = the Moon) and how thick its air is. */
const pull = (l: Level) => SETS[l.set]?.gravity ?? 1, airOf = (l: Level) => SETS[l.set]?.air ?? 1;
const SLOPE = { h: 0, x: 0, z: 0 };

/** The way the camera faces, flat on the ground. */
export function forward(l: Level): { f: V3; r: V3 } {
  const x = l.cam.look[0] - l.cam.at[0], z = l.cam.look[2] - l.cam.at[2], a = Math.atan2(x, -z);
  const f = v3(Math.sin(a), 0, -Math.cos(a));
  return { f, r: v3(Math.cos(a), 0, Math.sin(a)) };
}

/** The kick's own numbers: how fast, which way, how much spin. */
export function strike(l: Level, k: Kick): { v: V3; w: V3 } {
  const p = clamp(k.power, 0, 1), sy = clamp(k.sy, -1, 1), sx = clamp(k.sx, -1, 1);
  const reach = lerp(l.reach[0], l.reach[1], p), base = lerp(l.loft[0], l.loft[1], p) * DEG;
  const speed = Math.sqrt((reach * (G * pull(l))) / Math.sin(2 * base));
  // under the ball: up and back-spin; over it: low and dipping
  const loft = base - sy * 13 * DEG;
  const { f, r } = forward(l), c = Math.cos(k.yaw), s = Math.sin(k.yaw);
  const d = v3(f.x * c + r.x * s, 0, f.z * c + r.z * s), side = v3(-d.z, 0, d.x); // side = to the right of the way it goes
  const flat = speed * Math.cos(loft);
  return {
    v: v3(d.x * flat, speed * Math.sin(loft), d.z * flat),
    // right side of the ball bends it left (w up); over the top rolls it forward (about its own right-hand side, negative)
    w: v3(-side.x * sy * OVER_SPIN, sx * SIDE_SPIN, -side.z * sy * OVER_SPIN),
  };
}

/** One slice of free flight. Shared by the game and the aim dots, so the dots never lie. */
export function fly(b: Ball, dt: number, gk = 1, air = 1) {
  const { v, w, p } = b, M = MAGNUS * air, D = AIR_DRAG * air, g = G * gk;
  const ax = M * (w.y * v.z - w.z * v.y), ay = M * (w.z * v.x - w.x * v.z), az = M * (w.x * v.y - w.y * v.x);
  v.x += (ax - D * v.x) * dt; v.y += (ay - g) * dt; v.z += (az - D * v.z) * dt;
  p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
}

const GRIDS = new WeakMap<Collider[], Map<number, Collider[]>>();
export type Phase = "ready" | "fly" | "in" | "over";

export class Sim {
  readonly level: Level;
  t = 0;
  /** Seconds since the kick (0 before it). */
  air = 0;
  phase: Phase = "ready";
  ball: Ball;
  events: Ev[] = [];
  toys: ToyBody[];
  parts: Collider[];
  private ground: SetRules["ground"];
  /** How hard this world pulls, against Earth, and how thick its air is. */
  readonly gk: number; private air_: number;
  /** The ball sits on something that moves, until it is kicked. */
  readonly ride: ToyBody | null;
  private seat = v3();
  /** The still set, found by a coarse grid. */
  private still: Collider[];
  private grid: Map<number, Collider[]>;
  private target: ToyBody | null;
  private last = new Map<string, number>();
  private rest = 0;
  private inAt = -1;
  /** It was in, but then ran right out of the level: nowhere to take the next kick from. */
  lost = false;
  /** On the ground and rolling. */
  rolling = false;
  prev: V3;

  /** `quick`: nobody is watching, so cloth the ball is not near may wait (same result). */
  constructor(level: Level, readonly quick = false) {
    this.level = level;
    const b = level.ball;
    this.ball = { p: v3(b[0], b[1] + BALL_R, b[2]), v: v3(), w: v3() };
    this.prev = { ...this.ball.p };
    const set = SETS[level.set]; if (!set) throw new Error(`level ${level.id}: no world called ${level.set}`); this.still = set.parts(); this.ground = level.area ? { ...set.ground, ...level.area } : set.ground; this.gk = pull(level); this.air_ = airOf(level);
    this.toys = buildToys(level);
    this.parts = this.toys.flatMap((t) => t.parts);
    this.target = this.toys.find((t) => t.id === level.target) ?? null;
    if (!this.target) throw new Error(`level ${level.id}: no target called ${level.target}`);
    this.ride = level.on ? this.toys.find((t) => t.id === level.on) ?? null : null;
    if (level.on && !this.ride?.deck) throw new Error(`level ${level.id}: nothing to ride called ${level.on}`);
    if (this.ride) { const d = this.ride.deck!.p, p = this.ball.p; this.seat = v3(p.x - d.x, p.y - d.y, p.z - d.z); }
    const had = GRIDS.get(this.still); this.grid = had ?? new Map(); if (!had) GRIDS.set(this.still, this.grid); // a set never moves: its grid is made once
    if (!had) for (const c of this.still) {
      const m = c.f.m, cx = c.f.p.x + m[0] * c.bc.x + m[1] * c.bc.y + m[2] * c.bc.z, cz = c.f.p.z + m[6] * c.bc.x + m[7] * c.bc.y + m[8] * c.bc.z;
      let hx = c.br, hz = c.br;
      if (c.s.k === "box") { const h = c.s.h; hx = Math.abs(m[0]) * h.x + Math.abs(m[1]) * h.y + Math.abs(m[2]) * h.z; hz = Math.abs(m[6]) * h.x + Math.abs(m[7]) * h.y + Math.abs(m[8]) * h.z; }
      const x0 = Math.floor(cx - hx - BALL_R), x1 = Math.floor(cx + hx + BALL_R), z0 = Math.floor(cz - hz - BALL_R), z1 = Math.floor(cz + hz + BALL_R);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 512 + z; const l = this.grid.get(k); if (l) l.push(c); else this.grid.set(k, [c]); }
    }
  }

  tell(e: Ev) { this.events.push(e); for (const t of this.toys) t.hear?.(e, this); }
  /** How far the ball's spot has ridden since the clock started, and how fast it is going. */
  ridden(): { d: V3; v: V3 } { const p = this.ride?.deck; if (!p) return { d: v3(), v: v3() }; const b = this.level.ball; return { d: v3(p.p.x + this.seat.x - b[0], p.p.y + this.seat.y - b[1] - BALL_R, p.p.z + this.seat.z - b[2]), v: { ...p.v } }; }
  toy(id: string) { return this.toys.find((t) => t.id === id); }

  kick(k: Kick) {
    if (this.phase !== "ready") return;
    const s = strike(this.level, k);
    if (this.ride) { const v = this.ride.deck!.v; s.v.x += v.x; s.v.y += v.y; s.v.z += v.z; }
    this.ball.v = s.v; this.ball.w = s.w; this.phase = "fly"; this.air = 0;
  }

  /** One fixed step (1/120 s). */
  step() {
    for (let i = 0; i < SUB; i++) this.sub();
    this.t += STEP;
    if (this.phase === "ready") return;
    this.air += STEP;
    const b = this.ball, sp = Math.hypot(b.v.x, b.v.y, b.v.z);
    if (this.phase === "fly") {
      const T = this.target!;
      if (T.holds(b)) { this.phase = "in"; this.inAt = this.air; this.tell({ e: "in", t: this.air, toy: T.id }); }
      const f = this.ground;
      if (b.p.x < f.x0 || b.p.x > f.x1 || b.p.z < f.z0 || b.p.z > f.z1 || b.p.y < -(f.deep ?? 1)) { this.phase = "over"; this.tell({ e: "gone", t: this.air }); return; }
      this.rest = sp < 0.12 ? this.rest + STEP : 0;
      if (this.rest > 0.3 || this.air > (this.level.lasts ?? MAX_T)) this.phase = "over";
    } else if (this.phase === "in" && this.level.rolls) { // the next kick is from wherever it stops
      const f = this.ground, d = this.target!.deck?.v; if (!d && (b.p.x < f.x0 || b.p.x > f.x1 || b.p.z < f.z0 || b.p.z > f.z1 || b.p.y < -(f.deep ?? 1))) { this.lost = true; this.phase = "over"; return; }
      this.rest = Math.hypot(b.v.x - (d?.x ?? 0), b.v.y - (d?.y ?? 0), b.v.z - (d?.z ?? 0)) < 0.12 && !this.target!.loose?.(b) ? this.rest + STEP : 0; if (this.rest > 0.2 || this.air - this.inAt > 12) this.phase = "over";
    } else if (this.phase === "in" && this.air - this.inAt > 2.4) this.phase = "over";
  }

  private sub() {
    for (const t of this.toys) t.step(H, this);
    if (this.phase === "ready") { if (this.ride) { const d = this.ride.deck!.p, p = this.ball.p; p.x = d.x + this.seat.x; p.y = d.y + this.seat.y; p.z = d.z + this.seat.z; } return; }
    const b = this.ball;
    copy(this.prev, b.p);
    fly(b, H, this.gk, this.air_);
    for (const t of this.toys) t.ball?.(H, this);
    // the ground
    if (this.ground.hill) { // ground that goes up and down: the ball meets the slope under it
      const o = this.ground.hill(b.p.x, b.p.z, SLOPE, b.p.y), n = 1 / Math.sqrt(1 + o.x * o.x + o.z * o.z), up = (b.p.y - o.h) * n;
      if (up < BALL_R && up > -0.6) { const s = this.ground.at(b.p.x, b.p.z), nx = -o.x * n, nz = -o.z * n; this.meet(BALL_R - up, nx, n, nz, b.p.x - nx * BALL_R, b.p.y - n * BALL_R, b.p.z - nz * BALL_R, s, "ground", s, null); }
    } else if (b.p.y < BALL_R && b.p.y > -0.5 && !this.ground.none) { const s = this.ground.at(b.p.x, b.p.z); this.meet(BALL_R - b.p.y, 0, 1, 0, b.p.x, 0, b.p.z, s === "slab" ? "patio" : s === "soil" ? "bed" : s, "ground", s, null); }
    const near = this.grid.get(Math.floor(b.p.x) * 512 + Math.floor(b.p.z));
    if (near) for (const c of near) if (touch(c, b.p, BALL_R)) this.meet(hit.d, hit.nx, hit.ny, hit.nz, hit.cx, hit.cy, hit.cz, c.toy, c.part, c.surf, c);
    for (const t of this.toys) { if (t.asleep) continue; for (const c of t.parts) if (touch(c, b.p, BALL_R)) this.meet(hit.d, hit.nx, hit.ny, hit.nz, hit.cx, hit.cy, hit.cz, c.toy, t.partOf ? t.partOf(c.part, b.p) : c.part, c.surf, c); }
    for (const t of this.toys) t.cross?.(this.prev, b.p, this);
    if (this.phase === "in" && this.target!.keeps) this.stay();
  }

  /** In is in: what is inside takes the bounce out of the ball, so it never hops back out past the stars it has won. */
  private stay() {
    const m = this.target!.mouth(), { p, v } = this.ball; if (!m) return;
    if (m.n.y > 0.5) { const top = Math.sqrt(2 * (G * this.gk) * Math.max(0, m.p.y + 0.02 - p.y)); if (v.y > top) v.y = top; return; } // it can only rise as far as the rim
    const out = (p.x - m.p.x) * m.n.x + (p.y - m.p.y) * m.n.y + (p.z - m.p.z) * m.n.z, back = v.x * m.n.x + v.y * m.n.y + v.z * m.n.z;
    if (back > 0 && out > -1.5 * BALL_R) { v.x -= back * m.n.x; v.y -= back * m.n.y; v.z -= back * m.n.z; }
  }

  /** The ball meets a surface: push it out, bounce it, turn slide into spin, tell the world. */
  private meet(depth: number, nx: number, ny: number, nz: number, cx: number, cy: number, cz: number, toy: string, part: string, surf: Collider["surf"], c: Collider | null) {
    const b = this.ball, { v, w, p } = b, S = SURF[surf];
    p.x += nx * depth; p.y += ny * depth; p.z += nz * depth;
    let sx = 0, sy = 0, sz = 0;
    const moving = c && (c.f.giver || c.f.v.x || c.f.v.y || c.f.v.z || c.f.w.x || c.f.w.y || c.f.w.z);
    if (moving) { const q = pointVel(c!.f, v3(cx, cy, cz)); sx = q.x; sy = q.y; sz = q.z; }
    const rx = v.x - sx, ry = v.y - sy, rz = v.z - sz, vn = rx * nx + ry * ny + rz * nz;
    const key = `${toy}/${part}`, was = this.last.get(key) ?? -9, time = this.air; this.last.set(key, time);
    if (vn < 0) {
      const into = -vn, e = into < MIN_BOUNCE_VZ ? 0 : S.e * (this.level.rolls && this.phase === "in" ? 0.78 : 1); // on its way to the next kick a ball settles a little sooner
      const giver = c?.f.giver ?? null, n = v3(nx, ny, nz), at = v3(cx, cy, cz);
      // mass of the ball taken as 1 (everything that gives is weighed in balls)
      const im = giver ? giver.eff(at, n) : 0, j = ((1 + e) * into) / (1 + im);
      if (giver) giver.push(at, n, -j);
      v.x += nx * j; v.y += ny * j; v.z += nz * j;
      // slide at the contact: the ball's own way along the surface plus its spin there
      const tx = rx - vn * nx, ty = ry - vn * ny, tz = rz - vn * nz;
      const ux = tx - BALL_R * (w.y * nz - w.z * ny), uy = ty - BALL_R * (w.z * nx - w.x * nz), uz = tz - BALL_R * (w.x * ny - w.y * nx);
      const u = Math.hypot(ux, uy, uz);
      if (u > 1e-5) {
        const want = S.grip * HOLLOW * u, most = S.mu * j, g = Math.min(want, most) / u;
        const jx = -ux * g, jy = -uy * g, jz = -uz * g;
        v.x += jx; v.y += jy; v.z += jz;
        const k = 1 / ((2 / 3) * BALL_R);
        w.x += -(ny * jz - nz * jy) * k; w.y += -(nz * jx - nx * jz) * k; w.z += -(nx * jy - ny * jx) * k;
      }
      const fresh = time - was > 0.07, bounce = into > 0.75;
      if (fresh && (bounce || into > 0.12)) this.tell({ e: "hit", t: time, toy, part, surf, speed: into, at, n, bounce });
      this.rolling = ny > 0.7 && into < MIN_BOUNCE_VZ;
    }
    // rolling: the surface slows it, and the spin settles into a roll
    if (ny > 0.55 && Math.abs(vn) < MIN_BOUNCE_VZ) {
      const tx = v.x - sx - nx * dot(v, v3(nx, ny, nz)), ty = 0, tz = v.z - sz - nz * dot(v, v3(nx, ny, nz)), sp = Math.hypot(tx, tz);
      if (sp > 1e-5) { const cut = Math.min(sp, (this.level.rolls && this.phase === "in" ? (this.target!.sags && toy === this.target!.id ? 0 : Math.max(S.roll, 1.6)) : S.roll) * this.gk * H) / sp; v.x -= tx * cut; v.z -= tz * cut; }
      const roll = cross(v3(nx, ny, nz), v3(tx, ty, tz)), a = Math.min(1, 14 * H);
      w.x += (roll.x / BALL_R - w.x) * a; w.y += (0 - w.y) * a * 0.4; w.z += (roll.z / BALL_R - w.z) * a;
    }
  }

  /** Everything the picture needs, copied out (for the ghost, the replay and the tests). */
  mark(): number[] { const b = this.ball; return [b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z]; }
}

/** The first part of the flight, for the aim dots: straight from the boot, never a bounce. */
export function aimPath(l: Level, k: Kick, share: number, every = 0.045, ride?: { d: V3; v: V3 }): V3[] {
  const s = strike(l, k), r = ride ?? { d: v3(), v: v3() }, b: Ball = { p: v3(l.ball[0] + r.d.x, l.ball[1] + BALL_R + r.d.y, l.ball[2] + r.d.z), v: v3(s.v.x + r.v.x, s.v.y + r.v.y, s.v.z + r.v.z), w: s.w }, out: V3[] = [], gk = pull(l), air = airOf(l), most = gk === 1 ? 4 : 4 / Math.sqrt(gk);
  // how long until it is back at the height it started from
  const probe: Ball = { p: { ...b.p }, v: { ...b.v }, w: { ...b.w } };
  let T = 0;
  while (T < most && (probe.v.y > 0 || probe.p.y > b.p.y)) { fly(probe, STEP, gk, air); T += STEP; }
  const end = T * share;
  for (let t = 0, next = every; t < end; t += STEP) { fly(b, STEP, gk, air); if (t + STEP >= next) { out.push({ ...b.p }); next += every; } }
  return out;
}
