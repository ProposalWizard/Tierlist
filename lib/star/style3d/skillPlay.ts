/**
 * YOUR DRIBBLE RUN IN THE 3D MATCH: the skill move your thumb made, the man it sold, and the run's marks on the grass.
 *
 * The 2D run decides everything (firstPersonDribble.ts): where you are, who is beaten, where the ball goes. This only
 * draws. A flick hands over a move (EngineFrameFigure.skill). Its clip is hand-made with the ball in it
 * (tools/skillmoves), so for that half second he goes where his own feet take him and the ball goes where his boots
 * send it, both drawn towards the 2D's spots; then the run loop takes him on from the boot he has just put down.
 * A man who goes in for it gets a clip the same way, from the moment he winds up: the wrong way, off balance, and once you
 * are past him (the run never uses him again) he gets up and runs after you, or is left sitting on the grass.
 *
 * engineView.ts asks it three things, a line each: `frame` once a frame, `step` for a man before his usual moves, and
 * `ball` before the ball is drawn. How a run looks on the pitch: tests/star/skillMoves.mts and /star-live-chances-dev.
 */
import type * as THREE from "three";
import type { EngineFrame, EngineFrameFigure, EngineFrameRun } from "../engineFrame";
import { isSold, skillMove, SOLD_PLAY } from "../skillMoves";
import { addClips, type ClipPlayer } from "../three3d/footballAnims";
import type { Person3D } from "../people3d";
import { CARRY_KICK } from "./carryKick";
import { dropOff, seenFrom } from "./keepApart";
import { clipToSide, loadSkillSet, MIRROR, nudgeAt, skillBallAt, type SkillInfo, type SkillSet } from "./skillClips";

type Three = typeof import("three");
/** What the match knows of one of its own loops: when each boot is down, and its pace (m/s). */
type LoopInfo = { plants?: SkillInfo["plants"] | null; speed?: unknown } | null | undefined;

/** The part of engineView's man this needs. */
export interface SkillBody {
  p: Person3D; play: ClipPlayer; state: string;
  /** Where he is drawn (the engine's pitch metres), his pace there, and his root's turn (0 = facing out of the goal). */
  x: number; y: number; vx: number; vy: number; yaw: number;
  pinUntil?: number;
  turn?: unknown;
  /** Just out of a sharp turn: he comes the rest of the way round no faster than a man can, for this long (s). */
  roundT?: number;
  /** He steps aside this much this frame (m): keepApart.ts. */
  aside?: { x: number; y: number };
}

export const SKILL_PLAY = {
  /** Into the move, and out of it (s). */
  fadeIn: 0.1, fadeOut: 0.18,
  /** He may trail the 2D's spot by this much (m) before he is hurried along; how hard, and at most (m/s). */
  slack: 0.5, pullS: 0.3, pullMax: 3,
  /** The ball eases from one path to the other over this long at least: into the move, and back out (s); and never
   *  gains on the path it is joining by more than this (m/s), so a long way back is a knock ahead and not a shot. */
  ballIn: 0.1, ballOut: 0.26, ballGain: 9,
  /** A plain turn: how fast the clip runs, how long the run loop takes to come up out of it, and how long he is still coming round (s). */
  turnRate: 0.85, turnOut: 0.26, turnSlow: 0.4,
  /** Running with the ball in the match (seen small, from behind): the clip starts nearer its beginning (and runs slower: carry.ts `long`). One that turns into its bigger brother carries on from where it was, up to here (s, the clips' own time: carry.ts ALIKE). */
  ownFrom: 0.4, joinAt: 0.2, joinSole: 0.15,
  /** Nobody leans further than this from upright and stays on his feet (degrees): what a clip and SHOW add up to is held to it. */
  leanMost: 32,
  /** A step-over and no more: how fast, and how long the foot that went round is down before he runs on (s). */
  feintRate: 1.2, feintStay: 0.07,
  /** How quickly the move squares up to the goal if he was running across (per second). */
  square: 7,
  /** How quickly a man you have beaten comes round to run after you (radians a second). */
  hunt: 3.2,
};

const CX = 34;
const wrap = (d: number) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
/**
 * HOW EACH MOVE IS SOLD WITH THE BODY, on top of its clip: how far over he is at each part of it. Seen from behind at a
 * phone's size a boot is a few dots; his shoulders are not. [share of the move, forward (degrees; minus: leaning back),
 * shoulders turned the way he goes, tipped the way he goes (minus: the wrong way first)].
 */
