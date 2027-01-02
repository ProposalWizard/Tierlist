/** The map's view of the Dam: from over the lake behind it, the tower, the wall and the whole valley beyond. */
import * as T from "three";
import type { Level } from "../../../../lib/toss/types";
import type { Shot } from "../../scene/stage";

type P3 = [number, number, number];
const HIGH: P3 = [-22, 58, 66], DOWN: P3 = [3, -21, -58];
export const MAP: Level = {
  id: "dam-map", name: "", set: "dam", mood: { night: 0.18 }, cam: { at: HIGH, look: DOWN, fov: 60 }, ball: [0, -40, 60], reach: [1, 5], loft: [50, 45],
  toys: [{ kind: "bighoop", id: "hoop", at: [0, -61, -188], yaw: 0 }, { kind: "tank", id: "tank", at: [-50, -51, -82] }, { kind: "cradle", id: "gondola", from: [-19, -7, -35], to: [-9, -7, -35], secs: 14, swing: true, as: "gondola" }], target: "hoop", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
export function mapShot(t: number, calm: boolean): Shot { const k = calm ? 0 : 1; return { at: new T.Vector3(HIGH[0] + Math.sin(t * 0.09) * 2.4 * k, HIGH[1] + Math.sin(t * 0.07) * 0.7 * k, HIGH[2]), look: new T.Vector3(...DOWN), fov: 60, sharp: [0.01, 400, 1200] }; }
