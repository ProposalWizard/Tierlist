/**
 * THE MATCH CAMERA FROM ONE MOMENT TO THE NEXT (Harry, 31 Dec 2026: "the animations look all over the place, from the live
 * start to the play"). gameCam.ts says where the camera should be in each part of a chance; this puts the parts together:
 * the build-up, running with the ball, the aim, the strike and the flight are one camera that never jumps.
 *
 *  - CarryCam: the view of your run with the ball. It takes over from the picture as it is, and hands it back as it is.
 *  - CamJoint: whatever else changes the camera in one frame (the distance, the room to pull back, the posts coming in) is
 *    never seen as a jump: the picture stays where it was and glides over.
 *
 * Pure: no three.js. tests/star/liveStartCam.mts plays the starts through it.
 */
import { CX, GOAL_W } from "../pitch";
import { bcProject, type BcCamera, type BcPoint } from "./broadcastCam";
import { camZoom, ZOOM_HOME } from "./camZoom";
import { camFromSpec, toGlass, type CamSpec } from "./gameCam";

const RAD = Math.PI / 180, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), smooth = (u: number) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };

/**
 * RUNNING WITH THE BALL IN THE CHANCE (lib/star/carry.ts): the run's own camera, far enough back to see everybody (Harry,
 * 30 Dec 2026: "think the dribbling camera is still too zoomed in"), and round to the side the ball is on, but never so far that a post goes out of the picture: the goal is there to aim at
 * wherever the run takes you (turnS: how quickly it comes round; aimS: while time is slow, as you pull back). ONE distance for
 * the whole run: it does not come in for a man or for a pull. LOW and well behind you (31 Dec 2026, three times: "too high",
 * "camera still looks a bit high, zoomed"): as low as still leaves the goal line about a fifth of the way down (goalFr) with you in the middle
 * of the picture (fr), the crowd a strip above it and the grass under you for your thumbs. His own camera distance (camZoom.ts) moves it in or out from here.
 */
export const CARRY_CAM = {
  share: 0.074, closer: 0.5, wider: 0.6, fr: 0.5, goalFr: 0.22, elev: [15, 24], sideDeg: 7, inS: 0.9, turnS: 0.3, aimS: 0.22, goalEdge: 0.75, goalMax: 48, lens: 4, fast: 6.6, fov: 32,
  /** WIDER while you have it (31 Dec 2026: "higher fov ... to give more space"): the lens opens this much more (degrees) as you take the ball and closes again as you aim, about this long each way (s). You stay the same size: the grass round you grows. */
  wide: 6, wideS: 0.5,
  /** A skill move (skillZoom.ts): this much closer (his height) and this much lower (of the angle down at him), at the most. */
  zoom: 0.24, dip: 0.14,
  /** A man is seen through only while his body covers you, the ball or the man you are taking on: he starts to go this near to covering him (of a body's width),
   * is down to `least` when he does, and only if he is this much nearer the camera (m; a man in a tackle with you stays solid). */
  front: { near: 0.5, from: 1.2, to: 2.6, least: 0.3 },
  /** The goal line's place in the picture (share of the height down): held where the build-up left it as the ball becomes yours, then slid to `at`
   * (a strip of crowd over it) in about `s` s; you stand lower or higher for it, between `fr`. The camera itself comes down over `downS`, under a picture that holds still. */
  line: { at: 0.21, s: 1.2, fr: [0.47, 0.78] }, downS: 2,
  /** It gets to you this late sideways and up the pitch (s), and looks this far ahead of your pace so it does not trail you. */
  sideS: 0.3, upS: 0.22,
};
export interface CarryIn { t: number; W: number; H: number; you: BcPoint; ball: BcPoint; rate: number; running: boolean; /** Come in for a skill, 0..1, and their men (the nearest stays in the picture). */ zoom?: number; men?: readonly BcPoint[] }

