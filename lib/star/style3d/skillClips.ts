/**
 * THE SKILL MOVES' CLIPS (public/star/anims3d/skills.glb, made by tools/skillmoves: hand-made, ours).
 *
 * The file holds every move once, off the right foot. Here each one also gets its mirror ("stepover~m"), so a move goes
 * out of either side for no extra download, and its numbers are read: the touches, when each boot is down, and where the
 * ball is, seen from where he stands, 30 times a second.
 */
import { NEW_HEADS } from "./toon/newHeads";
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadGltfCached } from "../three3d/perf";
import { withMeshopt } from "../three3d/meshopt";

type Three = typeof import("three");
type Foot = "L" | "R";

export const SKILLS_FILE = "/star/anims3d/skills.glb";

/** One clip's numbers (tools/skillmoves/build.py info()). Metres and seconds; x = his left, z = the way he faces. */
export interface SkillInfo {
  duration: number;
  label: string;
  /** When a boot meets the ball, which boot, with which part. */
  touches: [number, Foot, string][];
  plants: Record<Foot, [number, number][]>;
  /** For each head's own body, how far the ball moves [x, z] so his boot meets it, touch by touch. */
  nudge: Record<string, [number, number][]>;
  /** The same for the mirror (no two legs are quite the same). */
  nudgeM: Record<string, [number, number][]>;
  /** The way from the boot to the ball at each touch [x, z] ([0, 0] under a sole). */
  away: [number, number][];
  /** The moment he leaves with it, and the way he goes (degrees to his left). */
  go: number;
  exit: number;
  /** His pace at the start and the end (m/s). */
  speed: [number, number];
  /** Where the ball's middle is, 30 a second, from where he stands. */
  ball: [number, number, number][];
  /** The side he ends up on: 1 his left, -1 his right. */
  side: 1 | -1;
}

export interface SkillSet {
  /** Shaped like a clip file, for addClips (three3d/footballAnims.ts): every move and its mirror. */
  gltf: GLTF;
  info: Record<string, SkillInfo>;
  /** The size of ball the clips were made around (its radius, metres): the one every 3D screen draws. */
  ballR: number;
}

export const MIRROR = "~m";
const FPS = 30;
const swap = (n: string) => (n.startsWith("Left") ? `Right${n.slice(4)}` : n.startsWith("Right") ? `Left${n.slice(5)}` : n);

