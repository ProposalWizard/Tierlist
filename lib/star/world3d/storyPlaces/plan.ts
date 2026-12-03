/**
 * THE STORY PLACES — the plan (job N, 28 Nov 2026).
 *
 * Harry, 28 Nov: "You can BUILD rooms, drills, items in 3D for stories, they might not be perfect but then
 * we can pass over and perfect them … if a story leads to something, follow through."
 *
 * The rooms the stories talk in that had no 3D (the presentation review, part 5 piece 6, by scene count):
 * the kit / boot room (Den's chalk door), the physio room, a café, a hotel room, the team coach, a park
 * pitch and an away ground's tunnel. And the things a story BUILDS for good (./../../life/builds.ts): the
 * kit man's corner in your garden, the cage pitch in town, your mural, the kart track.
 *
 * Every place is a walk-around place on the world kit (people, camera D, the tap-walk, the card), run by
 * ./scene.ts and built by ./build.ts. This file is pure data and maths (no three.js), so
 * tests/star/storyPlaces.mts can walk it: the sizes, the solids, where each person stands (a SPOT), which
 * story place words open which place.
 *
 * Ground plan as every room in the kit (roomsPlan.ts): metres, x across (east +), z towards the door
 * (south +); a facing 0 looks south (+z), π north, π/2 east.
 */
import type { XZ } from "../../tapWalk";

export type StoryPlaceId =
  | "kit-room" | "physio-room" | "cafe" | "hotel-room" | "team-coach" | "park-pitch" | "away-tunnel"
  | "den-corner" | "cage-pitch" | "town-mural"
  // job S (key items): the rooms a key opens (./legendsRoom.ts builds them)
  | "old-club-room" | "legends-lounge";

/** An axis box on the floor a walk cannot cross: [x0, x1, z0, z1]. */
export type Solid = [number, number, number, number];

/** Where a person stands (or sits) for a story: his feet, his facing; `sit` = sits on that seat object. */
export interface Spot { at: XZ; yaw: number; sit?: string; what: string }

export type PlaceTime = "morning" | "day" | "evening" | "night";

export interface StoryPlace {
  id: StoryPlaceId;
  /** What the place is called on its card and the test page. */
  name: string;
  /** One plain line: what it is. */
  line: string;
  /** Indoors: a room with walls and a ceiling (W2, D2 half sizes, H height); outdoors: a patch of ground. */
  indoor: boolean;
  W2: number; D2: number; H: number;
  /** The door you came in by (indoors): its middle x on the south wall and its half width. Null: no door gap. */
  door: { x: number; w2: number } | null;
  /** Where you start, facing in. */
  you: { x: number; z: number; yaw: number };
  /** The furniture and walls you cannot walk through (the room's own walls are added by wallSolids). */
  solids: Solid[];
  /** Named spots for people. The FIRST is where the story's main person stands. */
  spots: Record<string, Spot>;
  /** The time of day it is usually lit for (a story moment can ask for another). */
  time: PlaceTime;
  /** Built by a story (an unlock id in lib/star/life/unlocks.ts) — absent for the rooms every career has. */
  unlock?: string;
  /** Where it would sit in the world (the 3D world chat joins it to a door: docs/handoffs/world3d-for-stories.md). */
  joins: string;
  /** What team-mates and pals wear here (staff wear the club's tracksuit): match kit at the club, their
   *  own clothes off it (a room-mate at 2 am in a match shirt read wrong, 28 Nov still). */
  wear: "kit" | "casual" | "tracksuit";
  /** A fixed camera for its talks, where the over-the-shoulder shot has no room (the coach's seats). */
  talkCam?: { cam: [number, number, number]; look: [number, number, number]; fov: number };
}

const PI = Math.PI;
const E = PI / 2, W = -PI / 2;

