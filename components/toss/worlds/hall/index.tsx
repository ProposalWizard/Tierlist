/** Above the clouds: the doors to the worlds (lib/toss/portal.ts). Built in code from lib/toss/sets/hall.plan.ts. */
import { HALL } from "../../../../lib/toss/portal";
import type { WorldArt } from "../art";
import { HALL_GLSL, HALL_LIGHT, hallUniforms } from "./light";
import { Live } from "./live";
import { HALL_VIEWS, LIVES } from "./views";

export const HALL_ART: WorldArt = {
  id: "hall", far: 900, thick: 0.006,
  files: { set: "moon/set.glb", shapes: ["toys.glb"], pics: { rock_d: "dam", rock_nr: "dam", garden: "hall", ...Object.fromEntries(["ball_d", "ball_nr", "props_d", "props_nr", "wood_d", "wood_nr", "lawn_d", "slab_d"].map((n) => [n, "tex"])) } },
  light: HALL_LIGHT, glsl: HALL_GLSL, haze: [1.5, 0.95, 0.85], uniforms: hallUniforms,
  still: () => { throw new Error("this place has no model file"); }, views: HALL_VIEWS, extra: ({ kit, stage }) => { const l = new Live(kit, stage); LIVES.set(kit, l); return l; },
  map: { level: HALL, trail: { way: [[0, 0, 4], [0, 0, 0]], back: 8, up: 4, ahead: 6, ball: 1, wide: 0.5 } },
  bed: { file: "evening", loop: [0.04, 24.04], gain: 0.36 },
  voice: { folder: "moon", loops: {}, ones: ["door"], on: {}, does: { soon: ["star2", 0.5, 0.6] } },
};
