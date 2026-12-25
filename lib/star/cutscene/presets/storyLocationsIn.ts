/**
 * STORY MODE'S INSIDE PLACES, the data half (the 3D half is storySetsIn.ts): where people stand and sit, where the
 * camera may go, what nobody may walk through. Metres, y up, yaw in degrees here (0 faces +z, the open side).
 */
import type { LocationPreset, Mark } from "./locations";
import type { Vec3 } from "../types";
import { KITCHEN } from "../storyIn/kitchen";

const m = (x: number, y: number, z: number, yawDeg = 0): Mark => ({ pos: [x, y, z], yaw: (yawDeg * Math.PI) / 180 });
const solid = (name: string, x: number, z: number, w: number, d: number, h: number): { name: string; min: Vec3; max: Vec3 } => ({ name, min: [x - w / 2, 0, z - d / 2], max: [x + w / 2, h, z + d / 2] });

const K = KITCHEN;
export const STORY_LOCATIONS_IN = {
  kitchen: {
    id: "kitchen", name: "The Rooks' kitchen", mood: "interior-warm", indoor: true,
    marks: {
      // sitting: behind the table (you), at its end (Dad), on the stool in the middle of the floor
      table: m(K.table.x - 0.24, 0, K.table.z - 0.6, -14), chair: m(K.table.x + 0.81, 0, K.table.z + 0.02, -84), stool: m(K.stool.x, 0, K.stool.z, 6),
      "stool-back": m(K.stool.x - 0.03, 0, K.stool.z - 0.44, 6), door: m(-1.52, 0, -0.86, 48), kettle: m(0.42, 0, -0.98, 158), "back-door": m(-1.32, 0, -1.28, 20),
      // things: the table's near corner, the floor by the back door
      "put.table": m(K.table.x - 0.02, K.table.top + 0.002, K.table.z + 0.12, 0), "put.bag": m(...K.bag, 24),
    },
    establish: { pos: [-0.1, 1.62, 3.75], look: [-0.04, 1.02, 0], lens: 25 },
    bounds: { min: [-1.85, 0.3, -1.75], max: [1.85, 2.3, 4.1] },
    solids: [solid("table", K.table.x, K.table.z, K.table.w, K.table.d, K.table.top), solid("units", 0.27, -1.61, 2.2, 0.58, 0.91), solid("fridge", K.fridge.x, K.fridge.z, K.fridge.w, K.fridge.d, K.fridge.h), solid("washer", -1.68, 1.36, 0.6, 0.6, 0.86)],
  },
} satisfies Record<string, LocationPreset>;
