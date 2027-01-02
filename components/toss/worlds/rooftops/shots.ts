/** The map's view of the Rooftops: up above the parapet, the towers either side of the sun, the whole town below. */
import type { Level } from "../../../../lib/toss/types";

type P3 = [number, number, number];
const HIGH: P3 = [0.4, 5.6, 13.6], DOWN: P3 = [0.1, 2.2, -6];
export const MAP: Level = {
  id: "rooftops-map", name: "", set: "rooftops", mood: { night: 0.22 }, cam: { at: HIGH, look: DOWN, fov: 62 }, ball: [0, 0, 24], reach: [1, 5], loft: [50, 45],
  toys: [{ kind: "hook", id: "hook", from: [-2.2, 3.4, -9], to: [-2.2, 3.4, -9], secs: 60 }], target: "hook", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