// ── KIT / BOOT ROOM ─────────────────────────────────────────────────────────
// Shelves of folded kit (west), the boot rack with its pegs (north), two washers and the kit man's coat hook
// (north-east), HIS door on the east wall with the chalk on it (a hundred out of a hundred: your name),
// a wicker hamper, the table in the middle with a mug and a roll of tape.
export const KIT_ROOM = {
  rack: [-3.0, 2.0, -3.2, -2.78] as Solid,
  shelves: [-3.6, -3.12, -2.5, 1.7] as Solid,
  washers: [2.95, 3.6, -3.2, -2.0] as Solid,
  hamper: [2.55, 3.3, 1.0, 1.75] as Solid,
  table: [-1.15, 0.55, -1.05, -0.3] as Solid,
  /** The chalk door: on the east wall, its middle z and half width. */
  chalkDoor: { z: -0.6, w2: 0.46, h: 2.05 },
  hook: [2.45, -3.05] as XZ,
};

// ── PHYSIO ROOM ─────────────────────────────────────────────────────────────
export const PHYSIO = {
  bed: [-1.95, -0.05, -1.3, -0.6] as Solid, bedTop: 0.68,
  bed2: [1.25, 3.15, 0.35, 1.05] as Solid,
  ice: [2.2, 3.35, -3.0, -1.85] as Solid,
  bars: [-3.5, -2.0, -3.2, -2.95] as Solid,
  sink: [-3.6, -3.1, 0.3, 1.9] as Solid,
};

// ── CAFÉ ────────────────────────────────────────────────────────────────────
export const CAFE = {
  counter: [-3.7, 0.7, -2.75, -2.0] as Solid, counterTop: 1.0,
  /** Round tables (middle, radius); two chairs each, east and west of it. */
  tables: [[1.7, -1.3], [3.1, 0.9], [-2.6, 0.5], [0.4, 1.2]] as XZ[], tableR: 0.42,
  chairOff: 0.85,
};

// ── HOTEL ROOM (the team hotel: two singles) ───────────────────────────────
export const HOTEL = {
  bedA: [-2.55, -1.15, -3.6, -1.55] as Solid,
  bedB: [0.55, 1.95, -3.6, -1.55] as Solid,
  bedside: [-0.75, 0.15, -3.6, -3.05] as Solid,
  desk: [2.45, 3.0, -0.8, 1.2] as Solid,
  chair: [-3.0, -2.15, 1.55, 2.4] as Solid,
  case: [1.0, 1.6, -0.9, -0.55] as Solid,
  bedTop: 0.52,
};

// ── TEAM COACH (inside: the aisle runs north from the front door by the driver) ─
export const COACH = {
  rows: [3.0, 2.15, 1.3, 0.45, -0.4, -1.25, -2.1, -2.95, -3.8, -4.65] as number[],
  /** A seat's middle x either side of the aisle (a pair: inner, outer), its top. */
  seatX: [0.62, 1.07], seatY: 0.5, aisle: 0.36,
  /** The table in the middle (the card school), between rows 4 and 5, both sides. */
  table: { z0: -1.0, z1: -0.65 },
};
const coachRowSolids = (): Solid[] => COACH.rows.flatMap((z): Solid[] => [[-1.3, -COACH.aisle - 0.02, z - 0.28, z + 0.3], [COACH.aisle + 0.02, 1.3, z - 0.28, z + 0.3]]);

// ── PARK PITCH (the rec: a council pitch, goals with no nets, the hedge, the bench) ─
export const PARK = {
  /** The pitch's half size and its goals' half width (a small-sided pitch: 30 × 20 m). */
  P2: [15, 9.5] as [number, number], goal2: 1.85, goalH: 1.85,
  bench: [-6.2, 12.2] as XZ, bin: [-4.9, 12.35] as XZ,
  trees: [[-19, -12], [-21, 4], [-18, 13], [19, -11.5], [21, 2], [18.5, 12.5], [-8, -15], [7, -15.5], [0.5, -16.5]] as XZ[],
};

