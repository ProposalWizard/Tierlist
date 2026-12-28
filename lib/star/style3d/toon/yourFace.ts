/**
 * YOUR OWN DRAWN FACE (25 Dec 2026).
 *
 * Everybody else in a scene has had a drawn face since November (faceId.ts): eyes with lids and a lash line,
 * brows of hair, lips with their own colour, a beard that follows the jaw. YOU still wore the face painted into
 * your head's picture: one flat black slab for a brow and lips the exact colour of the skin (Harry, 24 Dec:
 * "lips the same colour as the skin"). So the one man on screen for the whole game was the worst drawn.
 *
 * YOU PICKED A HEAD, NOT A STRANGER. Settings → Your look shows six heads, each with its own face: the Quiff has
 * soft brows and blue eyes, the Bun a strong angled brow, the Crop green eyes. So your drawn face is that head's
 * face (HEADS below), never a random one from your name; your skin tone gives what goes with skin (how full the
 * lips are, which eye colours are right: RUL-3D-010) and the barber gives the beard (his four steps).
 *
 * The head's shape is not touched (noMould): the same head you chose, and everything fitted to it (hair, caps,
 * glasses, headphones) stays fitted.
 *
 * Who calls it: addToonFace (face.ts), so every cut scene, talk and Home has it at once; and makePerson3d for
 * every other place that builds you (the garden, the shop, the house, the street, the casino, training). Not the
 * match: your man there is 35 pixels tall and is not built as `you`.
 */
import { NEW_HEADS } from "./newHeads";
import { ageFace, ageLook, beardForAge } from "../../people/age";
import { beardAt } from "../../people/grooming";
import type { Person3D } from "../../people3d";
import { SKIN_TONES } from "../../playerIdentity";
import { HEAD_BEARD } from "../../people/paint";
import { toonYou, yourOwnToonHead, type ToonHead, type ToonPick } from "./bodies";
import { BEARD_STYLES, IRIS_COLOURS, browOf, eyeOfShape, faceIdFor, type BrowStyle, type EyeShape, type FaceId, type IrisName } from "./faceId";
import type { FaceShape } from "./faceShape";
import { applyToonFaceId, hasToonFaceId, setToonHair } from "./faceIdApply";
import { wearOwnBeard } from "./faceClean";

