/**
 * THE PLACE REGISTRY (places as data, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "Places a story adds").
 *
 * Harry, 3 Dec: "how does the map adapt to a new story telling you to go to say a TV studio to film a new
 * documentary (a temporary mission), or a new permanent area opening like the go kart track."
 *
 * A place on the map is DATA, not a fixed list. One definition says: what it is called, the picture on its
 * marker, the little model the 3D map stands there, the KIND OF SPOT on the road network it gets (the map's seed
 * picks the spot, so it is the same every drive of a career), and what opens when you get out.
 *
 * `opens: null` is the honest "Not built yet": you can drive there and stop, nothing opens.
 *
 * A story can use a definition from this list by its id, or carry its own (an inline definition in the story's
 * file: ../life/types.ts BeatMap). Pure: no three.js, no React, nothing from the story book.
 */

/** The picture on a place's marker (./mapPaint.ts drawPlaceIcon). */
export type PlaceIconId =
  | "home" | "compound" | "highstreet" | "casino" | "stadium"
  | "kart-track" | "cage-pitch" | "the-rec" | "town-mural" | "statue-plinth"
  | "studio" | "office" | "restaurant" | "hospital" | "hotel" | "park";

/** The small model the 3D map stands at the place (./map3d.ts MODELS; all made in code). */
export type PlaceModelId = PlaceIconId;

/**
 * The kind of spot on the road network a place gets (./mapPlaces.ts picks the spot from the map's seed):
 *  - "fixed": one of the places with its own rule (your house, the training ground, the high street …);
 *  - "dead-end": the end of a side street;
 *  - "main-road": a kerb on the drive's own road (the lane or the compound road);
 *  - "roundabout": a kerb on the road just out of the roundabout;
 *  - "edge": the reachable dead end furthest from the middle of the map.
 */
export type PlaceSite = "fixed" | "dead-end" | "main-road" | "roundabout" | "edge";

/** What opens when you get out. */
export type PlaceOpens =
  /** One of the game's own screens. */
  | { kind: "screen"; screen: "garden" | "compound" | "highstreet" | "casino" }
  /** A walk-around story place (../world3d/storyPlaces/plan.ts StoryPlaceId). */
  | { kind: "story-place"; place: string }
  /** A game you can play there any time (../life/storyGames.ts and friends). */
  | { kind: "game"; game: "karting" }
  /** A cut scene from the story library (../cutscene/storySceneIds.ts). */
  | { kind: "cutscene"; id: string }
  /** A story's own scene: the beat that put the place on the map plays (a 3D talk, a game or a cut scene). */
  | { kind: "story" };

export interface PlaceDef {
  id: string;
  name: string;
  icon: PlaceIconId;
  model: PlaceModelId;
  site: PlaceSite;
  colour: string;
  /** One plain line for the map's card. */
  line: string;
  /** What opens when you get out; null: nothing yet ("Not built yet"). */
  opens: PlaceOpens | null;
  /** Always on the map (not opened by a story). */
  always?: boolean;
  /** The unlock (../life/unlocks.ts id) that puts it on the map for good. */
  unlock?: string;
}

const STORY = "#34d399";

