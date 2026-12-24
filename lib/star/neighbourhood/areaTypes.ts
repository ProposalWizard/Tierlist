/**
 * AREA TYPES (28 Nov 2026; Harry 12:50: "think of it like a GTA/Zelda map … the only thing that changes is
 * what club you are at … 5–10 'areas' maybe based on how rich the club/area is").
 *
 * Every area type is the SAME map grammar (./worldMap.ts: your street → a junction → the centre → a
 * country road → the training compound, with the high street's shops, the stadium and the casino docked
 * on it) in a different skin: which real place each district is cut from (OSM chunks, ../../tools/
 * neighbourhood/areas.py), the building colours and roofs, how green it is, and how wide the roads feel.
 * A transfer swaps the area type; the structure stays.
 *
 * Phase 1 builds three (`built: true`). The rest are planned in docs/plans/WORLD_MAP_PLAN_2026-11-28.md.
 * Pure data: no three.js.
 */

export type AreaTypeId = "non-league-town" | "lower-league-town" | "championship-city" | "city-suburb" | "leafy-suburb" | "elite-estate";

export interface AreaStyle {
  /** Wall colours (hex), picked per building by its baked tint (0-7). Brick reds read warm at golden hour. */
  walls: string[];
  /** Share of walls that are smooth render (cream, white) rather than brick, 0-1. */
  render: number;
  roofs: string[];
  /** Tree count multiplier (garden and street trees), 0.5-1.6. */
  green: number;
  /** Doors (props), picked per house. */
  doors: string[];
  /** Ground colours. */
  lawn: string;
  /** Extra storey height for flats and shops (m). */
  storey: number;
}

export interface AreaType {
  id: AreaTypeId;
  name: string;
  /** Built in phase 1 (its chunks exist and the drive draws it). */
  built: boolean;
  /** Which baked chunk each district is cut from. */
  chunks: { home: string; centre: string; country: string };
  style: AreaStyle;
  /** The places on the map, as words for now (phase 2 docks real scenes). */
  stadium: string;
  compound: string;
}

const BRICK = ["#a5573f", "#9a5138", "#b0654a", "#8c4a36", "#b8735a", "#a86048", "#c08060", "#97503c"];

