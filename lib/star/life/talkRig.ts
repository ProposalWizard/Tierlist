/**
 * LIVE PEOPLE IN A TALK (Harry, 25 Dec 2026: "faces never react", talks are "screenshots while people are talking").
 *
 * A cut scene is written before it plays. A talk is not: nobody knows what you will answer. So the people of a talk are
 * played live: the words say what happens as it happens (a TalkCue), and this rig turns it into faces, eyes, heads,
 * hands and feet, on tracks the cut-scene director reads every frame.
 *
 *   const rig = new TalkRig([{ id: "you" }, { id: "marv" }]);
 *   script.tracks.push(...rig.tracks);                      // before createDirector
 *   rig.cue({ kind: "say", who: "marv", … }, t);            // as each line lands
 *   rig.tick(t, director); director.frameSeek(t);           // every frame, t only goes up
 *
 * It knows nothing about the career, so the story mode uses it as it is. Any number of people.
 *
 * What it does, and the numbers behind it (docs/research/talk-scenes-2026-12-25.md):
 *  - the one who talks looks away as he starts, back at you about 0.7 s in and at the end; the one who listens looks
 *    at him most of the time; nobody holds a look longer than about 3 to 5 s;
 *  - eyes go first, the head follows a third of a second later and less far;
 *  - the listener's face answers the speaker's about 0.4 s behind; your answer is taken about 0.3 s after you say it;
 *  - a face comes up quickly, holds while the line is said, then falls to under half of it, never to nothing; strong news
 *    is a start first (brows up, eyes wide, a third of a second) and then the feeling;
 *  - the chest, the shoulders and the head say the same thing as the face, a little later (talkFace.ts BEARING);
 *  - everybody shifts his weight from one leg to the other every 5 to 11 s, and never at the same moment.
 */
import type { BodyPart, ClipTrack, FaceTrack, LookTrack, MoveTrack, PoseHold, PoseTrack, SpeakTrack, Track, Vec3 } from "../cutscene/types";
import { wander } from "../cutscene/fluid";
import { hashStr, rng, smooth, type Rng } from "../cutscene/math";
import { TALK_STEP } from "../cutscene/perform3d";
import { headAt } from "./talkHeads";
import { BEARING, blendFace, FACE_NUMBERS, FACE_PACE, type FaceNumbers } from "./talkFace";
import type { ActName, FaceName, TalkFeel } from "./talkFeel";

/** Something that happens in a talk (components/star/talk/talkStage.ts sends them; the story mode sends its own). */
export interface TalkCue {
  /** Counts up. */
  n: number;
  /** tell: a caption, nobody speaks · say: `who` speaks · ask: your answers are up · react: `who` takes what was
   *  just said · after: it is over, the last picture of it. */
  kind: "tell" | "say" | "ask" | "react" | "after";
  /** "you", a person's id, or "" (nobody). */
  who: string;
  text: string;
  /** How long the words will be up at a slow reader's speed. */
  seconds: number;
  feel: TalkFeel | null;
  /** The line this whole moment turns on: closer, slower. */
  big?: boolean;
  /** What the listener is about to make of it (say): it starts to show on him before the line is over. */
  takes?: TalkFeel | null;
  /** The first cue of a new exchange (he has just heard your answer, or it is the start). */
  first?: boolean;
}

export interface RigPerson {
  id: string;
  /** The clip his body rests on (looped). Default: his own standing idle. Sitting: "sit-listen". */
  rest?: string;
  /** What his body may do while he talks (one is picked each time). Default "talk" and "idle-talk"; sitting "sit-talk". */
  talk?: string[];
  /** Sitting: nothing that needs legs or hips. */
  seated?: boolean;
  /** Something in his hands (a phone, a mug): nothing that needs hands. */
  handsFull?: boolean;
  /** How he stands about while others talk, the likeliest first (story mode). Unset: no habit of his own. */
  habit?: readonly PoseHold[];
  /** He wears a jacket: his arms stay under his shoulders (it tears at the armpit when they go up). */
  jacket?: boolean;
  /** Where he stands and which way (yaw, degrees), and the free floor behind him (m): he may take a step back. */
  at?: Vec3; yaw?: number; room?: number;
  /** Who he looks at when nobody speaks: an id, or a point in the place. Default: the nearest other person. */
  eyesOn?: string | Vec3;
}

/** What the rig can see: the director, or anything that can say where a body part is (and where the camera is). */
export interface RigEyes { partAt(id: string, part: BodyPart): Vec3 | null; cameraPose?(): { pos: Vec3 } }

