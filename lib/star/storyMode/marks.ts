/**
 * WHERE THE STORY HAPPENS: a place and a light of the script → a real 3D place and its light; a mark of the script →
 * where somebody stands and which way. Pure. Test: tests/star/storyStage.mts.
 *
 * The story's own places (lib/star/cutscene/presets/storyLocations*.ts) name their marks as the script does. The game's
 * older places do not know the script, so theirs are written here. Metres, y up; degrees, 0 faces +z, 90 faces +x.
 */
import { LOCATIONS, type LocationPreset } from "../cutscene/presets/locations";
import type { LocationId, MoodId, Vec3 } from "../cutscene/types";
import type { StoryMood, StoryPlace } from "./types";

/** Somewhere to be. `seat`: he sits here (on what). */
export interface Spot { pos: Vec3; yaw: number; seat?: Seat }
export type Seat = "chair" | "car" | "ground";

/** The 3D places that will do for a place of the script, the right one first. */
const PLACES: Record<StoryPlace, string[]> = {
  rec: ["rec"], cage: ["cage", "training-ground"], carwash: ["carwash", "street"], busstop: ["busstop", "street"],
  street: ["terrace", "street"], "car-park": ["carpark", "street"], van: ["van", "car"], kitchen: ["kitchen", "lounge"],
  office: ["gaffer-office", "office"], lounge: ["front-room", "lounge"], pub: ["feathers", "pub"],
  tunnel: ["city-tunnel", "tunnel"], pitch: ["pitch"], "dressing-room": ["city-dressing-room", "dressing-room"], "press-room": ["city-press-room", "press-room"], "training-ground": ["city-training", "training-ground"], canteen: ["city-canteen", "canteen"],
};
const INSIDE = new Set<StoryPlace>(["kitchen", "office", "lounge", "pub", "dressing-room", "press-room", "canteen"]);

export interface StorySet {
  location: LocationId; mood: MoodId;
  /** The place the script means has not been built: this one stands in for it. */
  instead: boolean;
}
const locationOf = (id: string): LocationPreset | undefined => (LOCATIONS as Record<string, LocationPreset | undefined>)[id];

/** The 3D place and light for a scene. */
export function setFor(place: StoryPlace, mood: StoryMood): StorySet {
  const names = PLACES[place] ?? [], found = names.find((n) => locationOf(n)) ?? "training-ground";
  return { location: found as LocationId, mood: moodFor(place, mood), instead: found !== names[0] };
}
function moodFor(place: StoryPlace, m: StoryMood): MoodId {
  if (place === "tunnel") return m === "floodlit" || m === "night" ? "floodlit-night" : "overcast";
  if (INSIDE.has(place)) return m === "indoor-cool" || m === "overcast" ? "interior-cool" : m === "night" || m === "dawn" || m === "golden" || m === "indoor-warm" ? "interior-warm" : "interior-cool";
  const ground = place === "pitch" || place === "training-ground";
  switch (m) {
    case "rain": return "rain-day";
    case "overcast": return place === "training-ground" ? "clear-cold" : place === "carwash" ? "wet-sun" : "overcast";
    case "dawn": return "dawn";
    case "golden": return "low-sun";
    case "night": return ground ? "floodlit-night" : "street-night";
    case "floodlit": return "floodlit-night";
    case "indoor-warm": return "interior-warm";
    case "indoor-cool": return "interior-cool";
    default: return ground ? "golden-hour" : "day";
  }
}

const s = (x: number, z: number, yaw: number, more: { y?: number; seat?: Seat } = {}): Spot => ({ pos: [x, more.y ?? 0, z], yaw, ...(more.seat ? { seat: more.seat } : null) });

