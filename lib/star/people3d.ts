/**
 * THE NEW 3D PEOPLE — the approved characters (Harry, 3 Oct 2026: simple,
 * clean, modern adults with a thin outline), shared by the live 3D signing
 * (signing3dScene.ts) and the walk-around 3D shop (shop3d/scene.ts).
 *
 * Files (public/star/people3d/, made small by scripts/people3d/build_people3d.py):
 *   player.glb (short hair), player-buzz.glb, player-long.glb, manager.glb
 *     — one skinned body each, 24 joints, a 1024 colour + normal texture.
 *       The player wears a plain WHITE kit; the manager a navy suit.
 *   anims.glb — the skeleton and every clip (bone turns + hip height only,
 *     so one clip plays on every body).
 *
 * Your player is painted live in the body's own shader, from where each
 * point sits in the REST pose (an A-pose, metres, y up, facing +z, his left
 * at +x) and the texture's own colour:
 *   - the white kit takes the club's shirt / shorts / socks colours, split
 *     by height (the shirt hem, under the knee, the ankle), keeping every
 *     fold and line of the white cloth; the shirt number goes on the back;
 *   - skin is brought to the chosen tone, hair to the chosen colour;
 *   - a face picture is laid over the face from the front, an oval that
 *     fades into the skin, its colour brought to the body's skin tone;
 *   - accessories are painted on the body where they sit (sleeves, wrist
 *     tape, gloves, headband, snood, armband, boots).
 * A second copy of the body, pushed out and drawn back-faces only, is the
 * thin dark outline.
 *
 * Pure three.js; no 2D canvas drawing here (signing3dTextures.ts does that).
 */
import { setAgeBody } from "./people/ageBody";
import { fitHipJoints } from "./three3d/hipFit";
import { fitStride, strideKey } from "./three3d/stride";
import { standClip, stanceFor, standingOn, type StanceId } from "./three3d/standing";
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadGltfCached } from "./three3d/perf";
import { loadModel3d, ktx2ModelUrl } from "./three3d/ktx2";

/** A person file: its packed-picture twin when it has one and the phone reads KTX2 (three3d/ktx2.ts), else the plain file. */
const loadPersonFile = (loader: { loadAsync(url: string): Promise<unknown> }, url: string): Promise<GLTF> =>
  loadModel3d(loader as never, url, (u) => loadGltfCached<GLTF>(loader, u));
import { makeHuman, defaultHumanSpec, HUMAN3D_FILE, type HumanSpec } from "./human3d/human";
import { humanBodyLook } from "./human3d/look";
import { withMocapOwn } from "./three3d/footballAnims";
import { motionLook } from "./motionLook";
import { playerStyleLook, type PlayerStyleLook } from "./style3d/toon/look";
import { matchPlayerStyle } from "./style3d/toon/matchLook";
import { TOON_FACE_LANDMARKS } from "./style3d/toon/faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "./style3d/toon/faceFileLandmarks";
import { sameSkinHands } from "./style3d/toon/handSkin";
import { TOON_PLAYER_HEADS, TOON_ALL_HEADS, toonHeadIsSuit, toonFileFor, toonFileIsJudged, TOON_BUILD_SCALE, TOON_SUIT_HEADS, TOON_HEM_FIX, hashId, toonBodyFor, toonHeadFor, toonYou, toonWearsSuit, toonKey, type ToonBody, type ToonHead } from "./style3d/toon/bodies";
import { patchToonBody, toonUniforms, toonShirtLayout } from "./style3d/toon/shader";
import { toonProportions, warpToonBody, type ToonPropId } from "./style3d/toon/proportions";
import { SMALL_INK } from "./style3d/smallMen";
import { PHOTO_FACES } from "./faceStyle";
import { wearOwnBeard } from "./style3d/toon/faceClean";
import { wearMould, facePull } from "./style3d/toon/mould";
import { collarBack, collarLine } from "./style3d/toon/clothes/outfits";
import { moveHair } from "./style3d/toon/hairMove";
import { brownEyes, allowedCut, allowedHair, allowedHead, wholeLook, type WholeLook } from "./people/allowedLooks";
import { yourSquadIds } from "./people/known";
import { kitPatternFor, KIT_PATTERN_CODE, type KitPattern } from "./style3d/toon/kitPattern";
import type { ToonHair } from "./style3d/toon/hairStyles";
import { relaxIdleArms, IDLE_POSTURE_CLIPS, RELAXED_FINGERS_DEG } from "./three3d/runPosture";
import { bootWorn, bootLookFromWorn } from "./wearables";

type Three = typeof import("three");

export const PEOPLE3D_FILES = {
  player: "/star/people3d/player.glb",
  "player-buzz": "/star/people3d/player-buzz.glb",
  "player-long": "/star/people3d/player-long.glb",
  manager: "/star/people3d/manager.glb",
  anims: "/star/people3d/anims.glb",
} as const;

/**
 * THE ONE BODY (Harry, 5 Oct 2026: "use the same models across all cutscenes
 * and 3D sections … they have really wide torsos and thin waists … his
 * fingers obviously don't move"). The same people as above, rebuilt by
 * scripts/people3d/build_onebody.py: an ordinary waist (the lats and
 * shoulders brought in, the waist filled out), and 15 finger bones a hand.
 * Settings → Look → "3D people: New | Old" picks these (New, the default) or
 * the files above exactly as they were (Old).
 */
export const ONEBODY_FILES = {
  player: "/star/onebody/player.glb",
  "player-buzz": "/star/onebody/player-buzz.glb",
  "player-long": "/star/onebody/player-long.glb",
  manager: "/star/onebody/manager.glb",
  anims: "/star/people3d/anims.glb",
} as const;

export type PeopleBody = "new" | "old";

export type PlayerModel = "player" | "player-buzz" | "player-long";
export type PersonModel = PlayerModel | "manager";

/** The saved hair style → the body that has it ("none" → the buzz cut). */
export function playerModelFor(style: "short" | "long" | "buzz" | "none" | undefined | null): PlayerModel {
  if (style === "long") return "player-long";
  if (style === "buzz" || style === "none") return "player-buzz";
  return "player";
}

type V3 = [number, number, number];

/** What build_people3d.py measured on each body (glb scene extras). */
export interface PersonMeta {
  model: PersonModel;
  skinAvg: V3;
  hairAvg: V3;
  face: { chinY: number; eyeY: number; browY: number; frontZ: number };
  kit: { hemY: number; sockY: number; bootY: number; collarY?: number; shortsLoY?: number; sleeveT?: number };
  joints: Record<string, V3>;
  /** `thick`: from the wrist joint's plane to the skin of the palm (metres; Style A's own hand, scripts/people3d/toon-hands.mjs). */
  hands: Record<"L" | "R", { along: V3; palm: V3; thumb: V3; len: number; thick?: number }>;
  /** The one body only: each finger's bones and the axes it bends about
   *  (rest pose, world). `axis` curls it towards the palm; the thumb's
   *  `swing` takes it across towards the fingers. `rad`: half the finger's thickness at
   *  each joint, metres (people/grip.ts closes a hand on a thing with it). */
  fingers?: Record<"L" | "R", Record<FingerName, { bones: string[]; axis: V3; dir: V3; len: number; swing?: V3; rad?: V3 }>>;
  /** The one body only: positions are stored as 16-bit steps (see makePerson3d). */
  quant?: { scale: number; offset: V3 };
  /** A Style A body (style3d/toon): its kit lines also carry the collar, shorts hem and sleeve end. */
  toon?: boolean;
  /** Sculpted by tools/heads3d: clean skin under a soft hair mask (toon/shader.ts uSoftHair). 2: shaved, no hair above the brows. */
  softHair?: number;
  /** A Style A body drawn at real proportions carries its own head, neck and hand scales
   *  (1, 1, 1: the file is already right), over TOON_LOOK_DEFAULT's cartoon ones. */
  look?: Partial<Pick<ToonLook, "head" | "neck" | "hands">>;
  /** A Style A body: the file's own model name (toon-p1, toon-f2 …); `model` becomes player or manager. */
  file?: string;
}

export type FingerName = "thumb" | "index" | "middle" | "ring" | "little";
export const FINGER_NAMES: FingerName[] = ["thumb", "index", "middle", "ring", "little"];

/** A hand's finger bends, radians, root joint first. `thumbSwing` takes the
 *  thumb across the palm towards the fingers. Missing fingers stay straight. */
export interface FingerPose {
  thumb?: [number, number, number];
  index?: [number, number, number];
  middle?: [number, number, number];
  ring?: [number, number, number];
  little?: [number, number, number];
  thumbSwing?: number;
}

interface FingerRig {
  bones: THREE.Bone[];
  rest: THREE.Quaternion[];
  /** The bend axis in each bone's own frame. */
  axis: THREE.Vector3[];
  swing?: THREE.Vector3;
  /** Root-to-tip direction in the last bone's own frame, and that bone's length. */
  dir: THREE.Vector3;
  tipLen: number;
}

/** A hand's axes in its own bone's space. */
export interface HandFrame { along: THREE.Vector3; palm: THREE.Vector3; thumb: THREE.Vector3; len: number }

