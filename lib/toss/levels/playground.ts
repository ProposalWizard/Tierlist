/**
 * World 2: the School Playground, on a hard bright morning. New things come one at a time (hoop,
 * space hopper, bell, frozen seesaw, roundabout, climbing frame, roof, classroom), then they set
 * each other off. The runs are clockwork: the same kick always sets off the same run.
 */
import type { Level, Ride, Star } from "../types";

const HOOP: Star = { icon: "in", say: "In the hoop", need: [] };
/** The run past the classroom door: slide, seesaw, hoop. Three levels end with it. */
const RUN: Level["toys"] = [
  { kind: "seesaw", id: "seesaw", at: [6.52, 0, -8.1], yaw: 0, speed: 7 },
  { kind: "hoop", id: "hoop", at: [8.42, 0, -8.1], yaw: -90, h: 2.35 },
];

/** The camera's own way along it: over the desks, out of the door behind the ball, then round to see the hoop. */
const ALONG: Ride[] = [
  { by: [0.9, 1.8, -8.1], at: [-1.7, 2.6, -7.95], fov: 60 },
  { by: [2.7, 1.1, -8.1], at: [0.7, 2.35, -8.1], fov: 62 },
  { by: [4.9, 0.4, -8.1], at: [2.9, 2.1, -7.6], look: [7, 1.0, -8.1], hold: 0.35, fov: 62 },
  { by: [6.0, 0.3, -8.1], at: [4.3, 2.0, -5.3], look: [7.5, 1.3, -8.1], hold: 0.6, fov: 60 },
  { by: [8.4, 2.4, -8.1], at: [5.6, 2.0, -4.6], look: [8.0, 1.6, -8.1], hold: 0.55, fov: 58 },
];
export const PLAYGROUND_LEVELS: Level[] = [
  {
    id: "p02", name: "Hop It", set: "playground",
    cam: { at: [-0.8, 1.9, 6.1], look: [0.95, 0.45, -1.2], fov: 60 },
    ball: [-0.3, 0, 3.2], reach: [1.4, 5.4], loft: [62, 54],
    toys: [{ kind: "hopper", id: "hopper", at: [0.62, 0, 0.75] }, { kind: "bin", id: "bin", at: [1.2, 0, -0.55], yaw: -18, lid: "back" }],
    target: "bin", par: 4,
    stars: [{ icon: "in", say: "In the bin", need: [] }, { icon: "hopper", say: "Bounce it off the hopper", need: [{ off: "hopper" }] }, { icon: "clean", say: "Hopper, then don't touch the rim", need: [{ off: "hopper" }, { not: ["rim", "outside", "lid"] }] }],
  },
  {
    id: "p01", name: "Cold Start", set: "playground",
    cam: { at: [1.15, 1.5, 4.7], look: [-0.15, 1.45, -3], fov: 60 },
    ball: [0.35, 0, 2.2], reach: [2.6, 9], loft: [66, 55],
    toys: [{ kind: "hoop", id: "hoop", at: [-0.35, 0, -2.2], yaw: 6, h: 2.2 }, { kind: "pigeons", id: "pigeons", spots: [[-2.1, 0, -1.6], [-2.5, 0, -1.2], [-1.8, 0, -1.0]] }],
    target: "hoop", par: 3,
    stars: [HOOP, { icon: "board", say: "In off the board", need: [{ off: "board" }] }, { icon: "swish", say: "Nothing but net", need: [{ not: ["rim", "board", "pole", "slab"] }] }],
  },
  {
    id: "p05", name: "Merry-Go-Round", set: "playground",
    cam: { at: [3.2, 1.9, 6.1], look: [4.35, 0.4, -1.2], fov: 60 },
    ball: [3.55, 0, 3.5], reach: [3.2, 7.8], loft: [58, 48],
    toys: [{ kind: "carousel", id: "carousel", at: [4.3, 0, -1.1], secs: 6.4, tub: 0 }],
    target: "carousel", par: 4,
    stars: [{ icon: "in", say: "In the tub", need: [] }, { icon: "clean", say: "Don't touch the rim", need: [{ not: ["rim", "outside", "deck"] }] }, { icon: "roundabout", say: "Bounce in off the roundabout", need: [{ off: "deck" }] }],
  },
  {
    id: "p07", name: "Swings", set: "playground",
    cam: { at: [5.1, 1.5, 7.4], look: [5.6, 0.75, 0.4], fov: 60 },
    ball: [5.2, 0, 5.0], reach: [0.2, 9], loft: [24, 34],
    toys: [{ kind: "swing", id: "swing", at: [5.6, 0, 2.3], yaw: 0, deg: 34, secs: 2.75 }, { kind: "goal", id: "goal", at: [5.75, 0, -0.8], yaw: 0, w: 1.7, h: 1.2 }],
    target: "goal", par: 4,
    stars: [{ icon: "in", say: "In the goal", need: [] }, { icon: "straight", say: "No bounce", need: [{ straight: true }, { not: ["swing"] }] }, { icon: "swing", say: "Knock it in off the swing", need: [{ off: "seat" }] }],
  },
  {
    id: "p04", name: "Frozen", set: "playground",
    cam: { at: [-1.4, 1.65, 6.1], look: [0.35, 0.95, -1.5], fov: 60 },
    ball: [-1.1, 0, 3.1], reach: [1.6, 9.5], loft: [60, 50],
    toys: [{ kind: "seesaw", id: "seesaw", at: [-0.35, 0, -1.3], yaw: 0, speed: 6.9 }, { kind: "hoop", id: "hoop", at: [1.62, 0, -1.3], yaw: -90, h: 2.35 }],
    target: "hoop", par: 3,
    stars: [HOOP, { icon: "seesaw", say: "Let the seesaw throw it", need: [{ does: "seesaw", what: "throw" }] }, { icon: "swish", say: "Straight in. No seesaw", need: [{ not: ["seesaw"] }] }],
  },
  {
    id: "p10", name: "Clockwork", set: "playground",
    cam: { at: [-1.6, 2.4, 6.9], look: [0.75, 0.35, -1.2], fov: 66 },
    ball: [-0.85, 0, 3.2], reach: [1.8, 10.5], loft: [60, 50],
    toys: [{ kind: "seesaw", id: "seesaw", at: [-0.9, 0, -0.9], yaw: 0, speed: 6.6 }, { kind: "carousel", id: "carousel", at: [2.5, 0, -0.9], secs: 2.4 }, { kind: "goal", id: "goal", at: [3.55, 0, -3.1], yaw: 0, w: 2, h: 1.3 }],
    target: "goal", par: 5,
    stars: [{ icon: "in", say: "In the goal", need: [] }, { icon: "roundabout", say: "Off the roundabout", need: [{ does: "carousel", what: "ride" }] }, { icon: "seesaw", say: "Seesaw, roundabout, goal", need: [{ does: "seesaw", what: "throw" }, { does: "carousel", what: "ride" }] }],
  },
  {
    id: "p03", name: "Home Time", set: "playground",
    cam: { at: [-6.95, 1.5, 1.8], look: [-7.45, 1.45, -5], fov: 60 },
    ball: [-7.05, 0, -1.4], reach: [2.8, 8.5], loft: [62, 52],
    toys: [{ kind: "bell", id: "bell", at: [-7.5, 2.62, -4.62], yaw: 0 }, { kind: "doors", id: "doors" }, { kind: "goal", id: "goal", at: [-4.6, 0, 1.6], yaw: 180, w: 2.2, h: 1.35 }, { kind: "pigeons", id: "pigeons", spots: [[-9, 2.9, -5.2], [-8.7, 2.9, -5.5], [-6, 2.9, -5.3]] }],
    target: "bell", par: 5,
    stars: [{ icon: "bell", say: "Ring the bell", need: [], at: 0 }, { icon: "goal", say: "Then score from where it stops", need: [] }, { icon: "straight", say: "Score without a bounce", need: [{ straight: true }] }],
    then: [{ free: true, cam: { at: [-7.2, 1.4, -2.1], look: [-7.5, 0.7, -9.9], fov: 60 }, ball: [-7.4, 0, -4.4], reach: [2.4, 8.4], loft: [46, 40], target: "goal", toys: [{ kind: "doors", id: "doors", open: true }], secs: 1.2 }],
  },
  {
    id: "p13", name: "Bird's Eye", set: "playground",
    cam: { at: [-7.0, 5.0, -8.75], look: [-7.45, 1.35, 1.6], fov: 60 }, ball: [-7.15, 2.9, -5.8], reach: [3, 11.5], loft: [62, 54],
    toys: [{ kind: "hopper", id: "hopper", at: [-7.35, 0, -0.5] }, { kind: "hoop", id: "hoop", at: [-7.6, 0, 3.1], yaw: 177, h: 2.35 }], target: "hoop", par: 6,
    stars: [{ icon: "in", say: "In the hoop", need: [] }, { icon: "board", say: "In off the board", need: [{ off: "board" }] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }],
  },
  {
    id: "p12", name: "Out of Here", set: "playground",
    cam: { at: [-1.9, 1.6, 7.3], look: [-5.4, 1.45, 1.4], fov: 60 },
    ball: [-3.3, 0, 4.6], reach: [2, 6.2], loft: [68, 58],
    toys: [{ kind: "mat", id: "mat", at: [-5.75, 1.7, 1.55], yaw: 0, w: 1.26, d: 1.26 }, { kind: "ring", id: "ring", at: [0.3, 2.8, 1.4], yaw: 88 }, { kind: "hopper", id: "hopper", at: [-1.4, 0, 1.46] }],
    target: "mat", par: 8,
    stars: [{ icon: "in", say: "Through the hula hoop", need: [] }, { icon: "clean", say: "Don't touch the hula hoop", need: [{ not: ["ring"] }] }, { icon: "hopper", say: "Off the space hopper and through", need: [{ off: "hopper" }] }],
    then: [{ cam: { at: [-7.45, 3.6, 1.7], look: [2.0, 0.15, 1.05], fov: 64 }, ball: [-5.7, 1.7, 1.55], reach: [2.6, 9], loft: [64, 42], target: "ring", toys: [{ kind: "mat", id: "mat", at: [-5.75, -3, 1.55], yaw: 0, w: 1.26, d: 1.26 }], secs: 1.3 }],
  },
  {
    id: "p08", name: "Ball on the Roof", set: "playground",
    cam: { at: [-7.0, 1.65, 2.4], look: [-7.3, 1.75, -5], fov: 62 },
    ball: [-6.85, 0, -0.9], reach: [4, 11], loft: [70, 60],
    toys: [{ kind: "mat", id: "leaves", at: [-7.6, 2.9, -7.9], yaw: 8, w: 2.2, d: 1.7, leaves: true }, { kind: "lost", id: "lost", at: [-6.88, 3.13, -5.07] }, { kind: "pigeons", id: "pigeons", spots: [[-8.9, 2.9, -6.2], [-8.4, 2.9, -5.8]] }, { kind: "bin", id: "bin", at: [-6.4, 0, -3.6], yaw: 14, lid: "back" }],
    target: "leaves", par: 6,
    stars: [{ icon: "in", say: "Onto the roof, then into the bin", need: [] }, { icon: "pigeons", say: "Scare the pigeons on the way up", need: [{ does: "pigeons", what: "scatter" }], at: 0 }, { icon: "clean", say: "Don't touch the rim", need: [{ straight: true }, { not: ["rim", "outside", "lid"] }] }],
    then: [{ cam: { at: [-8.15, 4.9, -9.9], look: [-6.45, 1.7, -3.2], fov: 60 }, ball: [-7.6, 3.02, -7.9], reach: [2, 6], loft: [55, 49], target: "bin", toys: [{ kind: "mat", id: "leaves", at: [-7.6, 2.9, -7.9], yaw: 8, w: 2.2, d: 1.7, leaves: true }], secs: 1.3 }],
  },
  {
    id: "p06", name: "Top of the World", set: "playground",
    cam: { at: [-1.9, 1.6, 7.3], look: [-5.4, 1.45, 1.4], fov: 60 },
    ball: [-3.3, 0, 4.6], reach: [2, 6.2], loft: [68, 58],
    toys: [{ kind: "mat", id: "mat", at: [-5.75, 1.7, 1.55], yaw: 0, w: 1.26, d: 1.26 }, { kind: "goal", id: "goal", at: [3.6, 0, 0.1], yaw: -90, w: 2.5, h: 1.4 }, { kind: "hopper", id: "hopper", at: [1.2, 0, -0.75] }],
    target: "mat", par: 5,
    stars: [{ icon: "in", say: "All the way to the goal", need: [] }, { icon: "slide", say: "Down the slide and in", need: [{ off: "slide" }] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }],
    then: [{ cam: { at: [-7.35, 3.6, 1.65], look: [0.6, 0.2, 1.4], fov: 60 }, ball: [-5.7, 1.7, 1.55], reach: [1.2, 9], loft: [30, 40], target: "goal", ride: [{ by: [-2.2, 0.5, 1.55], at: [-4.6, 2.7, 1.7], fov: 60 }, { by: [3.4, 0.3, 1.55], at: [-0.4, 1.7, 1.9], look: [3.6, 0.5, 0.6], hold: 0.4, fov: 58 }], toys: [{ kind: "mat", id: "mat", at: [-5.75, -3, 1.55], yaw: 0, w: 1.26, d: 1.26 }], secs: 1.3 }],
  },
  {
    id: "p09", name: "Late for Class", set: "playground",
    cam: { at: [-0.6, 1.6, 3.1], look: [-1.65, 1.85, -5], fov: 60 },
    ball: [-1.15, 0, -0.5], reach: [3, 9], loft: [58, 46],
    toys: [{ kind: "lights", id: "lights" }, ...RUN],
    target: "window", par: 6,
    stars: [{ icon: "in", say: "In the window, out of the door", need: [] }, { icon: "seesaw", say: "Slide, seesaw, hoop", need: [{ off: "schoolslide" }, { does: "seesaw", what: "throw" }] }, { icon: "clean", say: "Clean through the window", need: [{ straight: true }], at: 0 }],
    then: [{ free: [0.15, 0.85], cam: { at: [-4.75, 2.75, -7.75], look: [1.6, 1.35, -8.15], fov: 60 }, ball: [-3.3, 1.7, -8.1], reach: [0.1, 5], loft: [12, 22], target: "hoop", ride: ALONG, toys: [{ kind: "lights", id: "lights", on: true }], secs: 1.4 }],
  },
  {
    id: "p11", name: "The Long Way Round", set: "playground",
    cam: { at: [-8.0, 1.65, 2.8], look: [-7.45, 2.0, -7], fov: 62 },
    ball: [-7.9, 0, -0.7], reach: [4, 11], loft: [70, 60],
    toys: [{ kind: "mat", id: "leaves", at: [-8.1, 2.9, -8.1], yaw: 0, w: 1.7, d: 1.8, leaves: true }, { kind: "lights", id: "lights", on: true }, ...RUN],
    target: "leaves", par: 8,
    stars: [{ icon: "in", say: "Roof, window, slide, seesaw, hoop", need: [] }, { icon: "straight", say: "Land it on the roof first time", need: [{ straight: true }], at: 0 }, { icon: "desks", say: "Never touch the classroom wall", need: [{ not: ["wall"] }] }],
    then: [{ cam: { at: [-11.5, 4.75, -7.15], look: [-5.4, 4.0, -8.25], fov: 62 }, ball: [-7.9, 3.02, -8.1], reach: [1.2, 6.5], loft: [34, 30], target: "hoop", secs: 1.4, ride: [{ by: [-5.4, 3.6, -8.1], at: [-7.0, 4.75, -7.95], fov: 62 }, { by: [-3.4, 1.9, -8.1], at: [-4.8, 4.1, -8.0], fov: 62 }, { by: [-1.6, 1.85, -8.1], at: [-3.8, 3.1, -7.95], fov: 60 }, ...ALONG] }],
  },
];
