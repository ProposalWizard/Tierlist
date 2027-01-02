/** The first thing you see: the ball on the grass, the house in the last of the sun, the kitchen window open. */
import * as T from "three";
import type { Level } from "../../../../lib/toss/types";
import type { Shot } from "../../scene/stage";

const AT = [0.62, 0.62, -1.3], LOOK = [1.35, 1.62, 6.5];
export const TITLE: Level = {
  id: "title", name: "", set: "garden", cam: { at: AT as [number, number, number], look: LOOK as [number, number, number], fov: 58 }, ball: [0.92, 0, 2.75], reach: [1, 5], loft: [50, 45],
  toys: [], target: "window", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
/** The map: the whole garden from over the patio, looking down the lawn. The way through it is drawn on top. */
const HIGH = [0.5, 3.5, 6.1], DOWN = [-0.1, 0.2, -2.0];
export const MAP: Level = {
  ...TITLE, id: "map", cam: { at: HIGH as [number, number, number], look: DOWN as [number, number, number], fov: 66 }, ball: [2.6, 0, -1],
  toys: [{ kind: "tyre", id: "tyre", at: [0.66, 3.04, -3.28], rope: 1.5, yaw: 0 }],
};
const HIGH_W = [0.4, 3.5, 6.1], DOWN_W = [-0.05, 0.45, -2.6];
export function mapShot(t: number, calm: boolean, wide = false): Shot { const k = calm ? 0 : 1, H = wide ? HIGH_W : HIGH, D = wide ? DOWN_W : DOWN; return { at: new T.Vector3(H[0] + Math.sin(t * 0.13) * 0.06 * k, H[1] + Math.sin(t * 0.09) * 0.03 * k, H[2]), look: new T.Vector3(D[0], D[1], D[2]), fov: wide ? 64 : 66, sharp: [0.01, 60, 160] }; }

/** Barely moving: a slow drift, like someone holding their breath. */
export function titleShot(t: number, calm: boolean): Shot { const k = calm ? 0 : 1, a = Math.sin(t * 0.16) * k, b = Math.sin(t * 0.11 + 1) * k; return { at: new T.Vector3(AT[0] + a * 0.16, AT[1] + b * 0.05, AT[2] + b * 0.12), look: new T.Vector3(LOOK[0] + a * 0.05, LOOK[1] + b * 0.03, LOOK[2]), fov: 58, sharp: [0.01, 30, 110] }; }
