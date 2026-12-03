/**
 * WOMEN IN 3D — building her (job M, 28 Nov 2026). Her look is women.ts (pure); this puts it on a body.
 *
 * She is a Style A person like every other (people3d.ts makePerson3d): the same 54-joint skeleton, the
 * same clips (walk, sit, talk, nod, hug, handshake, the gym poses), the same toon shader, drawn face
 * (faceIdApply.ts), moving face (face.ts), real clothes (clothes/) and modelled hair (hair.ts). Only her
 * body file is her own (public/star/women3d/toon-w1..w3.glb, built by tools/women3d/build_women.mjs
 * from the Buzz & beard body), and her hair files are built on HER scalp (tools/women3d/build_hair_women.py).
 *
 * Nothing in the people files is edited. How she gets through them:
 *   - the body file goes in as the Buzz & beard head (`h3`): its rig, picture, mask and face system are
 *     h3's, so every per-head table (hair fits, face lean, painted beard) is right for her;
 *   - her face's measured spots go into faceFileLandmarks' table by her file's model name ("toon-w1"),
 *     which every face reader looks in first (registerWomenFaces);
 *   - she gets her own copy of the clips (new clip ids), so the relaxed-idle arms people3d.ts bakes per
 *     head are baked on HER skeleton, never shared with a man's h3 (its cache is keyed by head + clip id);
 *     the stride fit and the clothes are keyed by the file's model name already.
 *   - her hair is loaded from her own file and put on with hair.ts addToonHair (her scalp, her weights).
 * The one-line hooks that would make this first-class (instead of the registry write above) are listed in
 * docs/plans/story-world-shots/M-hooks.md.
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { makePerson3d, dressPerson3d, type Person3D, type MakePersonOptions, type PersonLook } from "../people3d";
import { TOON_ALL_HEADS } from "../style3d/toon/bodies";
import { TOON_FACE_FILE_LANDMARKS } from "../style3d/toon/faceFileLandmarks";
import { applyToonFaceId } from "../style3d/toon/faceIdApply";
import { addToonFace, type ToonFaceRig } from "../style3d/toon/face";
import { addToonHair, type ToonHairOn } from "../style3d/toon/hair";
import { dressCloth } from "../style3d/toon/clothes";
import { loadGltfCached } from "../three3d/perf";
import { shoulderBodyOf, clearArmsLive, type ShoulderBody } from "../three3d/shoulderSet";
import { WOMEN_FACE_LANDMARKS } from "./womenLandmarks";
import { WOMAN_FILES, WOMAN_BASE_HEAD, WOMAN_HAIR_INFO, womanHairFile, type WomanBody, type WomanLookResult } from "./women";
import { addWomanOverlays, keepWholeBody, type WomanOverlays } from "./womenWear";

type Three = typeof import("three");
type Loader = { loadAsync(url: string): Promise<unknown>; parseAsync?(data: ArrayBuffer, path: string): Promise<unknown> };

let registered = false;
/** Each body file's own torso, legs and arm thickness at the bind pose (shoulderSet.shoulderBodyOf), measured once. */
const CLEAR = new Map<string, ShoulderBody | null>();
/** Her face's spots in the face readers' table (keyed by her file's model name: nothing else uses those keys). */
export function registerWomenFaces(): void {
  if (registered) return;
  registered = true;
  for (const [k, v] of Object.entries(WOMEN_FACE_LANDMARKS)) if (!TOON_FACE_FILE_LANDMARKS[k]) TOON_FACE_FILE_LANDMARKS[k] = v;
}

const files = new Map<string, Promise<GLTF>>();
/** Her body file, in the shape makePerson3d reads a Style A set in (her file in the Buzz & beard slot). */
export function loadWoman3d(loader: Loader, body: WomanBody): Promise<GLTF> {
  const url = WOMAN_FILES[body];
  let g = files.get(url);
  if (!g) {
    g = loadGltfCached<GLTF>(loader, url);
    g.catch(() => files.delete(url));
    files.set(url, g);
  }
  return g.then((one) => {
    const set: GLTF[] = [];
    set[TOON_ALL_HEADS.indexOf(WOMAN_BASE_HEAD)] = one;
    return { ...one, toonBodies: set, toonWhich: "player" } as GLTF;
  });
}

const herClips = new WeakMap<GLTF, Map<WomanBody, GLTF>>();
/** The clips with her own ids (one copy per body, kept), so nothing baked for a man's body is reused on hers. */
export function womanAnims(anims: GLTF, body: WomanBody): GLTF {
  let m = herClips.get(anims);
  if (!m) { m = new Map(); herClips.set(anims, m); }
  let a = m.get(body);
  if (!a) {
    a = { ...anims, animations: anims.animations.map((c) => c.clone()) } as GLTF;
    m.set(body, a);
  }
  return a;
}

/** Her hairstyle's file on her body. */
const hairs = new Map<string, Promise<GLTF>>();
export function loadWomanHair(loader: Loader, look: Pick<WomanLookResult, "womanHair" | "woman">): Promise<GLTF> {
  const url = womanHairFile(look.womanHair, look.woman);
  let g = hairs.get(url);
  if (!g) { g = loadGltfCached<GLTF>(loader, url); g.catch(() => hairs.delete(url)); hairs.set(url, g); }
  return g;
}

