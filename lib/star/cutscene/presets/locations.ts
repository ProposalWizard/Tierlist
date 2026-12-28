/**
 * LOCATION PRESETS — the data half of each set (the 3D half is
 * locations3d.ts). Every set has named MARKS (where people stand, sit, where
 * props rest), a default mood, and a "line": the axis two people usually
 * face along, so the cameras keep to one side of it (the 180° rule).
 *
 * Metres, y up, yaw in radians (0 faces +z). Each set's own origin.
 */
import type { LocationId, MoodId, Vec3 } from "../types";
import { cornerLight, type LightPatch } from "./cornerLight";
import { CANTEEN, CHAIR_HIPS_BACK, canteenSolids, RECEPTION, receptionSolids } from "../../world3d/roomsPlan";
import { STORY_LOCATIONS_OUT } from "./storyLocationsOut";
import { CAREER_ROOMS } from "../careerRooms";
import { STORY_LOCATIONS_IN } from "./storyLocationsIn";

export interface Mark { pos: Vec3; yaw: number }

export interface LocationPreset {
  id: LocationId;
  name: string;
  mood: MoodId;
  /** Indoors: the sky is mostly hidden, the set's own lamps light it. */
  indoor: boolean;
  marks: Record<string, Mark>;
  /** Where an establishing shot sees the whole set from, and looks at. */
  establish: { pos: Vec3; look: Vec3; lens: number };
  /** Walls the camera must stay inside (x0, x1, z0, z1; y max): shots are pulled back inside. */
  bounds?: { min: Vec3; max: Vec3 };
  /** Height of the floor at a point (stages). */
  floorAt?: (x: number, z: number) => number;
  /**
   * Solid things nobody may walk or stand through (RUL-3D-005: no body inside another thing). Boxes,
   * world metres. tests/star/cutscene.mts walks every scene's people past them.
   */
  solids?: { name: string; min: Vec3; max: Vec3 }[];
  /** A set with its own light for each mood (look "real" keeps a day sky otherwise). */
  light?: (mood: MoodId, options?: Record<string, string | number | boolean>) => LightPatch;
  /** Half the width of the box the sun's shadows are drawn in, metres (default 38): smaller = crisper, for low, near cameras. */
  shadowHalf?: number;
}

const m = (x: number, y: number, z: number, yawDeg = 0): Mark => ({ pos: [x, y, z], yaw: (yawDeg * Math.PI) / 180 });

// THE OFFICE — the same desk as the live 3D signing (signing3dScene.ts):
// desk centre on the floor at the origin, the manager's side −z (the window
// behind him), yours +z. Desk 1.4 × 0.68, top 0.76.
export const DESK = { w: 1.4, d: 0.68, top: 0.76 };
/**
 * The press desk's top, m above the floor (B5c, Harry 20 Oct 2026: "our model struggles with
 * shoulders, why?"). It was 0.765, only 11 cm under our seated man's shoulder joints (0.88): his
 * hands on it pushed his arms and shoulders up to his ears. Our Style A body sits short (shoulders
 * 36 cm over the seat, a real man ~58), so the desk comes down to his own elbow height (0.63)
 * plus a little: forearms resting, elbows near 90°, shoulders down.
 */
export const PRESS_DESK_TOP = 0.665;
/** How far his seat at the press desk is raised (a cushion; his feet are hidden by the desk's skirt). */
export const PRESS_SEAT_LIFT = 0.07;
export const SEAT_Z = 0.72;
/** The story car (job I): the driver's x (his right, right-hand drive), the wheel, the dashboard. */
export const CAR = { driverX: -0.36, wheelY: 0.9, wheelZ: 0.44, dashTop: 0.92, dashZ: 0.78, seatTop: 0.56 };
/** The open-top bus (job I): length, width, the top deck's floor height. */
export const BUS = { l: 10.4, w: 2.5, deck: 2.25 };
/**
 * The lounge sofa's seat top: the compound canteen's measured chair (world3d/roomsPlan.ts CANTEEN.seatY), the
 * same people and sit clip. At the office chair's 0.56 the sitter sank 15 cm into the cushions (seen 28 Nov).
 */
