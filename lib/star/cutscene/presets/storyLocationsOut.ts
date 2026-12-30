/**
 * THE STORY'S PLACES OUTSIDE, the data half (story mode, 25 Dec 2026): marks, wide shots, solids. The 3D half is
 * ../storySetsOut.ts. The story script (lib/star/storyMode/script) says these mark names, so a name never changes.
 *
 * Metres, y up, yaw in degrees here (0 faces +z, 90 faces +x). A mark with ".seat" is where somebody SITS.
 */
import type { LocationPreset, Mark } from "./locations";
import type { MoodId, Vec3 } from "../types";

const m = (x: number, y: number, z: number, yawDeg = 0): Mark => ({ pos: [x, y, z], yaw: (yawDeg * Math.PI) / 180 });
const deg = (d: number) => (d * Math.PI) / 180;
/** The box round a car (or anything w × l) stood at an angle. */
/** What a box round a turned car leaves out: its true shape (the rehearsal reads it). */
export interface Turned { at: Vec3; w: number; l: number; yaw: number }
const boxed = (name: string, at: Vec3, w: number, h: number, l: number, yaw: number): { name: string; min: Vec3; max: Vec3; turned: Turned } => {
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), x = (l * s + w * c) / 2, z = (l * c + w * s) / 2;
  return { name, min: [at[0] - x, 0, at[2] - z], max: [at[0] + x, h, at[2] + z], turned: { at, w, l, yaw } };
};
const post = (name: string, x: number, z: number, r = 0.1, h = 2.5) => ({ name, min: [x - r, 0, z - r] as Vec3, max: [x + r, h, z + r] as Vec3 });

/**
 * THE REC. The road and its terraces lie to −x, the pitch runs from the goal by the road (x −15) away to +x, and the
 * near touchline is z −1. The path comes in at the gate, past the old car, and along behind the touchline.
 */
export const REC = {
  goalA: -15, goalB: 37, z0: -1, z1: -31, gz: -16,
  tree: [-17.5, 0, -10.6] as Vec3,
  carAt: [-19.5, 0, -3.0] as Vec3, carYaw: deg(105), car2At: [-19.7, 0, -7.0] as Vec3, car2Yaw: deg(97),
  /** Round here the ten of them run. */
  runs: [[-8.5, -10], [-10.5, -14], [-11, -18.5], [-5.5, -14.5], [-3, -9.5], [2, -18], [-7.5, -21], [6, -11], [11, -20], [-12, -11.5]] as [number, number][],
  dogWay: [[-12.4, -2.4], [-8.6, -2.9], [-4.4, -2.3], [-1.4, -1.7], [0.3, -3.4], [-2.8, -5.0], [-7.2, -4.4], [-11.2, -4.6]] as [number, number][],
};

const rec: LocationPreset = {
  id: "rec", name: "The Rec", mood: "rain-day", indoor: false,
  marks: {
    path: m(-2.6, 0, 2.4, 226), touchline: m(-5.5, 0, -0.35, 196), pitch: m(-9.5, 0, -6.0, 209),
    "far-side": m(-15.5, 0, -3.4, 285), "far-side2": m(-16.6, 0, -3.1, 105),
    car: m(-19.1, 0, -1.35, 60), "car.seat": m(-19.26, 0, -3.42, 105), car2: m(-18.0, 0, -5.3, 110),
    tree: m(-17.85, 0, -10.9, 50), goal: m(-15.0, 0, -15.35, 104), goal2: m(-15.05, 0, -16.75, 76),
    near: m(-12.7, 0, -14.3, 238), near2: m(-12.3, 0, -16.2, 268),
  },
  establish: { pos: [1.5, 1.75, 4.6], look: [-14, 0.1, -7.2], lens: 30 },
  bounds: { min: [-35, 0, -36], max: [40, 14, 5.0] },
  solids: [
    boxed("the old car", REC.carAt, 1.62, 1.42, 3.5, REC.carYaw), boxed("the black car", REC.car2At, 1.9, 1.62, 4.55, REC.car2Yaw),
    post("near goalpost", REC.goalA, REC.gz + 3.72), post("far goalpost", REC.goalA, REC.gz - 3.72), post("the thin tree", REC.tree[0], REC.tree[2], 0.05, 3),
    { name: "the bags", min: [-9.1, 0, 0.2], max: [-6.4, 0.45, 1.4] }, post("gatepost", -22.6, 0.6, 0.12, 1.5), post("gatepost 2", -22.6, -9.4, 0.12, 1.5),
  ],
};