export const PLACE_DEFS: PlaceDef[] = [
  // ── always there ──
  { id: "home", name: "Your house", icon: "home", model: "home", site: "fixed", colour: "#38bdf8", line: "Park outside and walk in through your garden gate.", opens: { kind: "screen", screen: "garden" }, always: true },
  { id: "compound", name: "Training ground", icon: "compound", model: "compound", site: "fixed", colour: "#facc15", line: "The club's training ground: the barrier, your bay, the gym.", opens: { kind: "screen", screen: "compound" }, always: true },
  { id: "highstreet", name: "High street", icon: "highstreet", model: "highstreet", site: "fixed", colour: "#f472b6", line: "The shop, the car showroom, the boutique and the barber.", opens: { kind: "screen", screen: "highstreet" }, always: true },
  { id: "casino", name: "Casino", icon: "casino", model: "casino", site: "fixed", colour: "#a78bfa", line: "The casino, at the end of the road off the roundabout.", opens: { kind: "screen", screen: "casino" }, always: true },
  { id: "stadium", name: "Stadium", icon: "stadium", model: "stadium", site: "fixed", colour: "#fb923c", line: "Not built yet: you can drive to the ground, there is no car park to get out in.", opens: null, always: true },
  // ── opened for good by a story (../life/unlocks.ts) ──
  { id: "kart-track", name: "Your kart track", icon: "kart-track", model: "kart-track", site: "dead-end", colour: STORY, line: "Your own circuit. Race the squad there any time: three laps.", opens: { kind: "game", game: "karting" }, unlock: "kart-track" },
  { id: "cage-pitch", name: "The cage pitch", icon: "cage-pitch", model: "cage-pitch", site: "dead-end", colour: STORY, line: "The town cage with floodlights and your name on the plaque. Walk in.", opens: { kind: "story-place", place: "cage-pitch" }, unlock: "cage-pitch" },
  { id: "the-rec", name: "The rec", icon: "the-rec", model: "the-rec", site: "dead-end", colour: STORY, line: "The council pitch at the park. Walk on.", opens: { kind: "story-place", place: "park-pitch" }, unlock: "the-rec" },
  { id: "town-mural", name: "Your mural", icon: "town-mural", model: "town-mural", site: "fixed", colour: STORY, line: "Your face on the gable end. Get out and look at it.", opens: { kind: "story-place", place: "town-mural" }, unlock: "town-mural" },
  { id: "statue-plinth", name: "Your statue", icon: "statue-plinth", model: "statue-plinth", site: "fixed", colour: STORY, line: "Not built yet: it will stand outside the ground.", opens: null, unlock: "statue-plinth" },
  // ── a set for stories to point at (a story gives it its own name) ──
  { id: "tv-studio", name: "The studio", icon: "studio", model: "studio", site: "edge", colour: "#f87171", line: "A studio in a warehouse on the edge of town.", opens: null },
  { id: "office-block", name: "The office", icon: "office", model: "office", site: "roundabout", colour: "#93c5fd", line: "An office block by the roundabout.", opens: null },
  { id: "restaurant", name: "The restaurant", icon: "restaurant", model: "restaurant", site: "main-road", colour: "#fdba74", line: "A restaurant on the main road.", opens: null },
  { id: "hospital", name: "The hospital", icon: "hospital", model: "hospital", site: "main-road", colour: "#fca5a5", line: "The hospital, on the main road.", opens: null },
  { id: "hotel", name: "The hotel", icon: "hotel", model: "hotel", site: "roundabout", colour: "#c4b5fd", line: "A hotel just off the roundabout.", opens: null },
  { id: "park", name: "The park", icon: "park", model: "park", site: "dead-end", colour: "#86efac", line: "A park at the end of a quiet street.", opens: null },
];

export const PLACE_DEF_BY_ID = new Map(PLACE_DEFS.map((d) => [d.id, d]));
export const PLACE_ICONS: ReadonlySet<string> = new Set<PlaceIconId>(["home", "compound", "highstreet", "casino", "stadium", "kart-track", "cage-pitch", "the-rec", "town-mural", "statue-plinth", "studio", "office", "restaurant", "hospital", "hotel", "park"]);
export const PLACE_SITES: ReadonlySet<string> = new Set<PlaceSite>(["dead-end", "main-road", "roundabout", "edge"]);

/** The definitions an unlock puts on the map for good. */
export const UNLOCK_PLACES: PlaceDef[] = PLACE_DEFS.filter((d) => d.unlock);
/** The definition an unlock id opens, if it is a place on the map. */
export const placeForUnlock = (unlock: string): PlaceDef | undefined => UNLOCK_PLACES.find((d) => d.unlock === unlock);

/** A story's own definition (in its file): the same fields, the picture and the model from the set above. */
export interface InlinePlaceDef { id: string; name: string; icon: PlaceIconId; model?: PlaceModelId; site: Exclude<PlaceSite, "fixed">; colour?: string; line?: string }

/** A definition from its id, or a story's own made whole. Null: no such place. */
export function placeDefOf(d: string | InlinePlaceDef | PlaceDef): PlaceDef | null {
  if (typeof d === "string") return PLACE_DEF_BY_ID.get(d) ?? null;
  if ("opens" in d) return d;
  return { id: d.id, name: d.name, icon: d.icon, model: d.model ?? d.icon, site: d.site, colour: d.colour ?? "#f87171", line: d.line ?? "", opens: null };
}

/** Why a story's own definition is wrong, or null. (../life/validateArcs.ts) */
export function inlinePlaceProblem(d: unknown): string | null {
  const o = d as Partial<InlinePlaceDef> | null;
  if (!o || typeof o !== "object") return "a place is an id from the registry or a definition { id, name, icon, site }";
  if (typeof o.id !== "string" || !/^[a-z][a-z0-9-]{2,30}$/.test(o.id)) return "a place's id is lower-case words joined by dashes";
  if (PLACE_DEF_BY_ID.has(o.id)) return `the place id "${o.id}" is already in the registry: name it by its id`;
  if (typeof o.name !== "string" || !o.name.trim() || o.name.length > 28) return "a place needs a name of 28 letters or fewer (it goes on the map's card and the pill)";
  if (!PLACE_ICONS.has(String(o.icon))) return `unknown picture "${o.icon}" (one of ${Array.from(PLACE_ICONS).join(", ")})`;
  if (o.model !== undefined && !PLACE_ICONS.has(String(o.model))) return `unknown model "${o.model}"`;
  if (!PLACE_SITES.has(String(o.site))) return `unknown kind of spot "${o.site}" (one of ${Array.from(PLACE_SITES).join(", ")})`;
  if (o.colour !== undefined && !/^#[0-9a-f]{6}$/i.test(o.colour)) return "a place's colour is #rrggbb";
  return null;
}
