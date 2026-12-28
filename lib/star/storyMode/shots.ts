/**
 * THE STORY'S CAMERA. Two people who face each other are filmed by the talk's own camera (lib/star/life/talkCamera.ts).
 * This one adds what a film needs besides: the place with somebody near, somebody in the middle and the street behind
 * (RUL-3D-012), people side by side in a van or on a bench, a thing in a hand, a pair of boots, what he sees, a walk.
 *
 *   const cam = new StoryCamera(ids, { side });        its track goes in the script before createDirector
 *   cam.cut({ on: "one", who: "marv", size: "single" });
 *   cam.tick(t, director, w, h);                       every frame, before the director draws
 *
 * A shot is chosen when it is cut to, then follows the heads slowly. Pure sums: it asks the director where people are.
 */
import { aimAt, isTall, lensFor, talkScreen, TalkCamera, type CamPose, type TalkPlace } from "../life/talkCamera";
import { headAt, headOnScreen, project, type HeadSeen } from "../life/talkHeads";
import type { Vec3 } from "../cutscene/types";

/** A camera stood somewhere: metres, and a lens as the places give it (presets/locations.ts establish). */
export interface CamSpot { pos: Vec3; look: Vec3; lens: number }
export type Size = "over" | "single" | "close";
export type Ask =
  /** Stood here (drifting to `to` over `seconds`). */
  | { on: "spot"; from: CamSpot; to?: CamSpot; seconds?: number }
  | { on: "two"; who: string[] }
  | { on: "one"; who: string; size: Size; other?: string | null }
  | { on: "hands"; who: string }
  /** A thing: where it is now, how big a piece of the world to show (m across), and from which way it is best seen. */
  | { on: "thing"; at: () => Vec3 | null; span?: number; from?: number; rise?: number }
  | { on: "feet"; who: string }
  /** What he sees. */
  | { on: "eyes"; who: string; at: () => Vec3 | null; lens?: number }
  /** With somebody who walks: behind him, or in front of him, this far, this high. */
  | { on: "walk"; who: string; from: "behind" | "front" | "side"; far?: number; high?: number; lens?: number };

