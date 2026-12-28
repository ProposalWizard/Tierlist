/**
 * THE CAMERA OF A LIVE TALK (Harry, 25 Dec 2026: "weird angles", "too zoomed", talks are "screenshots while people are
 * talking"). It listens to the same cues as the people (talkRig.ts) and films them the way a film films two people
 * talking. It knows nothing about the career, so the story mode uses it as it is.
 *
 *   const cam = new TalkCamera(["you", "marv"], { side: 90 });
 *   script.tracks.push(cam.track);                       // before createDirector
 *   cam.cue({ kind: "say", who: "marv", … }, t);
 *   cam.tick(t, director, width, height);                // every frame, before director.frameSeek(t)
 *
 * The rules (docs/research/talk-scenes-2026-12-25.md; the depth: RUL-3D-012, the picture of the Rec):
 *  - it opens on the place, from a man's height on the far side of it, with the two of them in the middle and as much
 *    of it behind them as there is; then it goes over a shoulder; when the talk is over it comes back out;
 *  - whatever the shot, it turns to where there is something far behind his head, never to the nearest wall;
 *  - it only cuts when the words change, or in the silence after your answer: nobody loses the line he is reading;
 *  - it never crosses the line between two people: whoever is on the left stays on the left. You are on the right, so
 *    on a wide screen the answers lie over your back, never over a face;
 *  - your answer is said on you; how he takes it is said on him, a little closer than before;
 *  - the closest shot is kept for the line that matters (`big`), with a slow push;
 *  - on one man it does not jump closer: it moves in, slowly;
 *  - eye level, always; the size of a face is set for the screen: a tall phone, a phone on its side, a computer.
 *
 * Where it stands is worked out from where the two heads really are, so a woman, a man in a chair or a small room needs
 * no special case: say where the face goes on the picture and how big, and the sums give the place, the aim and the
 * lens. If a wall or a cupboard is in the way it takes a wider lens, then another angle.
 */
import type { CameraTrack, ShotPreset, Vec3 } from "../cutscene/types";
import { headAt, project, type HeadSource } from "./talkHeads";
import type { TalkCue } from "./talkRig";

export type ShotSize = "wide" | "two" | "over" | "single" | "close" | "hands" | "insert" | "pov";
/** A shot asked for by name (a story's direction). `at`: what an insert looks at. */
export interface ShotWish { size: ShotSize; who?: string; other?: string; at?: Vec3 }

/** What the camera asks of the place. `blocked`: does something of the set stand between the two points (or is the
 *  first inside it)? */
export interface TalkPlace extends HeadSource {
  partAt(id: string, part: "head" | "crown" | "eyes" | "chest" | "hand.L" | "hand.R" | "feet"): Vec3 | null;
  blocked?(from: Vec3, to: Vec3): boolean;
  /** Metres of air from a point in a direction before the first thing of the set. */
  openTo?(from: Vec3, dir: Vec3): number;
}

/** The screen a talk is drawn on: a tall phone (words by his head, answers across the bottom), or a wide one (words at
 *  the bottom, answers down the right): a phone on its side, or a computer. TalkUI uses the same rule. */
export const isTall = (w: number, h: number): boolean => h > w * 1.15;
export type TalkScreen = "tall" | "flat" | "wide";
export const talkScreen = (w: number, h: number): TalkScreen => (isTall(w, h) ? "tall" : h < 560 ? "flat" : "wide");

// ── the sums ──────────────────────────────────────────────────────────────

/** Chin to hair of a grown man, metres: what a "size" is a share of the picture's height of. */
export const HEAD_TALL = 0.36;
const RAD = Math.PI / 180;
export interface CamPose { pos: Vec3; look: Vec3; fov: number }

/** The camera that puts a head at (`x`, `y`) of the picture (0..1 from the top left), `size` of its height tall, seen
 *  along `yaw` (radians, 0 = +z), from `rise` radians under it (0: at its own height). */