export interface Person3D {
  /** Made from an id alone: the skin, hair and cut that go with his face (people/allowedLooks.ts). dressPerson3d always wears these, so a scene never paints one man's skin on another man's head. */
  whole?: WholeLook;
  root: THREE.Group;
  body: THREE.SkinnedMesh;
  outline: THREE.SkinnedMesh;
  bones: Record<string, THREE.Bone>;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  meta: PersonMeta;
  u: Record<string, { value: unknown }>;
  hand: Record<"L" | "R", HandFrame>;
  /** Every bone as the clips last left it (see poseClips). */
  base: Map<THREE.Bone, [THREE.Vector3, THREE.Quaternion]>;
  /** Every bone in the bind pose (the file's own). */
  rest: Map<THREE.Bone, [THREE.Vector3, THREE.Quaternion]>;
  /** The Hips bone's rest position (its parent's units: cm). */
  hipsRest: THREE.Vector3;
  /** The Armature's scale (cm → m). */
  unit: number;
  /** The one body only: each hand's fingers. */
  fingers?: Record<"L" | "R", Record<FingerName, FingerRig>>;
  /** Style A (Settings → Look → "Player style: New"): his build (Slim / Strong / Tall). */
  toon?: ToonBody;
  /** Style A: his head (face and haircut; one generated body each). */
  toonHead?: ToonHead;
  /** Style A: head + build, for scenes that keep spare bodies (toonKey). */
  toonKey?: string;
  /** Your own player (makePerson3d's `you`): Style A puts your name on the back. */
  you?: boolean;
  /** Style A: the proportions he was built to (style3d/toon/proportions.ts; "a" = as the file is). */
  prop?: ToonPropId;
  /** How he stands (three3d/standing.ts): even, or his weight on one leg. */
  stance?: StanceId;
}

/** A face picture fitted by faceFit.ts (or anything shaped like it). */
export interface FacePic {
  canvas: HTMLCanvasElement | HTMLImageElement;
  chinX: number; chinY: number; faceH: number;
}

export interface WornThing { slot: string; color: string; color2?: string; stripes?: string[] }

export interface PersonLook {
  skin: string;
  hair?: string;
  /** Club colours (players only). Shorts in the trim, socks in the shirt colour. */
  /** shorts: their own colour (most kits: the trim, which is the default). */
  kit?: { shirt: string; trim: string; shorts?: string; socks?: string; pattern?: KitPattern | null };
  /** Style A: the name arched over the back number (your own player: your surname, by default). */
  name?: string | null;
  /** Style A bodies: a crest picture for the chest (else a shield in the kit's colours). */
  badge?: THREE.Texture | null;
  /** The back of the shirt (a canvas texture of the number), or none. */
  number?: THREE.Texture | null;
  face?: FacePic | null;
  /** The photo's own skin tone, so its colour can be brought to the body's. */
  faceSkin?: string;
  accessories?: WornThing[];
  /** Manager: how grey his hair is (0..1). */
  grey?: number;
  /**
   * Style A, smart clothes (a person preset, lib/star/people/presets.ts): the suit's colours, or a
   * tracksuit / casual set on a kit body (the suit mode's long sleeves and trousers). Unset: as before.
   */
  suit?: { coat: string; trousers: string; shirt: string; tie: string; shoes?: string };
  /** Style A: a haircut on the modelled hair (0..1 each): scalp to skin (1 bald), beard off, stubble on; pattern 1 waves, 2 cornrows. Unset: as modelled. */
  hairCut?: { scalp?: number; beard?: number; stubble?: number; pattern?: number };
  /** Style A: how much darker than the hair the brows are drawn (0 as the hair … 0.6; a grey-haired man keeps brows that read). */
  browDark?: number;
  /**
   * Style A: a modelled hairstyle worn on his close-cut head (style3d/toon/hairStyles.ts; a footballer's likeness,
   * lib/star/people/likeness.ts), put on when its file is in. null takes one off. Unset: whatever he has stays.
   */
  hairMesh?: ToonHair | null; // (not worn since 28 Dec 2026: no hair is laid on a man's head, RUL-3D-026)
}

// ── Loading ───────────────────────────────────────────────────────────────

const cache = new Map<string, Promise<GLTF>>();

/**
 * Style A, ONE head only (Home and the title screen show just you, so they
 * never fetch the other heads). makePerson3d reads it like loadPeople3d's set.
 */
export function loadToonHead(loader: { loadAsync(url: string): Promise<unknown> }, asked: ToonHead): Promise<GLTF> {
  const head = allowedHead(asked);
  const url = toonFileFor(head);
  let g = cache.get(url);
  if (!g) {
    g = loadPersonFile(loader, url);
    g.catch(() => cache.delete(url));
    cache.set(url, g);
  }
  return g.then((one) => {
    const set: GLTF[] = [];
    set[TOON_ALL_HEADS.indexOf(head)] = one;
    return { ...one, toonBodies: set, toonWhich: toonHeadIsSuit(head) ? "manager" : "player" } as GLTF;
  });
}

/**
 * The Style A heads these people will wear (makePerson3d's own pick), so a
 * scene loads only those, not all eight (lag pass 4, 9 Oct 2026: a garden
 * with you and a few team-mates fetched and unpacked every head, suits too).
 * Pass the same `who` / `you` / `suit` the scene gives makePerson3d. A head
 * left out still works: makePerson3d falls back to the nearest loaded one.
 * The files are cached per page, so the next scene reuses what this one loaded.
 */
export function toonHeadsFor(people: readonly { who?: string; you?: boolean; suit?: boolean }[]): ToonHead[] {
  const out = new Set<ToonHead>();
  for (const p of people) out.add(p.you && !p.suit ? toonYou().head : toonHeadFor(p.who ?? "", !!p.suit));
  return Array.from(out);
}

