/** The picture behind this world's levels: the whole playground from above the railings, looking at the school. */
import * as T from "three";
import type { Level } from "../../../../lib/toss/types";
import type { Shot } from "../../scene/stage";

type V = [number, number, number];
const HIGH: V = [0.6, 4.6, 12.6], DOWN: V = [-0.9, 0.9, -1.4];
export const MAP: Level = {
  id: "map-playground", name: "", set: "playground", cam: { at: HIGH, look: DOWN, fov: 60 }, ball: [1.2, 0, 3.4], reach: [1, 5], loft: [50, 45], spin: false, target: "hoop", par: 1,
  toys: [{ kind: "hoop", id: "hoop", at: [-0.35, 0, -2.2], yaw: 6, h: 2.2 }, { kind: "carousel", id: "carousel", at: [4.6, 0, -1.4], secs: 9 }, { kind: "seesaw", id: "seesaw", at: [2.2, 0, 1.4], yaw: 20, speed: 6 }, { kind: "hopper", id: "hopper", at: [-1.9, 0, 2.6] }],
  stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
export function mapShot(t: number, calm: boolean): Shot { const k = calm ? 0 : 1; return { at: new T.Vector3(HIGH[0] + Math.sin(t * 0.13) * 0.1 * k, HIGH[1] + Math.sin(t * 0.09) * 0.05 * k, HIGH[2]), look: new T.Vector3(...DOWN), fov: 60, sharp: [3, 30, 60] }; }
