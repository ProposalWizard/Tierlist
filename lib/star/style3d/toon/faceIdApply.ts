/**
 * A PERSON SEEN UP CLOSE (26 Dec 2026, RUL-3D-017; Harry: "these faces are like something in a horror film … the 3d in the
 * homescreen and original 3d was so much better"). His face is the head file's OWN painted face, in its own place and
 * proportions, for everyone, everywhere: the eyes, brows, nose and mouth are never drawn and never moved. This one place puts on
 * what makes him himself (a FaceId, faceId.ts, picked from his id, heritage and age):
 *   - SMALL shape changes of the head round the face (paintedShape below: never more than the face types of 20 Nov 2026,
 *     and never the eyes, nose or mouth relative to each other);
 *   - his hair's growth and hairline, grey, his brows' colour and weight, his beard or stubble (the beard painted into the
 *     file is gently painted out first: faceClean.ts), an older man's soft lines (faceIdShader.ts), his build for his age;
 *   - his tattoos.
 *
 *   applyToonFaceId(T, person, faceId);   // after makePerson3d + dressPerson3d, before addToonFace (which moves the painting)
 *
 * Returns false (nothing changed) on a head with no measured face.
 */
import { setAgeBody } from "../../people/ageBody";
import type * as THREE from "three";
import { setTattoos } from "./tattooInk";
import type { Person3D } from "../../people3d";
import { TOON_SHAPE_HEADS, type ToonHead } from "./bodies";
import { TOON_FACE_LANDMARKS } from "./faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "./faceFileLandmarks";
import { applyToonFaceShapeRaw } from "./faceShapeApply";
import { TOON_PAINTED_BEARD, wearOwnBeard } from "./faceClean";
import { BEARD_STYLES, type FaceId } from "./faceId";
import { NEW_HEADS } from "./newHeads";
import { faceById } from "../../people/faces";
import { wearMould, facePull } from "./mould";
import { growBeard } from "./beardGrow";
import { BEARD_AXIS, BEARD_FIT, wearBeard } from "./beardShell";
import type { FaceShape } from "./faceShape";
import { evenScalp } from "./scalp";
import { growHair, HAIR_FULL_WEEKS } from "./hairGrow";
import { dropBun } from "./noBun";

type Three = typeof THREE;

/** The middle line of each file's painted brows, measured on the picture (28 Dec 2026): faceIdShader.ts uFiBrL. */
const BROW_LINE: Partial<Record<string, { line: [number, number, number, number]; skin: [number, number, number] }>> = {
  h1: { line: [1.6742, 0.00719, -0.00311, -0.00495], skin: [1.07, 1.12, 1.18] }, h2: { line: [1.68568, 0.00481, -0.00457, -0.00545], skin: [0.98, 1, 1] },
  h5: { line: [1.6812, 0.003, -0.003, -0.004], skin: [1.05, 1.08, 1.12] }, h4: { line: [1.6696, 0.0085, -0.0027, -0.0085], skin: [1.05, 1.06, 1.15] }, h6: { line: [1.6944, 0.0083, -0.0006, -0.0078], skin: [0.99, 1.01, 1.02] },
  m2: { line: [1.69591, 0.00104, -0.0042, -0.00038], skin: [1.08, 1.12, 1.06] }, m3: { line: [1.69591, 0.00104, -0.0042, -0.00038], skin: [1.08, 1.12, 1.06] },
};

/** New heads (tools/heads3d) that wear a beard: their files are clean-shaven, it is drawn and grown on (beardGrow.ts). */
const NEW_BEARDED: readonly string[] = ["h6", "h15", "h18", "h22", "h23"];

/** The heads whose own picture has a beard painted in (it is painted out up close; his own is put on). */
export { TOON_PAINTED_BEARD };   // (h3, h7, h8, h9: out of the files themselves since 28 Dec 2026, tools/faces3d/bake.py)

/**
 * NEVER PAINT A BEARD OUT NEAR A MOUTH (26 Dec 2026): the smile goes with it. So what the file has painted decides:
 *   - the suit heads' beards (m2, m3) are good ones: always worn, as painted, in his own hair's colour;
 *   - the crop's (h6) is worn as painted too, and is the one that comes off whole (its lips are painted clear of it);
 *     (that is every head anyone may have: people/allowedLooks.ts, RUL-3D-026. The next line is history, for the women's skull)
 *   - h3, h7, h8 and h9 have a hard black strap along the jaw: the strap is painted out, away from the mouth, and
 *     something always covers where it was: heavy stubble at the least (a lighter one on a man of twenty or less).
 */