export function aimAt(head: Vec3, o: { x: number; y: number; size: number; yaw: number; rise?: number; fov: number; aspect: number }): CamPose {
  const T = Math.tan((o.fov * RAD) / 2), nx = (2 * o.x - 1) * T * o.aspect, ny = (1 - 2 * o.y) * T;
  const L = Math.hypot(nx, ny, 1), D = (L * HEAD_TALL) / (o.size * 2 * T), rise = o.rise ?? 0;
  const v: Vec3 = [Math.sin(o.yaw) * Math.cos(rise), Math.sin(rise), Math.cos(o.yaw) * Math.cos(rise)];
  const tilt = Math.asin(Math.max(-1, Math.min(1, (L * v[1]) / Math.hypot(1, ny)))) - Math.atan(ny);
  const pan = o.yaw + Math.atan2(nx, Math.cos(tilt) - ny * Math.sin(tilt));
  const pos: Vec3 = [head[0] - v[0] * D, head[1] - v[1] * D, head[2] - v[2] * D];
  return { pos, look: [pos[0] + Math.sin(pan) * Math.cos(tilt) * 2, pos[1] + Math.sin(tilt) * 2, pos[2] + Math.cos(pan) * Math.cos(tilt) * 2], fov: o.fov };
}

/** The lens (mm) that gives this vertical angle (the director counts in lenses: presets/camera.ts lensToFov). */
export const lensFor = (fov: number, aspect: number): number => 12 / (Math.tan((fov * RAD) / 2) * Math.min(1, aspect));

// ── the pictures ──────────────────────────────────────────────────────────

interface Frame {
  /** Where his head goes, and how tall it is (share of the picture's height). */
  x: number; y: number; size: number;
  /** Where the near man's head goes (its middle; over 1 = out of the picture), and the widest angle off the line
   *  between them it may take for that. */
  near: number; turn: number;
  /** The lens to try first; it goes wider, to 62, when the room is too small. */
  fov: number;
}
type Sized = "over" | "single" | "close";
/** Sizes for a tall phone are shares of its WIDTH (a face must read at arm's length), turned into heights below. */
const FRAMES: Record<TalkScreen, Record<Sized, Frame>> = {
  tall: {
    over: { x: 0.42, y: 0.35, size: 0.35, near: 1.14, turn: 42, fov: 48 },
    single: { x: 0.46, y: 0.36, size: 0.43, near: 1.6, turn: 46, fov: 46 },
    close: { x: 0.48, y: 0.37, size: 0.56, near: 2, turn: 50, fov: 42 },
  },
  flat: {
    over: { x: 0.36, y: 0.37, size: 0.29, near: 0.86, turn: 46, fov: 36 },
    single: { x: 0.38, y: 0.38, size: 0.36, near: 1.1, turn: 48, fov: 34 },
    close: { x: 0.4, y: 0.4, size: 0.46, near: 1.25, turn: 50, fov: 30 },
  },
  wide: {
    over: { x: 0.37, y: 0.35, size: 0.23, near: 0.85, turn: 48, fov: 36 },
    single: { x: 0.39, y: 0.36, size: 0.29, near: 1.1, turn: 48, fov: 34 },
    close: { x: 0.41, y: 0.39, size: 0.39, near: 1.25, turn: 50, fov: 30 },
  },
};
/** Both of them: where the two heads go, and how small a head may get. */
const BOTH: Record<TalkScreen, { left: number; right: number; y: number; least: number; most: number; fov: number }> = {
  tall: { left: 0.27, right: 0.74, y: 0.36, least: 0.062, most: 0.13, fov: 46 },
  flat: { left: 0.33, right: 0.64, y: 0.33, least: 0.12, most: 0.24, fov: 38 },
  wide: { left: 0.34, right: 0.63, y: 0.33, least: 0.11, most: 0.2, fov: 38 },
};
/** The place with the two of them in it: where their middle goes, how big a head may be, and the lens. */
const OPENS: Record<TalkScreen, { x: number; y: number; least: number; most: number; best: number; sizes: number; fov: number[] }> = {
  tall: { x: 0.5, y: 0.4, least: 0.036, most: 0.092, best: 0.062, sizes: 6, fov: [56, 64, 70] },
  flat: { x: 0.47, y: 0.38, least: 0.07, most: 0.17, best: 0.115, sizes: 4, fov: [44, 52, 60] },
  wide: { x: 0.47, y: 0.38, least: 0.06, most: 0.15, best: 0.1, sizes: 4, fov: [42, 50, 58] },
};
/** Metres of air behind a head that are as good as any. */
const AIR = 9;
const LENSES = [0, 5, 10, 16, 22, 28];
/** The widest lens (degrees up and down): on a tall phone the picture is narrow, so a wide one still draws straight. */
const WIDEST = 62, WIDEST_TALL = 72;
/** Nearer than this to anybody's head the lens is in his ear (m). */
const ELBOW = 0.46;

