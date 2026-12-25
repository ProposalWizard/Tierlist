/**
 * A FACE ID (faceId.ts) put on one Style A person:
 *   - the mould (jaw, chin, cheeks, nose, face length …) moved on his own copy of the mesh
 *     (faceShapeApply.ts: the file's rest pose rides along as aRest, so everything painted or
 *     drawn stays on the skin);
 *   - the drawn face switched on in his body's shader (faceIdShader.ts, `#define TOON_FACEID`)
 *     and its numbers handed over.
 *
 *   applyToonFaceId(T, person, faceId);   // after makePerson3d + dressPerson3d, before addToonFace
 *
 * Returns false (nothing changed) on a head with no measured face. Only for people seen up
 * close (cut scenes, portraits): a far crowd keeps the painted head and pays nothing.
 */
import { setAgeBody } from "../../people/ageBody";
import type * as THREE from "three";
import { setTattoos } from "./tattooInk";
import type { Person3D } from "../../people3d";
import { TOON_SHAPE_HEADS, type ToonHead } from "./bodies";
import { TOON_FACE_LANDMARKS } from "./faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "./faceFileLandmarks";
import { applyToonFaceShapeRaw } from "./faceShapeApply";
import { cleanToonFace } from "./faceClean";
import { HEAD_LEAN, type FaceId } from "./faceId";
import { BEARD_AXIS, BEARD_FIT, wearBeard } from "./beardShell";
import type { FaceShape } from "./faceShape";
import { evenScalp } from "./scalp";
import { growHair, HAIR_FULL_WEEKS } from "./hairGrow";

type Three = typeof THREE;

/** The heads whose own picture has a beard painted in (it is painted out under a FaceId; his own is drawn). */
export const TOON_PAINTED_BEARD: readonly ToonHead[] = ["h3", "h6", "m1", "m2", "h7", "h8", "h9", "m3"];

/** Of those, the close haircuts that end above the ear: any hair their picture has in front of it is that beard's sideburn. */
const TOON_HIGH_FADE: readonly ToonHead[] = ["h3", "h7", "h8", "h9", "m2", "m3"];

/** How far out the bare forehead is (metres, the file's own rest shape) on a head whose modelled fringe hangs in front of it. */
const FOREHEAD_Z: Partial<Record<ToonHead, number>> = { h5: 0.162 };

const LIP_SCALE = 1.45;

/** Fine detail by the game's quality: a computer or a close-up, a phone, the weakest phones. */
export const FACE_DETAIL = { high: 1, medium: 0.5, low: 0 } as const;

/** Change a drawn face's detail later (the quality governor stepping down or up). */
export function setToonFaceDetail(p: Person3D, detail: number): void {
  const u = p.u as Record<string, { value: { w: number } }>;
  if (u.uFiLm3) u.uFiLm3.value.w = Math.max(0, Math.min(1, detail));
}

type BeardOf = Pick<FaceId, "beardStyle" | "beardCheek" | "beardChin" | "beardMous" | "beardDensity" | "beardLine" | "beardStrap" | "beardSoul" | "beardLen">;
/**
 * His facial hair: a beard is sewn on as hair that stands off the face (beardShell.ts); stubble is painted. Also
 * called on its own when only the beard changes (your barber, with a place open).
 */
export function setToonBeard(T: Three, p: Person3D, b: BeardOf, painted = false): void {
  const u = p.u as Record<string, { value: THREE.Vector4 }>;
  if (!u.uFiBeard || !p.toonHead) return;
  const m = u.uFiMouth.value, fit = BEARD_FIT[p.toonHead];
  const sewn = !painted && wearBeard(T, p, { ...b, mouthW: 0, lipUp: 0, lipLow: 0, mouthDy: u.uFiMole.value.z }, { w: m.x, up: m.y, low: m.z });
  // under a sewn-on beard only the shadow of stubble round its edge is painted (and all of it, on a painted one)
  if (!sewn) u.uFiBeard.value.set(b.beardCheek, b.beardChin, b.beardMous, b.beardDensity);
  else u.uFiBeard.value.set(b.beardCheek, b.beardChin, b.beardMous, b.beardStyle === "moustache" ? 0.42 : 0.24);
  u.uFiBeard2.value.set(b.beardLine, b.beardStrap, b.beardSoul, sewn ? 0 : b.beardLen);
  u.uFiBeard3.value.set((fit?.ear ?? 0.045) - BEARD_AXIS, fit?.chin ?? u.uFiLm2.value.w, sewn ? b.beardLen : 0, sewn && b.beardCheek > 0.4 && ((u as Record<string, { value: { x: number } }>).uHairCut?.value.x ?? 0) < 0.85 ? 1 : 0);
}

