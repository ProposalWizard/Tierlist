/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * WHERE EACH OUTDOOR AREA'S GROUND DETAIL GOES (3 Dec 2026). The pieces are shared (./ground.ts: paths, worn
 * tracks, edges, grime, kerbs, slabs, marks); this file only says where they lie in karting and the four
 * outdoor story places, so the areas' own files change by a line or two. Plain English:
 * docs/plans/LOOK_FOUNDATION.md, "Scenery", and docs/plans/HOUSE_MATERIALS.md, "Ground detail".
 *
 * Every spot here is in the area's own metres (lib/star/world3d/storyPlaces/plan.ts for the story places,
 * lib/star/karting/sim.ts for the track). Nothing here moves a solid thing a player can bump into.
 */
import type { Quality3d } from "../three3d/quality";
import type { HouseMaterials } from "./materials";
import type { HouseScenery } from "./scenery";
import { houseGround, smoothPath, type GroundNote } from "./ground";

type XZ = [number, number];
interface Env { tier: Quality3d; mats: HouseMaterials; scn: HouseScenery }

/**
 * Karting: the paddock behind the start straight (concrete slabs with joints, a kerb on its track side, the
 * bays painted on it, oil where karts stand, a drain, a manhole), and the worn walk from the clubhouse round
 * to the fence. `at`: the garage's middle (the start straight runs along x, the garage on its +z side).
 */
export function kartGround(T: any, scene: any, e: Env & { at: XZ }): GroundNote {
  const gd = houseGround(T, scene, { area: "karting", tier: e.tier, mats: e.mats });
  const [gx, gz] = e.at;
  // (clear of the outer fence: it passes about z 48.8 at x -15)
  const x0 = gx - 15, x1 = gx + 16, z0 = gz - 4.85, z1 = gz + 5.0;
  gd.slabs(x0, x1, z0, z1, { joint: 3.6, colour: "#c2c0ba", seed: 5 });
  // the kerb along its track side, the grass worn where it meets the other three
  gd.kerb([[x0 - 0.1, z0 - 0.08], [x1 + 0.1, z0 - 0.08]], { road: 1, h: 0.1, gutter: 0 });
  gd.edge([[x0 - 0.2, z0 - 0.15], [x1 + 0.2, z0 - 0.15]], { side: 1, width: 0.5 });
  gd.edge([[x0, z1], [x0, z0]], { side: 1, width: 0.45 }); gd.edge([[x1, z0], [x1, z1]], { side: 1, width: 0.45 }); gd.edge([[x1, z1], [x0, z1]], { side: 1, width: 0.45 });
  e.scn.tuftsAlong([[x0 - 0.3, z0 - 0.4], [x1 + 0.3, z0 - 0.4]], { n: 70, spread: 0.5, side: 1, seed: 3 });
  e.scn.tuftsAlong([[x0 - 0.3, z1 + 0.2], [x0 - 0.3, z0]], { n: 25, spread: 0.45, side: -1, seed: 4 });
  e.scn.tuftsAlong([[x1 + 0.3, z0], [x1 + 0.3, z1 + 0.2]], { n: 25, spread: 0.45, side: -1, seed: 5 });
  // the pit lane's edge line and the bays (worn where the karts roll over them)
  gd.line([[x0 + 0.6, z0 + 2.6], [x1 - 0.6, z0 + 2.6]], { width: 0.1 });
  for (let x = x0 + 2; x <= x1 - 2 + 0.01; x += 4) gd.line([[x, z0 + 2.6], [x, z0 + 6.2]], { width: 0.08 });
  // oil where karts stand, tyre scuffs, a crack or two, rain stains; a drain at the low corner, a manhole
  for (let x = x0 + 4; x < x1 - 2; x += 4) gd.mark(x % 8 ? "oil" : "oil2", x + 0.3, z0 + 4.4, 1.1 + ((x * 7) % 3) * 0.2, { turn: x, opacity: 0.75 });
  gd.marks([x0 + 1, x1 - 1, z0 + 0.6, z1 - 0.6], 12, ["crack", "crack2", "rain", "rain", "oil2"], { size: [0.8, 1.8], seed: 9, opacity: 0.85 });
  gd.mark("grate", x0 + 1.2, z0 + 0.45, 0.62, { turn: 0 });
  gd.mark("manhole", gx + 9.2, z1 - 2.1, 0.72);
  // the walk from the clubhouse's corner round to the fence: grass worn to earth
  const walk: XZ[] = [[x0 + 0.4, z1 - 1.2], [x0 - 6, z1 - 1.8], [x0 - 13, z1 - 3.6], [x0 - 20, z1 - 9], [x0 - 25.5, z1 - 15.5]];
  gd.path(walk, { kind: "worn", width: 1.1 });
  e.scn.tuftsAlong(smoothPath(walk, 0.6), { n: 40, spread: 0.9, side: 0, seed: 8 });
  gd.done();
  return gd.stats();
}