export class CarryCam {
  private s = { t: -1, w: 0, dw: 0, line: 0, fr: 0, yaw: 0, yawV: 0, elev: 30, lens: 0, wide: 0, v: 0, x: 0, y: 0, cx: 0, cy: 0, vx: 0, vy: 0 };
  private from: CamSpec | null = null;
  get on(): boolean { return this.from !== null; }
  /** How fast you are going (m/s). */
  get pace(): number { return this.from ? this.s.v : 0; }
  stop(): void { this.from = null; }
  /** In for a skill, as far as the man you are taking on and the goal posts that were in the picture stay in it. */
  private near(q: CamSpec, i: CarryIn, H: number): CamSpec {
    const z = i.zoom ?? 0; if (z <= 0.001) return q;
    const C = CARRY_CAM, { W } = i, at = (k: number): CamSpec => ({ ...q, share: q.share * (1 + C.zoom * k), elevDeg: q.elevDeg * (1 - C.dip * k) });
    let man: BcPoint | null = null, d = 7; for (const m of i.men ?? []) { const l = Math.hypot(m.x - i.you.x, m.y - i.you.y); if (l < d) { d = l; man = m; } }
    const pts: { x: number; y: number; z: number }[] = [...(man ? [{ ...man, z: 1 }] : []), ...[-1, 1].map((x) => ({ x: CX + (x * GOAL_W) / 2, y: 0, z: 1 }))];
    const seen = (k: number, p: { x: number; y: number; z: number }) => Math.abs(toGlass(camFromSpec(at(k), W, H), W, H, p).X / W - 0.5) < 0.47, held = pts.filter((p) => seen(0, p)), fits = (k: number) => held.every((p) => seen(k, p));
    if (fits(z)) return at(z);
    let a = 0, b = z; for (let n = 0; n < 7; n++) { const m = (a + b) / 2; if (fits(m)) a = m; else b = m; }
    return at(a);
  }
  /** This frame's view; `shown` is the picture as it is when the run starts (null: a new picture), `pace` how fast it was moving (m/s). */
  update(i: CarryIn, shown: CamSpec | null, pace = { x: 0, y: 0 }): CamSpec {
    const C = CARRY_CAM, s = this.s, fresh = !this.from, dt = fresh ? 0 : clamp(i.t - s.t, 0, 0.1), { W, H, you } = i, cdt = dt * i.rate;
    s.t = i.t;
    if (fresh) { this.from = { ...(shown ?? { x: you.x, y: you.y, yaw: 0, elevDeg: 30, fov: C.fov, share: C.share, nx: 0, fr: C.fr }) }; s.w = shown ? 0 : 1; s.v = 0; s.lens = 0; s.wide = 0; s.x = you.x; s.y = you.y; s.cx = this.from.x; s.cy = this.from.y; s.vx = pace.x; s.vy = pace.y; }
    s.w = Math.min(1, s.w + dt / C.inS); s.dw = fresh ? s.w : Math.min(1, s.dw + dt / C.downS); if (fresh) s.fr = this.from!.fr;
    const z = camZoom() - ZOOM_HOME, share = C.share * (z < 0 ? 1 - z * C.closer : 1 / (1 + z * C.wider));
    const ease = (to: number, was: number, S: number) => (fresh ? to : was + (to - was) * (1 - Math.exp(-cdt / S)));
    const spring = (v: number, d: number, to: number, S: number): [number, number] => { if (dt <= 0) return [v, d]; const om = 2 / S, x = om * dt, e = Math.exp(-x), k = v - to, n = (d + om * k) * dt; return [to + (k + n) * e, (d - om * n) * e]; };
    // where you are: on a spring that knows your pace, so it neither trails you nor starts with a jerk
    const vx = cdt > 0 ? clamp((you.x - s.x) / dt, -12, 12) : 0, vy = cdt > 0 ? clamp((you.y - s.y) / dt, -12, 12) : 0;
    if (dt > 0) s.v = ease(Math.min(12, Math.hypot(vx, vy) / Math.max(0.2, i.rate)), s.v, 0.25);
    s.x = you.x; s.y = you.y;
    [s.cx, s.vx] = spring(s.cx, s.vx, you.x + vx * C.sideS * 0.5, C.sideS); [s.cy, s.vy] = spring(s.cy, s.vy, you.y + vy * C.upS * 0.8, C.upS);
    // round to the ball's side, as far as both posts stay in the picture
    const post = (yaw: number, x: number) => toGlass(camFromSpec({ x: s.cx, y: s.cy, yaw, share, elevDeg: s.elev, fr: s.fr, fov: C.fov + s.lens + s.wide, nx: 0 }, W, H), W, H, { x: CX + x, y: 0, z: 0 }).X / W;
    const lens = 2 * Math.atan(Math.tan((C.fov * RAD) / 2) * W / H);
    let mid = s.yaw; for (let n = 0; n < 4; n++) mid = clamp(mid + clamp((post(mid, 0) - 0.5) * lens, -0.5, 0.5), -C.goalMax * RAD, C.goalMax * RAD);
    const want = (i.ball.x < you.x ? 1 : -1) * C.sideDeg * RAD, inside = (k: number) => [-GOAL_W / 2, GOAL_W / 2].every((x) => Math.abs(post(mid + (want - mid) * k, x) - 0.5) < C.goalEdge / 2);
    let a0 = 0, a1 = 1; if (inside(1)) a0 = 1; else for (let n = 0; n < 8; n++) { const m = (a0 + a1) / 2; if (inside(m)) a0 = m; else a1 = m; }
    const to = mid + (want - mid) * a0;
    if (fresh) { s.yaw = to; s.yawV = 0; } else [s.yaw, s.yawV] = spring(s.yaw, s.yawV, to, i.rate > 0.6 ? C.turnS : C.aimS);
    if (dt > 0) s.wide += ((i.running && i.rate > 0.6 ? C.wide : 0) - s.wide) * (1 - Math.exp((-dt * 3) / C.wideS));
    s.lens = ease(i.running ? C.lens * clamp((s.v - C.fast) / 1.4, 0, 1) : 0, s.lens, 0.4);
    const f = this.from!, spec = (elevDeg: number): CamSpec => ({ x: s.cx, y: s.cy, yaw: s.yaw, share, elevDeg, fr: C.fr, fov: C.fov + s.lens + s.wide, nx: 0 });
    // the steeper it looks, the higher in the picture the goal is
    let lo = C.elev[0], hi = C.elev[1];
    for (let n = 0; n < 9; n++) { const m = (lo + hi) / 2, g = toGlass(camFromSpec(spec(m), W, H), W, H, { x: CX, y: 0, z: 0 }); if (g.depth > 1 && g.Y / H > C.goalFr) lo = m; else hi = m; }
    s.elev = ease((lo + hi) / 2, s.elev, 0.3);
    const w = smooth(s.w), q = this.near(spec(s.elev), i, H), m = (a: number, b: number) => a + (b - a) * w;
    let d = q.yaw - f.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const out: CamSpec = { ...q, yaw: f.yaw + d * w, share: Math.exp(m(Math.log(f.share), Math.log(q.share))), elevDeg: f.elevDeg + (q.elevDeg - f.elevDeg) * smooth(s.dw), fr: s.fr, fov: m(f.fov, q.fov), nx: m(f.nx, 0) };
    // the goal line stays where it is in the picture and slides from there, whatever the camera does under it
    const line = (fr: number) => { const g = toGlass(camFromSpec({ ...out, fr }, W, H), W, H, { x: CX, y: 0, z: 0 }); return g.depth > 1 ? g.Y / H : 0; }, L = C.line;
    if (fresh) s.line = shown ? line(f.fr) : L.at; else s.line += (L.at - s.line) * (1 - Math.exp(-dt / L.s));
    let a = Math.min(L.fr[0], f.fr), b = Math.max(L.fr[1], f.fr); for (let n = 0; n < 12; n++) { const k = (a + b) / 2; if (line(k) > s.line) b = k; else a = k; }
    out.fr = s.fr = (a + b) / 2;
    return out;
  }
}

