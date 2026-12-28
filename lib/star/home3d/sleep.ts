/**
 * SLEEPING IN YOUR HOUSE (Harry, 20 Nov 2026: "sleeping in the house should actually pass time").
 *
 * A night passes the house's clock to the next morning (life/clock.ts `sleepClock`) and nothing else.
 * It used to be the week's Rest, +10 energy once per gap between matches. Harry, 24 Dec 2026: "rest
 * should be automatic - let's not confuse players". So the energy now comes back by itself for every
 * rest day (energy.ts REST_DAY_ENERGY), and nobody has to walk to a bed for it.
 *
 * The 3D side (the fade, night to morning through the windows, team-mates starting their day) is
 * lib/star/home3d/scene.ts and lib/star/world3d/houseLife.ts. Pure: no three.js.
 */
import type { CareerState } from "../types";
import { nextFixtureFor } from "../competitions";

/** "Next: Chelsea (home)", or nothing when there is no match to come. */
function nextLine(c: CareerState): string {
  try {
    const f = nextFixtureFor(c);
    return f ? ` Next: ${f.opponent} (${f.home ? "home" : "away"}).` : "";
  } catch { return ""; }
}

/** The card's words after a night in your bed. The career does not change. */
export function sleepText(c: CareerState): string {
  return `A good night.${nextLine(c)}`;
}
