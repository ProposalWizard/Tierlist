/**
 * THE SPEED A PAIR OF BOOTS GIVES (O50, 30 Dec 2026).
 *
 * Boots always carried a pace number that nothing read, so NS-Flash, sold as
 * the speed boot, gave no speed. It now counts where you really run in a
 * match: the run after your pass and the dribble (lib/star/legs.ts). It is
 * added to your pace, 100 at most, the way boot power is added to power.
 *
 * The speed boot gives its whole number; every other boot half of its own.
 * So NS-Flash is the quickest pair at every level (NS-Maestro's number is
 * nearly as big, and it already has the touch).
 */
import type { Boot } from "./types";
import { baseIdOf } from "./wearables";

export const OTHER_BOOTS_PACE_SHARE = 0.5;

/** Points of pace this pair adds while it has matches left. */
export function bootPace(boot: Pick<Boot, "id" | "baseId" | "pace" | "matches"> | null | undefined): number {
  if (!boot || !(boot.matches > 0) || !(boot.pace > 0)) return 0;
  return baseIdOf(boot) === "speed" ? boot.pace : Math.round(boot.pace * OTHER_BOOTS_PACE_SHARE);
}
