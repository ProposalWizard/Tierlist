/**
 * THE PEOPLE LAYER — STAND-IN. A thin adapter that gives the director the
 * agreed CutsceneActor interface (types.ts) on today's people3d bodies, so
 * the cut-scene system runs now. The real people layer (faces, expressions,
 * hand poses, props on hand bones, IK, look-at) is another builder's
 * (lib/star/cutscene/people.ts); peopleAdapter.ts swaps to it in one line.
 *
 * What this stand-in does: clips sampled from t, arm and leg IK, the one
 * body's fingers (named hand shapes), the pen grip measured off the real
 * fingertips (as the live signing does), head-and-neck look-at with a limit,
 * feet kept on the floor, a lean. Faces (B5, 20 Oct 2026): on a Style A head the
 * face moves (style3d/toon/face.ts): blinks, eyes that look where he looks and
 * wander a little, the expression of the beat, lips that move as he speaks.
 */
import { dressCloth, layBackPrint, type ClothKind } from "../style3d/toon/clothes";
import { groundSpeedOf } from "../three3d/stride";
import { RELAXED_FINGERS_DEG } from "../three3d/runPosture";
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { ActorSpec, BodyPart, CutsceneActor, CutscenePeople, CutscenePeopleInit, Expression, HandPose, ReachLag, Vec3 } from "./types";
import { FLUID_ON, shoulderFollow } from "./fluid";
import { shoulderBodyOf, clearArmsLive, trunkFrontLive, type ShoulderBody } from "../three3d/shoulderSet";

/** Each body's measures for the arm clearance, once per body file and build (B5c). */
const clearCache = new Map<string, ShoulderBody | null>();
import { loadPeople3d, makePerson3d, dressPerson3d, poseFingers, fingersDeg, fingerTip, hasFingers, toonHeadsFor, type FingerPose, type Person3D, type PersonModel } from "../people3d";
import { addClips, loadAnims3d, loadClipFile } from "../three3d/footballAnims";
import { addPerformance } from "../three3d/performanceFit";
import { solveArm, handWorldQuat, setBoneWorldQuat, rotateBoneWorld, type HandAxes } from "../signing3dRig";
import { basisTurn } from "./hold";
import { closeOn, gripPlace, gripProp, type PropGrip } from "../people/grip";
import { newNumberCanvas, drawShirtBack, drawShirtNumber } from "../signing3dTextures";
import { toonYou } from "../style3d/toon/bodies";
import { addToonFace, toonFaceFor, type ToonFaceRig } from "../style3d/toon/face";
import { applyToonFaceId } from "../style3d/toon/faceIdApply";
import { wearToonHair, type ToonHairOn } from "../style3d/toon/hair";

type Three = typeof import("three");

/** Finger shapes, degrees per joint (root first). Pen/shake/relax/open/flat are the live signing's own. */
export const HAND_SHAPES: Record<HandPose, Parameters<typeof fingersDeg>[0]> = {
  relax: RELAXED_FINGERS_DEG, // (the same loose hand as everywhere else in 3D: three3d/runPosture.ts; it was half as curled, a flat hand hanging)
  open: { thumb: [0, 0, 0], index: [4, 6, 4], middle: [6, 8, 5], ring: [8, 10, 6], little: [10, 12, 8], thumbSwing: -10 },
  flat: { thumb: [0, 5, 5], index: [3, 5, 3], middle: [3, 5, 3], ring: [4, 6, 4], little: [5, 7, 5], thumbSwing: 0 },
  spread: { thumb: [0, 0, 0], index: [0, 2, 2], middle: [0, 2, 2], ring: [0, 2, 2], little: [0, 2, 2], thumbSwing: -25 },
  pen: { thumb: [28, 8, 2], index: [35, 45, 20], middle: [45, 58, 30], ring: [65, 80, 45], little: [72, 85, 50], thumbSwing: 32 },
  shake: { thumb: [0, 12, 15], index: [25, 55, 35], middle: [28, 58, 38], ring: [30, 60, 40], little: [32, 62, 42], thumbSwing: 15 },
  fist: { thumb: [16, 64, 8], index: [82, 98, 62], middle: [86, 100, 62], ring: [88, 100, 60], little: [90, 98, 58], thumbSwing: 36 },
  grip: { thumb: [37, -6, 17], index: [20, 32, 62], middle: [26, 63, 43], ring: [24, 60, 40], little: [18, 30, 54], thumbSwing: 23 },
  pinch: { thumb: [18, 18, 4], index: [42, 46, 20], middle: [54, 62, 34], ring: [64, 74, 40], little: [68, 80, 44], thumbSwing: 30 },
  point: { thumb: [16, 60, 12], index: [2, 3, 2], middle: [86, 100, 62], ring: [88, 100, 60], little: [90, 98, 58], thumbSwing: 30 },
  "thumbs-up": { thumb: [-34, -6, -10], index: [84, 98, 62], middle: [88, 100, 62], ring: [90, 100, 60], little: [92, 98, 58], thumbSwing: -6 },
  clap: { thumb: [0, 4, 4], index: [2, 4, 3], middle: [2, 4, 3], ring: [3, 5, 3], little: [4, 6, 4], thumbSwing: -5 },
  wave: { thumb: [0, 0, 0], index: [0, 3, 3], middle: [0, 3, 3], ring: [2, 4, 3], little: [3, 5, 4], thumbSwing: -15 },
};
const SHAPES = new Map<HandPose, FingerPose>();
export function handShape(p: HandPose): FingerPose {
  let f = SHAPES.get(p);
  if (!f) { f = fingersDeg(HAND_SHAPES[p] ?? HAND_SHAPES.relax); SHAPES.set(p, f); }
  return f;
}
/** Blend finger poses by weight. */
function mixPose(a: FingerPose, b: FingerPose, k: number): FingerPose {
  const out: FingerPose = {};
  for (const f of ["thumb", "index", "middle", "ring", "little"] as const) {
    const x = a[f] ?? [0, 0, 0], y = b[f] ?? [0, 0, 0];
    out[f] = [0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * k) as [number, number, number];
  }
  out.thumbSwing = (a.thumbSwing ?? 0) + ((b.thumbSwing ?? 0) - (a.thumbSwing ?? 0)) * k;
  return out;
}