/** How far his hair has grown since it was cut: its length on the mesh (hairGrow.ts), its edge in the paint. A man's head only. */
export function setToonHair(T: Three, p: Person3D, f: Pick<FaceId, "hairWeeks" | "coily" | "hairRing" | "recede">, painted = false): void {
  const u = p.u as Record<string, { value: THREE.Vector4 }>;
  const lm = p.toonHead ? TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? TOON_FACE_LANDMARKS[p.toonHead] : undefined;
  if (!u.uFiHair || !lm || !p.toonHead || /^toon-[wk]\d/.test(String(p.meta.file ?? "")) || !/^[hm]\d/.test(p.toonHead)) return;
  // (a bald man has nothing to grow; a shaved head is short until it is not)
  const bald = (u.uHairCut?.value.x ?? 0) >= 0.85, weeks = bald ? 0 : Math.max(0, f.hairWeeks ?? 0);
  u.uFiHair.value.set(Math.min(1, weeks / HAIR_FULL_WEEKS), f.coily ?? 0, f.hairRing ?? 0, f.recede ?? 0);
  // (never quite smooth, even fresh from the chair: a head of hair has a broken outline; a clippered one is close)
  const rough = bald || (u.uHairCut?.value.x ?? 0) > 0.6 ? 0 : 0.8 + 0.8 * (f.coily ?? 0);
  if (!painted) growHair(T, p, lm, weeks + rough, f.coily ?? 0);
}