/** Load (once per page) a body or the clips. `body` "new" is the one body. */
export function loadPeople3d(loader: { loadAsync(url: string): Promise<unknown>; parseAsync?(data: ArrayBuffer, path: string): Promise<unknown> }, which: keyof typeof PEOPLE3D_FILES, body: PeopleBody = "old", heads?: readonly ToonHead[], style: PlayerStyleLook = playerStyleLook()): Promise<GLTF> {
  // Style A (Settings → Look → "Player style: New", the default): every head
  // (players' and the suits'); makePerson3d picks one per person.
  // A football scene passes its own `style` (toon/matchLook.ts: realistic players in a match).
  if (which !== "anims" && style === "new") {
    // only the heads this scene needs (a manager: the suits); a head not loaded falls back (makePerson3d)
    const want = heads?.map((h) => allowedHead(h)) ?? (which === "manager" ? TOON_SUIT_HEADS : [...TOON_PLAYER_HEADS, ...TOON_SUIT_HEADS]);
    const all = Promise.all(TOON_ALL_HEADS.map((b) => {
      if (!want.includes(b)) return Promise.resolve(undefined as unknown as GLTF);
      const url = toonFileFor(b);
      let g = cache.get(url);
      if (!g) {
        g = loadPersonFile(loader, url);
        g.catch(() => cache.delete(url));
        cache.set(url, g);
      }
      return g;
    }));
    return all.then((gs) => ({ ...gs.find(Boolean), toonBodies: gs, toonWhich: which }) as GLTF);
  }
  // The human (Settings → Look → "3D body: Human", the default with "3D people: New"):
  // one file for every person; makePerson3d builds the one asked for by name.
  if (body === "new" && which !== "anims" && humanBodyLook() === "human") {
    let h = cache.get(HUMAN3D_FILE);
    if (!h) {
      h = loadPersonFile(loader, HUMAN3D_FILE);
      h.catch(() => cache.delete(HUMAN3D_FILE));
      cache.set(HUMAN3D_FILE, h);
    }
    return h.then((g) => ({ ...g, humanWhich: which }) as GLTF);
  }
  const url = (body === "new" ? ONEBODY_FILES : PEOPLE3D_FILES)[which];
  // Settings → Look → "Motion: Mocap": the clips come with the motion-capture idle and jog in
  const mocap = which === "anims" && motionLook() === "mocap";
  const key = mocap ? `${url}#mocap` : url;
  let p = cache.get(key);
  if (!p) {
    p = loadPersonFile(loader, url); // from the early download when it got there first
    if (mocap) p = p.then((g) => withMocapOwn(loader as never, g, "people"));
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

/**
 * An idle moment on Home (preloadScene): download AND unpack the bodies and
 * clips every people scene asks for (the garden, shop, casino, house, drills,
 * signing, office all call loadPeople3d), so opening any of them takes them
 * from memory instead of the network and the unpacker. The exact calls the
 * scenes make, so they hit this page's cache. Speed job B, 9 Oct 2026.
 */
/** The heads worth having before anybody asks: yours and your first ten team-mates' (every head there is came to 2.9 MB). */
const earlyHeads = (): ToonHead[] => Array.from(new Set([toonYou().head, ...yourSquadIds().slice(0, 10).map((id) => allowedHead(toonHeadFor(id)))]));
/** The files loadPeople3d(…, "player") and (…, "anims") fetch under the current Settings (for the early download). */
export function people3dFiles(): string[] {
  // the packed twin where the scenes will ask for it (three3d/ktx2.ts)
  return people3dPlainFiles().map((u) => ktx2ModelUrl(u) ?? u);
}
function people3dPlainFiles(): string[] {
  const body: PeopleBody = (() => {
    try { return localStorage.getItem("star-look-3d-people") === "old" /* look3d.ts people3dLook (its key; not imported: it pulls in React) */ ? "old" : "new"; } catch { return "new"; }
  })();
  const anims = (body === "new" ? ONEBODY_FILES : PEOPLE3D_FILES).anims;
  const plain = body === "new" && humanBodyLook() === "human" ? HUMAN3D_FILE : (body === "new" ? ONEBODY_FILES : PEOPLE3D_FILES).player;
  // the 3D match draws realistic players (toon/matchLook.ts) while the rest of the game is Style A: fetch both
  if (playerStyleLook() === "new") return [...earlyHeads().map((h) => toonFileFor(h)), ...(matchPlayerStyle() === "old" ? [plain] : []), anims];
  return [plain, anims];
}
let warming: Promise<void> | null = null;
export function warmPeople3d(): Promise<void> {
  if (!warming) {
    warming = (async () => {
      const [{ GLTFLoader }, { withMeshopt }, { people3dLook }] = await Promise.all([
        import("three/examples/jsm/loaders/GLTFLoader.js"), import("./three3d/meshopt"), import("./look3d"),
      ]);
      const loader = await withMeshopt(new GLTFLoader());
      const body = people3dLook();
      await loadPeople3d(loader, "anims", body);
      await loadPeople3d(loader, "player", body, earlyHeads());
    })().catch((e) => { warming = null; console.warn("3D people warm-up skipped", e); });
  }
  return warming;
}

// ── The shader ────────────────────────────────────────────────────────────

const VERT_HEAD = `
varying vec3 vRest;
varying vec3 vRestN;`;

const FRAG_HEAD = `
varying vec3 vRest;
varying vec3 vRestN;
uniform float uKit;
uniform vec3 uShirt, uShorts, uSocks, uBoots, uTrim;
uniform vec4 uLines;      // hem, sock top, boot top, -
uniform vec4 uFaceF;      // chin, eye, brow, front z
uniform vec3 uSkinK, uHairK;
uniform vec3 uSkinTone, uSkinAvg; // the picked tone and the file's own skin average (linear)
uniform float uHairL;
uniform float uSkinRef;
uniform sampler2D uNum;
uniform float uNumOn;
uniform vec4 uNumBox;     // centre x, centre y, width, height
uniform sampler2D uFaceTex;
uniform float uFaceOn;
uniform vec4 uFaceA;      // chin x, eye y (picture 0..1), picture units per metre across, down
uniform vec4 uFaceO;      // oval centre x, y, radius x, y (picture 0..1)
uniform vec3 uFaceK;
uniform vec4 uSleeve, uTape, uGlove, uBand, uSnood;
uniform vec3 uGlove2, uBand2;
uniform vec3 uArmC[6];
uniform float uArmN;
uniform vec3 uShL, uElL, uWrL, uShR, uElR, uWrR, uNeck;
float p3Face = 0.0;
float p3SegT(vec3 p, vec3 a, vec3 b) { vec3 ab = b - a; return dot(p - a, ab) / dot(ab, ab); }
float p3SegD(vec3 p, vec3 a, vec3 b, float lo, float hi) { vec3 ab = b - a; float t = clamp(dot(p - a, ab) / dot(ab, ab), lo, hi); return length(p - (a + ab * t)); }`;

const FRAG_BODY = `
{
  vec3 r = vRest;
  vec3 c = diffuseColor.rgb;
  vec3 cs = pow(max(c, vec3(1e-5)), vec3(1.0 / 2.2));
  float mx = max(cs.r, max(cs.g, cs.b));
  float mn = min(cs.r, min(cs.g, cs.b));
  float sat = (mx - mn) / max(mx, 1e-3);
  float lum = max(c.r, max(c.g, c.b));
  float head = smoothstep(uFaceF.x - 0.045, uFaceF.x - 0.025, r.y);
  float offFace = max(step(uFaceF.z - 0.012, r.y), max(step(r.z, uFaceF.w - 0.07), step(0.064, abs(r.x))));
  float eye = (1.0 - step(0.013, abs(r.y - uFaceF.y))) * step(uFaceF.w - 0.05, r.z);
  float hairCol = uKit > 0.5 ? (1.0 - smoothstep(0.3, 0.5, mx)) : (1.0 - smoothstep(0.12, 0.22, sat)) * smoothstep(0.2, 0.32, mx);
  float hair = head * offFace * (1.0 - eye) * hairCol;
  float kit = uKit * (1.0 - smoothstep(0.1, 0.2, sat)) * smoothstep(0.2, 0.45, mx) * (1.0 - head);
  float skin = (1.0 - kit) * (1.0 - hair) * smoothstep(0.1, 0.2, sat) * smoothstep(0.25, 0.45, mx) * smoothstep(0.03, 0.09, cs.r - cs.b);
  vec3 col = c;
  col = mix(col, min(c * uSkinK, vec3(1.0)), skin);
  col = mix(col, min(uHairK * (dot(c, vec3(0.2126, 0.7152, 0.0722)) / uHairL), vec3(1.0)), hair);
  float shade = clamp(lum / uSkinRef, 0.35, 1.15);

  // The kit: shirt over the hem, shorts to the knee, socks to the ankle, boots.
  float shirtW = step(uLines.x, r.y);
  float bootW = 1.0 - step(uLines.z, r.y);
  float shortsW = step(uLines.y, r.y) * (1.0 - shirtW);
  float socksW = max(0.0, 1.0 - shirtW - shortsW - bootW);
  vec3 part = uShirt * shirtW + uShorts * shortsW + uSocks * socksW + uBoots * bootW;
  if (uNumOn > 0.5 && shirtW > 0.5 && vRestN.z < -0.25 && r.z < 0.0) {
    vec2 nuv = vec2(0.5 - (r.x - uNumBox.x) / uNumBox.z, (r.y - uNumBox.y) / uNumBox.w + 0.5);
    if (nuv.x > 0.0 && nuv.x < 1.0 && nuv.y > 0.0 && nuv.y < 1.0) part = mix(part, uTrim, texture2D(uNum, nuv).a);
  }
  col = mix(col, part * lum, kit);

  // The face picture, straight on from the front, an oval fading into the skin.
  if (uFaceOn > 0.5) {
    vec2 fp = vec2(uFaceA.x + r.x * uFaceA.z, uFaceA.y - (r.y - uFaceF.y) * uFaceA.w);
    vec2 e = (fp - uFaceO.xy) / uFaceO.zw;
    float oval = 1.0 - smoothstep(0.7, 1.0, length(e));
    float facing = smoothstep(0.15, 0.5, vRestN.z) * step(uFaceF.w - 0.11, r.z);
    float inside = step(0.0, fp.x) * step(fp.x, 1.0) * step(0.0, fp.y) * step(fp.y, 1.0);
    vec4 ph = texture2D(uFaceTex, vec2(fp.x, 1.0 - fp.y));
    p3Face = oval * facing * inside * ph.a;
    col = mix(col, ph.rgb * uFaceK, p3Face);
  }

  // Arms: forearm/hand line and upper arm, each side.
  bool lft = r.x > 0.0;
  vec3 S = lft ? uShL : uShR; vec3 E = lft ? uElL : uElR; vec3 W = lft ? uWrL : uWrR;
  float tf = p3SegT(r, E, W);
  float df = p3SegD(r, E, W, -0.3, 1.9);
  float tu = p3SegT(r, S, E);
  float du = p3SegD(r, S, E, 0.0, 1.0);
  float limb = step(0.12, abs(r.x));
  float onFore = step(df, 0.085) * step(-0.05, tf) * limb;
  float onUpper = step(du, 0.095) * step(0.15, tu) * step(tu, 1.05) * limb;
  // long sleeves (a tracksuit top): the whole arm to the wrist, the elbow included, in an even cloth shade (the
  // narrow tubes left skin showing at the elbow and round the thick upper arm, and the skin's own baked light
  // made the sleeve blotchy)
  float onElbowS = step(length(r - E), 0.12) * limb;
  float sleeveW = skin * max(max(step(du, 0.12) * step(0.12, tu) * step(tu, 1.05) * limb, onElbowS), onFore * step(tf, 0.97));
  if (uSleeve.a > 0.5) col = mix(col, uSleeve.rgb * clamp(mix(1.0, shade, 0.4), 0.8, 1.1), sleeveW);
  if (uTape.a > 0.5) col = mix(col, uTape.rgb * max(shade, 0.6), onFore * step(0.8, tf) * step(tf, 0.97));
  if (uGlove.a > 0.5) {
    float g = step(df, 0.1) * step(0.97, tf) * limb;
    col = mix(col, mix(uGlove.rgb, uGlove2, step(tf, 1.07)) * max(shade, 0.6), g);
  }
  if (uArmN > 0.5 && lft) {
    float a = onUpper * step(0.36, tu) * step(tu, 0.6) * step(du, 0.09);
    int k = int(clamp(floor((tu - 0.36) / 0.24 * uArmN), 0.0, uArmN - 1.0));
    vec3 ac = uArmC[0];
    for (int i = 1; i < 6; i++) if (i == k) ac = uArmC[i];
    col = mix(col, ac * max(lum, 0.55), a);
  }
  // Head and neck.
  if (uBand.a > 0.5) {
    float y0 = uFaceF.z + 0.016, y1 = uFaceF.z + 0.05;
    float b = step(y0, r.y) * step(r.y, y1) * head;
    float mid = 1.0 - step(0.005, abs(r.y - (y0 + y1) * 0.5));
    col = mix(col, mix(uBand.rgb, uBand2, mid) * 0.9, b);
  }
  if (uSnood.a > 0.5) {
    float rad = length(vec2(r.x - uNeck.x, r.z - uNeck.z));
    float s = step(uFaceF.x - 0.095, r.y) * step(r.y, uFaceF.x - 0.012) * step(rad, 0.085);
    col = mix(col, uSnood.rgb * 0.85, s);
  }
  diffuseColor.rgb = col;
}`;

function lin(T: Three, hex: string): THREE.Color { return new T.Color(hex); }

function makeUniforms(T: Three, meta: PersonMeta) {
  const j = (n: string) => new T.Vector3(...(meta.joints[n] ?? [0, 0, 0]));
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  blank.needsUpdate = true;
  return {
    uKit: { value: meta.model === "manager" ? 0 : 1 },
    uShirt: { value: new T.Color(1, 1, 1) }, uShorts: { value: new T.Color(1, 1, 1) },
    uSocks: { value: new T.Color(1, 1, 1) }, uBoots: { value: new T.Color(0.02, 0.02, 0.025) }, uTrim: { value: new T.Color(0, 0, 0) },
    uLines: { value: new T.Vector4(meta.kit.hemY, meta.kit.sockY, meta.kit.bootY, 0) },
    uFaceF: { value: new T.Vector4(meta.face.chinY, meta.face.eyeY, meta.face.browY, meta.face.frontZ) },
    uSkinK: { value: new T.Vector3(1, 1, 1) }, uSkinTone: { value: new T.Vector3(...meta.skinAvg) }, uSkinAvg: { value: new T.Vector3(...meta.skinAvg) }, uHairK: { value: new T.Vector3(...meta.hairAvg) },
    uHairL: { value: 0.2126 * meta.hairAvg[0] + 0.7152 * meta.hairAvg[1] + 0.0722 * meta.hairAvg[2] },
    uSkinRef: { value: Math.max(...meta.skinAvg) },
    uNum: { value: blank as THREE.Texture }, uNumOn: { value: 0 },
    uNumBox: { value: new T.Vector4(0, (meta.kit.hemY + meta.joints.Spine[1]) / 2 + 0.03, 0.27, 0.27) },
    uFaceTex: { value: blank as THREE.Texture }, uFaceOn: { value: 0 },
    uFaceA: { value: new T.Vector4() }, uFaceO: { value: new T.Vector4(0.5, 0.5, 1, 1) }, uFaceK: { value: new T.Vector3(1, 1, 1) },
    uSleeve: { value: new T.Vector4(0, 0, 0, 0) }, uTape: { value: new T.Vector4(0, 0, 0, 0) }, uGlove: { value: new T.Vector4(0, 0, 0, 0) },
    uBand: { value: new T.Vector4(0, 0, 0, 0) }, uSnood: { value: new T.Vector4(0, 0, 0, 0) },
    uGlove2: { value: new T.Color() }, uBand2: { value: new T.Color() },
    uArmC: { value: [0, 1, 2, 3, 4, 5].map(() => new T.Color()) }, uArmN: { value: 0 },
    uShL: { value: j("LeftArm") }, uElL: { value: j("LeftForeArm") }, uWrL: { value: j("LeftHand") },
    uShR: { value: j("RightArm") }, uElR: { value: j("RightForeArm") }, uWrR: { value: j("RightHand") },
    uNeck: { value: j("neck") },
  };
}

function patchBody(mat: THREE.MeshStandardMaterial, u: Record<string, { value: unknown }>) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>${VERT_HEAD}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;\nvRestN = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>${FRAG_HEAD}`)
      .replace("#include <map_fragment>", `#include <map_fragment>${FRAG_BODY}`)
      // Under the face picture the head's own modelled features go smooth, so
      // the photo's eyes and mouth are the only ones there.
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nvec3 p3GeoN = normal;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(mix(normal, p3GeoN, 0.35 + 0.65 * p3Face));");
  };
  mat.customProgramCacheKey = () => "people3d-body-v2";
}

