/**
 * TRANSITION CLIPS (Harry, 28 Nov 2026, 11:40): "tiny cut scenes directly for those specific
 * loading screen transitions … like if u are walking from garden to getting in car, just run a cut
 * scene of him getting into the car … not sure if it would be native to their current
 * character/items they have." They are native: your own player, in what he wears there, with his
 * barber's cut, in your own car or at your own house's front door.
 *
 *   garden-car   the garden gate → you walk to your car on the drive, open the door, get in, it shuts
 *   bay-out      your bay at the training compound → the door opens, you get out, push it shut
 *   front-door   the garden → the front door opens → you step into your hallway
 *
 * Each is a CUT SCENE on the one system (lib/star/cutscene: a script played by director.ts), built
 * here by ONE shared builder (`transitionScript`) from per-transition DATA (`TRANSITION_DATA`): its
 * set, the steps (walk, reach for a handle, swing a door, sit in, stand out) and its shots. Pure:
 * no three.js. The pieces it needs from the system: the sets "driveway" / "car-bay" / "front-door"
 * (cutscene/transitionSets.ts), the props "car" / "car-door" / "house-door" (cutscene/props3d.ts:
 * your real car file with its driver's door cut out on a hinge), and you dressed by the places'
 * own wearer (home3d/wear.ts buildWearer, given by the screen: DirectorOptions.youWear).
 *
 * Played by components/star/TransitionClip.tsx while the next place loads (skippable from the
 * first frame); behind Settings → "Transition clips" (lib/star/transitions/flag.ts, off in the
 * career). Test page /star-transitions-dev; test tests/star/transitions.mts.
 */
import type { CameraTrack, CutsceneScript, LocationId, MoodId, ShotSpec, Track, Vec3 } from "../cutscene/types";
import type { CareerState } from "../types";
import type { HomeTier } from "../home3d/homes";
import type { DriveCarId } from "../drive3d/cars";
import { DRIVE_CARS, carFromShop } from "../drive3d/cars";
import { homeTierOf } from "../home3d/homes";
import { wornAt, type Worn } from "../home3d/outfits";
import { baseIdOf } from "../shopDefaults";

export type TransitionKind = "garden-car" | "bay-out" | "front-door";
export const TRANSITION_KINDS: readonly TransitionKind[] = ["garden-car", "bay-out", "front-door"];
export const TRANSITION_LABEL: Record<TransitionKind, string> = {
  "garden-car": "Garden → your car",
  "bay-out": "Your bay → out of the car",
  "front-door": "Garden → your front door",
};

// ─────────────────────────────────────────────────────────────────────────
// 1. NATIVE: what the clip is dressed from (the career)
// ─────────────────────────────────────────────────────────────────────────

/** Where each clip's you is dressed for (home3d/outfits.ts wornAt): the compound is training (the kit). */
export const WORN_PLACE: Record<TransitionKind, "garden" | "training"> = { "garden-car": "garden", "bay-out": "training", "front-door": "garden" };

export interface TransitionNative {
  kind: TransitionKind;
  /** What you wear there (wornAt): the casual set or the kit, your boots, your watch, chain, cap, shades. */
  worn: Worn;
  /** Real cloth clothes (the garden and the house); the compound keeps its painted training kit. */
  cloth: boolean;
  /** Your car: the best you own (drive3d/cars.ts carFromShop), the same the drive loads. */
  car: DriveCarId;
  /** Your house's level (home3d/homes.ts homeTierOf): its front door and hallway. */
  tier: HomeTier;
  number: number;
  club: string;
}

export function nativeFor(career: Pick<CareerState, "outfit" | "currentBoot" | "ownedItems" | "squadNumber" | "player">, kind: TransitionKind): TransitionNative {
  return {
    kind,
    worn: wornAt(career, WORN_PLACE[kind]),
    cloth: kind !== "bay-out",
    car: carFromShop((career.ownedItems ?? []).map((it) => baseIdOf(it))),
    tier: homeTierOf(career.ownedItems),
    number: career.squadNumber ?? 10,
    club: career.player.club,
  };
}

// ─────────────────────────────────────────────────────────────────────────
// 2. YOUR CAR'S DOOR (car-local metres: the car faces +z, its middle on the ground at 0;
//    the driver's door is on the RIGHT, a UK car, which is −x)
// ─────────────────────────────────────────────────────────────────────────

