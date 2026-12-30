/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CROWD'S REAL PEOPLE (docs/plans/CROWD.md). One builder for every crowd person, near (Tier A, in the scene)
 * or baked into the far cards (Tier B, ./cards.ts): the game's own people (lib/star/people3d.ts makePerson3d for
 * the men, lib/star/people/women3d.ts for the women and the kids), dressed from the people presets with an
 * invented id, and the crowd's few clips.
 *
 * Cheap on purpose: no ink outline, no shadow of their own, the head's own painted face (no drawn face system),
 * one hair piece at most. Sizes are the people's own (RUL-3D-006: nothing here scales a body).
 *
 * The clips: the people's own file (idle, sit, wave, celebrate) with three motion-capture clips in
 * (applause, celebrate_pump, idle_relaxed), and one made here, "sitclap": the seated clip's hips and legs with
 * the applause's back, arms and head (a guest clapping in his seat). It is a seated clip (people3d.ts
 * SEATED_CLIPS: the chair's height kept).
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadPeople3d, makePerson3d, dressPerson3d, relaxHands, toonHeadsFor, SEATED_CLIPS, type Person3D } from "../people3d";
import { people3dLook } from "../look3d";
import { loadMocap, mergeClips } from "../three3d/footballAnims";
import { personLook } from "../people/presets";
import { womanLook, type WomanBody } from "../people/women";
import { kidLook } from "../people/kids";
import { guardRand } from "../guardOfHonour";
import type { CrowdDress, CrowdGroup, CrowdKind, CrowdMood, CrowdPose } from "./cast";
import type { ToonHead } from "../style3d/toon/bodies";

type Three = typeof import("three");
type Loader = { loadAsync(url: string): Promise<unknown>; parseAsync?(data: ArrayBuffer, path: string): Promise<unknown> };

/** The motion-capture clips the crowd adds to the people's own. */
const CROWD_MOCAP = new Set(["applause", "celebrate_pump", "idle_relaxed"]);
/** The clips a crowd person carries (fewer clips: less to bake and fit per person). */
const CROWD_CLIPS = new Set(["idle", "sitidle", "wave", "celebrate", "applause", "celebrate_pump", "idle_relaxed", "sitclap"]);
/** Bones the seated clap takes from the seated clip (everything below the waist). */
const SEAT_BONES = /^(Hips|LeftUpLeg|LeftLeg|LeftFoot|LeftToeBase|RightUpLeg|RightLeg|RightFoot|RightToeBase)\./;
SEATED_CLIPS.add("sitclap");

/** The clip a person plays for a mood (seated people stay seated). */
export function clipFor(pose: CrowdPose, mood: CrowdMood, pick: number): string {
  if (pose === "sit") return mood === "idle" ? "sitidle" : "sitclap";
  if (mood === "idle") return pick < 0.5 ? "idle" : "idle_relaxed";
  if (mood === "cheer") return pick < 0.45 ? "celebrate_pump" : pick < 0.6 ? "wave" : "applause";
  return pick < 0.88 ? "applause" : "wave";
}

let animsP: Promise<GLTF> | null = null;
/** The crowd's clips, once a page. */
export function loadCrowdAnims(T: Three, loader: Loader): Promise<GLTF> {
  if (!animsP) {
    animsP = (async () => {
      const base = await loadPeople3d(loader, "anims", people3dLook());
      const moc = await loadMocap(loader as never, "people").catch(() => null);
      const merged = mergeClips(base, moc, (n) => CROWD_MOCAP.has(n));
      const clips = merged.animations.filter((c) => CROWD_CLIPS.has(c.name));
      const sit = clips.find((c) => c.name === "sitidle"), clap = clips.find((c) => c.name === "applause");
      if (sit && clap) {
        const tracks = [
          ...sit.tracks.filter((t) => SEAT_BONES.test(t.name)).map((t) => t.clone()),
          ...clap.tracks.filter((t) => !SEAT_BONES.test(t.name)).map((t) => t.clone()),
        ];
        // the seat's (still) tracks hold their first pose over the clap's length
        clips.push(new T.AnimationClip("sitclap", clap.duration, tracks));
      }
      return { ...merged, animations: clips } as GLTF;
    })();
    animsP.catch(() => { animsP = null; });
  }
  return animsP;
}

/** A crowd person, built. */
export interface CrowdPerson {
  p: Person3D;
  kind: CrowdKind;
  /** Per animated frame, after the mixer (a woman's arms kept clear of her hips; loose hair). */
  after(dt: number): void;
  dispose(): void;
}