/** The run's own view of you before you have moved: what a build-up that ends in a run lands on (gameCam.ts planLead). */
export function carryStart(you: BcPoint, ball: BcPoint, W: number, H: number): CamSpec {
  const c = new CarryCam();
  let s = c.update({ t: 0, W, H, you, ball, rate: 1, running: false }, null);
  for (let k = 1; k < 24; k++) s = c.update({ t: k * 0.1, W, H, you, ball, rate: 1, running: false }, null);
  return s;
}

/** A camera as the joint sees it: its foot on the grass, its turn, its angle, its lens, its distance (by its log). */
const nums = (c: BcCamera & { elevDeg: number }): number[] => [c.tx, c.tz, Math.atan2(c.ax, c.az), c.elev, c.fov, Math.log(c.D)];
export const JOINT = {
  /** A step in one frame bigger than this, over what the camera was doing already, is a jump: where it stands (m), its turn and angle (degrees), its lens (degrees). */
  m: 0.16, deg: 0.7, fov: 0.8,
  /** Further than this (m) is somewhere else: a cut, not a sweep over the pitch. */
  cut: 24,
  /** It glides over in about this long (s). */
  S: 0.5,
};
export class CamJoint {
  private raw: number[] | null = null; private vel: number[] = [];
  private off = [0, 0, 0, 0, 0, 0]; private offV = [0, 0, 0, 0, 0, 0]; private t = 0; private hot = false; private pend = 0;
  reset(): void { this.raw = null; this.off.fill(0); this.offV.fill(0); this.hot = false; this.pend = 0; }
  /** The camera to draw for `c`. `cut`: a new picture, nothing to join. `free`: his own fingers are moving it. */
  step<T extends BcCamera & { elevDeg: number }>(c: T, t: number, cut: boolean, free = false): T {
    const dt = clamp(t - this.t, 0, 0.1), gap = t - this.t; this.t = t;
    const n = nums(c), was = this.raw, turn = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
    if (cut || !was || gap > 0.6 || gap < 0) { this.reset(); this.raw = n; this.vel = n.map(() => 0); return c; }
    if (dt <= 0) return this.hot ? this.put(c, n) : c;
    const d = n.map((v, k) => (k === 2 ? turn(v - was[k]) : v - was[k])), extra = d.map((v, k) => v - this.vel[k] * dt);
    const at = (v: number[]) => { const D = Math.exp(v[5]), g = D * Math.cos(v[3]); return [v[0] + Math.sin(v[2]) * g, D * Math.sin(v[3]), v[1] + Math.cos(v[2]) * g]; };
    const A = at(n), B = at(was.map((v, k) => v + this.vel[k] * dt)), k30 = Math.max(1, dt * 30), hop = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), jump = hop > JOINT.m * k30 || Math.hypot(extra[2], extra[3]) / RAD > JOINT.deg * k30 || Math.abs(extra[4]) > JOINT.fov * k30;
    if (hop > JOINT.cut) { this.reset(); this.raw = n; this.vel = n.map(() => 0); return c; }
    // the frame after a jump: whatever pace it has now is made up for too
    if (this.pend && (hop < JOINT.m * 3 * k30 || this.pend > 2)) { for (let k = 0; k < 6; k++) { const v = d[k] / dt; this.offV[k] += this.vel[k] - v; this.vel[k] = v; } this.pend = 0; }
    else if (jump && !free) { for (let k = 0; k < 6; k++) { this.off[k] -= extra[k]; } this.hot = true; this.pend++; } // it goes on as it was going; the difference is made up from here
    else this.vel = d.map((v) => v / dt);
    this.raw = n;
    if (!this.hot) return c;
    const om = 2 / JOINT.S, x = om * dt, e = Math.exp(-x);
    let left = 0;
    for (let k = 0; k < 6; k++) { const m = (this.offV[k] + om * this.off[k]) * dt; this.offV[k] = (this.offV[k] - om * m) * e; this.off[k] = (this.off[k] + m) * e; left = Math.max(left, Math.abs(this.off[k])); }
    if (left < 1e-4) { this.off.fill(0); this.offV.fill(0); this.hot = false; return c; }
    return this.put(c, n);
  }
  private put<T extends BcCamera & { elevDeg: number }>(c: T, n: number[]): T {
    const o = n.map((v, k) => v + this.off[k]);
    return { ...c, tx: o[0], tz: o[1], ax: Math.sin(o[2]), az: Math.cos(o[2]), elev: o[3], elevDeg: o[3] / RAD, fov: o[4], D: Math.exp(o[5]) };
  }
}

