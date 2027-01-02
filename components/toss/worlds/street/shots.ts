/** The map's view of the Street: from up by the gutters, looking down the wet road at the last of the light. */
import type { Level } from "../../../../lib/toss/types";

type P3 = [number, number, number];
const HIGH: P3 = [1.1, 6.6, 13.2], DOWN: P3 = [-0.25, 1.1, -3];
export const MAP: Level = {
  id: "street-map", name: "", set: "street", mood: { rain: 0, night: 0.1, lamps: 1 }, cam: { at: HIGH, look: DOWN, fov: 58 }, ball: [0, 0, 24], reach: [1, 5], loft: [50, 45],
  toys: [{ kind: "awning", id: "awning" }, { kind: "bus", id: "bus", from: [-1.65, 0, -2], to: [-1.65, 0, -2.4], secs: 9, once: true }], target: "bus", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
