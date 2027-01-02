/** World 4, the Rooftops, as the picture sees it. */
import * as T from "three";
import L from "../../../../lib/toss/sets/rooftops.light.json";
import type { WorldArt } from "../art";
import { type Look, surface } from "../../scene/materials";
import { bulb } from "../street/live";
import { roadUniforms } from "../street/road";
import { ROOF_GLSL } from "./light";
import { Live, sunset } from "./live";
import { felt } from "./roof";
import { MAP } from "./shots";
import { ROOF_VIEWS } from "./views";

const SHARED = ["brick_d", "brick_nr", "wood_d", "wood_nr", "slab_d", "slab_nr", "ball_d", "ball_nr", "props_d", "props_nr"], OWN = ["roof_d", "roof_nr"];
const DRY: Record<string, Look> = {
  brick: { pic: "brick_d", bumps: "brick_nr", bump: 1.15, rough: 0.85, rich: 0.8, def: ["SHEET"] }, slab: { pic: "slab_d", bumps: "slab_nr", bump: 0.9, rough: 0.5, shine: 1.1, def: ["SHEET"] }, wood: { pic: "wood_d", bumps: "wood_nr", def: ["PAINT"], luma: 0.16, bump: 0.8, rough: 0.6 },
  clay: { rough: 0.6 }, cloth: { rough: 0.9, shine: 0.3 }, court: { rough: 0.5, def: ["SHEET"] }, inside: { rough: 0.8, shine: 0.2 }, far: { rough: 0.85, shine: 0.3 }, iron: { rough: 0.5 }, plain: { rough: 0.38 },
};
export const ROOFTOPS_ART: WorldArt = {
  id: "rooftops", far: 3200,
  files: { set: "rooftops/set.glb", shapes: ["toys.glb", "street/toys.glb", "rooftops/toys.glb"], pano: "rooftops/pano.webp", sky: "rooftops/sky.webp", pics: { ...Object.fromEntries(SHARED.map((n) => [n, "tex"])), ...Object.fromEntries(OWN.map((n) => [n, "rooftops"])) } },
  light: L as unknown as WorldArt["light"], glsl: ROOF_GLSL, haze: [0.62, 0.26, 0.18], sharp: /slab|brick|roof/,
  uniforms: () => ({ uSkyT: { value: new T.Vector3(1, 1, 1) }, uLampK: { value: 0 }, uFront: { value: 0 }, uNight: { value: 0 }, uSign: { value: 0 }, uCity: { value: 1 }, uBed: { value: 0 }, uWoke: { value: 0 }, uWarm: { value: 0 }, uMirY: { value: 0 }, uHook: { value: new T.Vector4() }, uAim: { value: new T.Vector4() }, ...roadUniforms() }),
  still(kind, zone, u, pics) {
    if (kind === "roof") return ["roof", () => felt(u, pics)]; if (kind === "sign") return ["sign", () => bulb(u, 13, "LAMP")]; if (kind === "flood") return ["flood", () => bulb(u, 16, "LAMP")]; if (kind === "glow") return [`glow-${zone === "bed" ? "bed" : "b"}`, () => bulb(u, zone === "bed" ? 4 : 7, zone === "bed" ? "BED" : "LAMP")];
    const k = DRY[kind] ?? DRY.plain; return [kind, () => surface(u, pics, true, { ...k, def: [...(k.def ?? []), "LAMPS"] })];
  },
  looks: { paint: { rough: 0.3, shine: 1.3, rich: 0.9 }, plain: { rough: 0.36 }, canvas: { rough: 0.85, shine: 0.5, two: true, def: ["THIN"] }, wood: DRY.wood, straw: { rough: 0.95, shine: 0.2 } },
  toy: (kind, u) => (kind === "glow" ? bulb(u, 2.4) : kind === "lit" ? bulb(u, 1.5) : null),
  dome: sunset, views: ROOF_VIEWS, extra: ({ kit, stage }) => new Live(kit, stage),
  icons: {
    vent: <><path d="M4 17h16v3H4zM7 20v1M17 20v1" /><path d="M8 13c-1.6-2 1.6-3.4 0-5.6M12 13c-1.6-2.4 1.6-4.4 0-7.4M16 13c-1.6-2 1.6-3.4 0-5.6" /></>,
    smash: <><path d="M4 5h16v14H4z" /><path d="m12 12-3-7M12 12l5-7M12 12l8 2M12 12l-1 7M12 12l-8 1.6" /></>,
    power: <><path d="M12 3.5v8" /><path d="M7 6.6a8 8 0 1 0 10 0" /></>,
    moving: <><path d="M4 5h15M15 5v5M15 10l-3 3h6zM12 13v5h6v-5" /><path d="M3 11h4M3 15h5" /></>,
  },
  map: { level: MAP, trail: { way: [[-0.6, 0, 8.6], [-2.8, 0, 7.6], [0.4, 0, 6.0], [3.8, 0, 4.2], [0.6, 0, 3.0], [-2.6, 0, 2.2], [-3.3, 0, 0.9], [-3.1, 2.6, -1.6], [-1.6, 0, -4.6], [2.6, 0, -5.4], [3.4, 0, -7.8], [0.6, 0, -9.2], [1.6, 0, -11.6], [-2.8, 0, -12.2], [-1.0, 0, -13.8]], back: 5.6, up: 13, ahead: 2.6, fov: 54, above: true, light: 1.4, ball: 4.2, wide: 0.26 } },
  bed: { file: "rooftops/rooftops", loop: [0.04, 24.04], gain: 0.55 },
  voice: {
    folder: "rooftops", sets: { felt: 3, tray: 2, straw: 2 }, ones: ["smash", "light", "blow", "power", "button"],
    on: { felt: ["felt", 0.9, 1], slab: ["felt", 0.85, 1.12], slate: ["felt", 0.8, 1.2], seat: ["tray", 0.95, 1], wood: ["tray", 0.8, 1.1], leaf: ["straw", 1, 1], mat: ["straw", 1, 0.8], button: ["button", 1, 1] },
    does: { smash: ["smash", 1], light: ["light", 0.8], blow: ["blow", 0.9], "power.on": ["power", 1] },
    loops: { crane: { loop: [0.04, 4.04], gain: 0.5 }, train: { loop: [0.04, 3.64], gain: 0.7 } },
  },
};
