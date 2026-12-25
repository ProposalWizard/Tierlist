/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CAREER'S STORY ROOMS AS SETS FOR A TALK (25 Dec 2026): the kit room, the physio room, the café, the team hotel, the
 * legends' lounge and the old club room. They were walk-in places only (lib/star/world3d/storyPlaces), where a man can
 * stand but his face cannot move. This builds the SAME rooms (its builder, never a copy) as a set the director can film.
 * Their floor plans, solids and names stay in storyPlaces/plan.ts; where a talk stands in them is life/talk3d.ts.
 */
import type { Quality3d } from "../three3d/quality";
import type { BuiltSet, SetOpts } from "./locations3d";
import type { LocationId, Vec3 } from "./types";
import type { LocationPreset } from "./presets/locations";
import { STORY_PLACES } from "../world3d/storyPlaces/plan";

export const CAREER_ROOM_IDS = ["kit-room", "physio-room", "cafe", "hotel-room", "legends-lounge", "old-club-room"] as const;
export type CareerRoomId = (typeof CAREER_ROOM_IDS)[number];
export const isCareerRoom = (id: string): id is CareerRoomId => (CAREER_ROOM_IDS as readonly string[]).includes(id);

/** The data half (presets/locations.ts): bounds and solids off the room's own plan. */
export const CAREER_ROOMS = Object.fromEntries(CAREER_ROOM_IDS.map((id) => {
  const p = STORY_PLACES[id];
  const marks = Object.fromEntries(Object.entries(p.spots).map(([k, s]) => [k, { pos: [s.at[0], 0, s.at[1]] as Vec3, yaw: s.yaw }]));
  return [id, {
    id: id as LocationId, name: p.name, mood: "interior-warm", indoor: true, marks,
    establish: { pos: [p.W2 - 0.7, 1.7, p.D2 - 0.6], look: [-0.4, 1.1, -0.8], lens: 24 },
    bounds: { min: [-p.W2 + 0.2, 0.25, -p.D2 + 0.2], max: [p.W2 - 0.2, p.H - 0.2, p.D2 - 0.2] },
    solids: p.solids.map(([x0, x1, z0, z1], i) => ({ name: `${id} ${i}`, min: [x0, 0, z0] as Vec3, max: [x1, 1, z1] as Vec3 })),
  } satisfies LocationPreset];
})) as unknown as Record<CareerRoomId, LocationPreset>;

/** The 3D half. The room's builder is fetched when a talk asks for it; the director waits for `ready`. */
export function buildCareerRoom(T: any, tier: Quality3d, id: CareerRoomId, o: SetOpts): BuiltSet {
  const G = new T.Group();
  G.name = `set:${id}`;
  let gone = false, update = (_: number) => {};
  const ready = (async () => {
    const [{ buildStoryPlace, storyPhotos }, { loadHouseMaterials }, { resolveLook }, { mergeGeometries }, { RoundedBoxGeometry }] = await Promise.all([
      import("../world3d/storyPlaces/build"), import("../houseLook/materials"), import("../houseLook/baseline"),
      import("three/examples/jsm/utils/BufferGeometryUtils.js"), import("three/examples/jsm/geometries/RoundedBoxGeometry.js"),
    ]);
    const mats = await loadHouseMaterials(T, { area: "talk", tier, anisotropy: 4, photos: storyPhotos(id) });
    if (gone) return;
    // (its own sky light and sun are not used here: a talk is lit by the director; the builder only wants somewhere to put them)
    const out = buildStoryPlace(id, {
      THREE: T, scene: G, prof: { anisotropy: 4, shadows: tier === "high" }, tier, kit: { shirt: o.shirt, trim: o.trim }, club: o.club, mergeGeometries, RoundedBox: RoundedBoxGeometry,
      you: { name: "", number: 9 }, has: new Set(), light: { hemi: new T.HemisphereLight(), sun: new T.DirectionalLight(), look: resolveLook("indoorWarm") }, mats,
    });
    update = out.update;
  })();
  return {
    group: G, stadium: null, ready, update: (_t, dt) => update(dt),
    dispose() {
      gone = true;
      // (the house's surfaces and their pictures are shared by every place: only the shapes are this room's own)
      G.traverse((m: any) => m.geometry?.dispose?.());
    },
  };
}