// ── AWAY TUNNEL (from the away dressing room up the steps to the pitch, north) ─
export const TUNNEL = {
  /** The steps up to the pitch: they start at this z (north of it is the light). */
  stepsZ: -5.6,
  doors: [{ side: -1, z: 4.2, word: "AWAY" }, { side: 1, z: 1.6, word: "HOME" }, { side: -1, z: -0.8, word: "OFFICIALS" }] as { side: -1 | 1; z: number; word: string }[],
};

// ── DEN'S CORNER (your garden's corner: the goal, the bag, the tyre on the bar, the chalk on the shed) ─
export const CORNER = {
  goal: { x: -2.2, z: -4.6, w2: 1.5, h: 1.6 },
  bag: [1.4, -2.4] as XZ, cone: [0.2, 0.4] as XZ,
  shed: [3.4, 6.2, -6.5, -4.3] as Solid,
  bench: [4.6, 1.5] as XZ,
};

// ── THE CAGE PITCH (a town cage: the fence, the turf, two goals, the floodlights, the plaque on the gate) ─
export const CAGE = {
  C2: [10, 6] as [number, number], goal2: 1.5, goalH: 1.2,
  gateX: 0, gate2: 0.8,
};

// ── THE MURAL (the gable end on the drive to training) ─────────────────────
export const MURAL = {
  wallZ: -4.5, wallW2: 5.5, wallH: 9.5,
  road: [1.2, 7.2] as [number, number],
};

// ── THE OLD CLUB ROOM (job S: the brass key opens it): locked since the old lads retired. A strip of old
// corridor (south, where you stand with the key) and the room through its door: the honours board over the
// fireplace (north), the long oak table and its chairs, the trophy cabinet (west), the old team photographs and
// the sideboard (east), two leather armchairs by the fire.
export const OLD_ROOM = {
  /** The wall between the corridor and the room, and its door (closed and locked until show "unlock"). */
  wallZ: 2.6, door: { x: 0, w2: 0.55, h: 2.2 },
  table: [-1.35, 1.35, -1.0, 0.1] as Solid, tableTop: 0.76,
  chairsZ: [-1.38, 0.48] as [number, number],
  cabinet: [-3.8, -3.3, -3.0, 0.0] as Solid,
  hearth: [-0.85, 0.85, -4.2, -3.8] as Solid,
  arm: [[-2.4, -3.15], [2.4, -3.15]] as XZ[],
  sideboard: [3.3, 3.8, -1.7, 0.9] as Solid,
};

// ── THE LEGENDS' LOUNGE (job S: the stopped watch opens it): the matchday lounge where the old players sit.
// The long window onto the pitch (north), the bar (east), three round tables with leather chairs, framed shirts
// on the west wall, the steward at the door (south-west).
export const LOUNGE = {
  bar: [3.85, 4.6, -2.6, 1.6] as Solid, barTop: 1.05,
  tables: [[-2.3, -1.5], [0.6, -2.0], [-0.9, 1.1]] as XZ[], tableR: 0.5,
  chairOff: 0.95,
  door: { x: -2.8, w2: 0.6 },
};
const tableSolid = ([x, z]: XZ, r: number): Solid => [x - r, x + r, z - r, z + r];

