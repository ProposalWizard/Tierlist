/**
 * YOUR DRIBBLE RUN IN THE 3D MATCH: the skill move your thumb made, and the run's marks on the grass.
 *
 * The 2D run decides everything (firstPersonDribble.ts): where you are, who is beaten, where the ball goes. This only
 * draws. A flick hands over a move (EngineFrameFigure.skill). Its clip is hand-made with the ball in it
 * (tools/skillmoves), so for that half second he goes where his own feet take him and the ball goes where his boots
 * send it, both drawn towards the 2D's spots; then the run loop takes him on from the boot he has just put down.
 *
 * engineView.ts asks it three things, a line each: `frame` once a frame, `step` for a man before his usual moves, and
 * `ball` before the ball is drawn. How a run looks on the pitch: tests/star/skillMoves.mts and /star-live-chances-dev.
 */
import type * as THREE from "three";
import type { EngineFrame, EngineFrameFigure, EngineFrameRun } from "../engineFrame";
import { skillMove } from "../skillMoves";
import { addClips, type ClipPlayer } from "../three3d/footballAnims";
import type { Person3D } from "../people3d";
import { clipToSide, loadSkillSet, nudgeAt, skillBallAt, type SkillInfo, type SkillSet } from "./skillClips";

type Three = typeof import("three");
type Plants = SkillInfo["plants"] | null | undefined;

/** The part of engineView's man this needs. */
export interface SkillBody {
  p: Person3D; play: ClipPlayer; state: string;
  /** Where he is drawn (the engine's pitch metres), his pace there, and his root's turn (0 = facing out of the goal). */
  x: number; y: number; vx: number; vy: number; yaw: number;
  pinUntil?: number;
  turn?: unknown;
}

export const SKILL_PLAY = {
  /** Into the move, and out of it (s). */
  fadeIn: 0.1, fadeOut: 0.18,
  /** He may trail the 2D's spot by this much (m) before he is hurried along; how hard, and at most (m/s). */
  slack: 0.5, pullS: 0.3, pullMax: 3,
  /** The ball eases from one path to the other over this long at least: into the move, and back out (s); and never
   *  gains on the path it is joining by more than this (m/s), so a long way back is a knock ahead and not a shot. */
  ballIn: 0.12, ballOut: 0.26, ballGain: 9,
  /** How quickly the move squares up to the goal if he was running across (per second). */
  square: 7,
};

const CX = 34;
const wrap = (d: number) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const smooth = (u: number) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };

/** When the run loop takes over: the first boot down after the last touch. */
export function leaveAt(i: SkillInfo): { t: number; foot: "L" | "R" } {
  const last = i.touches.length ? i.touches[i.touches.length - 1][0] : i.go;
  let best: { t: number; foot: "L" | "R" } = { t: i.duration, foot: "L" };
  for (const foot of ["L", "R"] as const) for (const [a] of i.plants[foot]) if (a > last + 0.02 && a < best.t) best = { t: a, foot };
  return best;
}

interface Playing {
  n: number; clip: string; info: SkillInfo;
  /** The clip's own clock, how fast it runs, and when the run loop takes over. */
  t: number; rate: number; leave: { t: number; foot: "L" | "R" };
  /** Real seconds since it began; since he left it (-1: still in it); and how far the clip had turned him by then. */
  age: number; out: number; turned: number;
  /** Where he stands, the pace he came in with, and the way the clip's straight on points. */
  x: number; y: number; vx: number; vy: number; yaw: number;
  /** Where the clip had his hips a frame ago (his frame, metres). */
  hx: number; hz: number;
}