/** The last word in a build-up and a run: the ball and the man on it are inside the glass, whatever else the camera is doing. It slides, softly, and never turns or comes in. */
export function keepIn<T extends BcCamera>(c: T, W: number, H: number, pts: readonly BcPoint[], edge = { nx: 0.86, give: 0.1, top: 0.08, bottom: 0.93, giveF: 0.05 }): T {
  let out = c;
  const soft = (v: number, a: number, b: number, r: number) => (v < a ? a - r * (1 - Math.exp(-(a - v) / r)) : v > b ? b + r * (1 - Math.exp(-(v - b) / r)) : v);
  for (let k = 0; k < 2; k++) for (const p of pts) {
    const q = bcProject(out, W, H, p); if (!(q.depth > 1)) continue;
    const dn = q.nx - soft(q.nx, -edge.nx, edge.nx, edge.give), df = q.fr - soft(q.fr, edge.top, edge.bottom, edge.giveF);
    if (!dn && !df) continue;
    const tan = Math.tan((out.fov * RAD) / 2) * q.depth, side = dn * tan * (W / H), up = (2 * df * tan) / Math.max(0.3, Math.sin(out.elev));
    out = { ...out, tx: out.tx - out.az * side - out.ax * up, tz: out.tz + out.ax * side - out.az * up };
  }
  return out;
}

/** A body on the glass: its middle, half its width, its top and bottom (all in shares of the height), and how far off it is (m). */
export interface OnScreen { x: number; half: number; top: number; bottom: number; depth: number }
/** How much of a man is drawn while you run with it: all of him, unless he covers one of `who` (you, the ball, the man you are taking on). */
export function coversUs(him: OnScreen, who: readonly OnScreen[]): number {
  const F = CARRY_CAM.front, sm = (u: number) => smooth(clamp(u, 0, 1)); let hide = 0;
  for (const p of who) {
    const across = Math.abs(him.x - p.x) - him.half - p.half, down = Math.max(him.top - p.bottom, p.top - him.bottom), gap = Math.max(across, down) / (2 * him.half || 1);
    hide = Math.max(hide, sm(1 - gap / F.near) * sm((p.depth - him.depth - F.from) / (F.to - F.from)));
  }
  return 1 - (1 - F.least) * hide;
}
