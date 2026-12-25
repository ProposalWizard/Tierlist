/**
 * STORY MODE'S INSIDE PLACES, the data half (the 3D half is storySetsIn.ts): where people stand and sit, where the
 * camera may go, what nobody may walk through. Metres, y up, yaw in degrees here (0 faces +z, the open side).
 */
import type { LocationPreset, Mark } from "./locations";
import type { Vec3 } from "../types";
import { KITCHEN } from "../storyIn/kitchen";
import { DRESSING } from "../storyIn/dressing";
import { OFFICE } from "../storyIn/office";
import { PUB } from "../storyIn/pub";
import { CANTEEN_IN } from "../storyIn/canteen";
import { PRESS } from "../storyIn/press";

const m = (x: number, y: number, z: number, yawDeg = 0): Mark => ({ pos: [x, y, z], yaw: (yawDeg * Math.PI) / 180 });
const solid = (name: string, x: number, z: number, w: number, d: number, h: number): { name: string; min: Vec3; max: Vec3 } => ({ name, min: [x - w / 2, 0, z - d / 2], max: [x + w / 2, h, z + d / 2] });

const K = KITCHEN, D = DRESSING, O = OFFICE.desk;
export const STORY_LOCATIONS_IN = {
  kitchen: {
    id: "kitchen", name: "The Rooks' kitchen", mood: "interior-warm", indoor: true,
    marks: {
      // sitting: behind the table (you), at its end (Dad), on the stool in the middle of the floor
      table: m(K.table.x - 0.24, 0, K.table.z - 0.6, -14), chair: m(K.table.x + 0.81, 0, K.table.z + 0.02, -84), stool: m(K.stool.x, 0, K.stool.z, 4),
      // Mum behind his shoulder, so we see both faces; Dad at the sink, filling the kettle
      "stool-back": m(K.stool.x - 0.27, 0, K.stool.z - 0.43, 33), door: m(-1.52, 0, -0.8, 48), kettle: m(0.02, 0, -0.8, 176), "back-door": m(-1.3, 0, -1.16, 20),
      // things: the table's near corner, the floor by the back door
      "put.table": m(K.table.x - 0.02, K.table.top + 0.002, K.table.z + 0.12, 0), "put.bag": m(...K.bag, 24),
    },
    // stood in the near left corner, head height: a chair and the washing close, the people, then the yard in the rain
    establish: { pos: [-1.55, 1.4, 2.62], look: [0.5, 0.94, -0.75], lens: 23 },
    bounds: { min: [-1.85, 0.3, -1.6], max: [1.85, 1.8, 3.4] },
    solids: [solid("table", K.table.x, K.table.z, K.table.w, K.table.d, K.table.top), solid("units", 0.34, -1.46, 2.12, 0.58, 0.91), solid("fridge", K.fridge.x, K.fridge.z, K.fridge.w, K.fridge.d, K.fridge.h), solid("washer", -1.68, 1.02, 0.6, 0.6, 0.86), solid("chair3", -0.42, 1.86, 0.46, 0.46, 0.9)],
  },
  "city-dressing-room": {
    id: "city-dressing-room", name: "Kingsmoor City's dressing room", mood: "interior-cool", indoor: true,
    marks: {
      door: m(-0.8, 0, 1.75, 180),
      // the left bench: whoever sits next to you, and right down the end; the bench over the way
      bench: m(-1.41, 0, -0.35, 90), "bench-end": m(-1.41, 0, -2.3, 90), bench2: m(1.41, 0, -0.85, 270),
      peg: m(-1.16, 0, 0.42, 290), table: m(0.2, 0, -0.72, 318), board: m(-0.42, 0, -2.95, 6),
      "put.bench": m(-1.45, D.bench.top + 0.002, 0.05, 90), "put.table": m(D.couch.x - 0.1, D.couch.top + 0.002, D.couch.z + 0.3, 0), "put.bag": m(-1.44, D.bench.top + 0.002, 0.5, 90), "put.floor": m(-0.9, 0.002, -0.2, 60),
    },
    // stood by the door: the skip and a net of balls near you, the benches, then the board, the showers, the rain
    establish: { pos: [-0.08, 1.42, 2.62], look: [0.0, 0.98, -1.6], lens: 23 },
    bounds: { min: [-1.7, 0.3, -3.5], max: [1.7, 1.95, 4] },
    solids: [solid("bench (left)", -D.bench.x, -0.92, D.bench.w, 4.55, D.bench.top), solid("bench (right)", D.bench.x, -0.92, D.bench.w, 4.55, D.bench.top), solid("couch", D.couch.x, D.couch.z, D.couch.w, D.couch.d, D.couch.top), solid("skip", D.skip.x, D.skip.z, D.skip.w, D.skip.d, D.skip.h)],
  },
  "gaffer-office": {
    id: "gaffer-office", name: "Vic's office", mood: "interior-warm", indoor: true,
    marks: {
      desk: m(0, 0, -1.2, 0), chair: m(0.02, 0, 0.13, 180),
      // Clive looks out at his parking space; Len stays by the wall in his coat
      window: m(1.08, 0, -1.55, 200), corner: m(-1.22, 0, -0.62, 62), door: m(1.3, 0, 1.4, 215),
      "put.desk": m(0.02, O.top + 0.002, -0.4, 0), "put.pass": m(0.26, O.top + 0.002, -0.3, 20), "put.drawing": m(-0.52, 1.56, -2.075, 0), "put.floor": m(0.5, 0.002, 0.35, 0),
    },
    // behind your chair, at your height, so you look past the flags and his coat at him, and past him at the rain
    establish: { pos: [0.72, 1.44, 2.05], look: [-0.06, 0.92, -1.0], lens: 23 },
    bounds: { min: [-1.75, 0.3, -1.95], max: [1.75, 1.95, 4] },
    solids: [solid("desk", O.x, O.z, O.w, O.d, O.top), solid("cabinet", -1.66, -1.35, 0.5, 0.56, 1.34), solid("cupboard", 1.74, 0.1, 0.4, 1.4, 0.8)],
  },
  feathers: {
    id: "feathers", name: "The Feathers", mood: "interior-warm", indoor: true,
    marks: {
      // Nicky on the settle with the clean square behind him, Clive round the side, your back to the room
      table: m(-1.62, 0, -2.74, 0), table2: m(-2.36, 0, -1.4, 82), chair: m(-1.34, 0, -0.68, 194),
      // the bar: Dad on a high stool, you next to him, Keith behind it; both of them can see the telly
      bar: m(0.94, PUB.stool, -1.0, 100), bar2: m(0.78, 0, -0.12, 118), behind: m(2.14, 0, -0.9, 262), door: m(-0.1, 0, 1.75, 180),
      "put.table": m(-1.52, PUB.table.top + 0.003, -1.28, 180), "put.coat": m(-1.34, 0.92, -0.45, 0), "put.bar": m(1.34, PUB.bar.top + 0.003, -0.72, 90), "put.square": m(-1.62, 1.72, -3.08, 0),
    },
    establish: { pos: [-0.12, 1.42, 2.0], look: [-0.3, 1.04, -1.6], lens: 23 },
    bounds: { min: [-2.55, 0.3, -2.95], max: [2.5, 1.95, 3.6] },
    solids: [solid("bar", 1.5, -1.08, 0.66, 3.3, PUB.bar.top), solid("good table", -1.62, -1.42, 0.98, 0.72, 0.74), solid("settle", -1.62, -2.83, 2.1, 0.46, 0.46), solid("near table", -0.8, 0.86, 0.66, 0.66, 0.72)],
  },
  "front-room": {
    id: "front-room", name: "The front room", mood: "interior-warm", indoor: true,
    marks: { sofa: m(-1.4, 0, -0.3, 82), armchair: m(-0.0, 0, -1.28, 20), door: m(1.2, 0, 0.35, 236), "put.table": m(-0.3, 0.405, 0.0, 0), "put.sofa": m(-1.4, 0.45, -0.95, 90) },
    establish: { pos: [0.5, 1.42, 2.1], look: [-0.35, 0.96, -1.1], lens: 23 },
    bounds: { min: [-1.8, 0.3, -1.85], max: [1.8, 1.95, 3.8] },
    solids: [solid("sofa", -1.5, -0.42, 0.86, 1.86, 0.44), solid("armchair", -0.02, -1.34, 0.86, 0.8, 0.44), solid("telly", 1.25, -1.5, 0.9, 0.7, 1.2), solid("coffee table", -0.32, -0.1, 0.48, 0.86, 0.4)],
  },
  "city-press-room": {
    id: "city-press-room", name: "Kingsmoor City's press room", mood: "interior-cool", indoor: true,
    marks: { table: m(0.3, 0, -0.62, 0), side: m(1.48, 0, -0.6, 352), front: m(-0.62, 0, 1.86, 172), front2: m(0.98, 0, 2.05, 194), door: m(-2.15, 0, 0.72, 90), "put.table": m(0.36, PRESS.table.top + 0.002, -0.06, 0) },
    establish: { pos: [0.16, 1.46, 3.3], look: [0.34, 1.12, -0.6], lens: 25 },
    bounds: { min: [-2.5, 0.3, -1.5], max: [2.5, 2.05, 5.9] },
    solids: [solid("table", PRESS.table.x, PRESS.table.z, PRESS.table.w, PRESS.table.d, PRESS.table.top)],
  },
  "city-tunnel": {
    id: "city-tunnel", name: "The tunnel", mood: "floodlit-night", indoor: true,
    marks: {
      // your line down the left, Garrity at the front of it; the other line comes in on the right; Vic by the bell
      line: m(-0.36, 0, 0.62, 176), line2: m(-0.6, 0, -0.42, 168), front: m(-0.44, 0, -1.35, 182), off: m(0.52, 0, 0.42, 182), wall: m(1.3, 0, -0.5, 285),
      steps: m(0.12, 0, -2.56, 4), door: m(0.1, 0, 2.3, 180), "put.floor": m(0.3, 0.002, -2.0, 30),
    },
    establish: { pos: [0.22, 1.5, 2.75], look: [-0.04, 1.32, -2.4], lens: 23 },
    bounds: { min: [-1.4, 0.3, -2.1], max: [1.4, 2.0, 4.6] },
    solids: [solid("steps", 0, -3.0, 2.72, 1.3, 0.88), solid("skip", -1.27, 1.62, 0.64, 0.88, 0.6)],
  },
  "city-canteen": {
    id: "city-canteen", name: "Kingsmoor City's canteen", mood: "interior-warm", indoor: true,
    marks: { machine: m(-1.2, 0, -1.2, 184), door: m(0.66, 0, 0.45, 222), "put.machine": m(CANTEEN_IN.machine.x - 0.09, 1.31, -1.84, 0) },
    establish: { pos: [0.34, 1.44, 2.25], look: [-0.36, 1.08, -1.7], lens: 23 },
    bounds: { min: [-2.3, 0.3, -2.4], max: [2.3, 1.95, 3.9] },
    solids: [solid("machine", CANTEEN_IN.machine.x, CANTEEN_IN.machine.z, 0.96, 0.8, 1.9), solid("far table", 1.35, -0.55, 0.78, 1.3, 0.75), solid("near table", -0.72, 1.05, 0.74, 0.72, 0.75), solid("trolley", 2.12, 1.0, 0.5, 0.6, 1.45)],
  },
} satisfies Record<string, LocationPreset>;