/** The outline: the body pushed out along its normals, back faces only.
 *  With `near` (metres), it is pushed out after the bones have posed the body,
 *  and nearer the camera than `near` it thins in step with the distance: the
 *  same few pixels in a close-up as in a medium shot (a fixed 3.5 mm was a
 *  thick black band round every finger in the hand close-ups, and poked out
 *  between them as shards). Further than `near`, exactly as without it. */
function outlineMaterial(T: Three, width: number, near?: number, thin?: { chinY: number; handX: number; k: number; nose?: [y: number, z: number] }): THREE.MeshBasicMaterial {
  const m = new T.MeshBasicMaterial({ color: 0x15171c, side: T.BackSide });
  // (for what is worn on the head, hair above all: its ink is the head's own, toon/hair.ts)
  m.userData.ink = { width: width * (thin?.k ?? 1), near };
  // Style A: the ink thinner on the face and the hands (rest-pose position: above the chin, out past the wrists)
  // (and none on the two sides of the nose: from the front its hull stood out over the cheeks behind, a black bracket
  // round each wing; its ridge keeps its line for the side view. Nor in the fold between the brows: a black tick that read as a frown)
  const N = thin?.nose, f3 = (x: number) => x.toFixed(3);
  const noNose = N ? ` * (1.0 - step(abs(position.x), 0.038) * step(${f3(N[0] - 0.024)}, position.y) * step(position.y, ${f3(N[0] + 0.03)}) * step(${f3(N[1] - 0.06)}, position.z) * smoothstep(0.2, 0.5, abs(normalize(normal).x))) * (1.0 - step(abs(position.x), 0.032) * step(${f3(N[0] + 0.03)}, position.y) * step(position.y, ${f3(N[0] + 0.1)}) * step(${f3(N[1] - 0.085)}, position.z) * smoothstep(0.04, 0.16, abs(normalize(normal).x)))` : "";
  const W = thin
    ? `(${width.toFixed(4)} * mix(1.0, ${thin.k.toFixed(3)}, max(step(${thin.chinY.toFixed(3)}, position.y), step(${thin.handX.toFixed(3)}, abs(position.x))))${noNose})`
    : width.toFixed(4);
  const key = thin ? `-thin${thin.chinY.toFixed(3)}-${thin.handX.toFixed(3)}-${thin.k.toFixed(2)}${N ? `-n2${f3(N[0])}-${f3(N[1])}` : ""}` : "";
  if (near) {
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace(
        "#include <project_vertex>",
        `vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
float p3d = -mvPosition.z;
float p3k = min(1.0, p3d / ${near.toFixed(3)});
vec3 p3n = normalize(transformedNormal);
#ifdef FLIP_SIDED
p3n = -p3n;
#endif
mvPosition.xyz += p3n * ${W} * p3k;
mvPosition.z -= 0.015 * p3k;
gl_Position = projectionMatrix * mvPosition;`,
      );
    };
    m.customProgramCacheKey = () => `people3d-outline-near-${width.toFixed(4)}-${near.toFixed(3)}${key}`;
    return m;
  }
  m.onBeforeCompile = (sh) => {
    // Pushed out along the (seam-welded) normals, and 1.5 cm back from the
    // camera, so it shows round the edge and never pokes through a fold.
    sh.vertexShader = sh.vertexShader
      .replace("#include <begin_vertex>", `vec3 transformed = vec3(position) + normalize(normal) * ${W};`)
      .replace("#include <project_vertex>", "#include <project_vertex>\nmvPosition.z -= 0.015;\ngl_Position = projectionMatrix * mvPosition;");
  };
  m.customProgramCacheKey = () => `people3d-outline-${width.toFixed(4)}${key}`;
  return m;
}

/** The drawing buffer's size in pixels, shared by every screen-space outline (set by the scene on resize). */
const OUTLINE_RES = { value: null as THREE.Vector2 | null };
export function setPeople3dOutlineRes(T: Three, w: number, h: number): void {
  if (!OUTLINE_RES.value) OUTLINE_RES.value = new T.Vector2(w, h); else OUTLINE_RES.value.set(w, h);
}
/** The outline as a SCREEN-space ink line: the hull pushed out `px` pixels on the screen, whatever
 *  the man's distance (the Home player's clean edge on a 35 px man; a metres-wide hull is under a pixel there). */
function outlinePxMaterial(T: Three, px: number): THREE.MeshBasicMaterial {
  const m = new T.MeshBasicMaterial({ color: 0x15171c, side: T.BackSide });
  m.userData.screenPx = true;
  if (!OUTLINE_RES.value) OUTLINE_RES.value = new T.Vector2(1170, 2532);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uOutlineRes = OUTLINE_RES;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec2 uOutlineRes;")
      .replace("#include <project_vertex>", `#include <project_vertex>
vec3 opN = normalize(transformedNormal);
#ifdef FLIP_SIDED
opN = -opN;
#endif
vec4 opC = projectionMatrix * vec4(opN, 0.0);
vec2 opD = length(opC.xy) > 1e-5 ? normalize(opC.xy) : vec2(0.0);
// a far, small man (Harry, 12 Oct 2026: "blocky" when the camera is far): the ink thins with him below
// SMALL_INK.fromPx drawing pixels tall (down to SMALL_INK.minK of its width), so it stays a line, not a
// dark crust round a 40-pixel man. At normal size and closer: exactly the approved width.
float opManPx = 1.8 * projectionMatrix[1][1] * 0.5 * uOutlineRes.y / max(gl_Position.w, 1e-3);
float opK = mix(${SMALL_INK.minK.toFixed(2)}, 1.0, smoothstep(${SMALL_INK.toPx.toFixed(1)}, ${SMALL_INK.fromPx.toFixed(1)}, opManPx));
gl_Position.xy += opD * ${px.toFixed(2)} * opK * 2.0 / uOutlineRes * gl_Position.w;
gl_Position.z += 0.0005 * gl_Position.w;`);
  };
  m.customProgramCacheKey = () => `people3d-outline-px-${px.toFixed(2)}-small`;
  return m;
}

// ── A person ──────────────────────────────────────────────────────────────

export interface MakePersonOptions {
  /** Outline thickness, metres (0 for none). */
  outline?: number;
  castShadow?: boolean;
  /** Thin the outline nearer the camera than this (metres): see outlineMaterial. Unset: a fixed width, as before. */
  outlineNear?: number;
  /** The outline this many SCREEN pixels thick at any distance (setPeople3dOutlineRes keeps the size). Overrides `outline`'s metres. */
  outlinePx?: number;
  /** The human body only: who to build (height, build, hair, outfit …). Unset: by the file name asked for. */
  human?: HumanSpec;
  /** Style A: who this is (a stable id seeds his body), or `you` for your player (your chosen body). */
  who?: string;
  you?: boolean;
  /** He sits smartly in the everyday seated clip too, knees over his feet (at a desk; three3d/standing.ts). */
  smartSeat?: boolean;
  /** Style A: this build exactly (spare bodies built before anyone is known). */
  toonBody?: ToonBody;
  /** Style A: this head exactly. */
  toonHead?: ToonHead;
  /** Style A: smart clothes (coat, trousers, shirt and tie) instead of a kit. Unset: managers do. */
  suit?: boolean;
  /** Style A: the look being judged (heads-sheet variants). Unset: TOON_LOOK_DEFAULT. */
  toonLook?: Partial<ToonLook>;
}