const FAR = 1e7, EVER = 1e8;
/** How a listener's face answers the speaker's: weaker, and not always the same one. */
const MIRROR: Partial<Record<FaceName, [FaceName, number]>> = {
  smile: ["smile", 0.7], grin: ["grin", 0.65], laughing: ["laughing", 0.7], elated: ["elated", 0.65], proud: ["smile", 0.75], smirk: ["smirk", 0.45],
  sad: ["worried", 0.7], crying: ["sad", 0.8], disappointed: ["worried", 0.55], worried: ["worried", 0.6], hurt: ["worried", 0.7], embarrassed: ["smile", 0.4], fibbing: ["doubt", 0.3], angry: ["tense", 0.85], shout: ["shocked", 0.7],
  shocked: ["worried", 0.65], tense: ["focused", 0.7], determined: ["focused", 0.8], focused: ["focused", 0.5], doubt: ["tense", 0.6],
};
/** The faces nobody can hold: what each settles into. */
const SETTLES: Partial<Record<FaceName, FaceName>> = { laughing: "grin", elated: "grin", shocked: "worried", shout: "angry", crying: "sad" };
/** News that is taken with a start before the feeling comes. */
const STARTLES = new Set<FaceName>(["elated", "sad", "crying", "angry", "disappointed", "worried", "hurt"]);
/** Feelings that are swallowed. */
const GULPS = new Set<FaceName>(["sad", "crying", "hurt", "embarrassed", "fibbing", "worried"]);
/** How he stands (BEARING), and the hold of the body each part of it is. */
const STANCE = { open: "bear-open", low: "bear-low", hard: "bear-hard", shy: "bear-shy" } as const;
type Stance = Record<keyof typeof STANCE | "turn" | "up" | "tip" | "sway" | "ex" | "ey", number>;

/** What each act is on the body: a hold, how long (0: as long as he speaks, "hold": until he does something else). */
const HOLD: Partial<Record<ActName, { pose: PoseHold; dur: number | "line" | "hold"; amount?: number; in?: number; out?: number; hands?: boolean; legs?: boolean }>> = {
  nod: { pose: "nod", dur: 1.6 },
  shake: { pose: "head-shake", dur: 2.1 },
  shrug: { pose: "shrug", dur: 1.25, in: 0.2, out: 0.45, hands: true },
  "arms-folded": { pose: "fold-arms", dur: "hold", in: 0.6, out: 0.5, hands: true },
  "hands-on-hips": { pose: "hands-on-hips", dur: "hold", in: 0.55, out: 0.5, hands: true, legs: true },
  "head-down": { pose: "head-down", dur: "line", amount: 0.7, in: 0.6, out: 0.7 },
  "hands-on-head": { pose: "hands-on-head", dur: 2.4, in: 0.45, out: 0.6, hands: true },
  "lean-in": { pose: "lean-in", dur: "line", amount: 0.4, in: 0.6, out: 0.8 },
  "lean-back": { pose: "lean-back", dur: "line", amount: 0.6, in: 0.35, out: 0.8 },
  point: { pose: "jab", dur: "line", in: 0.28, out: 0.45, hands: true },
  "open-hands": { pose: "open-hands", dur: "line", in: 0.35, out: 0.5, hands: true },
  "palm-out": { pose: "palm-out", dur: 1.7, in: 0.28, out: 0.45, hands: true },
  "rub-neck": { pose: "neck-rub", dur: 2.3, in: 0.5, out: 0.55, hands: true },
  chin: { pose: "chin-rub", dur: "hold", in: 0.55, out: 0.5, hands: true },
  laugh: { pose: "laugh", dur: 2.4, in: 0.15, out: 0.4 },
  sigh: { pose: "sigh", dur: 2.6, in: 0.1, out: 0.3 },
  clap: { pose: "applaud", dur: 1.9, in: 0.3, out: 0.4, hands: true },
  wave: { pose: "palm-out", dur: 1.3, in: 0.25, out: 0.4, hands: true },
  count: { pose: "one-finger", dur: "line", in: 0.28, out: 0.45, hands: true },
  "hand-on-heart": { pose: "hand-on-heart", dur: "line", in: 0.4, out: 0.5, hands: true },
};
/** With no hands free, or in a chair, he does the nearest thing his head and back can do. */
const IN_A_JACKET: Partial<Record<ActName, ActName>> = { "hands-on-head": "rub-neck", wave: "palm-out" };
const INSTEAD: Partial<Record<ActName, ActName>> = {
  shrug: "shake", "arms-folded": "lean-back", "hands-on-hips": "lean-back", "hands-on-head": "head-down", point: "lean-in", "open-hands": "none", "palm-out": "lean-back", "rub-neck": "head-down", chin: "none", clap: "nod", wave: "nod", count: "none", "hand-on-heart": "nod",
};

interface Person {
  who: RigPerson; dice: Rng;
  clips: ClipTrack[]; poses: PoseTrack[]; moves: MoveTrack[]; speak: SpeakTrack; head: LookTrack; eyes: LookTrack;
  /** The faces on him now and how strong; and all of them together, as the drawn head takes it. */
  faces: Map<FaceName, number>; numbers: FaceNumbers; goal: FaceNumbers; faceSeed: number;
  /** The next swallow starts at. */
  gulp: number;
  /** The face he is making: since when, how strong while it holds, until when, what it falls to; a start before it until … */
  face: { name: FaceName; at: number; peak: number; until: number; rest: number; start: number };
  /** How he stands with it, and the body's holds that show it. */
  stance: Stance; bear: PoseTrack[]; tips: PoseTrack[];
  /** Who or what he looks at; the head's own point follows it slowly. */
  on: string | Vec3 | null; aim: Vec3 | null;
  /** The eyes leave: from, to, which way (−1..1 his left, up), how much of it the head joins in with. */
  away: { from: number; to: number; x: number; y: number; head: number } | null; nextAway: number;
  gx: number; gy: number;
  speaks: [number, number];
  /** Weight: which leg, when next. */
  leg: 1 | -1; nextShift: number;
  /** Steps back from his mark (0 or 1). */
  back: number;
  lastAct: ActName; held: PoseTrack | null;
  root: Vec3 | null;
}

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** How far a value moves towards its goal in `dt` when it takes about `tau` seconds. */
const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);

