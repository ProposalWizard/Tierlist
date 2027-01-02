/** World 2, the School Playground, as the picture sees it: a bright frosty morning, long blue shadows, the lights on in class. */
import * as T from "three";
import L from "../../../../lib/toss/sets/playground.light.json";
import G from "../../../../lib/toss/sets/playground.json";
import type { WorldArt } from "../art";
import { BIG_VIEWS } from "../../scene/big";
import { QUICK, STEADY } from "../../scene/glsl";
import { Grass } from "./grass";
import { PLAYGROUND_GLSL, Sunlight } from "./light";
import { MAP } from "./shots";
import { lamp, pane, STILLS, stuff, TOYS } from "./surfaces";
import { Turns } from "../street/road";
import { STREET_VIEWS } from "../street/views";
import { beyond } from "../../scene/beyond";
import { PLAYGROUND_VIEWS } from "./toys";

const OWN = ["pbrick_d", "pbrick_nr", "tarmac_d", "tarmac_nr", "pslate_d", "pslate_nr", "wood_d", "wood_nr", "parquet_d", "parquet_nr", "school_d", "school_nr", "art_d", "felt_d", "felt_nr", "bark_d", "bark_nr", "paint"];
/** Where the frost has melted into puddles (x, z, how far across): see paint.webp. */
const PUDDLES = (G.puddles as number[][]).map(([x, z, a, b]) => [x, z, Math.max(a, b) * 1.3]);
let sun: Sunlight | null = null;
const dot = (x: number, y: number, r = 2.6) => <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none" />;
export const PLAYGROUND_ART: WorldArt = {
  id: "playground",
  files: { set: "playground/set.glb", shapes: ["toys.glb", "playground/toys.glb", "street/toys.glb"], ground: "playground/ground.webp", pano: "playground/pano.webp", pics: { ...Object.fromEntries(OWN.map((n) => [n, "playground"])), ball_d: "tex", ball_nr: "tex" } },
  light: L as unknown as WorldArt["light"], glsl: STEADY + PLAYGROUND_GLSL, haze: [0.86, 0.90, 1.0], sharp: /tarmac|pbrick|wood|paint|parquet/,
  still(kind, zone, u, pics) {
    if (kind === "glass") return ["glass", () => pane(u)]; if (kind === "glow") return ["glow", () => lamp(u)];
    const k = STILLS[kind] ?? STILLS.plain, inside = zone === "i" || zone === "h"; return [`${kind}${inside && k.frosty ? " in" : ""}`, () => stuff(u, pics, true, inside ? { ...k, frosty: 0, def: kind === "wood" ? ["CALM"] : k.def } : k)];
  },
  toy: (kind, u, pics) => kind === "pane" ? pane(u) : kind === "glow" ? lamp(u) : stuff(u, pics, false, TOYS[kind] ?? TOYS.plain),
  uniforms() { sun?.dispose(); sun = new Sunlight(); return sun.u; },
  dome: (u) => beyond({ u, own: (_n, make) => make() }, { top: [0.16, 0.30, 0.62], low: [0.80, 0.88, 1.0], cloud: [1.15, 1.12, 1.14], leaf: [0.15, 0.14, 0.13], field: [0.50, 0.54, 0.56], frost: 1, air: 0.7, lit: 0.1, face: 1 }),
  views: { ...PLAYGROUND_VIEWS, ...BIG_VIEWS, bus: STREET_VIEWS.bus, skip: STREET_VIEWS.skip },
  extra({ kit, stage }) {
    const g = new Grass(kit.u); sun!.cast(stage); let tier = 0; const turn = new Turns();
    // what is worth seeing upside down in a puddle: the big outside pieces, the toys and the ball
    const small: T.Object3D[] = []; stage.scene.traverse((o) => { const n = o.userData.name as string | undefined; if (n !== undefined && !/^(pbrick@[sabt]|plain@[sab]|pslate|glass@s|bark|paint@f|field)/.test(n)) small.push(o); }); const seen = new T.Frustum(), M = new T.Matrix4(), spot = new T.Sphere();
    return { group: g.group, materials: g.material, level: (l, stands) => { g.stands = stands; if (!l.toys.some((t) => t.kind === "lights")) kit.u.uLamp.value = 1; }, see: (cam, force) => g.fill(cam, force), frame: () => {
      seen.setFromProjectionMatrix(M.multiplyMatrices(stage.cam.projectionMatrix, stage.cam.matrixWorldInverse)); const near = tier < 2 && PUDDLES.some(([x, z, r]) => { spot.center.set(x, 0, z); spot.radius = r; return seen.intersectsSphere(spot); }); if (!near) { sun!.u.uMirOn.value = 0; return; } if (sun!.u.uMirOn.value && turn.skip(stage.cam)) return;
      const hid = small.filter((o) => o.visible); for (const o of hid) o.visible = false; g.group.visible = false; sun!.look(stage, stage.gl.domElement.width * (tier ? 0.36 : 0.5)); g.group.visible = true; for (const o of hid) o.visible = true;
    }, tier: (t) => { tier = t; g.density = [1, QUICK ? 0.58 : 1, 0.5, 0.36][t]; }, get tris() { return g.tris; }, dispose: () => { g.dispose(); sun?.dispose(); sun = null; } };
  },
  icons: {
    bus: <><path d="M4 5h16v11H4zM4 10.5h16M9.3 5v5.5M14.7 5v5.5" /><circle cx="8" cy="17.6" r="1.6" /><circle cx="16" cy="17.6" r="1.6" /></>,
    pigeons: <><path d="M3 15.5c2.500 3.500 8 4 11 1.200 1.700-1.700 2-4.200 2.300-7.200l3.200-.7-2.700-2.300c-1-2-4-1.900-4.600.5-.5 2.200-1.700 3-4.200 3.800C5.500 11.700 4 13 3 15.500Z" /><path d="M6.500 14.500c2.500.8 5 .2 6.500-1.700M9.500 18.700V22M12.500 18V22" />{dot(15, 7, 0.9)}</>,
    board: <><path d="M4 3.500h16v10H4z" /><path d="M9 7.500h6v6H9z" /><path d="M8.500 16.500h7" />{dot(12, 10.500, 1.7)}</>,
    swish: <><path d="M4.500 7.500h15" /><path d="M6 7.500 8.500 20M18 7.500 15.500 20M10 7.500l4 12.500M14 7.500 10 20M7 13h10" />{dot(12, 3.600, 2)}</>,
    hopper: <><circle cx="12" cy="14.500" r="6.500" /><path d="M9.500 8.500C8.500 6 8.500 4 9.500 2.500M14.500 8.500c1-2.500 1-4.500 0-6" /></>,
    bell: <><path d="M5 17.500c2-2 2-4 2.300-7a4.700 4.700 0 0 1 9.400 0c.3 3 .3 5 2.300 7H5Z" /><path d="M12 5.800V3M10 20.500a2.200 2.200 0 0 0 4 0" /></>,
    walls: <><path d="M4 21V3M20 21V3" /><path d="M10 20 19 13 5.500 6.500" />{dot(8.500, 4.600, 2)}</>,
    seesaw: <><path d="M2.500 18 21.500 9M12 13.500 9 21h6l-3-7.500Z" />{dot(5, 13.200, 2.200)}</>,
    roundabout: <><ellipse cx="12" cy="16" rx="9" ry="3.600" /><path d="M12 16V8M7 9.500h10" /><path d="M5 6.500C8 3 16 3 19 6.500M19.300 3v3.700h-3.700" /></>,
    slide: <><path d="M6 21V5M10 21V8M6 9h4M6 13h4M6 17h4" /><path d="M6 5h4c3 0 4 13 11 14" />{dot(16, 11.500, 2.200)}</>,
    swing: <><path d="M3 3h18M8 3l3.500 13M16 3l3.500 13M10 16.500l11 0" />{dot(5.500, 16.500, 2.300)}</>,
    lost: <><path d="M2.500 13h13v8" />{dot(9, 9.800, 2.400)}<path d="M13 6c4 0 6.500 3 6.500 9M17 13l2.500 3 2.300-3.200" /></>,
    desks: <><path d="M2.500 12h8v8M13.500 12h8v8M4.500 12v8M15.500 12v8" /><path d="M3 7c3-3 5-3 7 1 2-4 4-4 6.500-1" />{dot(19, 7.500, 2)}</>,
  },
  map: { level: MAP, trail: { way: [[5.8, 0, 7.4], [3.8, 0, 7.0], [0.8, 0, 6.4], [3.0, 0, 5.2], [0.0, 0, 4.4], [2.6, 0, 3.3], [-0.4, 0, 2.4], [-0.2, 0, 0.2], [2.9, 0, -0.4], [0.9, 0, -3.2], [3.9, 0, -4.2], [7.2, 0, -4.6], [4.6, 0, -6.4], [7.5, 0, -7.6], [6.0, 0, -9.6], [7.6, 0, -11.2]], back: 4.2, up: 9.6, ahead: 1.9, fov: 52, above: true, light: 1.38, ball: 3.2, wide: 0.19 } },
  bed: { file: "playground/frost", loop: [0.04, 24.04], gain: 0.4 },
  voice: {
    folder: "playground", ones: ["schoolbell", "seesaw", "crack", "roundabout", "flutter", "lights"],
    does: { "seesaw.sat": ["seesaw", 0.5, 0.92], "seesaw.crack": ["crack", 0.8], "seesaw.throw": ["seesaw", 0.85, 1.06], ride: ["roundabout", 0.75], ring: ["schoolbell", 0.75], open: ["seesaw", 0.4, 0.8], on: ["lights", 0.7], scatter: ["flutter", 0.8], free: ["crack", 0.3, 0.8] },
  },
};