/** Style A's dials: shading, outline and proportions (one of these is Harry's pick). */
export interface ToonLook {
  /** Two soft bands (true) or three hard ones. */
  soft: boolean;
  /** Face skin's light pushed up (0..0.6): no dark stripe across the face. */
  faceLift: number;
  /** Hair as one flat colour with a painted sheen band. */
  hairSheen: boolean;
  /** Outline on the face and hands × this (1 = as the body). */
  outlineThin: number;
  /** Bone scales: the head, the hands, the neck's girth (1 = as built). */
  head: number;
  hands: number;
  neck: number;
}
/** Harry's pick (9 Oct 2026, the heads sheet): "Stylised", with the hands made smaller (0.88: "what is happening with those arms/hands?"). */
export const TOON_LOOK_DEFAULT: ToonLook = { soft: true, faceLift: 0.35, hairSheen: true, outlineThin: 0.4, head: 1.1, hands: 0.88, neck: 1.25 };
export const TOON_LOOK_VARIANTS: Record<string, ToonLook> = {
  current: { soft: false, faceLift: 0, hairSheen: false, outlineThin: 1, head: 1, hands: 1, neck: 1 },
  soft: { soft: true, faceLift: 0.35, hairSheen: true, outlineThin: 0.4, head: 1, hands: 1, neck: 1 },
  stylised: { soft: true, faceLift: 0.35, hairSheen: true, outlineThin: 0.4, head: 1.1, hands: 0.88, neck: 1.25 },
  bold: { soft: true, faceLift: 0.5, hairSheen: true, outlineThin: 0.3, head: 1.18, hands: 1.2, neck: 1.35 },
};

/** Turn a bone by `deg` about a direction in the person's own frame (a pose on top of the clips). */
export function turnBoneInBody(T: Three, p: Person3D, name: string, axis: [number, number, number], deg: number) {
  const b = p.bones[name];
  if (!b?.parent) return;
  p.root.updateMatrixWorld(true);
  const rootQ = new T.Quaternion(); p.root.getWorldQuaternion(rootQ);
  const ax = new T.Vector3(...axis).applyQuaternion(rootQ).normalize();
  const pq = new T.Quaternion(); b.parent.getWorldQuaternion(pq);
  const turn = new T.Quaternion().setFromAxisAngle(ax, (deg * Math.PI) / 180);
  // local' = parent⁻¹ · turn · parent · local
  b.quaternion.premultiply(pq.clone().invert().multiply(turn).multiply(pq));
  b.updateMatrixWorld(true);
}

/** Style A's relaxed idle arms: out from the sides a little, elbows a little bent (after the clips pose him). */
export function relaxToonArms(T: Three, p: Person3D, out = 5, bend = 10) {
  turnBoneInBody(T, p, "LeftArm", [0, 0, 1], out);
  turnBoneInBody(T, p, "RightArm", [0, 0, 1], -out);
  turnBoneInBody(T, p, "LeftForeArm", [1, 0, 0], -bend);
  turnBoneInBody(T, p, "RightForeArm", [1, 0, 0], -bend);
}

let toonAnon = 0;

/** Clips that sit him down: their hips' height is the chair's, so a rebuilt body keeps the file's own (see makePerson3d). */
export const SEATED_CLIPS = new Set(["sitidle", "boss-sit", "sitdown", "slot_sit"]);

/**
 * One person from a loaded body and the loaded clips. `SkeletonUtils` is
 * three's (passed in, so this file never imports three at load time).
 */