/** The same move off the other foot: every turn reflected left to right, on the same skeleton. */
export function mirrorClip(T: Three, scene: THREE.Object3D, clip: THREE.AnimationClip, name: string): THREE.AnimationClip {
  // the clip's own skeleton, parents first, with each bone's rest turn in the body's frame
  const list: { n: string; par: number; rest: THREE.Quaternion; restW: THREE.Quaternion }[] = [];
  const at = new Map<string, number>();
  const walk = (o: THREE.Object3D, par: number) => {
    const restW = (par < 0 ? new T.Quaternion() : list[par].restW.clone()).multiply(o.quaternion);
    list.push({ n: o.name, par, rest: o.quaternion.clone(), restW });
    const i = list.length - 1;
    at.set(o.name, i);
    for (const c of o.children) walk(c, i);
  };
  const arm = scene.getObjectByName("Armature") ?? scene.children[0];
  walk(arm, -1);
  const rot = new Map<string, THREE.Interpolant>();
  let hips: THREE.Interpolant | null = null;
  for (const tr of clip.tracks) {
    const dot = tr.name.lastIndexOf("."), bone = tr.name.slice(0, dot);
    if (tr.name.endsWith(".quaternion")) rot.set(bone, tr.createInterpolant());
    else if (tr.name.endsWith(".position")) hips = tr.createInterpolant();
  }
  const n = Math.max(1, Math.round(clip.duration * FPS));
  const times = Float32Array.from({ length: n + 1 }, (_, i) => Math.min(clip.duration, i / FPS));
  const out = new Map<string, Float32Array>();
  rot.forEach((_, b) => out.set(swap(b), new Float32Array((n + 1) * 4)));
  const pos = new Float32Array((n + 1) * 3);
  const hipX = scene.getObjectByName("Hips")?.position.x ?? 0;
  const world = list.map(() => new T.Quaternion()), mir = list.map(() => new T.Quaternion());
  const q = new T.Quaternion(), prev = new Map<string, THREE.Quaternion>();
  for (let f = 0; f <= n; f++) {
    // how far every bone has turned from rest, in the body's frame …
    const rel = list.map((b, i) => {
      const it = rot.get(b.n);
      if (it) q.fromArray(it.evaluate(times[f]) as unknown as number[]); else q.copy(b.rest);
      if (b.par < 0) world[i].copy(q); else world[i].copy(world[b.par]).multiply(q);
      return world[i].clone().multiply(b.restW.clone().invert());
    });
    // … reflected, on the other side's bone
    list.forEach((b, i) => { const r = rel[at.get(swap(b.n)) ?? i]; mir[i].set(r.x, -r.y, -r.z, r.w).multiply(b.restW); });
    list.forEach((b, i) => {
      const o = out.get(b.n);
      if (!o || b.par < 0) return;
      q.copy(mir[b.par]).invert().multiply(mir[i]).normalize();
      const p = prev.get(b.n);
      if (p && p.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      prev.set(b.n, q.clone());
      q.toArray(o, f * 4);
    });
    if (hips) { const h = hips.evaluate(times[f]) as unknown as number[]; pos[f * 3] = 2 * hipX - h[0]; pos[f * 3 + 1] = h[1]; pos[f * 3 + 2] = h[2]; }
  }
  const tracks: THREE.KeyframeTrack[] = [];
  out.forEach((v, b) => tracks.push(new T.QuaternionKeyframeTrack(`${b}.quaternion`, times as never, v as never)));
  if (hips) tracks.push(new T.VectorKeyframeTrack("Hips.position", times as never, pos as never));
  return new T.AnimationClip(name, clip.duration, tracks);
}

const flip = (i: SkillInfo): SkillInfo => {
  const m = <A extends number[]>(v: A): A => { const c = [...v] as A; c[0] = -c[0]; return c; };
  const other = (s: Foot): Foot => (s === "L" ? "R" : "L");
  return {
    ...i, exit: -i.exit, side: (-i.side) as 1 | -1,
    touches: i.touches.map(([t, s, p]) => [t, other(s), p]),
    plants: { L: i.plants.R, R: i.plants.L },
    nudge: i.nudgeM, nudgeM: i.nudge, away: i.away.map(m),
    ball: i.ball.map(m),
  };
};

/** Build the set from the loaded file (split out for the test, which has no browser). */
export function skillSetOf(T: Three, g: GLTF): SkillSet {
  const file = g.scene.userData as { clips?: Record<string, SkillInfo>; ballR?: number }, raw = file.clips ?? {};
  const info: Record<string, SkillInfo> = {};
  const animations: THREE.AnimationClip[] = [];
  for (const c of g.animations) {
    const i = raw[c.name];
    if (!i) continue;
    // which side he comes out: where his hips end, against where they began
    const h = c.tracks.find((t) => t.name.endsWith("Hips.position"))?.values;
    const dx = h ? h[h.length - 3] - h[0] : i.exit;
    info[c.name] = { ...i, side: Math.abs(i.exit) > 5 ? (i.exit > 0 ? 1 : -1) : dx >= 0 ? 1 : -1 };
    info[c.name + MIRROR] = flip(info[c.name]);
    animations.push(c, mirrorClip(T, g.scene, c, c.name + MIRROR));
  }
  return { gltf: { ...g, animations } as GLTF, info, ballR: file.ballR ?? 0.11 };
}

let once: Promise<SkillSet> | null = null;
/** The set, loaded once per page. */
export function loadSkillSet(T: Three, loader: { loadAsync(url: string): Promise<unknown> }): Promise<SkillSet> {
  if (!once) {
    once = withMeshopt(loader as never).then(() => loadGltfCached<GLTF>(loader as never, SKILLS_FILE)).then((g) => skillSetOf(T, g));
    once.catch(() => { once = null; });
  }
  return once;
}

/** The clip of `move` that comes out on `side` (1 his left, -1 his right). */
export function clipToSide(set: SkillSet, move: string, side: 1 | -1): string | null {
  const i = set.info[move];
  return !i ? null : i.side === side ? move : move + MIRROR;
}

/** Where the ball's middle is `t` seconds in, from where he stands. */
export function skillBallAt(i: SkillInfo, t: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const f = Math.max(0, Math.min(i.ball.length - 1, t * FPS)), a = Math.floor(f), b = Math.min(i.ball.length - 1, a + 1), u = f - a;
  for (let k = 0; k < 3; k++) out[k] = i.ball[a][k] + (i.ball[b][k] - i.ball[a][k]) * u;
  return out;
}

/**
 * How far the ball moves [x, z] on this man at `t`: his own legs' shift (`nudge`), plus `more` metres away from the boot
 * where the ball is drawn bigger than the clips were made with. Exact at each touch, eased between them and away after the last.
 */
export function nudgeAt(i: SkillInfo, head: string | undefined, t: number, more = 0): [number, number] {
  const own = head ? i.nudge[HEAD_FILE[NEW_HEADS[head]?.base ?? head] ?? head] : undefined;
  const v = i.touches.map((_, k): [number, number] => [(own?.[k]?.[0] ?? 0) + (i.away?.[k]?.[0] ?? 0) * more, (own?.[k]?.[1] ?? 0) + (i.away?.[k]?.[1] ?? 0) * more]);
  if (!v.length) return [0, 0];
  const ts = i.touches.map((q) => q[0]);
  const ease = (u: number) => u * u * (3 - 2 * u);
  if (t <= ts[0]) return v[0];
  for (let k = 1; k < ts.length; k++) if (t <= ts[k]) {
    const u = ease((t - ts[k - 1]) / Math.max(1e-6, ts[k] - ts[k - 1]));
    return [v[k - 1][0] + (v[k][0] - v[k - 1][0]) * u, v[k - 1][1] + (v[k][1] - v[k - 1][1]) * u];
  }
  const last = v[ts.length - 1], u = ease(Math.min(1, (t - ts[ts.length - 1]) / 0.3));
  return [last[0] * (1 - u), last[1] * (1 - u)];
}
/** The match's heads → the body files the builder measured. */
const HEAD_FILE: Record<string, string> = { h1: "toon-p1", h2: "toon-p2", h3: "toon-p3", h4: "toon-p4", h5: "toon-p5", h6: "toon-p6", h7: "toon-p7", h8: "toon-p8" };