const PRESET: Record<ShotSize, ShotPreset> = { wide: "wide", two: "two-shot", over: "ots", single: "medium", close: "close", hands: "insert", insert: "insert", pov: "pov" };

interface Shot {
  size: ShotSize;
  /** Whose shot it is; for two and wide: null (the middle of the two). */
  who: string | null; other: string | null;
  /** Set when it was cut to: seen along this way, with this lens, this far under his eyes. */
  yaw: number; fov: number; rise: number;
  x: number; y: number; tall: number;
  /** A place that does not move with anybody (an insert). */
  fixed?: CamPose;
}

const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const yawOf = (a: Vec3, b: Vec3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);
const smooth = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };

export interface TalkCameraOptions {
  /** Which way the camera looks at the two of them from their own side of the room (degrees, 0 = +z). It stays on that
   *  side of everybody. Not given: the side with more room is found at the start. */
  side?: number;
  /** Who is "you" (kept on the right of the picture when `side` is not given). */
  you?: string;
  /** The camera stays in here (m). Default: what the director says about the set. */
  bounds?: { min: Vec3; max: Vec3 } | null;
  /** Seconds before the first over-the-shoulder shot at least (he is still walking up). */
  opening?: number;
  /** Cuts only: no drift, no push (reduced motion). */
  still?: boolean;
  /** Where people will stand once they have walked up: the opening picture is made for that. */
  marks?: Record<string, { at: Vec3; yaw: number }>;
}

export class TalkCamera {
  /** Give it to the script before the director is made. */
  readonly track: CameraTrack = {
    type: "camera", at: 0, dur: 1e7, name: "talk", cut: "cut",
    shot: { preset: "two-shot", subject: { point: [0, 1.5, 0] }, fixed: { pos: [0, 1.6, 4], look: [0, 1.4, 0], lens: 30 } },
  };
  private shot: Shot | null = null;
  /** The shot asked for, to be cut to at the next frame. */
  private next: ShotWish | null = { size: "wide" };
  private from: { shot: Shot; at: number; dur: number } | null = null;
  private side: number | null;
  private readonly heads = new Map<string, Vec3>();
  private since = 0; private t = 0; private started = false; private wideAt = 0; private asked = 0;
  private pieces = 0; private speaker = ""; private deeper = 0;
  private push = { at: 0, dur: 1, to: 1 };
  private box: { w: number; h: number } = { w: 0, h: 0 };
  private bounds: { min: Vec3; max: Vec3 } | null = null;
  private place: TalkPlace | null = null;

  constructor(private readonly ids: string[], private readonly o: TalkCameraOptions = {}) {
    this.side = o.side === undefined ? null : o.side * RAD;
    this.bounds = o.bounds ?? null;
  }

  /** The room it may stand in (the director's layout().bounds). */
  setBounds(b: { min: Vec3; max: Vec3 } | null | undefined) { if (this.o.bounds === undefined) this.bounds = b ?? null; }

  /** What it is on now, for the test pages. */
  get now(): { size: ShotSize; who: string | null; since: number; yaw: number; fov: number; asked: ShotSize } | null {
    return this.shot && { size: this.shot.size, who: this.shot.who, since: this.t - this.since, yaw: this.shot.yaw / RAD, fov: this.shot.fov, asked: this.shot.size };
  }

  // ── what the talk tells it ──