export interface CarFit {
  length: number;
  width: number;
  height: number;
  /** The cabin floor's height (you stand on it once in: your feet never under the car's skin). */
  floor: number;
  /** The driver's door: hinge at its front edge (z0), its back edge z1, from the floor y0 up to y1 (its window frame). */
  door: { z0: number; z1: number; y0: number; y1: number };
  /** Where you sit (your feet's root, on the cabin floor), and how far in from the door's line. */
  seat: Vec3;
}

/**
 * Each car's door, MEASURED off its file (scripts/transitions/measure-cars.mjs, 28 Nov 2026, from carProp.ts's
 * own measure): the body's length and height (its box), its width at the doors (twice its door skin's line below
 * the window, never the mirrors), the front axle and wheel size, and the roof's height over the driver's seat.
 * Your seat's floor is set so your head clears that roof by 4 cm (a seated man is 1.47 m from his feet to his
 * crown in the "sit" clip): the hatch and family car seat you low, the SUV high; the classic is open-topped.
 * The sports car's and the supercar's roofs (1.38 m, 1.17 m) are lower than a seated man: there the floor goes
 * 0.13 m and 0.34 m under the road, out of sight inside the body (see the handbook's known limits). The cut
 * (props3d.ts) and the walk (below) both read this one table.
 */
/** A seated man (the "sit" clip) from his feet to the top of his head (m), measured. */
export const SEATED_CROWN = 1.47;
//                      length width height axle  wheel roof@seat doorLen
export const CAR_FIT: Record<DriveCarId, CarFit> = {
  hatch: fit(4.10, 1.89, 1.66, 1.31, 0.44, 1.553, 1.0),
  family: fit(4.34, 1.79, 1.59, 1.35, 0.43, 1.496, 1.05),
  suv: fit(4.96, 2.06, 1.94, 1.59, 0.49, 1.825, 1.1),
  sports: fit(4.38, 1.89, 1.46, 1.3, 0.46, 1.383, 1.15),
  classic: fit(4.5, 1.84, 1.5, 1.42, 0.3, null, 1.1),
  super: fit(4.66, 1.99, 1.21, 1.21, 0.39, 1.171, 1.15),
};
function fit(length: number, width: number, height: number, axle: number, wheelR: number, roofAtSeat: number | null, doorLen: number): CarFit {
  // the door starts just behind the front wheel
  const z0 = axle - wheelR - 0.06;
  const z1 = z0 - doorLen;
  // the cabin floor: 0.2 m, lower where the roof is low (your head 4 cm under it)
  const floor = roofAtSeat === null ? 0.18 : Math.min(0.3, +(roofAtSeat - 0.04 - SEATED_CROWN).toFixed(2));
  const sill = Math.max(0.1, Math.min(floor, 0.3));
  return { length, width, height, floor, door: { z0, z1, y0: sill - 0.02, y1: height * 0.86 }, seat: [-width / 2 + 0.58, floor, z1 + 0.36] };
}

/** The door's handle, in the door's own frame (origin the hinge, the door along −z; outside is −x). */
export const doorHandle = (f: CarFit): Vec3 => [-0.045, Math.min(0.98, f.height * 0.6), -(f.door.z0 - f.door.z1) + 0.17];

/** A point on the door (its own frame) where it is at `deg` open (positive = out). */
export function onDoor(f: CarFit, local: Vec3, deg: number): Vec3 {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const hx = -f.width / 2, hz = f.door.z0;
  return [hx + local[0] * c + local[2] * s, local[1], hz - local[0] * s + local[2] * c];
}

// ─────────────────────────────────────────────────────────────────────────
// 3. YOUR FRONT DOOR (the set's metres: the wall on z = 0, outside −z, the hallway +z; the door's
//    hinge on its left as you face it, opening INTO the hall = a negative turn)
// ─────────────────────────────────────────────────────────────────────────

