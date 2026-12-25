import { testCareerOn } from "../testCareerFlag";
import { simpleModeOn } from "./simpleMode";

/**
 * THE SWITCH: the living world is OFF in the real career (RUL-UI-002:
 * unfinished work lives on a test page, /star-life-dev). Harry flips this one
 * line when he says "push it into the game"; phase 2 then wires the moments
 * (after a match, arriving at training, an evening at home, driving) in
 * app/star-dev/page.tsx. Nothing in the real career reads the event book while
 * it is false; a save that already has a `life` block keeps it untouched.
 */
export const LIFE_IN_CAREER = false;

/** Does this career have the living world at all? Then Settings shows the Simple mode row (never a dead switch). */
export const livingWorldHere = (): boolean => LIFE_IN_CAREER || testCareerOn();

/** Wire the career's moments through this, not LIFE_IN_CAREER: it is also on in the admins' test career
 *  (lib/star/testCareerFlag.ts), never in a real one, and OFF for a player who chose Simple mode
 *  (simpleMode.ts). While it is off for that reason call arcs.ts simpleMoment(career, moment) instead of
 *  arcMoment, so his stories wait. Nothing in the career reads it yet (phase 2). */
export function lifeInCareer(): boolean {
  return livingWorldHere() && !simpleModeOn();
}
