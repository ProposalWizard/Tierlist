/** The secret world, the Moon, as the picture sees it. Built in code from lib/toss/sets/moon.plan.ts: no model file, no baked light. */
import type { WorldArt } from "../art";
import { MOON_GLSL, MOON_LIGHT, shadowUniforms } from "./light";
import { Live } from "./live";
import { MAP } from "./shots";
import { MOON_VIEWS } from "./views";

export const MOON_ART: WorldArt = {
  id: "moon", far: 1200,
  files: { set: "moon/set.glb", shapes: ["toys.glb"], pics: { ball_d: "tex", ball_nr: "tex", props_d: "tex", props_nr: "tex", wood_d: "tex", wood_nr: "tex" } },
  light: MOON_LIGHT, glsl: MOON_GLSL, haze: [0, 0, 0], uniforms: shadowUniforms,
  still: () => { throw new Error("the Moon has no model file"); }, views: MOON_VIEWS, extra: ({ kit, stage }) => new Live(kit, stage),
  icons: {
    crater: <><path d="M3 11c0-2.8 4-4.5 9-4.5s9 1.7 9 4.5-4 4.5-9 4.5-9-1.700-9-4.500z" /><path d="M7.500 10.500c.8 1.600 2.600 2.400 4.500 2.400s3.700-.8 4.500-2.400" /><path d="M12 13v6M9.500 17l2.500 2.500 2.500-2.500" /></>,
    sheet: <><path d="M3 15h18M5 15l-1 5M19 15l1 5M12 15v5" /><path d="M7 12 11 5l5 5M16 6v4h-4" /></>,
    hatch: <><path d="M3 20a9 9 0 0 1 18 0z" /><path d="M9 11.500V9h6v2.500M9 9 5.500 5.500" /><path d="M12 2v4M10.500 4.800 12 6.300l1.500-1.500" /></>,
    rover: <><path d="M3 14h18M14 14V8h6v6M6 14v-4h4v4M8 10V6" /><circle cx="6" cy="18" r="2" /><circle cx="12" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>,
    door: <><path d="M4 21V4h16v17M4 21h16" /><path d="M9 21V8h6v13" /><circle cx="17.700" cy="13" r=".8" /></>,
    satellite: <><path d="m9 12 3-3 3 3-3 3zM8.500 11.500 4 7l3-3 4.500 4.500M15.500 12.500 20 17l-3 3-4.500-4.500" /><path d="M4 16a4 4 0 0 0 4 4M4 19.500v.5" /></>,
    wing: <><path d="M9.500 9.500h5v5h-5z" strokeDasharray="2 1.500" /><path d="M1.500 8.500h6v7h-6zM16.500 8.500h6v7h-6zM4.500 8.500v7M19.500 8.500v7" /></>,
    box: <><path d="M8 8h8v8H8z" fill="currentColor" /><path d="M1.500 10h4v4h-4zM18.500 10h4v4h-4zM5.500 12H8M16 12h2.500M12 8V4.500" /></>,
    dish: <><path d="M3 9c0 5 4 8 9 8s9-3 9-8z" /><path d="M12 9V4M12 17v4M8 21h8" /></>,
    horn: <><path d="M12 3v3M9 6h6l-1.500 4h-3zM4 14c1.500 3.500 4.500 5 8 5s6.500-1.500 8-5M6 13l4.500-4M18 13l-4.500-4" /></>,
    rocket: <><path d="M12 2c3 2.500 4 6 4 9.500V17H8v-5.500C8 8 9 4.500 12 2zM8 12l-3.500 4V19L8 17M16 12l3.500 4V19L16 17M12 19v3" /><circle cx="12" cy="9.500" r="1.500" /></>,
  },
  map: { level: MAP, trail: { way: [[2.08, 0, 24], [-3.02, 0, 19], [2.93, 0, 14.5], [7.18, 0, 9.5], [1.66, 0, 5], [-2.17, 0, 0], [5.91, 0, -4.5], [7.18, 0, -9.5], [0.81, 0, -12.5], [2.93, 0, -17]], back: 10.5, up: 8.6, ahead: 7.5, ball: 5.2, wide: 0.4 } },
  bed: { file: "moon/moon", loop: [0.05, 24.05], gain: 0.5 },
  voice: {
    folder: "moon", loops: { motor: { loop: [0.05, 2.05], gain: 0.3 } }, ones: ["launch", "door"],
    // no air: you only feel a knock through the ground, so everything is low and soft
    on: { dust: ["grass", 0.5, 0.62], glaze: ["grass", 0.42, 0.8], metal: ["bin", 0.5, 0.7], panel: ["bin", 0.55, 0.55], steel: ["tube", 0.4, 0.55], plastic: ["bin", 0.6, 0.8], mat: ["boing", 0.6, 0.62], seat: ["bin", 0.4, 0.6], leaf: ["grass", 0.6, 0.55], net: ["net", 0.3, 0.7] },
    does: { launch: ["launch", 0.9], open: ["door", 0.8], ping: ["star2", 0.4, 0.8] },
  },
};