  /** Something happened in the talk: which shot does it want? */
  cue(c: TalkCue, t = this.t) {
    this.t = Math.max(this.t, t);
    const on = this.next ?? (this.shot ? { size: this.shot.size, who: this.shot.who ?? undefined } : null);
    const held = t - this.since;
    if (c.kind === "say" && c.who) {
      const same = this.speaker === c.who;
      this.pieces = same && !c.first ? this.pieces + 1 : 1;
      this.speaker = c.who;
      const him = this.ids.includes(c.who);
      if (!him) return;
      // he is still walking up: stay on the two of them (the first line is said on the way)
      if (t < (this.o.opening ?? 0)) return;
      const inShot = on?.who === c.who && (on.size === "over" || on.size === "single" || on.size === "close");
      if (c.big) { this.want({ size: "close", who: c.who }); this.push = { at: t, dur: Math.max(2.5, c.seconds), to: 1.1 }; return; }
      if (!inShot) { this.want({ size: this.deeper > 1 && c.who !== "you" ? "single" : "over", who: c.who }); return; }
      // the same man goes on: after two pieces the camera moves in, it does not jump
      if (on.size === "close" && held > 1) { this.want({ size: "single", who: c.who }); return; }
      if (on.size === "over" && this.pieces >= 3) this.move({ size: "single", who: c.who }, 2.6);
      return;
    }
    if (c.kind === "react" && c.who) {
      this.deeper += 1;
      if (this.ids.includes(c.who)) this.want({ size: this.deeper > 1 || c.big ? "single" : "over", who: c.who });
      this.speaker = c.who; this.pieces = 0;
      return;
    }
    if (c.kind === "tell") {
      this.speaker = "";
      if (t < (this.o.opening ?? 0)) return;
      if (c.who && this.ids.includes(c.who)) { if (on?.who !== c.who) this.want({ size: "over", who: c.who }); return; }
      if (this.shot && t - this.wideAt > 12 && this.shot.size !== "two") this.want({ size: "two" });
      return;
    }
    if (c.kind === "ask") {
      // your turn: he waits, in the picture (never your own back alone)
      const him = this.other("you");
      if (!him || t < (this.o.opening ?? 0)) return;
      // every third time it steps back to the two of you, so nobody forgets where they are
      if (++this.asked % 3 === 0 && t - this.wideAt > 14) this.want({ size: "two" });
      else if (!on?.who || on.who === "you") this.want({ size: "over", who: him });
      return;
    }
    if (c.kind === "after") this.want({ size: "wide" });
  }

  /** A shot by name, now. */
  want(w: ShotWish) { this.next = w; this.from = null; }
  /** The same man, closer or further, without a cut. */
  move(w: ShotWish, seconds: number) {
    if (!this.shot || this.o.still || !this.place) { this.want(w); return; }
    const to = this.solve(w, this.shot.yaw);
    if (!to) return;
    this.from = { shot: this.shot, at: this.t, dur: seconds }; this.shot = to;
  }

  private other(id: string): string | null { return this.ids.find((x) => x !== id) ?? null; }

  // ── every frame ──

  tick(t: number, place: TalkPlace, w: number, h: number) {
    const dt = this.started ? Math.max(0, Math.min(0.25, t - this.t)) : 1;
    this.t = t; this.place = place;
    if (!w || !h) return;
    const turned = !!this.box.w && (isTall(w, h) !== isTall(this.box.w, this.box.h) || Math.abs(w / h - this.box.w / this.box.h) > 0.02);
    this.box = { w, h };
    const cutting = !!this.next || turned || !this.started;
    this.ids.forEach((id) => {
      const a = headAt(place, id);
      if (!a) return;
      const was = this.heads.get(id);
      // it follows a head slowly: his breathing and his nods are his, not the camera's
      const k = cutting || !was ? 1 : ease(dt, 0.9);
      this.heads.set(id, was ? [was[0] + (a.mid[0] - was[0]) * k, was[1] + (a.mid[1] - was[1]) * k, was[2] + (a.mid[2] - was[2]) * k] : a.mid);
    });
    if (!this.heads.size) return;
    this.started = true;
    if (this.side === null) this.pickSide();
    if (this.next || turned || !this.shot) {
      const wish: ShotWish = this.next ?? (this.shot ? { size: this.shot.size, who: this.shot.who ?? undefined } : { size: "two" });
      const s = this.find(wish);
      if (s) {
        this.shot = s; this.from = null;
        if (this.next) { this.since = t; if (s.size === "two" || s.size === "wide") this.wideAt = t; if (s.size !== "close") this.push = { at: t, dur: 9, to: 1.035 }; }
      }
      this.next = null;
    }
    if (this.shot) this.draw(t);
  }

  private aspect() { return this.box.w / this.box.h; }

  /** The camera for a shot as the people stand now. */
  private poseOf(s: Shot, k = 1): CamPose | null {
    if (s.fixed) return s.fixed;
    const A = this.aspect();
    let head: Vec3 | null = null;
    if (s.who) head = this.heads.get(s.who) ?? null;
    else { const [a, b] = this.pair(s.other); head = a && b ? mid(a, b) : a ?? b; }
    return head ? aimAt(head, { x: s.x, y: s.y, size: s.tall * k, yaw: s.yaw, rise: s.rise, fov: s.fov, aspect: A }) : null;
  }