const SHOW: Record<string, readonly (readonly [number, number, number, number])[]> = {
  bodyfeint: [[0, 0, 0, 0], [0.4, 8, -26, -30], [0.6, 6, -10, -12], [0.85, 10, 22, 24], [1.2, 0, 0, 0]],
  stepover: [[0, 0, 0, 0], [0.35, -4, -12, -10], [0.55, -2, -10, -8], [0.85, 4, 14, 14], [1.2, 0, 0, 0]],
  stopgo: [[0, 0, 0, 0], [0.2, -14, 0, 0], [0.5, -12, 0, 0], [0.9, 16, 0, 0], [1.2, 0, 0, 0]],
  rainbow: [[0, 0, 0, 0], [0.3, -4, 0, 0], [0.85, 4, 0, 0], [1.2, 0, 0, 0]],
  stepburst: [[0, 0, 0, 0], [0.35, -8, -10, -16], [0.6, 6, 0, 0], [0.9, 28, 0, 6], [1.2, 0, 0, 0]],
  elastico: [[0, 0, 0, 0], [0.28, 0, -22, -14], [0.62, 0, 24, 14], [0.9, 4, 10, 10], [1.2, 0, 0, 0]],
  ballroll: [[0, 0, 0, 0], [0.3, -6, 0, -12], [0.65, -4, 0, 14], [0.95, 12, 0, 6], [1.2, 0, 0, 0]],
  croqueta: [[0, 0, 0, 0], [0.25, 10, 0, -24], [0.65, 10, 0, 26], [0.95, 8, 0, 10], [1.2, 0, 0, 0]],
  fakeshot: [[0, 0, 0, 0], [0.45, -18, -30, -10], [0.68, 16, 10, 0], [0.9, 12, 20, 20], [1.2, 0, 0, 0]],
  chop: [[0, 0, 0, 0], [0.3, 20, -12, -20], [0.7, 14, 14, 22], [1.2, 0, 0, 0]],
  heelchop: [[0, 0, 0, 0], [0.4, 22, 22, -14], [0.75, 6, 16, 24], [1.2, 0, 0, 0]],
  dragback: [[0, 0, 0, 0], [0.4, -24, 0, 0], [0.75, 4, 14, 18], [1.2, 0, 0, 0]],
  cruyff: [[0, 0, 0, 0], [0.45, -10, -30, -16], [0.75, 18, 16, 20], [1.2, 0, 0, 0]],
  roulette: [[0, 0, 0, 0], [0.3, -12, 0, -16], [0.65, -12, 0, 16], [0.95, 12, 0, 0], [1.2, 0, 0, 0]],
};
const smooth = (u: number) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };

/** The dashes of the line to reach (m): how long, how wide, and one every so far. */
export const DASH = { long: 0.9, wide: 0.12, every: 1.7 };
/** A row of them right across the pitch, flat on the grass: one shape, so one draw. */
const dashes = (T: typeof THREE): THREE.BufferGeometry => {
  const at: number[] = [], ix: number[] = [], n = Math.floor((CX * 2) / DASH.every);
  for (let i = 0; i < n; i++) {
    const a = i * DASH.every + (DASH.every - DASH.long) / 2 - CX, b = a + DASH.long, w = DASH.wide / 2, k = i * 4;
    at.push(a, 0, -w, a, 0, w, b, 0, w, b, 0, -w); ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3)); g.setIndex(ix);
  return g;
};

/** When the run loop takes over: the first boot down after the last touch. */
export function leaveAt(i: SkillInfo, feint = false): { t: number; foot: "L" | "R" } {
  if (feint && i.touches.length) {                            // the foot that does not touch the ball: when it is down again
    const foot = i.touches[0][1] === "L" ? "R" : "L", down = i.plants[foot].find(([a]) => a > 0.05);
    if (down) return { t: down[0] + SKILL_PLAY.feintStay, foot };
  }
  const last = i.touches.length ? i.touches[i.touches.length - 1][0] : i.go;
  let best: { t: number; foot: "L" | "R" } = { t: i.duration, foot: "L" };
  for (const foot of ["L", "R"] as const) for (const [a] of i.plants[foot]) if (a > last + 0.02 && a < best.t) best = { t: a, foot };
  return best;
}

