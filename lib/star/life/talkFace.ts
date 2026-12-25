/**
 * WHAT A FEELING LOOKS LIKE (Harry, 25 Dec 2026: "people in general need an overhaul: faces, emotion"; and before it,
 * "faces never react"). On a phone a face in a talk is about 3 cm high, its mouth 8 mm. So a feeling is drawn the way
 * a cartoonist draws it: brows, eyes and mouth each go one clear way, further than a real face would, and no two
 * feelings share all three. The head and shoulders say it again, for whoever only sees the outline.
 *
 * Numbers only: talkRig.ts eases between them, the director hands them to the drawn head (FaceTrack.numbers).
 * Judged by eye: `scripts/talk/sheet.mjs --shots=hear:all,face:all` draws the same man taking one thing after another,
 * with no words.
 */
import type { FaceEmotion } from "../style3d/toon/faceId";
import type { FaceName } from "./talkFeel";

/** Everything a drawn face can do (0 = calm, but `lid` 1 = open). Over 1 is more than a real face can. */
export type FaceNumbers = FaceEmotion;

const CALM: FaceNumbers = { smile: 0.06, open: 0, wide: 0, teeth: 0, press: 0, cheek: 0, browUp: 0, browSad: 0, browAngry: 0, lid: 1, lidLow: 0, tear: 0, smirk: 0, browAsym: 0 };
const KEYS = Object.keys(CALM) as (keyof FaceNumbers)[];

export const FACE_NUMBERS: Record<FaceName, FaceNumbers> = {
  neutral: CALM,
  talking: { ...CALM, smile: 0.16, browUp: 0.22 },
  // glad: the mouth's corners up, the lower lids up with the cheeks
  smile: { ...CALM, smile: 1, cheek: 0.8, browUp: 0.35, lid: 0.96, lidLow: 0.5 },
  grin: { ...CALM, smile: 1.3, open: 0.4, wide: 0.8, teeth: 0.5, cheek: 1, browUp: 0.5, lid: 0.95, lidLow: 0.65 },
  laughing: { ...CALM, smile: 1.35, open: 1, wide: 0.9, teeth: 0.35, cheek: 1.1, browUp: 0.8, lid: 0.42, lidLow: 0.95 },
  // good news: a laugh with the eyes and brows of a surprise
  elated: { ...CALM, smile: 1.25, open: 0.9, wide: 0.75, teeth: 0.35, cheek: 0.8, browUp: 1.35, lid: 1.25, lidLow: 0.15 },
  proud: { ...CALM, smile: 0.75, press: 0.3, cheek: 0.55, browUp: 0.4, lid: 0.8, lidLow: 0.4 },
  // set: brows down in the middle, mouth a line
  determined: { ...CALM, smile: -0.25, press: 0.9, browAngry: 0.95, lid: 0.86, lidLow: 0.35 },
  focused: { ...CALM, smile: 0, press: 0.15, browAngry: 0.4, lid: 0.92, lidLow: 0.3 },
  tense: { ...CALM, smile: -0.4, press: 0.85, browSad: 0.55, browAngry: 0.4, lid: 1.08, lidLow: 0.3 },
  // the brows' inner ends go up and together, the eyes stay wide
  worried: { ...CALM, smile: -0.45, press: 0.6, wide: -0.3, browSad: 1.35, browUp: 0.6, lid: 1.28 },
  // heavy: the lids half down, the corners pulled down, the brows sloping away
  sad: { ...CALM, smile: -1.2, browSad: 1.4, lid: 0.6, lidLow: 0.1, press: 0.15 },
  crying: { ...CALM, smile: -1, open: 0.16, wide: 0.3, browSad: 1.6, lid: 0.46, lidLow: 0.55, tear: 1 },
  disappointed: { ...CALM, smile: -0.95, press: 0.5, browSad: 0.8, browUp: 0.1, lid: 0.66, lidLow: 0.15 },
  angry: { ...CALM, smile: -0.7, open: 0.2, wide: 0.65, teeth: 1, browAngry: 1.5, lid: 0.8, lidLow: 0.5 },
  shout: { ...CALM, smile: -0.15, open: 1, wide: 0.55, teeth: 0.45, browAngry: 1.35, lid: 1, lidLow: 0.35 },
  shocked: { ...CALM, smile: -0.1, open: 0.95, wide: -0.35, browUp: 1.5, lid: 1.45 },
  // one side of the mouth, one brow
  smirk: { ...CALM, smile: 0.4, smirk: 0.95, cheek: 0.35, browUp: 0.3, browAsym: 0.85, lid: 0.8, lidLow: 0.35 },
  // he does not believe it: one brow up and one down, eyes to a slit, the mouth pulled to one side
  doubt: { ...CALM, smile: -0.35, smirk: -0.6, press: 0.55, browAngry: 0.45, browUp: 0.45, browAsym: 1, lid: 0.66, lidLow: 0.55 },
  "eyes-closed": { ...CALM, smile: 0, lid: 0 },
};

/** The faces that are on him now, blended, into `out` (0..1 each; what is left over is calm). */
export function blendFace(out: FaceNumbers, on: Iterable<[FaceName, number]>): FaceNumbers {
  for (const k of KEYS) out[k] = CALM[k];
  for (const [name, w] of Array.from(on)) if (w) for (const k of KEYS) out[k] += (FACE_NUMBERS[name][k] - CALM[k]) * w;
  out.lid = Math.max(0, out.lid); out.open = Math.min(1, Math.max(0, out.open)); out.lidLow = Math.min(1, out.lidLow);
  return out;
}

/** How a man stands with a feeling (cutscene/perform3d.ts bear-*, and the head off the one he looks at, radians). */
export interface Bearing {
  /** Chest up and shoulders back · folded in on himself · squared up and forward · drawn back, shoulders to his ears. */
  open?: number; low?: number; hard?: number; shy?: number;
  /** The head: turned towards the camera's side (+), up (+), tipped that way (+). His eyes stay on whoever he looks at … */
  turn?: number; up?: number; tip?: number;
  /** … unless they go somewhere: across (towards the camera's side) and up, −1 … 1. */
  eyes?: [number, number];
}
export const BEARING: Partial<Record<FaceName, Bearing>> = {
  smile: { open: 0.4, up: 0.03, tip: 0.1 },
  grin: { open: 0.55, up: 0.06, tip: 0.1 },
  laughing: { open: 0.9, up: 0.24, tip: 0.14 },
  elated: { open: 1.1, up: 0.14 },
  proud: { open: 1.1, up: 0.13 },
  determined: { hard: 0.6, up: -0.12 },
  focused: { hard: 0.25, up: -0.03, tip: 0.08 },
  tense: { shy: 0.5, up: -0.03 },
  worried: { shy: 0.8, up: -0.06, tip: 0.1, turn: 0.06 },
  sad: { low: 0.9, up: -0.36, tip: 0.12, eyes: [0.15, -0.75] },
  crying: { low: 1.1, up: -0.46, tip: 0.12, eyes: [0, -0.8] },
  disappointed: { low: 0.7, up: -0.2, turn: 0.24, tip: 0.08, eyes: [0.45, -0.55] },
  angry: { hard: 1.1, up: -0.1 },
  shout: { hard: 1.1, up: 0.05 },
  shocked: { shy: 1.1, up: 0.05 },
  smirk: { open: 0.35, up: 0.06, turn: 0.08, tip: -0.13 },
  doubt: { shy: 0.35, open: 0.3, up: 0.02, turn: 0.3, tip: -0.14 },
};
