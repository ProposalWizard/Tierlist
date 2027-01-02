/** The map's view of the Moon: from up over the pitch, the base below and the Earth above it. */
import type { Level } from "../../../../lib/toss/types";

type P3 = [number, number, number];
const HIGH: P3 = [11.4, 7.4, 23], DOWN: P3 = [11.9, 5.0, -14];
export const MAP: Level = {
  id: "moon-map", name: "", set: "moon", cam: { at: HIGH, look: DOWN, fov: 62 }, ball: [10, 0, 17.5], reach: [1, 5], loft: [50, 45],
  toys: [{ kind: "goal", id: "goal", at: [0.9, 0, -7.2], yaw: 0, w: 3, h: 2 }, { kind: "cup", id: "cup" }, { kind: "rover", id: "rover", from: [-13.6, 0, -8], to: [-8.8, 0, -8], secs: 16 }], target: "goal", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