export function makePerson3d(
  T: Three, SkeletonUtils: { clone(o: THREE.Object3D): THREE.Object3D },
  model: GLTF, anims: GLTF, opts: MakePersonOptions = {},
): Person3D {
  const tg = model as GLTF & { toonBodies?: GLTF[]; toonWhich?: string };
  let toon: ToonBody | undefined;
  let toonHead: ToonHead | undefined;
  let role = "player";
  let whole: WholeLook | undefined;
  if (tg.toonBodies) {
    role = tg.toonWhich ?? "player";
    const id = opts.who ?? `anon-${toonAnon++}`;
    const suitWanted = opts.suit ?? toonWearsSuit(role, opts.human?.outfit);
    toon = opts.toonBody ?? (opts.you ? toonYou().body : toonBodyFor(id));
    toonHead = opts.toonHead ?? (opts.you && !suitWanted ? toonYou().head : toonHeadFor(id, suitWanted));
    // (not you, a man a scene has dressed as somebody itself, or the signing's manager, who wears the club manager's own face)
    if (!opts.you && !opts.toonHead && !opts.human && opts.who !== "signing-manager") whole = wholeLook({ id, staff: suitWanted });
    // (a head off the list is never put on a man; a woman's or a kid's own file sits in h3's place: people/women3d.ts)
    if (!/^toon-[wk]\d/.test(String(tg.toonBodies[TOON_ALL_HEADS.indexOf(toonHead)]?.scene.userData.model ?? ""))) toonHead = allowedHead(toonHead);
    if (!tg.toonBodies[TOON_ALL_HEADS.indexOf(toonHead)]) {
      // that head was not loaded for this scene: the nearest loaded one of the same kind (kit or suit)
      const same = (h: ToonHead) => toonHeadIsSuit(h) === suitWanted;
      const loaded = TOON_ALL_HEADS.filter((h) => tg.toonBodies![TOON_ALL_HEADS.indexOf(h)]);
      const pool = loaded.filter(same).length ? loaded.filter(same) : loaded;
      toonHead = pool[hashId(`${id}#head`) % pool.length];
    }
    model = tg.toonBodies[TOON_ALL_HEADS.indexOf(toonHead)];
  } else {
    const which = (model as GLTF & { humanWhich?: string }).humanWhich;
    if (which) return makeHuman(T, SkeletonUtils, model, anims, opts.human ?? defaultHumanSpec(which), opts);
  }
  let meta = model.scene.userData as PersonMeta;
  if (meta.quant) dequantize(T, model, meta.quant);
  if (toonHead) sameSkinHands(model, toonHead);
  // the suit heads are modelled in their suits; a player head is in a kit
  const suit = !!toonHead && toonHeadIsSuit(toonHead);
  if (toon) meta = { ...meta, file: String(meta.model), model: suit ? "manager" : "player" };
  if (toon && toonHead && TOON_HEM_FIX[toonHead] && !toonFileIsJudged(toonHead)) meta = { ...meta, kit: { ...meta.kit, hemY: TOON_HEM_FIX[toonHead]! } };
  const root = new T.Group();
  const inner = SkeletonUtils.clone(model.scene);
  root.add(inner);
  const body = inner.getObjectByName("Body") as THREE.SkinnedMesh;
  // Style A proportions (style3d/toon/proportions.ts): the bind pose rebuilt before anything reads it;
  // A (today) changes nothing. Done at build scale 1, before the build below.
  const prop = toon ? toonProportions() : null;
  const warp = prop ? warpToonBody(T, root, body, prop) : null;
  // the hip joints where this body's own legs are, at the clip skeleton's hip width (three3d/hipFit.ts):
  // some heads were rigged with them far too near the middle, and every clip's feet landed on one line
  fitHipJoints(T, root, body, anims.scene);
  // Style A build: the whole person a touch slimmer, broader or taller
  if (toon) inner.scale.set(...TOON_BUILD_SCALE[toon]);
  const bones: Record<string, THREE.Bone> = {};
  inner.traverse((o) => { if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone; });
  const armature = inner.getObjectByName("Armature")!;
  const unit = armature.scale.y || 0.01;

  const u = makeUniforms(T, meta);
  const mat = (body.material as THREE.MeshStandardMaterial).clone();
  if (toon) {
    // Style A: the mask rides in the occlusion slot (build_toon_bodies.py); it is not occlusion.
    const mask = mat.aoMap as THREE.Texture;
    mat.aoMap = null;
    Object.assign(u, toonUniforms(T, mask, meta.kit, meta.joints.neck?.[1] ?? 1.5));
    (u as unknown as { uNeckY: { value: THREE.Vector2 } }).uNeckY.value.set(collarLine(String(meta.file ?? "")) ?? 0, collarBack(String(meta.file ?? "")));
    // the lettering placed from this head's own shoulders and collar (the old body's spot sat at the waist)
    const tk = meta.kit as PersonMeta["kit"] & { collarY?: number };
    const lay = toonShirtLayout({ shoulderY: meta.joints.LeftArm?.[1] ?? 1.4, collarY: tk.collarY ?? (meta.joints.neck?.[1] ?? 1.5) - 0.03 });
    const tu = u as Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
    // where this head's painted irises are, so the shader keeps their own paint (an iris is not skin)
    const eyeLm = toonHead ? TOON_FACE_LANDMARKS[toonHead] : undefined;
    if (eyeLm) { tu.uTfIrisA.value.set(eyeLm.iris[0][0], eyeLm.iris[0][1], eyeLm.iris[1][0], eyeLm.iris[1][1]); tu.uTfIrisB.value.set(eyeLm.iris[0][2], eyeLm.iris[1][2]); }
    tu.uNumBox.value.set(lay.number.x, lay.number.y, lay.number.size, lay.number.size);
    tu.uNameBox.value.set(lay.name.x, lay.name.y, lay.name.w, lay.name.h);
    tu.uFrontNum.value.set(lay.front.x, lay.front.y, lay.front.size, 1);
    // the skin's own shading, so long sleeves over the arms shade like the cloth (casual sets)
    tu.uCloth.value.z = Math.min(1.4, Math.max(0.25, Math.pow(Math.max(meta.skinAvg[1], 1e-4), 1 / 2.2) / 0.7));
    u.uKit.value = 1;
    tu.uSoftHair.value = meta.softHair ? 1 : 0; tu.uShaven.value = meta.softHair === 2 ? 1 : 0;
    // (2 = a head modelled in its suit: its own collar and tie stand round the neck; 1 = a suit or tracksuit painted on a kit head)
    // (a man in smart clothes on a kit head: a navy suit until the scene names his own; colours in linear light)
    const plainSuit = !suit && !opts.you && role === "player" && (opts.suit ?? toonWearsSuit(role, opts.human?.outfit)) || !suit && role === "manager" && !/^toon-[wk]\d/.test(String(meta.file));
    (u as Record<string, { value: unknown }>).uSuit.value = suit ? 2 : plainSuit ? 1 : 0;
    const tl = { ...TOON_LOOK_DEFAULT, ...opts.toonLook };
    ((u as Record<string, { value: unknown }>).uShade.value as THREE.Vector4).set(tl.soft ? 1 : 0, tl.faceLift, tl.hairSheen ? 1 : 0, 0);
    patchToonBody(T, mat, u, FRAG_HEAD, FRAG_ACCESSORIES);
    mat.userData.toon = true;
    // a rebuilt body paints its kit, number and face from the file's own rest (the aRest it carries)
    if (warp) mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "" };
  } else {
    mat.metalness = 0;
    mat.roughness = 0.72;
    patchBody(mat, u);
  }
  body.material = mat;
  body.frustumCulled = false;
  body.castShadow = !!opts.castShadow;
  // Style A's ink line is a little bolder (the look test's 7 mm against the old 4.5).
  const tlk = toon ? { ...TOON_LOOK_DEFAULT, ...meta.look, ...(prop && prop.id !== "a" ? { head: prop.head } : {}), ...opts.toonLook } : null;
  const noseOf = TOON_FACE_FILE_LANDMARKS[String(meta.file ?? "")] ?? (toonHead ? TOON_FACE_LANDMARKS[toonHead] : undefined);
  const thin = tlk && tlk.outlineThin < 1 ? { chinY: meta.face.chinY - 0.03, handX: Math.abs(meta.joints.LeftHand?.[0] ?? 0.4) - 0.01, k: tlk.outlineThin, nose: noseOf ? [noseOf.nose[1], noseOf.nose[2]] as [number, number] : undefined } : undefined;
  const outline = new T.SkinnedMesh(body.geometry, opts.outlinePx ? outlinePxMaterial(T, opts.outlinePx) : outlineMaterial(T, (opts.outline ?? 0.0045) * (toon ? 1.3 : 1), opts.outlineNear, thin));
  outline.name = "Outline";
  outline.frustumCulled = false;
  outline.visible = !!opts.outlinePx || (opts.outline ?? 0.0045) > 0;
  body.parent!.add(outline);
  outline.bind(body.skeleton, body.bindMatrix);

  // The file's own bone turns ARE the bind pose (and skeleton.pose() can't be
  // used: it writes the Hips' world metres into its cm-scaled local slot).
  const rest = new Map<THREE.Bone, [THREE.Vector3, THREE.Quaternion]>();
  for (const b of Object.values(bones)) rest.set(b, [b.position.clone(), b.quaternion.clone()]);
  root.updateMatrixWorld(true);
  const handOf = (side: "L" | "R"): HandFrame => {
    const h = meta.hands[side];
    const q = new T.Quaternion();
    bones[side === "L" ? "LeftHand" : "RightHand"].getWorldQuaternion(q);
    const inv = q.invert();
    return {
      along: new T.Vector3(...h.along).applyQuaternion(inv),
      palm: new T.Vector3(...h.palm).applyQuaternion(inv),
      thumb: new T.Vector3(...h.thumb).applyQuaternion(inv),
      len: h.len,
    };
  };
  const hand = { L: handOf("L"), R: handOf("R") };
  const hipsRest = bones.Hips.position.clone();
  // Style A proportions: a bigger head and hands, a thicker neck (bone scales; the clips only turn bones)
  if (tlk && (tlk.head !== 1 || tlk.hands !== 1 || tlk.neck !== 1)) {
    bones.neck?.scale.set(tlk.neck, 1, tlk.neck);
    bones.Head?.scale.set(tlk.head / tlk.neck, tlk.head, tlk.head / tlk.neck);
    bones.LeftHand?.scale.setScalar(tlk.hands);
    bones.RightHand?.scale.setScalar(tlk.hands);
  }

  // Clips, the hips' height brought to this body's. Rebuilt proportions (longer thighs, same shins):
  // a seated clip keeps the hips' height as the file had it (the chair does not move).
  const k = hipsRest.y / ((anims.scene.userData as { hipsY?: number }).hipsY || hipsRest.y);
  const kSit = warp ? warp.hipsRestBefore.y / ((anims.scene.userData as { hipsY?: number }).hipsY || warp.hipsRestBefore.y) : k;
  // how he stands: his own stance in every standing clip (three3d/standing.ts)
  const stance = stanceFor(opts.who, !!opts.you);
  const mixer = new T.AnimationMixer(inner);
  const actions: Record<string, THREE.AnimationAction> = {};
  for (const clip of anims.animations) {
    // Style A: the standing idles with relaxed arms (his own copy, baked once per body)
    const stand = toonHead ? (cl: THREE.AnimationClip) => { standClip(T, inner, bones, rest, cl, SEATED_CLIPS.has(cl.name) ? kSit : k, strideKey(meta, toonHead, prop?.id), stance, opts.smartSeat); } : undefined;
    const c = toonHead && IDLE_POSTURE_CLIPS.has(clip.name) ? toonIdleClip(T, `${prop && prop.id !== "a" ? `${toonHead}:${prop.id}` : toonHead}|${stance}${standingOn() ? "" : "-0"}`, inner, bones, clip, hand, stand) : clip.clone();
    if (stand && !IDLE_POSTURE_CLIPS.has(clip.name)) stand(c);
    const kc = SEATED_CLIPS.has(clip.name) ? kSit : k;
    for (const tr of c.tracks) {
      if (tr.name.endsWith(".position")) { const v = tr.values.slice(); for (let i = 0; i < v.length; i++) v[i] *= kc; tr.values = v; }
    }
    // the walks and runs fitted to this body: feet planted apart, its own ground speed (three3d/stride.ts)
    fitStride(T, inner, bones, c, strideKey(meta, toonHead, prop?.id));
    const a = mixer.clipAction(c);
    a.play();
    a.setEffectiveWeight(0);
    actions[clip.name] = a;
  }
  const base = new Map<THREE.Bone, [THREE.Vector3, THREE.Quaternion]>();
  for (const b of Object.values(bones)) base.set(b, [b.position.clone(), b.quaternion.clone()]);

  // The one body's fingers: each bone's bend axis in its own frame.
  let fingers: Person3D["fingers"];
  if (meta.fingers) {
    fingers = {} as NonNullable<Person3D["fingers"]>;
    for (const side of ["L", "R"] as const) {
      const out = {} as Record<FingerName, FingerRig>;
      for (const f of FINGER_NAMES) {
        const m = meta.fingers[side][f];
        const bs = m.bones.map((n) => bones[n]);
        const local = (v: V3, b: THREE.Bone) => {
          const q = new T.Quaternion(); b.getWorldQuaternion(q);
          return new T.Vector3(...v).applyQuaternion(q.invert()).normalize();
        };
        out[f] = {
          bones: bs,
          rest: bs.map((b) => b.quaternion.clone()),
          axis: bs.map((b) => local(m.axis, b)),
          swing: m.swing ? local(m.swing, bs[0]) : undefined,
          dir: local(m.dir, bs[2]),
          tipLen: m.len * 0.24 / unit,
        };
      }
      fingers[side] = out;
    }
  }
  const person: Person3D = { ...(whole ? { whole } : {}), root, body, outline, bones, mixer, actions, meta, u, hand, base, rest, hipsRest, unit, fingers, toon, toonHead, toonKey: toon && toonHead ? toonKey(toonHead, toon) : undefined, you: !!opts.you, prop: prop?.id, stance };
  if (whole) wearMould(T, person, whole.face, facePull(whole.age));
  if (toonHead) moveHair(T, person);   // (his own locs, braids or long back swing as he runs: hairMove.ts)
  if (toonHead && fingers) {
    // Style A: relaxed hands from the start (the clips never move a finger); poseClips keeps them
    const relaxed = fingersDeg(RELAXED_FINGERS_DEG);
    poseFingers(T, person, "L", relaxed);
    poseFingers(T, person, "R", relaxed);
    for (const side of ["L", "R"] as const) for (const f of FINGER_NAMES) for (const b of fingers[side][f].bones) base.get(b)?.[1].copy(b.quaternion);
  }
  // YOUR barber's cut (lib/star/barber.ts → toonYou().hairLook): the modelled hairstyle, put on when its file is in
  // (every place that builds you comes through here: the house, the garden, the shop, the street, the gym, the compound)
  const yourCut = opts.you && toonHead ? toonYou().hairLook?.mesh : undefined;
  if (yourCut) void import("./style3d/toon/yourHair").then((m) => m.wearYourHair(T, person, yourCut)).catch((e) => console.error("your hair", e));
  // (and kept, so a change of look while the place is open shows on him at once: yourHair.ts registerYou)
  if (opts.you && toonHead && typeof window !== "undefined") void import("./style3d/toon/yourHair").then((m) => m.registerYou(T, person)).catch(() => {});
  // your own drawn face (style3d/toon/yourFace.ts), blinking and looking about, in every place that builds you;
  // a scene that drives faces itself (addToonFace) has put it on by then and keeps the driving
  if (opts.you && toonHead && typeof window !== "undefined") void import("./style3d/toon/alive").then((m) => m.yourFaceAlive(T, person)).catch((e) => console.error("your face", e));
  return person;
}

