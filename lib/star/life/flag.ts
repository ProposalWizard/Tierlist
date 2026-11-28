import { testCareerOn } from "../testCareerFlag";

/**
 * THE SWITCH: the living world is OFF in the real career (RUL-UI-002:
 * unfinished work lives on a test page, /star-life-dev). Harry flips this one
 * line when he says "push it into the game"; phase 2 then wires the moments
 * (after a match, arriving at training, an evening at home, driving) in
 * app/star-dev/page.tsx. Nothing in the real career reads the event book while
 * it is false; a save that already has a `life` block keeps it untouched.
 */
export const LIFE_IN_CAREER = false;

/** Wire the career's moments through this, not LIFE_IN_CAREER: it is also on in the admins' test career
 *  (lib/star/testCareerFlag.ts), never in a real one. Nothing in the career reads it yet (phase 2). */
export function lifeInCareer(): boolean {
  return LIFE_IN_CAREER || testCareerOn();
}