/**
 * BAZ'S HAND CAR WASH: an old petrol station. The road is towards +z (the wide shot stands on its pavement), the hut
 * with the telly at the back, two bays with an island between them. Cars come in round the hut and stand nose to the road.
 */
export const WASH = {
  vanAt: [-2.35, 0, -0.35] as Vec3, carAt: [2.35, 0, -0.35] as Vec3,
  /** The hut: from x0 to x1, its front on z; its window from x to x; its door at x, how wide. */
  hut: { x0: -1.5, x1: 3.3, z: -4.7, deep: 2.7, h: 2.7, win: [0.05, 1.95] as [number, number], door: [2.3, 0.85] as [number, number] },
  telly: [0.62, 1.78, -5.75] as Vec3, bag: [1.8, 1.86, -4.84] as Vec3,
  /** The way a car takes from the lane behind to the right-hand bay (x, z). */
  wayIn: [[6.4, -19], [6.1, -11], [5.0, -6.4], [2.9, -3.4], [2.35, -0.35]] as [number, number][],
  wayOut: [[2.35, -0.35], [2.35, 4], [3.6, 9.5], [9, 13.4], [30, 13.6]] as [number, number][],
  /** Where the hose lies, the way its water goes, how fast, and what height it lands at. */
  hose: {
    bucket: { nozzle: [-0.1, 0.57, 2.82], dir: [-0.2, -0.05, 0.04], speed: 0.8, floor: 0.43, pipe: [[0.17, 0.52, 2.5], [0.24, 0.3, 2.62], [0.16, 0.19, 2.74], [0.08, 0.32, 2.79], [0.03, 0.56, 2.81]] },
    bay: { nozzle: [-0.7, 0.06, 3.36], dir: [-0.4, 0.28, -0.22], speed: 2.1, floor: 0.06, pipe: [[0.17, 0.52, 2.5], [0.36, 0.14, 2.72], [0.74, 0.02, 3.2], [0.5, 0.02, 3.9], [-0.1, 0.02, 4.1], [-0.46, 0.03, 3.68]] },
    hut: { nozzle: [1.44, 0.06, -4.1], dir: [-0.42, 0.28, -0.12], speed: 2.1, floor: 0.06, pipe: [[0.17, 0.52, 2.5], [0.4, 0.14, 2.75], [0.74, 0.02, 2.4], [0.72, 0.02, 0.6], [0.7, 0.02, -1.3], [0.86, 0.02, -2.9], [1.7, 0.02, -3.2], [2.0, 0.02, -3.8], [1.75, 0.03, -4.04]] },
  } as Record<string, { nozzle: Vec3; dir: Vec3; speed: number; floor: number; pipe: Vec3[] }>,
};
const carwash: LocationPreset = {
  id: "carwash", name: "Baz's Hand Car Wash", mood: "overcast", indoor: false,
  marks: {
    bay: m(-1.05, 0, 3.05, 300), van: m(-2.6, 0, 3.4, 82), hut: m(0.95, 0, -4.1, 195), bonnet: m(1.18, 0, 0.95, 78),
    // by the other car's door; sat in it; and at its window
    car: m(1.12, 0, 0.55, 322), "car.seat": m(1.99, 0.16, -0.23, 0), "car.window": m(1.0, 0, 0.05, 82),
    till: m(1.5, 0, -4.15, 0),
  },
  establish: { pos: [0.6, 1.62, 9.6], look: [-1.2, 1.95, 0], lens: 30 },
  bounds: { min: [-8.0, 0, -8.6], max: [8.2, 3.9, 10.5] },
  solids: [
    boxed("the van", WASH.vanAt, 1.96, 2.2, 4.9, 0), boxed("the other car", WASH.carAt, 1.88, 1.62, 4.55, 0),
    { name: "the hut", min: [-1.5, 0, -7.4], max: [3.3, 2.8, -4.66] }, { name: "the island", min: [-0.56, 0, -3.25], max: [0.56, 0.5, 3.25] },
    post("front post", 0, 2.35, 0.22, 4.1), post("back post", 0, -2.35, 0.22, 4.1),
  ],
};