/** The way in: at least `fadeIn` long up to the first touch. */
function leadIn(i: SkillInfo, from: number, rate: number) {
  const firstAt = i.touches.find(([t]) => t > from)?.[0] ?? 0;
  return { firstAt, lead: Math.min(rate, (firstAt - from) / (SKILL_PLAY.fadeIn + 1 / 60)) };
}

interface Playing {
  n: number; id: string; dir: number; clip: string; info: SkillInfo;
  /** A man who has been sold (not the one with the ball). */
  sold: boolean;
  /** The clip's own clock, how fast it runs, and when the run loop takes over. */
  t: number; rate: number;
  /** Up to his first touch he goes no faster than this, so boot and ball are both fully in the move by then. */
  firstAt: number; lead: number;
  leave: { t: number; foot: "L" | "R" };
  /** Real seconds since it began; since he left it (-1: still in it); and how far the clip had turned him by then. */
  age: number; out: number; turned: number;
  /** After you: his pace (m/s), and when his loop last changed. */
  sp?: number; loopT?: number; side?: 1 | -1; nth?: number;
  /** Where he stands, the pace he came in with, and the way the clip's straight on points. */
  x: number; y: number; vx: number; vy: number; yaw: number;
  /** Where the clip had his hips a frame ago (his frame, metres). */
  hx: number; hz: number;
  /** Sold and running after you: the loop he is in. */
  state: string;
  /** A plain turn: it is made from the way he was running, not from straight up the pitch. */
  turn?: boolean; own?: boolean;
}