  private draw(t: number) {
    const s = this.shot!, still = !!this.o.still;
    const push = still ? 1 : 1 + (this.push.to - 1) * smooth((t - this.push.at) / this.push.dur);
    let p = this.poseOf(s, s.who ? push : 1 + (push - 1) * 0.6);
    if (!p) return;
    if (this.from) {
      const k = smooth((t - this.from.at) / this.from.dur), a = this.poseOf(this.from.shot, push);
      if (k >= 1 || !a) this.from = null;
      else p = { pos: mix(a.pos, p.pos, k), look: mix(a.look, p.look, k), fov: a.fov + (p.fov - a.fov) * k };
    }
    // a man holds the camera: a few millimetres, very slow
    const sway = still ? 0 : 0.006;
    const pos: Vec3 = [p.pos[0] + Math.sin(t * 0.71) * sway, p.pos[1] + Math.sin(t * 0.53 + 1.3) * sway * 0.7, p.pos[2] + Math.sin(t * 0.61 + 2.1) * sway];
    const F = this.track.shot.fixed!;
    F.pos = this.keepIn(pos); F.look = p.look; F.lens = lensFor(p.fov, this.aspect());
    this.track.shot.preset = PRESET[s.size];
    this.track.shot.subject = s.who ? { actor: s.who, part: "head" } : { point: p.look };
  }

  private keepIn(p: Vec3): Vec3 {
    const b = this.bounds;
    return b ? [Math.max(b.min[0], Math.min(b.max[0], p[0])), Math.max(b.min[1], Math.min(b.max[1], p[1])), Math.max(b.min[2], Math.min(b.max[2], p[2]))] : p;
  }
  private inside(p: Vec3, slack = 0): boolean {
    const b = this.bounds;
    return !b || (p[0] >= b.min[0] - slack && p[0] <= b.max[0] + slack && p[1] >= b.min[1] - slack && p[1] <= b.max[1] + slack && p[2] >= b.min[2] - slack && p[2] <= b.max[2] + slack);
  }

  // ── where it stands ──

  /** The two people of a shot (their heads): `who` and the one he talks to; or the first two. */
  private pair(both: string | null): [Vec3 | null, Vec3 | null] {
    const [a, b] = both ? both.split("|") : this.ids;
    return [this.heads.get(a) ?? null, b ? this.heads.get(b) ?? null : null];
  }

  /** Is it a place a camera can stand: in the room, in nobody's ear, and does it see these heads? */
  private good(p: CamPose, see: Vec3[]): boolean {
    if (!this.inside(p.pos) && !this.anywhere) return false;
    for (const h of Array.from(this.heads.values())) if (Math.hypot(h[0] - p.pos[0], h[1] - p.pos[1], h[2] - p.pos[2]) < ELBOW) return false;
    return this.anywhere || !see.some((q) => this.place?.blocked?.(p.pos, q));
  }
  /** No place in the room will do: the nearest there is (keepIn brings it inside). */
  private anywhere = false;
  private find(w: ShotWish): Shot | null {
    const s = this.solve(w) ?? (w.who ? this.solve({ ...w, size: "over" }) : null) ?? this.solve({ size: "two" });
    if (s) return s;
    this.anywhere = true;
    const f = this.solve(w) ?? this.solve({ size: "two" }) ?? this.solve({ size: "over", who: this.ids[0] });
    this.anywhere = false;
    return f;
  }

  /** Nobody said which side of the two the camera is on: "you" on the right, unless the room says no. */
  private pickSide() {
    const you = this.o.you ?? "you", [a, b] = this.pair(null);
    if (!a || !b) { this.side = 0; return; }
    // looking along `side`, the right of the picture is (-cos, sin): put `you` there
    const first = this.ids[0] === you ? a : b, him = this.ids[0] === you ? b : a;
    const right = this.ids.includes(you) ? yawOf(him, first) : yawOf(a, b);
    const ways = [right + Math.PI / 2, right - Math.PI / 2];
    const cost = ways.map((y) => { this.side = y; const s = this.solve({ size: "two" }), o1 = this.solve({ size: "over", who: this.ids[0] }), o2 = this.ids[1] ? this.solve({ size: "over", who: this.ids[1] }) : s; return (s ? s.fov : 200) + (o1 ? o1.fov : 200) + (o2 ? o2.fov : 200); });
    this.side = cost[1] < cost[0] - 30 ? ways[1] : ways[0];
  }