/**
 * THE BUS STOP: where your road (along z, you look down it towards −z) meets Mill Lane (along x). The shelter is on the
 * left-hand pavement against the wall of the Kingsmoor Post, whose door is at z 3.2; the chip shop, the barber's and a
 * shut shop face you from over Mill Lane.
 */
export const STOP = {
  /** Your road's two kerbs, Mill Lane's two kerbs, the shop fronts over it, the Post's front wall. */
  kerb: -1.0, far: 5.2, z0: -5.6, z1: -11.8, shops: -14, wall: -3.6,
  shelter: [-2.72, 0, 0] as Vec3,
  /** The zebra crossing over Mill Lane, from x to x. */
  cross: [-3.5, -0.7] as [number, number],
  /** The ways a bus takes (x, z): along Mill Lane at the end of your road; or down your road and round to the left. */
  ways: {
    cross: { pts: [[36, -7.25], [18, -7.25], [0, -7.25], [-18, -7.25], [-36, -7.25]], stop: [1.6, -7.25], seconds: 9 },
    street: { pts: [[2.1, 46], [2.1, 30], [2.1, 15], [2.1, 3], [1.9, -1.6], [0.6, -5.4], [-3.4, -7.25], [-12, -7.25], [-26, -7.25], [-40, -7.25]], stop: [2.1, -0.4], seconds: 12 },
  } as Record<string, { pts: [number, number][]; stop: [number, number]; seconds: number }>,
  /** Len pulls in on the wrong side of the road, so that his window is at the kerb; and off again. */
  wayIn: [[24, -7.25], [11, -7.25], [5.2, -6.7], [2.4, -4.4], [0.6, -1.6], [0, 1.25]] as [number, number][],
  wayOut: [[0, 1.25], [0.35, 3.6], [1.9, 6.6], [2.7, 11], [2.7, 40]] as [number, number][],
};
const busstop: LocationPreset = {
  id: "busstop", name: "The bus stop", mood: "street-night", indoor: false,
  marks: {
    // sat on the bench in the shelter: the seat is 0.46 up, its edge in front of them; stood on the pavement by it
    bench: m(-2.97, 0, 0.42, 90), bench2: m(-2.97, 0, -0.42, 90), pavement: m(-1.5, 0, 1.75, 228),
    // the Kingsmoor Post's door
    door: m(-2.95, 0, 3.2, 135),
    // at Len's window; and sat at his wheel
    car: m(-1.25, 0, 1.5, 90), "car.seat": m(-0.36, 0.07, 1.13, 0),
  },
  establish: { pos: [0.5, 1.62, 7.4], look: [-1.24, 0.72, -0.3], lens: 34 },
  bounds: { min: [-3.55, 0, -13.6], max: [7.2, 6.5, 14] },
  solids: [
    { name: "the shelter's back", min: [-3.5, 0, -1.75], max: [-3.38, 2.4, 1.75] }, { name: "the shelter's far end", min: [-3.45, 0, -1.75], max: [-2.1, 2.4, -1.62] }, { name: "the shelter's roof", min: [-3.6, 2.3, -1.9], max: [-1.75, 2.6, 1.9] },
    { name: "the Post", min: [-12, 0, -3.4], max: [-3.6, 6.6, 9.4] }, post("the stop's post", -1.4, -1.95, 0.05, 3.4), { name: "the bin", min: [-3.45, 0, 1.98], max: [-2.93, 0.9, 2.52] },
    { name: "the shops", min: [-28, 0, -22], max: [23, 8.6, -14] }, { name: "the houses over the road", min: [7.4, 0, -3.4], max: [15, 7.7, 14.6] },
  ],
};

