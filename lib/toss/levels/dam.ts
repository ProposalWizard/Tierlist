/**
 * World 6: the Dam, on a clear cold morning, from the mist on the lake to the sun on the whole valley. Off the jetty
 * first, along the road and under the tower, skimming on the lake, then over the edge: down to a cushion and back up, up the face of the wall, into a giant duck, by
 * helicopter, by cable car, down the flume with the water, and last of all off the top into the biggest hoop there is.
 */
import type { Level, Star, Toy } from "../types";

const FIRST: Star = { icon: "straight", say: "No bounce", need: [{ straight: true }] }, clean = (say: string, ...not: string[]): Star => ({ icon: "clean", say, need: [{ straight: true }, { not }] });
const HOOP: Toy = { kind: "damhoop", id: "hoop", at: [0, -61, -188], yaw: 0 }, TANK: Toy = { kind: "tank", id: "tank", at: [-50, -51, -82] };
export const DAM_LEVELS: Level[] = [
  {
    id: "d01", name: "Cast Off", set: "dam", mood: { night: 1 },
    cam: { at: [1.9, -1.7, 60.2], look: [-1.6, -5.2, 18], fov: 50 }, ball: [1.5, -4.35, 54.6], reach: [12, 54], loft: [45, 39],
    toys: [HOOP, { kind: "tub", id: "boat", at: [-3.4, -5.2, 13.4], yaw: 62, as: "boat" }], target: "boat", par: 3,
    stars: [{ icon: "in", say: "Into the work boat", need: [] }, FIRST, clean("Don't touch the sides", "rim", "outside")],
  },
  {
    id: "d09", name: "Toll Gate", set: "dam", mood: { night: 0.9 },
    cam: { at: [33.2, 2.4, -1.5], look: [-6, -3.2, -2.2], fov: 46 }, ball: [28.2, 0, -1.4], reach: [6, 82], loft: [20.47, 16],
    toys: [HOOP, { kind: "tollbar", id: "bar", at: [7.6, 0, 3.5], yaw: 90, long: 6.5, secs: 7 }, { kind: "goal", id: "goal", at: [-33, 0, -3.3], yaw: 82, w: 3.8, h: 2.4 }], target: "goal", par: 4,
    stars: [{ icon: "goal", say: "Through the tower, in the goal", need: [] }, { icon: "over", say: "Jump over the bar", need: [{ does: "bar", what: "over" }] }, { icon: "one", say: "Over the bar, one bounce", need: [{ does: "bar", what: "over" }, { most: 1 }] }],
  },
  {
    id: "d02", name: "Skimming Stone", set: "dam", mood: { night: 0.8 },
    cam: { at: [1.2, -2.3, 60.4], look: [2.4, -5.0, 100], fov: 44 }, ball: [1.5, -4.35, 66.4], reach: [7, 44], loft: [13, 9],
    toys: [HOOP, { kind: "polo", id: "polo", at: [3.8, -5.05, 131.5], yaw: 180 }], target: "polo", par: 4,
    stars: [{ icon: "goal", say: "In the floating goal", need: [] }, { icon: "skim", say: "Skim it off the water", need: [{ off: "lake" }] }, { icon: "skim2", say: "Skim it twice, no post", need: [{ off: "lake", times: 2 }, { not: ["rim"] }] }],
  },
  {
    id: "d03", name: "Over the Edge", set: "dam", mood: { night: 0.6 },
    cam: { at: [44.9, 4.2, -9.6], look: [46, -30.5, -48], fov: 60 }, ball: [45.0, 0, -11.8], reach: [8, 42], loft: [34, 28],
    toys: [HOOP, { kind: "cushion", id: "cushion", at: [46, -28, -51] }, { kind: "tub", id: "truck", at: [46, -33, -79], yaw: 0, as: "truck" }], target: "truck", aim: [46, -26.5, -51], par: 5,
    ride: [{ by: [46, -26, -50], at: [41.5, -13, -33], look: [46, -30, -66], hold: 0.3, fov: 60 }, { by: [46, -30, -78], at: [40.5, -22, -62], look: [46, -31, -79], hold: 0.4, fov: 58 }],
    stars: [{ icon: "in", say: "Down, and up into the truck", need: [] }, { icon: "boing", say: "Off the big cushion", need: [{ off: "cushion" }] }, { icon: "one", say: "One bounce, not the sides", need: [{ off: "cushion" }, { most: 1 }, { not: ["rim", "outside"] }] }],
  },
  {
    id: "d10", name: "Big Duck", set: "dam", mood: { night: 0.42 },
    cam: { at: [40.98, -24.10, -55.56], look: [21.94, -54.74, -72.83], fov: 56 }, ball: [39.5, -28, -56.9], reach: [22, 105], loft: [38, 30],
    toys: [HOOP, TANK, { kind: "duck", id: "duck", at: [-8, -82, -100], round: 6, secs: 26 }], target: "duck", par: 6,
    ride: [{ by: [32, -21, -62.5], at: [40.5, -18, -55.5], look: [0, -62, -92], hold: 0.8, fov: 68 }, { by: [16, -22, -75], at: [26.5, -17.5, -67], look: [-4, -66, -95], hold: 0.8, fov: 68 }, { by: [8, -50, -72], at: [22, -46, -62], look: [-8, -80, -100], hold: 0.5, fov: 56 }],
    stars: [{ icon: "in", say: "In the big duck's back", need: [] }, FIRST, clean("Don't touch the duck", "rim", "head", "tail")],
  },
  {
    id: "d04", name: "Up the Wall", set: "dam", mood: { night: 0.48 },
    cam: { at: [5.4, -79.55, -76.3], look: [4.95, -76.75, -66.3], fov: 74 }, ball: [5.2, -80.6, -71.8], reach: [60, 170], loft: [64, 62],
    toys: [HOOP, TANK, { kind: "gallery", id: "gallery", deg: 2.4, y: -32 }], target: "gallery", par: 5,
    opens: { cam: { at: [26, 16, -52], look: [-4, -40, -14], fov: 66 }, via: [[22, -30, -74]], secs: 3.4 },
    ride: [{ by: [5, -26, -32], at: [10, -42, -56], look: [4, -30, -8], hold: 0.35, fov: 60 }],
    stars: [{ icon: "in", say: "In at the open door", need: [] }, FIRST, clean("Don't touch the edges", "rim")],
  },
  {
    id: "d05", name: "Air Mail", set: "dam", mood: { night: 0.34 },
    cam: { at: [15.5, 3.1, 0.6], look: [12.6, 1.5, -11.2], fov: 62 }, ball: [14.6, 0, -4.2], reach: [12, 50], loft: [54, 46],
    toys: [HOOP, { kind: "cradle", id: "chopper", from: [1, 1, -36], to: [9, 1, -36], secs: 8, swing: true, as: "chopper" }, { kind: "tank", id: "tank", at: [-50, -51, -82] }], target: "chopper", par: 6,
    stars: [{ icon: "chopper", say: "By helicopter to the water tank", need: [] }, { icon: "moving", say: "Kick while it flies", need: [{ does: "chopper", what: "moving" }] }, clean("No bounce, not the sides", "rim", "outside", "inside")],
    then: [{ on: "chopper", cam: { at: [8.2, 5.6, -33.6], look: [-4, -3, -44], fov: 58 }, ball: [5, 1.14, -36], reach: [10, 84], loft: [32, 26], target: "tank", secs: 1.6, ride: [{ by: [-20, 3, -56], at: [-8, 5, -42], look: [-50, -46, -82], hold: 0.3, fov: 56 }, { by: [-48, -44, -80], at: [-34, -34, -64], look: [-50, -47, -82], hold: 0.5, fov: 54 }], toys: [{ kind: "cradle", id: "chopper", from: [5, 1, -36], to: [14, 11, -30], secs: 9, as: "chopper" }] }],
  },
  {
    id: "d06", name: "Cable Car", set: "dam", mood: { night: 0.22 },
    cam: { at: [-13.6, 3.2, 2.6], look: [-13, -5, -30], fov: 56 }, ball: [-13.8, 0, -3.4], reach: [8, 44], loft: [46, 38],
    toys: [HOOP, { kind: "cradle", id: "gondola", from: [-19, -7, -35], to: [-9, -7, -35], secs: 9, swing: true, as: "gondola" }, { kind: "tub", id: "hatch", at: [31, -68, -84], yaw: 0, as: "hatch" }], target: "gondola", par: 7,
    stars: [{ icon: "in", say: "Ride, then down the hatch", need: [] }, { icon: "moving", say: "Kick while it moves", need: [{ does: "gondola", what: "moving" }] }, FIRST],
    then: [{ on: "gondola", cam: { at: [-16.9, 0.2, -30.6], look: [-7.5, -8.6, -41.8], fov: 62 }, ball: [-14, -6.86, -35], reach: [12, 74], loft: [30, 24], target: "hatch", secs: 1.3, ride: [{ by: [12, -14, -62], at: [-6, -2, -41], fov: 58 }, { by: [30, -58, -83], at: [16, -42, -66], look: [31, -64, -84], hold: 0.5, fov: 56 }], toys: [{ kind: "cradle", id: "gondola", from: [-14, -7, -35], to: [-44, -3, -35], secs: 11, as: "gondola" }] }],
  },
  {
    id: "d07", name: "White Water", set: "dam", mood: { night: 0.1 }, lasts: 20,
    cam: { at: [-30.2, 6.4, -3.6], look: [-44.3, -0.6, -15.4], fov: 64 }, ball: [-35.4, 0, -8.2], reach: [6, 38], loft: [34, 26],
    toys: [HOOP, TANK, { kind: "lifering", id: "ring", at: [-17.6, -82, -88.6] }], target: "ring", aim: [-57, -9.3, -25.8], par: 4,
    ride: [{ by: [-48, -26, -39], at: [-53, -6, -28], fov: 62 }, { by: [-37, -55, -58], at: [-44, -31, -46], fov: 62 }, { by: [-27, -57, -73], at: [-31, -40, -58], fov: 60 }, { by: [-18, -80, -88], at: [-21, -60, -72], look: [-17.6, -82, -88.6], hold: 0.4, fov: 62 }],
    stars: [{ icon: "in", say: "Down the flume, into the ring", need: [] }, { icon: "flume", say: "Don't touch the walls", need: [{ does: "stream", what: "in" }, { not: ["wall"] }] }, { icon: "clean", say: "No walls, and clean in the ring", need: [{ does: "stream", what: "in" }, { not: ["wall", "rim", "ground"] }] }],
  },
  {
    id: "d08", finale: true, name: "Nothing but Net", set: "dam", mood: { night: 0 },
    cam: { at: [0.25, 21.2, -4.6], look: [0.2, -14, -70], fov: 52 }, ball: [0, 17, -9.0], reach: [90, 225], loft: [30, 33],
    toys: [HOOP, TANK], target: "hoop", par: 8,
    opens: { cam: { at: [-34, 40, 62], look: [0, 6, -10], fov: 60 }, via: [[-15, 33, 26]], secs: 4 },
    chase: { back: 3.6, up: 1.5, stop: 9, fov: 62 },
    reveals: { cam: { at: [3, -66, -134], look: [0, -34, -12], fov: 70 }, secs: 5.5 },
    stars: [{ icon: "hoop", say: "The biggest hoop in the world", need: [] }, FIRST, clean("Nothing but net", "rim", "board", "arm")],
  },
];
