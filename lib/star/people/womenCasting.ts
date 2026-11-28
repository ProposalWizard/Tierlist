/**
 * WHO IS CAST AS A WOMAN (job M). Pure: the one call the cut-scene casting and the story talks make, so the
 * hook in their files stays one line (docs/plans/story-world-shots/M-hooks.md).
 *
 *   womanForCast({ id, role, female?, lifeRole?, age? }, club?)   her look, or null for a man
 *
 * A person is a woman when she is flagged (`female: true`, e.g. a pool person written as a woman) or when her
 * story role is one (women.ts isWomanRole: mum, partner, sister, physio, reporter, the canteen, a young fan …).
 */
import { isWomanRole, womanLookFor, type WomanLookResult } from "./women";

export interface CastPerson {
  id: string;
  /** The cut-scene or story role. */
  role: string;
  /** The story role, when the cut-scene role is a broader one ("family", "physio" for every staff member). */
  lifeRole?: string;
  /** Flagged a woman whatever the role. */
  female?: boolean;
  age?: number;
}

export function isWoman(p: CastPerson): boolean {
  return !!p.female || isWomanRole(p.lifeRole ?? p.role);
}

export function womanForCast(p: CastPerson, club?: string): WomanLookResult | null {
  if (!isWoman(p)) return null;
  return womanLookFor(p.id, p.lifeRole ?? p.role, { age: p.age, club });
}