export const STORY_PLACES: Record<StoryPlaceId, StoryPlace> = {
  "kit-room": {
    id: "kit-room", wear: "kit", name: "The kit room", line: "Shelves of kit, the boot rack, his kettle, and his door with the chalk on it.",
    indoor: true, W2: 3.6, D2: 3.2, H: 2.7, door: { x: 0, w2: 0.6 }, you: { x: 0.2, z: 2.0, yaw: PI },
    solids: [KIT_ROOM.rack, KIT_ROOM.shelves, KIT_ROOM.washers, KIT_ROOM.hamper, KIT_ROOM.table],
    spots: {
      hook: { at: [2.15, -2.2], yaw: W + 0.35, what: "by his coat hook" },
      door: { at: [2.95, 0.3], yaw: 2.45, what: "beside the chalk door, chalk in hand" },
      table: { at: [-0.3, 0.25], yaw: PI, what: "at the table" },
      rack: { at: [-1.2, -2.25], yaw: PI, what: "at the boot rack" },
      you: { at: [0.85, -1.3], yaw: E, what: "where you stand to talk" },
    },
    time: "morning", joins: "the compound's reception (a door off it), or the dressing room",
  },
  "physio-room": {
    id: "physio-room", wear: "kit", name: "The physio room", line: "The treatment bed, the ice bath, the wall bars and the tape.",
    indoor: true, W2: 3.6, D2: 3.2, H: 2.8, door: { x: 0.8, w2: 0.6 }, you: { x: 0.8, z: 2.0, yaw: PI },
    solids: [PHYSIO.bed, PHYSIO.bed2, PHYSIO.ice, PHYSIO.bars, PHYSIO.sink],
    spots: {
      bed: { at: [0.35, -0.95], yaw: W, what: "at the treatment bed" },
      ice: { at: [1.75, -2.4], yaw: E, what: "by the ice bath" },
      sink: { at: [-2.6, 1.05], yaw: W, what: "at the sink" },
      you: { at: [-1.0, -0.8], yaw: 0, sit: "treatment-bed", what: "sat on the bed" },
    },
    time: "morning", joins: "the compound's reception (a door off it)",
  },
  cafe: {
    id: "cafe", wear: "casual", name: "The café", line: "A corner café: the counter, the coffee machine, four little tables, the street outside.",
    indoor: true, W2: 4.2, D2: 3.4, H: 3.0, door: { x: -2.6, w2: 0.55 }, you: { x: -2.6, z: 2.3, yaw: PI },
    solids: [CAFE.counter, ...CAFE.tables.map(([x, z]): Solid => [x - CAFE.tableR, x + CAFE.tableR, z - CAFE.tableR, z + CAFE.tableR])],
    spots: {
      table: { at: [CAFE.tables[0][0] + CAFE.chairOff, CAFE.tables[0][1]], yaw: W, sit: "chair-0-e", what: "at a table by the window" },
      counter: { at: [-1.4, -3.08], yaw: 0, what: "behind the counter" },
      you: { at: [CAFE.tables[0][0] - CAFE.chairOff, CAFE.tables[0][1]], yaw: E, sit: "chair-0-w", what: "across the table" },
    },
    time: "day", joins: "the street (Street3D): a shop front",
  },
  "hotel-room": {
    id: "hotel-room", wear: "casual", name: "The team hotel", line: "Two single beds, the city through the window, the kettle on the desk. Two in the morning.",
    indoor: true, W2: 3.0, D2: 3.6, H: 2.6, door: { x: 1.6, w2: 0.5 }, you: { x: 1.6, z: 2.4, yaw: PI },
    solids: [HOTEL.bedA, HOTEL.bedB, HOTEL.bedside, HOTEL.desk, HOTEL.chair, HOTEL.case],
    spots: {
      bed: { at: [0.72, -2.3], yaw: W, sit: "bed-b", what: "sat on the other bed" },
      window: { at: [-0.3, -2.55], yaw: PI, what: "at the window" },
      you: { at: [-1.32, -2.3], yaw: E, sit: "bed-a", what: "sat on your bed" },
    },
    time: "night", joins: "an away trip (the coach, then the hotel)",
  },
  "team-coach": {
    id: "team-coach", wear: "tracksuit", name: "The team coach", line: "The aisle, the seats in pairs, the card school at the table, the motorway going past.",
    indoor: true, W2: 1.3, D2: 5.6, H: 2.25, door: null, you: { x: 0, z: 4.4, yaw: PI },
    solids: [...coachRowSolids(), [-1.3, -1.25, 3.7, 5.6], [0.9, 1.3, 3.7, 5.6]],
    spots: {
      seat: { at: [-COACH.seatX[0], COACH.rows[3]], yaw: 0, sit: "row-3-w", what: "in the seat across the aisle" },
      back: { at: [COACH.seatX[0], COACH.rows[8]], yaw: 0, sit: "row-8-e", what: "at the back" },
      aisle: { at: [0, COACH.rows[3] - 0.35], yaw: PI, what: "in the aisle" },
      you: { at: [COACH.seatX[0], COACH.rows[3]], yaw: 0, sit: "row-3-e", what: "in your seat" },
    },
    time: "day", joins: "the drive to an away game (the coach in the car park)",
    // from the aisle two rows in front, high over the seat backs, looking back down at the two of you
    talkCam: { cam: [0, 1.85, COACH.rows[3] + 1.75], look: [0, 0.95, COACH.rows[3]], fov: 62 },
  },
  "park-pitch": {
    id: "park-pitch", wear: "casual", name: "The park pitch", line: "The rec: a council pitch, goals with no nets, the hedge and the bench.",
    indoor: false, W2: 23, D2: 17, H: 0, door: null, you: { x: -2, z: 12.6, yaw: PI },
    solids: [[PARK.bench[0] - 0.9, PARK.bench[0] + 0.9, PARK.bench[1] - 0.3, PARK.bench[1] + 0.35], [PARK.bin[0] - 0.25, PARK.bin[0] + 0.25, PARK.bin[1] - 0.25, PARK.bin[1] + 0.25], ...PARK.trees.map(([x, z]): Solid => [x - 0.4, x + 0.4, z - 0.4, z + 0.4]), [-23, 23, -17, -16], [-23, -22, -17, 17], [22, 23, -17, 17]],
    spots: {
      bench: { at: [-5.6, 11.4], yaw: E, what: "by the bench" },
      goal: { at: [-13.4, 0.6], yaw: E, what: "in the goal" },
      centre: { at: [0.6, 0.2], yaw: 0, what: "on the centre spot" },
      you: { at: [-4.4, 11.0], yaw: W, what: "on the touchline" },
    },
    time: "evening", unlock: undefined, joins: "the drive (a stop in town), or the street",
  },
  "away-tunnel": {
    id: "away-tunnel", wear: "kit", name: "The away tunnel", line: "Their tunnel: the away dressing room, the painted walls, the steps up into the noise.",
    indoor: true, W2: 1.6, D2: 6.6, H: 2.6, door: null, you: { x: -0.3, z: 5.4, yaw: PI },
    solids: [],
    spots: {
      steward: { at: [1.05, -4.9], yaw: W - 0.4, what: "at the top of the tunnel" },
      wall: { at: [-1.15, -1.9], yaw: E, what: "against the wall" },
      you: { at: [0.1, -1.4], yaw: W + 0.25, what: "in the tunnel" },
    },
    time: "evening", joins: "an away match day (after the coach)",
  },
  "den-corner": {
    id: "den-corner", wear: "casual", name: "The hundred-balls corner", line: "His ball bag, a cone, a goal with a tyre on the bar, and the chalk on your shed.",
    indoor: false, W2: 7, D2: 7, H: 0, door: null, you: { x: 0.5, z: 4.4, yaw: PI },
    solids: [CORNER.shed, [CORNER.goal.x - CORNER.goal.w2 - 0.15, CORNER.goal.x + CORNER.goal.w2 + 0.15, CORNER.goal.z - 0.9, CORNER.goal.z + 0.1], [CORNER.bag[0] - 0.3, CORNER.bag[0] + 0.3, CORNER.bag[1] - 0.3, CORNER.bag[1] + 0.3], [CORNER.bench[0] - 0.3, CORNER.bench[0] + 0.35, CORNER.bench[1] - 0.95, CORNER.bench[1] + 0.95]],
    spots: {
      bag: { at: [1.6, -1.6], yaw: PI + 0.4, what: "at the ball bag" },
      shed: { at: [4.6, -3.7], yaw: PI, what: "at the shed door" },
      you: { at: [0.7, -0.6], yaw: PI - 0.6, what: "on the lawn" },
    },
    time: "evening", unlock: "hundred-balls-corner", joins: "your garden (Garden3D): its far corner",
  },
  "cage-pitch": {
    id: "cage-pitch", wear: "casual", name: "The cage pitch", line: "A town cage: the fence, the turf, two goals, the floodlights, your name on the plaque.",
    indoor: false, W2: 15, D2: 11, H: 0, door: null, you: { x: 0, z: 8.6, yaw: PI },
    // the fence round the cage, its gate's gap on the south side (x -0.8..0.8)
    solids: [[-CAGE.C2[0] - 0.1, CAGE.C2[0] + 0.1, -CAGE.C2[1] - 0.1, -CAGE.C2[1] + 0.1], [-CAGE.C2[0] - 0.1, -CAGE.C2[0] + 0.1, -CAGE.C2[1], CAGE.C2[1]], [CAGE.C2[0] - 0.1, CAGE.C2[0] + 0.1, -CAGE.C2[1], CAGE.C2[1]],
      [-CAGE.C2[0] - 0.1, CAGE.gateX - CAGE.gate2, CAGE.C2[1] - 0.1, CAGE.C2[1] + 0.1], [CAGE.gateX + CAGE.gate2, CAGE.C2[0] + 0.1, CAGE.C2[1] - 0.1, CAGE.C2[1] + 0.1]],
    spots: {
      gate: { at: [1.5, 7.0], yaw: W + 0.3, what: "at the gate" },
      centre: { at: [0.6, -0.4], yaw: PI, what: "on the turf" },
      // the town's kids on it (3 Dec 2026: what it was built for), one by the far goal
      goalmouth: { at: [-2.2, -2.8], yaw: 0.35, what: "by the far goal" },
      you: { at: [-0.4, 6.9], yaw: E - 0.2, what: "by the plaque" },
    },
    time: "evening", unlock: "cage-pitch", joins: "the street / the drive into town: a turning onto the estate",
  },
  "town-mural": {
    id: "town-mural", wear: "casual", name: "Your mural", line: "Your face on the gable end of the last house before the training ground.",
    indoor: false, W2: 14, D2: 9, H: 0, door: null, you: { x: 1.5, z: 5.4, yaw: PI + 0.15 },
    solids: [[-MURAL.wallW2, MURAL.wallW2, MURAL.wallZ - 3.5, MURAL.wallZ], [-14, -MURAL.wallW2 - 1.2, MURAL.wallZ - 3.5, MURAL.wallZ - 0.6], [MURAL.wallW2 + 1.2, 14, MURAL.wallZ - 3.5, MURAL.wallZ - 0.6]],
    spots: {
      wall: { at: [-1.6, -3.3], yaw: 0.35, what: "under the mural" },
      you: { at: [-0.4, -2.1], yaw: PI + 0.5, what: "on the pavement" },
    },
    time: "day", unlock: "town-mural", joins: "the drive to training (Drive3D): the last turning before the gate",
  },
  "old-club-room": {
    id: "old-club-room", wear: "casual", name: "The old club room", line: "Locked since the old lads retired: the honours board, the long table, the cabinet, the photographs.",
    indoor: true, W2: 3.8, D2: 4.2, H: 2.9, door: null, you: { x: 0, z: 3.55, yaw: PI },
    solids: [[OLD_ROOM.table[0] - 0.2, OLD_ROOM.table[1] + 0.2, OLD_ROOM.chairsZ[0] - 0.25, OLD_ROOM.chairsZ[1] + 0.25], OLD_ROOM.cabinet, OLD_ROOM.hearth, OLD_ROOM.sideboard,
      ...OLD_ROOM.arm.map(([x, z]): Solid => [x - 0.42, x + 0.42, z - 0.42, z + 0.42]),
      // the wall between the corridor and the room (the door's gap stays open to a walk: the door is only shut before the key)
      [-3.8, OLD_ROOM.door.x - OLD_ROOM.door.w2, OLD_ROOM.wallZ - 0.06, OLD_ROOM.wallZ + 0.06], [OLD_ROOM.door.x + OLD_ROOM.door.w2, 3.8, OLD_ROOM.wallZ - 0.06, OLD_ROOM.wallZ + 0.06]],
    spots: {
      board: { at: [0.95, -3.2], yaw: 0.3, what: "under the honours board" },
      corridor: { at: [1.05, 3.45], yaw: W - 0.5, what: "beside you in the corridor" },
      cabinet: { at: [-2.75, -1.4], yaw: W, what: "at the trophy cabinet" },
      door: { at: [0.75, 1.9], yaw: PI, what: "just inside the door" },
      you: { at: [-0.25, -3.0], yaw: E - 0.2, what: "by the fire" },
    },
    time: "evening", unlock: "old-club-room", joins: "the stadium's old corridor (a door off reception for now): opened by the brass key",
  },
  "legends-lounge": {
    id: "legends-lounge", wear: "casual", name: "The legends' lounge", line: "The matchday lounge where the old players sit: the window on the pitch, the bar, the framed shirts.",
    indoor: true, W2: 4.6, D2: 3.8, H: 3.0, door: { x: LOUNGE.door.x, w2: LOUNGE.door.w2 }, you: { x: LOUNGE.door.x, z: 3.1, yaw: PI },
    solids: [LOUNGE.bar, ...LOUNGE.tables.map((t) => tableSolid(t, LOUNGE.tableR))],
    spots: {
      table: { at: [LOUNGE.tables[0][0] - LOUNGE.chairOff, LOUNGE.tables[0][1]], yaw: E, sit: "chair-0-w", what: "at his table" },
      lad1: { at: [LOUNGE.tables[1][0] - LOUNGE.chairOff, LOUNGE.tables[1][1]], yaw: E, sit: "chair-1-w", what: "at the window table" },
      lad2: { at: [LOUNGE.tables[1][0] + LOUNGE.chairOff, LOUNGE.tables[1][1]], yaw: W, sit: "chair-1-e", what: "at the window table" },
      steward: { at: [LOUNGE.door.x + 0.95, 2.9], yaw: W - 0.4, what: "at the door" },
      bar: { at: [3.3, -0.6], yaw: E, what: "at the bar" },
      you: { at: [LOUNGE.tables[0][0] + LOUNGE.chairOff, LOUNGE.tables[0][1]], yaw: W, sit: "chair-0-e", what: "across his table" },
    },
    time: "evening", unlock: "legends-lounge", joins: "the stadium on a matchday (the players' lounge): opened by the stopped watch",
  },
};