export const SOFA_TOP = 0.46;
/** From the sitter's mark (his hips) to the seat's front edge: the canteen's CHAIR_FRONT, the thighs clear it. */
export const SOFA_FRONT = 0.17;
/**
 * THE PRESS ROOM'S SEATS (20 Nov 2026: the reporters were capsules). Three rows of seven chairs facing the
 * desk, [x, z] of each seat; the seat's top PRESS_SEAT_TOP. Row 1's third chair is the one the reporter
 * asking the question got up from (he stands at the "journalist" mark).
 */
export const PRESS_SEATS: [number, number][] = [2.55, 3.55, 4.55].flatMap((z) => [-2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25].map((x) => [x, z] as [number, number]));
export const PRESS_SEAT_TOP = 0.41;

export const LOCATIONS: Record<LocationId, LocationPreset> = {
  office: {
    id: "office", name: "The manager's office", mood: "golden-hour", indoor: true,
    marks: {
      "chair.boss": m(0, 0, -SEAT_Z, 0),
      "chair.you": m(0, 0, SEAT_Z, 180),
      "chairpos.boss": m(0, 0, -(SEAT_Z - 0.3), 0),
      "chairpos.you": m(0, 0, SEAT_Z - 0.3, 180),
      door: m(1.9, 0, 2.05, 200),
      "enter.you": m(1.5, 0, 1.6, 225),
      "stand.you": m(0.04, 0, 0.5, 180),
      "stand.boss": m(-0.04, 0, -0.5, 0),
      "chairback.you": m(0, 0, 0.72, 180),
      "chairback.boss": m(0, 0, -0.72, 0),
      "side.boss": m(-1.0, 0, 0.55, 90),
      "photo.you": m(-0.36, 0, 1.25, 0),
      "photo.boss": m(0.36, 0, 1.25, 0),
      "photo.cam": m(0, 1.45, 2.35, 180),
      window: m(0, 1.8, -2.2, 0),
      contract: m(0, DESK.top + 0.0055, 0.13, 0),
      "contract.start": m(0, DESK.top + 0.0055, -0.14, 180),
      "pen.rest": m(0.2, DESK.top + 0.0055, 0.2, 0),
      "shirt.rest": m(-0.45, DESK.top + 0.01, -0.05, 0),
      desk: m(0, DESK.top, 0, 0),
    },
    establish: { pos: [1.95, 1.62, 2.15], look: [-0.2, 1.05, -0.6], lens: 22 },
    bounds: { min: [-2.3, 0.2, -2.1], max: [2.3, 2.9, 2.4] },
    solids: [{ name: "desk", min: [-DESK.w / 2, 0, -DESK.d / 2], max: [DESK.w / 2, DESK.top, DESK.d / 2] }],
  },
  pitch: {
    id: "pitch", name: "The pitch", mood: "golden-hour", indoor: false,
    // the stadium's own coordinates: X across (−34..34), Z out from the near goal line
    marks: {
      goal: m(0, 0, 0, 0),
      "goal.line": m(0, 0, 0.4, 0),
      spot: m(0, 0, 11, 180),
      "box.edge": m(0, 0, 16.5, 180),
      "box.left": m(-9, 0, 15, 160),
      "run.start": m(-5.5, 0, 24, 160),
      "shot.spot": m(-2.6, 0, 14.2, 170),
      "corner.R": m(33.2, 0, 0.8, 0),
      "corner.L": m(-33.2, 0, 0.8, 0),
      "flag.R": m(34, 0, 0, 0),
      "celebrate": m(-7.4, 0, 22.1, -25),
      centre: m(0, 0, 52.5, 180),
      "podium": m(0, 0, 40, 180),
      "podium.top": m(0, 0.62, 40, 180),
      "touchline": m(-33, 0, 40, 90),
      "crowd.near": m(0, 0, -6, 0),
    },
    establish: { pos: [-26, 10.5, 30], look: [-2, 0.8, 12], lens: 24 },
  },
  // THE CORNER (cornerSet.ts): the corner flag at the origin, the pitch x < 0 and z > 0, the goal's middle at x -34
  corner: {
    id: "corner", name: "The corner", mood: "floodlit-night", indoor: false,
    marks: {
      flag: m(0, 0, 0, 0), centre: m(-3, 0, 3, 135), goal: m(-34, 0, 0, 0),
      "fans.goal": m(-4, 1.6, -6.5, 0), "fans.side": m(7, 1.6, 4, -90), "fans.corner": m(5, 1.6, -5, -45),
    },
    establish: { pos: [-22, 6, 26], look: [-3, 1, 1], lens: 24 },
    light: cornerLight, shadowHalf: 13,
  },
  tunnel: {
    id: "tunnel", name: "The tunnel", mood: "golden-hour", indoor: true,
    // corridor along +z; the pitch through the mouth at z = 18
    marks: {
      door: m(0, 0, -1, 0),
      ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`home.${i}`, m(-0.55, 0, 9.4 - i * 1.05, 0)])),
      ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`away.${i}`, m(0.55, 0, 9.4 - i * 1.05, 0)])),
      "you.start": m(-0.55, 0, 8.35, 0),
      mouth: m(0, 0, 18, 0),
      "out.you": m(-0.6, 0, 24, 0),
      "out.away": m(0.6, 0, 24, 0),
      "ref": m(0, 0, 10.6, 0),
      "kid": m(-0.55, 0, 8.95, 0),
      "camera.end": m(0, 1.5, 16, 180),
    },
    establish: { pos: [0.9, 1.9, 14.5], look: [-0.3, 1.3, 6], lens: 24 },
    bounds: { min: [-1.55, 0.25, -1.5], max: [1.55, 2.6, 40] },
    // the touchline ad boards 2 m past the mouth, with a gap for the teams (TUNNEL_BOARD_GAP), and the tunnel's walls
    solids: [
      { name: "ad board (left)", min: [-60, 0, 19.9], max: [-2.4, 0.9, 20.1] },
      { name: "ad board (right)", min: [2.4, 0, 19.9], max: [60, 0.9, 20.1] },
      { name: "tunnel wall (left)", min: [-1.75, 0, -2], max: [-1.6, 2.7, 18] },
      { name: "tunnel wall (right)", min: [1.6, 0, -2], max: [1.75, 2.7, 18] },
    ],
  },
  "dressing-room": {
    id: "dressing-room", name: "The dressing room", mood: "interior-warm", indoor: true,
    marks: {
      centre: m(0, 0, 0, 180),
      speech: m(0, 0, -1.8, 0),
      "bench.you": m(-2.3, 0, 0.6, 90),
      "bench.0": m(-2.3, 0, -0.9, 90), "bench.1": m(-2.3, 0, 2.0, 90),
      "bench.2": m(2.3, 0, -0.9, -90), "bench.3": m(2.3, 0, 0.6, -90), "bench.4": m(2.3, 0, 2.0, -90),
      door: m(0, 0, 3.2, 180),
      "peg.you": m(-2.85, 1.55, 0.6, 90),
    },
    establish: { pos: [1.6, 2.2, 3.0], look: [-0.6, 1.0, -0.6], lens: 20 },
    bounds: { min: [-2.9, 0.25, -2.9], max: [2.9, 2.8, 3.3] },
  },
  "awards-stage": {
    id: "awards-stage", name: "The awards stage", mood: "spotlight", indoor: true,
    marks: {
      "stage.centre": m(0, 0.9, -0.4, 0),
      "stage.presenter": m(1.25, 0.9, -0.6, -60),
      lectern: m(1.35, 0.9, -0.2, -30),
      "steps": m(-3.0, 0, 1.6, 0),
      "steps.top": m(-2.2, 0.9, 0.2, 60),
      "seat.you": m(-1.2, 0, 4.2, 180),
      audience: m(0, 0, 6, 180),
    },
    establish: { pos: [0, 2.4, 9.5], look: [0, 1.6, -0.5], lens: 24 },
    floorAt: (x, z) => (Math.abs(x) < 4 && z > -2.5 && z < 0.9 ? 0.9 : 0),
  },
  "press-room": {
    id: "press-room", name: "The press room", mood: "interior-cool", indoor: true,
    marks: {
      // (20 Nov 2026: back from the desk's edge, so he sits AT it, not over it)
      // and up a cushion (PRESS_SEAT_LIFT): our body sits short, his shoulders only 20 cm over the desk read as sunk in it
      "seat.you": m(-0.45, PRESS_SEAT_LIFT, -0.62, 0),
      "seat.boss": m(0.55, 0, -0.55, 0),
      "seat.host": m(1.4, 0, -0.55, -10),
      table: m(0, PRESS_DESK_TOP - 0.025, 0, 0),
      "mic.you": m(-0.45, PRESS_DESK_TOP - 0.025, -0.08, 180),
      "mic.boss": m(0.55, PRESS_DESK_TOP - 0.025, -0.08, 180),
      journalist: m(-0.9, 0, 3.1, 180),
      "journalist.2": m(1.3, 0, 3.9, 190),
      "row.0": m(0, 0, 2.6, 180), "row.1": m(0, 0, 3.6, 180), "row.2": m(0, 0, 4.6, 180),
      cameras: m(0, 1.5, 6.2, 180),
    },
    establish: { pos: [2.4, 1.8, 5.2], look: [0, 1.0, -0.4], lens: 24 },
    bounds: { min: [-4.2, 0.25, -1.4], max: [4.2, 3.2, 7] },
    solids: [
      { name: "press desk", min: [-1.8, 0, -0.55], max: [1.8, PRESS_DESK_TOP, 0.25] },
      { name: "backdrop", min: [-4, 0, -1.3], max: [4, 3.2, -1.2] },
    ],
  },
  "training-ground": {
    id: "training-ground", name: "The training ground", mood: "golden-hour", indoor: false,
    marks: {
      centre: m(0, 0, 0, 180), "cones": m(-3, 0, 4, 0), goal: m(0, 0, -12, 0),
      "touchline": m(-8, 0, 2, 90), "you": m(0.5, 0, 1.5, 200), "coach": m(-1.4, 0, 2.6, 140),
    },
    establish: { pos: [7, 3.2, 10], look: [0, 0.8, 0], lens: 24 },
  },
  airport: {
    id: "airport", name: "Arrivals", mood: "golden-hour", indoor: true,
    marks: {
      doors: m(0, 0, -5.5, 0), "walk.mid": m(0, 0, -1, 0), "walk.end": m(0, 0, 4.5, 0),
      "fans.L": m(-2.4, 0, 1, 90), "fans.R": m(2.4, 0, 1, -90), agent: m(0.7, 0, -5.9, 0),
    },
    establish: { pos: [3.2, 2.2, 7.2], look: [0, 1.2, -1.5], lens: 22 },
    bounds: { min: [-6, 0.25, -7], max: [6, 5, 9] },
  },
  garden: {
    id: "garden", name: "The garden", mood: "golden-hour", indoor: false,
    marks: { patio: m(0, 0, 0, 180), lawn: m(0, 0, 5, 180), door: m(0, 0, -3.2, 180), bench: m(-2.5, 0, 2, 90) },
    establish: { pos: [4, 2.4, 9], look: [0, 1.0, 1], lens: 24 },
  },
  // ── The story sets (job I, 28 Nov 2026). Seats are built to the office chair's size (seat top 0.56 m,
  // its centre 7 cm in front of where the sitter's feet are marked), so the same sit clip fits them all.
  car: {
    id: "car", name: "In the car", mood: "golden-hour", indoor: false,
    // the car faces +z on a road along z; right-hand drive: the driver on his right (−x). The road and
    // the verges move past (locations3d.ts), the car stays at the origin.
    marks: {
      "seat.driver": m(CAR.driverX, 0, 0, 0),
      "seat.passenger": m(-CAR.driverX, 0, 0, 0),
      wheel: m(CAR.driverX, CAR.wheelY, CAR.wheelZ, 0),
      "phone.dash": m(0.02, CAR.dashTop + 0.06, CAR.dashZ - 0.05, 180),
      bonnet: m(-0.2, 1.2, 2.6, 180),
      "window.R": m(-2.4, 1.15, 0.1, 90),
    },
    establish: { pos: [-3.4, 1.9, 4.6], look: [-0.2, 0.95, 0.2], lens: 26 },
    // the dashboard: nobody stands in it, the camera never sits in it
    solids: [{ name: "dashboard", min: [-0.82, 0.3, CAR.dashZ - 0.12], max: [0.82, CAR.dashTop, CAR.dashZ + 0.25] }],
  },
  lounge: {
    id: "lounge", name: "The lounge at home", mood: "interior-warm", indoor: true,
    // the sofa against the back wall (−z) facing the telly (+z); the door front right
    marks: {
      "sofa.you": m(-0.42, 0, -1.45, 0),
      "sofa.other": m(0.52, 0, -1.45, 0),
      "stand.other": m(1.05, 0, 0.75, 215),
      door: m(2.1, 0, 2.3, 200),
      "enter.other": m(1.7, 0, 1.9, 220),
      "table.top": m(0.15, 0.42, -0.42, 0),
      tv: m(0, 1.2, 2.85, 180),
    },
    establish: { pos: [1.9, 1.75, 2.4], look: [-0.3, 0.85, -1.2], lens: 24 },
    bounds: { min: [-2.75, 0.25, -2.0], max: [2.75, 2.65, 2.85] },
    solids: [
      { name: "coffee table", min: [-0.55, 0, -0.62], max: [0.85, 0.42, -0.22] },
      { name: "tv unit", min: [-1.0, 0, 2.6], max: [1.0, 0.55, 2.95] },
    ],
  },
  reception: {
    // THE COMPOUND'S OWN FRONT DESK (roomsPlan.ts RECEPTION, built by roomsPlace.ts buildRoom): the crest over the desk,
    // the cups on the left wall, the next match on the right. For talks (life/talk3d.ts), 25 Dec 2026.
    id: "reception", name: "Reception", mood: "interior-warm", indoor: true,
    marks: { clerk: m(RECEPTION.clerk.at[0], 0, RECEPTION.clerk.at[1], 0), door: m(0, 0, RECEPTION.D2 - 0.4, 180), cabinet: m(-4.2, 0, -0.5, -90), centre: m(-0.9, 0, 0.9, 180) },
    establish: { pos: [1.6, 1.7, 3.6], look: [-0.8, 1.2, -1.6], lens: 24 },
    bounds: { min: [-RECEPTION.W2 + 0.2, 0.25, -RECEPTION.D2 + 0.2], max: [RECEPTION.W2 - 0.2, RECEPTION.H - 0.2, RECEPTION.D2 - 0.2] },
    solids: receptionSolids().map(([x0, x1, z0, z1], i) => ({ name: `reception fitting ${i}`, min: [x0, 0, z0] as Vec3, max: [x1, i === 3 ? RECEPTION.cabinet.h : RECEPTION.desk.ledge, z1] as Vec3 })),
  },
  canteen: {
    // THE COMPOUND'S OWN CANTEEN (lib/star/world3d/roomsPlan.ts CANTEEN, built by roomsPlace.ts buildRoom; the
    // 3D world build, 28 Nov 2026): its tables, chairs, counter and chef. The two of you sit side by side at
    // its first table on the north chairs (its MATE_SEATS: you beside a team-mate), hips where its hipsOn puts them.
    id: "canteen", name: "The canteen", mood: "interior-warm", indoor: true,
    marks: {
      "chair.you": m(CANTEEN.tables[0][0] - CANTEEN.chairSide, 0, CANTEEN.tables[0][1] - CANTEEN.chairOff - CHAIR_HIPS_BACK, 0),
      "chair.other": m(CANTEEN.tables[0][0] + CANTEEN.chairSide, 0, CANTEEN.tables[0][1] - CANTEEN.chairOff - CHAIR_HIPS_BACK, 0),
      "table.you": m(CANTEEN.tables[0][0] - 0.35, CANTEEN.tableH + 0.005, CANTEEN.tables[0][1] - CANTEEN.tableD2 + 0.08, 0),
      "table.other": m(CANTEEN.tables[0][0] + 0.32, CANTEEN.tableH + 0.005, CANTEEN.tables[0][1] - CANTEEN.tableD2 + 0.08, 0),
      door: m(0, 0, CANTEEN.D2 - 0.4, 180), counter: m(CANTEEN.serve[0], 0, CANTEEN.serve[1], 180),
    },
    establish: { pos: [-0.4, 1.7, 2.3], look: [-2.6, 0.85, -1.0], lens: 24 },
    bounds: { min: [-CANTEEN.W2 + 0.2, 0.25, -CANTEEN.D2 + 0.2], max: [CANTEEN.W2 - 0.2, CANTEEN.H - 0.2, CANTEEN.D2 - 0.2] },
    solids: canteenSolids().map(([x0, x1, z0, z1], i) => ({ name: `canteen ${i < 3 ? "counter" : "table or fittings"} ${i}`, min: [x0, 0, z0] as Vec3, max: [x1, i < 3 ? CANTEEN.counter.top : CANTEEN.tableH, z1] as Vec3 })),
  },
  pub: {
    id: "pub", name: "The pub corner", mood: "interior-warm", indoor: true,
    // the corner table at the origin (the same table and chairs as the canteen), the bar along the back
    marks: {
      "chair.you": m(0, 0, SEAT_Z, 180), "chair.other": m(0, 0, -SEAT_Z, 0),
      "chairpos.you": m(0, 0, SEAT_Z - 0.3, 180), "chairpos.other": m(0, 0, -(SEAT_Z - 0.3), 0),
      "table.you": m(0.2, DESK.top + 0.005, 0.12, 0), "table.other": m(-0.2, DESK.top + 0.005, -0.12, 0),
      door: m(2.6, 0, 2.6, 220), bar: m(-1.6, 0, -2.4, 0),
    },
    establish: { pos: [2.2, 1.7, 2.6], look: [-0.3, 0.9, -0.4], lens: 24 },
    bounds: { min: [-3.2, 0.25, -2.9], max: [3.2, 2.7, 3.2] },
    solids: [{ name: "table", min: [-DESK.w / 2, 0, -DESK.d / 2], max: [DESK.w / 2, DESK.top, DESK.d / 2] }],
  },
  street: {
    id: "street", name: "The street by the ground", mood: "golden-hour", indoor: false,
    // the road along z, the ground's front at the far end (−z). The bus parks at "bus"; its top deck is
    // BUS.deck up (the deck marks); the statue stands on the pavement at "statue".
    marks: {
      bus: m(0, 0, 4, 0),
      ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`deck.${i}`, m((i % 2 ? 0.55 : -0.55), BUS.deck, 4 + 2.6 - Math.floor(i / 2) * 1.5, 0)])),
      statue: m(0, 0, -6, 0),
      "unveil.you": m(1.75, 0, -4.1, 215), "unveil.other": m(-1.75, 0, -4.1, 145),
      "watch.0": m(-1.0, 0, -2.2, 180), "watch.1": m(0.9, 0, -2.0, 180), "watch.2": m(2.4, 0, -2.5, 200),
      walk: m(0, 0, 6, 180),
    },
    establish: { pos: [6.5, 3.4, 14], look: [0, 2.2, 0], lens: 24 },
    solids: [
      { name: "statue plinth", min: [-0.65, 0, -6.65], max: [0.65, 1.3, -5.35] },
      { name: "bus", min: [-BUS.w / 2, 0, 4 - BUS.l / 2], max: [BUS.w / 2, BUS.deck - 0.05, 4 + BUS.l / 2] },
    ],
  },
  // ── the transition clips (lib/star/transitions/plan.ts places everyone; the car stands at 0, facing +z) ──
  driveway: {
    id: "driveway", name: "Your drive", mood: "golden-hour", indoor: false,
    marks: { centre: m(0, 0, 0, 0), car: m(0, 0, 0, 0), gate: m(-2.2, 0, -5.5, 0) },
    establish: { pos: [-5, 2, -5], look: [0, 0.8, 0], lens: 24 },
  },
  "car-bay": {
    id: "car-bay", name: "Your bay at training", mood: "golden-hour", indoor: false,
    marks: { centre: m(0, 0, 0, 0), car: m(0, 0, 0, 0) },
    establish: { pos: [-5, 2, -5], look: [0, 0.8, 0], lens: 24 },
  },
  "front-door": {
    id: "front-door", name: "Your front door", mood: "golden-hour", indoor: false,
    marks: { centre: m(0, 0, 0, 0), door: m(0, 0, -0.6, 0), hall: m(0, 0, 1.8, 0) },
    establish: { pos: [2, 1.6, -4], look: [0, 1.1, 0], lens: 26 },
  },
  ...CAREER_ROOMS, // the career stories' rooms, for a talk (careerRooms.ts)
  ...STORY_LOCATIONS_OUT, // the story mode's places outside (storyLocationsOut.ts)
  // story mode's inside places
  ...STORY_LOCATIONS_IN,
};

/** A mark's place, or a point as given. */
export function resolvePoint(loc: LocationPreset, p: string | Vec3): Vec3 {
  if (typeof p !== "string") return p;
  const mk = loc.marks[p];
  if (!mk) throw new Error(`no mark "${p}" in ${loc.id}`);
  return mk.pos;
}
export function markYaw(loc: LocationPreset, p: string): number | null { return loc.marks[p]?.yaw ?? null; }
