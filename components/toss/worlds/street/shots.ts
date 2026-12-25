/** The map's view of the Street: from up by the gutters, looking down the wet road at the last of the light. */
import * as T from "three";
import type { Level } from "../../../../lib/toss/types";
import type { Shot } from "../../scene/stage";

type P3 = [number, number, number];
const HIGH: P3 = [1.1, 6.6, 13.2], DOWN: P3 = [-0.25, 1.1, -3];
export const MAP: Level = {
  id: "street-map", name: "", set: "street", mood: { rain: 0, night: 0.4 }, cam: { at: HIGH, look: DOWN, fov: 58 }, ball: [0.6, 0, 7.2], reach: [1, 5], loft: [50, 45], spin: false,
  toys: [{ kind: "awning", id: "awning" }, { kind: "bus", id: "bus", from: [-1.65, 0, -2], to: [-1.65, 0, -2.4], secs: 9, once: true }], target: "bus", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
export function mapShot(t: number, calm: boolean): Shot { const k = calm ? 0 : 1; return { at: new T.Vector3(HIGH[0] + Math.sin(t * 0.12) * 0.12 * k, HIGH[1] + Math.sin(t * 0.09) * 0.04 * k, HIGH[2]), look: new T.Vector3(...DOWN), fov: 58, sharp: [2, 30, 60] }; }