/**
 * THE CAGE: a small hard court behind the flats. The goal is painted on the boards at its far end (z0, facing +z), the
 * gate is in the wire at the near end, and the wide shot stands just outside it. The one light that works is over the far
 * right corner. It all runs downhill to the near left corner: a ball left alone ends up at `low`.
 */
export const CAGE = {
  x0: -7.6, x1: 5.9, z0: -8.5, z1: 7.5, h: 4,
  /** The gateway, from x to x, and the bar over it; the middle of the painted goal. */
  gate: [-0.6, 1.0] as [number, number], over: 2.7, goal: -1.4,
  lamp: [4.4, 6.5, -7.2] as Vec3, low: [-7.0, 0.11, 6.7] as Vec3,
  wall: { x0: 0.66, x1: 3.4, z: 8.15, h: 0.62 }, chips: [0.86, 0.625, 8.12] as Vec3,
};
const cage: LocationPreset = {
  id: "cage", name: "The cage", mood: "street-night", indoor: false,
  marks: {
    // in the gateway, looking in; the spot he shoots from and the one beside it, half turned to the light
    gate: m(-0.4, 0, 5.6, 160), spot: m(1.6, 0, 1.4, 318), spot2: m(-0.25, 0, 2.3, 72),
    // sat with their backs against the painted goal
    fence: m(-1.95, 0, -8.12, 10), fence2: m(-0.85, 0, -8.12, 350),
  },
  establish: { pos: [0.3, 1.7, 10.0], look: [0.15, 0.35, -0.6], lens: 30 },
  bounds: { min: [-9.8, 0, -8.2], max: [7.6, 6.8, 12.4] },
  solids: [
    { name: "the boards", min: [-6.3, 0, -8.8], max: [3.5, 2.8, -8.4] }, { name: "the wall", min: [0.6, 0, 7.98], max: [3.4, 0.64, 8.32] },
    post("gatepost", CAGE.gate[0], CAGE.z1, 0.06, 4), post("gatepost 2", CAGE.gate[1], CAGE.z1, 0.06, 4), { name: "the gate", min: [-0.95, 0, 6.0], max: [-0.55, 2.2, 7.5] },
    post("the light", 5.25, -8.05, 0.13, 6.5), post("the dead light", -6.4, -9, 0.13, 6), { name: "the yard wall", min: [-11.6, 0, -10], max: [-11.2, 2.3, 10] },
  ],
};

/**
 * YOUR STREET: two rows of terraces with the road (along x) between them. Your house is the end of its row: its front is
 * on z 0, its drive with Dad's van and the lane to the garages are beside it, towards −x. The wide shot stands on your
 * pavement and looks down the street, −x, to the chip shop at the bottom. The garages are behind the house: the goal is
 * chalked on their end wall, facing −z; stood in front of it you see Marv's window over the road, up the lane.
 */