/** One head's own face, read off its picture (toonHeadPicture). Lengths in metres on the head, as they are drawn. */
interface HeadFace {
  eyes: EyeShape;
  /** The opening: half its width, up and down from its middle; the iris. Close to the painted eye's own size (faceLandmarks.ts):
   *  your eyes are bigger than a passer-by's, as they were in the picture you chose. */
  w: number; up: number; low: number; iris: number;
  eye?: Partial<Pick<FaceId, "eyeTilt" | "eyeRound" | "crease" | "hood" | "socket" | "lash">>;
  /** The iris in the picture, and the one a darker skin has (a blue eye on deep skin is not heritage-right). */
  colour: IrisName;
  dark: IrisName;
  brows: BrowStyle;
  brow: Pick<FaceId, "browT" | "browArch" | "browTilt" | "browLen" | "browGap" | "browTaper" | "browPeak">;
  /** How full the lips are in the picture (0 thin … 1 full), inside what his skin's heritage gives. */
  lips: number;
  /** Half the mouth's width (metres on the head). */
  mouth: number;
  /** The mouth at rest: a little smile (up to 1), a straight line (0) or a set, down-turned one (−1). No two heads alike. */
  rest: number;
  /** This head's own outline: skull, jaw, nose, ears (faceShape.ts). It is yours: a haircut worn on another head keeps it. */
  shape: FaceShape;
}
const HEADS: Partial<Record<ToonHead, HeadFace>> = {
  // Curls: open, friendly, dark eyes under an arched brow
  h1: { eyes: "almond", w: 0.0198, up: 0.0114, low: 0.0084, iris: 0.0126, eye: { eyeRound: 0.8, crease: 0.8 }, colour: "brown", dark: "darkBrown", brows: "highArch", brow: { browT: 0.0068, browArch: 0.0068, browTilt: -0.0006, browLen: 2.74, browGap: -0.24, browTaper: 0.8, browPeak: 0.78 }, lips: 0.68, mouth: 0.036, rest: 0.7, shape: { skullW: 0.015, faceW: 0.012, noseW: 0.1, cheek: 0.002, ear: 0.1 } },
  // Quiff: rounder blue eyes, a light flat brow, thinner lips
  h2: { eyes: "round", w: 0.0188, up: 0.0112, low: 0.0082, iris: 0.0122, eye: { eyeRound: 0.85 }, colour: "blue", dark: "brown", brows: "straight", brow: { browT: 0.0056, browArch: 0.003, browTilt: 0.0008, browLen: 2.56, browGap: -0.18, browTaper: 0.7, browPeak: 0.55 }, lips: 0.28, mouth: 0.0325, rest: 0.35, shape: { skullW: -0.03, skullH: 0.02, faceLen: 0.004, noseLen: 0.002, noseBridge: 0.0015, faceW: -0.03, taper: 0.05 } },
  // Buzz & beard: heavy brows low over dark eyes, full lips
  h3: { eyes: "almond", w: 0.0196, up: 0.0106, low: 0.0076, iris: 0.0117, eye: { eyeRound: 0.7 }, colour: "brown", dark: "darkBrown", brows: "flatThick", brow: { browT: 0.0084, browArch: 0.0046, browTilt: 0.0004, browLen: 2.78, browGap: -0.2, browTaper: 0.75, browPeak: 0.62 }, lips: 0.9, mouth: 0.0335, rest: -0.25, shape: { skullW: 0.02, jawW: 0.02, chinW: 0.1, browRidge: 0.002, noseW: 0.12, faceW: 0.015 } },
  // Bun: a hard angled brow, low by the nose and high at the bend, over narrower hazel eyes
  h4: { eyes: "almond", w: 0.0186, up: 0.0092, low: 0.0066, iris: 0.0102, eye: { eyeRound: 0.55, eyeTilt: 0.07 }, colour: "hazel", dark: "brown", brows: "angled", brow: { browT: 0.0066, browArch: 0.0062, browTilt: 0.0034, browLen: 2.7, browGap: -0.22, browTaper: 0.85, browPeak: 0.68 }, lips: 0.42, mouth: 0.0292, rest: -0.1, shape: { cheek: 0.005, taper: 0.1, faceW: -0.03, noseBridge: 0.003, skullH: 0.02, ear: -0.08 } },
  // Fringe: long dark eyes, long flat brows, thick to near the end
  h5: { eyes: "almond", w: 0.0188, up: 0.0102, low: 0.007, iris: 0.0111, eye: { eyeRound: 0.62, eyeTilt: 0.08, crease: 0.5 }, colour: "darkBrown", dark: "darkBrown", brows: "straight", brow: { browT: 0.0072, browArch: 0.0022, browTilt: 0.0002, browLen: 2.6, browGap: -0.14, browTaper: 0.6, browPeak: 0.45 }, lips: 0.5, mouth: 0.031, rest: 0.45, shape: { skullW: 0.03, skullH: -0.02, faceW: 0.02, full: 0.0012, noseLen: -0.002, noseTip: 0.0015, earOut: 0.15 } },
  // Crop & beard: steady green eyes, a thin arched brow
  h6: { eyes: "deepSet", w: 0.0188, up: 0.0098, low: 0.007, iris: 0.0108, eye: { socket: 0.35, hood: 0.05, eyeRound: 0.65 }, colour: "green", dark: "brown", brows: "softArch", brow: { browT: 0.0054, browArch: 0.006, browTilt: -0.0012, browLen: 2.62, browGap: -0.2, browTaper: 0.7, browPeak: 0.92 }, lips: 0.22, mouth: 0.0345, rest: -0.32, shape: { jawW: 0.03, taper: -0.05, chinZ: 0.0025, chinLen: 0.002, noseLen: 0.003, skullD: 0.02, ear: 0.08 } },
};

const px = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
/** Which of the game's eight skin tones this colour is (0 lightest … 7 darkest). */
export function skinIndex(hex: string): number {
  let best = 3, bd = Infinity;
  SKIN_TONES.forEach((t, k) => {
    const d = [0, 1, 2].reduce((s, i) => s + (px(t.hex, i) - px(hex, i)) ** 2, 0);
    if (d < bd) { bd = d; best = k; }
  });
  return best;
}
/** The features that go with each tone (faceId.ts HERITAGE_FEATURES; only how full the lips are is read from it here). */
const BY_TONE = ["white", "white", "latin", "latin", "mixed", "black", "black", "black"] as const;

/**
 * Your beard as the barber left it (barber.ts hairLook3d): the modelled beard still on (step 3), or painted out
 * with stubble 0 … 1 in its place. A head with no beard modelled in wears its step 3 as stubble 1.
 */
export function yourBeard(pick: ToonPick = toonYou(), head: ToonHead = pick.head) {
  const b = yourBeardAsCut(pick, head), years = pick.hairLook?.age;
  return years === undefined ? b : beardForAge(b, ageLook("your-face", years, { you: true }).beard);
}
function yourBeardAsCut(pick: ToonPick, head: ToonHead) {
  const S = BEARD_STYLES, cut = pick.hairLook?.cut;
  // the barber's own count of weeks: every week a little longer than the last (people/grooming.ts)
  if (pick.hairLook?.beardWeeks !== undefined) return beardAt(pick.hairLook.beardWeeks);
  const modelled = !!HEAD_BEARD[head];
  if (modelled && (!cut || cut.beard < 0.5)) return { ...S.boxed, beardLen: 0.6, beardLine: 0.42 };
  const st = cut?.stubble ?? 0;
  if (st > 0.97) return { ...S.boxed, beardLen: 0.45, beardLine: 0.3 };
  if (st > 0.7) return { ...S.heavyStubble };
  if (st > 0.2) return { ...S.stubble };
  return S.none;
}

