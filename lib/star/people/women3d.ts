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
import { KIDS_FACE_LANDMARKS } from "./kidsLandmarks";
import { allowedOwnHair } from "./allowedLooks";
import { WOMAN_FILES, WOMAN_BASE_HEAD, WOMAN_HAIR_INFO, womanHairFile, type WomanBody, type NewWomanBody, type WomanLookResult } from "./women";
import { NEW_WOMEN } from "./newWomenFaces";
import { heavierFigure } from "./womenFigure";
import { joinBody } from "./womenJoin";
import { growHair, hairLength } from "../style3d/toon/hairGrow";
import { markOwnHair, markOwnHairAgain, wearOwnHair, womanHairWeeks } from "./womenHair";
import { WOMAN_WHO } from "./womenWho";
import { KID_FILES, kidHairFile, isKidLook, type KidBody, type KidLookResult } from "./kids";
import { applyArmFix, armBody, ARM_FIX } from "./armFix";
import { CLIP_HOOKS } from "../three3d/footballAnims";

// every clip file added to her (addClips: the football set's sit, hug, handshake …) gets her body's arm fix too
let hooked = false;
function hookArmFix(): void {
  if (hooked) return;
  hooked = true;
  CLIP_HOOKS.push((T, p, c) => { const m = String(p.meta.file); if (ARM_FIX[armBody(m)]) applyArmFix(T, c, m); });
}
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
  for (const [k, v] of Object.entries({ ...WOMEN_FACE_LANDMARKS, ...KIDS_FACE_LANDMARKS })) if (!TOON_FACE_FILE_LANDMARKS[k]) TOON_FACE_FILE_LANDMARKS[k] = v;
}

/** A body with its own file (a woman's or a kid's): which file, which hair file, how its hair takes the light,
 *  how big the drawn eye is on it. One builder dresses them all (makeOwnBody3d). */
export type OwnBody = WomanBody | KidBody;
export type OwnLook = WomanLookResult | KidLookResult;
export function ownBodyOf(look: OwnLook): { body: OwnBody; file: string; hairFile: string; hairLike: import("../style3d/toon/hairStyles").ToonHair; eyeScale: number } {
  if (isKidLook(look)) return { body: look.kid, file: KID_FILES[look.kid], hairFile: kidHairFile(allowedOwnHair(look.kid, look.kidHair), look.kid), hairLike: look.kidHair === "own" ? "crew" : look.kidHair, eyeScale: look.kid === "k1" ? 1.28 : 1.1 };
  return { body: look.woman, file: WOMAN_FILES[look.woman], hairFile: womanHairFile(allowedOwnHair(look.woman, look.womanHair), look.woman), hairLike: WOMAN_HAIR_INFO[look.womanHair].like, eyeScale: look.woman === "w3" ? 1.35 : WOMAN_WHO[look.woman as NewWomanBody]?.eye ?? 1.18 };
}

/** Hair tied up on top (a ponytail) as it grows: the tail gets longer, what is combed back stays where it is. */
function lengthen(T: Three, hair: ToonHairOn, weeks: number): void {
  const m = hair.mesh, a = m.geometry.getAttribute("aSwing"), pos = m.geometry.getAttribute("position"); if (!a) return;
  const P = new Float32Array(pos.count * 3), L = hairLength(weeks) * 1.6;
  for (let i = 0; i < pos.count; i++) P.set([pos.getX(i), pos.getY(i) - L * a.getX(i), pos.getZ(i)], i * 3);
  m.geometry.setAttribute("position", new T.BufferAttribute(P, 3));
}