export const STREET = {
  /** The two kerbs, the fronts over the road; where your pavement starts. */
  kerb: 3.8, far: 9.3, over: 11.4, path: 1.57,
  /** Your house from x to x, the middle of its door; the front wall you sit on, how high; the next row starts at. */
  x0: -3.9, x1: 0.6, door: -3.005, wall: { x0: -2.35, x1: 3.6, z: 1.45, h: 0.46 }, next: -10.8,
  van: [-5.35, 0, -2.95] as Vec3, lane: [-10.6, -6.95] as [number, number],
  /** The garages: the wall with the goal on it, from x to x, how high; the goal's middle, its width and height: the match's goal (7.32 by 2.44, which never changes) inside a chalk line. */
  garages: { z: -9.6, x0: -6.5, x1: 2.3, h: 2.5, goal: -2.1, w: 7.36, gh: 2.45 },
  /** The row over the road runs from this x towards −x; Marv's is the fifth house: the middle of his window's sill. */
  over0: 9.03, marvHouse: 4, marv: [-11.6, 3.12, 11.4] as Vec3,
  /** The street lamps: x, z, which way the arm points. The second is over the road from your house, the third at the garages. */
  lamps: [[-14.4, 3.45, 0], [2.6, 9.75, Math.PI], [-6.95, -10.35, 2.6], [-27, 9.75, Math.PI]] as [number, number, number][],
  /** The way the car takes: up your side of the road and away. */
  wayIn: [[-40, 5.1], [-20, 5.1], [-6, 5.05], [1.7, 4.95]] as [number, number][], wayOut: [[1.7, 4.95], [9, 5.3], [20, 5.4], [44, 5.4]] as [number, number][],
};
const terrace: LocationPreset = {
  id: "terrace", name: "Your street", mood: "street-night", indoor: false,
  marks: {
    // on the front step; sat on the front wall (0.46 up); stood in front of whoever is; at the kerb by a car's back door
    door: m(STREET.door, 0.16, 0.12, 16), wall: m(-1.3, 0, STREET.wall.z, 46), wall2: m(-0.35, 0, STREET.wall.z, 345), pavement: m(0.15, 0, 2.41, 236), kerb: m(-1.35, 0, 3.4, 208),
    // Marv's bedroom, over the road
    off: m(STREET.marv[0], 2.95, 12.2, 180),
    // in front of the chalk goal
    garage: m(-4.1, 0, -12.6, 330), garage2: m(-5.5, 0, -11.9, 118),
  },
  establish: { pos: [4.4, 1.55, 3.05], look: [-5.45, 0.25, 1.31], lens: 30 },
  bounds: { min: [-13.5, 0, -21.5], max: [8.5, 5.6, 10.9] },
  solids: [
    { name: "the front wall", min: [STREET.wall.x0, 0, 1.32], max: [STREET.wall.x1, 0.48, 1.58] }, { name: "your row", min: [STREET.x0, 0, -8], max: [9.6, 7.6, 0] }, { name: "the next row", min: [-38, 0, -8], max: [STREET.next, 7.6, 0] },
    { name: "over the road", min: [-41, 0, STREET.over], max: [9.1, 7.6, 19.4] }, boxed("the van", STREET.van, 2.0, 2.2, 4.9, 0), { name: "the garages", min: [STREET.garages.x0, 0, STREET.garages.z], max: [STREET.garages.x1, 2.7, -6] },
    { name: "more garages", min: [-16.5, 0, -22.5], max: [-11.15, 2.7, -11.5] }, post("the garages' lamp", -6.95, -10.35, 0.12, 5), post("the lamp over the road", 2.6, 9.75, 0.12, 5.8), post("the bin", -6.7, -15.5, 0.36, 1.1),
  ],
};

/**
 * THE TRAINING GROUND: Kingsmoor City's own, a poor one. The pitch lies along x; the wide shot stands on the cinder path
 * inside the rail and looks −x, past the goal, to Len's car, the changing rooms and the chairman's space. The gate and its
 * sign are on the +z side, on the road. The hedge is behind the other goal, at +x.
 */