/** Style A: change a person's build (a spare body reused for someone else). */
export function setToonBuild(p: Person3D, body: ToonBody) {
  if (!p.toonHead) return;
  setAgeBody(p, null);
  p.root.children[0]?.scale.set(...TOON_BUILD_SCALE[body]);
  p.toon = body;
  p.toonKey = toonKey(p.toonHead, body);
}

const toonIdleCache = new Map<string, THREE.AnimationClip>();
/** A Style A body's copy of a standing idle, its arms baked relaxed (three3d/runPosture.ts). */
function toonIdleClip(T: Three, toon: string, inner: THREE.Object3D, bones: Record<string, THREE.Bone>, clip: THREE.AnimationClip, hand: Record<"L" | "R", HandFrame>, stand?: (c: THREE.AnimationClip) => void): THREE.AnimationClip {
  const key = `${toon}|${clip.uuid}`;
  let fixed = toonIdleCache.get(key);
  if (!fixed) {
    fixed = clip.clone();
    stand?.(fixed);
    relaxIdleArms(T, inner, bones, fixed, { L: hand.L.palm, R: hand.R.palm });
    toonIdleCache.set(key, fixed);
  }
  return fixed.clone();
}

/**
 * The one body's positions are 16-bit steps with the decode folded into the
 * bind matrices (KHR_mesh_quantization). The body's shader reads rest-pose
 * METRES (kit lines, face, sleeves), so they go back to metres here, once per
 * loaded file, and the bind matrices lose the decode again.
 */
function dequantize(T: Three, model: GLTF, q: { scale: number; offset: V3 }) {
  const ud = model.scene.userData as { __deq?: boolean };
  if (ud.__deq) return;
  ud.__deq = true;
  const body = model.scene.getObjectByName("Body") as THREE.SkinnedMesh;
  const g = body.geometry;
  const pos = g.getAttribute("position");
  const n = pos.count;
  const P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    P[i * 3] = pos.getX(i) * q.scale + q.offset[0];
    P[i * 3 + 1] = pos.getY(i) * q.scale + q.offset[1];
    P[i * 3 + 2] = pos.getZ(i) * q.scale + q.offset[2];
  }
  g.setAttribute("position", new T.BufferAttribute(P, 3));
  const nor = g.getAttribute("normal");
  if (nor) {
    const N = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = nor.getX(i), y = nor.getY(i), z = nor.getZ(i);
      const l = Math.hypot(x, y, z) || 1;
      N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
    }
    g.setAttribute("normal", new T.BufferAttribute(N, 3));
  }
  const uv = g.getAttribute("uv");
  if (uv) {
    const U = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { U[i * 2] = uv.getX(i); U[i * 2 + 1] = uv.getY(i); }
    g.setAttribute("uv", new T.BufferAttribute(U, 2));
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const D = new T.Matrix4().makeScale(q.scale, q.scale, q.scale).setPosition(q.offset[0], q.offset[1], q.offset[2]);
  const Dinv = D.clone().invert();
  for (const m of body.skeleton.boneInverses) m.multiply(Dinv);
}

/** Does this person have finger bones (the one body)? */
export function hasFingers(p: Person3D): boolean { return !!p.fingers; }

/** Bend one hand's fingers (after the arm is posed). Straight = 0. */
export function poseFingers(T: Three, p: Person3D, side: "L" | "R", pose: FingerPose, w = 1) {
  const rig = p.fingers?.[side];
  if (!rig) return;
  const q = new T.Quaternion();
  for (const f of FINGER_NAMES) {
    const r = rig[f];
    const a = pose[f] ?? [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const b = r.bones[k];
      b.quaternion.copy(r.rest[k]);
      if (k === 0 && f === "thumb" && r.swing && pose.thumbSwing) b.quaternion.multiply(q.setFromAxisAngle(r.swing, pose.thumbSwing * w));
      if (a[k]) b.quaternion.multiply(q.setFromAxisAngle(r.axis[k], a[k] * w));
    }
  }
  rig.thumb.bones[0].parent?.updateMatrixWorld(true);
}

/** Blend two finger poses (k = 0 → a, 1 → b). */
export function mixFingers(a: FingerPose, b: FingerPose, k: number): FingerPose {
  const out: FingerPose = {};
  for (const f of FINGER_NAMES) {
    const x = a[f] ?? [0, 0, 0], y = b[f] ?? [0, 0, 0];
    out[f] = [0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * k) as [number, number, number];
  }
  out.thumbSwing = (a.thumbSwing ?? 0) + ((b.thumbSwing ?? 0) - (a.thumbSwing ?? 0)) * k;
  return out;
}

/** World position of a fingertip (the end of its last bone), and the pad a
 *  little towards the palm side. */
export function fingerTip(T: Three, p: Person3D, side: "L" | "R", f: FingerName): THREE.Vector3 | null {
  const r = p.fingers?.[side]?.[f];
  if (!r) return null;
  const b = r.bones[2];
  b.updateMatrixWorld(true);
  return new T.Vector3().copy(r.dir).multiplyScalar(r.tipLen).applyMatrix4(b.matrixWorld);
}

/** Both hands in a loose, natural curl (the one body's fingers otherwise stay
 *  dead straight, as modelled). The clips never move a finger, so once is
 *  enough unless something else bends them. */
export function relaxHands(T: Three, p: Person3D) {
  if (!p.fingers) return;
  // a little more curl than flat (Harry, 9 Oct 2026: the running hand read as a flat "karate chop")
  // Style A: the shared relaxed hand (three3d/runPosture.ts), the same everywhere
  const relaxed = p.toonHead ? fingersDeg(RELAXED_FINGERS_DEG) : fingersDeg({ thumb: [10, 15, 10], index: [24, 32, 18], middle: [27, 35, 20], ring: [30, 38, 22], little: [33, 41, 24], thumbSwing: 12 });
  poseFingers(T, p, "L", relaxed);
  poseFingers(T, p, "R", relaxed);
}

/** Degrees → a FingerPose in radians (all fingers [a,b,c]). */
export function fingersDeg(d: { [K in FingerName]?: [number, number, number] } & { thumbSwing?: number }): FingerPose {
  const r = (v?: [number, number, number]) => (v ? (v.map((x) => (x * Math.PI) / 180) as [number, number, number]) : undefined);
  return { thumb: r(d.thumb), index: r(d.index), middle: r(d.middle), ring: r(d.ring), little: r(d.little), thumbSwing: ((d.thumbSwing ?? 0) * Math.PI) / 180 };
}

/**
 * Set the clips' weights and times and pose the bones from them. Every bone
 * goes back to the clips' own pose first (the mixer only writes a bone whose
 * value changed, so posing on top would otherwise pile up frame on frame).
 */
export function poseClips(p: Person3D, entries: [string, number, number][]) {
  for (const a of Object.values(p.actions)) a.setEffectiveWeight(0);
  for (const [name, time, w] of entries) {
    const a = p.actions[name];
    if (!a) continue;
    a.setEffectiveWeight(w);
    a.time = Math.max(0, Math.min(time, a.getClip().duration - 1e-3));
  }
  p.base.forEach(([pos, q], b) => { b.position.copy(pos); b.quaternion.copy(q); });
  p.mixer.update(0);
  p.base.forEach(([pos, q], b) => { pos.copy(b.position); q.copy(b.quaternion); });
  p.root.updateMatrixWorld(true);
}

/** Put every bone back in the bind pose (to hang things on bones, or measure). */
export function poseRest(p: Person3D) {
  p.rest.forEach(([pos, q], b) => { b.position.copy(pos); b.quaternion.copy(q); });
  p.root.updateMatrixWorld(true);
}

/** Put the hips at (x, z) metres in the person's own frame (clips keep the height). */
export function setHipsXZ(p: Person3D, x: number, z: number) {
  p.bones.Hips.position.x = x / p.unit;
  p.bones.Hips.position.z = z / p.unit;
  p.root.updateMatrixWorld(true);
}


