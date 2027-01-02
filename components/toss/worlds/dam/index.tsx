/** World 6, the Dam, as the picture sees it. */
import * as T from "three";
import L from "../../../../lib/toss/sets/dam.light.json";
import type { WorldArt } from "../art";
import { glass, type Look, surface } from "../../scene/materials";
import { bulb } from "../street/live";
import { DAM_GLSL, LIGHT_UNIFORMS } from "./light";
import { Live, morning } from "./live";
import { MAP, mapShot } from "./shots";
import { cast, ground, windows } from "./surfaces";
import { DAM_VIEWS } from "./views";

const SHARED = ["slab_d", "slab_nr", "ball_d", "ball_nr", "props_d", "props_nr", "wood_d", "wood_nr", "lawn_d", "bark_d", "bark_nr"], OWN = ["rock_d", "rock_nr"];
const DRY: Record<string, Look> = {
  road: { pic: "slab_d", bumps: "slab_nr", def: ["PAINT", "SHEET"], luma: 0.17, rich: 0.3, bump: 0.5, rough: 0.8, shine: 0.5 }, wood: { pic: "wood_d", bumps: "wood_nr", def: ["PAINT"], luma: 0.16, bump: 1.1, rough: 0.72, shine: 0.7 }, inside: { rough: 0.7, shine: 0.1 }, steel: { rough: 0.42, shine: 1 }, paint: { rough: 0.4, shine: 0.9 }, plain: { rough: 0.4 },
};
export const DAM_ART: WorldArt = {
  id: "dam", far: 3200, thick: 0.0009,
  files: { set: "dam/set.glb", shapes: ["toys.glb", "dam/toys.glb"], pano: "dam/pano.webp", sky: "dam/sky.webp", pics: { ...Object.fromEntries(SHARED.map((n) => [n, "tex"])), ...Object.fromEntries(OWN.map((n) => [n, "dam"])) } },
  light: L as unknown as WorldArt["light"], glsl: DAM_GLSL, haze: [0.50, 0.60, 0.74], sharp: /rock|slab|lawn|wood/,
  uniforms: LIGHT_UNIFORMS,
  still(kind, zone, u, pics) {
    if (kind === "land") return ["land", () => ground(u, pics, false)]; if (kind === "stone") return ["stone", () => ground(u, pics, true)]; if (kind === "road") return ["road", () => cast(u, pics, "road")]; if (kind === "lit") return ["lit", () => windows(u)]; if (kind === "glow") return ["glow", () => bulb(u, 7, "LAMP")];
    if (kind === "cast") { const z = ["wall", "flume", "back"].includes(zone) ? zone : "rest"; return [`cast-${z}`, () => cast(u, pics, z)]; }
    const k = DRY[kind] ?? DRY.plain; return [kind, () => surface(u, pics, true, { ...k, def: [...(k.def ?? []), "LAMPS"] })];
  },
  looks: { paint: { rough: 0.34, shine: 1.1 }, plain: { rough: 0.38 }, cloth: { rough: 0.85, shine: 0.4 } },
  toy: (kind, u) => (kind === "pane" ? glass(u) : kind === "glow" ? bulb(u, 5) : kind === "room" ? bulb(u, 0.9) : null),
  dome: morning, views: DAM_VIEWS, extra: ({ kit, stage }) => new Live(kit, stage),
  icons: {
    skim: <><path d="M3 8c4-4 7 2 9 5M12 13c2-4 5-5 9-4M3 19c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0" /><circle cx="12" cy="14.6" r="1.3" /></>,
    skim2: <><path d="M2 8c3-3 4.500 1.500 6 5M8 13c1.500-4 4-4 6 0M14 13c1.500-3 4-4 8-3M3 19c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0" /></>,
    boing: <><path d="M12 13V3M8.500 6.500L12 3l3.500 3.500M3 16c6 3.500 12 3.500 18 0M4 20h16" /></>,
    chopper: <><path d="M3 5h15M10.500 5v3M5 12c0-2.500 2.500-4 5.500-4s5.500 1.500 5.500 4-2 3-5.500 3S5 14.500 5 12zM16 11l5-2M7 18.500h8" /></>,
    flume: <><path d="M4 3v6c0 4 3 5 7 6s8 2 8 6M10 3v5c0 2 2 3 5 4" /><circle cx="17" cy="16" r="1.600" /></>,
    hoop: <><path d="M5 3h14v8H5zM8 13h8M8.500 13l1.500 7h4l1.500-7M9.500 16.500h5" /><ellipse cx="12" cy="13" rx="4.500" ry="1.200" /></>,
  },
  map: { level: MAP, shot: mapShot, stops: [[0.2, 0.93], [0.5, 0.94], [0.8, 0.92], [0.72, 0.83], [0.42, 0.82], [0.18, 0.76], [0.45, 0.71], [0.74, 0.66]] },
  bed: { file: "dam/dam", loop: [0.04, 20.04], gain: 0.55 },
  voice: {
    folder: "dam", ones: ["plunge", "clank", "whump", "gates"],
    on: { steel: ["clank", 0.6, 1], metal: ["clank", 0.6, 1.15], canvas: ["whump", 1, 1], water: ["plunge", 0.6, 1.25] },
    does: { splash: ["plunge", 1], boing: ["whump", 0.9], gates: ["gates", 1], in: ["plunge", 0.7, 1.1] },
    loops: { chopper: { loop: [0.04, 2.04], gain: 0.5 } },
  },
};
