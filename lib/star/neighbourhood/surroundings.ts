/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE BACKDROP HOOK (28 Nov 2026): the same world map round a small set, for the transition clips
 * (lib/star/transitions, lib/star/cutscene/transitionSets.ts) and any other backdrop. Harry, 12:47, on the
 * clip of the player walking to his car: "it can't just be an open field around".
 *
 *   const s = await buildSurroundings(THREE, "driveway", { area, seed, tier, renderer });
 *   if (s) setGroup.add(s.group);          // in the set's own frame
 *   …each frame: s.update(camera);  …on dispose: s.dispose();
 *
 * Each set names where its street runs in the set's own frame and which box is its own (house, drive,
 * garden): your street's houses from the area type's HOME district stand either side of it, the street
 * runs past the gate, more houses face it across the road. The same chunk, area type and seed as the drive
 * (lib/star/drive3d/scene.ts), so the clip and the drive show one neighbourhood.
 *
 * Sets whose frames are not in this table (the compound's car bay) get null: the compound is its own place.
 */
import type { Quality3d } from "../three3d/quality";
import type { AreaTypeId } from "./areaTypes";
import type { ChunkFile } from "./chunk";
import type { RouteLike } from "./worldMap";
import type { NeighbourhoodBuild } from "./build";

export type SurroundingsKind = "driveway" | "front-door" | "car-bay";

/**
 * Each set's street in its own frame: a straight line from (x0, z0) to (x1, z1) (your street; the area's HOME
 * chunk is laid with its anchor road on it), and the boxes kept clear ([x0, z0, x1, z1]: the set's own pieces).
 *
 *   driveway   (transitionSets.ts) your car at 0 facing +z on the gravel, your house's side wall at x 3.2 along
 *              z −6.5…7.5, the gate behind, a hedge at x −6.4: the street crosses ahead at z ≈ 13.
 *   front-door the house's front at z 0 (the door, the steps and path toward −z): the street at z ≈ −17.
 */
export const SURROUNDINGS: Partial<Record<SurroundingsKind, { line: [number, number, number, number]; clear: [number, number, number, number][] }>> = {
  driveway: { line: [-160, 13.5, 160, 13.5], clear: [[-7.5, -24, 15, 9]] },
  "front-door": { line: [160, -17.5, -160, -17.5], clear: [[-10, -12.5, 10, 16]] },
};

/** A straight street as a route (the world map's spine). */
export function streetRoute(line: [number, number, number, number]): RouteLike {
  const [x0, z0, x1, z1] = line;
  const L = Math.hypot(x1 - x0, z1 - z0), h = Math.atan2(x1 - x0, z1 - z0);
  const pts: RouteLike["pts"] = [];
  for (let s = 0; s <= L; s += 2) pts.push({ s, x: x0 + (x1 - x0) * s / L, z: z0 + (z1 - z0) * s / L, h, kind: "street" });
  // no junction: put the island far away
  return { pts, length: L, island: { x: 1e6, z: 1e6, r: 1, ringOuter: 2 } };
}

export interface SurroundingsOpts {
  area?: AreaTypeId;
  seed?: number;
  tier?: Quality3d;
  /** For the textured trees (left out without it). */
  renderer?: any;
  shadows?: boolean;
  /** Already fetched chunks. */
  chunks?: Record<string, ChunkFile>;
  /** The tree atlas, already loaded (else from `renderer`; neither: no trees). */
  atlas?: { map: any; nrm: any } | null;
}

/** The neighbourhood round a set, in the set's frame; null for a set that has none (or if it cannot load). */
export async function buildSurroundings(T: any, kind: SurroundingsKind, opts: SurroundingsOpts = {}): Promise<NeighbourhoodBuild | null> {
  const spec = SURROUNDINGS[kind];
  if (!spec) return null;
  const B = await import("./build");
  const W = await import("./worldMap");
  const A = await import("./areaTypes");
  const area = A.builtOr(opts.area ?? "city-suburb");
  const tier = opts.tier ?? "medium";
  try {
    const chunks = opts.chunks ?? await B.fetchAreaChunks(area);
    const R = streetRoute(spec.line);
    const C = chunks[A.AREA_TYPES[area].chunks.home];
    const map = W.worldMapFor(R, area, opts.seed ?? 1, { home: (C?.anchorLen ?? 3000) / 10 });
    // only your street's district (the backdrop has no junction or lane)
    map.districts = map.districts.filter((d) => d.zone === "home");
    const L = W.layoutWorld(map, chunks, R, { reach: W.REACH[tier], maxTrees: B.TREES_PER_ZONE[tier], maxBldg: B.BLDG_PER_ZONE[tier], homeCorridor: 0, keepRoads: true, clear: spec.clear });
    return await B.drawLayout(T, L, { tier, area, renderer: opts.renderer, atlas: opts.atlas, shadows: opts.shadows, drawDistance: 400 });
  } catch (e) {
    console.warn("neighbourhood surroundings: left out", e);
    return null;
  }
}

/**
 * Plug the neighbourhood into the transition clips (lib/star/cutscene/transitionSets.ts setTransitionSurroundings):
 * every clip set built after this gets the street beyond, in the given area and seed (a career's: ./forCareer.ts).
 * The set waits for it (`ready`) like it waits for its trees; if it cannot load, the set is as it was.
 */
export async function installClipSurroundings(area: AreaTypeId, seed: number): Promise<void> {
  const [{ setTransitionSurroundings }, { quality3dTier }, { loadCardAtlas }] = await Promise.all([
    import("../cutscene/transitionSets"), import("../three3d/quality"), import("../garden3d/cardTrees"),
  ]);
  setTransitionSurroundings((T, group, info) => {
    if (!SURROUNDINGS[info.id]) return;
    let gone = false, built: NeighbourhoodBuild | null = null;
    const ready = (async () => {
      const atlas = await loadCardAtlas(T, null).catch(() => null);
      built = await buildSurroundings(T, info.id, { area, seed, tier: quality3dTier(), atlas });
      if (gone) { built?.dispose(); return; }
      if (built) { built.update({ getWorldPosition: (v: any) => v.set(0, 2, 0) }); group.add(built.group); }
    })().catch(() => undefined);
    return { ready, dispose: () => { gone = true; built?.dispose(); } };
  });
}
