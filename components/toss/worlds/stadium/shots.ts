/** The map's view of the Stadium: from under the roof behind one goal, the whole bowl with the lights coming on. */
import * as T from "three";
import type { Level } from "../../../../lib/toss/types";
import type { Shot } from "../../scene/stage";

type P3 = [number, number, number];
const HIGH: P3 = [0, 34, 60], DOWN: P3 = [0, 3, -13];
export const MAP: Level = {
  id: "stadium-map", name: "", set: "stadium", mood: { crowd: 0.96, night: 0.55 }, cam: { at: HIGH, look: DOWN, fov: 58 }, ball: [0, -5, 24], reach: [1, 5], loft: [50, 45],
  toys: [{ kind: "net", id: "goal", at: [0, 0, -52.5], yaw: 0 }, { kind: "net", id: "far", at: [0, 0, 52.5], yaw: 180 }], target: "goal", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
export function mapShot(t: number, calm: boolean): Shot { const k = calm ? 0 : 1; return { at: new T.Vector3(HIGH[0] + Math.sin(t * 0.09) * 1.6 * k, HIGH[1] + Math.sin(t * 0.07) * 0.5 * k, HIGH[2]), look: new T.Vector3(...DOWN), fov: 58, sharp: [0.01, 300, 900] }; }
