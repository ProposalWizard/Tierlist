/**
 * World 2: the School Playground, on a hard bright morning. New things come one at a time (hoop,
 * space hopper, bell, frozen seesaw, roundabout, climbing frame, roof, classroom), then they set
 * each other off. The runs are clockwork: the same kick always sets off the same run.
 */
import type { Level, Ride, Star } from "../types";

const HOOP: Star = { icon: "in", say: "In the hoop", need: [] };
/** The run past the classroom door: slide, seesaw, hoop. The Long Way Round ends with it. */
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
    cam: { at: [-0.75, 1.9, 8.1], look: [1.1, 0.45, -2.6], fov: 60 },
    ball: [-0.3, 0, 5.4], reach: [2.2, 9], loft: [62, 54],
    toys: [{ kind: "hopper", id: "hopper", at: [0.85, 0, -0.9] }, { kind: "goal", id: "goal", at: [1.45, 0, -3.1], yaw: -10, w: 2.3, h: 1.5 }],
    target: "goal", par: 4,
    stars: [{ icon: "in", say: "In the goal", need: [] }, { icon: "hopper", say: "Bounce it off the hopper", need: [{ off: "hopper" }] }, { icon: "clean", say: "Hopper, then straight in", need: [{ off: "hopper" }, { not: ["slab"] }] }],
  },
  {
    id: "p07", name: "Swings", set: "playground",
    cam: { at: [5.05, 1.5, 7.9], look: [5.6, 0.75, -2], fov: 60 },
    ball: [5.2, 0, 5.4], reach: [0.4, 13], loft: [24, 34],
    toys: [{ kind: "swing", id: "swing", at: [5.6, 0, 0.9], yaw: 0, deg: 34, secs: 2.75 }, { kind: "goal", id: "goal", at: [5.85, 0, -3.9], yaw: 0, w: 1.7, h: 1.2 }],
    target: "goal", par: 4,
    stars: [{ icon: "in", say: "In the goal", need: [] }, { icon: "swing", say: "Knock it in off the swing", need: [{ off: "seat" }] }, { icon: "clean", say: "Off the swing, miss the posts", need: [{ off: "seat" }, { not: ["rim"] }] }],
  },
  {
    id: "p05", name: "Merry-Go-Round", set: "playground",
    cam: { at: [3.2, 1.9, 8.1], look: [4.34, -0.13, -2.92], fov: 60 },
    ball: [3.55, 0, 5.5], reach: [5, 12], loft: [58, 48],
    toys: [{ kind: "carousel", id: "carousel", at: [4.4, 0, -1.7], secs: 6.4, tub: 0 }],
    target: "carousel", par: 4,
    stars: [{ icon: "in", say: "In the tub", need: [] }, { icon: "clean", say: "Never touch the slabs", need: [{ not: ["slab"] }] }, { icon: "straight", say: "First time, no bounce at all", need: [{ straight: true }] }],
  },
  {
    id: "p01", name: "Cold Start", set: "playground",
    cam: { at: [0.91, 1.55, 7.92], look: [-0.38, 0.62, -3.94], fov: 60 },
    ball: [0.35, 0, 5.3], reach: [4, 13], loft: [66, 55],
    toys: [{ kind: "hoop", id: "hoop", at: [-0.35, 0, -2.9], yaw: 6, h: 2.2 }, { kind: "pigeons", id: "pigeons", spots: [[-2.1, 0, -1.6], [-2.5, 0, -1.2], [-1.8, 0, -1.0]] }],
    target: "hoop", par: 3,
    stars: [HOOP, { icon: "board", say: "In off the board", need: [{ off: "board" }] }, { icon: "clean", say: "Off the board, no rim", need: [{ off: "board" }, { not: ["rim", "pole", "slab"] }] }],
  },
  {
    id: "p10", name: "Clockwork", set: "playground",
    cam: { at: [-1.6, 2.4, 8.1], look: [0.8, 0.35, -1.2], fov: 66 },
    ball: [-0.95, 0, 5.0], reach: [2.6, 13], loft: [60, 50],
    toys: [{ kind: "seesaw", id: "seesaw", at: [-0.9, 0, -0.9], yaw: 0, speed: 6.6 }, { kind: "carousel", id: "carousel", at: [2.5, 0, -0.9], secs: 2.4 }, { kind: "goal", id: "goal", at: [3.55, 0, -3.1], yaw: 0, w: 2, h: 1.3 }],
    target: "goal", par: 5,
    stars: [{ icon: "in", say: "In the goal", need: [] }, { icon: "roundabout", say: "Off the roundabout", need: [{ does: "carousel", what: "ride" }] }, { icon: "seesaw", say: "Seesaw, roundabout, goal", need: [{ does: "seesaw", what: "throw" }, { does: "carousel", what: "ride" }] }],
  },
  {
    id: "p09", name: "Late for Class", set: "playground",
    cam: { at: [-0.35, 1.6, 7.6], look: [-1.65, 1.02, -4.99], fov: 56 },
    ball: [-0.75, 0, 4.4], reach: [5, 14], loft: [54, 42],
    toys: [{ kind: "lights", id: "lights" }, { kind: "pigeons", id: "pigeons", spots: [[-2.9, 0, -2.6], [-2.5, 0, -3.1], [-0.4, 0, -2.8]] }],
    target: "window", par: 6,
    stars: [{ icon: "in", say: "In the open window", need: [] }, { icon: "straight", say: "Clean through", need: [{ straight: true }] }, { icon: "clean", say: "Touch nothing at all", need: [{ straight: true }, { not: ["school"] }] }],
  },
  {
    id: "p13", name: "Bird's Eye", set: "playground",
    cam: { at: [-7.0, 5.0, -8.75], look: [-7.45, 1.35, 1.6], fov: 60 }, ball: [-7.15, 2.9, -5.8], reach: [3, 11.5], loft: [62, 54],
    toys: [{ kind: "hopper", id: "hopper", at: [-7.35, 0, -0.5] }, { kind: "hoop", id: "hoop", at: [-7.6, 0, 3.1], yaw: 177, h: 2.35 }], target: "hoop", par: 6,
    stars: [{ icon: "in", say: "In the hoop", need: [] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "swish", say: "Nothing but net", need: [{ straight: true }, { not: ["rim", "board"] }] }],
  },
  {
    id: "p03", name: "Home Time", set: "playground",
    cam: { at: [-6.95, 1.5, 1.8], look: [-7.45, 1.45, -5], fov: 60 },
    ball: [-7.05, 0, -1.4], reach: [2.8, 8.5], loft: [62, 52],
    toys: [{ kind: "bell", id: "bell", at: [-7.5, 2.62, -4.62], yaw: 0 }, { kind: "doors", id: "doors", stays: true }, { kind: "goal", id: "goal", at: [1.6, 0, -3.5], yaw: -90, w: 2.4, h: 1.5 }, { kind: "pigeons", id: "pigeons", spots: [[-9, 2.9, -5.2], [-8.7, 2.9, -5.5], [-6, 2.9, -5.3]] }],
    target: "bell", par: 5,
    stars: [{ icon: "bell", say: "Ring the bell", need: [], at: 0 }, { icon: "goal", say: "Then score from where it stops", need: [] }, { icon: "straight", say: "Score without a bounce", need: [{ straight: true }] }],
    then: [{ free: true, cam: { at: [-7.2, 1.4, -2.1], look: [-7.5, 0.7, -9.9], fov: 60 }, ball: [-7.4, 0, -4.4], reach: [2.4, 12.5], loft: [44, 36], target: "goal", secs: 1.2 }],
  },
  { // the school doors are the obvious way: they never open. The hoop is behind you
    id: "p15", name: "Behind You", set: "playground",
    turn: { cam: { at: [-6.95, 1.5, 2.9], look: [-7.45, 1.2, -5], fov: 60 } },
    cam: { at: [-7.5, 1.7, -2.75], look: [-6.7, 0.95, 7], fov: 60 }, ball: [-7.2, 0, -0.1], reach: [2.8, 9], loft: [62, 54],
    toys: [{ kind: "doors", id: "doors", stays: true }, { kind: "hoop", id: "hoop", at: [-6.5, 0, 5.4], yaw: 176, h: 2.3 }], target: "hoop", par: 4,
    stars: [{ icon: "in", say: "It's behind you!", need: [] }, { icon: "board", say: "In off the board", need: [{ off: "board" }] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }],
  },
  { // the first one against the clock
    id: "p16", name: "Before the Bell", set: "playground", clock: [26, 15],
    cam: { at: [0.9, 1.75, 7.9], look: [-2.39, 0.53, -2.96], fov: 60 }, ball: [0.35, 0, 5.1], reach: [3, 10], loft: [64, 56],
    toys: [{ kind: "hoop", id: "one", at: [-2.3, 0, 0.3], yaw: 28, h: 3, k: 1.6 }, { kind: "hoop", id: "two", at: [2.1, 0, -2.7], yaw: -56, h: 3, k: 1.6 }, { kind: "hoop", id: "three", at: [5.4, 0, 1.3], yaw: -140, h: 3, k: 1.6 }], target: "one", par: 5,
    stars: [{ icon: "in", say: "Three hoops before the bell", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
    then: [
      { free: [0.7, 2], cam: { at: [-4.6, 1.7, 2], look: [2.1, 1.2, -2.7], fov: 60 }, ball: [-1.9, 0, 0.9], reach: [3.6, 10.6], loft: [64, 56], target: "two", secs: 0.9 },
      { free: [0.7, 2], cam: { at: [-0.6, 1.7, -4.6], look: [5.4, 1.2, 1.3], fov: 60 }, ball: [1.5, 0, -2.3], reach: [3.6, 10.6], loft: [64, 56], target: "three", secs: 0.9 },
    ],
  },
  {
    id: "p04", name: "Frozen", set: "playground",
    cam: { at: [-1.45, 1.75, 7.6], look: [0.35, 0.95, -3.2], fov: 60 },
    ball: [-1.1, 0, 4.7], reach: [3, 13], loft: [60, 50],
    toys: [{ kind: "seesaw", id: "seesaw", at: [-0.35, 0, -2.3], yaw: 0, speed: 6.9 }, { kind: "hoop", id: "hoop", at: [1.62, 0, -2.3], yaw: -90, h: 2.35 }],
    target: "hoop", par: 3,
    stars: [HOOP, { icon: "seesaw", say: "Let the seesaw throw it", need: [{ does: "seesaw", what: "throw" }] }, { icon: "clean", say: "Thrown in off nothing else", need: [{ does: "seesaw", what: "throw" }, { not: ["board", "pole"] }] }],
  },
  {
    id: "p12", name: "Out of Here", set: "playground",
    cam: { at: [-7.45, 3.6, 1.7], look: [2.0, 0.15, 1.05], fov: 64 },
    ball: [-5.7, 1.7, 1.55], reach: [4, 16], loft: [64, 42],
    toys: [{ kind: "ring", id: "ring", at: [5.6, 3.1, 1.3], yaw: 88 }],
    target: "ring", par: 5,
    stars: [{ icon: "in", say: "Through the hula hoop", need: [] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "Miss the hula hoop too", need: [{ straight: true }, { not: ["ring"] }] }],
  },
  {
    id: "p06", name: "Top of the World", set: "playground",
    cam: { at: [-1.32, 1.6, 8.03], look: [-5.36, 1.05, 1.4], fov: 58 },
    ball: [-2.6, 0, 5.4], reach: [2.8, 7.4], loft: [68, 58],
    toys: [{ kind: "mat", id: "mat", at: [-5.75, 1.7, 1.55], yaw: 0, w: 1.26, d: 1.26 }, { kind: "goal", id: "goal", at: [3.6, 0, 0.1], yaw: -90, w: 2.5, h: 1.4 }, { kind: "hopper", id: "hopper", at: [1.2, 0, -0.75] }],
    target: "mat", par: 5,
    stars: [{ icon: "in", say: "All the way to the goal", need: [] }, { icon: "slide", say: "Down the slide and in", need: [{ off: "slide" }] }, { icon: "clean", say: "Down the slide, miss the posts", need: [{ off: "slide" }, { not: ["rim"] }] }],
    then: [{ cam: { at: [-7.35, 3.6, 1.65], look: [0.6, 0.2, 1.4], fov: 60 }, ball: [-5.7, 1.7, 1.55], reach: [1.2, 9], loft: [30, 40], target: "goal", ride: [{ by: [-2.2, 0.5, 1.55], at: [-4.6, 2.7, 1.7], fov: 60 }, { by: [3.4, 0.3, 1.55], at: [-0.4, 1.7, 1.9], look: [3.6, 0.5, 0.6], hold: 0.4, fov: 58 }], toys: [{ kind: "mat", id: "mat", at: [-5.75, -3, 1.55], yaw: 0, w: 1.26, d: 1.26 }], secs: 1.3 }],
  },
  {
    id: "p08", name: "Ball on the Roof", set: "playground", area: { x0: -13, x1: 9, z0: -16, z1: 9 },
    cam: { at: [-7.0, 1.65, 2.4], look: [-7.3, 1.75, -5], fov: 62 },
    ball: [-6.85, 0, -0.9], reach: [4, 11], loft: [70, 60],
    toys: [{ kind: "mat", id: "leaves", at: [-7.6, 2.9, -7.9], yaw: 8, w: 2.2, d: 1.7, leaves: true }, { kind: "lost", id: "lost", at: [-6.88, 3.13, -5.07] }, { kind: "pigeons", id: "pigeons", spots: [[-8.9, 2.9, -6.2], [-8.4, 2.9, -5.8]] }, { kind: "skip", id: "skip", at: [-3.6, 0, -0.35], yaw: 65 }],
    target: "leaves", par: 6,
    stars: [{ icon: "in", say: "Onto the roof, then into the skip", need: [] }, { icon: "pigeons", say: "Scare the pigeons on the way up", need: [{ does: "pigeons", what: "scatter" }], at: 0 }, { icon: "clean", say: "Don't touch the rim", need: [{ straight: true }, { not: ["rim", "outside", "lid"] }] }],
    ride: [{ by: [-7.5, 3.6, -6.6], at: [-7.3, 5.0, -0.9], look: [-7.6, 2.9, -7.9], hold: 0.4, fov: 60 }],
    then: [{ cam: { at: [-8.5, 5.4, -9.9], look: [-5.2, 1.7, -2.2], fov: 58 }, ball: [-7.6, 3.02, -7.9], reach: [1.6, 13], loft: [54, 46], target: "skip", toys: [{ kind: "mat", id: "leaves", at: [-7.6, 2.9, -7.9], yaw: 8, w: 2.2, d: 1.7, leaves: true }], secs: 1.3 }],
  },
  {
    id: "p11", name: "The Long Way Round", set: "playground",
    cam: { at: [-8.0, 1.65, 2.8], look: [-7.45, 2.0, -7], fov: 62 },
    ball: [-7.9, 0, -0.7], reach: [4, 11], loft: [70, 60],
    toys: [{ kind: "mat", id: "leaves", at: [-8.1, 2.9, -8.1], yaw: 0, w: 1.7, d: 1.8, leaves: true }, { kind: "lights", id: "lights", on: true }, ...RUN],
    target: "leaves", par: 8,
    stars: [{ icon: "in", say: "Roof, window, slide, seesaw, hoop", need: [] }, { icon: "straight", say: "Land it on the roof first time", need: [{ straight: true }], at: 0 }, { icon: "desks", say: "Never touch the classroom wall", need: [{ not: ["wall"] }] }],
    ride: [{ by: [-7.9, 3.6, -6.8], at: [-7.8, 5.0, -0.9], look: [-8.1, 2.9, -8.1], hold: 0.4, fov: 60 }],
    then: [{ cam: { at: [-11.5, 4.75, -7.15], look: [-5.4, 4.0, -8.25], fov: 62 }, ball: [-7.9, 3.02, -8.1], reach: [1.2, 6.5], loft: [34, 30], target: "hoop", aim: [-5.25, 3.9, -8.1], secs: 1.4, ride: [{ by: [-5.4, 3.6, -8.1], at: [-7.0, 4.75, -7.95], fov: 62 }, { by: [-3.4, 1.9, -8.1], at: [-4.8, 4.1, -8.0], fov: 62 }, { by: [-1.6, 1.85, -8.1], at: [-3.8, 3.1, -7.95], fov: 60 }, ...ALONG] }],
  },
  {
    id: "p14", name: "The Last Bus", set: "playground", finale: true, area: { x0: -60, x1: 60, z0: -20, z1: 44 },
    cam: { at: [-3.35, 9.5, -12.1], look: [-6.3, 3.6, 26], fov: 56 }, ball: [-3.75, 7.62, -8.4], reach: [16, 46], loft: [54, 46],
    ride: [{ by: [-5.2, 16.5, 9], at: [-3.7, 14.6, 2.2], look: [-6.8, 3.6, 27.6], hold: 0.6, fov: 60 }, { by: [-6.7, 6.8, 25.6], at: [-4.6, 9.3, 19.6], look: [-6.8, 3.8, 27.6], hold: 0.5, fov: 54 }],
    toys: [{ kind: "perch", id: "perch", at: [-3.85, 7.62, -8.35], yaw: 4, w: 2.5, d: 1.8, legs: 0.7 }, { kind: "lane", id: "lane", at: [0, 0, 27.6], w: 6.4, l: 120 }, { kind: "bus", id: "bus", from: [-38, 0, 27.6], to: [-6.8, 0, 27.6], secs: 7, start: 1.5, once: true }], target: "bus", par: 6,
    stars: [{ icon: "in", say: "Onto the top deck", need: [] }, { icon: "straight", say: "No bounce on the way", need: [{ straight: true }] }, { icon: "clean", say: "Don't touch the sides", need: [{ straight: true }, { not: ["rim", "outside", "side", "body"] }] }],
  },
];