/** Marks the older places do not have. */
const MORE: Record<string, Record<string, Spot>> = {
  // a goal at each end of z, the near one at z 0; the dugouts and the tunnel on the −x side
  pitch: {
    centre: s(0, 52.5, 225), near: s(-1.1, 51.6, 60), stand: s(-36.5, 50, 90),
    spot: s(0, 11, 180), box: s(-1.2, 17.4, 180), box2: s(1.3, 18.2, 200), box3: s(2.6, 17.2, 230), ground: s(0.2, 12.6, 20, { seat: "ground" }),
    halfway: s(-31.5, 52.5, 90), halfway2: s(-30.4, 53.2, 215), rowf: s(-37.5, 56, 90),
    circle: s(-3.5, 52.5, 90), circle2: s(-2.2, 55.2, 140), circle3: s(0, 48.8, 0), circle4: s(1.3, 49.4, 330),
    line: s(-33, 50.6, 90), line2: s(-34.4, 51.4, 90), line3: s(-33, 49.3, 80),
    touchline: s(-33.6, 46, 90), touchline2: s(-34.6, 58, 100), centre2: s(1.15, 53.0, 250), centre3: s(-1.4, 54.4, 160),
  },
  "training-ground": {
    gate: s(-8.6, 6.2, 128), road: s(-7.2, 5.3, 300), halfway: s(0, 0, 160), spot: s(1.3, -1.6, 330), group: s(-3.4, -2.6, 60),
    fence: s(-8.4, 0.6, 90), pitch: s(-2.4, 3.4, 60), path: s(-1.3, 4.1, 235),
  },
  street: { pavement: s(3.4, 1.6, 300), wall: s(2.2, 2.4, 110), door: s(5, 3, 270), kerb: s(3.2, 4.2, 200), garage: s(5.2, -3, 90), bench: s(2.6, 0.6, 270, { seat: "chair" }), bench2: s(2.6, 1.4, 270, { seat: "chair" }), car: s(4.2, 6, 200), van: s(4.2, 6, 200), "car-park": s(3, 4.6, 40), bay: s(2.4, 1, 270), hut: s(5.2, 0.4, 270), bonnet: s(3, 2.6, 200) },
  car: { driver: s(-0.36, 0, 0, { seat: "car" }), passenger: s(0.36, 0, 0, { seat: "car" }), middle: s(0, -0.05, 0, { seat: "car" }) },
  lounge: { sofa: s(-0.42, -1.45, 0, { seat: "chair" }), armchair: s(0.52, -1.45, 0, { seat: "chair" }), door: s(1.9, 1.9, 215), table: s(-0.42, -1.45, 0, { seat: "chair" }), stool: s(0.52, -1.45, 0, { seat: "chair" }), chair: s(0.52, -1.45, 0, { seat: "chair" }), "stool-back": s(1.5, 0.3, 235), kettle: s(1.5, 0.3, 235) },
  office: { desk: s(0, -0.72, 0, { seat: "chair" }), chair: s(0, 0.72, 180, { seat: "chair" }), window: s(-1.2, -1.5, 40), corner: s(1.6, -1.4, 300) },
  pub: { table: s(0, -0.72, 0, { seat: "chair" }), chair: s(0, 0.72, 180, { seat: "chair" }), table2: s(-1.5, 0.2, 90, { seat: "chair" }), bar: s(-1.1, -1.7, 60), bar2: s(-0.1, -1.5, 290), behind: s(-1.6, -2.4, 0) },
  tunnel: { line: s(-0.55, 8.35, 0), front: s(-0.55, 9.6, 0), line2: s(-0.55, 7.1, 0), wall: s(1.15, 9.0, 270), off: s(0, -1, 0), steps: s(0.5, 12.2, 200) },
  "dressing-room": { door: s(0, 2.9, 180), bench: s(-2.3, 2, 90, { seat: "chair" }), bench2: s(2.3, 0.6, 270, { seat: "chair" }), "bench-end": s(2.3, 2, 270, { seat: "chair" }), peg: s(-2.0, 0.6, 270), board: s(0, -1.9, 0), table: s(0.4, -0.4, 120) },
  "press-room": { table: s(-0.45, -0.62, 0, { seat: "chair" }), side: s(1.4, -0.55, 350, { seat: "chair" }), front: s(-0.9, 3.1, 180), front2: s(1.3, 3.9, 190) },
  canteen: { machine: s(-1, -2.05, 180), door: s(0, 3.6, 180) },
  cage: {},
};
/** On a seat, by the mark's own name, in the story's places. */
const SEATS: Record<string, string[]> = {
  kitchen: ["table", "stool", "chair"], van: ["driver", "middle", "passenger"], "gaffer-office": ["desk", "chair"], "front-room": ["sofa", "armchair"], feathers: ["table", "table2", "chair", "bar"], "city-dressing-room": ["bench", "bench2", "bench-end"], "city-press-room": ["table", "side"],
  "dressing-room": ["bench", "bench2", "bench-end"], "press-room": ["table", "side"], busstop: ["bench", "bench2"],
};