export const STORY_PLACE_IDS = Object.keys(STORY_PLACES) as StoryPlaceId[];

/** The walls as solids (indoors; the door's gap in the south wall). */
export function wallSolids(p: StoryPlace): Solid[] {
  if (!p.indoor) return [[-p.W2 - 1, -p.W2, -p.D2 - 1, p.D2 + 1], [p.W2, p.W2 + 1, -p.D2 - 1, p.D2 + 1], [-p.W2 - 1, p.W2 + 1, -p.D2 - 1, -p.D2], [-p.W2 - 1, p.W2 + 1, p.D2, p.D2 + 1]];
  const d = p.door;
  const south: Solid[] = d ? [[-p.W2 - 1, d.x - d.w2, p.D2, p.D2 + 1], [d.x + d.w2, p.W2 + 1, p.D2, p.D2 + 1]] : [[-p.W2 - 1, p.W2 + 1, p.D2, p.D2 + 1]];
  return [[-p.W2 - 1, -p.W2, -p.D2 - 1, p.D2 + 1], [p.W2, p.W2 + 1, -p.D2 - 1, p.D2 + 1], [-p.W2 - 1, p.W2 + 1, -p.D2 - 1, -p.D2], ...south];
}

/** Every solid of a place: its furniture and its walls. */
export const allSolids = (p: StoryPlace): Solid[] => [...wallSolids(p), ...p.solids];