  private solve(w: ShotWish, near?: number): Shot | null {
    const scr = talkScreen(this.box.w, this.box.h), A = this.aspect();
    if (w.size === "two" || w.size === "wide" || !w.who || !this.heads.has(w.who)) {
      if ((w.size === "insert" || w.size === "hands") && (w.at || w.who)) return this.insert(w);
      return (w.size === "wide" ? this.open(w, scr, A) : null) ?? this.both(w, scr, A);
    }
    if (w.size === "hands" || w.size === "insert") return this.insert(w);
    const head = this.heads.get(w.who)!, other = w.other ?? this.partner(w.who), oh = other ? this.heads.get(other) ?? null : null;
    if (w.size === "pov") {
      const from = other ? headAt(this.place!, other) : null;
      if (!from) return this.solve({ ...w, size: "single" });
      const f = 40, look: Vec3 = [head[0], head[1] - 0.12, head[2]];
      return { size: "pov", who: w.who, other, yaw: 0, fov: f, rise: 0, x: 0.5, y: 0.4, tall: 0.2, fixed: { pos: mix(from.eyes, head, 0.12), look, fov: f } };
    }
    const F = FRAMES[scr][w.size as Sized], size = scr === "tall" ? F.size * A : F.size;
    // which way is he looking on the picture? He looks towards the other man; the camera is on `side` of the two
    const line = oh ? yawOf(oh, head) : (this.side ?? 0), side = this.side ?? 0;
    // seen along `side`, is he on the left (of the other man)? Then the near man is at the right edge
    const left = oh ? -Math.cos(side) * (head[0] - oh[0]) + Math.sin(side) * (head[2] - oh[2]) < 0 : true;
    const x = left ? F.x : 1 - F.x, nearX = left ? F.near : 1 - F.near;
    // the camera turns off the line towards its own side of the room
    const dir = Math.sign(wrap(side - line)) || 1;
    let best: Shot | null = null, cost = Infinity;
    for (const wide of LENSES) {
      const fov = Math.min(WIDEST, F.fov + wide);
      if (wide && fov === Math.min(WIDEST, F.fov + LENSES[LENSES.indexOf(wide) - 1])) continue;
      for (let deg = oh ? 6 : 0; deg <= (oh ? F.turn : 24); deg += 2) {
        const yaw = oh ? line + dir * deg * RAD : side + (deg - 12) * RAD;
        if (near !== undefined && Math.abs(wrap(yaw - near)) > 12 * RAD) continue;
        const s: Shot = { size: w.size, who: w.who, other, yaw, fov, rise: 0, x, y: F.y, tall: size };
        const p = aimAt(head, { x, y: F.y, size, yaw, fov, aspect: A });
        if (!this.good(p, [head, [head[0], head[1] - 0.45, head[2]]])) continue;
        const n = oh ? project(p, A, 1, oh) : null, nx = n ? n.x / A : left ? 2 : -1;
        // the near man where he should be (a little further out is fine, further in is not)
        const out = left ? nx - nearX : nearX - nx;
        // behind his head, and beside it where the picture is free
        const free = left ? -8 : 8, far = (this.air(head, yaw) + this.air(head, yaw + free * RAD)) / 2;
        const c = (out < 0 ? -out * 4 : Math.min(out, 0.6)) + wide * 0.03 + deg * 0.002 + (1 - far / AIR) * 0.55;
        if (c < cost) { cost = c; best = s; }
      }
      if (best && cost < 0.6) break;
    }
    return best;
  }

  /** Whom `who` talks to. */
  private partner(who: string): string | null {
    const me = this.heads.get(who);
    if (who !== "you" && this.heads.has("you")) return "you";
    if (this.speaker && this.speaker !== who && this.heads.has(this.speaker)) return this.speaker;
    let best: string | null = null, bd = Infinity;
    if (me) this.heads.forEach((q, id) => { if (id === who) return; const d = Math.hypot(q[0] - me[0], q[2] - me[2]); if (d < bd) { bd = d; best = id; } });
    return best;
  }