export class TalkRig {
  /** Give these to the script before the director is made. The rig changes them as the talk goes. */
  readonly tracks: Track[] = [];
  private readonly people = new Map<string, Person>();
  private readonly dice: Rng;
  private later: { at: number; do: () => void; soft: boolean }[] = [];
  private t = 0;
  private started = false;
  private speaker: string | null = null;
  /** Where the camera is: a head turns and tips towards its side, so the face is seen. */
  private lens: Vec3 | null = null;

  constructor(people: RigPerson[], o: { seed?: number } = {}) {
    this.dice = rng((o.seed ?? 7) * 7919 + 13);
    people.forEach((who, i) => {
      const id = who.id, dice = rng(hashStr(id) + (o.seed ?? 7));
      const slot = (k: number) => FAR + i * 1000 + k;
      const rest = who.rest ?? (who.seated ? "sit-listen" : "idle");
      const base: ClipTrack = { type: "clip", actor: id, at: 0, clip: rest, loop: true };
      // (the moves first: the director stops at the first track of his that has not started)
      const moves = [0, 1, 2].map((k): MoveTrack => ({ type: "move", actor: id, at: slot(k), dur: 0.01, path: [[0, 0, 0]], gait: "none" }));
      const clips = [0, 1, 2, 3].map((k): ClipTrack => ({ type: "clip", actor: id, at: slot(10 + k), clip: rest, loop: true }));
      const poses = Array.from({ length: 10 }, (_, k): PoseTrack => ({ type: "pose", actor: id, at: slot(20 + k), dur: 0.01, pose: "stand" }));
      const speak: SpeakTrack = { type: "speak", actor: id, at: slot(40), dur: 0.01 };
      const head: LookTrack = { type: "look", actor: id, at: 0, dur: EVER, target: { actor: id, local: [0, 1.7, 4] }, amount: 0, blendIn: 0.01, blendOut: 0.01 };
      const eyes: LookTrack = { type: "look", actor: id, at: 0, dur: EVER, target: { actor: id, local: [0, 1.7, 4] }, amount: 0.02, blendIn: 0.01, blendOut: 0.01 };
      const numbers: FaceNumbers = { ...FACE_NUMBERS.neutral };
      const face: FaceTrack = { type: "face", actor: id, at: 0, dur: EVER, expression: "neutral", amount: 0, blendIn: 0.01, numbers };
      const always = (pose: PoseHold): PoseTrack => ({ type: "pose", actor: id, at: 0, dur: EVER, pose, amount: 0, blendIn: 0.001, blendOut: 0.001 });
      const bear = Object.values(STANCE).map(always), tips = (["tip-left", "tip-right", "uneven-left", "uneven-right"] as const).map(always);
      this.tracks.push(base, head, eyes, face, ...bear, ...tips, ...moves, ...clips, ...poses, speak);
      this.people.set(id, {
        who, dice, clips, poses, moves, speak, head, eyes, numbers, goal: { ...FACE_NUMBERS.neutral }, gulp: FAR, bear, tips, faces: new Map(), faceSeed: hashStr(id) % 97,
        stance: { open: 0, low: 0, hard: 0, shy: 0, turn: 0, up: 0, tip: 0, sway: 0, ex: 0, ey: 0 },
        face: { name: "neutral", at: 0, peak: 0, until: 0, rest: 0, start: 0 }, on: who.eyesOn ?? null, aim: null,
        away: null, nextAway: dice.range(2, 4.5), gx: 0, gy: 0, speaks: [-1, -1],
        leg: dice.chance(0.5) ? 1 : -1, nextShift: dice.range(0.6, 4), back: 0, lastAct: "none", held: null, root: who.at ? [...who.at] as Vec3 : null,
      });
    });
  }

  // ── what a talk asks for ──