/** Lightness (L*, 0 black … 100 white) of a linear colour, and how far hair and brows must stand from the skin they lie on. */
const lightOf = (r: number, g: number, b: number) => { const y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
const yOf = (L: number) => (L > 8 ? ((L + 16) / 116) ** 3 : L / 903.3);
export const HAIR_GAP = 24, BROW_GAP = 44;
/**
 * HAIR IS NOT SKIN (25 Dec 2026; Harry: "not enough separation between faces and clothes and hair and stubble and beards").
 * A fair man's hair and a silver beard were painted almost as light as the face behind them. A colour too close to the skin
 * keeps its hue and moves away: darker, or lighter where light hair on dark skin is nearer that way (bleached, silver).
 */
export function apartFromSkin(c: { r: number; g: number; b: number }, skin: { r: number; g: number; b: number }, gap: number): { r: number; g: number; b: number } {
  const Ls = lightOf(skin.r, skin.g, skin.b), Lc = lightOf(c.r, c.g, c.b);
  if (Math.abs(Lc - Ls) >= gap) return c;
  const up = Lc > Ls && Ls + gap <= 82, to = up ? Ls + gap : Math.max(Math.min(Lc, 5), Ls - gap);
  const k = yOf(to) / Math.max(1e-5, yOf(Lc));
  return { r: Math.min(1, c.r * k), g: Math.min(1, c.g * k), b: Math.min(1, c.b * k) };
}

export interface FaceIdOptions {
  /** Fine detail (hairs, freckles, folds): 1 full (a computer, a close-up), 0.5 a phone, 0 none. */
  detail?: number;
  /** Leave the mesh alone (only the drawn face). */
  noMould?: boolean;
  /** Keep the head file's own painted face under the drawn one (the old way, to compare: ?faceclean=0). */
  keepPaint?: boolean;
  /** The drawn eye this much bigger than the head's own size says (women v2: a woman 1.18, a girl 1.35). Unset: 1. */
  eyeScale?: number;
  /** The eye's lengths and the mouth's half width are metres on this very head (your own face, yourFace.ts): not scaled by the head's own. */
  exact?: boolean;
  /** Only paint, on the file's own mesh and picture: no mould, no sewn beard, no clean head (a match full of men: matchFace.ts). */
  light?: boolean;
}

/** The suit heads' files have the mouth 27 to 35 mm under the nose (the kit heads 33 to 49) and a long empty chin: drawn this much lower (metres). */
const MOUTH_DROP: Partial<Record<string, number>> = { m1: 0.005, m2: 0.008, m3: 0.009 };

export function applyToonFaceId(T: Three, p: Person3D, f: FaceId, opts: FaceIdOptions = {}): boolean {
  if (!p.toonHead) return false;
  const lm = TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? TOON_FACE_LANDMARKS[p.toonHead];
  const u = p.u as Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!lm || !u.uFiLm1) return false;
  setAgeBody(p, f.ageLook?.body ?? null);
  if (!opts.noMould && !opts.light) {
    // a lean build on the broad-jaw or round-face head file starts by taking that file's own puff off
    // (HEAD_LEAN); the fuller builds keep it. At full strength on the re-shaped heads (the face types go
    // on those gentler, a FaceId's own mould does not).
    const lean = HEAD_LEAN[p.toonHead], keep = f.faceBuild === "heavy" ? 1 : f.faceBuild === "soft" ? 0.6 : 0;
    const shape: FaceShape = { ...f.shape };
    // (your own face is drawn for the very head you chose: nothing is taken off it)
    if (lean && !opts.exact) for (const [key, v] of Object.entries(lean) as [keyof FaceShape, number][]) shape[key] = (shape[key] ?? 0) + v * (1 - keep);
    // (a flat, wide top is a haircut's; on a bald head it was a lid)
    if ((u.uHairCut?.value.x ?? 0) >= 0.85) { shape.skullH = Math.max(shape.skullH ?? 0, -0.03); shape.skullW = Math.min(shape.skullW ?? 0, 0.06); shape.crown = Math.max(shape.crown ?? 0, 0); shape.topIn = Math.max(shape.topIn ?? 0, 0); }
    // (a suit head's collar stands high round the file's own neck: a thicker one came through it, a thinner one left a gap)
    if (/^m/.test(p.toonHead)) shape.neckW = 0;
    // (the suit heads' mouths sit right under the nose: a long nose came down on the lip)
    if (MOUTH_DROP[p.toonHead] && (shape.noseLen ?? 0) > 0) shape.noseLen = shape.noseLen! * 0.3;
    applyToonFaceShapeRaw(T, p, shape, TOON_SHAPE_HEADS.includes(p.toonHead) ? 1 / 0.6 : 1);
  }

  // a bald or shaved man: the ledge his haircut was modelled with is smoothed away
  if (!opts.light && (u.uHairCut?.value.x ?? 0) >= 0.85) evenScalp(T, p, lm);
  setToonHair(T, p, f, opts.light);

  const cx = (lm.eyes[0][0] + lm.eyes[1][0]) / 2, eyeDX = (lm.eyes[1][0] - lm.eyes[0][0]) / 2, eyeY = (lm.eyes[0][1] + lm.eyes[1][1]) / 2;
  // the head's own eye size, part of the way (the big-eyed heads keep a bigger eye)
  const es = opts.exact ? 1 : 1.1 * Math.pow(Math.min(1.05, Math.max(0.85, (lm.eyes[0][2] + lm.eyes[1][2]) / 2 / 0.0185)), 0.6) * (opts.eyeScale ?? 1);
  const mouthW = opts.exact ? f.mouthW : Math.min(0.031, Math.max(0.024, lm.mouth[2])) * f.mouthW;
  // THE IRIS FILLS THE OPENING: it stands on the lower lid and the upper lid rests on its top fifth (faceIdShader.ts),
  // so a wide-open eye has a bigger iris, and an eye that would still show white above it opens a little less
  const hoodK = 1 - 0.34 * f.hood, eyeLow = f.eyeLow * es;
  const irisR = Math.max(f.irisR * es, Math.min(0.64 * (f.eyeUp * es * hoodK + eyeLow), 0.66 * f.eyeW * es));
  const eyeUp = Math.min(f.eyeUp * es, (1.58 * irisR - eyeLow) / hoodK);
  // the brow sits on the head's own modelled ridge
  const browH = Math.max(eyeUp + f.browT * 1.3 + 0.004, lm.browY - eyeY - 0.0073 + (f.browH - 0.0212));
  u.uFiLm1.value.set(cx, eyeDX, eyeY, lm.browY);
  u.uFiLm2.value.set(lm.nose[1], lm.nose[2], lm.mouth[1], lm.chinY);
  u.uFiLm3.value.set(mouthW, p.meta.joints.Head?.[2] ?? 0.045, TOON_HIGH_FADE.includes(p.toonHead) ? 2 : TOON_PAINTED_BEARD.includes(p.toonHead) ? 1 : 0, opts.detail ?? 1);
  if (u.uFiFringe) (u.uFiFringe as { value: unknown }).value = FOREHEAD_Z[p.toonHead] ?? 0;
  u.uFiEye.value.set(f.eyeW * es, eyeUp, eyeLow, f.eyeTilt);
  u.uFiEye2.value.set(f.eyeGap, f.eyeDy, irisR, f.crease);
  u.uFiEye3.value.set(f.hood, f.socket, f.lash, f.underEye);
  u.uFiEye4.value.set(f.eyeRound, f.eyeInner, f.lashFlick ?? 0, f.rest ?? 0);
  u.uFiBrowA.value.set(browH, f.browT, f.browArch, f.browTilt);
  u.uFiBrowB.value.set(f.browLen, f.browGap, f.browTaper, f.browPeak);
  // (a toon head is about 1.3 times a real one: the lips drawn to its scale)
  u.uFiMouth.value.set(mouthW, f.lipUp * LIP_SCALE, f.lipLow * LIP_SCALE, f.lipTone);
  // (below nought: how young he still is, for softer shades)
  u.uFiMarks.value.set(f.freckles, f.age > 0.005 ? f.age : -(f.ageLook?.young ?? 0), f.blush, f.mole);
  if (u.uFiSoft) (u.uFiSoft as { value: unknown }).value = f.soft ?? 0;
  if (u.uFiGrey) (u.uFiGrey as { value: unknown }).value = f.temple ?? 0;
  u.uFiMole.value.set(f.moleX, f.moleY, f.mouthDy - (f.beardStyle === "none" || f.beardStyle === "stubble" ? MOUTH_DROP[p.toonHead] ?? 0 : 0), f.browDensity);
  u.uFiIris.value = new T.Color(f.iris);
  u.uFiLip.value = new T.Color(f.lip);
  { const sk = u.uSkinTone.value as THREE.Vector3, S = { r: sk.x, g: sk.y, b: sk.z }, hk = u.uHairK.value as THREE.Vector3;
    const h = apartFromSkin({ r: hk.x, g: hk.y, b: hk.z }, S, HAIR_GAP), b = apartFromSkin(new T.Color(f.brow), S, BROW_GAP - 18 * Math.max(0, f.temple !== undefined && f.age ? f.age - 0.76 : 0) / 0.5);
    u.uHairK.value = new T.Vector3(h.r, h.g, h.b); u.uFiBrowC.value = new T.Color(b.r, b.g, b.b); }
  // the drawn face goes on a clean head: the file's own painted face swapped for even skin (faceClean.ts)
  const keepPaint = opts.keepPaint ?? (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("faceclean") === "0");
  if (!keepPaint && !opts.light) cleanToonFace(T, p, lm);
  // (after the clean head: that one is painted through the body's own triangles, and the beard is no part of them)
  setToonBeard(T, p, f, opts.light);
  if (f.ink && !opts.light) setTattoos(T, p, f.ink);
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (!mat.defines || mat.defines.TOON_FACEID === undefined) {
    mat.defines = { ...(mat.defines ?? {}), TOON_FACEID: "" };
    mat.needsUpdate = true;
  }
  return true;
}

/** Has this person a drawn face (applyToonFaceId)? */
export function hasToonFaceId(p: Person3D): boolean {
  return (p.body.material as THREE.MeshStandardMaterial).defines?.TOON_FACEID !== undefined;
}
