/** The map of the Dam: up the valley, over and back across the river, with the great wall coming nearer all the way. */
import type { Level } from "../../../../lib/toss/types";
import { land, water } from "../../../../lib/toss/sets/damland";

type P3 = [number, number, number];
const HIGH: P3 = [0, -50, -190], DOWN: P3 = [0, -50, -40];
/** Over the grass and over the water, wherever that is. */
export const MAP: Level = {
  id: "dam-map", name: "", set: "dam", mood: { night: 0.18 }, cam: { at: HIGH, look: DOWN, fov: 60 }, ball: [0, -40, 60], reach: [1, 5], loft: [50, 45],
  toys: [{ kind: "tank", id: "tank", at: [-50, -51, -82] }, { kind: "duck", id: "duck", at: [0, -82, -58], round: 9, secs: 40 }], target: "tank", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