  /** Something happened in the talk. */
  cue(c: TalkCue, t = this.t) {
    this.t = Math.max(this.t, t);
    this.later = this.later.filter((x) => !x.soft);
    const me = this.people.get(c.who) ?? null;
    if (c.kind === "say") {
      this.hush(t, c.who);
      this.speaker = c.who;
      const words = c.text.split(/\s+/).filter(Boolean).length, long = Math.min(Math.max(0.7, c.seconds), 0.35 + words * 0.29);
      const f = c.feel ?? { face: "neutral" as FaceName, amount: 0.3, act: "none" as ActName, how: "say" as const };
      if (me) {
        me.speaks = [t, t + long];
        Object.assign(me.speak, { at: t + 0.08, dur: long - 0.1 });
        me.on = this.addressed(c.who);
        this.setFace(me, f.face, f.amount * (c.big ? 1.2 : 1), t, long + 0.3);
        this.play(me, f, t, long);
        // he starts with his eyes off you and brings them back (not on a short line, an order or a shout)
        if (long > 1.9 && f.how !== "shout" && !["angry", "shout", "determined"].includes(f.face)) this.lookAway(me, t + 0.05, me.dice.range(0.6, 0.95), 0.25);
        else me.nextAway = Math.max(me.nextAway, t + long + 0.6);
        // long lines: once more in the middle, never in the last half second
        if (long > 3.6) this.soon(t + long * me.dice.range(0.45, 0.6), () => this.lookAway(me, this.t, me.dice.range(0.7, 1.2), 0.3));
        this.pose(me, "talk-head", t, long + 0.2, { amount: f.how === "quiet" ? 0.5 : f.how === "shout" ? 1.35 : 0.9, in: 0.3, out: 0.4 });
      }
      this.people.forEach((p) => {
        if (p === me) return;
        p.on = me ? c.who : p.on;
        p.nextAway = Math.max(p.nextAway, t + 1.2);
        const m = MIRROR[f.face];
        this.soon(t + p.dice.range(0.35, 0.6), () => this.setFace(p, m?.[0] ?? "focused", (m?.[1] ?? 0.3) * Math.min(1, f.amount + 0.35), this.t, long));
        // he sees where it is going before the line is over: half of what he is about to feel, in his eyes and his brows
        if (c.takes && c.takes.face !== "neutral") { const T = c.takes; this.soon(t + long * p.dice.range(0.5, 0.65), () => { this.setFace(p, T.face, T.amount * 0.5, this.t, long); p.nextAway = Math.max(p.nextAway, this.t + 1.6); }); }
        // he is heard: a small nod late in a longer line
        if (long > 2.2 && !c.takes && !["angry", "shout", "sad", "crying"].includes(f.face) && p.dice.chance(0.55)) this.soon(t + long * p.dice.range(0.62, 0.8), () => this.pose(p, "nod", this.t, 1.3, { amount: 0.55 }));
        if (p.who.habit && p.dice.chance(0.3)) this.soon(t + p.dice.range(0.8, 1.6), () => this.stand(p));
        if (f.how === "shout" && p.dice.chance(0.6)) this.soon(t + 0.25, () => this.pose(p, "lean-back", this.t, 1.6, { amount: 0.45, in: 0.2, out: 0.8 }));
      });
      return;
    }
    if (c.kind === "react" && me) {
      this.hush(t);
      const f = c.feel;
      this.others(me).forEach((p) => { p.on = c.who; });
      if (f) {
        me.on = this.addressed(c.who);
        this.setFace(me, f.face, f.amount * 1.15, t, 2.4, true);
        // strong news: the breath he takes is held for a moment, and let go
        if (me.face.start > t) { this.pose(me, "bear-open", t, 1.2, { amount: 0.45, in: 0.18, out: 0.5 }); if (f.act !== "sigh" && f.act !== "laugh") this.soon(t + 1.05, () => this.pose(me, "sigh", this.t, 2.4, { amount: 0.6, in: 0.1, out: 0.4 })); }
        this.play(me, f, t, 1.9);
        if (f.act !== "look-away") me.nextAway = Math.max(me.nextAway, t + 1.6);
      }
      return;
    }
    if (c.kind === "tell") {
      this.hush(t);
      if (me && c.feel) { this.setFace(me, c.feel.face, c.feel.amount, t, Math.max(1.6, c.seconds)); this.play(me, c.feel, t, Math.min(2.6, Math.max(1.4, c.seconds))); this.others(me).forEach((p) => { p.on = c.who; }); }
      return;
    }
    // ask, after: nobody speaks. He waits for you, and waiting is something he does.
    this.hush(t);
    if (c.kind === "ask") this.people.forEach((p) => { if (p.who.id !== "you") this.soon(t + p.dice.range(1.6, 3.2), () => this.wait(p)); });
  }

  /** One thing on one person, asked for by name: a story's direction. */
  act(id: string, name: ActName, t = this.t, seconds = 1.8) { const p = this.people.get(id); if (p) this.play(p, { face: p.face.name, amount: p.face.peak, act: name, how: "say" }, t, seconds, true); }
  /** A face, and how long it holds before it falls to a third of itself. */
  feel(id: string, face: FaceName, amount = 0.7, t = this.t, seconds = 2) { const p = this.people.get(id); if (p) this.setFace(p, face, amount, t, seconds); }
  /** He looks at a person, a point, or nothing in particular (null). */
  look(id: string, on: string | Vec3 | null) { const p = this.people.get(id); if (p) { p.on = on; p.nextAway = Math.max(p.nextAway, this.t + 1.5); } }
  /** What his body rests on from now (he has sat down: "sit-listen"), and what is free. */
  rest(id: string, clip: string, how: Pick<RigPerson, "seated" | "handsFull"> = {}, t = this.t) {
    const p = this.people.get(id);
    if (!p) return;
    p.who = { ...p.who, rest: clip, ...how };
    this.drop(p, t); this.clip(p, clip, t, 0.5);
  }
  /** Every slot empty, as before the talk: a cut scene takes over from here. */
  park() {
    this.later = [];
    this.people.forEach((p) => {
      [...p.clips, ...p.poses, ...p.moves].forEach((x, i) => { x.at = FAR * 2 + i; });
      p.speak.at = FAR * 2; p.head.amount = 0; p.eyes.amount = 0; [...p.bear, ...p.tips].forEach((x) => { x.amount = 0; });
      p.faces.clear(); blendFace(p.numbers, p.faces); p.gulp = FAR;
    });
    this.parked = true;
  }
  private parked = false;

