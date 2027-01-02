/** World 5, the Stadium, as the picture sees it. */
import * as T from "three";
import L from "../../../../lib/toss/sets/stadium.light.json";
import type { WorldArt } from "../art";
import { glass, type Look, surface } from "../../scene/materials";
import { bulb } from "../street/live";
import { STAD_GLSL } from "./light";
import { evening, Live } from "./live";
import { MAP } from "./shots";
import { boxes, crowd, ribbon, roof, screen } from "./surfaces";
import { STADIUM_VIEWS } from "./views";

const SHARED = ["brick_d", "brick_nr", "slab_d", "slab_nr", "ball_d", "ball_nr", "props_d", "props_nr", "wood_d", "wood_nr"], OWN = ["turf_d", "turf_nr", "words_d"];
const DRY: Record<string, Look> = {
  conc: { pic: "slab_d", bumps: "slab_nr", def: ["PAINT"], luma: 0.17, rich: 0.35, bump: 0.5, rough: 0.75, shine: 0.6 }, brick: { pic: "brick_d", bumps: "brick_nr", bump: 1.0, rough: 0.7, def: ["PAINT"], luma: 0.13 }, inside: { rough: 0.8, shine: 0.06 /* no sky in there to shine in the floor */ }, steel: { rough: 0.4, shine: 1.1 }, paint: { rough: 0.34, shine: 1.1 }, plain: { rough: 0.4 },
};
export const STADIUM_ART: WorldArt = {
  id: "stadium", far: 3200, thick: 0.0016,
  files: { set: "stadium/set.glb", shapes: ["toys.glb", "stadium/toys.glb"], pano: "stadium/pano.webp", sky: "stadium/sky.webp", pics: { ...Object.fromEntries(SHARED.map((n) => [n, "tex"])), ...Object.fromEntries(OWN.map((n) => [n, "stadium"])) } },
  light: L as unknown as WorldArt["light"], glsl: STAD_GLSL, haze: [0.52, 0.42, 0.36], sharp: /turf|slab|words/,
  uniforms: () => ({ uSkyT: { value: new T.Vector3(1, 1, 1) }, uLampK: { value: 0 }, uNight: { value: 0 }, uCrowd: { value: 0 }, uCheer: { value: 0 }, uTorch: { value: 0 }, uTifo: { value: 0 }, uHit: { value: 0 }, uScreen: { value: new T.Vector4() }, uWords: { value: null } }),
  still(kind, _zone, u, pics) {
    if (kind === "seat") return ["seat", () => crowd(u)]; if (kind === "roof") return ["roof", () => roof(u)]; if (kind === "box") return ["box", () => boxes(u)]; if (kind === "ribbon") return ["ribbon", () => ribbon(u, false)]; if (kind === "board") return ["board", () => ribbon(u, true)]; if (kind === "screen") return ["screen", () => screen(u)]; if (kind === "flood") return ["flood", () => bulb(u, 9, "LAMP")]; if (kind === "glow") return ["glow", () => bulb(u, 6)];
    const k = DRY[kind] ?? DRY.plain; return [kind, () => surface(u, pics, true, { ...k, def: [...(k.def ?? []), "SHEET", "LAMPS"] })];
  },
  looks: { paint: { rough: 0.3, shine: 1.2 }, plain: { rough: 0.36 }, cloth: { rough: 0.85, shine: 0.4 } },
  toy: (kind, u) => (kind === "pane" ? glass(u) : kind === "lit" ? bulb(u, 6) : null),
  dome: evening, views: STADIUM_VIEWS, extra: ({ kit, stage }) => new Live(kit, stage),
  icons: {
    swish: <><path d="M4.500 7.500h15" /><path d="M6 7.500 8.500 20M18 7.500 15.500 20M10 7.500l4 12.500M14 7.500 10 20M7 13h10" /><circle cx="12" cy="4" r="2.2" /></>,
    drum: <><ellipse cx="12" cy="9" rx="8" ry="3.4" /><path d="M4 9v7c0 1.9 3.6 3.4 8 3.4s8-1.5 8-3.4V9M4 12l4 7M20 12l-4 7M12 12.4v7" /></>,
    screen: <><path d="M3 5h18v11H3zM8 20h8M12 16v4" /><circle cx="12" cy="10.5" r="2.6" /></>,
    one: <><circle cx="12" cy="12" r="8.6" /><path d="M10 9l2.4-1.6V17M9.6 17h5.4" /></>,
    moving: <><path d="M3 4l7 7M21 4l-7 7M8 11h8v5H8z" /><circle cx="12" cy="18.5" r="1.8" /></>,
  },
  map: { level: MAP, trail: { way: [[0.02, 0, 50], [-10.48, 0, 42], [1.52, 0, 34], [12.77, 0, 26], [3.02, 0, 14], [-9.73, 0, 6], [-2.98, 0, -6], [10.52, 0, -13], [6.77, 0, -26], [-7.48, 0, -33], [-2.98, 0, -44], [0.02, 0, -51]], back: 24, up: 21, ahead: 17, ball: 12, wide: 0.95 } },
  bed: { file: "stadium/stadium", loop: [0.04, 24.04], gain: 0.6 },
  voice: {
    folder: "stadium", sets: { turf: 3, seat: 2, post: 2 }, ones: ["boom", "screen", "button"],
    on: { grass: ["turf", 0.9, 1], slab: ["seat", 0.6, 0.8], plastic: ["seat", 0.9, 1], seat: ["seat", 0.9, 1], brick: ["turf", 0.8, 1.25], metal: ["post", 0.8, 1], steel: ["post", 0.7, 0.86], glass: ["seat", 1, 0.72], button: ["button", 1, 1] },
    does: { boom: ["boom", 1], on: ["screen", 0.9], middle: ["boom", 0.6, 1.3] },
    loops: { spider: { loop: [0.04, 4.04], gain: 0.5 } },
  },
};