  /** Both of them in the place. */
  private both(w: ShotWish, scr: TalkScreen, A: number): Shot | null {
    const names = w.who && w.other ? `${w.who}|${w.other}` : w.who ? `${w.who}|${this.partner(w.who) ?? ""}` : null;
    const [a, b] = this.pair(names), B = BOTH[scr], side = this.side ?? 0;
    const one = a ?? b;
    if (!one) return null;
    const least = w.size === "wide" ? B.least * 0.55 : B.least, most = w.size === "wide" ? B.most * 0.6 : B.most;
    if (!a || !b) return { size: w.size, who: null, other: names, yaw: side, fov: B.fov, rise: 0, x: 0.5, y: B.y, tall: Math.min(most, least * 1.6) };
    const M = mid(a, b), line = yawOf(a, b), you = this.o.you ?? "you", first = (names?.split("|") ?? this.ids)[0];
    // from side-on round to nearly behind one of them, whichever keeps both faces in a big enough picture; the man
    // with his back to us is "you", and he does not fill it
    let best: Shot | null = null, cost = Infinity;
    for (const wide of LENSES) {
      const fov = Math.min(scr === "tall" ? WIDEST_TALL : WIDEST, B.fov + wide);
      for (const turn of [0, -8, 8, -16, 16, -24, 24, -32, 32, -40, 40, -48, 48, -56, 56, -64, 64]) {
        const base = line + (Math.sign(wrap(side - line)) || 1) * (Math.PI / 2), yaw = base + turn * RAD;
        // the size that puts the two heads at left and right: tried from big to small
        for (let size = most; size >= least * 0.99; size *= 0.93) {
          const p = aimAt(M, { x: (B.left + B.right) / 2, y: B.y, size, yaw, fov, aspect: A });
          const pa = project(p, A, 1, a), pb = project(p, A, 1, b);
          if (!pa || !pb) continue;
          const xs = [pa.x / A, pb.x / A].sort((m, n) => m - n), rad = 0.19;
          // (a head's own half width inside the picture, on both sides)
          const wide1 = (rad * pa.k) / A, wide2 = (rad * pb.k) / A;
          const gap = Math.max(B.left - 0.06 - xs[0], xs[1] - B.right - 0.06, 0), off = Math.max(0, 0.03 + Math.max(wide1, wide2) - Math.min(xs[0], 1 - xs[1]));
          if (gap > 0.02 || off > 0) continue;
          if (!this.good(p, [a, b])) continue;
          const bigger = Math.max(pa.k, pb.k) / Math.min(pa.k, pb.k), front = (pa.k > pb.k) === (first === you);
          const c = (most - size) * 14 + Math.abs(turn) * 0.006 + wide * 0.018 + Math.max(0, bigger - 1.3) * 0.9 + (bigger > 1.12 && !front ? 0.35 : 0) + (1 - this.air(M, yaw) / AIR) * 0.6;
          if (c < cost) { cost = c; best = { size: w.size, who: null, other: names, yaw, fov, rise: 0, x: (B.left + B.right) / 2, y: B.y, tall: size }; }
          break;
        }
      }
      if (best && cost < 0.55) break;
    }
    return best;
  }

  /** How much there is to see behind a head that way (m, AIR at most): the middle of three looks, so a lamp post does not count. */
  private air(from: Vec3, yaw: number): number {
    const look = this.place?.openTo;
    if (!look) return AIR * 0.6;
    const step = Math.round(wrap(yaw) / (6 * RAD)), k = `${Math.round(from[0] * 3)} ${Math.round(from[2] * 3)} ${step}`, seen = this.airSeen.get(k);
    if (seen !== undefined) return seen;
    const d = [-5, 0, 5].map((x) => { const y = step * 6 * RAD + x * RAD; return Math.min(AIR, look.call(this.place, [from[0], from[1] - 0.05, from[2]], [Math.sin(y), 0, Math.cos(y)])); }).sort((p, q) => p - q)[1];
    this.airSeen.set(k, d);
    return d;
  }
  private readonly airSeen = new Map<string, number>();