  // ── every frame ──

  /** Move everybody on to `t`. Call it before the director draws the frame. */
  tick(t: number, see: RigEyes) {
    if (this.parked) return;
    const dt = this.started ? Math.max(0, Math.min(0.25, t - this.t)) : 1;
    this.t = t; this.started = true; this.lens = see.cameraPose?.().pos ?? null;
    const due = this.later.filter((x) => x.at <= t);
    if (due.length) { this.later = this.later.filter((x) => x.at > t); due.forEach((x) => x.do()); }
    const eyes = new Map<string, Vec3>();
    this.people.forEach((_, id) => { const h = headAt(see, id); if (h) eyes.set(id, h.eyes); });
    this.people.forEach((p) => {
      this.faceOn(p, t, dt);
      this.standOn(p, t, dt, see);
      this.eyesOn(p, t, dt, eyes, see);
      if (!p.who.seated && t >= p.nextShift) this.shift(p, t);
    });
  }

  private faceOn(p: Person, t: number, dt: number) {
    const f = p.face, holds = t < f.until, starts = t < f.start;
    // it holds, then it settles: a laugh into a grin, a shock into a worry, anything else into less of itself
    const name: FaceName = starts ? "shocked" : holds ? f.name : SETTLES[f.name] ?? f.name, want = starts ? 0.6 : holds ? f.peak : f.rest;
    if (!p.faces.has(name)) p.faces.set(name, 0);
    p.faces.forEach((now, k) => {
      const goal = k === name ? want : 0, next = now + (goal - now) * ease(dt, goal > now ? 0.1 : starts ? 0.08 : 0.2);
      if (next < 0.004 && !goal) p.faces.delete(k); else p.faces.set(k, next);
    });
    const n = blendFace(p.goal, p.faces), since = t - f.at, talks = t < p.speaks[1];
    // an open mouth is a moment, not a mask: a laugh goes on and off, a gasp closes
    if (!talks && n.open > 0.3) n.open *= f.name === "laughing" && holds ? 0.62 + 0.38 * Math.abs(Math.sin(t * 8.2)) : 0.45 + 0.55 * Math.exp(-Math.max(0, since - 0.5) / 0.7);
    // brows are never still: a little drift, and up on the words that matter
    n.browUp += 0.1 * wander(t * 0.55, p.faceSeed) + (talks ? 0.5 * Math.pow(Math.max(0, wander(t * 1.5, p.faceSeed + 5)), 2) : 0);
    n.smile += 0.05 * wander(t * 0.4, p.faceSeed + 11);
    // no real face is the same on both sides
    n.browAsym += 0.16 * Math.sin(p.faceSeed) * Math.min(1, n.browUp + n.browAngry); n.smirk += 0.14 * Math.sin(p.faceSeed * 2.3) * Math.min(1.2, Math.abs(n.smile));
    const g = (t - p.gulp) / 0.75;
    n.swallow = g > 0 && g < 1 ? Math.sin(Math.PI * g) : 0;
    if (g > 0 && g < 1) n.press = Math.max(n.press, 0.7 * n.swallow);
    if (g >= 1) p.gulp = FAR;
    // the parts of it arrive one after the other (FACE_PACE)
    const N = p.numbers;
    (Object.keys(n) as (keyof FaceNumbers)[]).forEach((k) => { N[k] += (n[k] - N[k]) * ease(dt, FACE_PACE[k]); });
  }