export interface CrowdLookIn {
  id: string; kind: CrowdKind; dress: CrowdDress; group: CrowdGroup | null;
  /** The men's heads this crowd may wear (the scene's own, plus a few: CROWD_BUDGET.newHeads). */
  heads: readonly ToonHead[];
  /** The women's and kids' bodies it may use. */
  women: readonly WomanBody[];
  /** No separate hair piece (one draw fewer: far stands). */
  noHair?: boolean;
  /** Photographed only from behind: the shirt the coat's colour (a white shirt's edges, at a card's few
   *  pixels, speckle through the coat's back). */
  rear?: boolean;
  /** Fans the camera comes close to: the club's shirt as a plain top (never a collar and tie), some in its second
   *  colour, some in their own coat, a scarf on a few. */
  plain?: boolean;
}

/** 0..1 from an id and a word (the same id, the same answer). */
function u01(id: string, what: string): number {
  let h = 2166136261;
  for (const c of `${id}#${what}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return guardRand(h >>> 0, 1, 2);
}

/** How he is dressed: fans in the group's colours most of the time; smart dress dark. */
function manLook(i: CrowdLookIn) {
  const L: any = { ...personLook(i.id, i.dress === "smart" ? "staff" : "fan", i.group ? { kit: { shirt: i.group.shirt, trim: i.group.trim } } : {}) };
  // a head this crowd may wear (each head file is one more picture on the chip): his own if allowed, else one by his id
  if (i.heads.length && !i.heads.includes(L.head)) {
    const pool = i.heads.filter((h) => h.startsWith("m") === (i.dress === "smart")).length ? i.heads.filter((h) => h.startsWith("m") === (i.dress === "smart")) : i.heads;
    L.head = pool[Math.floor(u01(i.id, "crowd-head") * pool.length)];
  }
  const dress = { ...L.dress };
  const r = u01(i.id, "crowd-dress");
  if (i.dress === "fan" && i.group && i.plain) {
    const own = dress.suit?.coat ?? "#22314f", top = r < 0.74 ? i.group.shirt : r < 0.83 ? i.group.trim : own;
    dress.suit = { ...(dress.suit ?? {}), coat: top, shirt: top, tie: top, trousers: dress.suit?.trousers ?? "#22314f", shoes: dress.suit?.shoes ?? "#f2f2ef" };
    if (u01(i.id, "crowd-scarf") < 0.36) dress.accessories = [...(dress.accessories ?? []), { slot: "neck", color: top === i.group.shirt ? i.group.trim : i.group.shirt }];
  } else if (i.dress === "fan" && i.group) {
    // most fans in the shirt (the replica top over jeans), some in their own coat
    if (r < 0.82) dress.suit = { ...(dress.suit ?? {}), coat: i.group.shirt, shirt: i.group.trim, tie: i.group.shirt, trousers: dress.suit?.trousers ?? "#22314f", shoes: dress.suit?.shoes ?? "#f2f2ef" };
  } else if (i.dress === "smart") {
    const dark = ["#16171a", "#1f2533", "#22252b", "#2e3136", "#1b1d22", "#3a2f2a"];
    const coat = dark[Math.floor(r * dark.length)];
    dress.suit = { coat, trousers: coat, shirt: i.rear ? coat : r < 0.8 ? "#eef0f2" : "#c9d9ec", tie:r < 0.5 ? "#16171a" : r < 0.75 ? "#7a1d2b" : "#1d2a4a", shoes: "#141416" };
  }
  return { L, dress };
}

function ownLook(i: CrowdLookIn): any {
  if (i.kind === "kid") {
    const l: any = kidLook(i.id, "boy", { outfit: i.group ? "fan" : "casual" });
    if (i.group) recolour(l, i.group);
    return l;
  }
  // her age within the bodies this crowd may use (w1 to 43, w2 from 58)
  const old = i.women.includes("w2") && u01(i.id, "crowd-age") < 0.3;
  const l: any = womanLook(i.id, i.dress === "smart" ? "broadsheet" : "fan", { only: i.women, age: old ? 60 + Math.round(u01(i.id, "crowd-age2") * 10) : 22 + Math.round(u01(i.id, "crowd-age2") * 20), outfit: i.dress === "smart" ? "smart" : (u01(i.id, "crowd-outfit") < 0.75 ? "fan" : "hoodie") });
  if (i.group && l.cloth === "fan") recolour(l, i.group);
  return l;
}
/** A fan's top, trim and scarf in the group's colours (the looks pick a club's; the scene gives colours). */
function recolour(l: any, g: CrowdGroup) {
  if (l.cloth !== "fan") return;
  l.clothColours = { ...l.clothColours, top: g.shirt, trim: g.trim };
  if (l.scarf) l.scarf = { color: g.shirt, color2: g.trim };
  if (l.dress?.kit) l.dress = { ...l.dress, kit: { shirt: g.shirt, trim: g.trim } };
  l.kit = l.dress?.kit;
}

/** The men's head files a set of crowd people needs (load them all at once). */
export function crowdHeads(looks: readonly CrowdLookIn[]): ToonHead[] {
  const heads = new Set(toonHeadsFor([]));
  for (const i of looks) if (i.kind === "man") heads.add(manLook(i).L.head);
  return Array.from(heads);
}

/** Load the men's bodies once (every head the cast asks for). */
export function loadCrowdMen(loader: Loader, looks: readonly CrowdLookIn[]): Promise<GLTF> {
  return loadPeople3d(loader, "player", people3dLook(), crowdHeads(looks));
}

/** Build one crowd person (not yet in any scene; his clips at weight 0). */
export async function makeCrowdPerson(T: Three, SK: any, loader: Loader, men: GLTF, anims: GLTF, i: CrowdLookIn): Promise<CrowdPerson> {
  if (i.kind === "man") {
    const { L, dress } = manLook(i);
    const p = makePerson3d(T, SK, men, anims, { outline: 0, castShadow: false, who: i.id, toonHead: L.head, toonBody: L.build });
    dressPerson3d(T, p, { ...dress, number: null } as any);
    relaxHands(T, p);
    let hair: any = null;
    if (L.hairMesh && !i.noHair) {
      try { const H = await import("../style3d/toon/hair"); hair = await H.wearToonHair(T, loader, p, L.hairMesh, { outline: 0 }); } catch { hair = null; }
    }
    return { p, kind: "man", after: (dt) => hair?.update?.(dt), dispose: () => hair?.dispose?.() };
  }
  const { makeWoman3d } = await import("../people/women3d");
  const w = await makeWoman3d(T, SK, loader, anims, ownLook(i), { outline: 0, castShadow: false, face: "painted", detail: 0.5 });
  relaxHands(T, w.person);
  return { p: w.person, kind: i.kind, after: (dt) => w.update(dt), dispose: () => w.dispose() };
}

/** Pose a person at one moment of one clip (every other clip at weight 0). */
export function poseAt(p: Person3D, clip: string, t01: number) {
  for (const a of Object.values(p.actions)) { a.setEffectiveWeight(0); }
  const a = p.actions[clip] ?? p.actions.idle;
  if (!a) return;
  a.enabled = true;
  a.play();
  a.setEffectiveWeight(1);
  a.time = t01 * a.getClip().duration;
  p.mixer.update(0);
  p.root.updateMatrixWorld(true);
}

/** Moments of a clap clip with the hands furthest apart and closest together (0..1 of the clip). */
export function clapMoments(T: Three, p: Person3D, clip: string): [number, number] {
  const L = p.bones.LeftHand, R = p.bones.RightHand;
  if (!L || !R || !p.actions[clip]) return [0.1, 0.35];
  const a = new T.Vector3(), b = new T.Vector3();
  let far = 0, farT = 0, near = Infinity, nearT = 0.3;
  for (let k = 0; k < 24; k++) {
    const t = k / 24;
    poseAt(p, clip, t);
    L.getWorldPosition(a); R.getWorldPosition(b);
    const d = a.distanceTo(b);
    if (d > far) { far = d; farT = t; }
    if (d < near) { near = d; nearT = t; }
  }
  return [farT, nearT];
}

/**
 * Both arms up, over whatever he is doing (a crowd erupting: CrowdOptions.beats). `k`: 0 elbows bent, fists by the
 * ears, 1 reaching; `w`: how much of it. Laid over the pose the clip has just set, so call it after the mixer.
 */
export function raiseArms(T: Three, p: Person3D, k: number, w: number) {
  if (w <= 0) return;
  const root = p.root.getWorldQuaternion(new T.Quaternion()), a = new T.Vector3(), b = new T.Vector3(), to = new T.Vector3();
  const pq = new T.Quaternion(), q = new T.Quaternion(), turn = new T.Quaternion();
  // turn a bone so the next joint lies along `to` (his own frame), a share w of the way
  const aim = (bone: any, next: any, x: number, y: number, z: number) => {
    if (!bone || !next) return;
    bone.updateWorldMatrix(true, true);
    bone.getWorldPosition(a); next.getWorldPosition(b);
    b.sub(a).normalize(); to.set(x, y, z).normalize().applyQuaternion(root);
    turn.setFromUnitVectors(b, to);
    bone.getWorldQuaternion(q).premultiply(turn);
    bone.parent.getWorldQuaternion(pq);
    bone.quaternion.slerp(q.premultiply(pq.invert()), w);
  };
  for (const [side, s] of [["Left", 1], ["Right", -1]] as const) {
    const B = p.bones as Record<string, any>;
    aim(B[`${side}Arm`], B[`${side}ForeArm`], s * (0.86 - 0.42 * k), 0.42 + 0.5 * k, 0.24);
    aim(B[`${side}ForeArm`], B[`${side}Hand`], s * (0.1 + 0.16 * k), 1, 0.2 - 0.1 * k);
  }
  p.root.updateMatrixWorld(true);
}

export type { CrowdMood, CrowdPose };