export interface FrontDoor { width: number; height: number; hingeX: number; wall: string; door: string; frame: string; path: string; porch: boolean; pillars: boolean; steps: number }
export const FRONT_DOORS: Record<HomeTier, FrontDoor> = {
  starter: { width: 0.9, height: 2.05, hingeX: -0.45, wall: "#9a5440", door: "#1f3a5f", frame: "#f2eee6", path: "#8f8a80", porch: false, pillars: false, steps: 0 },
  flat: { width: 0.95, height: 2.1, hingeX: -0.475, wall: "#b9b4aa", door: "#3b3f46", frame: "#e8e6e0", path: "#9a958c", porch: false, pillars: false, steps: 0 },
  penthouse: { width: 1.0, height: 2.3, hingeX: -0.5, wall: "#8c8f94", door: "#16181c", frame: "#2b2b2e", path: "#6f7176", porch: true, pillars: false, steps: 0 },
  house: { width: 0.95, height: 2.15, hingeX: -0.475, wall: "#b5654a", door: "#2f5d3a", frame: "#fbf8f2", path: "#a89a86", porch: true, pillars: false, steps: 1 },
  villa: { width: 1.1, height: 2.4, hingeX: -0.55, wall: "#efe8dc", door: "#7a5230", frame: "#fffaf0", path: "#d8cbb4", porch: true, pillars: true, steps: 2 },
  estate: { width: 1.2, height: 2.6, hingeX: -0.6, wall: "#cfc3ad", door: "#4a2f1c", frame: "#f6efe2", path: "#bfb39c", porch: true, pillars: true, steps: 3 },
};
/** Each step up to the door, metres (the hall's floor is this many up). */
export const STEP_H = 0.15, STEP_D = 0.32;
/** The wall's thickness: the door hangs at its inside face (z = WALL_T), set back in the opening. */
export const WALL_T = 0.25;
/** The door's own frame: origin the hinge on the inside face, the door along +x, its outside face at z = -DOOR_T. */
export const DOOR_T = 0.05;
/** The handle on the outside face (the hinge's far side). */
export const frontHandle = (d: FrontDoor): Vec3 => [d.width - 0.12, 1.0, -DOOR_T - 0.06];
/** A point of the door (its own frame) in the set when it is `deg` open (negative = into the hall). */
export function onFrontDoor(d: FrontDoor, local: Vec3, deg: number): Vec3 {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [d.hingeX + local[0] * c + local[2] * s, d.steps * STEP_H + local[1], WALL_T - local[0] * s + local[2] * c];
}

// ─────────────────────────────────────────────────────────────────────────
// 4. THE STEPS AND THE SHOTS: per-transition DATA
// ─────────────────────────────────────────────────────────────────────────

/** A point the steps name, worked out from the car (or the door) of this clip. */
export type Spot =
  | "gate" | "approach" | "handle-stand" | "handle-back" | "wedge" | "sill" | "seat" | "seat-out" | "clear" | "walk-off"
  | "path" | "door-step" | "threshold" | "hall";

export type Step =
  | { do: "walk"; at: number; dur: number; to: Spot[]; from?: Spot; gait?: string }
  /** A step with no walk clip (sitting in, standing out): the body keeps facing `yaw` (degrees). */
  | { do: "slide"; at: number; dur: number; to: Spot[]; yaw: number }
  | { do: "turn"; at: number; dur: number; yaw: number }
  | { do: "clip"; at: number; dur: number; clip: string; hold?: number; blendIn?: number }
  | { do: "grip"; at: number; dur: number; hand: "L" | "R"; door: "car" | "house"; handle: "handle" | "inner" | "edge" }
  | { do: "swing"; at: number; dur: number; door: "car" | "house"; to: number }
  /** Both hands on his thighs (sitting in and getting out: the arms stay inside the door's gap). */
  | { do: "rest-hands"; at: number; dur: number }
  /** Bend to a low handle (a low car): how far comes from the handle's height. */
  | { do: "lean"; at: number; dur: number }
  /** Duck under a low roof (only in a low car, CAR_FIT floor under the road): head forward, out of the door frame. */
  | { do: "duck"; at: number; dur: number }

export interface Shot { at: number; dur: number; name: string; pos: Vec3; look: Vec3; lens: number; cut?: "cut" | "blend"; blend?: number; move?: ShotSpec["move"]; moveAmount?: number }