export const STRAP_HEADS: readonly ToonHead[] = ["h3", "h7", "h8", "h9"];
export function coveredBeard<B extends BeardOf>(head: ToonHead, b: B, young = false): B {
  if (!STRAP_HEADS.includes(head) || (b.beardCheek >= 0.7 && b.beardChin >= 0.7 && (b.beardLen > 0.1 || b.beardDensity >= 0.6))) return b;
  const heavy = young ? 0.4 : 0.66;
  return b.beardLen > 0.2 && b.beardMous > 0.5
    ? { ...b, beardStyle: "faded", beardCheek: Math.max(b.beardCheek, 0.7), beardChin: 1, beardLen: Math.min(b.beardLen, 0.4), beardLine: 0.5, beardStrap: 0 }
    : { ...b, beardStyle: young ? "stubble" : "heavyStubble", beardCheek: 1, beardChin: 1, beardMous: Math.max(b.beardMous, 0.9), beardDensity: Math.max(b.beardDensity, heavy), beardLen: b.beardLen, beardLine: 0.5, beardStrap: 0 };
}

/** Fine detail by the game's quality: a computer or a close-up, a phone, the weakest phones. */
export const FACE_DETAIL = { high: 1, medium: 0.5, low: 0 } as const;

/** Change a drawn face's detail later (the quality governor stepping down or up). */
export function setToonFaceDetail(p: Person3D, detail: number): void {
  const u = p.u as Record<string, { value: { w: number } }>;
  if (u.uFiLm3) u.uFiLm3.value.w = Math.max(0, Math.min(1, detail));
}

/** The people of twenty or less (applyToonFaceId): a lighter cover on the strap. */
const YOUNG = new WeakSet<object>();

type BeardOf = Pick<FaceId, "beardStyle" | "beardCheek" | "beardChin" | "beardMous" | "beardDensity" | "beardLine" | "beardStrap" | "beardSoul" | "beardLen">;
/**
 * His facial hair: a beard is sewn on as hair that stands off the face (beardShell.ts); stubble is painted. Also
 * called on its own when only the beard changes (your barber, with a place open).
 */
