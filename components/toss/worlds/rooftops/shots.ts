/** The map's view of the Rooftops: up above the parapet, the towers either side of the sun, the whole town below. */
import * as T from "three";
import type { Level } from "../../../../lib/toss/types";
import type { Shot } from "../../scene/stage";

type P3 = [number, number, number];
const HIGH: P3 = [0.4, 5.6, 13.6], DOWN: P3 = [0.1, 2.2, -6];
export const MAP: Level = {
  id: "rooftops-map", name: "", set: "rooftops", mood: { night: 0.22 }, cam: { at: HIGH, look: DOWN, fov: 62 }, ball: [0, 0, 24], reach: [1, 5], loft: [50, 45], spin: false,
  toys: [{ kind: "hook", id: "hook", from: [-2.2, 3.4, -9], to: [-2.2, 3.4, -9], secs: 60 }], target: "hook", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
export function mapShot(t: number, calm: boolean): Shot { const k = calm ? 0 : 1; return { at: new T.Vector3(HIGH[0] + Math.sin(t * 0.11) * 0.16 * k, HIGH[1] + Math.sin(t * 0.08) * 0.06 * k, HIGH[2]), look: new T.Vector3(...DOWN), fov: 62, sharp: [2, 60, 120] }; }