const files = new Map<string, Promise<GLTF>>();
/** Her body file, in the shape makePerson3d reads a Style A set in (her file in the Buzz & beard slot). */
export function loadWoman3d(loader: Loader, body: OwnBody): Promise<GLTF> {
  const url = (KID_FILES as Record<string, string>)[body] ?? WOMAN_FILES[body as WomanBody];
  let g = files.get(url);
  if (!g) {
    const base = NEW_WOMEN[body]?.body;
    // (a new woman: her head and hair, joined to the body they were made for)
    g = base ? Promise.all([loadGltfCached<GLTF>(loader, url), loadGltfCached<GLTF>(loader, WOMAN_FILES[base]), import("three")]).then(([h, b, T]) => joinBody(T, h, b)) : loadGltfCached<GLTF>(loader, url);
    if ((base ?? body) === "w2") g = Promise.all([g, import("three")]).then(([one, T]) => heavierFigure(T, one));   // (w2, w12, w13, w17: womenFigure.ts)
    g.catch(() => files.delete(url));
    files.set(url, g);
  }
  return g.then((one) => {
    const set: GLTF[] = [];
    set[TOON_ALL_HEADS.indexOf(WOMAN_BASE_HEAD)] = one;
    return { ...one, toonBodies: set, toonWhich: "player" } as GLTF;
  });
}

const herClips = new WeakMap<GLTF, Map<OwnBody, GLTF>>();
/** The clips with her own ids (one copy per body, kept), so nothing baked for a man's body is reused on hers.
 *  Each copy gets her body's own arm fix (armFix.ts: the arms settled against HER body at build time, so her
 *  hands stay out of her thighs when she sits and out of her middle in the hug). */
export function womanAnims(anims: GLTF, body: OwnBody, T?: Three): GLTF {
  let m = herClips.get(anims);
  if (!m) { m = new Map(); herClips.set(anims, m); }
  let a = m.get(body);
  if (!a) {
    a = { ...anims, animations: anims.animations.map((c) => c.clone()) } as GLTF;
    if (T) for (const c of a.animations) applyArmFix(T, c, `toon-${body}`);
    m.set(body, a);
  }
  return a;
}

/** Her hairstyle's file on her body. */
const hairs = new Map<string, Promise<GLTF>>();
export function loadWomanHair(loader: Loader, look: OwnLook): Promise<GLTF> {
  const url = ownBodyOf(look).hairFile;
  let g = hairs.get(url);
  if (!g) { g = loadGltfCached<GLTF>(loader, url).then((x) => { if (/longTied/.test(url)) dropLoose(x); return x; }); g.catch(() => hairs.delete(url)); hairs.set(url, g); }
  return g;
}
/** The tied-back hair was built with two loose strands down each side of her face: straight thick sticks, off with them. (Its
 *  small separate pieces: the cap, the band and the tail are the big ones.) */
function dropLoose(g: GLTF): void {
  g.scene.traverse((o) => {
    const geo = (o as unknown as { geometry?: import("three").BufferGeometry }).geometry, ix = geo?.index;
    if (!geo || !ix) return;
    const p = geo.getAttribute("position"), up = new Map<string, string>(), key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    const top = (k: string): string => { let q = k; while ((up.get(q) ?? q) !== q) q = up.get(q)!; up.set(k, q); return q; };
    for (let i = 0; i < ix.count; i += 3) { const a = top(key(ix.getX(i))); up.set(top(key(ix.getX(i + 1))), a); up.set(top(key(ix.getX(i + 2))), a); }
    const n = new Map<string, number>(), keep: number[] = [];
    for (let i = 0; i < p.count; i++) { const k = top(key(i)); n.set(k, (n.get(k) ?? 0) + 1); }
    for (let i = 0; i < ix.count; i += 3) if ((n.get(top(key(ix.getX(i)))) ?? 0) > 30) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2));
    if (keep.length && keep.length < ix.count) geo.setIndex(keep);
  });
}