export const AREA_TYPES: Record<AreaTypeId, AreaType> = {
  "non-league-town": {
    id: "non-league-town", name: "Non-league town", built: false,
    chunks: { home: "town-terraces", centre: "town", country: "rural" },
    style: { walls: BRICK, render: 0.1, roofs: ["#5f6670", "#6a5048"], green: 0.8, doors: ["#2a3d5c", "#5c1f22", "#1f4a33", "#f0ede6"], lawn: "#93b06e", storey: 2.7 },
    stadium: "a small ground with one covered stand", compound: "a council pitch and a portakabin",
  },
  "lower-league-town": {
    id: "lower-league-town", name: "Lower-league market town", built: true,
    chunks: { home: "town-terraces", centre: "town", country: "rural" },
    style: { walls: ["#a5573f", "#b0654a", "#c4996a", "#9a5138", "#d8c9a8", "#b8735a", "#e6dcc8", "#a86048"], render: 0.2, roofs: ["#5f6670", "#7a4a38", "#666a70", "#6e4a3a"], green: 1.0, doors: ["#2a3d5c", "#5c1f22", "#1f4a33", "#f0ede6", "#3b3b3b"], lawn: "#93b06e", storey: 2.7 },
    stadium: "a tidy lower-league ground on the edge of town", compound: "a modest training ground: two pitches, a low building",
  },
  "championship-city": {
    id: "championship-city", name: "Championship city edge", built: false,
    chunks: { home: "suburb", centre: "suburb-parade", country: "rural" },
    style: { walls: BRICK, render: 0.25, roofs: ["#5f6670", "#7a4a38"], green: 0.9, doors: ["#2a3d5c", "#5c1f22", "#f0ede6"], lawn: "#8fae6c", storey: 2.8 },
    stadium: "a big bowl by the ring road", compound: "a training ground with a small indoor hall",
  },
  "city-suburb": {
    id: "city-suburb", name: "Big-city suburb", built: true,
    chunks: { home: "suburb", centre: "suburb-parade", country: "rural" },
    style: { walls: ["#a5573f", "#9a5138", "#b0654a", "#cfc4b4", "#8c4a36", "#bdb6a8", "#e8dcc4", "#97503c"], render: 0.3, roofs: ["#5a5f68", "#7a4a38", "#6b5a50", "#4f545c"], green: 0.9, doors: ["#2a3d5c", "#5c1f22", "#1f4a33", "#f0ede6", "#3b3b3b", "#6b6f75"], lawn: "#8fae6c", storey: 2.75 },
    stadium: "a city stadium a mile from the centre", compound: "the club's training centre",
  },
  "leafy-suburb": {
    id: "leafy-suburb", name: "Leafy Premier League suburb", built: true,
    chunks: { home: "leafy", centre: "leafy-centre", country: "rural" },
    style: { walls: ["#efe9df", "#e8dcc4", "#c4996a", "#f3efe6", "#b0654a", "#ddd3c0", "#e9e2d2", "#a86048"], render: 0.6, roofs: ["#4f545c", "#6e4a3a", "#5a5f68", "#7a4a38"], green: 1.5, doors: ["#1d2a3a", "#2b3d2c", "#efe9df", "#4a2a26", "#2a2a2a"], lawn: "#8fb468", storey: 2.9 },
    stadium: "a modern stadium off the motorway", compound: "a glass-fronted training centre behind gates",
  },
  "elite-estate": {
    id: "elite-estate", name: "Elite: gated estates", built: false,
    chunks: { home: "leafy", centre: "leafy-centre", country: "rural" },
    style: { walls: ["#f3efe6", "#efe9df", "#e8dcc4"], render: 0.9, roofs: ["#3f444c", "#4f545c"], green: 1.6, doors: ["#1d2a3a", "#2a2a2a"], lawn: "#8fb468", storey: 3.0 },
    stadium: "a landmark stadium", compound: "a gated glass training campus",
  },
};

export const AREA_TYPE_IDS = Object.keys(AREA_TYPES) as AreaTypeId[];
export const BUILT_AREA_TYPES = AREA_TYPE_IDS.filter((id) => AREA_TYPES[id].built);

/**
 * Which area a club lives in: by its size (0-100, the club sheets' `clubSize`, ../data/clubProfiles.ts) and
 * its division (0 = Premier League … 5 = Step 3). Planned types fall back to the nearest built one.
 */
export function areaTypeFor(clubSize: number | undefined, division: number): AreaTypeId {
  const size = clubSize ?? Math.max(5, 80 - division * 15);
  let want: AreaTypeId;
  if (division >= 4) want = "non-league-town";
  else if (division >= 2) want = "lower-league-town";
  else if (division === 1) want = size >= 55 ? "championship-city" : "lower-league-town";
  else want = size >= 85 ? "elite-estate" : size >= 60 ? "leafy-suburb" : "city-suburb";
  return builtOr(want);
}

/** A division's level for areaTypeFor (the career's division names, ../calendar.ts CareerDivision). */
export const DIVISION_LEVEL: Record<string, number> = {
  premier: 0, championship: 1, league_one: 2, league_two: 3, national_league: 4, national_league_north: 5, national_league_south: 5,
};

const FALLBACK: Record<AreaTypeId, AreaTypeId> = {
  "non-league-town": "lower-league-town", "lower-league-town": "lower-league-town", "championship-city": "city-suburb",
  "city-suburb": "city-suburb", "leafy-suburb": "leafy-suburb", "elite-estate": "leafy-suburb",
};
export const builtOr = (id: AreaTypeId): AreaTypeId => (AREA_TYPES[id].built ? id : FALLBACK[id]);
