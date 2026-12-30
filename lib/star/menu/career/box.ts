import type { Stage } from "./look";

/** The part of the tall picture he is drawn in (0 to 1: left, top, right, bottom). With the ball up he needs the sky too. */
export const YOU_BOX: Record<Stage, [number, number, number, number]> = {
  new: [0, 0.1, 1, 1], non: [0, 0.1, 1, 1], lea: [0, 0.1, 1, 1], top: [0, 0.1, 1, 1], leg: [-0.055, 0, 0.945, 1], // a little to the left: the ball on his right sways, and stays on a phone
};
