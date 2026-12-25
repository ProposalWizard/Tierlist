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

/** Everything a drawn face can do (0 = calm, but `lid` 1 = open; over 1 is more than a real face can), and the skin's part
 *  of it: the flush, the lump in his throat, wet eyes (cutscene/presets/talkSkin.ts). */
export interface FaceNumbers extends FaceEmotion { blush: number; swallow: number; wet: number }

const CALM: FaceNumbers = { smile: 0.04, open: 0, wide: 0, teeth: 0, press: 0, cheek: 0, browUp: 0, browSad: 0, browAngry: 0, lid: 1, lidLow: 0, tear: 0, smirk: 0, browAsym: 0, blush: 0, swallow: 0, wet: 0, gape: 0 };
const KEYS = Object.keys(CALM) as (keyof FaceNumbers)[];

/** The small ones are small; the big ones go twice as far as a real face (Harry's lead, 25 Dec 2026). */
export const FACE_NUMBERS: Record<FaceName, FaceNumbers> = {
  // at rest, not sulking: the corners just up, the brows easy
  neutral: { ...CALM, smile: 0.42, browUp: 0.2, wide: 0.16 },
  talking: { ...CALM, smile: 0.14, browUp: 0.25 },
  // glad: the mouth's corners up, the lower lids up with the cheeks
  smile: { ...CALM, smile: 1.45, open: 0.16, teeth: 0.5, wide: 1, cheek: 1.1, browUp: 0.4, lid: 0.95, lidLow: 0.65 },
  grin: { ...CALM, smile: 1.6, open: 0.42, wide: 1, teeth: 0.6, cheek: 1.3, browUp: 0.6, lid: 0.9, lidLow: 0.85 },
  laughing: { ...CALM, smile: 1.6, open: 1, wide: 1, teeth: 0.4, cheek: 1.4, browUp: 1, lid: 0.3, lidLow: 1 },
  // good news: a laugh with the eyes and brows of a surprise
  elated: { ...CALM, smile: 1.5, open: 1, wide: 0.95, teeth: 0.4, cheek: 1, browUp: 1.9, lid: 1.35, lidLow: 0.2, wet: 0.4 },
  proud: { ...CALM, smile: 0.95, press: 0.35, cheek: 0.75, browUp: 0.5, lid: 0.76, lidLow: 0.5 },
  // set: brows down in the middle, mouth a line
  determined: { ...CALM, smile: -0.3, press: 1, browAngry: 1.25, lid: 0.84, lidLow: 0.45 },
  focused: { ...CALM, smile: 0, press: 0.2, browAngry: 0.45, lid: 0.9, lidLow: 0.3 },
  tense: { ...CALM, smile: -0.5, press: 1, browSad: 0.6, browAngry: 0.6, lid: 1.05, lidLow: 0.35 },
  // the brows' inner ends go up and together, the eyes stay wide
  worried: { ...CALM, smile: -0.55, press: 0.7, wide: -0.4, browSad: 1.9, browUp: 0.7, lid: 1.32 },
  // heavy: the lids half down, the corners pulled down, the brows sloping away
  sad: { ...CALM, smile: -1.6, browSad: 1.9, lid: 0.56, lidLow: 0.15, press: 0.2, wet: 0.5 },
  crying: { ...CALM, smile: -1.4, open: 0.2, wide: 0.4, browSad: 2.1, lid: 0.42, lidLow: 0.7, tear: 1, wet: 1, blush: 0.35 },
  disappointed: { ...CALM, smile: -1.2, press: 0.6, browSad: 1.1, browUp: 0.1, lid: 0.62, lidLow: 0.2 },
  // it has gone in: the brows up in the middle, the mouth come open and turned down, his eyes still on you
  hurt: { ...CALM, smile: -1.35, open: 0.24, wide: -0.35, browSad: 2.2, browUp: 0.35, lid: 0.98, lidLow: 0.4, wet: 1 },
  angry: { ...CALM, smile: -0.9, open: 0.26, wide: 0.9, teeth: 1, browAngry: 2, lid: 0.98, lidLow: 0.5, blush: 0.25 },
  shout: { ...CALM, smile: -0.3, open: 1, wide: 0.75, teeth: 0.5, browAngry: 1.9, lid: 1.05, lidLow: 0.4, blush: 0.3 },
  shocked: { ...CALM, smile: -0.1, open: 1, wide: -0.4, browUp: 2.1, lid: 1.5 },
  // one side of the mouth, one brow
  smirk: { ...CALM, smile: 0.5, smirk: 1.25, cheek: 0.45, browUp: 0.35, browAsym: 1, lid: 0.78, lidLow: 0.4 },
  // he does not believe it: one brow up and one down, eyes to a slit, the mouth pulled to one side
  doubt: { ...CALM, smile: -0.45, smirk: -0.85, press: 0.6, browAngry: 0.6, browUp: 0.6, browAsym: 1.25, lid: 0.62, lidLow: 0.6 },
  // caught out: the lips pressed flat over a smile that will not come, brows up in the middle, eyes on the floor, red to the ears
  embarrassed: { ...CALM, smile: -0.25, press: 1.3, browSad: 1.7, browUp: 0.8, lid: 0.6, lidLow: 0.5, blush: 1 },
  // a lie: a smile on one side only, nothing in his eyes, one brow up; the eyes slide off you, come back, and go again
  fibbing: { ...CALM, smile: 0.35, smirk: 1.5, wide: 0.5, press: 0.35, browUp: 1.1, browAsym: 0.8, lid: 1.28 },
  "eyes-closed": { ...CALM, smile: 0, lid: 0 },
};

