/**
 * After the last shot on the Moon: a ring of light opens in the dust, you kick the ball through it, and you stand above
 * the clouds before the doors to the worlds. Neither is a level (no stars, no number): the game asks for them by name.
 */
import type { Way } from "./joins";
import { DOORS } from "./sets/hall.plan";
import type { Kick, Level, Star } from "./types";

const NO: Star = { icon: "in", say: "", need: [] };
/** Where you are when you are not on a level. */
export type Place = "gate" | "hall";
export const GATE: Level = {
  id: "gate", place: "gate", name: "", set: "moon", cam: { at: [4.2, 1.75, 14.6], look: [4.6, 2.5, -6], fov: 62 }, ball: [4.2, 0, 10.2], reach: [3, 16], loft: [26, 30],
  toys: [{ kind: "skygate", id: "gate", at: [4.5, 2.15, 1.2], r: 1.9, after: 1.1 }], target: "gate", par: 1, stars: [NO, NO, NO],
};
export const HALL: Level = {
  id: "hall", place: "hall", name: "", set: "hall", cam: { at: [0.5, 2.9, 10.6], look: [0.05, 4.15, -8], fov: 64 }, ball: [0, 0, 4.0], reach: [7, 88], loft: [24, 50],
  toys: DOORS.map((d, n) => ({ kind: "door" as const, id: d.id, n })), target: "w1", par: 1, stars: [NO, NO, NO], lasts: 6,
};
/** Out of the evening sky, past every door, on to the grass. */
export const IN: Way = { // down the rocks like steps, past every door, with the picture backing away in front of it
  from: [-2.9, 16.82, -27.4], hops: [{ to: [5.9, 10.42, -21.6], h: 2.4, secs: 1.25 }, { to: [-5.3, 5.42, -15.5], h: 2.6, secs: 1.25 }, { to: [0.1, 0.11, 1.3], h: 2.6, secs: 1.3 }, { to: [0, 0.11, 4.0], h: 0.5, secs: 0.6 }],
  eyes: [{ u: 0, at: [1.6, 20.6, -15.5], look: [-3.0, 19.6, -31], hold: 0.75, fov: 62 }, { u: 0.3, at: [0.4, 16.2, -6.5], look: [5.6, 13.0, -25], hold: 0.6, fov: 62 }, { u: 0.6, at: [0.8, 9.0, 3.2], look: [-4.6, 8.0, -19], hold: 0.55, fov: 62 }, { u: 0.84, at: [1.2, 4.4, 9.6], look: [0, 3.2, -7], hold: 0.5, fov: 62 }],
};
/** The kick that goes to each door, for a tap on its name (tools/toss/doors.mts finds them, tests/toss/portal.mts watches them). */
export const WAYS: Kick[] = [[0.28, 0.02], [0.48, -0.26], [0.66, 0.28], [0.84, -0.08]].map(([power, yaw]) => ({ power, yaw, sx: 0, sy: 0 }));