export const TRAINING = {
  rail: { z: 3.6, x0: -9.5, x1: 15, gap: [-0.95, 0.5] as [number, number], h: 1.08 },
  goal: { x: -11.6, z: -2.25 }, other: { x: 13.6, z: -2.25 }, hedge: 17.3,
  /** The fence on the road side; the gate: its left post, the end of the shut leaf, its right post; the sign's bottom edge. */
  fence: 9.35, gate: [-6.2, -4.1, -1.95] as [number, number, number], sign: 3.08, kerb: 11, far: 17.4,
  car: [-15.3, 0, 3.35] as Vec3, carYaw: 0.42,
  /** Dad's van: over the road; in the chairman's space. */
  vanRoad: [-9.6, 0, 16.2] as Vec3, vanSpace: [-17.7, 0, -5.9] as Vec3, vanSpaceYaw: 1.45,
  cabin: { x: -21.6, z0: 0.9, z1: 9.9 },
};
const training: LocationPreset = {
  id: "city-training", name: "Kingsmoor City's training ground", mood: "overcast", indoor: false,
  marks: {
    // outside the gate, leaning back on its shut half; on the road in front of him
    gate: m(-4.5, 0, 9.76, 20), road: m(-3.2, 0, 11.35, 215),
    // the manager, you, the others, and Len with his elbows on the rail
    halfway: m(0.9, 0, 2.2, 98), spot: m(3.2, 0, 1.7, 284), group: m(-4.6, 0, -0.6, 72), fence: m(2.1, 0, 3.98, 160),
    // everyone has gone: Len among the cones, you on the path
    pitch: m(0.2, 0, 1.2, 55), path: m(1.9, 0, 2.75, 228),
  },
  establish: { pos: [7.4, 1.6, 3.25], look: [-2.3, 0.78, 1.54], lens: 30 },
  bounds: { min: [-13, 0, -12], max: [12.4, 5, 17] },
  solids: [
    { name: "the rail", min: [TRAINING.rail.x0, 0, 3.55], max: [TRAINING.rail.gap[0], 1.12, 3.65] }, { name: "the rail by the gap", min: [TRAINING.rail.gap[1], 0, 3.55], max: [TRAINING.rail.x1, 1.12, 3.65] },
    { name: "the gate", min: [TRAINING.gate[0], 0, 9.3], max: [TRAINING.gate[1], 1.3, 9.42] }, { name: "its open half", min: [-2.06, 0, 7.25], max: [-1.94, 1.3, 9.35] },
    { name: "the fence", min: [-30, 0, 9.3], max: [TRAINING.gate[0], 2.4, 9.42] }, { name: "more fence", min: [TRAINING.gate[2], 0, 9.3], max: [24, 2.4, 9.42] },
    boxed("Len's car", TRAINING.car, 1.7, 1.45, 3.7, deg(24)), boxed("the chairman's space", TRAINING.vanSpace, 2.1, 2.2, 4.9, deg(83)), { name: "the changing rooms", min: [-24.8, 0, 0.9], max: [TRAINING.cabin.x, 3, 9.9] },
    { name: "the hedge", min: [16.6, 0, -10], max: [18, 2.4, 5.6] }, { name: "over the road", min: [-24, 0, 20], max: [14, 7.6, 28] },
  ],
};

/**
 * THE GROUND'S FAR CAR PARK, at night, twenty minutes after the match. The wide shot looks −z and a little left: Dad in the
 * lit window of his van (its nose to the bins), a very clean car on the right, the back of the stand with its lights still on.
 */
export const PARK = {
  van: [-1.45, 0, 0] as Vec3, vanYaw: 130,
  car: [1.97, 0, -5.74] as Vec3, carYaw: -14,
  bins: [[0.3, -4.35, 0.3], [-1.2, -4.75, 0.16]] as [number, number, number][],
  stand: { z: -42, x0: -36, x1: 13, h: 9.4 }, lamp: [3.2, 7.6] as [number, number],
};
const carpark: LocationPreset = {
  id: "carpark", name: "The ground's far car park", mood: "street-night", indoor: false,
  marks: {
    // Dad, at the wheel (0.86 up: his window is open); you at his window; Ellis by the clean car
    van: m(-0.586, 0.4, -0.176, 130), "car-park": m(0.86, 0, 0.21, 255), car: m(1.49, 0, -1.44, 339),
  },
  establish: { pos: [2.9, 1.62, 4.0], look: [-1.55, 1.0, -5.8], lens: 30 },
  bounds: { min: [-9, 0, -20], max: [10, 5, 9.5] },
  solids: [boxed("the van", PARK.van, 2.0, 2.2, 4.9, deg(PARK.vanYaw)), boxed("the clean car", PARK.car, 1.85, 1.45, 4.7, deg(PARK.carYaw)), { name: "the bins", min: [-1.95, 0, -5.4], max: [1.1, 1.4, -3.7] }, { name: "the stand", min: [-36, 0, -52], max: [13, 9, -42] }],
};

export const STORY_LOCATIONS_OUT = { rec, cage, carwash, busstop, terrace, "city-training": training, carpark };