/** How long each part of a face takes to follow (seconds): the eyes first, then the brows, the mouth, and the cheeks and the
 *  colour last. A face that arrives all at once is a mask being put on. */
export const FACE_PACE: FaceNumbers = { gape: 0.06, lid: 0.035, lidLow: 0.09, browUp: 0.05, browSad: 0.09, browAngry: 0.07, browAsym: 0.12, open: 0.06, press: 0.1, smile: 0.13, wide: 0.13, smirk: 0.16, cheek: 0.17, teeth: 0.08, tear: 0.6, blush: 0.8, wet: 0.5, swallow: 0.01 };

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
  /** The shoulder on the camera's side higher than the other (+) or lower: nobody stands square. */
  sway?: number;
  /** … unless they go somewhere: across (towards the camera's side) and up, −1 … 1. */
  eyes?: [number, number];
  /** They slide there and come back, again and again, instead of staying. */
  darts?: boolean;
}
export const BEARING: Partial<Record<FaceName, Bearing>> = {
  // calm is not square: a little weight on one side, his head a few degrees off
  neutral: { tip: 0.07, sway: -0.09, turn: 0.05 },
  talking: { tip: 0.05, sway: -0.06, up: -0.02 },
  // chin up, chest open, the head over to one side
  smile: { open: 0.65, up: 0.08, tip: 0.1, sway: 0.08 },
  grin: { open: 0.7, up: 0.09, tip: 0.09, sway: 0.1 },
  laughing: { open: 0.9, up: 0.26, tip: 0.1, sway: 0.12 },
  elated: { open: 1.4, up: 0.16, sway: 0.06 },
  proud: { open: 1.1, up: 0.13, tip: 0.05 },
  determined: { hard: 0.6, up: -0.14, sway: 0.06 },
  focused: { hard: 0.25, up: -0.04, tip: 0.09, sway: -0.06 },
  tense: { shy: 0.5, up: -0.04, tip: -0.05, sway: 0.08 },
  worried: { shy: 0.8, up: -0.07, tip: 0.12, turn: 0.06, sway: -0.08 },
  // it all hangs: chin on his chest, one shoulder gone
  sad: { low: 1.2, up: -0.44, tip: 0.15, sway: -0.16, eyes: [0.15, -0.8] },
  // drawn back from you, the head over, eyes still on you from under the brows
  hurt: { shy: 0.7, low: 0.55, up: -0.13, tip: 0.17, turn: 0.13, sway: -0.15 },
  // turned off you, chin down, eyes on the floor away from you, a shoulder up to hide behind
  embarrassed: { low: 0.5, shy: 0.9, up: -0.3, turn: 0.3, tip: 0.12, sway: 0.2, eyes: [0.7, -0.9] },
  // upright and still, chin a touch high, and his eyes gone over your shoulder
  fibbing: { shy: 0.35, open: 0.3, up: 0.1, turn: -0.12, tip: -0.12, sway: 0.1, eyes: [1, 0.1], darts: true },
  crying: { low: 1.1, up: -0.46, tip: 0.12, sway: -0.14, eyes: [0, -0.8] },
  disappointed: { low: 0.7, up: -0.22, turn: 0.26, tip: 0.09, sway: -0.13, eyes: [0.45, -0.6] },
  // squared up, chin down like a bull, looking out from under his brows
  angry: { hard: 1.6, up: -0.2, turn: -0.06, tip: -0.07, sway: 0.09 },
  shout: { hard: 1.2, up: 0.05, sway: 0.1 },
  shocked: { shy: 1.4, up: 0.08, sway: -0.06 },
  smirk: { open: 0.35, up: 0.07, turn: 0.1, tip: -0.15, sway: -0.12 },
  doubt: { shy: 0.35, open: 0.3, up: 0.02, turn: 0.3, tip: -0.17, sway: 0.13 },
};