/** The pen between thumb and index pads, resting on the web (the live signing's GRIP). */
const GRIP = { padIn: 0.004, webOut: 0.035, tipOut: 0.032 };
/** What the "grip" hand is closed on when nobody says: a microphone's handle, a rail (HAND_SHAPES.grip is this, solved). */
const HANDLE = { r: 0.0125 };

export function createStubPeople(init: CutscenePeopleInit): CutscenePeople {
  const T = init.T as Three;
  const loader = init.loader as { loadAsync(url: string): Promise<unknown> };
  let animsP: Promise<[GLTF, GLTF | null, GLTF | null]> | null = null;
  const anims = () => (animsP ??= Promise.all([
    loadPeople3d(loader, "anims", init.body),
    loadAnims3d(loader as never, "football").catch(() => null),
    loadAnims3d(loader as never, "casino").catch(() => null),
  ]));
  // this scene's own clip files (a whole-body performance made for it), fitted to every body's own joints
  let ownP: Promise<GLTF[]> | null = null;
  const own = () => (ownP ??= Promise.all((init.clipFiles ?? []).map((f) => loadClipFile(loader as never, f))));
  // a scene made for a performance holds on him close up, his arms right up: finer clothes and ink (default off)
  const show = !!init.clipFiles?.length;
  const made: StubActor[] = [];
  return {
    async create(spec) {
      const [[a, fb, cs], extra] = await Promise.all([anims(), own()]);
      const body = (spec.look.body ?? "player") as PersonModel;
      const out = spec.look.outfit ?? (body === "manager" ? "suit" : "kit");
      // a people preset (casting.ts castAll: everyone but you): his own head, build, clothes, drawn face and modelled hair
      const L = spec.look.people ?? null;
      // a woman (job U; casting.ts castAll gave her a women.ts look): her own body file, hair, face and clothes on
      // the same skeleton and clips as the men (lib/star/people/women3d.ts)
      // a kid (casting.ts castAll: a boy's or a teen lad's look, people/kids.ts) the same way, on his own body
      if (L && ("woman" in L || "kid" in L)) {
        const W3 = await import("../people/women3d");
        const w = await W3.makeOwnBody3d(T, init.SkeletonUtils, loader, a, L as import("../people/women3d").OwnLook, { outline: spec.outline, castShadow: spec.castShadow, outlineNear: 2.5, detail: spec.look.detail ?? 1 });
        if (fb) addClips(T, w.person, fb);
        if (cs) addClips(T, w.person, cs);
        for (const g of extra) addPerformance(T, w.person, g);
        for (const act of Object.values(w.person.actions)) { act.enabled = true; act.play(); act.setEffectiveWeight(0); }
        // her own key, so the arm clearance measured on her body is never a man's of the same head (StubActor)
        w.person.toonKey = `${String(w.person.meta.file)}|woman`;
        const actor = new StubActor(T, spec.id, w.person);
        actor.face = w.face;
        actor.hair = w.hair;
        const more = spec.look.extras?.(T, w.person);
        actor.extra = more ? { dispose() { more.dispose(); w.wear?.dispose(); } } : w.wear;
        made.push(actor);
        return actor;
      }
      // only this person's head (Style A; lag pass 4): the files are cached, so the cast shares them
      // you, dressed by the places' own wearer (the transition clips: the same you as the garden, the house, the compound)
      if (spec.look.wear) {
        const { buildWearer } = await import("../home3d/wear");
        const w = spec.look.wear as import("../home3d/wear").WearInput;
        const p = await buildWearer(T, init.SkeletonUtils, loader, { ...w, outline: spec.outline, castShadow: spec.castShadow });
        if (fb) addClips(T, p, fb);
        if (cs) addClips(T, p, cs);
        for (const g of extra) addPerformance(T, p, g);
        for (const act of Object.values(p.actions)) { act.enabled = true; act.play(); act.setEffectiveWeight(0); }
        const actor = new StubActor(T, spec.id, p);
        actor.face = addToonFace(T, p);
        made.push(actor);
        return actor;
      }
      const model = await loadPeople3d(loader, L ? "player" : body, init.body, L ? [L.head] : toonHeadsFor([{ who: spec.id, you: (spec.role === "you" || spec.id === "you"), suit: out === "suit" }]));
      const preset = !!L && !!(model as { toonBodies?: unknown }).toonBodies;
      const p = makePerson3d(T, init.SkeletonUtils, model, a, {
        outline: spec.outline, castShadow: spec.castShadow, outlineNear: 2.5,
        who: spec.id, you: (spec.role === "you" || spec.id === "you"), suit: out === "suit",
        ...(preset ? { toonHead: L!.head, toonBody: L!.build } : {}),
      });
      if (fb) addClips(T, p, fb);
      if (cs) addClips(T, p, cs);
      for (const g of extra) addPerformance(T, p, g);
      for (const act of Object.values(p.actions)) { act.enabled = true; act.play(); act.setEffectiveWeight(0); }
      let hair: ToonHairOn | null = null;
      // real clothes (style3d/toon/clothes): cut from the body, by role; a body it cannot dress keeps the painted ones
      const kind = spec.look.cloth?.kind ?? clothKindFor(spec, out);
      if (preset && p.toonHead === L!.head) {
        dressPreset(T, p, spec, L!);
        if (kind) dressCloth(T, p, kind, spec.id, { ...(spec.look.cloth ? { colours: spec.look.cloth.colours, fullShorts: true } : {}), back: shirtBack(T, p, spec), armsUp: show });
        if (L!.faceId) applyToonFaceId(T, p, L!.faceId, { detail: spec.look.detail ?? 1 });
        if (L!.hairMesh) hair = await wearToonHair(T, loader, p, L!.hairMesh, { outline: spec.outline ? 0.0045 : 0, castShadow: spec.castShadow }).catch(() => null);
      } else { dress(T, p, spec); if (kind) dressCloth(T, p, kind, spec.id, { back: shirtBack(T, p, spec), armsUp: show }); }
      const actor = new StubActor(T, spec.id, p);
      // the face that moves (a Style A head with measured spots; anything else stays as painted)
      actor.face = addToonFace(T, p);
      actor.hair = hair;
      if (spec.look.extras) actor.extra = spec.look.extras(T, p);
      // his name and number lie flat as he runs into his own performance (a clip named "<scene>:<him>"), not in the rest pose
      const his = spec.look.back ? actor.clips().find((n) => n.endsWith(`:${spec.id}`)) : undefined;
      if (his) layBackPrint(T, p, 9, (k) => actor.poseClips([[his, k * 0.15, 1]]));
      made.push(actor);
      return actor;
    },
    dispose() { for (const a of made) a.dispose(); made.length = 0; },
  };
}