export interface Woman3D {
  person: Person3D;
  look: WomanLookResult;
  face: ToonFaceRig | null;
  hair: ToonHairOn | null;
  wear: WomanOverlays | null;
  /** Per frame (after she is posed): her loose hair swings. */
  update(dt: number): void;
  dispose(): void;
}

export interface MakeWomanOptions extends Omit<MakePersonOptions, "who" | "you" | "toonHead" | "toonBody" | "suit"> {
  /** The drawn face's detail (1 close or a computer, 0.5 a phone: faceId.ts FACE_DETAIL). */
  detail?: number;
  /** The cloth's white balance (the house and garden use clothes HOME_WB). */
  whiteBalance?: number;
  /** Her face: "drawn" (the FaceId system, her own face per id), "painted" (her body file's own painted face). */
  face?: "drawn" | "drawn-flat" | "painted";
}

/**
 * HER, ready to put in a scene: the body, dressed (skin, clothes, her overlays), her drawn face, her
 * moving face, her hair. `anims`: the scene's people clips (loadPeople3d(loader, "anims", …)); add any
 * other clip files to `woman.person` with the usual addClips, as for anyone.
 */
export async function makeWoman3d(T: Three, SkeletonUtils: { clone(o: THREE.Object3D): THREE.Object3D }, loader: Loader, anims: GLTF, look: WomanLookResult, opts: MakeWomanOptions = {}): Promise<Woman3D> {
  registerWomenFaces();
  const model = await loadWoman3d(loader, look.woman);
  const p = makePerson3d(T, SkeletonUtils, model, womanAnims(anims, look.woman), { ...opts, who: look.id, toonHead: WOMAN_BASE_HEAD, toonBody: "c1", suit: false });
  // her own build is in her file: no build scale on top
  p.root.children[0]?.scale.set(1, 1, 1);
  // where her painted irises are (makePerson3d set the Buzz & beard head's, which sit higher)
  const lm = WOMEN_FACE_LANDMARKS[String(p.meta.file)];
  const tu = p.u as unknown as Record<string, { value: { set(...a: number[]): void } }>;
  if (lm && tu.uTfIrisA && tu.uTfIrisB) { tu.uTfIrisA.value.set(lm.iris[0][0], lm.iris[0][1], lm.iris[1][0], lm.iris[1][1]); tu.uTfIrisB.value.set(lm.iris[0][2], lm.iris[1][2]); }
  dressPerson3d(T, p, look.dress as unknown as PersonLook);
  keepWholeBody(p);
  dressCloth(T, p, look.cloth, look.id, { colours: look.clothColours, whiteBalance: opts.whiteBalance });
  const faceMode = (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("wface")) || opts.face || "drawn";
  if (faceMode !== "painted") applyToonFaceId(T, p, look.faceId, { detail: opts.detail ?? 1, noMould: faceMode === "drawn-flat", eyeScale: look.woman === "w3" ? 1.35 : 1.18 });
  const face = addToonFace(T, p);
  let hair: ToonHairOn | null = null;
  try {
    const g = await loadWomanHair(loader, look);
    hair = addToonHair(T, p, g, WOMAN_HAIR_INFO[look.womanHair].like, { outline: opts.outline === 0 ? 0 : 0.0045, castShadow: opts.castShadow });
  } catch (e) { console.error("[women3d] hair", look.womanHair, e); }
  const wear = addWomanOverlays(T, p, look);
  const fileKey = `woman:${String(p.meta.file)}`;
  if (!CLEAR.has(fileKey)) { let sb: ShoulderBody | null = null; try { sb = shoulderBodyOf(T, p.root.children[0] ?? p.root, p.bones as Record<string, THREE.Bone>, p.body, fileKey); } catch { sb = null; } CLEAR.set(fileKey, sb); }
  const clear = CLEAR.get(fileKey) ?? null;
  return {
    person: p, look, face, hair, wear,
    update(dt: number) {
      hair?.update(dt);
      // her arms clear of her own hips and thighs, after the clip has posed her (call after the mixer):
      // the clips are settled once against the men's bodies (tools/motionref/settle_clips.mts), and a woman's
      // hips are wider for her shoulders (v2: w1's hands 1.4 cm into her thighs in the idle, w2's 4.7 cm,
      // measured; with this, clear and 0.7 cm: tools/motionref/arm_clearance.mts --live)
      if (clear) { p.root.updateMatrixWorld(true); clearArmsLive(T, clear, p.bones as Record<string, THREE.Bone>, 1); }
    },
    dispose() { hair?.dispose(); wear?.dispose(); },
  };
}

/** The files a scene with these women will fetch (an early download list). */
export function womenFiles(looks: readonly Pick<WomanLookResult, "woman" | "womanHair">[]): string[] {
  const out = new Set<string>();
  for (const l of looks) { out.add(WOMAN_FILES[l.woman]); out.add(womanHairFile(l.womanHair, l.woman)); }
  return Array.from(out);
}
