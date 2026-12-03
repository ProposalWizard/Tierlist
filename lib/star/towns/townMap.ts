/**
 * A TOWN'S MAP WITHOUT A DRIVE (towns, 3 Dec 2026): the board of a town you are not driving in, for moving day
 * (the old town's board tilts away before the new one rises: components/star/TownMove.tsx). The same streets,
 * houses and places the drive's own map would show (lib/star/drive3d/scene.ts `map()`), less the drive's own
 * front row of houses on your street. Loads that town's street chunks (most often already in the browser's cache).
 */
import type { Quality3d } from "../three3d/quality";
import type { DriveMapData } from "../drive3d/scene";
import type { AreaTypeId } from "../neighbourhood/areaTypes";
import type { Zone } from "../neighbourhood/worldMap";
import type { PlacedInput } from "../drive3d/mapPlaces";

export async function townMapData(t: { area: AreaTypeId; seed: number }, o: { tier?: Quality3d; kit?: { shirt: string; trim: string }; unlocked?: string[]; places?: PlacedInput[] } = {}): Promise<DriveMapData> {
  const [{ fetchAreaChunks, layoutFor }, { routeForTown }, { buildRoadNet }, { mapPlaces, siteModels }, { MAP_PAD_M }] = await Promise.all([
    import("../neighbourhood/build"), import("../drive3d/route"), import("../drive3d/freeRoads"), import("../drive3d/mapPlaces"), import("../drive3d/mapPaint"),
  ]);
  const tier = o.tier ?? "medium";
  // the town's own main road (towns v2: lib/star/drive3d/route.ts townPieces), as its drive has it
  const R = routeForTown(t.seed);
  const chunks = await fetchAreaChunks(t.area);
  const L = layoutFor(R, t.area, chunks, tier, t.seed);
  const zones: Zone[] = ["home", "centre", "country"];
  const net = buildRoadNet(R, zones.flatMap((z) => L.zones[z].roads));
  const places = mapPlaces(R, net, { shops: L.map.places.filter((p) => p.id === "shop" || p.id === "barber"), seed: t.seed, kit: o.kit, unlocked: o.unlocked, extra: o.places });
  const bldg: NonNullable<DriveMapData["bldg"]> = [], areas: NonNullable<DriveMapData["areas"]> = [], trees: number[] = [];
  for (const z of zones) {
    const Z = L.zones[z];
    for (const b of Z.bldg) if (b.ring.length >= 6) bldg.push({ ring: b.ring, levels: b.levels || 1, tint: b.tint || 0 });
    for (const a of Z.areas) areas.push({ kind: a.kind, ring: a.ring });
    for (const tr of Z.trees) trees.push(tr.x, tr.z);
  }
  siteModels(places, { bounds: net.bounds, lines: net.lines, bldg, pad: MAP_PAD_M });
  return { lines: net.lines, bounds: net.bounds, places, island: { x: R.island.x, z: R.island.z, r: R.island.r }, credit: "© OpenStreetMap contributors", bldg, areas, trees, tier };
}
