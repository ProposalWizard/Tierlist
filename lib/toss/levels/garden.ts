/**
 * World 1: the Back Garden. Every level is only data: a camera, a ball, a few toys, a target
 * and three things to do. Change a number, run tools/toss/robot.mts, and it tells you whether
 * all three stars can still be won and how hard each one is.
 *
 * The three stars are separate dares: they can be won on different kicks, and stay won.
 */
import type { Level } from "../types";

const IN = { icon: "in" as const, say: "In the barrel", need: [] };

export const GARDEN_LEVELS: Level[] = [
  {
    id: "g01", name: "First Touch", set: "garden",
    cam: { at: [0.35, 1.32, 4.45], look: [0.02, 0.42, -1.3], fov: 60 },
    ball: [0.15, 0, 1.95], reach: [1.1, 5.3], loft: [56, 44], spin: false,
    toys: [{ kind: "barrel", id: "barrel", at: [0, 0, -1.25] }],
    target: "barrel", par: 2,
    stars: [IN, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "Don't touch the rim", need: [{ straight: true }, { not: ["rim", "outside"] }] }],
  },
  {
    id: "g02", name: "Bin Day", set: "garden",
    cam: { at: [-1.35, 1.45, 3.75], look: [2.85, 0.62, -0.95], fov: 60 },
    ball: [0.35, 0, 1.75], reach: [1.2, 7], loft: [58, 47], spin: false,
    toys: [{ kind: "bin", id: "bin", at: [3.62, 0, -0.75], yaw: -90, lid: "propped" }],
    target: "bin", par: 3,
    stars: [{ ...IN, say: "In the bin" }, { icon: "lid", say: "In off the lid", need: [{ off: "lid" }] }, { icon: "clean", say: "Don't touch the sides", need: [{ not: ["rim", "outside", "lid", "fence"] }] }],
  },
  {
    id: "g03", name: "Shed Head", set: "garden",
    cam: { at: [1.05, 1.4, 3.35], look: [2.55, 0.72, -3.6], fov: 58 },
    ball: [1.65, 0, 0.95], reach: [1.5, 8], loft: [52, 38], spin: false,
    toys: [{ kind: "barrel", id: "barrel", at: [2.55, 0, -3.15] }],
    target: "barrel", par: 3,
    stars: [IN, { icon: "shed", say: "Off the shed", need: [{ off: "shed" }] }, { icon: "bounce", say: "Off the shed and the grass", need: [{ off: "shed" }, { off: "grass" }] }],
  },
  {
    id: "g04", name: "Smalls", set: "garden",
    cam: { at: [-0.35, 1.32, 4.4], look: [-1.0, 0.72, -1.4], fov: 60 },
    ball: [-0.6, 0, 1.85], reach: [1, 7], loft: [58, 40], spin: false,
    toys: [
      { kind: "washing", id: "washing", from: [-3.2, 1.98, -1.05], to: [1.9, 1.98, -2.0], items: [{ what: "shirt", u: 0.13 }, { what: "sheet", u: 0.42 }, { what: "towel", u: 0.67 }, { what: "pants", u: 0.85 }] },
      { kind: "barrel", id: "barrel", at: [-1.0, 0, -1.26] },
    ],
    target: "barrel", par: 3,
    stars: [IN, { icon: "washing", say: "Off the washing", need: [{ off: "washing" }] }, { icon: "untouched", say: "Keep the washing clean", need: [{ not: ["washing", "rim", "outside"] }] }],
  },
  {
    id: "g05", name: "Gnome Alone", set: "garden",
    cam: { at: [-0.35, 1.3, 3.95], look: [-2.2, 0.42, -1.6], fov: 58 },
    ball: [-1.0, 0, 1.5], reach: [0.9, 6.4], loft: [56, 34], spin: false,
    toys: [{ kind: "barrel", id: "barrel", at: [-2.1, 0, -1.3] }, { kind: "gnome", id: "gnome", at: [-2.27, 0, -1.74], yaw: 22 }],
    target: "barrel", par: 4,
    stars: [IN, { icon: "gnome", say: "Off the gnome", need: [{ off: "gnome" }] }, { icon: "topple", say: "Knock him over", need: [{ topple: "gnome" }] }],
  },
  {
    id: "g06", name: "Slab Happy", set: "garden",
    cam: { at: [4.0, 1.38, 4.42], look: [-2.2, 0.42, 4.72], fov: 60 },
    ball: [1.55, 0, 4.55], reach: [0.8, 6.5], loft: [62, 40], spin: false,
    toys: [{ kind: "goal", id: "goal", at: [-3.0, 0, 4.7], yaw: 90, w: 1.25, h: 0.85 }],
    target: "goal", par: 3,
    stars: [{ ...IN, say: "In the net" }, { icon: "bounce", say: "3 bounces first", need: [{ bounces: 3 }] }, { icon: "bounce", say: "6 bounces first", need: [{ bounces: 6 }] }],
  },
  {
    id: "g07", name: "Tyre Kicker", set: "garden",
    cam: { at: [0.1, 1.35, 3.0], look: [0.62, 0.95, -3.4], fov: 58 },
    ball: [0.3, 0, 0.5], reach: [1.5, 8.5], loft: [56, 38], spin: false,
    toys: [{ kind: "tyre", id: "tyre", at: [0.66, 3.04, -3.28], rope: 1.5, yaw: 0 }, { kind: "goal", id: "goal", at: [0.75, 0, -4.75], yaw: 0, w: 1.15, h: 0.8 }],
    target: "goal", par: 4,
    stars: [{ ...IN, say: "In the net" }, { icon: "tyre", say: "Through the tyre", need: [{ through: "tyre" }] }, { icon: "clean", say: "Through it, no touch", need: [{ through: "tyre" }, { not: ["tyre"] }] }],
  },
  {
    id: "g08", name: "Banana", set: "garden",
    cam: { at: [-1.15, 1.35, 2.75], look: [-1.75, 0.62, -4.2], fov: 58 },
    ball: [-1.4, 0, 0.2], reach: [2, 8.5], loft: [50, 36], spin: true,
    toys: [{ kind: "barrel", id: "barrel", at: [-1.87, 0, -5.05] }],
    target: "barrel", par: 5,
    stars: [IN, { icon: "left", say: "Bend it round the left", need: [{ round: "tree", side: "left" }, { not: ["tree"] }] }, { icon: "right", say: "Bend it round the right", need: [{ round: "tree", side: "right" }, { not: ["tree"] }] }],
  },
  {
    id: "g09", name: "Boing", set: "garden",
    cam: { at: [0.15, 1.55, 4.0], look: [0.85, 0.95, -2.2], fov: 60 },
    ball: [0.35, 0, 1.2], reach: [0.9, 6], loft: [75, 58], spin: true,
    toys: [{ kind: "trampoline", id: "trampoline", at: [0.7, 0, -1.1], r: 1.2 }, { kind: "bin", id: "bin", at: [0.95, 0, -3.0], yaw: 0, lid: "back" }],
    target: "bin", par: 5,
    stars: [{ ...IN, say: "In the bin" }, { icon: "trampoline", say: "Off the trampoline", need: [{ off: "mat" }] }, { icon: "trampoline", say: "Two bounces on it", need: [{ off: "mat", times: 2 }] }],
  },
  {
    id: "g10", name: "Lawn Ranger", set: "garden",
    cam: { at: [0.5, 1.45, 4.5], look: [0.15, 0.42, -1.2], fov: 60 },
    ball: [0.35, 0, 1.95], reach: [0.9, 6.6], loft: [58, 46], spin: true,
    toys: [{ kind: "mower", id: "mower", from: [-1.35, 0, -1.55], to: [1.55, 0, -1.0], secs: 9, start: 0.12 }],
    target: "mower", par: 5,
    stars: [{ ...IN, say: "In the grass box" }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "Don't touch the rim", need: [{ straight: true }, { not: ["rim", "outside", "body"] }] }],
  },
  {
    id: "g11", name: "Swing Time", set: "garden",
    cam: { at: [1.35, 1.35, 3.0], look: [0.55, 0.95, -3.4], fov: 58 },
    ball: [1.1, 0, 0.5], reach: [1.5, 8.5], loft: [52, 32], spin: true,
    toys: [{ kind: "tyre", id: "tyre", at: [0.5, 3.02, -3.33], rope: 1.3, yaw: 0, swing: { deg: 20, secs: 3.4, start: 0.1 } }, { kind: "barrel", id: "barrel", at: [0.32, 0, -4.75] }],
    target: "barrel", par: 6,
    stars: [IN, { icon: "tyre", say: "Through the tyre", need: [{ through: "tyre" }] }, { icon: "clean", say: "Through it, no touch", need: [{ through: "tyre" }, { not: ["tyre"] }] }],
  },
  {
    id: "g12", name: "Mind the Window", set: "garden",
    cam: { at: [0.95, 1.4, -1.75], look: [1.75, 1.18, 6.5], fov: 56 },
    ball: [1.3, 0, 0.85], reach: [2.5, 9], loft: [60, 48], spin: true,
    toys: [], target: "window", par: 6,
    stars: [{ icon: "window", say: "Through the window", need: [] }, { icon: "clean", say: "Touch nothing on the way", need: [{ not: ["house", "window", "slab", "grass"] }] }, { icon: "bowl", say: "In the washing-up bowl", need: [{ land: "bowl" }] }],
  },
];
