/**
 * HAIR ON ANOTHER SCALP (docs/plans/ACCESSORY_FIT.md). Each hair file stores the scalp it was built on (its
 * extras.base: h3, m2, w1, w2, w3). scripts/fit3d/measure-bodies.mts compares every head's measured cage with every
 * scalp's, over the top of the head: how far the hair would float off (outMm) or the head come out through it
 * (inMm), after the crowns' height difference (lift). hair.ts refuses a pair past HAIR_MISMATCH_MM.
 * Only this small file is read at run time (hairMatch.json, a few KB), never the whole fit table.
 */
import HM from "./hairMatch.json";

export interface HairMatch { lift: number; inMm: number; outMm: number }
const TABLE = HM as unknown as Record<string, Record<string, HairMatch>>;

/** A hair scalp on a head file: null when either is not measured. */
export function hairMatchOf(headFile: string, scalp: string): HairMatch | null {
  return TABLE[headFile]?.[scalp] ?? null;
}
/** Past these the hair is refused: the head would come through it, or it would float off the head (mm). */
export const HAIR_MISMATCH_MM = { in: 15, out: 20 };
/** Does this hair scalp fit this head file? true when unknown (the head's own TOON_HAIR_BASE rule decides). */
export function hairFitsScalp(headFile: string, scalp: string | undefined): { ok: boolean; m: HairMatch | null } {
  const m = scalp ? hairMatchOf(headFile, scalp) : null;
  return { ok: !m || (m.inMm <= HAIR_MISMATCH_MM.in && m.outMm <= HAIR_MISMATCH_MM.out), m };
}