export function createSkillPlay(T: Three, root: THREE.Object3D, loader: { loadAsync(url: string): Promise<unknown> }, plantsOf: (loop: string) => Plants, given?: SkillSet) {
  let set: SkillSet | null = given ?? null, asked = !!given;
  let run: EngineFrameRun | null = null, now = 0;
  let play: Playing | null = null, doneN = -1;
  const ready = new WeakSet<Person3D>();
  const q = new T.Quaternion(), v = new T.Vector3();

  // ── the marks on the grass: the line to reach, which way each man goes, who you can pass to ──
  const marks = new T.Group();
  marks.name = "skill-run-marks"; marks.visible = false; root.add(marks);
  const mat = (color: string, opacity: number) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
  const line = new T.Mesh(new T.PlaneGeometry(1, 1), mat("#34d399", 0.3));
  line.rotation.x = -Math.PI / 2; line.renderOrder = 3; marks.add(line);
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
    line.position.set((x0 + x1) / 2 - CX, 0.015, y - 1.1);
    line.scale.set(Math.max(1, x1 - x0), 2.2, 1);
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

  const start = (b: SkillBody, skill: NonNullable<EngineFrameFigure["skill"]>): boolean => {
    const move = skillMove(skill.id);
    // he runs up the pitch (to a lower y), so a lower x is on his left
    const clip = set && clipToSide(set, skill.id, skill.dir < 0 ? 1 : -1);
    if (!set || !move || !clip || !b.p.actions[clip]) return false;
    const info = set.info[clip], h = hipsAt(b, clip, move.from);
    if (!b.play.play(clip, { fade: SKILL_PLAY.fadeIn, from: move.from, once: true })) return false;
    play = {
      n: skill.n, clip, info, t: move.from, rate: move.rate, leave: leaveAt(info), age: 0, out: -1, turned: 0,
      x: b.x, y: b.y, vx: b.vx, vy: b.vy, yaw: b.yaw, hx: h.x, hz: h.z,
    };
    b.state = `skill:${clip}`;
    b.turn = undefined;
    return true;
  };

  /** The run loop, picked up on the boot he has just put down. */
  const handBack = (b: SkillBody, foot: "L" | "R", fast: boolean) => {
    const loop = (fast ? ["sprint", "run", "jog"] : ["run", "jog"]).find((n) => b.play.has(n));
    if (!loop) { b.state = ""; return; }
    const c = b.p.actions[loop].getClip().duration;
    b.play.play(loop, { fade: SKILL_PLAY.fadeOut, from: ((plantsOf(loop)?.[foot]?.[0]?.[0] ?? 0) + 0.02) % c });
    b.state = loop;
  };

  // ── the ball ──
  const drawn = new T.Vector3(), off = new T.Vector3();
  let have = false, src = "2d", offT = 1, offS = 1;

  return {
    /** Once a frame, before the men. The clips load when a run begins (141 KB, once). */
    frame(f: EngineFrame) {
      now = f.t;
      run = f.run ?? null;
      if (run && !asked) { asked = true; loadSkillSet(T, loader).then((s) => { set = s; }).catch((e) => { console.error("skill moves", e); }); }
      drawMarks();
      if (!run) { play = null; doneN = -1; }
    },
    /** One man, one frame. True: he is posed, turned and stood (b.x, b.y, b.yaw); there is nothing else to do. */
    step(b: SkillBody, fig: EngineFrameFigure, dt: number): boolean {
      if (!run || fig.sid !== "you") return false;
      if (set && !ready.has(b.p)) { addClips(T, b.p, set.gltf); ready.add(b.p); }
      if (fig.skill && fig.skill.n !== (play?.n ?? doneN) && !start(b, fig.skill)) doneN = fig.skill.n;
      const P = play, S = SKILL_PLAY;
      if (!P) return false;
      b.pinUntil = now + S.fadeOut + 0.1;                     // his hips stay over his spot: this moves the spot
      if (P.out >= 0) {
        // out of it: the run loop is up, and as the move fades his root takes over the turn it had given him
        const w0 = Math.max(0, 1 - P.out / S.fadeOut), w1 = Math.max(0, 1 - (P.out += dt) / S.fadeOut);
        b.yaw += P.turned * (w0 - w1);
        if (P.out > S.fadeOut) { doneN = P.n; play = null; }
        return false;
      }
      const first = P.age === 0;                              // this frame he has already been moved, by the run
      P.age += dt;
      P.t = Math.min(P.info.duration - 0.02, P.t + dt * run.rate * P.rate);
      P.yaw += wrap(Math.PI - P.yaw) * Math.min(1, dt * S.square);
      // his own feet carry him: what the clip moved him this frame, turned the way he was running …
      const h = hipsAt(b, P.clip, P.t), dx = h.x - P.hx, dz = h.z - P.hz, c = Math.cos(P.yaw), s = Math.sin(P.yaw);
      P.hx = h.x; P.hz = h.z;
      if (dt > 0 && !first) {
        // … hurried along when the 2D's spot gets away from him, and his run easing into the move's own steps
        const lx = fig.x - P.x, ly = fig.y - P.y, lag = Math.hypot(lx, ly);
        const pull = lag > S.slack ? Math.min(S.pullMax, (lag - S.slack) / S.pullS) / lag : 0, k = smooth(P.age / 0.12);
        b.vx = P.vx * (1 - k) + ((dx * c + dz * s) / dt + lx * pull) * k;
        b.vy = P.vy * (1 - k) + ((-dx * s + dz * c) / dt + ly * pull) * k;
        P.x += b.vx * dt; P.y += b.vy * dt;
      }
      b.x = P.x; b.y = P.y; b.yaw = P.yaw;
      const a = b.p.actions[P.clip];
      a.time = P.t; a.timeScale = 0;
      b.play.update(dt);
      b.p.mixer.update(dt);
      if (P.t >= Math.min(P.leave.t + 0.02, P.info.duration - 0.02) - 1e-6) { P.out = 0; P.turned = h.yaw; handBack(b, P.leave.foot, Math.hypot(b.vx, b.vy) > 5); }
      return true;
    },
    /** Before the ball is drawn: `at` (three's metres) moves to where his boots have sent it. `size`: the ball's against life. */
    ball(at: THREE.Vector3, b: SkillBody | undefined, dt: number, size: number) {
      if (!run) { have = false; src = "2d"; offT = offS; return; }
      const P = play && play.out < 0 && b ? play : null;
      if (P && b) {
        const R = 0.11, w = skillBallAt(P.info, P.t), n = nudgeAt(P.info, b.p.toonHead, P.t, R * (size - 1)), S = across(b);
        const x = (w[0] + n[0]) * S.x, z = (w[2] + n[1]) * S.z, c = Math.cos(P.yaw), s = Math.sin(P.yaw);
        at.set(P.x - CX + x * c + z * s, w[1] + R * (size - 1), P.y - x * s + z * c);
      }
      const from = P ? `clip ${P.n}` : "2d";
      if (from !== src) {
        // one path to the other: it carries on from where it was drawn
        src = from; offT = 0; offS = P ? SKILL_PLAY.ballIn : SKILL_PLAY.ballOut;
        if (have && drawn.distanceTo(at) < 4) off.copy(drawn).sub(at); else offT = offS;
        if (offT < offS) offS = Math.max(offS, (1.5 * off.length()) / SKILL_PLAY.ballGain); // 1.5: smooth()'s steepest
      }
      if (offT < offS) { offT += dt; at.addScaledVector(off, 1 - smooth(offT / offS)); }
      drawn.copy(at); have = true;
    },
    /** For the test and the filming: what is on. */
    now: () => (play ? { clip: play.clip, t: play.t, out: play.out } : null),
    dispose() {
      root.remove(marks);
      marks.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose(); });
      line.geometry.dispose(); headGeo.dispose(); ringGeo.dispose();
    },
  };
}