export function createSkillPlay(T: Three, root: THREE.Object3D, loader: { loadAsync(url: string): Promise<unknown> }, info: (loop: string) => LoopInfo, given?: SkillSet) {
  let set: SkillSet | null = given ?? null, asked = !!given;
  let run: EngineFrameRun | null = null, now = 0;
  let you: { x: number; y: number } | null = null, dressed = false;
  /** You as you are drawn, and your pace (a frame old for the men before you). */
  let me: SkillBody | null = null, lens: { x: number; y: number } | null = null;
  const plays = new Map<SkillBody, Playing>(), done = new WeakMap<SkillBody, number>();
  const ready = new WeakSet<Person3D>();
  const q = new T.Quaternion(), v = new T.Vector3();

  // ── the marks on the grass: the line to reach, which way each man goes, who you can pass to ──
  const marks = new T.Group();
  marks.name = "skill-run-marks"; marks.visible = false; root.add(marks);
  const mat = (color: string, opacity: number) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide, forceSinglePass: true });
  // the line to reach: painted dashes in the white of the pitch's own lines, half see-through (until 30 Dec 2026 a flat green block 2.2 m deep)
  const line = new T.Mesh(dashes(T), mat("#ffffff", 0.5));
  line.renderOrder = 3; marks.add(line);
  const headGeo = new T.BufferGeometry();
  headGeo.setAttribute("position", new T.Float32BufferAttribute([1, 0, 0, -0.45, 0, -0.6, -0.45, 0, 0.6], 3));
  headGeo.setIndex([0, 1, 2]);
  const ringGeo = new T.RingGeometry(0.78, 0.94, 40).rotateX(-Math.PI / 2);
  const pool = (geo: THREE.BufferGeometry, n: number) => Array.from({ length: n }, () => {
    const m = new T.Mesh(geo, mat("#ffffff", 0.9));
    m.renderOrder = 4; m.visible = false; marks.add(m);
    return m;
  });
  const heads = pool(headGeo, 10), rings = pool(ringGeo, 4);
  const amber = new T.Color("#fbbf24"), red = new T.Color("#ef4444");
  const drawMarks = () => {
    marks.visible = !!run;
    if (!run) return;
    const { y, x0, x1 } = run.line;
    line.visible = !run.bare;
    line.position.set(0, 0.015, y);
    // only the dashes between its two ends, never past the touchlines
    const n = line.geometry.index!.count / 6, from = Math.max(0, Math.ceil(x0 / DASH.every)), to = Math.min(n, Math.floor(x1 / DASH.every));
    line.geometry.setDrawRange(from * 6, Math.max(0, to - from) * 6);
    heads.forEach((m, i) => {
      const a = run!.arrows[i];
      m.visible = !!a;
      if (!a) return;
      const c = m.material, size = a.tell === null ? 0.55 : 0.75 + 0.25 * a.tell;
      if (a.tell === null) { c.color.set("#ffffff"); c.opacity = 0.5; } else { c.color.copy(amber).lerp(red, a.tell); c.opacity = 0.75 + 0.25 * a.tell; }
      m.position.set(a.x - CX, 0.03, a.y);
      m.scale.set(a.dir * size, 1, size);
    });
    rings.forEach((m, i) => {
      const a = run!.rings[i];
      m.visible = !!a;
      if (a) { m.material.color.set(a.color); m.position.set(a.x - CX, 0.02, a.y); }
    });
  };

  // ── him ──
  const tracks = new WeakMap<THREE.AnimationClip, { pos: THREE.Interpolant; rot: THREE.Interpolant }>();
  const across = (b: SkillBody) => { const s = (b.p.mixer.getRoot() as THREE.Object3D).scale, r = b.p.root.scale.x; return { x: s.x * r, z: s.z * r }; };
  /** Where the clip has his hips `t` seconds in (his frame, metres) and how far it has turned them. */
  const hipsAt = (b: SkillBody, clip: string, t: number) => {
    const c = b.p.actions[clip].getClip();
    let k = tracks.get(c);
    if (!k) {
      const at = (n: string) => c.tracks.find((x) => x.name === n)!.createInterpolant();
      tracks.set(c, k = { pos: at("Hips.position"), rot: at("Hips.quaternion") });
    }
    const P = k.pos.evaluate(t) as unknown as number[], S = across(b), r = b.p.rest.get(b.p.bones.Hips)![1];
    q.fromArray(k.rot.evaluate(t) as unknown as number[]);
    v.set(0, 0, 1).applyQuaternion(q.multiply(r.clone().invert()));
    return { x: (P[0] - b.p.hipsRest.x) * b.p.unit * S.x, z: (P[2] - b.p.hipsRest.z) * b.p.unit * S.z, yaw: Math.atan2(v.x, v.z) };
  };

  /** Give him the clips he can need: yours and everyone's moves, or a sold man's three. */
  const dress = (b: SkillBody, sold: boolean) => {
    if (!set || ready.has(b.p)) return;
    addClips(T, b.p, { ...set.gltf, animations: set.gltf.animations.filter((c) => isSold(c.name.replace(MIRROR, "")) === sold) });
    ready.add(b.p);
  };

  /** Put him into a clip `from` seconds in. `was`: the one he is already in the middle of. */
  const start = (b: SkillBody, skill: NonNullable<EngineFrameFigure["skill"]>, from?: number, was?: Playing): boolean => {
    const move = skillMove(skill.id), sold = isSold(skill.id);
    // you run up the pitch (to a lower y), so a lower x is on your left; he comes down it, and goes to his own left as made
    const clip = !set ? null : sold ? (skill.dir > 0 ? skill.id : skill.id + MIRROR) : clipToSide(set, skill.id, skill.dir < 0 ? 1 : -1);
    if (!set || (!move && !sold) || !clip || !set.info[clip] || !b.p.actions[clip]) return false;
    const t = from ?? (move ? move.from * (skill.own ? SKILL_PLAY.ownFrom : 1) : SOLD_PLAY.from), info = set.info[clip], rate = skill.feint ? SKILL_PLAY.feintRate : move ? move.rate * (skill.turn ? SKILL_PLAY.turnRate : skill.own ? 1 / (skill.slow ?? 1.5) : 1) : SOLD_PLAY.rate, h = hipsAt(b, clip, t);
    if (!b.play.play(clip, { fade: SKILL_PLAY.fadeIn, from: t, once: true })) return false;
    plays.set(b, {
      ...(was ?? { age: 0, out: -1, turned: 0, state: "", x: b.x, y: b.y, vx: b.vx, vy: b.vy, yaw: b.yaw }),
      n: skill.n, id: skill.id, dir: skill.dir, turn: skill.turn, own: skill.own || skill.turn, sold, clip, info, t, rate, ...leadIn(info, t, rate), leave: leaveAt(info, skill.feint), hx: h.x, hz: h.z,
    });
    b.state = `skill:${clip}`;
    b.turn = undefined;
    return true;
  };

  /** The run loop, picked up on the boot he has just put down. */
  const handBack = (b: SkillBody, foot: "L" | "R", fast: boolean, turn?: boolean) => {
    const loop = (fast ? ["sprint", "run", "jog"] : ["run", "jog"]).find((n) => b.play.has(n));
    if (!loop) { b.state = ""; return; }
    const c = b.p.actions[loop].getClip().duration;
    b.play.play(loop, { fade: turn ? SKILL_PLAY.turnOut : SKILL_PLAY.fadeOut, from: ((info(loop)?.plants?.[foot]?.[0]?.[0] ?? 0) + 0.02) % c });
    b.state = loop;
  };

  /** One frame of the clip: his own feet carry him, hurried along (`pull`) when the 2D's spot gets away from him. */
  const carry = (b: SkillBody, P: Playing, fig: EngineFrameFigure, dt: number, ahead: number, pulled: boolean) => {
    const S = SKILL_PLAY, first = P.age === 0;                 // this frame he has already been moved, by the run
    P.age += dt;
    P.t = Math.min(P.info.duration - 0.02, P.t + dt * (P.t < P.firstAt ? P.lead : run!.rate * P.rate));
    P.yaw += wrap(ahead - P.yaw) * Math.min(1, dt * S.square);
    const h = hipsAt(b, P.clip, P.t), dx = h.x - P.hx, dz = h.z - P.hz, c = Math.cos(P.yaw), s = Math.sin(P.yaw);
    P.hx = h.x; P.hz = h.z;
    if (dt > 0 && !first) {
      const lx = fig.x - P.x, ly = fig.y - P.y, lag = Math.hypot(lx, ly);
      const pull = pulled && lag > S.slack ? Math.min(S.pullMax, (lag - S.slack) / S.pullS) / lag : 0, k = smooth(P.age / 0.12);
      b.vx = P.vx * (1 - k) + ((dx * c + dz * s) / dt + lx * pull) * k;
      b.vy = P.vy * (1 - k) + ((-dx * s + dz * c) / dt + ly * pull) * k;
      P.x += b.vx * dt; P.y += b.vy * dt;
    }
    b.x = P.x; b.y = P.y; b.yaw = P.yaw;
    const a = b.p.actions[P.clip];
    a.time = P.t; a.timeScale = 0;
    b.play.update(dt);
    b.p.mixer.update(dt);
    return h.yaw;
  };

  /** A man you have sold. True as long as he is one: he is never the run's again. */
  const soldStep = (b: SkillBody, fig: EngineFrameFigure, dt: number): boolean => {
    const k = fig.skill, S = SKILL_PLAY;
    let P = plays.get(b);
    if (!k) { if (P) { plays.delete(b); b.state = ""; } return false; }      // he read you: his tackle, or back to his feet
    if (!P || P.n !== k.n) {
      if (done.get(b) === k.n) return false;
      if (!start(b, k)) { done.set(b, k.n); return false; }
    } else if (P.id !== k.id && P.t < SOLD_PLAY.turnBy) start(b, k, P.t, P); // your flick has come: which way it sells him
    P = plays.get(b)!;
    b.pinUntil = now + S.fadeOut + 0.1;
    if (P.out < 0) {
      const turned = carry(b, P, fig, dt, 0, !k.free);
      if (P.id === "bites" && P.t >= P.info.duration - 0.03) { done.set(b, P.n); plays.delete(b); b.state = ""; return false; } // the run's man again
      const stays = P.id === "bites" || P.info.speed[1] < 0.5;                      // he is on the grass, and stays there
      if (!stays && P.t >= Math.min(P.leave.t + 0.02, P.info.duration - 0.02) - 1e-6) { P.out = 0; P.turned = turned; handBack(b, P.leave.foot, false); P.state = b.state; }
      return true;
    }
    // up, round and after you
    P.out += dt;
    const w = Math.max(0, 1 - P.out / S.fadeOut), at = me ?? you, most = (k.chase ?? SOLD_PLAY.chase) * run!.rate;
    let head = P.yaw + P.turned, to = at ? Math.atan2(at.x - P.x, at.y - P.y) : Math.PI, sp = most;
    if (at && lens) {
      // out of it: he drops off, out to his own side, and jogs after you behind (keepApart.ts)
      const size = b.p.root.scale.x || 1, s = seenFrom(lens, at, P);
      if (!P.side) { P.side = Math.abs(s.out) > 0.2 ? (s.out > 0 ? 1 : -1) : k.dir; P.nth = Array.from(plays.values()).filter((o) => o !== P && o.side === P!.side).length; }
      const go = dropOff(lens, at, P, P.side, P.nth!, me ? -(me.vx * s.bx + me.vy * s.by) : 0, size), v = Math.hypot(go.x, go.y);
      if (v > 0.5) to = Math.atan2(go.x, go.y);
      P.sp = (P.sp ?? most) + (v * Math.max(0, Math.cos(wrap(to - head))) - (P.sp ?? most)) * Math.min(1, dt * 7);
      sp = P.sp;
    }
    const turn = Math.max(-S.hunt * dt, Math.min(S.hunt * dt, wrap(to - head)));
    P.yaw += turn; head += turn;
    b.vx = Math.sin(head) * sp; b.vy = Math.cos(head) * sp;
    b.x = P.x += b.vx * dt + (b.aside?.x ?? 0); b.y = P.y += b.vy * dt + (b.aside?.y ?? 0);
    b.yaw = P.yaw + P.turned * (1 - w);                         // as the clip fades his root takes over the turn it had given him
    if (b.state !== P.state) { b.play.play(P.state, { fade: 0 }); b.state = P.state; } // the run put him back on its own spot
    const loop = sp > 2.2 ? (/^(run|jog|sprint)$/.test(P.state) ? P.state : b.play.has("run") ? "run" : "jog") : sp > 0.4 ? "walk" : "idle"; // at your back he slows with you
    if (loop !== P.state && P.out > S.fadeOut && now - (P.loopT ?? -9) > 0.3 && b.play.has(loop)) { P.loopT = now; b.play.play(loop, { fade: 0.25 }); b.state = P.state = loop; }
    const own = info(P.state)?.speed, a = b.p.actions[P.state];
    if (a && typeof own === "number") a.timeScale = Math.max(0.5, Math.min(1.8, sp / own));
    b.play.update(dt);
    b.p.mixer.update(dt);
    return true;
  };

  // ── the ball ──
  const drawn = new T.Vector3(), off = new T.Vector3();
  let have = false, src = "2d", offT = 1, offS = 1, rush = 0;

  return {
    /** Once a frame, before the men. The clips load when a run begins (under 250 KB, once). */
    frame(f: EngineFrame, from?: { x: number; y: number }) {
      lens = from ?? null;
      now = f.t;
      run = f.run ?? null;
      dressed = false;
      you = run ? f.figures?.find((g) => g.sid === "you") ?? null : null;
      if (run && !asked) { asked = true; loadSkillSet(T, loader).then((s) => { set = s; }).catch((e) => { console.error("skill moves", e); }); }
      drawMarks();
      if (!run) { plays.clear(); me = null; }
    },
    /** One man, one frame. True: he is posed, turned and stood (b.x, b.y, b.yaw); there is nothing else to do. */
    step(b: SkillBody, fig: EngineFrameFigure, dt: number, pulling = false): boolean {
      if (!run) return false;
      if (fig.sid === "you") me = b;
      const mine = fig.sid === "you", his = !mine && /^td\d+$/.test(fig.sid);
      if (!mine && !his && !fig.skill) return false;
      if (!ready.has(b.p)) {                                    // one man a frame: no hitch as a run begins
        if (!set || (dressed && !fig.skill)) return false;
        dressed = true; dress(b, his);
      }
      if (his) return soldStep(b, fig, dt);
      const S = SKILL_PLAY;
      if (fig.skill && fig.skill.n !== (plays.get(b)?.n ?? done.get(b))) {
        const was = plays.get(b), at = fig.skill.join && was && was.out < 0 ? Math.min(was.t, /^step/.test(fig.skill.id) ? S.joinAt : S.joinSole) : undefined;
        if (!start(b, fig.skill, at)) done.set(b, fig.skill.n);
      }
      const P = plays.get(b);
      if (!P) return false;
      b.pinUntil = now + S.fadeOut + 0.1;                     // his hips stay over his spot: this moves the spot
      if (P.out >= 0) {
        // out of it: the run loop is up, and as the move fades his root takes over the turn it had given him
        const F = P.turn ? S.turnOut : S.fadeOut, w0 = Math.max(0, 1 - P.out / F), w1 = Math.max(0, 1 - (P.out += dt) / F);
        b.yaw += P.turned * (w0 - w1);
        if (P.out > F) { done.set(b, P.n); plays.delete(b); }
        return false;
      }
      // you are pulling the ball back: the rest of his touches a little quicker than time is, then straight into the kick
      const last = P.info.touches.length ? P.info.touches[P.info.touches.length - 1][0] : P.info.go;
      if (pulling && P.t > last + 0.03) { P.out = 0; P.turned = hipsAt(b, P.clip, P.t).yaw; b.state = ""; return false; }
      const turned = carry(b, P, fig, pulling ? (dt * CARRY_KICK.finish) / Math.max(0.1, run.rate) : dt, P.own ? P.yaw : Math.PI, true);
      if (P.t >= Math.min(P.leave.t + 0.02, P.info.duration - 0.02) - 1e-6) { P.out = 0; P.turned = turned; if (P.turn) b.roundT = S.turnSlow; handBack(b, P.leave.foot, Math.hypot(b.vx, b.vy) > 5, P.turn); }
      return true;
    },
    /** Before the ball is drawn: `at` (three's metres) moves to where his boots have sent it. `size`: how much bigger than life it is. */
    ball(at: THREE.Vector3, b: SkillBody | undefined, dt: number, size: number) {
      if (!run) {
        // struck in the middle of a trick: from his boot to where the match has it, before it goes
        if (have && src !== "2d" && drawn.distanceTo(at) < 2) { src = "2d"; offT = 0; offS = 0.08; off.copy(drawn).sub(at); }
        if (have && offT < offS) { rush ||= Math.max(1, (offS - offT) / 0.07); offT += dt * rush; at.addScaledVector(off, 1 - smooth(offT / offS)); } else have = false;
        src = "2d"; return;
      }
      rush = 0;
      const mv = b && plays.get(b), P = mv && mv.out < 0 ? mv : null;
      if (P && b) {
        const more = 0.11 * size - set!.ballR, w = skillBallAt(P.info, P.t), n = nudgeAt(P.info, b.p.toonHead, P.t, more), S = across(b);
        const x = (w[0] + n[0]) * S.x, z = (w[2] + n[1]) * S.z, c = Math.cos(P.yaw), s = Math.sin(P.yaw);
        at.set(P.x - CX + x * c + z * s, w[1] + more, P.y - x * s + z * c);
      }
      const from = P ? `clip ${P.n}` : "2d";
      if (from !== src) {
        // one path to the other: it carries on from where it was drawn
        src = from; offT = 0; offS = P ? SKILL_PLAY.ballIn : SKILL_PLAY.ballOut;
        if (have && drawn.distanceTo(at) < 4) off.copy(drawn).sub(at); else offT = offS;
        if (offT < offS) offS = Math.max(offS, (1.5 * off.length()) / SKILL_PLAY.ballGain); // 1.5: smooth()'s steepest
      }
      if (offT < offS) { offT += dt * Math.max(0.5, Math.min(1, run.rate)); at.addScaledVector(off, 1 - smooth(offT / offS)); }
      drawn.copy(at); have = true;
    },
    /** Your own move in the match: how far over he is just now, [forward, turned to his left, tipped to his left] in degrees; null: no move. */
    show(b: SkillBody): [number, number, number] | null {
      const P = plays.get(b), S = P?.own ? SHOW[P.id] : null; if (!P || !S) return null;
      const begun = (skillMove(P.id)?.from ?? 0) * SKILL_PLAY.ownFrom, u = (P.t - begun) / Math.max(0.1, P.leave.t - begun) + (P.out > 0 ? P.out / 0.9 : 0);
      const i = S.findIndex((k) => k[0] >= u); if (i < 0) return null; if (!i) return [0, 0, 0];
      const p = S[i - 1], q = S[i], w = smooth((u - p[0]) / (q[0] - p[0])), at = (n: number) => p[n] + (q[n] - p[n]) * w, side = P.dir > 0 ? -1 : 1, size = P.turn ? 0.7 : 1.3;
      return [at(1) * size, at(2) * side * size, at(3) * side * size];
    },
    /** For the test and the filming: what is on. */
    now: (b: SkillBody) => { const P = plays.get(b); return P ? { clip: P.clip, t: P.t, out: P.out } : null; },
    dispose() {
      root.remove(marks);
      marks.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose(); });
      line.geometry.dispose(); headGeo.dispose(); ringGeo.dispose();
    },
  };
}