export interface Woman3D {
  person: Person3D;
  look: OwnLook;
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
export async function makeWoman3d(T: Three, SkeletonUtils: { clone(o: THREE.Object3D): THREE.Object3D }, loader: Loader, anims: GLTF, look: OwnLook, opts: MakeWomanOptions = {}): Promise<Woman3D> {
  registerWomenFaces();
  hookArmFix();
  const own = ownBodyOf(look);
  const model = await loadWoman3d(loader, own.body);
  const p = makePerson3d(T, SkeletonUtils, model, womanAnims(anims, own.body, T), { ...opts, who: look.id, toonHead: WOMAN_BASE_HEAD, toonBody: "c1", suit: false });
  // her own build is in her file: no build scale on top
  p.root.children[0]?.scale.set(1, 1, 1);
  // where her painted irises are (makePerson3d set the Buzz & beard head's, which sit higher)
  const lm = WOMEN_FACE_LANDMARKS[String(p.meta.file)] ?? KIDS_FACE_LANDMARKS[String(p.meta.file)];
  const tu = p.u as unknown as Record<string, { value: { set(...a: number[]): void } }>;
  if (lm && tu.uTfIrisA && tu.uTfIrisB) { tu.uTfIrisA.value.set(lm.iris[0][0], lm.iris[0][1], lm.iris[1][0], lm.iris[1][1]); tu.uTfIrisB.value.set(lm.iris[0][2], lm.iris[1][2]); }
  const sculpted = markOwnHair(T, p);
  dressPerson3d(T, p, look.dress as unknown as PersonLook);
  keepWholeBody(p);
  dressCloth(T, p, look.cloth, look.id, { colours: look.clothColours, whiteBalance: opts.whiteBalance });
  if (sculpted) markOwnHairAgain(T, p, sculpted);
  const faceMode = (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("wface")) || opts.face || "drawn";
  if (faceMode !== "painted") applyToonFaceId(T, p, look.faceId, { detail: opts.detail ?? 1, noMould: faceMode === "drawn-flat", eyeScale: own.eyeScale });
  const face = addToonFace(T, p);
  const swing = sculpted ? wearOwnHair(T, p, isKidLook(look) ? 0 : womanHairWeeks(look)) : null;
  let hair: ToonHairOn | null = null;
  // the first three women's painted hair grows as the men's does (hairGrow.ts); hair worn on top grows itself
  const old = !sculpted && !isKidLook(look) ? womanHairWeeks(look) : 0;
  if (old && !own.hairFile && lm) growHair(T, p, lm, Math.min(old, 7), 0.5);   // (0.5: out and down, without the men's loose locks, which cut notches in her fringe)
  if (own.hairFile) try {
    const g = await loadWomanHair(loader, look);
    hair = addToonHair(T, p, g, own.hairLike, { outline: opts.outline === 0 ? 0 : 0.0045, castShadow: opts.castShadow });
    if (old && hair) lengthen(T, hair, old);
  } catch (e) { console.error("[women3d] hair", own.hairFile, e); }
  const wear = addWomanOverlays(T, p, look);
  const fileKey = `woman:${String(p.meta.file)}`;
  if (!CLEAR.has(fileKey)) { let sb: ShoulderBody | null = null; try { sb = shoulderBodyOf(T, p.root.children[0] ?? p.root, p.bones as Record<string, THREE.Bone>, p.body, fileKey); } catch { sb = null; } CLEAR.set(fileKey, sb); }
  const clear = CLEAR.get(fileKey) ?? null;
  return {
    person: p, look, face, hair, wear,
    update(dt: number) {
      hair?.update(dt); swing?.update(dt);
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
export function womenFiles(looks: readonly OwnLook[]): string[] {
  const out = new Set<string>();
  for (const l of looks) { const o = ownBodyOf(l); out.add(o.file); const base = NEW_WOMEN[o.body]?.body; if (base) out.add(WOMAN_FILES[base]); if (o.hairFile) out.add(o.hairFile); }
  return Array.from(out);
}

/** A kid (kids.ts kidLook: the boy, the teen lad, or the girl): the same builder as a woman's. */
export const makeOwnBody3d = makeWoman3d;