/** How far your hair has grown since the barber. */
const yourHairGrown = (pick: ToonPick) => ({ hairWeeks: pick.hairLook?.hairWeeks ?? 0, coily: pick.hairLook?.coily ?? (yourOwnToonHead() === "h1" ? 0.6 : skinIndex(pick.skin) >= 5 ? 1 : 0) });

/** Your drawn face: the head you chose, in your skin and hair, with the barber's beard on it. */
export function yourFaceId(pick: ToonPick = toonYou(), own: ToonHead = pick.head): FaceId {
  const H = HEADS[own] ?? HEADS[NEW_HEADS[own]?.base as ToonHead] ?? HEADS.h3!;
  const tone = skinIndex(pick.skin);
  // (a fixed seed: nothing about your face is rolled from your name)
  const base = faceIdFor("your-face", BY_TONE[tone], { skin: pick.skin, hair: pick.hair, role: "player", beard: "none", faceType: "base" });
  const irisName = tone <= 2 ? H.colour : H.dark;
  const L = LIPS[BY_TONE[tone]];
  const face: FaceId = {
    ...base,
    ...eyeOfShape(H.eyes), ...H.eye, eyeW: H.w, eyeUp: H.up, eyeLow: H.low, irisR: H.iris,
    eyeGap: 0, eyeDy: 0, underEye: 0, irisName, iris: IRIS_COLOURS[irisName],
    browStyle: H.brows, ...H.brow, browH: 0.0212 + H.brow.browArch * 0.15, browDensity: 1, brow: browOf(pick.hair),
    mouthW: H.mouth, mouthDy: 0, lipUp: L[0] + (L[1] - L[0]) * H.lips, lipLow: L[2] + (L[3] - L[2]) * H.lips, lipTone: LIP_TONE[BY_TONE[tone]], rest: H.rest,
    freckles: 0, age: 0, mole: 0, blush: tone <= 2 ? 0.3 : 0.1,
    ...yourBeard(pick, own), ...yourHairGrown(pick),
    shape: H.shape as FaceId["shape"],
  };
  // your own age, a season older each summer (people/age.ts; the same face, younger or older)
  const years = pick.hairLook?.age;
  return years === undefined ? face : ageFace(face, "your-face", years, { you: true });
}
/** [upper thin, upper full, lower thin, lower full] (metres), faceId.ts HERITAGE_FEATURES' own ranges. */
const LIPS = { white: [0.0032, 0.0048, 0.0048, 0.0066], latin: [0.0034, 0.0056, 0.005, 0.0076], mixed: [0.0038, 0.006, 0.0054, 0.008], black: [0.0042, 0.0064, 0.006, 0.0084] } as const;

/** How strongly your lips are coloured: about half way back to the skin on light and tan, more where the skin is deep and
 *  a faint lip would be gone (Harry's lead, 25 Dec 2026: "still lipstick on light and tan skin"). */
const LIP_TONE = { white: 0.5, latin: 0.54, mixed: 0.68, black: 0.84 } as const;

/** Put your drawn face on this body of yours (nothing when it has one, or is not you, or has no measured face). */
/** Your face where the body was built without `you` (the match: matchFace.ts). */
export const yourOwnToonFace = (): FaceId => yourFaceId(toonYou(), yourOwnToonHead());
export function wearYourFace(T: typeof import("three"), p: Person3D, detail?: number): boolean {
  if (!p.you || !p.toonHead || !YOUR_FACE_ON.on) return false;
  if (hasToonFaceId(p)) return true;
  return applyToonFaceId(T, p, yourFaceId(toonYou(), yourOwnToonHead()), { detail: detail ?? 1, exact: true });
}
/** The barber's step on a face already on (yourHair.ts registerYou, when your look changes with a place open). */
export function refreshYourBeard(T: typeof import("three"), p: Person3D): void {
  if (p.you && p.toonHead && hasToonFaceId(p)) { setToonHair(T, p, yourHairGrown(toonYou())); wearOwnBeard(T, p); }
}

/** The bench's before picture only: `?yourface=old` on a test page keeps the face painted in the head's file. */
export const YOUR_FACE_ON = { on: typeof window === "undefined" || new URLSearchParams(window.location.search).get("yourface") !== "old" };