export type OutdoorStory = "park-pitch" | "den-corner" | "cage-pitch" | "town-mural";

/** The story places' sizes and spots this file needs (from storyPlaces/plan.ts). */
export interface StoryGroundPlan {
  W2: number; D2: number;
  park?: { P2: XZ; goal2: number; bench: XZ; bin: XZ; pathZ: number; gateZ: number };
  cage?: { C2: XZ; goal2: number; gate2: number };
  corner?: { goal: { x: number; z: number; w2: number }; bag: XZ; shed: [number, number, number, number]; bench: XZ; patioZ: number };
  mural?: { wallZ: number; wallW2: number; road: XZ };
}

/**
 * The four outdoor story places. Called by storyPlaces/build.ts after the place's own ground is down.
 * Returns the ground note (its draws are the place's: add them to its count).
 */
export function storyGround(T: any, scene: any, id: OutdoorStory, p: StoryGroundPlan, e: Env): GroundNote {
  const gd = houseGround(T, scene, { area: `story-${id}`, tier: e.tier, mats: e.mats });
  const { W2, D2 } = p;
  if (id === "park-pitch" && p.park) {
    const { P2: [px, pz], bench: [bx, bz], pathZ, gateZ } = p.park;
    // THE PATH: in at the west gate, past the bench, out at the east gate; a gravel path with soft edges
    const main: XZ[] = [[-W2 - 2, gateZ], [-W2 + 3, gateZ - 0.2], [-14, pathZ + 0.4], [-6, pathZ - 0.1], [3, pathZ + 0.5], [12, pathZ + 0.1], [W2 - 3, gateZ - 0.3], [W2 + 2, gateZ]];
    gd.path(main, { kind: "gravel", width: 2.0, fade: 0 });
    // worn soil along both its sides, tufts over that
    const mp = smoothPath(main, 0.5);
    gd.edge(mp.map(([x, z]) => [x, z - 0.95] as XZ), { side: 1, width: 0.42 });
    gd.edge(mp.map(([x, z]) => [x, z + 0.95] as XZ), { side: -1, width: 0.42 });
    e.scn.tuftsAlong(mp.map(([x, z]) => [x, z - 1.15] as XZ), { n: 90, spread: 0.55, side: 1, seed: 11 });
    e.scn.tuftsAlong(mp.map(([x, z]) => [x, z + 1.15] as XZ), { n: 70, spread: 0.55, side: -1, seed: 12 });
    // the bench stands on a worn patch off the path; a desire line from the path round the pitch's corner
    gd.mark("scuff", bx, bz + 0.15, 2.4, { stretch: 1.4, opacity: 0.75 });
    gd.mark("scuff", p.park.bin[0], p.park.bin[1], 0.9, { opacity: 0.6 });
    // the walk round the pitch, a metre and a half outside its lines (where people stand and walk to the far goal)
    const ring: XZ[] = [];
    for (let k = 0; k <= 40; k++) { const a = Math.PI * 0.62 + (k / 40) * Math.PI * 1.55; ring.push([Math.cos(a) * (px + 1.8), Math.sin(a) * (pz + 1.8) * 1.04]); }
    gd.path([[bx - 1.6, pathZ - 0.8], [bx - 3, pz + 1.9], ...ring.slice(3)], { kind: "worn", width: 0.85 });
    // the corner shortcut nobody was meant to take: from the path straight to the pitch's corner flag
    gd.path([[px - 4, pathZ - 0.6], [px - 1.2, pz + 2.4], [px - 0.2, pz + 0.6]], { kind: "worn", width: 0.7, opacity: 0.85 });
    // the goalmouths worn to earth, the centre spot, the touchline where the subs stand
    for (const s of [-1, 1]) { gd.mark("scuff", s * (px - 1.4), 0, 3.4, { stretch: 0.9, opacity: 0.85, turn: s }); gd.mark("scuff", s * (px - 4.5), 0.4, 2.2, { opacity: 0.45, turn: 2 }); }
    gd.mark("scuff", 0, 0, 1.6, { opacity: 0.5 });
    // a darker band at the hedges' foot
    gd.grime([[-W2 + 1.01, -D2 + 1.01], [W2 - 1.01, -D2 + 1.01]], { side: -1, groundOnly: true, ground: 0.6, opacity: 0.5 });
  } else if (id === "cage-pitch" && p.cage) {
    const { C2: [cx, cz], gate2 } = p.cage;
    // a concrete apron at the gate: slabs with joints, the tarmac's kerb round it
    gd.slabs(-3.4, 3.4, cz + 0.08, cz + 3.6, { joint: 1.7, colour: "#bdbbb4", seed: 3 });
    gd.kerb([[-3.5, cz + 3.68], [3.5, cz + 3.68]], { road: -1, h: 0.07, gutter: 0.3 });
    // worn turf just inside the gate and in both goalmouths (where every game happens)
    gd.mark("scuff", 0, cz - 0.9, 2.6, { stretch: 1.3, opacity: 0.55, tint: "#c9c0a8", y: 0.02 });
    for (const s of [-1, 1]) gd.mark("scuff", s * (cx - 1.1), 0, 2.4, { stretch: 0.8, opacity: 0.6, tint: "#c9c0a8", turn: s * 0.4, y: 0.02 });
    // grime at the kick boards' foot, inside and out; the tarmac round it: oil, cracks, rain, a drain, a manhole
    const ring: XZ[] = [[-cx, -cz], [cx, -cz], [cx, cz], [gate2, cz]];
    gd.grime(ring, { side: 1, h: 0.35, ground: 0.6, out: 0.04 });
    gd.grime([[-gate2, cz], [-cx, cz], [-cx, -cz]], { side: 1, h: 0.35, ground: 0.6, out: 0.04 });
    // (inside, on the boards only: the turf is the pitch's own colour to its edge)
    gd.grime(ring, { side: -1, h: 0.22, out: 0.04, wallOnly: true, opacity: 0.6 });
    gd.grime([[-gate2, cz], [-cx, cz], [-cx, -cz]], { side: -1, h: 0.22, out: 0.04, wallOnly: true, opacity: 0.6 });
    gd.marks([-W2, W2, -D2, D2], 26, ["oil", "oil2", "crack", "crack2", "rain", "rain"], { size: [0.8, 2.2], seed: 7, skip: (x, z) => Math.abs(x) < cx + 0.6 && Math.abs(z) < cz + 0.6 || (Math.abs(x) < 3.6 && z > cz && z < cz + 3.8) });
    gd.mark("grate", -cx - 1.2, cz + 1.4, 0.62, { turn: Math.PI / 2 });
    gd.mark("manhole", 6.5, cz + 3.4, 0.72);
    // a worn walk on the tarmac from the street (south) to the gate: tyre and shoe polish, not soil
    gd.path([[1.5, D2 + 1], [0.6, cz + 5.5], [0, cz + 3.6]], { kind: "dirt", width: 1.2, opacity: 0.22, tint: "#6c6a66" });
  } else if (id === "den-corner" && p.corner) {
    const { goal: G, bag: [bx, bz], shed: [sx0, sx1, , sz1], bench: [nx, nz], patioZ } = p.corner;
    // the patio's edging stones (a low kerb), the lawn worn along it, tufts over the line
    gd.kerb([[-W2, patioZ - 0.07], [W2, patioZ - 0.07]], { road: -1, h: 0.045, w: 0.12, gutter: 0, colour: "#b9ad98" });
    gd.edge([[-W2, patioZ - 0.15], [W2, patioZ - 0.15]], { side: 1, width: 0.38 });
    e.scn.tuftsAlong([[-W2 + 0.3, patioZ - 0.3], [W2 - 0.3, patioZ - 0.3]], { n: 38, spread: 0.35, side: 1, seed: 4 });
    // THE PATH: stepping off the patio, a gravel path curving to the shed door
    const sd: XZ = [sx0 + 1.0, sz1 + 0.6];
    gd.path([[1.6, patioZ - 0.1], [2.6, 2.2], [3.0, -0.6], [sd[0], sd[1] + 1.2], sd], { kind: "gravel", width: 0.95, fade: 0.4 });
    // the desire line: his hundred, worn from the patio to the spot in front of the goal
    gd.path([[-0.6, patioZ - 0.2], [-1.4, 1.8], [-2.0, -1.0], [G.x, G.z + 1.7]], { kind: "worn", width: 0.8 });
    gd.mark("scuff", G.x, G.z + 1.0, 2.4, { stretch: 1.5, opacity: 0.6, tint: "#d8d0c0" });
    gd.mark("scuff", bx, bz, 1.4, { opacity: 0.6 });
    gd.mark("scuff", nx + 0.4, nz, 1.6, { stretch: 0.6, opacity: 0.5, turn: Math.PI / 2 });
    // grime at the walls' foot (brick north and west, the fence east, the house south)
    gd.grime([[-W2 + 0.13, -D2 + 0.13], [W2, -D2 + 0.13]], { side: -1, h: 0.4, ground: 0.5 });
    gd.grime([[-W2 + 0.13, D2], [-W2 + 0.13, -D2 + 0.13]], { side: -1, h: 0.4, ground: 0.5 });
    gd.grime([[W2 - 0.03, -D2], [W2 - 0.03, D2]], { side: -1, h: 0.3, ground: 0.45, opacity: 0.7 });
    gd.grime([[W2, D2 - 0.01], [-W2, D2 - 0.01]], { side: -1, h: 0.35, wallOnly: true, opacity: 0.6 });
    gd.marks([-W2 + 0.4, W2 - 0.4, patioZ + 0.3, D2 - 0.2], 5, ["rain", "rain", "crack"], { size: [0.4, 0.9], seed: 5, opacity: 0.7 });
  } else if (id === "town-mural" && p.mural) {
    const { wallZ, wallW2, road: [r0, r1] } = p.mural;
    // the kerbs both sides of the road (stones with a chamfer), the gutters, the drains in them
    gd.kerb([[-70, r0], [70, r0]], { road: -1, h: 0.12 });
    gd.kerb([[-70, r1], [70, r1]], { road: 1, h: 0.12 });
    for (let x = -36; x <= 36; x += 12) { gd.mark("grate", x + 3, r0 + 0.32, 0.6, { turn: 0 }); gd.mark("grate", x - 2, r1 - 0.32, 0.6, { turn: 0 }); }
    gd.mark("manhole", -4.5, (r0 + r1) / 2 + 1.1, 0.75); gd.mark("manhole", 12, (r0 + r1) / 2 - 0.9, 0.75);
    // the road: the centre line in worn dashes, give-way-style edge lines, patches and cracks
    gd.line([[-70, (r0 + r1) / 2], [70, (r0 + r1) / 2]], { width: 0.12, dash: [2, 2.5] });
    gd.marks([-36, 36, r0 + 0.5, r1 - 0.5], 22, ["crack", "crack2", "oil2", "rain"], { size: [0.9, 2.4], seed: 4, opacity: 0.8 });
    // the pavement: gum, rain marks, cracks in the paving, grime at the wall's and the terrace's foot
    gd.marks([-14, 14, wallZ + 0.6, r0 - 0.4], 14, ["rain", "rain", "crack", "oil2"], { size: [0.5, 1.3], seed: 6, opacity: 0.65 });
    // (the mural's picture starts 0.3 m up: the band stays under it, a hair further out)
    gd.grime([[-wallW2, wallZ + 0.005], [wallW2, wallZ + 0.005]], { side: -1, h: 0.32, ground: 0.6, out: 0.02 });
    for (const s of [-1, 1]) gd.grime([[s > 0 ? wallW2 + 1.2 : -wallW2 - 13.2, wallZ - 0.6 + 0.005], [s > 0 ? wallW2 + 13.2 : -wallW2 - 1.2, wallZ - 0.6 + 0.005]], { side: -1, h: 0.45, ground: 0.5 });
    // across the road: a grass verge with the trees on it, worn along the kerb, a desire line cut across it
    const g0 = r1 + 0.1, g1 = r1 + 8.5;
    const verge = new T.Mesh(new T.PlaneGeometry(140, g1 - g0), e.mats.lawn());
    verge.rotation.x = -Math.PI / 2; verge.position.set(0, 0.006, (g0 + g1) / 2); verge.receiveShadow = true;
    { const uv = verge.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 140, uv.getY(i) * (g1 - g0)); }
    scene.add(verge);
    gd.edge([[-70, g0 + 0.02], [70, g0 + 0.02]], { side: -1, width: 0.4 });
    gd.edge([[70, g1], [-70, g1]], { side: -1, width: 0.5 });
    e.scn.tuftsAlong([[-40, g0 + 0.35], [40, g0 + 0.35]], { n: 110, spread: 0.4, side: -1, seed: 9 });
    e.scn.tuftsAlong([[-40, g1 - 0.3], [40, g1 - 0.3]], { n: 80, spread: 0.45, side: 1, seed: 10 });
    gd.path([[-9, g0 + 0.2], [-6.5, g0 + 3], [-2.5, g0 + 5.4], [2.5, g1 + 0.2]], { kind: "worn", width: 0.85 });
    // the pavement over there (the far side of the verge)
    gd.kerb([[-70, g1 + 0.06], [70, g1 + 0.06]], { road: -1, h: 0.05, w: 0.1, gutter: 0, colour: "#bdb7aa" });
    return finish(gd, verge);
  }
  return finish(gd, null);
}
function finish(gd: ReturnType<typeof houseGround>, extra: any): GroundNote {
  gd.done();
  const n = gd.stats();
  return extra ? { ...n, draws: n.draws + 1, triangles: n.triangles + 2 } : n;
}

