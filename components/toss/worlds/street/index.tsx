/** World 3, the Street, as the picture sees it. */
import { BIG_VIEWS } from "../../scene/big";
import * as T from "three";
import L from "../../../../lib/toss/sets/street.light.json";
import type { WorldArt } from "../art";
import { glass, type Look, surface } from "../../scene/materials";
import { STREET_GLSL } from "./light";
import { bulb, dusk, Live, room } from "./live";
import { roadUniforms, wet } from "./road";
import { MAP } from "./shots";
import { STREET_VIEWS } from "./views";
import { DASH_VIEWS } from "../../dash/views";

const SHARED = ["brick_d", "brick_nr", "wood_d", "wood_nr", "slab_d", "slab_nr", "leaves_d", "ball_d", "ball_nr", "props_d", "props_nr"], OWN = ["tar_d", "tar_nr", "pave_d", "pave_nr", "slate_d", "slate_nr", "street_d", "street_nr", "lamps"];
const DAMP: Record<string, Look> = {
  brick: { pic: "brick_d", bumps: "brick_nr", bump: 1.15, rough: 0.8, rich: 0.62 }, render: { rough: 0.6 }, slab: { pic: "slab_d", bumps: "slab_nr", bump: 0.9, rough: 0.42, shine: 1.2 }, slate: { pic: "slate_d", bumps: "slate_nr", bump: 1, rough: 0.36, shine: 1.3 }, wood: { pic: "wood_d", bumps: "wood_nr", def: ["PAINT"], luma: 0.16, bump: 0.8, rough: 0.5 },
  street: { pic: "street_d", bumps: "street_nr", rough: 0.75 }, leaf: { pic: "leaves_d", def: ["THIN"], two: true }, plain: { rough: 0.34 }, far: { rough: 0.8, shine: 0.3 },
};
export const STREET_ART: WorldArt = {
  id: "street",
  files: { set: "street/set.glb", shapes: ["toys.glb", "street/toys.glb"], sheet: "street/sun.webp", ground: "street/ground.webp", pano: "street/pano.webp", sky: "street/sky.webp", pics: { ...Object.fromEntries(SHARED.map((n) => [n, "tex"])), ...Object.fromEntries(OWN.map((n) => [n, "street"])) } },
  light: L as unknown as WorldArt["light"], glsl: STREET_GLSL, haze: [0.42, 0.215, 0.16], sharp: /slab|brick|tar|pave/,
  uniforms: () => ({ uSkyT: { value: new T.Vector3(1, 1, 1) }, uLampK: { value: 0 }, uCas: { value: 0 }, uFront: { value: 0 }, uNight: { value: 0 }, uRain: { value: 0 }, uBed: { value: 0 }, uWoke: { value: 0 }, uLamps: { value: null }, ...roadUniforms() }),
  still(kind, _zone, u, pics) {
    if (kind === "glass") return ["glass", () => glass(u)]; if (kind === "tar" || kind === "pave") return [kind, () => wet(u, pics, kind)]; if (kind === "room") return ["room", () => room(u)];
    if (kind === "glow" || kind === "lantern") return [kind, () => bulb(u, kind === "glow" ? 7 : 5, "LAMP")]; if (kind === "lampshade") return [kind, () => bulb(u, 3.4, "BED")];
    const k = DAMP[kind] ?? DAMP.plain; return [kind, () => surface(u, pics, true, { ...k, def: [...(k.def ?? []), "LAMPS"] })];
  },
  looks: { paint: { rough: 0.17, shine: 1.7, rich: 0.86, def: ["DROPS"] }, plain: { rough: 0.36 }, canvas: { rough: 0.85, shine: 0.5, two: true, def: ["THIN"] }, street: DAMP.street, wood: DAMP.wood },
  toy: (kind, u) => (kind === "pane" ? glass(u) : kind === "glow" ? bulb(u, 1.6) : null),
  dome: dusk, views: { ...STREET_VIEWS, ...BIG_VIEWS, ...DASH_VIEWS }, extra: ({ kit, stage }) => new Live(kit, stage),
  icons: {
    alarm: <><path d="M4.5 13.5 6.2 9h11.6l1.7 4.5v4H4.5z" /><path d="M7.5 17.5v1.6M16.5 17.5v1.6M9 5.6 8 4M15 5.6 16 4M12 5V3" /></>,
    pipe: <><path d="M6 4h9l-2 4v8a3 3 0 0 1-3 3H6M8 8h5" /><circle cx="18" cy="5" r="1.6" /></>,
    awning: <><path d="M4 6h16l1 6H3z M8.5 6 8 12M15.5 6l.5 6" /><path d="M3 12a2.4 2.4 0 0 0 4.7 0 2.4 2.4 0 0 0 4.3 0 2.4 2.4 0 0 0 4.3 0 2.4 2.4 0 0 0 4.7 0" /></>,
    bus: <><path d="M4 5h16v11H4zM4 10.5h16M9.3 5v5.5M14.7 5v5.5" /><circle cx="8" cy="17.6" r="1.6" /><circle cx="16" cy="17.6" r="1.6" /></>,
    moving: <><path d="M7.5 6H20v10H7.5zM7.5 11H20M2.5 8h3M2.5 11h2.2M2.5 14h3" /><circle cx="10.6" cy="17.6" r="1.5" /><circle cx="16.8" cy="17.6" r="1.5" /></>,
    bedroom: <><path d="M5 4h14v16H5zM12 4v16M5 12h14" /><path d="M3 20h18" /></>,
    lamp: <><path d="M9 4h6l1.6 7H7.4zM12 11v9M9 20h6" /><path d="M4 7H2.6M21.4 7H20M5 3.4 4 2.6M19 3.4l1-.8" /></>,
    dish: <><path d="M5 5a10.5 10.5 0 0 0 14 14zM12 12l4.5-4.5M10 17l-2 4h6" /><circle cx="17" cy="7" r="1.3" /></>,
  },
  map: { level: MAP, trail: { way: [[1.8, 0, 12], [-2.0, 0, 10.2], [1.8, 0, 7.6], [-1.6, 0, 5.2], [1.4, 0, 3.0], [2.5, 0, 0], [0.5, 0, -2.6], [2.4, 0, -6.2], [-1.4, 0, -10.0], [1.9, 0, -12.6], [-2.0, 0, -15.0], [1.9, 0, -17.2], [-1.9, 0, -20.2], [0.6, 0, -23.4], [-0.8, 0, -25.4]], back: 4.6, up: 11, ahead: 2.1, fov: 52, above: true, light: 1.85, ball: 3.7, wide: 0.23 } },
  bed: { file: "street/street", loop: [0.04, 24.04], gain: 0.55 },
  voice: {
    folder: "street", sets: { wet: 3, panel: 2, roof: 2, canvas: 2, slate: 2, seat: 2 }, ones: ["alarm", "pipe", "spout", "gate", "van", "ladder", "lamp", "dish", "switch"],
    on: { tarmac: ["wet", 0.8, 1], pave: ["wet", 0.75, 1.1], slab: ["wet", 0.75, 1.14], canvas: ["canvas", 0.95, 1], roof: ["roof", 1, 1], panel: ["panel", 0.85, 1], deck: ["panel", 0.7, 0.8], seat: ["seat", 0.7, 1], slate: ["slate", 0.8, 1] },
    does: { alarm: ["alarm", 0.42], "pipe.in": ["pipe", 0.7], "pipe.out": ["spout", 0.7], "gate.open": ["gate", 0.7], "van.open": ["van", 0.85], "ladder.fall": ["ladder", 0.8], "lamp.on": ["lamp", 0.8], ring: ["dish", 0.9], light: ["switch", 0.8] },
    loops: { rain: { loop: [0.04, 8.04], gain: 0.5 }, bus: { loop: [0.04, 4.04], gain: 0.55 } },
  },
};