/**
 * Which real clothes a cast member wears (Harry, 20 Nov 2026: "why would someone in the crowd be wearing … shorts"):
 * suits for the manager, chairman, agent and The Icon; shirt, trousers and a press pass for the press; the club
 * tracksuit for the player at the press desk and the staff; the match kit on the pitch; fans and family in
 * the wardrobe (replica shirt and jeans, a hoodie, a polo).
 */
function clothKindFor(spec: ActorSpec, out: string): ClothKind | null {
  const r = spec.role as string;
  if (r === "manager" || r === "chairman" || r === "agent" || r === "mentor") return "suit";
  if (r === "journalist" || r === "presenter") return "press";
  // fans and family (round 3): off the pitch, never shorts and boots. A replica shirt and jeans for most, a hoodie
  // and joggers for some; family in a polo or a hoodie. Picked from the id, so the same person dresses the same.
  if (r === "fan" || r === "family") {
    let h = 0; for (const ch of spec.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    if (r === "family") return h % 3 === 0 ? "fan" : h % 3 === 1 ? "polo" : "hoodie";
    return h % 3 === 2 ? "hoodie" : "fan";
  }
  if (out === "tracksuit") return "tracksuit";
  if (out === "kit" || out === "keeper") return "kit";
  return null;
}

/** The back of a shirt the camera follows (ActorLook.back): his surname over a full-size number, in the trim, or in
 *  white or navy on a shirt the trim would not be read on. Null: the plain number, as every other scene has it. */
function shirtBack(T: Three, p: Person3D, spec: ActorSpec): THREE.Texture | null {
  const L = spec.look, u = p.u as Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!L.back || L.number == null || typeof document === "undefined") return null;
  const shirt = u.uShirt?.value as THREE.Color | undefined, trim = u.uTrim?.value as THREE.Color | undefined;
  const lum = (k?: THREE.Color) => (k ? 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b : 0), ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const ls = lum(shirt), ink = trim && ratio(lum(trim), ls) >= 2.6 ? `#${trim.getHexString()}` : ls > 0.32 ? "#101828" : "#ffffff";
  const c = document.createElement("canvas"); c.width = c.height = 512;
  drawShirtBack(c, spec.role === "you" || spec.id === "you" ? toonYou().name : null, L.number, ink);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** A people preset's clothes (presets.ts `dress`), plus the scene's kit and shirt number. */
function dressPreset(T: Three, p: Person3D, spec: ActorSpec, L: NonNullable<ActorSpec["look"]["people"]>) {
  const look = spec.look;
  let number: THREE.Texture | null = null;
  if (L.kit && look.number != null) {
    const c = newNumberCanvas(); drawShirtNumber(c, look.number);
    number = new T.CanvasTexture(c); number.colorSpace = T.SRGBColorSpace;
  }
  const acc = [...L.dress.accessories, ...(look.accessories ?? [])];
  if (spec.role === "keeper") acc.push({ slot: "hands", color: "#f5f5f5", color2: "#16a34a" } as never);
  dressPerson3d(T, p, { ...L.dress, kit: L.kit ? { ...L.kit, ...(look.kit ?? {}) } : undefined, number, accessories: acc } as never);
}

function dress(T: Three, p: Person3D, spec: ActorSpec) {
  const L = spec.look;
  const out = L.outfit ?? (L.body === "manager" ? "suit" : "kit");
  let kit = L.kit;
  const acc = [...(L.accessories ?? [])];
  if (out === "tracksuit") {
    const c = L.kit?.shirt ?? "#1f2433";
    kit = { shirt: shade(c, -0.55), trim: shade(c, -0.6) };
    acc.push({ slot: "arms", color: shade(c, -0.55) }, { slot: "neck", color: shade(c, -0.55) });
  } else if (out === "casual") {
    kit = { shirt: L.kit?.shirt ?? "#e8e4dc", trim: "#2b3442" };
  } else if (out === "keeper") {
    kit = L.kit ?? { shirt: "#16a34a", trim: "#0b3d1d" };
    acc.push({ slot: "hands", color: "#f5f5f5", color2: "#16a34a" });
  } else if (out === "training-bib") {
    kit = { shirt: "#d9f99d", trim: "#1f2433" };
  }
  let number: THREE.Texture | null = null;
  if (L.number != null && (out === "kit" || out === "keeper")) {
    const c = newNumberCanvas(); drawShirtNumber(c, L.number);
    number = new T.CanvasTexture(c); number.colorSpace = T.SRGBColorSpace;
  }
  // a tracksuit on a Style A kit head is the whole set, as the people presets wear it: long sleeves AND trousers
  // (it was sleeves painted over a kit, so he sat at the press desk in a top and shorts, bare knees showing)
  const suit = out === "tracksuit" && p.toonHead && kit ? { coat: kit.shirt, trousers: kit.shirt, shirt: kit.shirt, tie: kit.shirt, shoes: "#141416" } : undefined;
  dressPerson3d(T, p, { skin: L.skin, hair: L.hair, grey: L.grey, kit, number, accessories: suit ? acc.filter((a) => a.slot !== "arms" && a.slot !== "neck") : acc, face: (L.face as never) ?? null, ...(suit ? { suit } : {}) } as never);
}

/** Lighten (+) or darken (−) a hex colour. */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = (s: number) => { const v = (n >> s) & 255; return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); };
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
}