/**
 * A training pitch's surroundings (the crossbar challenge, the 3D drills): the house sky, a clipped hedge
 * 14 m behind the goal line and lower ones down the sides, the garden's trees over them, rolling far fields,
 * tufts at the hedges' foot, and a dark band of grime there. Returns the ground kit, still open, so the area
 * adds its own wear (goalmouth, spots, walks) and calls `done()`. Pitch metres: the goal line is z = 0, x
 * across, z out into the pitch.
 */
export async function trainingPitchSurrounds(T: any, scene: any, e: Omit<Env, "scn"> & {
  area: string; look: import("./baseline").ResolvedLook; sun: any;
  /** The side hedges: x either side, from z0 to z1, and how tall. */
  side: { x: number; z0: number; z1: number; h: number };
  seed?: number;
}) {
  const { houseScenery: scenery, rowSpots, clumpSpots } = await import("./scenery");
  const scn = scenery(T, scene, { area: e.area, tier: e.tier, look: e.look, sun: e.sun, mats: e.mats, shadowMap: e.sun.castShadow, seed: e.seed ?? 11 });
  scn.sky();
  const { x: sx, z0, z1, h: sh } = e.side, back = sx + 14;
  // the hedge behind the goal (where the old dark box was) and the side hedges
  { const h = scn.hedge(back * 2 + 4, 3.2, 1.4); h.position.set(0, 1.6, -14); }
  for (const s of [-1, 1]) { const h = scn.hedge(z1 - z0, sh, 1.0); h.position.set(s * sx, sh / 2, (z0 + z1) / 2); h.rotation.y = Math.PI / 2; }
  // the tree line over the back hedge, clumps on its corners, a row down each side, a far line in the haze
  scn.trees([
    ...rowSpots(31, -back, -18, back, -18.5, 6.5, { jitter: 1.6, kinds: ["oak", "lime", "chestnut", "lime", "poplar"] }),
    ...clumpSpots(37, -sx + 4, -24, 4, 6, "pine"), ...clumpSpots(41, sx - 2, -25, 4, 6, "lime"),
    ...rowSpots(43, -sx - 14, z1 - 8, -sx - 12, -6, 8, { jitter: 1.4, kinds: ["oak", "chestnut"] }),
    ...rowSpots(47, sx + 14, z1 - 8, sx + 12, -6, 8, { jitter: 1.4, kinds: ["lime", "oak"] }),
  ], { seed: e.seed ?? 11 });
  scn.trees(rowSpots(53, -back - 30, -46, back + 30, -48, 9, { jitter: 3, kinds: ["oak", "lime", "poplar", "pine"] }), { far: true, seed: (e.seed ?? 11) + 2 });
  scn.backdrop({ kind: "country", inner: Math.max(70, z1 + 20), width: 110, centre: [0, z1 / 2] });
  // rough grass at the hedges' foot (the pitch side), and a dark band there
  scn.tuftsAlong([[-sx + 1, -13.1], [sx - 1, -13.1]], { n: 160, spread: 0.6, side: -1, seed: 3 });
  for (const s of [-1, 1]) scn.tuftsAlong([[s * (sx - 0.7), z0 + 1], [s * (sx - 0.7), z1 - 1]], { n: 90, spread: 0.5, side: s > 0 ? -1 : 1, seed: 4 + s });
  const gd = houseGround(T, scene, { area: e.area, tier: e.tier, mats: e.mats });
  gd.grime([[-back, -13.28], [back, -13.28]], { side: -1, groundOnly: true, ground: 0.6, opacity: 0.5 });
  return { scn, gd };
}
