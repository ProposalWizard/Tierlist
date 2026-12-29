/** Each head's own ear and chin, for its beard and its hair (beardShell.ts, hairGrow.ts, faceClean.ts). Pure. */
import type { ToonHead } from "./bodies";
import { NEW_HEADS } from "./newHeads";

/**
 * Each head's own measures (rest pose, metres): `ear` the front of his ear at the lobe, where a beard stops, and
 * `chin` the real underside of the chin (faceLandmarks.ts chinY is the painted chin's line: 5 cm too high on the
 * three suit heads). Measured on the files, 25 Dec 2026.
 */
export const BEARD_FIT: Partial<Record<ToonHead, { ear: number; chin: number }>> = {
  h1: { ear: 0.05, chin: 1.5047 }, h2: { ear: 0.048, chin: 1.5233 }, h3: { ear: 0.044, chin: 1.5209 }, h4: { ear: 0.058, chin: 1.5143 },
  h5: { ear: 0.05, chin: 1.5247 }, h6: { ear: 0.06, chin: 1.5321 }, h7: { ear: 0.044, chin: 1.5189 }, h8: { ear: 0.044, chin: 1.5209 },
  h9: { ear: 0.044, chin: 1.5256 }, m1: { ear: 0.046, chin: 1.464 }, m2: { ear: 0.06, chin: 1.4987 }, m3: { ear: 0.06, chin: 1.498 },
  ...Object.fromEntries(Object.entries(NEW_HEADS).map(([h, d]) => [h, d.fit])),
};