/** Paint a look onto a person (cheap: uniforms only). */
export function dressPerson3d(T: Three, p: Person3D, asked: PersonLook) {
  const w = p.whole;
  const look: PersonLook = w ? { ...asked, skin: w.skin, hair: w.hair, grey: 0, hairCut: w.cut, browDark: w.browDark } : asked;
  const u = p.u as Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const m = p.meta;
  const ratio = (hex: string, avg: V3, cap = 6) => {
    const c = lin(T, hex);
    return new T.Vector3(Math.min(cap, c.r / avg[0]), Math.min(cap, c.g / avg[1]), Math.min(cap, c.b / avg[2]));
  };
  u.uSkinK.value = ratio(look.skin, m.skinAvg);
  { const t = lin(T, look.skin); u.uSkinTone.value = new T.Vector3(t.r, t.g, t.b); }
  // Hair: the chosen colour, shaded strand by strand as the texture is.
  const wornHair = p.toonHead ? allowedHair(p.toonHead, look.hair, look.grey) : look;
  const hair = m.model === "manager"
    ? new T.Color(wornHair.hair ?? "#3a2a20").lerp(new T.Color("#c9c9c9"), wornHair.grey ?? 0.6)
    : lin(T, wornHair.hair ?? "#2b1b12");
  u.uHairK.value = new T.Vector3(hair.r, hair.g, hair.b);
  if ((u as Record<string, { value: unknown }>).uIrisBrown) (u as Record<string, { value: unknown }>).uIrisBrown.value = look.skin && brownEyes(look.skin, look.hair) ? 1 : 0; // (a cut-scene extra may come with no skin set)
  if (look.kit) {
    u.uShirt.value = lin(T, look.kit.shirt);
    u.uShorts.value = lin(T, look.kit.shorts ?? look.kit.trim);
    u.uSocks.value = lin(T, look.kit.socks ?? look.kit.shirt);
    u.uTrim.value = lin(T, look.kit.trim);
    if (u.uSuitTie) u.uSuitTie.value = lin(T, look.kit.shirt);
  }
  if (look.suit && u.uSuit) {
    u.uSuit.value = Math.max(Number(u.uSuit.value) || 0, 1);
    u.uSuitCoat.value = lin(T, look.suit.coat);
    u.uSuitTrousers.value = lin(T, look.suit.trousers);
    u.uSuitShirt.value = lin(T, look.suit.shirt);
    u.uSuitTie.value = lin(T, look.suit.tie);
    u.uShoes.value = lin(T, look.suit.shoes ?? "#141416");
  }
  if (u.uShade) u.uShade.value.w = look.browDark ?? 0;
  // your barber's cut and beard step (toonYou().hairLook) wherever a scene dresses you without naming a haircut
  const hc = look.hairCut ?? (p.you && p.toonHead && toonYou().hairLook?.head === p.toonHead ? toonYou().hairLook!.cut : undefined);
  // (the last gate: a man's head as it was sculpted, its own beard on or off, whatever was asked: people/allowedLooks.ts)
  const ownBody = /^toon-[wk]\d/.test(String(m.file ?? "")), cut = p.toonHead && !ownBody ? allowedCut(p.toonHead, hc) : hc;
  if (u.uHairCut) u.uHairCut.value.set(cut?.scalp ?? 0, cut?.beard ?? 0, cut?.stubble ?? 0, cut?.pattern ?? 0);
  if (p.toonHead && !ownBody) wearOwnBeard(T, p);
  if (u.uBadgeOn) {
    u.uBadgeOn.value = look.badge ? 2 : 1;
    if (look.badge) u.uBadge.value = look.badge;
  }
  u.uNumOn.value = look.number ? 1 : 0;
  if (look.number) u.uNum.value = look.number;
  if (u.uPattern) {
    // Style A: the club's stripes/hoops (the shirt and trim of a club kit that has them), and the name
    const pat = look.kit ? (look.kit.pattern !== undefined ? look.kit.pattern : kitPatternFor(look.kit.shirt, look.kit.trim)) : null;
    u.uPattern.value.set(pat ? KIT_PATTERN_CODE[pat.kind] : 0, pat?.kind === "hoops" ? 0.11 : 0.1, 0, 0);
    if (pat) u.uPat2.value = lin(T, pat.colour);
    const name = look.name !== undefined ? look.name : p.you ? toonYou().name : null;
    const nt = look.number && name ? shirtNameTexture(T, name) : null;
    u.uNameOn.value = nt ? 1 : 0;
    if (nt) u.uName.value = nt;
  }
  const acc = (slot: string) => look.accessories?.find((a) => a.slot === slot);
  const on4 = (hex: string | undefined) => (hex ? new T.Vector4(...lin(T, hex).toArray(), 1) : new T.Vector4(0, 0, 0, 0));
  // your own boots: the pair you bought (toonYou().boots, the page sets it from career.currentBoot) wherever a
  // scene dresses you in a kit without naming boots (training, drills); a scene that names boots keeps its own
  const yb = p.you && !acc("boots") ? toonYou().boots : undefined;
  const boots = acc("boots") ?? (yb ? bootWorn(yb) : undefined);
  u.uBoots.value = lin(T, boots?.color ?? "#141416");
  if (u.uBootK) {
    // the colourway (wearables.ts BootLook): sole, studs, heel and flash; a plain colour = one colour, as before
    const bl = bootLookFromWorn(boots);
    u.uBootK.value.set(bl?.heel ? 1 : 0, bl?.flash ? 1 : 0, m.joints.LeftFoot?.[2] ?? 0, bl ? 1 : 0);
    if (bl) { u.uBoot2.value = lin(T, bl.sole); u.uBoot3.value = lin(T, bl.accent); u.uBoot4.value = lin(T, bl.studs); }
  }
  if (u.uSmall) { u.uSmall.value.z = Math.abs(m.joints.LeftFoot?.[0] ?? 0.1); u.uSmall.value.w = m.joints.LeftFoot?.[2] ?? 0; } // (where the laces go, close up)
  u.uSleeve.value = on4(acc("arms")?.color);
  u.uTape.value = on4(acc("wrists")?.color);
  const gl = acc("hands");
  u.uGlove.value = on4(gl?.color);
  u.uGlove2.value = lin(T, gl?.color2 ?? gl?.color ?? "#000000");
  const hb = acc("head");
  u.uBand.value = on4(hb?.color);
  u.uBand2.value = lin(T, hb?.color2 ?? hb?.color ?? "#000000");
  u.uSnood.value = on4(acc("neck")?.color);
  const ab = acc("armband");
  const stripes = ab ? (ab.stripes ?? (ab.color2 ? [ab.color, ab.color2] : [ab.color])).slice(0, 6) : [];
  u.uArmN.value = stripes.length;
  stripes.forEach((s, i) => { (u.uArmC.value as THREE.Color[])[i] = lin(T, s); });

  // The face picture. Photo faces are off (PHOTO_FACES, faceStyle.ts; FACT-UI-015): every head is the
  // drawn one. The cut scenes (signing, office, walk-out, farewell, award nights) still hand over your
  // portrait or the default fake face, and it was pasted over the drawn head at the photo's own colour
  // times a per-channel ratio: at a light tone a pink-cheeked face over the even skin paint, with a pale
  // rim round its oval at the jaw and the photo's highlight over one eyebrow (25 Oct 2026).
  const f = PHOTO_FACES ? look.face : null;
  if (f) {
    const old = u.uFaceTex.value as THREE.Texture;
    const tex = f.canvas instanceof HTMLCanvasElement ? new T.CanvasTexture(f.canvas) : new T.Texture(f.canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    if (old && old !== tex && (old as THREE.Texture & { userData: { mine?: boolean } }).userData?.mine) old.dispose();
    tex.userData.mine = true;
    u.uFaceTex.value = tex;
    const cw = f.canvas.width, ch = f.canvas.height;
    const F = m.face;
    // Picture px per metre: the photo's eyes three quarters of its face box
    // over its chin, on this head's eyes; its chin on this head's chin.
    const sy = (0.75 * f.faceH) / (F.eyeY - F.chinY);
    const sx = sy * 1.25; // the photo's eyes as far apart as this head's
    const eyePx = f.chinY - 0.75 * f.faceH;
    u.uFaceA.value = new T.Vector4(f.chinX / cw, eyePx / ch, sx / cw, sy / ch);
    u.uFaceO.value = new T.Vector4(f.chinX / cw, (f.chinY - f.faceH * 0.55) / ch, (f.faceH * 0.47) / cw, (f.faceH * 0.66) / ch);
    const want = lin(T, look.skin);
    const has = lin(T, look.faceSkin ?? look.skin);
    const k = (a: number, b: number) => Math.min(1.8, Math.max(0.25, a / Math.max(0.004, b)));
    u.uFaceK.value = new T.Vector3(k(want.r, has.r), k(want.g, has.g), k(want.b, has.b));
    u.uFaceOn.value = 1;
  } else {
    u.uFaceOn.value = 0;
  }
}

const nameTex = new Map<string, THREE.Texture>();
/** The name for the back of a Style A shirt: capitals, arched, white on clear (the shader inks it in the trim). */
function shirtNameTexture(T: Three, name: string): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  const text = name.trim().toUpperCase().slice(0, 14);
  if (!text) return null;
  let t = nameTex.get(text);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.textAlign = "center"; g.textBaseline = "middle";
  let size = 78;
  g.font = `800 ${size}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
  const spacing = 6;
  const widthOf = () => Array.from(text).reduce((a, ch) => a + g.measureText(ch).width + spacing, -spacing);
  while (widthOf() > 470 && size > 30) { size -= 4; g.font = `800 ${size}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`; }
  // a gentle arch: each letter on a circle whose top is the canvas middle
  const total = widthOf();
  const R = 900;
  let x = -total / 2;
  for (const ch of Array.from(text)) {
    const w = g.measureText(ch).width;
    const a = (x + w / 2) / R;
    g.save();
    g.translate(256 + Math.sin(a) * R, 64 + 8 + R - Math.cos(a) * R);
    g.rotate(a);
    g.fillText(ch, 0, 0);
    g.restore();
    x += w + spacing;
  }
  t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  nameTex.set(text, t);
  return t;
}

/** World position of a bone. */
export function bonePos(T: Three, b: THREE.Object3D): THREE.Vector3 { const v = new T.Vector3(); b.getWorldPosition(v); return v; }

/** The body shader's pieces, for scenes that light the same body their own
 *  way (the cut-scene people, lib/star/cutscene/face.ts). Read only. */
export const PEOPLE3D_SHADER = { VERT_HEAD, FRAG_HEAD, FRAG_BODY } as const;
/** The arm and head accessories (sleeves, tape, gloves, armband, headband, snood), shared with Style A. */
const FRAG_ACCESSORIES = FRAG_BODY.slice(FRAG_BODY.indexOf("  // Arms: forearm"));
/** The body's uniforms, shader patch and outline (as makePerson3d makes them),
 *  for the human body (lib/star/human3d/human.ts). */
export { makeUniforms as makePeople3dUniforms, patchBody as patchPeople3dBody, outlineMaterial as people3dOutline };

