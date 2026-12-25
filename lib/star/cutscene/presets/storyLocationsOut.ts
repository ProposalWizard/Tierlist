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
const boxed = (name: string, at: Vec3, w: number, h: number, l: number, yaw: number): { name: string; min: Vec3; max: Vec3 } => {
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), x = (l * s + w * c) / 2, z = (l * c + w * s) / 2;
  return { name, min: [at[0] - x, 0, at[2] - z], max: [at[0] + x, h, at[2] + z] };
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

export const STORY_LOCATIONS_OUT = { rec };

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
};
/** The named things a script's `[cam prop …]` can point at. */
export const STORY_OUT_THINGS: Record<string, Record<string, Vec3>> = {
  rec: { car: [-19.4, 1.0, -3.0], car2: [-19.7, 1.0, -7.0], tree: [-17.5, 1.5, -10.6], bags: [-7.7, 0.3, 0.75] },
};

/** A story place and mood (the words the script uses) → the place, the light and what is on show. */
export interface OutSceneSet { location: LocationPreset["id"]; mood: MoodId; options?: Record<string, string | number | boolean> }