  /** The chest, the shoulders and the way he holds his head go with his face, a little behind it. */
  private standOn(p: Person, t: number, dt: number, see: RigEyes) {
    const to: Stance = { open: 0, low: 0, hard: 0, shy: 0, turn: 0, up: 0, tip: 0, sway: 0, ex: 0, ey: 0 };
    p.faces.forEach((w, name) => {
      const b = BEARING[name];
      if (!b) return;
      for (const k of ["open", "low", "hard", "shy", "turn", "up", "tip", "sway"] as const) to[k] += (b[k] ?? 0) * w;
      // his eyes stay on whoever he looks at while the head goes off him, unless the feeling takes them too
      const back = -(b.turn ?? 0) / 0.45, level = -(b.up ?? 0) / 0.3;
      // (a dart: off you for 1.15 s, on you for 0.6, off again)
      const off = b.eyes && !(b.darts && (t - p.face.at + 0.9) % 1.75 < 0.6);
      to.ex += (off ? b.eyes![0] : back) * w; to.ey += (off ? b.eyes![1] : level) * w;
    });
    // which side of him the camera is on: his left (+1) or his right
    const sl = see.partAt(p.who.id, "shoulder.L"), sr = see.partAt(p.who.id, "shoulder.R");
    const side = this.lens && sl && sr && (this.lens[0] - (sl[0] + sr[0]) / 2) * (sl[0] - sr[0]) + (this.lens[2] - (sl[2] + sr[2]) / 2) * (sl[2] - sr[2]) < 0 ? -1 : 1;
    to.turn *= side; to.tip *= side; to.sway *= side; to.ex *= side;
    const S = p.stance;
    (Object.keys(S) as (keyof Stance)[]).forEach((k) => { S[k] += (to[k] - S[k]) * ease(dt, k === "ex" || k === "ey" ? 0.08 : Math.abs(to[k]) > Math.abs(S[k]) ? 0.17 : 0.4); });
    const free = p.who.seated ? 0.6 : 1;
    (Object.keys(STANCE) as (keyof typeof STANCE)[]).forEach((k, i) => { p.bear[i].amount = S[k] * free; });
    p.tips[0].amount = Math.max(0, S.tip); p.tips[1].amount = Math.max(0, -S.tip);
    p.tips[2].amount = Math.max(0, S.sway); p.tips[3].amount = Math.max(0, -S.sway);
  }

  private eyesOn(p: Person, t: number, dt: number, eyes: Map<string, Vec3>, see: RigEyes) {
    const id = p.who.id, mine = eyes.get(id);
    if (!mine) return;
    const on = p.on ?? this.nearest(id, eyes);
    const point = typeof on === "string" ? eyes.get(on) ?? null : on;
    // the next time his eyes leave whoever he looks at: sooner while he talks
    const talks = t < p.speaks[1];
    if (!p.away && t >= p.nextAway && !(talks && p.speaks[1] - t < 0.9)) this.lookAway(p, t, talks ? p.dice.range(0.7, 1.3) : p.dice.range(0.5, 1.0), 0.22);
    const a = p.away, off = a && t >= a.from && t < a.to;
    if (a && t >= a.to) { p.away = null; p.nextAway = t + (talks ? p.dice.range(2.2, 4) : p.dice.range(3.2, 5.2)); }
    // the eyes jump (a few hundredths of a second)
    p.gx += ((off ? a.x : 0) - p.gx) * ease(dt, 0.028); p.gy += ((off ? a.y : 0) - p.gy) * ease(dt, 0.028);
    const floor = see.partAt(id, "feet")?.[1] ?? 0, up = (see.partAt(id, "eyes")?.[1] ?? mine[1] + 0.1) - floor, d = 3;
    // (the director adds a second look's angle to where the eyes already are: 0.98 x 0.6 of it, in units of 0.45 and 0.3 rad)
    const S = p.stance, clip = (x: number) => Math.max(-1.25, Math.min(1.25, x)), ex = clip(p.gx + S.ex), ey = clip(p.gy + S.ey);
    p.eyes.target = { actor: id, local: [Math.tan(0.765 * ex) * d, up + Math.tan(0.51 * ey) * d, d] };
    if (!point) { p.head.amount = (p.head.amount ?? 0) * (1 - ease(dt, 0.4)); return; }
    // the head follows, later and less: aim at him, or part of the way to where the eyes went
    // (the director measures a look from 10 cm over his real eyes: lift what he looks at by the same, so the two are level)
    let goal: Vec3 = [point[0], point[1] + 0.1, point[2]];
    const hx = Math.tan(S.turn) + (off ? a.x * a.head : 0), hy = Math.tan(S.up) + (off ? a.y * a.head * 0.7 : 0);
    if (hx || hy) {
      const sl = see.partAt(id, "shoulder.L"), sr = see.partAt(id, "shoulder.R");
      if (sl && sr) {
        const l = Math.hypot(sl[0] - sr[0], sl[2] - sr[2]) || 1, left: Vec3 = [(sl[0] - sr[0]) / l, 0, (sl[2] - sr[2]) / l], far = Math.hypot(point[0] - mine[0], point[2] - mine[2]);
        goal = add(add(goal, left, hx * far), [0, 1, 0], hy * far);
      }
    }
    p.aim = p.aim ? mix(p.aim, goal, ease(dt, 0.2)) : goal;
    p.head.target = { point: p.aim };
    p.head.amount = (p.head.amount ?? 0) + (0.86 - (p.head.amount ?? 0)) * ease(dt, 0.25);
  }

  /** His weight goes over to the other leg. */
  private shift(p: Person, t: number) {
    const next = p.dice.range(5, 11);
    p.leg = p.leg === 1 ? -1 : 1;
    p.nextShift = t + next;
    this.pose(p, p.leg === 1 ? "weight-left" : "weight-right", t, next + 0.7, { amount: p.dice.range(0.55, 1), in: 1.1, out: 1.1 });
  }

  // ── the parts ──

  /** Something has come into his hands, or left them. */
  full(id: string, on: boolean, t = this.t) { const p = this.people.get(id); if (!p || !!p.who.handsFull === on) return; p.who.handsFull = on; if (on) this.drop(p, t); }