/** Is a point (with a body's radius) clear of every solid and inside the place? */
export function clearAt(p: StoryPlace, at: XZ, r = 0.3): boolean {
  const [x, z] = at;
  if (x < -p.W2 + r || x > p.W2 - r || z < -p.D2 + r || z > p.D2 - r) return false;
  return !p.solids.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r);
}

// ── Which story place words open which place ───────────────────────────────

/**
 * A story's place word (the beat's `place`, e.g. "compound:kit-room") → the 3D place it talks in. Only the
 * words this job builds; every other word goes where it went before (the scene map: job H's places.ts).
 * The count after each is how many beats used it on 28 Nov 2026 (all 217 stories).
 */
export const PLACE_WORDS: Record<string, StoryPlaceId> = {
  "compound:kit-room": "kit-room", "club:kit-room": "kit-room", // 3 + 2
  "compound:boot-room": "kit-room", "club:boot-room": "kit-room", // 6 + 2
  "compound:physio-room": "physio-room", "club:physio-room": "physio-room", "stadium:physio-room": "physio-room", // 7 + 2 + 1
  "town:cafe": "cafe", // 8
  "away:hotel": "hotel-room", "away:hotel-room": "hotel-room", // 8 + 1
  "away:coach": "team-coach", "driving:coach": "team-coach", // 3 + 2
  "park:pitch": "park-pitch", "town:rec": "park-pitch", "town:works-ground": "park-pitch", // 1 + 6 + 1
  "away:stadium": "away-tunnel", "away:ground": "away-tunnel", "ground:tunnel": "away-tunnel", // 2 + 1 + 1
  "town:cage-pitch": "cage-pitch", // 2
  "home:garden": "den-corner", // 1 (the hundred-balls corner is in your garden)
  // job S: the rooms the key items open
  "club:old-club-room": "old-club-room", "stadium:old-club-room": "old-club-room",
  "stadium:legends-lounge": "legends-lounge", "stadium:lounge": "legends-lounge", // 0 + 4 (the old players' tea, the-stopped-watch)
};