const EXPR_HEAD: Partial<Record<Expression, number>> = { sad: 0.16, disappointed: 0.12, crying: 0.2, proud: -0.06, elated: -0.12, shout: -0.1, determined: 0.03 };

class StubActor implements CutsceneActor {
  readonly root: THREE.Object3D;
  private fingers: Record<"L" | "R", FingerPose>;
  /** What each hand holds this frame (holding(), people/grip.ts), and how far the fingers have closed on it. */
  private held: Partial<Record<"L" | "R", { thing: PropGrip; w: number }>> = {};
  private headRestLocal: THREE.Quaternion;
  private yaw = 0;
  private axes: Record<"L" | "R", HandAxes>;
  private exprTilt = 0;
  /** The moving face (null: a head with no measured face). */
  face: ToonFaceRig | null = null;
  /** A modelled hairstyle worn on top (a people preset's): kept at rest, the director poses from t alone. */
  hair: ToonHairOn | null = null;
  /** A whole performance plays this frame (types.ts CutsceneActor): expressions leave the head alone. */
  headFromClip = false;
  /** A woman's own parts (women3d.ts: her overlays), disposed with her. */
  extra: { dispose(): void } | null = null;
  private exprW: Record<string, number> = {};
  private blink = 0;
  private talk = 0;
  private gaze: [number, number] = [0, 0];
  private wander: [number, number] = [0, 0];