  /** THE PLACE, with the two of them in it: somebody stood on the far side of it, looking across. It does not move with them. */
  private open(w: ShotWish, scr: TalkScreen, A: number): Shot | null {
    const names = w.who && w.other ? `${w.who}|${w.other}` : null, O = OPENS[scr], you = this.o.you ?? "you";
    const early = this.t < (this.o.opening ?? 0) + 0.5;   // he is still walking up: the picture is made for where he stops
    const spot = (id: string | undefined): { h: Vec3; f: Vec3 } | null => {
      const now = id ? this.heads.get(id) : null;
      if (!now || !this.place) return null;
      const m = this.o.marks?.[id!], a = headAt(this.place, id!);
      return m && early ? { h: [m.at[0], now[1], m.at[2]], f: [Math.sin(m.yaw * RAD), 0, Math.cos(m.yaw * RAD)] } : { h: now, f: a?.face ?? [0, 0, 1] };
    };
    const ids = names ? names.split("|") : this.ids.includes(you) ? [this.other(you) ?? you, you] : this.ids, p1 = spot(ids[0]), p2 = spot(ids[1]);
    if (!p1 || !p2) return null;
    const a = p1.h, b = p2.h, M = mid(a, b), side = this.side ?? 0, line = yawOf(a, b), way = Math.sign(wrap(side - line)) || 1;
    let best: Shot | null = null, cost = Infinity;
    for (const D of [2.7, 3.2, 3.8, 4.5, 5.4, 6.4, 7.5]) for (let deg = 0; deg < 360; deg += 10) {
      const yaw = deg * RAD, at: Vec3 = [M[0] - Math.sin(yaw) * D, M[1] + 0.06, M[2] - Math.cos(yaw) * D];
      if (!this.inside(at)) continue;
      for (const fov of O.fov) {
        // the two of them a little above the middle, more floor than ceiling
        const p = aimAt(M, { x: O.x, y: O.y, size: HEAD_TALL / (2 * Math.tan((fov * RAD) / 2) * D), yaw, fov, rise: -0.012, aspect: A });
        const pa = project(p, A, 1, a), pb = project(p, A, 1, b);
        if (!pa || !pb) continue;
        const xa = pa.x / A, xb = pb.x / A, size = (HEAD_TALL * (pa.k + pb.k)) / 2, edge = Math.min(xa, 1 - xa, xb, 1 - xb) - (0.2 * Math.max(pa.k, pb.k)) / A;
        if (edge < 0.04 || size < O.least || size > O.most || Math.abs(xa - xb) < (0.24 * Math.max(pa.k, pb.k)) / A) continue;
        const cam = (q: Vec3, f: Vec3) => { const d: Vec3 = [p.pos[0] - q[0], 0, p.pos[2] - q[2]], l = Math.hypot(d[0], d[2]) || 1; return (f[0] * d[0] + f[2] * d[2]) / l; };
        // his face to us, your back or your side; the same side of the two as the rest of the talk; not from the door frame
        const c = (1 - this.air(M, yaw) / AIR) * 1.1 + Math.max(0, 0.5 - cam(a, p1.f)) * 0.5 + Math.max(0, cam(b, p2.f) - 0.6) * 0.3
          + (Math.sign(wrap(yaw - line)) === way ? 0 : 0.35) + Math.abs(size - O.best) * O.sizes + (xb < xa ? 0.2 : 0) + (fov - O.fov[0]) * 0.01;
        if (c >= cost || !this.good(p, [a, b, [a[0], a[1] - 0.5, a[2]]])) continue;
        cost = c; best = { size: "wide", who: null, other: names, yaw, fov, rise: 0, x: O.x, y: O.y, tall: size, fixed: p };
      }
    }
    return best;
  }

  /** A thing, or somebody's hands. */
  private insert(w: ShotWish): Shot | null {
    let at = w.at ?? null;
    if (!at && w.who && this.place) { const l = this.place.partAt(w.who, "hand.L"), r = this.place.partAt(w.who, "hand.R"); at = l && r ? mid(l, r) : l ?? r; }
    if (!at) return null;
    const A = this.aspect(), tall = talkScreen(this.box.w, this.box.h) === "tall";
    // the thing in the upper middle, about 60 cm of the world across
    let best: Shot | null = null;
    for (const deg of [0, 18, -18, 36, -36, 60, -60]) {
      const p = aimAt(at, { x: tall ? 0.5 : 0.42, y: 0.4, size: tall ? 0.36 * A / 0.62 : 0.36 / 0.6, yaw: (this.side ?? 0) + deg * RAD, rise: -0.42, fov: 38, aspect: A });
      const s: Shot = { size: "insert", who: null, other: null, yaw: 0, fov: 38, rise: 0, x: 0.5, y: 0.4, tall: 0.3, fixed: p };
      best ??= s;
      if (this.good(p, [at])) return s;
    }
    return best;
  }
}

function mix(a: Vec3, b: Vec3, k: number): Vec3 { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