const RAD = Math.PI / 180;
const yawOf = (a: Vec3, b: Vec3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);
const smooth = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** The vertical angle of a lens on this picture (the other way round from talkCamera's lensFor). */
export const fovOf = (lens: number, aspect: number): number => (2 * Math.atan(12 / (lens * Math.min(1, aspect)))) / RAD;

/** One person alone, seen from the front: where his head goes and how big (a share of the width on a tall phone, of the height on a wide screen). */
const ALONE: Record<"tall" | "flat" | "wide", Record<Size, { x: number; y: number; size: number; fov: number }>> = {
  tall: { over: { x: 0.4, y: 0.37, size: 0.3, fov: 50 }, single: { x: 0.43, y: 0.37, size: 0.4, fov: 46 }, close: { x: 0.47, y: 0.38, size: 0.56, fov: 38 } },
  flat: { over: { x: 0.38, y: 0.38, size: 0.27, fov: 38 }, single: { x: 0.39, y: 0.39, size: 0.36, fov: 34 }, close: { x: 0.42, y: 0.42, size: 0.5, fov: 30 } },
  wide: { over: { x: 0.37, y: 0.35, size: 0.22, fov: 38 }, single: { x: 0.38, y: 0.37, size: 0.29, fov: 34 }, close: { x: 0.42, y: 0.4, size: 0.4, fov: 30 } },
};
/** Two who face each other, from the side: their middle on the picture, and the biggest and smallest a head may be (shares of its height). */
const PAIR = { tall: { x: 0.5, y: 0.38, edge: 0.03, most: 0.118, least: 0.05, fov: 46 }, flat: { x: 0.45, y: 0.36, edge: 0.12, most: 0.23, least: 0.1, fov: 36 }, wide: { x: 0.45, y: 0.36, edge: 0.14, most: 0.18, least: 0.08, fov: 36 } };
const SEVERAL = { tall: { l: 0.2, r: 0.8, y: 0.37, most: 0.15, fov: 48 }, flat: { l: 0.28, r: 0.68, y: 0.36, most: 0.26, fov: 38 }, wide: { l: 0.28, r: 0.68, y: 0.35, most: 0.21, fov: 38 } };
const ELBOW = 0.46;
/** A tall phone: how far down the eyes are, and the skyline of a place outside (roofs and trees stand above it). */
const EYES = 0.31, SKY = 0.35;

type Draw = (t: number, k: number) => CamPose | null;

export class StoryCamera {
  readonly talk: TalkCamera;
  /** Who can be filmed now. */
  on: () => string[] = () => this.ids;
  ask: Ask | null = null;
  /** When the shot that is up was cut to. */
  since = 0;
  private side: number;
  private own: Draw | null = null;
  private next: { ask: Ask; push: number; secs: number } | null = null;
  private push = { at: 0, dur: 9, to: 1.03 };
  /** Where a walker will stop, and which way he will face (degrees): a shot cut to while he walks is framed for that, and he walks into it. */
  goal: (id: string) => { pos: Vec3; yaw: number } | null = () => null;
  /** What he is looking at from now on (his head is still on its way there when the cut comes). */
  gaze: (id: string) => string | Vec3 | null = () => null;
  private readonly heads = new Map<string, Vec3>();
  /** Those who are walking into the shot that is up. */
  private readonly ahead = new Set<string>();
  private box = { w: 0, h: 0 };
  private t = 0;
  private started = false;
  /** Cuts so far: the first is the place itself, and may keep its sky. */
  private made = 0;
  /** What tidy() turns the lens by (radians: across, down), and whom it is for. */
  private turn = { yaw: 0, down: 0 };
  private main: string | null = null;
  private bounds: { min: Vec3; max: Vec3 } | null = null;
  private place: TalkPlace | null = null;

  constructor(private readonly ids: string[], private readonly o: { side: number; still?: boolean; outside?: boolean; bounds?: { min: Vec3; max: Vec3 } | null }) {
    this.side = o.side * RAD;
    this.talk = new TalkCamera(ids, { side: o.side, you: "you", still: o.still, bounds: o.bounds });
    this.bounds = o.bounds ?? null;
  }
  get track() { return this.talk.track; }
  get tall() { return !this.box.w || isTall(this.box.w, this.box.h); }

  /** This shot from the next frame. `push`: how much nearer it creeps over `secs`. */
  cut(ask: Ask, o: { push?: number; secs?: number } = {}) { this.next = { ask, push: o.push ?? 1.03, secs: o.secs ?? 9 }; }
  /** The shot that is up, or about to be. */
  get coming(): Ask | null { return this.next?.ask ?? this.ask; }
  /** Closer on whatever it is on, slowly ([slow]). */
  creep(to: number, secs: number) { this.push = { at: this.t, dur: secs, to }; }

  /** His head on the picture as it was last drawn; null: out of it. */
  sees(id: string, margin = 0.02): HeadSeen | null {
    const { w, h } = this.box;
    if (!this.place || !w) return null;
    const a = headOnScreen(this.place, w, h, id);
    return a && a.x > w * margin && a.x < w * (1 - margin) && a.y > 0 && a.y < h * 0.72 ? a : null;
  }

  /** Where the lens stands and, when somebody is filmed, where he is (the furthest of them): what must stay clear. */
  get line(): { eye: Vec3; at: Vec3 | null } | null {
    const F = this.track.shot.fixed, a = this.ask;
    if (!F?.pos) return null;
    const eye = F.pos as Vec3, who = !a || !("who" in a) ? [] : Array.isArray(a.who) ? a.who : [a.who];
    const at = who.map((id) => this.heads.get(id)).filter((h): h is Vec3 => !!h).sort((p, q) => Math.hypot(q[0] - eye[0], q[2] - eye[2]) - Math.hypot(p[0] - eye[0], p[2] - eye[2]))[0];
    return { eye, at: a?.on === "eyes" ? null : at ?? null };
  }

  tick(t: number, place: TalkPlace, w: number, h: number) {
    if (!w || !h) return;
    const dt = this.started ? Math.max(0, Math.min(0.25, t - this.t)) : 1;
    const turned = !!this.box.w && Math.abs(w / h - this.box.w / this.box.h) > 0.02;
    this.t = t; this.place = place; this.box = { w, h };
    const fresh = !!this.next || turned || !this.started;
    this.started = true;
    const soon = (this.next?.ask ?? this.ask)?.on !== "walk";
    for (const id of this.ids) {
      const a = headAt(place, id), g = this.goal(id);
      if (!a) continue;
      if (!g || (fresh && !soon)) this.ahead.delete(id); else if (fresh) this.ahead.add(id);
      const to: Vec3 = g && this.ahead.has(id) ? [g.pos[0], a.mid[1], g.pos[2]] : a.mid;
      const was = this.heads.get(id), jump = !was || fresh || Math.hypot(was[0] - to[0], was[2] - to[2]) > 1.5;
      this.heads.set(id, jump ? to : mix(was!, to, ease(dt, 0.7)));
    }
    if (this.next || (turned && this.ask)) {
      const n = this.next ?? { ask: this.ask!, push: this.push.to, secs: this.push.dur };
      if (this.next) { this.since = t; this.push = { at: t, dur: n.secs, to: this.o.still ? 1 : n.push }; }
      if (this.next) this.made++;
      this.ask = n.ask; this.next = null;
      this.own = this.solve(n.ask);
    }
    this.talk.tick(t, this.soon, w, h);
    // (the talk's camera keeps to its side of the two of them: when that is behind the one who speaks, he is filmed from in front)
    if (!this.own && fresh && this.ask?.on === "one" && this.track.shot.fixed?.pos && this.back(this.ask.who, this.track.shot.fixed.pos as Vec3) > 1) this.own = this.alone(this.ask.who, this.ask.size);
    if (!this.own) { this.tidy(dt, fresh); return; }
    const k = 1 + (this.push.to - 1) * smooth((t - this.push.at) / Math.max(0.1, this.push.dur));
    const p = this.own(t, k);
    if (!p) return;
    const A = w / h, sway = this.o.still ? 0 : 0.006, F = this.track.shot.fixed!;
    F.pos = this.keepIn([p.pos[0] + Math.sin(t * 0.71) * sway, p.pos[1] + Math.sin(t * 0.53 + 1.3) * sway * 0.7, p.pos[2] + Math.sin(t * 0.61 + 2.1) * sway]);
    F.look = p.look; F.lens = lensFor(p.fov, A);
    const who = this.ask && "who" in this.ask && typeof this.ask.who === "string" ? this.ask.who : null, size = this.ask?.on === "one" ? this.ask.size : null;
    // (the director lights a face for its shot: a close-up gets its own light)
    this.track.shot.preset = size === "close" ? "close" : size ? "medium" : this.ask?.on === "two" ? "two-shot" : this.ask?.on === "thing" ? "insert" : "wide";
    this.track.shot.subject = who && size ? { actor: who, part: "head" } : { point: p.look };
    this.tidy(dt, fresh);
  }

  /**
   * THE LAST WORD ON A TALL PHONE, whatever shot it is: the eyes of the one it is about in the top third, all of him in the
   * picture (or cut by the size of the shot, never by its edge), and outside no more than about a third of it sky. The
   * lens only turns a little; it never moves. The first shot of a scene is the place itself and is left alone.
   */
  private tidy(dt: number, fresh: boolean) {
    const F = this.track.shot.fixed, a = this.ask;
    if (!this.tall || !F?.pos || !F.look || !a || this.made < 2 && a.on === "spot" || a.on === "eyes" || a.on === "thing" || a.on === "hands" || a.on === "feet") { this.turn = { yaw: 0, down: 0 }; return; }
    const A = this.aspect(), pos = F.pos as Vec3, look = F.look as Vec3, fov = fovOf(F.lens ?? 30, A), half = Math.tan((fov * RAD) / 2), pose: CamPose = { pos, look, fov };
    const on = this.on(), seen = (id: string) => { const h = this.heads.get(id), q = h && on.includes(id) ? project(pose, A, 1, h) : null; return q && { x: q.x / A, y: q.y, m: q.k / A }; }; // (m: a metre at his distance, as a share of the width)
    if (fresh) {
      this.main = a.on === "spot" ? null : typeof a.who === "string" ? a.who : null;
      if (a.on === "spot") { let near = 0; for (const id of on) { const q = seen(id); if (q && q.x > -0.12 && q.x < 1.12 && q.y > -0.1 && q.y < 0.9 && q.m > 0.24 && q.m > near) { near = q.m; this.main = id; } } }
    }
    const want = { yaw: 0, down: 0 }, him = this.main ? seen(this.main) : null, pair = a.on === "two" ? a.who.map(seen).filter((q) => !!q) : [];
    const y = him && a.on !== "spot" ? him.y : pair.length ? Math.min(...pair.map((q) => q!.y)) : null;
    if (y !== null) want.down = Math.max(0, Math.min(0.14, y - EYES)) * 2 * half;
    else if (this.o.outside) {
      const dip = Math.atan2(look[1] - pos[1], Math.hypot(look[0] - pos[0], look[2] - pos[2])), sky = 0.5 + Math.tan(dip) / (2 * half);
      want.down = Math.max(0, Math.min(0.16, sky - SKY)) * 2 * half;
      if (him) want.down = Math.min(want.down, Math.max(0, him.y - 0.16) * 2 * half);
    }
    if (him) {
      const r = Math.min(0.42, him.m * 0.33), out = him.x < r ? him.x - r : him.x > 1 - r ? him.x - (1 - r) : 0;
      want.yaw = Math.max(-0.4, Math.min(0.4, out)) * 2 * half * A;
    }
    const e = fresh ? 1 : ease(dt, 0.8);
    this.turn.yaw += (want.yaw - this.turn.yaw) * e; this.turn.down += (want.down - this.turn.down) * e;
    const dx = look[0] - pos[0], dy = look[1] - pos[1], dz = look[2] - pos[2], flat = Math.hypot(dx, dz), w = Math.atan2(dx, dz) - this.turn.yaw, p = Math.max(-1.2, Math.atan2(dy, flat) - this.turn.down), L = Math.hypot(flat, dy);
    F.look = [pos[0] + Math.sin(w) * Math.cos(p) * L, pos[1] + Math.sin(p) * L, pos[2] + Math.cos(w) * Math.cos(p) * L];
  }

  /** The place as the talk's camera sees it: whoever walks into this shot is already there. */
  private readonly soon: TalkPlace = {
    cameraPose: () => this.place!.cameraPose(),
    blocked: (a, b) => !!this.place?.blocked?.(a, b),
    partAt: (id, part) => {
      const p = this.place!.partAt(id, part), g = this.ahead.has(id) ? this.goal(id) : null, h = g ? this.place!.partAt(id, "head") : null;
      return p && g && h ? [p[0] - h[0] + g.pos[0], p[1], p[2] - h[2] + g.pos[2]] : p;
    },
  };

  // ── what each shot is ──

  private keepIn(p: Vec3): Vec3 {
    const b = this.bounds;
    return b && this.ask?.on !== "spot" && this.ask?.on !== "eyes" ? [0, 1, 2].map((i) => Math.max(b.min[i], Math.min(b.max[i], p[i]))) as Vec3 : p;
  }
  private inside(p: Vec3): boolean { const b = this.bounds; return !b || [0, 1, 2].every((i) => p[i] >= b.min[i] - 0.001 && p[i] <= b.max[i] + 0.001); }
  private aspect() { return this.box.w / this.box.h; }

  /** The way his chest points; else the way his face does. */
  private bodyYaw(id: string): number | null {
    const g = this.ahead.has(id) ? this.goal(id) : null;
    if (g) return g.yaw * RAD;
    const l = this.place?.partAt(id, "shoulder.L" as never), r = this.place?.partAt(id, "shoulder.R" as never);
    // (his left, turned a quarter to his right, is forward: facing +z his left is +x)
    if (l && r && Math.hypot(l[0] - r[0], l[2] - r[2]) > 0.05) return Math.atan2(-(l[2] - r[2]), l[0] - r[0]);
    return this.faceYaw(id);
  }
  private faceYaw(id: string): number | null {
    const at = this.gaze(id), me = this.heads.get(id), it = typeof at === "string" ? this.heads.get(at) : at, b = at ? this.bodyYaw(id) : null;
    if (it && me && b !== null) {
      const by = wrap(yawOf(me, it) - b);
      // (nearly behind him: his head may go round either way, so he is filmed from where his chest points)
      return Math.abs(by) > 2.3 ? b : b + Math.max(-1.1, Math.min(1.1, by));
    }
    if (this.ahead.has(id)) return null;
    const h = this.place ? headAt(this.place, id) : null;
    return h ? Math.atan2(h.face[0], h.face[2]) : null;
  }

  /** Two people stood or sat so that the talk's camera can film them: near, and each turned towards the other. */
  facing(a: string, b: string): boolean {
    const p = this.heads.get(a), q = this.heads.get(b);
    if (!p || !q) return false;
    const d = Math.hypot(p[0] - q[0], p[2] - q[2]);
    if (d < 0.65 || d > 5) return false;
    const ya = this.bodyYaw(a), yb = this.bodyYaw(b);
    return ya !== null && yb !== null && Math.abs(wrap(ya - yawOf(p, q))) < 82 * RAD && Math.abs(wrap(yb - yawOf(q, p))) < 82 * RAD;
  }

  /** The camera's own shot, or null: the talk's camera does this one. */
  private solve(a: Ask): Draw | null {
    switch (a.on) {
      case "spot": {
        const at = this.t;
        return (t, k) => {
          const A = this.aspect(), u = a.to ? smooth((t - at) / Math.max(0.1, a.seconds ?? 8)) : 0;
          const s: CamSpot = a.to ? { pos: mix(a.from.pos, a.to.pos, u), look: mix(a.from.look, a.to.look, u), lens: a.from.lens + (a.to.lens - a.from.lens) * u } : a.from;
          // (the creep of a wide shot is a step forward, not a longer lens: near things pass, far ones do not)
          const go = (k - 1) * 0.6 * Math.hypot(s.look[0] - s.pos[0], s.look[2] - s.pos[2]), f = Math.atan2(s.look[0] - s.pos[0], s.look[2] - s.pos[2]);
          return { pos: [s.pos[0] + Math.sin(f) * go, s.pos[1], s.pos[2] + Math.cos(f) * go], look: s.look, fov: Math.min(100, fovOf(s.lens, A)) };
        };
      }
      case "two": {
        const [x, y] = a.who;
        return (a.who.length === 2 && this.facing(x, y) ? this.pair(x, y) : null) ?? this.several(a.who);
      }
      case "one": {
        const other = a.other === undefined ? this.nearest(a.who) : a.other, me = this.heads.get(a.who), him = other ? this.heads.get(other) : null;
        // (one sits in the mud and one stands over him: not the talk camera's kind of talk, it films at the height of one face)
        if (me && him && Math.abs(me[1] - him[1]) > 0.3) return this.alone(a.who, a.size, him);
        if (other && this.facing(a.who, other)) { this.talk.want({ size: a.size, who: a.who, other }); return null; }
        return this.alone(a.who, a.size);
      }
      case "hands": this.talk.want({ size: "hands", who: a.who }); return null;
      case "thing": return this.thing(a);
      case "feet": {
        const y0 = this.bodyYaw(a.who) ?? this.side + Math.PI;
        const at = () => { const f = this.place?.partAt(a.who, "feet"); return f ? [f[0] + Math.sin(y0) * 0.12, f[1] + 0.16, f[2] + Math.cos(y0) * 0.12] as Vec3 : null; };
        return this.thing({ on: "thing", at, span: 0.8, from: y0 / RAD + 180, rise: 0.42 });
      }
      case "eyes": { const h = this.place ? headAt(this.place, a.who) : null; return () => {
        const at = a.at(); // (where his eyes were when it was cut to: his body is out of the way from then on)
        if (!h || !at) return null;
        return { pos: [h.eyes[0], h.eyes[1] + 0.02, h.eyes[2]], look: at, fov: fovOf(a.lens ?? 34, this.aspect()) };
      }; }
      case "walk": {
        const me = this.heads.get(a.who);
        if (!me) return null;
        const far = a.far ?? 2.6, high = a.high ?? 1.6;
        let yaw = this.bodyYaw(a.who) ?? 0, last = this.t;
        return (t) => {
          const now = this.heads.get(a.who) ?? me, y = this.bodyYaw(a.who) ?? yaw;
          yaw += wrap(y - yaw) * ease(Math.max(0, Math.min(0.25, t - last)), 0.9); last = t;
          const off = a.from === "behind" ? Math.PI + 0.24 : a.from === "front" ? 0.32 : Math.PI / 2, floor = now[1] - 1.6;
          const pos: Vec3 = [now[0] + Math.sin(yaw + off) * far, floor + high, now[2] + Math.cos(yaw + off) * far];
          const look: Vec3 = a.from === "behind" ? [now[0] + Math.sin(yaw) * 2.5, floor + high - 0.18, now[2] + Math.cos(yaw) * 2.5] : [now[0], floor + high - 0.12, now[2]];
          return { pos, look, fov: fovOf(a.lens ?? 30, this.aspect()) };
        };
      }
    }
  }

  private nearest(id: string): string | null {
    const me = this.heads.get(id);
    let best: string | null = null, d0 = Infinity;
    if (me) for (const o of this.on()) { const p = this.heads.get(o); if (o === id || !p) continue; const d = Math.hypot(p[0] - me[0], p[2] - me[2]); if (d < d0) { d0 = d; best = o; } }
    return best;
  }

  /** How far his face is turned from this point: 0 he looks at it, 3.14 it sees the back of his head. */
  private turned(id: string, from: Vec3): number {
    const h = this.heads.get(id), f = this.faceYaw(id) ?? this.bodyYaw(id);
    return h && f !== null ? Math.abs(wrap(f - yawOf(h, from))) : 0;
  }
  /** Nobody talks with the back of his head: what a camera behind his ear costs. */
  private back(id: string, from: Vec3): number {
    // (his head comes round a moment after his eyes: the camera must be right for his chest as well)
    const h = this.heads.get(id), b = this.bodyYaw(id), chest = h && b !== null ? Math.abs(wrap(b - yawOf(h, from))) : 0;
    return Math.max(0, this.turned(id, from) - 1.35) * 9 + Math.max(0, chest - 1.6) * 5;
  }
  /** May a camera stand here: in the place, in nobody's ear, and does it see these heads past everybody else's? */
  private cost(p: CamPose, see: Vec3[], whose: string[]): number {
    if (!this.inside(p.pos)) return 100;
    let c = 0;
    for (const id of this.on()) {
      const h = this.heads.get(id);
      if (!h) continue;
      const d = Math.hypot(h[0] - p.pos[0], h[2] - p.pos[2]);
      if (d < ELBOW) return 100;
      if (whose.includes(id)) continue;
      // somebody between the camera and the face
      for (const s of see) {
        const L = Math.hypot(s[0] - p.pos[0], s[2] - p.pos[2]), u = ((h[0] - p.pos[0]) * (s[0] - p.pos[0]) + (h[2] - p.pos[2]) * (s[2] - p.pos[2])) / (L * L);
        if (u > 0 && u < 1) { const off = Math.hypot(p.pos[0] + (s[0] - p.pos[0]) * u - h[0], p.pos[2] + (s[2] - p.pos[2]) * u - h[2]); if (off < 0.42 + (d < 1.3 ? 0.12 : 0)) c += d < 1.3 ? 9 : 3; } // (close to the lens his back is the whole picture)
      }
    }
    if (see.some((s) => this.place?.blocked?.(p.pos, s))) c += 8;
    return c;
  }

  /** Two who face each other, both faces in the picture and the place behind them: from the side, a little round so that `a`, who speaks, shows more of his. */
  private pair(a: string, b: string): Draw | null {
    const p = this.heads.get(a), q = this.heads.get(b), S = PAIR[talkScreen(this.box.w, this.box.h)], A = this.aspect();
    if (!p || !q) return null;
    const M = mix(p, q, 0.5), line = yawOf(p, q), across = line + (Math.sign(wrap(this.side - line)) || 1) * (Math.PI / 2);
    let best: { yaw: number; fov: number; size: number } | null = null, low = Infinity;
    for (const wide of [0, 6, 12, 18]) for (const off of [0, 8, -8, 16, -16, 24, -24, 32, -32, 42, -42, 52, -52]) {
      const yaw = across + off * RAD, fov = Math.min(64, S.fov + wide);
      for (let size = S.most; size > S.least; size *= 0.94) {
        const c = aimAt(M, { x: S.x, y: S.y, size, yaw, fov, aspect: A }), P = project(c, A, 1, p), Q = project(c, A, 1, q);
        if (!P || !Q) continue;
        // (upright: his shoulders and what he carries, not his head alone, stay in)
        const wide2 = this.tall ? 0.43 : 0.2, xs = [P, Q].map((h) => [h.x / A - (wide2 * h.k) / A, h.x / A + (wide2 * h.k) / A]);
        if (Math.min(xs[0][0], xs[1][0]) < S.edge || Math.max(xs[0][1], xs[1][1]) > 1 - S.edge || Math.min(P.y, Q.y) < 0.16 || Math.max(P.y, Q.y) > 0.66) continue;
        // how much of each face there is: they look at each other
        const face = (h: Vec3, o: Vec3) => { const u = Math.hypot(o[0] - h[0], o[2] - h[2]) || 1, v = Math.hypot(c.pos[0] - h[0], c.pos[2] - h[2]) || 1; return ((o[0] - h[0]) * (c.pos[0] - h[0]) + (o[2] - h[2]) * (c.pos[2] - h[2])) / (u * v); };
        const lap = Math.abs(P.x - Q.x) < 0.36 * Math.min(P.k, Q.k) ? 4 : 0;
        const cost = this.cost(c, [p, q], [a, b]) + this.back(a, c.pos) + lap + (S.most - size) * (0.9 / S.most) + Math.abs(off) * 0.003 + wide * 0.022 + Math.max(0, 0.24 - face(p, q)) * 1.6 + Math.max(0, -0.5 - face(q, p)) * 3;
        if (cost < low) { low = cost; best = { yaw, fov, size }; }
        break;
      }
    }
    if (!best || low > 7) return null;
    const g = best;
    if (this.back(a, aimAt(M, { x: S.x, y: S.y, size: g.size, yaw: g.yaw, fov: g.fov, aspect: A }).pos) > 1.5) return this.alone(a, "over");
    return (_t, k) => { const x = this.heads.get(a) ?? p, y = this.heads.get(b) ?? q; return aimAt(mix(x, y, 0.5), { x: S.x, y: S.y, size: g.size * (1 + (k - 1) * 0.6), yaw: g.yaw, fov: g.fov, aspect: this.aspect() }); };
  }

  /** Somebody on his own, or not looking at the one he talks to: from in front of him, a little to one side. `him`: the one
   *  he talks to is much higher or lower, and it is seen from nearer his height. */
  private readonly stood = new Map<string, number[]>();
  private alone(id: string, size: Size, him?: Vec3): Draw | null {
    const head = this.heads.get(id), scr = talkScreen(this.box.w, this.box.h), A = this.aspect(), F = ALONE[scr][size];
    if (!head) return null;
    const by = this.bodyYaw(id) ?? this.side + Math.PI, fy = this.faceYaw(id) ?? by, look = him ? yawOf(head, him) : by + wrap(fy - by) * 0.6;
    const rise = him ? Math.max(-0.34, Math.min(0.2, Math.atan2(head[1] - him[1], Math.hypot(head[0] - him[0], head[2] - him[2]) + 0.6))) : 0;
    let best: { yaw: number; fov: number; x: number; near: number } | null = null, low = Infinity;
    // (filmed twice running from one side: the third time from the other)
    const past = this.stood.get(id) ?? [], again = past.length > 1 && Math.abs(wrap(past[0] - past[1])) < 0.3 ? past[1] : 0;
    // (his face to a wall: nearer, and if need be further round)
    for (const near of [1, 1.3]) for (const wide of [0, 6, 12, 20]) {
      if (near > 1 && low < 3) break;
      for (const off of [-24, 24, -34, 34, -14, 14, -46, 46, -60, 60, 0, -76, 76, -95, 95]) {
        const yaw = look + Math.PI + off * RAD, fov = Math.min(62, F.fov + wide);
        // he looks across the picture: more room in front of his nose
        const across = Math.sin(look - (yaw + Math.PI)), x = Math.abs(across) < 0.1 ? 0.5 : across > 0 ? F.x : 1 - F.x;
        const p = aimAt(head, { x, y: F.y, size: (scr === "tall" ? F.size * A : F.size) * near, yaw, rise, fov, aspect: A });
        const c = this.cost(p, [head], [id]) + (near - 1) + this.back(id, p.pos) + wide * 0.03 + Math.abs(Math.abs(off) - 26) * 0.012 + (1 - Math.cos(yaw - this.side)) * 0.5 + (again && Math.abs(wrap(yaw - again)) < 0.3 ? 0.16 : 0);
        if (c < low) { low = c; best = { yaw, fov, x, near }; }
      }
    }
    if (!best) return null;
    const b = best; this.stood.set(id, [...past, b.yaw].slice(-2));
    return (_t, k) => { const h = this.heads.get(id) ?? head, a = this.aspect(); return aimAt(h, { x: b.x, y: F.y, size: (this.tall ? F.size * a : F.size) * b.near * k, yaw: b.yaw, rise, fov: b.fov, aspect: a }); };
  }

  /** Two or more who sit side by side, or stand about: all their faces in one picture. */
  private several(ids: string[]): Draw | null {
    const who = ids.filter((i) => this.heads.has(i));
    if (!who.length) return null;
    if (who.length === 1) return this.alone(who[0], "over");
    const scr = talkScreen(this.box.w, this.box.h), S = SEVERAL[scr], A = this.aspect(), H = who.map((i) => this.heads.get(i)!);
    const M: Vec3 = [0, 1, 2].map((i) => H.reduce((s, h) => s + h[i], 0) / H.length) as Vec3;
    let sx = 0, sz = 0;
    for (const i of who) { const y = this.bodyYaw(i); if (y !== null) { sx += Math.sin(y); sz += Math.cos(y); } }
    const face = Math.hypot(sx, sz) > 0.3 ? Math.atan2(sx, sz) : this.side + Math.PI;
    let best: { yaw: number; fov: number; size: number } | null = null, low = Infinity;
    for (const wide of [0, 6, 12, 20]) for (const off of [0, -14, 14, -26, 26, -38, 38, -52, 52, -68, 68, -84, 84]) {
      const yaw = face + Math.PI + off * RAD, fov = Math.min(66, S.fov + wide);
      for (let size = S.most; size > 0.035; size *= 0.92) {
        const p = aimAt(M, { x: (S.l + S.r) / 2, y: S.y, size, yaw, fov, aspect: A });
        const q = H.map((h) => project(p, A, 1, h));
        if (q.some((x) => !x) || Math.min(...q.map((x) => x!.x / A - (0.19 * x!.k) / A)) < S.l - 0.17 || Math.max(...q.map((x) => x!.x / A + (0.19 * x!.k) / A)) > S.r + 0.17) continue;
        // nobody's head behind another's
        let lap = 0;
        for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) if (Math.abs(q[i]!.x - q[j]!.x) < 0.34 * Math.min(q[i]!.k, q[j]!.k)) lap += 2;
        // nobody talks with the back of his head
        const back = who.reduce((sum, i, n) => sum + Math.max(0, this.turned(i, p.pos) - (n ? 1.65 : 1.15)) * (n ? 1.8 : 2.4), 0);
        const c = this.cost(p, H, who) + lap + back + (S.most - size) * 12 + wide * 0.02 + Math.abs(off) * 0.004 + (1 - Math.cos(yaw - this.side)) * 0.4;
        if (c < low) { low = c; best = { yaw, fov, size }; }
        break;
      }
    }
    if (who.length === 2 && (low > 2 || (best && this.behind(who[0], best, M, S, A)))) return this.alone(who[0], "over"); // (no way to have both faces: him who speaks, then)
    if (!best) return null;
    const b = best;
    return (_t, k) => {
      const h = who.map((i) => this.heads.get(i)!), m: Vec3 = [0, 1, 2].map((i) => h.reduce((s, x) => s + x[i], 0) / h.length) as Vec3;
      return aimAt(m, { x: (S.l + S.r) / 2, y: S.y, size: b.size * (1 + (k - 1) * 0.6), yaw: b.yaw, fov: b.fov, aspect: this.aspect() });
    };
  }

  private behind(id: string, g: { yaw: number; fov: number; size: number }, at: Vec3, S: { l: number; r: number; y: number }, aspect: number): boolean {
    return this.back(id, aimAt(at, { x: (S.l + S.r) / 2, y: S.y, size: g.size, yaw: g.yaw, fov: g.fov, aspect }).pos) > 1.5;
  }

  /** A thing, big enough to read, a little from above. */
  private thing(a: Extract<Ask, { on: "thing" }>): Draw | null {
    const at0 = a.at();
    if (!at0) return null;
    const A = this.aspect(), span = a.span ?? 0.62, rise = a.rise ?? 0.42, tall = this.tall;
    const o = (yaw: number, p: Vec3): CamPose => aimAt(p, { x: tall ? 0.5 : 0.42, y: 0.42, size: tall ? (0.36 * A) / span : 0.36 / span, yaw, rise: -rise, fov: 36, aspect: A });
    const base = a.from !== undefined ? a.from * RAD : this.side;
    let yaw = base, low = Infinity;
    for (const off of [0, 18, -18, 36, -36, 58, -58, 90, -90, 180]) { const c = this.cost(o(base + off * RAD, at0), [at0], []) + Math.abs(off) * 0.02; if (c < low) { low = c; yaw = base + off * RAD; } }
    let was = at0, last = this.t;
    return (t, k) => {
      const p = a.at() ?? was;
      was = mix(was, p, ease(Math.max(0, Math.min(0.25, t - last)), 0.25)); last = t;
      const c = o(yaw, was);
      return { ...c, fov: c.fov / (1 + (k - 1) * 0.8) };
    };
  }
}