  constructor(private T: Three, readonly id: string, readonly person: Person3D) {
    this.root = person.root;
    this.fingers = { L: handShape("relax"), R: handShape("relax") };
    // the head's world turn in the bind pose, root unturned
    person.rest.forEach(([pp, q], b) => { b.position.copy(pp); b.quaternion.copy(q); });
    person.root.rotation.set(0, 0, 0);
    person.root.updateMatrixWorld(true);
    this.headRestLocal = new T.Quaternion();
    person.bones.Head.getWorldQuaternion(this.headRestLocal);
    const ax = (s: "L" | "R"): HandAxes => {
      const h = person.hand[s];
      return { along: h.along, palm: h.palm, side: new T.Vector3().crossVectors(h.along, h.palm).normalize() };
    };
    this.axes = { L: ax("L"), R: ax("R") };
    // the body's own torso, legs, head and arm thickness, measured at the bind pose (B5c, shoulderSet.ts)
    const key = person.toonKey ?? (person.body.geometry as { uuid?: string }).uuid ?? id;
    if (!clearCache.has(key)) {
      let sb: ShoulderBody | null = null;
      try { sb = shoulderBodyOf(T, person.root.children[0] ?? person.root, person.bones as Record<string, THREE.Bone>, person.body, key); } catch { sb = null; }
      clearCache.set(key, sb);
    }
    this.clear = clearCache.get(key) ?? null;
  }
  private clear: ShoulderBody | null = null;

  clearArms(w: number, skip?: { L?: boolean; R?: boolean }) {
    if (!this.clear || w <= 0) return;
    this.root.updateMatrixWorld(true);
    clearArmsLive(this.T, this.clear, this.person.bones as Record<string, THREE.Bone>, w, skip);
  }

  get coat() { return !!this.extra; }
  trunkFront(p: THREE.Vector3, out: THREE.Vector3) {
    if (!this.clear) return undefined;
    this.root.updateMatrixWorld(true);
    const d = trunkFrontLive(this.T, this.clear, this.person.bones as Record<string, THREE.Bone>, p, out);
    // (the skin's: his clothes lie over it, a coat thicker than a shirt)
    return d === undefined ? d : d + (this.extra ? 0.032 : 0.012);
  }

  clips() { return Object.keys(this.person.actions); }
  clipDuration(n: string) { return this.person.actions[n]?.getClip().duration ?? 1; }
  groundSpeed(n: string) { return groundSpeedOf(this.person.actions[n]?.getClip()); }

  beginFrame() {
    this.fingers = { L: handShape("relax"), R: handShape("relax") };
    this.held = {};
    this.exprTilt = 0;
    this.exprW = {}; this.blink = 0; this.talk = 0; this.gaze = [0, 0]; this.wander = [0, 0];
    this.headFromClip = false;
  }

  poseClips(entries: [string, number, number][]) {
    const p = this.person;
    for (const a of Object.values(p.actions)) a.setEffectiveWeight(0);
    for (const [name, time, w] of entries) {
      const a = p.actions[name];
      if (!a) continue;
      a.enabled = true;
      a.setEffectiveWeight(w);
      a.time = Math.max(0, Math.min(time, a.getClip().duration - 1e-3));
    }
    p.base.forEach(([pos, q], b) => { b.position.copy(pos); b.quaternion.copy(q); });
    p.mixer.update(0);
    p.base.forEach(([pos, q], b) => { pos.copy(b.position); q.copy(b.quaternion); });
  }

  setRoot(pos: Vec3, yaw: number) {
    this.yaw = yaw;
    this.root.position.set(pos[0], pos[1], pos[2]);
    this.root.rotation.set(0, yaw, 0);
    this.root.updateMatrixWorld(true);
  }

  /** Keep the clip's hips over the root (gaits are run in place by the director). */
  hipsInPlace(w: number) {
    const p = this.person, h = p.bones.Hips, r = p.hipsRest;
    h.position.x += (r.x - h.position.x) * w;
    h.position.z += (r.z - h.position.z) * w;
    this.root.updateMatrixWorld(true);
  }

  bone(n: string) { return this.person.bones[n] ?? null; }