export function setToonBeard(T: Three, p: Person3D, b: BeardOf, painted = false): void {
  const u = p.u as Record<string, { value: THREE.Vector4 }>;
  if (!u.uFiBeard || !p.toonHead) return;
  b = coveredBeard(p.toonHead, b, YOUNG.has(p));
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

/**
 * WHAT MAY CHANGE ON A PAINTED HEAD, and by how much at most (RUL-3D-017): the outline round the face, the cheekbones, the
 * nose's and lips' own fullness, the skull and the ears, all within the face types of 20 Nov 2026 (faceShape.ts). Not in
 * the list, so never touched: the eyes' spacing, size and tilt, the mouth's width and place, the nose's length, the face's length.
 */
export const PAINTED_ROOM: Partial<Record<keyof FaceShape, number>> = {
  noseW: 0.14, noseBridge: 0.002, noseTip: 0.001, lips: 0.18, browRidge: 0.0015, cheek: 0.003, full: 0.0018, jawW: 0.02, chinW: 0.03, chinZ: 0.0015,
  faceW: 0.02, skullW: 0.02, skullH: 0.02, skullD: 0.025, ear: 0.08, earOut: 0.1, earTilt: 0.05,
  foreSlope: 0.004, topIn: 0.035, crown: 0.004, occiput: 0.005,
};
/** His own shape, brought down to that: every number half of what was asked, and never past its limit. */
export function paintedShape(s: FaceShape): FaceShape {
  const out: FaceShape = {};
  for (const [k, m] of Object.entries(PAINTED_ROOM) as [keyof FaceShape, number][]) { const v = (s[k] ?? 0) * 0.5; if (v) out[k] = Math.max(-m, Math.min(m, v)); }
  // (these three each carry the corners of the mouth out or in a millimetre or two; together no more than one of them does alone)
  const wide = ["jawW", "full", "faceW"] as const, sum = Math.abs(wide.reduce((a, k) => a + (out[k] ?? 0) / PAINTED_ROOM[k]!, 0));
  if (sum > 1) for (const k of wide) if (out[k]) out[k] = out[k]! / sum;
  return out;
}

export interface FaceIdOptions {
  /** Fine detail (hairs, lines): 1 full (a computer, a close-up), 0.5 a phone, 0 none. */
  detail?: number;
  /** Leave the head's shape exactly as its file has it. */
  noMould?: boolean;
  /** Kept for callers of before 26 Dec 2026: nothing is drawn, so nothing is scaled. */
  eyeScale?: number;
  /** Your own face (yourFace.ts): the head you chose, its shape untouched. */
  exact?: boolean;
  /** A man of the match seen far off (matchFace.ts): only paint, on the file's own mesh and picture; no sewn beard, no cleaned picture. */
  light?: boolean;
}

const FACED = new WeakSet<object>();

export function applyToonFaceId(T: Three, p: Person3D, f: FaceId, opts: FaceIdOptions = {}): boolean {
  if (!p.toonHead) return false;
  const lm = TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? TOON_FACE_LANDMARKS[p.toonHead];
  const u = p.u as Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!lm || !u.uFiLm1) return false;
  const man = /^[hm]\d/.test(p.toonHead) && !/^toon-[wk]\d/.test(String(p.meta.file ?? "")), bald = (u.uHairCut?.value.x ?? 0) >= 0.85;
  if (man) wearMould(T, p, opts.exact ? undefined : f.mould, facePull(f.ageLook?.looks));   // (his face's shape, before anything else is put on it)
  (p as Person3D & { lidRest?: number }).lidRest = man && !opts.exact ? 1 - 0.2 * facePull(f.ageLook?.looks) : 1;   // (an older man's upper lids rest lower: face.ts)
  // (dressPerson3d judges eyes by his hair's colour, and grey hair read as fair: a brown-eyed man's eyes turned blue with age)
  if (man && !opts.exact && f.age > 0.4 && /brown/i.test(f.irisName) && u.uIrisBrown) u.uIrisBrown.value = 1;
  setAgeBody(p, f.ageLook?.body ?? null);
  if (f.noBun && !opts.exact) dropBun(T, p, lm);
  if (!opts.noMould && !opts.light && !opts.exact) {
    const shape = paintedShape(f.shape);
    applyToonFaceShapeRaw(T, p, shape, TOON_SHAPE_HEADS.includes(p.toonHead) ? 1 / 0.6 : 1);
  }
  // a bald or shaved man: the ledge his haircut was modelled with is smoothed away
  if (!opts.light && bald && man) evenScalp(T, p, lm);
  // (a woman's own sculpted hair stays: until 28 Dec 2026 it was painted out as skin under a separate hairstyle, RUL-3D-026)
  setToonHair(T, p, f, opts.light);

  const cx = (lm.eyes[0][0] + lm.eyes[1][0]) / 2, eyeDX = (lm.eyes[1][0] - lm.eyes[0][0]) / 2, eyeY = (lm.eyes[0][1] + lm.eyes[1][1]) / 2;
  u.uFiLm1.value.set(cx, eyeDX, eyeY, lm.browY);
  u.uFiLm2.value.set(lm.nose[1], lm.nose[2], lm.mouth[1], lm.chinY);
  u.uFiLm3.value.set(lm.mouth[2], p.meta.joints.Head?.[2] ?? 0.045, p.toonHead === "h6" ? 2 : /^m[23]$/.test(p.toonHead) ? 1 : 0, opts.detail ?? 1);
  // (the painted eye's and mouth's own sizes: the lines and the beard keep clear of them)
  u.uFiEye.value.set((lm.eyes[0][2] + lm.eyes[1][2]) / 2, 0, (lm.eyes[0][3] + lm.eyes[1][3]) / 2, 0);
  u.uFiMouth.value.set(Math.min(0.03, Math.max(0.022, lm.mouth[2])), 0.0068, 0.0088, 0.85);   // (w: how much of the lips' own pink he keeps)
  // (the brows as painted, for everyone: each head has its own since 28 Dec 2026 (tools/faces3d/bake.py), and thinning them in the shader broke them up)
  u.uFiBrowA.value.set(0, 1, 0, 0);
  // (… until his own are drawn on their line, a man with a face from people/faces.ts: a painted one is one shape for everybody)
  {
    const line = man && !opts.exact ? BROW_LINE[NEW_HEADS[p.toonHead]?.base ?? p.toonHead] : undefined, his = faceById(f.mould), b = his?.brow, old = Math.max(0, Math.min(1, (f.age - 0.35) / 0.5));
    if (line && b) {
      u.uFiBrL.value.set(...line.line); u.uFiBrS.value.set(...line.skin); u.uFiBrM.value.set(0.0055 * b[0] * (1 - 0.1 * old) * (f.young ? 0.86 : 1), b[1] + 0.25 * old, b[2], b[3]); u.uFiBrN.value.set(b[4], b[5], 0.94 - 0.14 * old, old); u.uFiBrR.value.set(...(his?.rest ?? [1, 0]));
    } else u.uFiBrL.value.set(0, 0, 0, 0);
  }
  u.uFiMarks.value.set(0, opts.light ? 0 : Math.max(0, f.age), 0, 0);
  if (u.uFiGrey) u.uFiGrey.value = f.temple ?? 0;
  { const sk = u.uSkinTone.value as THREE.Vector3, S = { r: sk.x, g: sk.y, b: sk.z }, hk = u.uHairK.value as THREE.Vector3;
    const h = apartFromSkin({ r: hk.x, g: hk.y, b: hk.z }, S, HAIR_GAP), b = apartFromSkin(new T.Color(f.brow), S, BROW_GAP - 18 * Math.max(0, f.temple !== undefined && f.age ? f.age - 0.76 : 0) / 0.5);
    u.uHairK.value = new T.Vector3(h.r, h.g, h.b); u.uFiBrowC.value = new T.Color(b.r, b.g, b.b);
    const dark = /^toon-w[123]$/.test(String(p.meta.file ?? "")) ? Math.max(0, Math.min(1, (0.3 - (0.2126 * S.r + 0.7152 * S.g + 0.0722 * S.b)) / 0.12)) : 0;
    if (u.uFiSoft && u.uFiLip) { u.uFiSoft.value = dark; u.uFiLip.value = new T.Color(f.lip); } }
  { const fit = BEARD_FIT[p.toonHead]; u.uFiBeard.value.set(0, 0, 0, 0); u.uFiBeard3.value.set((fit?.ear ?? 0.045) - BEARD_AXIS, fit?.chin ?? lm.chinY, 0, 0); }
  // (the new bearded heads have no beard in the file at all, so on you too it is drawn: a short boxed one, while the barber leaves it on)
  const drawn = man && NEW_BEARDED.includes(p.toonHead) && !f.mould, kept = (u.uHairCut?.value.y ?? 0) < 0.5;
  if (drawn && kept && f.beardStyle === "none") f = { ...f, ...BEARD_STYLES.boxed };
  const own = man && ((!opts.exact && !!f.mould) || drawn) && !p.toonHead.startsWith("m"), ownBeard = own && f.beardStyle !== "none" && (kept || !drawn);
  if (f.young) YOUNG.add(p); else YOUNG.delete(p);
  if (man) {
    // (in the match too: a beard only painted over there left a pale patch with a brown edge. One picture per head file, shared)
    if (own && f.mould && u.uHairCut) u.uHairCut.value.y = 1;   // (the file's comes off first)
    wearOwnBeard(T, p);
  }
  // (a man with a face of his own wears his own beard, not the one strap the bearded files share; the older man in a suit keeps the one he was sculpted with)
  if (own && (ownBeard || (p.body.geometry.userData as { beardKept?: unknown }).beardKept)) {
    if (ownBeard) { u.uFiBeard.value.set(f.beardCheek, f.beardChin, f.beardMous, f.beardDensity); u.uFiBeard2.value.set(f.beardLine, f.beardStrap, f.beardSoul, f.beardLen); u.uFiBeard3.value.w = 2; }
    if (!opts.light) growBeard(T, p, lm, f);
  }
  if (f.ink && !opts.light) setTattoos(T, p, f.ink);
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (!mat.defines || mat.defines.TOON_FACEID === undefined) {
    mat.defines = { ...(mat.defines ?? {}), TOON_FACEID: "" };
    mat.needsUpdate = true;
  }
  FACED.add(p);
  return true;
}

/** Has applyToonFaceId been here (his own hair, beard and age on the painted face)? */
export const hasToonFaceId = (p: Person3D): boolean => FACED.has(p);