export interface OutShot { pos: Vec3; look: Vec3; lens: number }
/** More ways to look at each place than its one wide shot, placed by eye for an upright phone. */
export const STORY_OUT_SHOTS: Record<string, Record<string, OutShot>> = {
  rec: {
    /** Two goals, no nets: one framed inside the other, from the pavement. */
    pitch: { pos: [-24.4, 1.95, -14.9], look: [8, 0.55, -15.9], lens: 27 },
    /** The old car, through its windscreen. */
    car: { pos: [-16.35, 1.42, -2.2], look: [-19.4, 1.02, -3.05], lens: 40 },
    /** The two of them sat in the goal, the cars behind. */
    goal: { pos: [-10.6, 1.25, -17.6], look: [-15.6, 1.0, -14.9], lens: 30 },
  },
  cage: {
    /** Over your shoulder at the painted goal: which number? */
    goal: { pos: [2.75, 1.72, 4.7], look: [-1.2, 1.05, -8.5], lens: 32 },
    /** From inside: whoever is in the gateway, the road's lights behind him. */
    gate: { pos: [1.75, 1.6, 1.7], look: [-0.5, 1.28, 6.3], lens: 34 },
    /** The two of them sat against the goal. */
    sat: { pos: [-0.95, 0.98, -4.5], look: [-1.42, 0.78, -8.4], lens: 34 },
    /** From outside, through the wire: one lad on his own. */
    through: { pos: [-8.35, 1.45, 6.1], look: [1.7, 0.95, 0.9], lens: 38 },
  },
  carwash: {
    /** Fivers: the yellow board on its post. */
    price: { pos: [0.7, 1.75, 7.4], look: [0, 2.75, 2.5], lens: 36 },
    /** The telly through the hut's window. */
    telly: { pos: [0.75, 1.6, -1.5], look: [0.95, 1.55, -5.2], lens: 34 },
    /** Marv at the hut's window, watching it, from along the wall. */
    hut: { pos: [3.15, 1.5, -2.7], look: [0.75, 1.1, -4.4], lens: 32 },
    /** Marv reading on somebody's bonnet, from over the other wing. */
    bonnet: { pos: [3.75, 1.55, 3.5], look: [1.35, 1.1, 0.8], lens: 34 },
    /** Marv in the bay on the left, room for a car to pull in on the right, the hut between them. */
    pullin: { pos: [0.95, 1.6, 9.4], look: [0.8, 1.5, -1], lens: 28 },
  },
  "city-training": {
    /** Thursday, 8:40: from the road, behind you: the old man on the gate, the sign with a letter gone, the pitch behind him. The wide shot of the gate scene. */
    gate: { pos: [-2.0, 1.6, 16.2], look: [-4.15, 1.12, 6.2], lens: 30 },
    /** Behind you: your dad, still in the van. */
    van: { pos: [-13.2, 1.55, 11.6], look: [-9.9, 1.2, 15.8], lens: 34 },
    /** Where he has parked it after that. */
    chairman: { pos: [-9.4, 1.55, -9.6], look: [-16.6, 1.0, -4.9], lens: 32 },
    /** Behind the goal: whose car is that? */
    car: { pos: [-9.6, 1.45, 0.6], look: [-15.4, 0.85, 3.3], lens: 36 },
    /** Everyone has gone in: Len and you, and the hedge behind the other goal. The wide shot of the flask scene. */
    hedge: { pos: [-2.6, 1.6, 1.35], look: [7.4, 0.8, 2.5], lens: 30 },
    /** The top corner, with a ball in it. */
    corner: { pos: [-6.2, 1.5, -0.2], look: [-11.6, 2.0, 0.9], lens: 48 },
  },
  carpark: {
    /** Dad at his window, with the radio on. */
    radio: { pos: [1.46, 1.6, 1.86], look: [-0.5, 1.5, -0.12], lens: 42 },
    /** The very clean car, and the man in it looking straight ahead. */
    car: { pos: [2.75, 1.42, -0.9], look: [1.75, 0.92, -5.2], lens: 36 },
    /** All of it: the van by the bins, a long way from anybody. */
    far: { pos: [6.4, 1.7, 9.2], look: [-1.2, 1.35, -5], lens: 34 },
  },
  terrace: {
    /** The garages: the lad, the chalk goal, and up the lane Marv's window over the road. The wide shot of every scene there. */
    garage: { pos: [-4.6, 1.6, -21.2], look: [-3.6, 0.9, -9.6], lens: 26 },
    /** Ten to seven: the club's car at the kerb, Dad at the door, the van on the drive. */
    car: { pos: [-0.5, 1.6, 7.9], look: [-2.92, 0.46, -1.8], lens: 30 },
    /** Marv's window, from the mouth of the lane. */
    marv: { pos: [-7.6, 1.6, 1.5], look: [-11.3, 3.4, 11.4], lens: 46 },
    /** Your front door and its letter box. */
    door: { pos: [-1.0, 1.5, 3.5], look: [-3.0, 1.1, 0], lens: 38 },
  },
  busstop: {
    /** Outside the Kingsmoor Post: its door and its hanging sign on the left, the road (and a bus's back) on the right. */
    post: { pos: [-1.5, 1.6, 10.2], look: [-0.9, 1.3, 0], lens: 30 },
    /** The two of them on the bench, the chip shop past them. */
    bench: { pos: [0.55, 1.35, 2.7], look: [-3.1, 1.05, -1.0], lens: 34 },
    /** From the chip shop's side: the lit shelter, two people in it. */
    over: { pos: [1.4, 1.6, -9.6], look: [-2.6, 1.1, 0.2], lens: 40 },
  },
};
/** The named things a script's `[cam prop …]` can point at. */
export const STORY_OUT_THINGS: Record<string, Record<string, Vec3>> = {
  rec: { car: [-19.4, 1.0, -3.0], car2: [-19.7, 1.0, -7.0], tree: [-17.5, 1.5, -10.6], bags: [-7.7, 0.3, 0.75] },
  cage: { boards: [-1.4, 1.3, -8.45], chips: CAGE.chips, light: CAGE.lamp, low: CAGE.low, seven: [-0.485, 0.68, -8.4], gate: [0.2, 1.1, 7.5], pigeon: [-5.75, 2.9, -8.48] },
  "city-training": { sign: [-4.05, 3.44, TRAINING.fence], gate: [-5.1, 1.2, TRAINING.fence], car: [TRAINING.car[0], 0.9, TRAINING.car[2]], van: [TRAINING.vanSpace[0], 1.3, TRAINING.vanSpace[2]], chairman: [-15.2, 1.2, -4.0], goal: [-11.6, 1.4, -2.25], corner: [-11.6, 2.3, 1.2], hedge: [16.7, 1.4, -2.6], rail: [2.1, 1.08, 3.6] },
  carpark: { van: [-0.45, 1.5, -0.1], radio: [-0.35, 1.4, -0.9], car: [1.6, 0.9, -4.3], bins: [-0.4, 1.0, -4.2], lights: [-14, 14, -42] },
  terrace: { door: [STREET.door, 1.1, 0], letterbox: [STREET.door, 1.06, -0.08], wall: [-1.3, 0.5, STREET.wall.z], van: [-5.35, 1.2, -0.6], goal: [-4.5, 1.0, -9.6], roof: [-3.6, 2.75, -9.4], marv: [STREET.marv[0], 3.7, 11.4], chips: [-46, 2.4, 6.5] },
  carwash: { van: [-2.35, 1.1, 1.9], car: [2.35, 1.0, 1.0], hut: [1.0, 1.55, -4.7], telly: [0.62, 1.78, -5.75], price: [0, 3.0, 2.56], bag: [1.8, 1.76, -4.84], hose: [-0.28, 0.45, 2.86] },
  busstop: { chippy: [-2.9, 1.7, -14], timetable: [-3.4, 1.62, -0.98], shelter: [-2.7, 1.6, 0], post: [-3.6, 2.2, 3.2], bus: [1.6, 1.6, -7.25], car: [0, 1.0, 1.25], window: [-0.8, 1.05, 1.2] },
};

/** A story place and mood (the words the script uses) → the place, the light and what is on show. */
export interface OutSceneSet { location: LocationPreset["id"]; mood: MoodId; options?: Record<string, string | number | boolean> }
