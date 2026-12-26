/**
 * HAND POSES for cut scenes — every finger bone of the one body
 * (lib/star/people3d.ts: 15 bones a hand), named and blendable.
 *
 * Each pose is degrees per joint, root joint first ([knuckle, middle, tip]),
 * plus `thumbSwing` (the thumb across the palm towards the fingers).
 * Worked out from close-up stills on /star-people-dev, not guessed. The thumbs again on 25 Dec 2026, when they
 * first carried weight (scripts/people3d/toon-hands.mjs): on Style A's one hand, each checked against the fingers.
 *
 * `grip` says where a held thing sits in the hand:
 *   "palm"  the middle of the palm (a cup, a ball, a shirt's shoulder, his hand)
 *   "pinch" between the thumb and index pads (a pen, a card, a scarf's edge)
 */
import { fingersDeg, type FingerPose } from "../people3d";

type J = [number, number, number];
interface HandDef { thumb: J; index: J; middle: J; ring: J; little: J; thumbSwing: number; grip: "palm" | "pinch" }

const DEFS = {
  /** Hanging at his side or resting on a desk: a loose curl. */
  relaxed: { thumb: [8, 15, 11], index: [17, 25, 15], middle: [21, 29, 17], ring: [24, 32, 19], little: [27, 34, 21], thumbSwing: 15, grip: "palm" },
  /** Open, fingers together, a little life in them. */
  open: { thumb: [0, 0, 0], index: [4, 6, 4], middle: [5, 7, 5], ring: [7, 9, 6], little: [9, 11, 8], thumbSwing: -12, grip: "palm" },
  /** Flat (on paper, on a table, a pat on the back). */
  flat: { thumb: [0, 5, 5], index: [3, 5, 3], middle: [3, 5, 3], ring: [4, 6, 4], little: [5, 7, 5], thumbSwing: 0, grip: "palm" },
  /** A wave: open and spread, thumb out. */
  wave: { thumb: [-6, -4, 0], index: [0, 2, 2], middle: [0, 2, 2], ring: [2, 4, 3], little: [4, 6, 4], thumbSwing: -24, grip: "palm" },
  /** A closed fist, thumb over the middle fingers. */
  fist: { thumb: [16, 64, 8], index: [82, 98, 62], middle: [86, 100, 62], ring: [88, 100, 60], little: [90, 98, 58], thumbSwing: 36, grip: "palm" },
  /** Pointing with the index finger. */
  point: { thumb: [16, 60, 12], index: [2, 3, 2], middle: [86, 100, 62], ring: [88, 100, 60], little: [90, 98, 58], thumbSwing: 30, grip: "palm" },
  /** Thumbs up: a fist, thumb straight. */
  thumbsUp: { thumb: [-34, -6, -10], index: [84, 98, 62], middle: [88, 100, 62], ring: [90, 100, 60], little: [92, 98, 58], thumbSwing: -6, grip: "palm" },
  /** Holding a pen to write (tripod): index and thumb pinch, the others tuck under. */
  pen: { thumb: [28, 8, 2], index: [35, 45, 20], middle: [45, 58, 30], ring: [65, 80, 45], little: [72, 85, 50], thumbSwing: 32, grip: "pinch" },
  /** Round a mug, a can, a bottle (6 to 8 cm across). A thing whose size is known is closed on by touch: people/grip.ts. */
  cup: { thumb: [20, 5, 32], index: [30, 10, 30], middle: [37, 16, 31], ring: [36, 15, 28], little: [30, 9, 25], thumbSwing: 72, grip: "palm" },
  /** A microphone or a rail (tighter than a cup). */
  mic: { thumb: [37, -6, 17], index: [20, 32, 62], middle: [26, 63, 43], ring: [24, 60, 40], little: [18, 30, 54], thumbSwing: 23, grip: "palm" },
  /** A phone held to look at (fingers behind it, thumb on the front). */
  phone: { thumb: [3, 34, 6], index: [16, 8, 4], middle: [17, 9, 4], ring: [17, 9, 4], little: [18, 10, 5], thumbSwing: 8, grip: "palm" },
  /** The handshake: fingers round the other man's hand, thumb over his. */
  shake: { thumb: [0, 12, 15], index: [25, 55, 35], middle: [28, 58, 38], ring: [30, 60, 40], little: [32, 62, 42], thumbSwing: 15, grip: "palm" },
  /** Pinching cloth (a shirt's shoulder seam, a scarf): thumb on the front, fingers behind. */
  pinch: { thumb: [18, 18, 4], index: [42, 46, 20], middle: [54, 62, 34], ring: [64, 74, 40], little: [68, 80, 44], thumbSwing: 30, grip: "pinch" },
  /** Clapping: flat, a little cupped. */
  applause: { thumb: [0, 6, 6], index: [8, 12, 8], middle: [9, 13, 9], ring: [10, 14, 10], little: [12, 16, 10], thumbSwing: 6, grip: "palm" },
  /** Both hands on a ball: spread and curved. */
  ball: { thumb: [0, 8, 8], index: [18, 22, 14], middle: [20, 24, 15], ring: [22, 26, 16], little: [24, 28, 16], thumbSwing: -8, grip: "palm" },
  /** A fist pumped (tighter, thumb in front). */
  pump: { thumb: [20, 66, 14], index: [88, 104, 66], middle: [92, 104, 66], ring: [94, 104, 64], little: [96, 102, 62], thumbSwing: 38, grip: "palm" },
} satisfies Record<string, HandDef>;

export type HandPoseName = keyof typeof DEFS;
export const HAND_POSE_NAMES = Object.keys(DEFS) as HandPoseName[];

/** A named pose as finger bends (radians). */
export function handPose(name: HandPoseName): FingerPose {
  const d = DEFS[name];
  return fingersDeg({ thumb: d.thumb, index: d.index, middle: d.middle, ring: d.ring, little: d.little, thumbSwing: d.thumbSwing });
}

/** Where a held thing sits in this pose's hand. */
export function gripKind(name: HandPoseName): "palm" | "pinch" { return DEFS[name].grip; }
