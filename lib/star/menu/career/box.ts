import type { Stage } from "./look";

/** The part of the tall picture he is drawn in (0 to 1: left, top, right, bottom). With the ball up he needs the sky too. */
export const YOU_BOX: Record<Stage, [number, number, number, number]> = {
  new: [0, 0.1, 1, 1], non: [0, 0.1, 1, 1], lea: [0, 0.1, 1, 1], top: [0, 0.1, 1, 1], leg: [0, 0, 1, 1],
};

/** How far he stands from the middle of a phone's picture (a part of its width): with the ball up on his right, a little to
 *  the left, so the ball can sway and stay on the screen. */
export const YOU_ASIDE: Partial<Record<Stage, number>> = { leg: -0.055 };