/** Where a mark is, in this 3D place; null: it has no such mark. */
export function spotOf(location: string, mark: string): Spot | null {
  const L = locationOf(location), mine = MORE[location]?.[mark], m = L?.marks[mark];
  // (the pitch already has a "spot" and a "centre", facing the other way: the story's own are used)
  if (mine && (!m || location === "pitch" || location === "training-ground")) return mine;
  if (!m) return null;
  const seat = SEATS[location]?.includes(mark) || mark.endsWith(".seat");
  return { pos: [...m.pos] as Vec3, yaw: ((m.yaw ?? 0) * 180) / Math.PI, ...(seat ? { seat: location === "van" || location === "car" ? "car" as const : "chair" as const } : null) };
}

const RAD = Math.PI / 180;
/** Degrees, −180..180. */
export const turn = (a: number): number => { const x = ((a + 180) % 360 + 360) % 360 - 180; return x === -180 ? 180 : x; };
/** The way from a to b, degrees. */
export const wayTo = (a: Vec3, b: Vec3): number => (Math.atan2(b[0] - a[0], b[2] - a[2]) / RAD + 360) % 360;
export const step = (p: Vec3, yaw: number, d: number): Vec3 => [p[0] + Math.sin(yaw * RAD) * d, p[1], p[2] + Math.cos(yaw * RAD) * d];
export const far = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** The way the camera looks, seen from its own side of everybody: it stays on that side all scene. */
export function sideOf(location: string): number {
  const e = locationOf(location)?.establish;
  return e ? wayTo(e.pos as Vec3, e.look as Vec3) : 180;
}

/** How near two people stand to talk. */
export const TALK_GAP = 1.15;

/** Next to somebody who already stands on the mark (the script sends two people to one mark: "you go over to Dad").
 *  `from`: he comes from there, so he stops on that side. */
export function beside(at: Spot, from: Vec3 | null, taken: Vec3[], side: number, gap = TALK_GAP): Spot {
  // on the line across the camera's view, so neither stands behind the other; then a little in front or behind
  const ways = [side + 90, side - 90, side + 60, side - 60, side + 120, side - 120, side, side + 180];
  let best: Vec3 | null = null, cost = Infinity;
  for (const w of ways) {
    const p = step(at.pos, w, gap);
    if (taken.some((q) => far(p, q) < 0.85)) continue;
    const c = (from ? far(p, from) * 0.35 : 0) + Math.abs(Math.cos((w - side) * RAD)) * 1.2;
    if (c < cost) { cost = c; best = p; }
  }
  return { pos: best ?? step(at.pos, side + 90, gap), yaw: at.yaw };
}

/** Standing and talking: turned to each other, still a little open to where the mark looks (and the camera). */
export function towards(me: Vec3, him: Vec3, own: number, open = 0.32): number {
  const to = wayTo(me, him), off = turn(own - to);
  return to + Math.max(-46, Math.min(46, off * open));
}