  /** He goes somewhere: his arms swing again. */
  loose(id: string, t = this.t) { const p = this.people.get(id); if (p) this.drop(p, t); }

  private others(p: Person): Person[] { return Array.from(this.people.values()).filter((x) => x !== p); }
  private nearest(id: string, eyes: Map<string, Vec3>): string | null {
    const me = eyes.get(id);
    let best: string | null = null, bd = Infinity;
    if (me) eyes.forEach((q, k) => { if (k === id) return; const d = Math.hypot(q[0] - me[0], q[2] - me[2]); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  /** Who `id` talks to: you, or whoever spoke before him, or the nearest. */
  private addressed(id: string): string | Vec3 | null {
    if (this.lastTo.has(id)) return this.lastTo.get(id)!;
    if (id !== "you" && this.people.has("you")) return "you";
    const p = this.people.get(id);
    return p?.who.eyesOn ?? (this.speaker && this.speaker !== id && this.people.has(this.speaker) ? this.speaker : null);
  }
  private readonly lastTo = new Map<string, string>();
  /** From now `id` talks to `to` (more than two people in the talk). null: you, or the nearest. */
  talksTo(id: string, to: string | null) { if (to) this.lastTo.set(id, to); else this.lastTo.delete(id); }

  private soon(at: number, go: () => void, soft = true) { this.later.push({ at, do: go, soft }); }

  private hush(t: number, but = "") {
    this.people.forEach((p) => {
      if (p.who.id === but || p.speaks[1] <= t) return;
      p.speaks = [p.speaks[0], t];
      p.speak.dur = Math.min(p.speak.dur, Math.max(0.01, t - p.speak.at));
    });
  }

  private setFace(p: Person, name: FaceName, amount: number, t: number, hold: number, news = false) {
    // on a phone a face is about 3 cm high: what the story calls 0.5 has to be seen
    const peak = name === "neutral" ? 0 : name === "talking" ? 1 : Math.min(1, 0.14 + Math.pow(amount, 1.25) * 1.06);
    const start = news && amount >= 0.55 && STARTLES.has(name) ? 0.3 : 0;
    p.face = { name, at: t + start, peak, until: t + start + hold, rest: peak * (SETTLES[name] ? 0.6 : 0.45), start: t + start };
    if (GULPS.has(name) && peak > 0.55) p.gulp = t + start + p.dice.range(0.9, 1.5);
  }

  private lookAway(p: Person, t: number, secs: number, head: number) {
    const side = p.dice.chance(0.5) ? 1 : -1;
    // thinking goes up or aside, feeling goes down
    const low = ["sad", "crying", "disappointed", "tense", "worried", "hurt", "embarrassed"].includes(p.face.name);
    p.away = { from: t, to: t + secs, x: side * p.dice.range(0.55, 0.95), y: low ? -p.dice.range(0.5, 0.9) : p.dice.range(-0.35, 0.35), head };
  }

  /** The body does what the line asks for. */
  private play(p: Person, f: TalkFeel, t: number, secs: number, asked = false) {
    let name = f.act;
    const talking = t < p.speaks[1];
    // the same thing twice running reads as a machine
    if (!asked && name === p.lastAct && name !== "none" && name !== "arms-folded" && name !== "hands-on-hips") name = "none";
    if (p.who.jacket) name = IN_A_JACKET[name] ?? name;
    const free = (n: ActName) => { const h = HOLD[n]; return !(h?.hands && p.who.handsFull) && !(h?.legs && p.who.seated); };
    if (!free(name)) name = INSTEAD[name] ?? "none";
    if (!free(name)) name = "none";
    p.lastAct = f.act;
    const h = HOLD[name];
    const usesHands = !!h?.hands;
    // hands: a new hold takes over from the old one; a plain line keeps folded arms folded half of the time
    if (p.held && (usesHands || (talking && p.dice.chance(0.6)))) this.drop(p, t);
    if (h) {
      const dur = h.dur === "line" ? Math.max(1.3, Math.min(3.6, secs + 0.3)) : h.dur === "hold" ? 60 : h.dur;
      const tr = this.pose(p, h.pose, t, dur, { amount: h.amount, in: h.in, out: h.out });
      if (h.dur === "hold") p.held = tr;
    }
    if (name === "look-away") { p.away = null; this.lookAway(p, t + 0.1, Math.max(1.3, secs * 0.8), 0.75); }
    if (name === "lean-back" && f.amount >= 0.45) this.step(p, t, -1);
    if (name === "lean-in" && p.back) this.step(p, t, 1);
    // the body's own clip: talking with the arms, or quiet on his idle while a hold does the hands
    const quiet = f.how === "quiet" || ["sad", "crying", "disappointed", "hurt", "embarrassed"].includes(f.face);
    const calm = !talking || usesHands || quiet || !!p.held;
    const rest = p.who.rest ?? (p.who.seated ? "sit-listen" : "idle");
    const talk = p.who.talk ?? (p.who.seated ? ["sit-talk"] : ["talk", "idle-talk"]);
    this.clip(p, calm && !p.who.seated ? rest : talking ? p.dice.pick(talk) : rest, t, 0.4, f.how === "shout" ? 1.2 : quiet ? 0.85 : 1);
    if (talking && !calm) this.soon(t + secs + 0.1, () => this.clip(p, rest, this.t, 0.6), false);
  }

  /** Waiting for you to answer. */
  private wait(p: Person) {
    if (p.held || p.who.handsFull || p.who.seated) { this.lookAway(p, this.t, 0.8, 0.3); return; }
    const cold = ["tense", "angry", "disappointed", "determined", "doubt"].includes(p.face.name);
    if (p.who.habit && p.dice.chance(cold ? 0.8 : 0.6)) { this.stand(p); return; }
    const what = p.dice.weighted<ActName>([{ w: cold ? 3 : 1.2, v: "arms-folded" }, { w: cold ? 2 : 1, v: "hands-on-hips" }, { w: p.face.name === "focused" ? 2 : 0.7, v: "chin" }, { w: 2, v: "none" }]);
    if (what === "none") { this.lookAway(p, this.t, 0.9, 0.3); return; }
    const h = HOLD[what]!;
    p.held = this.pose(p, h.pose, this.t, 60, { in: h.in, out: h.out });
  }

  /** The way he stands about: his own habit, or another when somebody here already has it. Nobody stands like the one next to him. */
  private stand(p: Person) {
    if (!p.who.habit || p.held || p.who.handsFull || p.who.seated) return;
    const had = new Set<PoseHold>(); this.others(p).forEach((o) => { if (o.held && o.held.at < FAR) had.add(o.held.pose); });
    const pose = [...p.who.habit].find((h) => !had.has(h));
    if (pose) p.held = this.pose(p, pose, this.t, 60, { in: 0.7, out: 0.55 });
  }

  /** Let go of folded arms and the like. */
  private drop(p: Person, t: number) { const h = p.held; if (h) { this.end(h, t); p.held = null; } }

  private end(x: PoseTrack, t: number) { if (x.at < FAR && x.at + x.dur > t + (x.blendOut ?? 0.35)) x.dur = Math.max(0.01, t + (x.blendOut ?? 0.35) - x.at); }

  private pose(p: Person, name: PoseHold, t: number, dur: number, o: { amount?: number; in?: number; out?: number } = {}): PoseTrack {
    // one of the same kind already going: it hands over to this one
    p.poses.forEach((x) => { if (x.pose === name) this.end(x, t); });
    const left = (x: PoseTrack) => (x.at >= FAR ? -1 : x.at + x.dur - t);
    const s = p.poses.reduce((a, b) => (left(b) < left(a) ? b : a));
    Object.assign(s, { at: t, dur, pose: name, amount: o.amount ?? 1, blendIn: o.in ?? 0.25, blendOut: o.out ?? 0.35 });
    return s;
  }

  /** Another clip on his body. The slots shift down so the newest is always the last, as the director reads them. */
  private clip(p: Person, name: string, t: number, blend: number, speed = 1) {
    const S = p.clips;
    let k = S.findIndex((x) => x.at >= FAR);
    if ((k === -1 ? S[S.length - 1] : S[k - 1])?.clip === name) return;
    if (k === -1) { for (let i = 0; i < S.length - 1; i++) Object.assign(S[i], { ...S[i + 1] }); k = S.length - 1; }
    Object.assign(S[k], { at: t, clip: name, loop: true, blendIn: blend, blendOut: 0.3, speed, from: p.dice.range(0, 6), dur: undefined, hold: undefined });
  }

  /** One step back from you, or in again. */
  private step(p: Person, t: number, dir: 1 | -1) {
    const { who, root } = p;
    if (!root || who.yaw === undefined || !who.room || who.room < TALK_STEP.far + 0.1 || who.seated) return;
    if (dir < 0 ? p.back : !p.back) return;
    const S = p.moves, last = S.filter((x) => x.at < FAR).pop();
    if (last && last.at + last.dur > t) return;
    const y = (who.yaw * Math.PI) / 180, to: Vec3 = [root[0] + Math.sin(y) * TALK_STEP.far * dir, root[1], root[2] + Math.cos(y) * TALK_STEP.far * dir];
    let k = S.findIndex((x) => x.at >= FAR);
    if (k === -1) { for (let i = 0; i < S.length - 1; i++) Object.assign(S[i], { ...S[i + 1] }); k = S.length - 1; }
    // (the director remembers a path by where it starts: a hair's difference makes it a new one)
    Object.assign(S[k], { at: t, dur: TALK_STEP.dur, from: [root[0] + (t % 97) * 1e-7, root[1], root[2]] as Vec3, path: [to], gait: "none", facing: who.yaw, ease: 1 });
    this.pose(p, dir < 0 ? "step-back" : "step-in", t, TALK_STEP.dur, { in: 0.001, out: 0.001 });
    p.root = to; p.back = dir < 0 ? 1 : 0;
    p.nextShift = Math.max(p.nextShift, t + TALK_STEP.dur + 1.2);
    void smooth;
  }
}