  private wp(o: THREE.Object3D) { const v = new this.T.Vector3(); o.getWorldPosition(v); return v; }
  private dirOf(x: number, y: number, z: number) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    return new this.T.Vector3(x * c + z * s, y, -x * s + z * c).normalize();
  }

  point(part: BodyPart): THREE.Vector3 {
    const B = this.person.bones;
    switch (part) {
      case "head": return this.wp(B.Head).add(new this.T.Vector3(0, 0.1, 0));
      case "eyes": {
        const q = new this.T.Quaternion(); B.Head.getWorldQuaternion(q);
        const off = new this.T.Vector3(0, 0.125, 0.095).applyQuaternion(this.headRestLocal.clone().invert()).applyQuaternion(q);
        return this.wp(B.Head).add(off);
      }
      case "chest": return this.wp(B.Spine).add(new this.T.Vector3(0, 0.06, 0)).add(this.dirOf(0, 0, 1).multiplyScalar(0.1));
      case "hips": return this.wp(B.Hips);
      case "feet": { const a = this.wp(B.LeftFoot), b = this.wp(B.RightFoot); return a.add(b).multiplyScalar(0.5).setY(this.root.position.y); }
      case "hand.L": return this.wp(B.LeftHand);
      case "hand.R": return this.wp(B.RightHand);
      case "shoulder.L": return this.wp(B.LeftArm);
      case "shoulder.R": return this.wp(B.RightArm);
      case "knee.L": return this.wp(B.LeftLeg);
      case "knee.R": return this.wp(B.RightLeg);
      case "crown": {
        // the head's own top (its bone's rest offset to head_end, through its scale), hair included
        const he = B.head_end ?? null;
        if (he) return this.wp(he).add(new this.T.Vector3(0, 0.012, 0));
        return this.wp(B.Head).add(new this.T.Vector3(0, 0.24, 0));
      }
    }
    return this.wp(B.Hips);
  }

  lean(rad: number, side = 0) {
    if (!rad && !side) return;
    const B = this.person.bones;
    const fwd = this.dirOf(0, 0, 1);
    const axF = new this.T.Vector3(0, 1, 0).cross(fwd).normalize();
    for (const b of ["Spine02", "Spine01", "Spine"]) {
      if (!B[b]) continue;
      if (rad) rotateBoneWorld(this.T, B[b], new this.T.Quaternion().setFromAxisAngle(axF, rad / 3), false);
      if (side) rotateBoneWorld(this.T, B[b], new this.T.Quaternion().setFromAxisAngle(fwd, side / 3), false);
    }
    // everything above the hips brought up to date once, after the turns (Spine02 is the lowest of the three)
    (B.Spine02 ?? B.Spine01 ?? B.Spine)?.updateMatrixWorld(true);
  }

  plantFeet(w: number) {
    if (w <= 0) return;
    this.root.updateMatrixWorld(true);
    const B = this.person.bones;
    const low = Math.min(this.wp(B.LeftFoot).y, this.wp(B.RightFoot).y) - this.root.position.y;
    const want = this.person.meta.joints.LeftFoot[1];
    this.root.position.y += Math.max(-0.12, Math.min(0.08, want - low)) * w;
    this.root.updateMatrixWorld(true);
  }

  reach(hand: "L" | "R", wrist: THREE.Vector3, along: THREE.Vector3 | null, palm: THREE.Vector3 | null, w: number, pole?: THREE.Vector3, lag?: ReachLag) {
    const wl = lag?.lower ?? w, wh = lag?.hand ?? w;
    if (w <= 0 && wl <= 0 && wh <= 0) return;
    const S = hand === "R" ? "Right" : "Left";
    const B = this.person.bones;
    const ha = B[`${S}Hand`];
    // the collarbone goes with the arm (up for a hand above the shoulder, forward for a reach): a real
    // shoulder is never a fixed socket (fluid.ts, B5c)
    const sh = B[`${S}Shoulder`];
    if (sh && w > 0 && FLUID_ON.on) {
      const sp = this.wp(B[`${S}Arm`]);
      const len = sp.distanceTo(this.wp(B[`${S}ForeArm`])) + this.wp(B[`${S}ForeArm`]).distanceTo(this.wp(ha));
      const d = wrist.clone().sub(sp);
      const f = shoulderFollow(d.y / len, d.dot(this.dirOf(0, 0, 1)) / len);
      const sg = hand === "L" ? 1 : -1;
      if (f.raise) rotateBoneWorld(this.T, sh, new this.T.Quaternion().setFromAxisAngle(this.dirOf(0, 0, 1), sg * f.raise * w));
      if (f.forward) rotateBoneWorld(this.T, sh, new this.T.Quaternion().setFromAxisAngle(new this.T.Vector3(0, 1, 0), -sg * f.forward * w));
    }
    const pl = pole ?? this.dirOf(hand === "R" ? -0.8 : 0.8, -0.55, -0.3);
    solveArm(this.T, B[`${S}Arm`], B[`${S}ForeArm`], ha, wrist, pl, w, wl);
    if (along && palm && wh > 0) {
      const qa = ha.quaternion.clone();
      setBoneWorldQuat(this.T, ha, handWorldQuat(this.T, this.axes[hand], along, palm));
      if (wh < 1) { ha.quaternion.copy(qa.slerp(ha.quaternion.clone(), wh)); ha.updateMatrixWorld(true); }
    }
  }

  reachFoot(foot: "L" | "R", ankle: THREE.Vector3, w: number, pole?: THREE.Vector3) {
    if (w <= 0) return;
    const S = foot === "R" ? "Right" : "Left";
    const B = this.person.bones;
    solveArm(this.T, B[`${S}UpLeg`], B[`${S}Leg`], B[`${S}Foot`], ankle, pole ?? this.dirOf(0, 0, 1), w);
  }

  hand(hand: "L" | "R", pose: HandPose, w: number) {
    if (w <= 0) return;
    this.fingers[hand] = w >= 1 ? handShape(pose) : mixPose(this.fingers[hand], handShape(pose), w);
    if (hasFingers(this.person)) poseFingers(this.T, this.person, hand, this.fingers[hand]);
  }

  holding(hand: "L" | "R", thing: PropGrip, w: number) { this.held[hand] = { thing, w }; }

  private applyFingers() {
    if (!hasFingers(this.person)) return;
    for (const s of ["L", "R"] as const) {
      const h = this.held[s], on = h && closeOn(this.T, this.person, s, h.thing);
      poseFingers(this.T, this.person, s, h && on ? mixPose(this.fingers[s], on.pose, h.w) : this.fingers[s]);
    }
  }

  gripFrame(hand: "L" | "R", grip: HandPose) {
    const p = this.person;
    const S = hand === "R" ? "Right" : "Left";
    const hq = new this.T.Quaternion(); p.bones[`${S}Hand`].getWorldQuaternion(hq);
    const h = p.hand[hand];
    const along = h.along.clone().applyQuaternion(hq), palm = h.palm.clone().applyQuaternion(hq), thumb = h.thumb.clone().applyQuaternion(hq);
    const W = this.wp(p.bones[`${S}Hand`]);
    if (grip === "pen" && hasFingers(p)) {
      this.applyFingers();
      const ti = fingerTip(this.T, p, hand, "index")!, tt = fingerTip(this.T, p, hand, "thumb")!;
      const G = ti.clone().add(tt).multiplyScalar(0.5).addScaledVector(palm, GRIP.padIn);
      const mcpI = this.wp(p.fingers![hand].index.bones[0]), mcpT = this.wp(p.fingers![hand].thumb.bones[1]);
      const web = mcpI.add(mcpT).multiplyScalar(0.5).addScaledVector(palm, -GRIP.webOut);
      const axis = web.sub(G).normalize();
      return { pos: G.clone().addScaledVector(axis, -GRIP.tipOut), axis, up: palm.clone().negate() };
    }
    if (grip === "pen") {
      const pad = W.clone().addScaledVector(along, h.len * 0.82).addScaledVector(palm, 0.02).addScaledVector(thumb, 0.03);
      const web = W.clone().addScaledVector(along, h.len * 0.3).addScaledVector(thumb, 0.075);
      const axis = web.sub(pad).normalize();
      return { pos: pad.clone().addScaledVector(axis, -0.026), axis, up: palm.clone().negate() };
    }
    // a thing in the closed hand: in the crook of the fingers, where they close on it (people/grip.ts; a body without
    // finger bones: across the palm, a little in from the knuckles)
    const thing = this.held[hand] && gripProp(this.T, p, hand, this.held[hand]!.thing);
    if (thing) return { pos: thing.pos, axis: thing.axis, up: thing.up };
    const held = closeOn(this.T, p, hand, HANDLE);
    if (held) { const at = gripPlace(this.T, p, hand, held.at); return { pos: at.pos, axis: at.axis, up: at.up }; }
    const pos = W.clone().addScaledVector(along, h.len * 0.55).addScaledVector(palm, 0.035);
    // a held thing stands up out of the fist the way the thumb points (a mic, a statue, a bottle)
    const axis = thumb.clone().sub(palm.clone().multiplyScalar(thumb.dot(palm))).normalize();
    return { pos, axis, up: palm.clone() };
  }

  handFrame(hand: "L" | "R") {
    const q = new this.T.Quaternion(); this.person.bones[hand === "R" ? "RightHand" : "LeftHand"].getWorldQuaternion(q);
    return { along: this.axes[hand].along.clone().applyQuaternion(q), palm: this.axes[hand].palm.clone().applyQuaternion(q) };
  }

  holdTool(hand: "L" | "R", grip: HandPose, tip: THREE.Vector3, dir: THREE.Vector3, up: THREE.Vector3, w: number, pole?: THREE.Vector3) {
    if (w <= 0) return;
    const T = this.T;
    const S = hand === "R" ? "Right" : "Left";
    const B = this.person.bones;
    const chain = [`${S}Shoulder`, `${S}Arm`, `${S}ForeArm`, `${S}Hand`].map((n) => B[n]).filter(Boolean);
    const saved = chain.map((b) => b.quaternion.clone());
    const ha = B[`${S}Hand`];
    // the tool in the hand's own frame (the fingers in the grip first: the pads move with them)
    this.hand(hand, grip, 1);
    const hq = new T.Quaternion(); ha.getWorldQuaternion(hq);
    const inv = hq.clone().invert();
    const W = this.wp(ha);
    const g0 = this.gripFrame(hand, grip);
    const tipL = g0.pos.clone().sub(W).applyQuaternion(inv);
    // the hand turned so the tool's axis and up go where they are wanted
    const Q = basisTurn(T, g0.axis.clone().applyQuaternion(inv), g0.up.clone().applyQuaternion(inv), dir, up);
    const along = this.axes[hand].along.clone().applyQuaternion(Q), palm = this.axes[hand].palm.clone().applyQuaternion(Q);
    let wrist = tip.clone().sub(tipL.clone().applyQuaternion(Q));
    for (let i = 0; i < 3; i++) {
      chain.forEach((b, j) => b.quaternion.copy(saved[j]));
      this.root.updateMatrixWorld(true);
      this.reach(hand, wrist, along, palm, 1, pole);
      this.hand(hand, grip, 1);
      wrist = wrist.add(tip.clone().sub(this.gripFrame(hand, grip).pos));
    }
    if (w < 1) {
      const solved = chain.map((b) => b.quaternion.clone());
      chain.forEach((b, j) => { b.quaternion.copy(saved[j]).slerp(solved[j], w); });
      this.root.updateMatrixWorld(true);
    }
  }

  lookAt(target: THREE.Vector3, w: number) {
    if (w <= 0) return;
    const B = this.person.bones;
    const T = this.T;
    const hq = new T.Quaternion(); B.Head.getWorldQuaternion(hq);
    const rootQ = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), this.yaw);
    const restW = rootQ.clone().multiply(this.headRestLocal);
    const delta = hq.clone().multiply(restW.clone().invert());
    const cur = this.dirOf(0, 0, 1).applyQuaternion(delta);
    const eye = this.point("eyes");
    const want = target.clone().sub(eye).normalize();
    // no owl heads: at most 75° round and 45° up/down from the body's way
    const fwd = this.dirOf(0, 0, 1);
    const flat = new T.Vector3(want.x, 0, want.z).normalize();
    let yaw = Math.atan2(fwd.clone().cross(flat).y, fwd.dot(flat));
    yaw = Math.max(-1.3, Math.min(1.3, yaw));
    const pitch = Math.max(-0.8, Math.min(0.75, Math.asin(Math.max(-1, Math.min(1, want.y)))));
    const lim = fwd.clone().applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    lim.multiplyScalar(Math.cos(pitch)).setY(Math.sin(pitch)).normalize();
    const q = new T.Quaternion().setFromUnitVectors(cur, lim);
    q.slerp(new T.Quaternion(), 1 - w);
    rotateBoneWorld(T, B.neck, new T.Quaternion().copy(q).slerp(new T.Quaternion(), 0.55));
    // the head takes the rest, measured again after the neck moved
    const hq2 = new T.Quaternion(); B.Head.getWorldQuaternion(hq2);
    const cur2 = this.dirOf(0, 0, 1).applyQuaternion(hq2.multiply(restW.clone().invert()));
    const q2 = new T.Quaternion().setFromUnitVectors(cur2, lim).slerp(new T.Quaternion(), 1 - w);
    rotateBoneWorld(T, B.Head, q2);
    // the eyes take what the head could not (past the neck's limits, or a look only part of the way)
    const yawFull = Math.atan2(fwd.clone().cross(flat).y, fwd.dot(flat));
    const pitchFull = Math.asin(Math.max(-1, Math.min(1, want.y)));
    this.gaze = [
      Math.max(-1, Math.min(1, this.gaze[0] + ((yawFull - yaw) * w + yaw * (1 - w) * 0.6) / 0.45)),
      Math.max(-1, Math.min(1, this.gaze[1] + ((pitchFull - pitch) * w + pitch * (1 - w) * 0.6) / 0.3)),
    ];
  }

  /** Small eye movements on top of where he looks (the director's saccades), `w` of the way. */
  setGaze(x: number, y: number, w = 1) { this.wander = [x * w, y * w]; }

  setExpression(expr: Expression, amount: number) {
    // the face (toon/face.ts), and the head dropped or lifted a touch with the feeling
    this.exprTilt += (EXPR_HEAD[expr] ?? 0) * amount;
    this.exprW[expr] = (this.exprW[expr] ?? 0) + amount;
  }
  setBlink(c: number) { this.blink = Math.max(this.blink, c); }
  /** The lips move with the voice; the head moves a touch with it too (lifts on the stresses). */
  setMouth(o: number) { this.exprTilt -= o * (this.face ? 0.02 : 0.045); this.talk = Math.max(this.talk, o); }

  endFrame() {
    if (this.face) {
      this.face.set({
        face: toonFaceFor(this.exprW), blink: this.blink, talk: this.talk * 0.85,
        gaze: [this.gaze[0] + this.wander[0], this.gaze[1] + this.wander[1]],
      });
    }
    this.applyFingers();
    if (this.exprTilt && !this.headFromClip) {
      const axis = new this.T.Vector3(0, 1, 0).cross(this.dirOf(0, 0, 1)).normalize();
      rotateBoneWorld(this.T, this.person.bones.Head, new this.T.Quaternion().setFromAxisAngle(axis, this.exprTilt));
    }
    this.root.updateMatrixWorld(true);
  }

  dispose() { this.face?.dispose(); this.hair?.dispose(); this.extra?.dispose(); this.root.parent?.remove(this.root); }
}
