/** World 1, the Back Garden, as the picture sees it. */
import { QUICK } from "../../scene/glsl";
import L from "../../../../lib/toss/sets/garden.light.json";
import type { WorldArt } from "../art";
import { BIG_VIEWS } from "../../scene/big";
import { glass, glow, LOOKS, surface } from "../../scene/materials";
import { Grass } from "./grass";
import { GARDEN_GLSL } from "./light";
import { MAP } from "./shots";
import { evening, Yards } from "./yards";

const PICS = ["brick_d", "brick_nr", "wood_d", "wood_nr", "slab_d", "slab_nr", "lawn_d", "soil_d", "soil_nr", "felt_d", "felt_nr", "bark_d", "bark_nr", "props_d", "props_nr", "leaves_d", "ball_d", "ball_nr", "wash_d"];
export const GARDEN_ART: WorldArt = {
  id: "garden",
  files: { set: "garden/set.glb", shapes: ["toys.glb"], sheet: "garden/sun.webp", ground: "garden/ground.webp", pano: "garden/pano.webp", pics: Object.fromEntries(PICS.map((n) => [n, "tex"])) },
  light: L as unknown as WorldArt["light"], glsl: GARDEN_GLSL, haze: [1.0, 0.70, 0.42], thick: 0.0042, sharp: /slab|brick|wood/,
  still(kind, zone, u, pics) {
    if (kind === "glass") return ["glass", () => glass(u)]; if (kind === "glow") return ["glow", () => glow(u)];
    const near = kind === "wood" && zone === "e", far = zone === "b", k = LOOKS[kind] ?? LOOKS.plain;
    return [`${kind}${near}${far}`, () => surface(u, pics, true, near ? { ...k, def: [...(k.def ?? []), "SHEET"] } : far ? { ...k, def: [] } : k)];
  },
  views: BIG_VIEWS,
  dome: (u) => evening({ u, own: (_n, make) => make() }),
  extra({ kit }) {
    const g = new Grass(kit.u), y = new Yards(kit); g.group.add(y.group);
    return { group: g.group, materials: g.material, level: (_l, stands) => { g.stands = stands; }, see: (cam, force) => g.fill(cam, force), tier: (t) => { g.density = [1, QUICK ? 0.58 : 1, 0.5, 0.36][t]; }, get tris() { return g.tris + y.tris; }, dispose: () => { g.dispose(); y.dispose(); } };
  },
  map: { level: MAP, trail: { way: [[0.15, 0, 5.6], [-1.05, 0, 4.5], [0.23, 0, 3.7], [1.51, 0, 2.9], [0.71, 0, 1.8], [-0.97, 0, 1.3], [-1.77, 0, 0.3], [-0.49, 0, -0.5], [1.19, 0, -0.9], [1.67, 0, -2.1], [0.31, 0, -2.7], [-1.29, 0, -3.1], [-1.61, 0, -4.3], [-0.17, 0, -5.0], [0.79, 0, -5.6]], back: 2.5, up: 2.35, ahead: 2.1, ball: 1.5, wide: 0.1, keep: [[-3.4, -9], [3.2, 6.3]] } },
  bed: { file: "evening", loop: [0.04, 24.04], gain: 0.5 },
};