/** The 3D story place for a beat's place word, or null (it plays where it did before). */
export function storyPlaceFor(word: string | undefined | null): StoryPlaceId | null {
  if (!word) return null;
  return PLACE_WORDS[word] ?? null;
}

/**
 * Who stands where: a story's cast role → the spot he takes in a place (the first spot when the role has
 * none of its own). The kit man by his hook, the physio at the bed; a team-mate on the coach across the aisle.
 */
export const ROLE_SPOT: Partial<Record<StoryPlaceId, Record<string, string>>> = {
  "kit-room": { kitman: "hook", legend: "rack", coach: "table" },
  "physio-room": { physio: "bed" },
  cafe: { counter: "counter" },
  "hotel-room": {},
  "team-coach": {},
  "park-pitch": { pal: "bench" },
  "away-tunnel": { referee: "steward", rival: "wall" },
  "den-corner": { kitman: "bag" },
  "cage-pitch": { legend: "gate", pal: "gate" },
  "town-mural": { fan: "wall" },
  "old-club-room": { legend: "board" },
  "legends-lounge": { legend: "table", host: "table" },
};

/** The spot for a person in a place: his role's own spot, else the place's first (the story's main person). */
export function spotFor(place: StoryPlaceId, role: string | undefined, i = 0): string {
  const own = role ? ROLE_SPOT[place]?.[role] : undefined;
  if (own) return own;
  const names = Object.keys(STORY_PLACES[place].spots).filter((s) => s !== "you");
  return names[Math.min(i, names.length - 1)];
}