export interface TransitionData {
  location: LocationId;
  mood: MoodId;
  duration: number;
  /** Where you start (a spot), facing (degrees, 0 = +z), and whether you start seated. */
  start: { at: Spot; yaw: number; sat?: boolean };
  /** The door's opening at t = 0 (degrees). */
  door0: number;
  steps: Step[];
  /** Shots, in the set's own metres (car-local / door-local spots are fine: the car stands at 0). */
  shots: (f: SpotFn) => Shot[];
  /**
   * A low car (the sports car, the supercar: the floor under the road, CAR_FIT): our seated man is taller
   * than its cabin, so the moments he sits low inside are filmed from the car's far side, the body between
   * him and the lens (RUL-3D-005: nobody is ever SEEN going into anything). `fit` gives the car's numbers.
   */
  lowShots?: (f: SpotFn, fit: CarFit) => Shot[];
  /** Fade from black at the start, to black at the end (s). */
  fadeIn: number;
  fadeOut: number;
}
type SpotFn = (s: Spot) => Vec3;

/** Open: how far each door swings (degrees). */
export const CAR_DOOR_OPEN = 74;
export const HOUSE_DOOR_OPEN = -86;

export const TRANSITION_DATA: Record<TransitionKind, TransitionData> = {
  // walk from the gate to the driver's door, open it, sit in (back first, as people do), swing the legs in, it shuts
  "garden-car": {
    location: "driveway", mood: "golden-hour", duration: 3.9, start: { at: "approach", yaw: 160 }, door0: 0, fadeIn: 0.25, fadeOut: 0.3,
    steps: [
      { do: "walk", at: 0, dur: 1.15, to: ["handle-stand"] },
      { do: "turn", at: 1.05, dur: 0.3, yaw: 90 },
      // pull it open: the hand lets go by ~15 degrees open, so his arm never crosses the door as it swings past him
      { do: "grip", at: 1.0, dur: 0.64, hand: "R", door: "car", handle: "handle" },
      { do: "lean", at: 0.95, dur: 0.8 },
      { do: "swing", at: 1.46, dur: 0.6, door: "car", to: CAR_DOOR_OPEN },
      { do: "rest-hands", at: 2.1, dur: 1.8 },
      // a step back as it swings out at him (its back edge passes where his arm hung: 14 cm, measured), then in
      { do: "slide", at: 1.45, dur: 0.32, to: ["handle-back"], yaw: 90 },
      { do: "walk", at: 1.8, dur: 0.4, to: ["wedge"], gait: "walk" },
      { do: "turn", at: 2.02, dur: 0.2, yaw: -90 },
      { do: "clip", at: 2.15, dur: 0.85, clip: "sit-down", blendIn: 0.2 },
      { do: "duck", at: 2.1, dur: 1.2 },
      { do: "slide", at: 2.2, dur: 0.6, to: ["sill", "seat-out"], yaw: -90 },
      { do: "clip", at: 2.9, dur: 1.0, clip: "sit", blendIn: 0.15 },
      { do: "slide", at: 2.85, dur: 0.5, to: ["seat"], yaw: 0 },
      { do: "swing", at: 3.25, dur: 0.45, door: "car", to: 0 },
    ],
    shots: (P) => {
      const h = P("handle-stand");
      return [
        { at: 0, dur: 1.35, name: "To the car", pos: [h[0] - 3.4, 1.45, h[2] - 3.6], look: [h[0] + 0.3, 1.0, h[2] + 0.4], lens: 26, move: "dolly-in", moveAmount: 0.3 },
        // from behind and out from the open door: the door is beyond him, so the gap he sits through is in plain sight
        { at: 1.35, dur: 2.55, name: "In he gets", pos: [h[0] - 2.1, 1.5, h[2] - 1.7], look: [h[0] + 0.8, 0.78, h[2] + 0.7], lens: 30 },
      ];
    },
    lowShots: (P, f) => {
      const h = P("handle-stand");
      return [
        { at: 0, dur: 1.35, name: "To the car", pos: [h[0] - 3.4, 1.45, h[2] - 3.6], look: [h[0] + 0.3, 1.0, h[2] + 0.4], lens: 26, move: "dolly-in", moveAmount: 0.3 },
        { at: 1.35, dur: 1.2, name: "Onto the sill", pos: [h[0] - 2.1, 1.5, h[2] - 1.7], look: [h[0] + 0.8, 0.78, h[2] + 0.7], lens: 30 },
        // across the roof from the passenger's side: the car is between him and the lens as he settles low
        { at: 2.55, dur: 1.35, name: "The door shuts", pos: [f.width / 2 + 2.2, 1.35, f.door.z0 + 2.4], look: [-0.5, 0.7, (f.door.z0 + f.door.z1) / 2], lens: 30 },
      ];
    },
  },
  // seated in your bay, the door opens, legs out, stand, step clear, push it shut, two steps towards the gate
  "bay-out": {
    location: "car-bay", mood: "golden-hour", duration: 3.6, start: { at: "seat", yaw: 0, sat: true }, door0: 0, fadeIn: 0.25, fadeOut: 0.3,
    steps: [
      { do: "clip", at: 0, dur: 1.05, clip: "sit", blendIn: 0 },
      { do: "rest-hands", at: 0, dur: 1.75 },
      { do: "swing", at: 0.15, dur: 0.55, door: "car", to: CAR_DOOR_OPEN },
      { do: "slide", at: 0.55, dur: 0.45, to: ["seat-out"], yaw: -90 },
      { do: "clip", at: 0.95, dur: 1.1, clip: "stand-up", blendIn: 0.15 },
      { do: "duck", at: 0.4, dur: 1.3 },
      { do: "slide", at: 1.0, dur: 0.75, to: ["sill", "wedge"], yaw: -90 },
      { do: "walk", at: 1.8, dur: 0.6, to: ["clear"], gait: "walk" },
      { do: "turn", at: 2.25, dur: 0.3, yaw: 95 },
      { do: "swing", at: 2.3, dur: 0.6, door: "car", to: 0 },
      // (no hand on it: reaching the door's back edge from behind put his arm through its window frame as it
      // swung, 8-16 cm, measured; a swing of the arm and a shove reads the same)
      { do: "walk", at: 2.95, dur: 0.65, to: ["walk-off"], gait: "walk" },
    ],
    shots: (P) => {
      const s = P("wedge");
      return [
        // from behind and out from the door (it opens away from the lens): him in the seat, his legs out, up
        { at: 0, dur: 1.7, name: "The door opens", pos: [s[0] - 2.3, 1.45, s[2] - 2.1], look: [s[0] + 0.55, 0.85, s[2] + 0.45], lens: 30 },
        { at: 1.7, dur: 1.9, name: "Out and shut", pos: [s[0] - 3.6, 1.55, s[2] - 2.8], look: [s[0] + 0.1, 0.95, s[2] + 0.5], lens: 28, move: "dolly-out", moveAmount: 0.3 },
      ];
    },
    lowShots: (P, f) => {
      const s = P("wedge");
      return [
        // seated low and turning: from the passenger's side, the car between him and the lens
        { at: 0, dur: 1.3, name: "The door opens", pos: [f.width / 2 + 2.2, 1.35, f.door.z0 + 2.2], look: [-0.5, 0.75, (f.door.z0 + f.door.z1) / 2], lens: 30 },
        { at: 1.3, dur: 0.5, name: "Up and out", pos: [s[0] - 2.3, 1.45, s[2] - 2.1], look: [s[0] + 0.55, 0.85, s[2] + 0.45], lens: 30 },
        { at: 1.8, dur: 1.8, name: "Out and shut", pos: [s[0] - 3.6, 1.55, s[2] - 2.8], look: [s[0] + 0.1, 0.95, s[2] + 0.5], lens: 28, move: "dolly-out", moveAmount: 0.3 },
      ];
    },
  },
  // up the path, the handle, the door swings in, step through into the hallway
  "front-door": {
    location: "front-door", mood: "golden-hour", duration: 3.5, start: { at: "path", yaw: 0 }, door0: 0, fadeIn: 0.25, fadeOut: 0.35,
    steps: [
      { do: "walk", at: 0, dur: 1.35, to: ["door-step"] },
      { do: "grip", at: 1.05, dur: 0.76, hand: "L", door: "house", handle: "handle" },
      { do: "swing", at: 1.3, dur: 0.8, door: "house", to: HOUSE_DOOR_OPEN },
      { do: "walk", at: 1.8, dur: 1.65, to: ["threshold", "hall"], gait: "walk" },
    ],
    shots: (P) => {
      const d = P("door-step");
      return [
        { at: 0, dur: 1.9, name: "Up to the door", pos: [d[0] + 2.6, d[1] + 1.55, d[2] - 3.9], look: [d[0] - 0.2, d[1] + 1.1, d[2] + 0.3], lens: 26, move: "dolly-in", moveAmount: 0.4 },
        { at: 1.9, dur: 1.6, name: "Home", pos: [d[0] + 0.6, d[1] + 1.55, d[2] + 4.6], look: [d[0] - 0.1, d[1] + 1.05, d[2] + 0.2], lens: 26 },
      ];
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────
// 5. THE ONE BUILDER: data + native → a cut-scene script
// ─────────────────────────────────────────────────────────────────────────

/** Every spot of this clip, from your car's fit (car clips) or your door (the front door). */
export function spotsFor(n: Pick<TransitionNative, "kind" | "car" | "tier">): SpotFn {
  if (n.kind === "front-door") {
    const d = FRONT_DOORS[n.tier];
    const up = d.steps * STEP_H;
    const S: Record<string, Vec3> = {
      path: [d.hingeX + d.width / 2 + 0.15, 0, -4.0 - d.steps * STEP_D],
      "door-step": [d.hingeX + d.width - 0.42, up, -0.22],
      threshold: [d.hingeX + d.width * 0.62, up, WALL_T + 0.35],
      hall: [0.02, up, 1.75],
    };
    return (s) => S[s] ?? [0, up, 0];
  }
  const f = CAR_FIT[n.car];
  const side = -f.width / 2;
  const S: Record<string, Vec3> = {
    // walking in from the garden's gate behind the car, along the drive by the driver's side
    approach: [side - 1.15, 0, f.door.z1 - 2.1],
    // behind the door's back edge, clear of its swing (L + 0.25 from the hinge), the handle at his right hand (facing the car, his right is forward)
    "handle-stand": [side - 0.5, 0, f.door.z1 - 0.16],
    "handle-back": [side - 0.62, 0, f.door.z1 - 0.42],
    // in the open door's wedge (between the door and the body), by the seat
    wedge: [side - 0.24, 0, f.seat[2]],
    // on the sill's line, up on the cabin floor (stepping in, the feet go up before they go in)
    sill: [side - 0.02, Math.max(0.2, f.floor), f.seat[2]],
    "seat-out": [side + 0.32, f.floor, f.seat[2]],
    seat: f.seat,
    // out of the door's arc (L + 0.35 from the hinge, 20° open of it): the door swings shut clear of him
    clear: [side - 0.46 * (f.door.z0 - f.door.z1 + 0.35) / 1.35, 0, f.door.z0 - 1.27 * (f.door.z0 - f.door.z1 + 0.35) / 1.35],
    "walk-off": [side - 1.0, 0, f.door.z1 - 1.25],
    gate: [side - 1.2, 0, f.door.z1 - 4],
  };
  return (s) => S[s] ?? [0, 0, 0];
}

export function transitionScript(n: TransitionNative): CutsceneScript {
  const D = TRANSITION_DATA[n.kind];
  const P = spotsFor(n);
  const car = n.kind !== "front-door";
  const f = CAR_FIT[n.car];
  const fd = FRONT_DOORS[n.tier];
  const tracks: Track[] = [];
  const youAt = P(D.start.at);
  // the door: a prop whose origin is its hinge
  const doorId = car ? "door" : "hdoor";
  const doorAt: Vec3 = car ? [-f.width / 2, 0, f.door.z0] : [fd.hingeX, fd.steps * STEP_H, WALL_T];
  for (const s of D.steps) {
    if (s.do === "walk") {
      tracks.push({ type: "move", actor: "you", at: s.at, dur: s.dur, path: s.to.map(P), ...(s.from ? { from: P(s.from) } : {}), gait: s.gait ?? "walk", ease: 0.35 });
    } else if (s.do === "slide") {
      tracks.push({ type: "move", actor: "you", at: s.at, dur: s.dur, path: s.to.map(P), gait: "none", facing: s.yaw, ease: 0.5 });
    } else if (s.do === "turn") {
      tracks.push({ type: "turn", actor: "you", at: s.at, dur: s.dur, to: s.yaw });
    } else if (s.do === "clip") {
      tracks.push({ type: "clip", actor: "you", at: s.at, dur: s.dur, clip: s.clip, blendIn: s.blendIn ?? 0.2, blendOut: 0.2, ...(s.hold !== undefined ? { hold: s.hold } : {}) });
    } else if (s.do === "grip") {
      tracks.push({ type: "reach", actor: "you", at: s.at, dur: s.dur, hand: s.hand, target: { prop: s.door === "car" ? "door" : "hdoor", handle: s.handle }, grip: "grip", toolGrip: true, blendIn: 0.35, blendOut: 0.35 });
    } else if (s.do === "rest-hands") {
      // the hands on the thighs, in his own frame (x his left, z his front, from his feet): sitting, they rest there
      for (const hand of ["L", "R"] as const) tracks.push({ type: "reach", actor: "you", at: s.at, dur: s.dur, hand, target: { actor: "you", local: [hand === "L" ? 0.13 : -0.13, 0.62, 0.24] }, grip: "relax", blendIn: 0.35, blendOut: 0.35 });
    } else if (s.do === "lean") {
      const hy = car ? doorHandle(f)[1] : 1;
      // 0.3 rad of bend for each `amount` (perform3d lean-in): a supercar's 0.73 m handle wants about 0.55
      const amount = Math.max(0, Math.min(2, (0.98 - hy) / 0.14));
      if (amount > 0.05) tracks.push({ type: "pose", actor: "you", at: s.at, dur: s.dur, pose: "lean-in", amount, blendIn: 0.3, blendOut: 0.35 });
    } else if (s.do === "duck") {
      if (car && f.floor < 0) tracks.push({ type: "pose", actor: "you", at: s.at, dur: s.dur, pose: "lean-in", amount: 2, blendIn: 0.3, blendOut: 0.35 });
    } else if (s.do === "swing") {
      tracks.push({ type: "prop", prop: s.door === "car" ? "door" : "hdoor", action: "place", at: s.at, dur: s.dur, to: doorAt, yaw: s.to });
    }
  }
  const low = car && f.floor < 0 && D.lowShots;
  const cams: CameraTrack[] = (low ? D.lowShots!(P, f) : D.shots(P)).map((s) => ({
    type: "camera", at: s.at, dur: s.dur, name: s.name, cut: s.cut ?? "cut", ...(s.blend ? { blend: s.blend } : {}),
    shot: { preset: "wide", subject: { actor: "you" }, fixed: { pos: s.pos, look: s.look, lens: s.lens }, ...(s.move ? { move: s.move, moveAmount: s.moveAmount } : {}) },
  }));
  tracks.push(...cams);
  tracks.push({ type: "transition", kind: "fade-in", at: 0, dur: D.fadeIn });
  tracks.push({ type: "transition", kind: "fade-out", at: D.duration - D.fadeOut, dur: D.fadeOut });
  return {
    id: `transition-${n.kind}`,
    title: TRANSITION_LABEL[n.kind],
    duration: D.duration,
    set: { location: D.location, mood: D.mood, options: { car: n.car, tier: n.tier, club: n.club } },
    cast: [{ id: "you", role: "you", mark: youAt, face: D.start.yaw }],
    props: car
      ? [
        { id: "car", kind: "car", at: [0, 0, 0], yaw: 0, label: n.car },
        { id: "door", kind: "car-door", at: doorAt, yaw: D.door0, label: n.car },
      ]
      : [{ id: "hdoor", kind: "house-door", at: doorAt, yaw: D.door0, label: n.tier }],
    tracks,
    beats: D.steps.filter((s) => s.do === "walk" || s.do === "swing").map((s, i) => ({ name: s.do === "walk" ? `walk ${i + 1}` : "the door", at: s.at, dur: s.dur })),
    seed: 7,
    source: { kind: "fixture" },
  };
}

/** Every clip's length is 2-4 s (Harry: "tiny cut scenes"). */
export const CLIP_MIN = 2, CLIP_MAX = 4;
/** The car's own data for the clip (the drive's DRIVE_CARS: its paint, its name). */
export const carOf = (id: DriveCarId) => DRIVE_CARS[id];
