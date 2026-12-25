/** The first thing you see: the ball on the grass, the house in the last of the sun, the kitchen window open. */
import * as T from "three";
import type { Level } from "../../lib/toss/types";
import type { Shot } from "./scene/stage";

const AT = [0.62, 0.62, -1.3], LOOK = [1.35, 1.75, 6.5];
export const TITLE: Level = {
  id: "title", name: "", set: "garden", cam: { at: AT as [number, number, number], look: LOOK as [number, number, number], fov: 58 }, ball: [0.98, 0, 0.55], reach: [1, 5], loft: [50, 45], spin: false,
  toys: [], target: "window", par: 1, stars: [{ icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
};
/** Barely moving: a slow drift, like someone holding their breath. */
export function titleShot(t: number, calm: boolean): Shot { const k = calm ? 0 : 1, a = Math.sin(t * 0.16) * k, b = Math.sin(t * 0.11 + 1) * k; return { at: new T.Vector3(AT[0] + a * 0.16, AT[1] + b * 0.05, AT[2] + b * 0.12), look: new T.Vector3(LOOK[0] + a * 0.05, LOOK[1] + b * 0.03, LOOK[2]), fov: 58, sharp: [0.8, 12, 26] }; }
