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
    cam: { at: [0.35, 1.32, 3.8], look: [0.02, 0.22, -1.3], fov: 60 },
    ball: [0.15, 0, 1.3], reach: [1.5, 3.5], loft: [62, 56],
    toys: [{ kind: "barrel", id: "barrel", at: [0, 0, -1.25] }],
    target: "barrel", par: 2,
    stars: [IN, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "Don't touch the rim", need: [{ straight: true }, { not: ["rim", "outside"] }] }],
  },
  {
    id: "g06", name: "Gnome Alone", set: "garden",
    cam: { at: [-0.35, 1.3, 3.95], look: [-2.2, 0.26, -1.6], fov: 58 },
    ball: [-1.0, 0, 1.45], reach: [0.9, 6.4], loft: [56, 34],
    toys: [{ kind: "barrel", id: "barrel", at: [-2.1, 0, -1.3] }, { kind: "gnome", id: "gnome", at: [-2.27, 0, -1.74], yaw: 208 }],
    target: "barrel", par: 4,
    stars: [IN, { icon: "gnome", say: "Off the gnome", need: [{ off: "gnome" }] }, { icon: "topple", say: "Knock him over", need: [{ topple: "gnome" }] }],
  },
  {
    id: "g05", name: "Smalls", set: "garden",
    cam: { at: [-0.35, 1.32, 4.5], look: [-1.0, 0.36, -1.4], fov: 60 },
    ball: [-0.6, 0, 1.75], reach: [1, 7], loft: [58, 40],
    toys: [
      { kind: "washing", id: "washing", from: [-3.2, 1.98, -1.05], to: [1.9, 1.98, -2.0], items: [{ what: "shirt", u: 0.13 }, { what: "sheet", u: 0.42 }, { what: "towel", u: 0.67 }, { what: "pants", u: 0.85 }] },
      { kind: "barrel", id: "barrel", at: [-1.0, 0, -1.26] },
    ],
    target: "barrel", par: 3,
    stars: [IN, { icon: "washing", say: "Off the washing", need: [{ off: "washing" }] }, { icon: "clean", say: "Off the washing, never the grass", need: [{ off: "washing" }, { not: ["grass"] }] }],
  },
  {
    id: "g11", name: "Lawn Ranger", set: "garden",
    cam: { at: [0.5, 1.45, 4.5], look: [0.15, 0.2, -1.2], fov: 60 },
    ball: [0.35, 0, 1.9], reach: [0.9, 6.6], loft: [58, 46],
    toys: [{ kind: "mower", id: "mower", from: [-1.35, 0, -1.55], to: [1.55, 0, -1.0], secs: 9, start: 0.2 }],
    target: "mower", par: 5,
    stars: [{ ...IN, say: "In the grass box" }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "Don't touch the rim", need: [{ straight: true }, { not: ["rim", "outside", "body"] }] }],
  },
  {
    id: "g07", name: "Slab Happy", set: "garden",
    cam: { at: [4.0, 1.38, 4.42], look: [-2.2, 0.1, 4.72], fov: 60 },
    ball: [1.5, 0, 4.55], reach: [0.8, 6.5], loft: [62, 40],
    toys: [{ kind: "goal", id: "goal", at: [-3.0, 0, 4.7], yaw: 90, w: 1.25, h: 0.85 }],
    target: "goal", par: 3,
    stars: [{ ...IN, icon: "goal", say: "In the net" }, { icon: "bounce", say: "3 bounces first", need: [{ bounces: 3 }] }, { icon: "bounce", say: "5 bounces first", need: [{ bounces: 5 }] }],
  },
  {
    id: "g10", name: "Boing", set: "garden",
    cam: { at: [0.15, 1.55, 4.2], look: [0.8, 0.5, -2.2], fov: 60 },
    ball: [0.35, 0, 1.25], reach: [0.9, 6], loft: [75, 58],
    toys: [{ kind: "trampoline", id: "trampoline", at: [0.7, 0, -1.1], r: 1.2 }, { kind: "bin", id: "bin", at: [0.95, 0, -3.0], yaw: 0, lid: "back", colour: "blue" }],
    target: "bin", par: 5,
    stars: [{ ...IN, say: "In the bin" }, { icon: "trampoline", say: "Off the trampoline", need: [{ off: "mat" }] }, { icon: "trampoline", say: "Two bounces on it", need: [{ off: "mat", times: 2 }] }],
  },
  {
    id: "g02", name: "Bin Day", set: "garden",
    cam: { at: [-1.35, 1.42, 3.95], look: [2.85, 0.3, -0.95], fov: 60 },
    ball: [0.35, 0, 1.6], reach: [1.2, 7], loft: [58, 47],
    toys: [{ kind: "bin", id: "bin", at: [3.62, 0, -0.75], yaw: -90, lid: "propped" }],
    target: "bin", par: 3,
    stars: [{ ...IN, say: "In the bin" }, { icon: "lid", say: "In off the lid", need: [{ off: "lid" }] }, { icon: "clean", say: "Off the lid, nothing else", need: [{ off: "lid" }, { not: ["rim", "outside", "fence"] }] }],
  },
  {
    id: "g09", name: "Tyre Kicker", set: "garden",
    cam: { at: [0.1, 1.35, 3.1], look: [0.62, 0.42, -3.4], fov: 58 },
    ball: [0.3, 0, 0.35], reach: [1.5, 8.5], loft: [56, 38],
    toys: [{ kind: "tyre", id: "tyre", at: [0.66, 3.04, -3.28], rope: 1.5, yaw: 0 }, { kind: "goal", id: "goal", at: [0.75, 0, -4.75], yaw: 0, w: 1.15, h: 0.8 }],
    target: "goal", par: 4,
    stars: [{ ...IN, icon: "goal", say: "In the net" }, { icon: "tyre", say: "Through the tyre", need: [{ through: "tyre" }] }, { icon: "clean", say: "Through it, no touch", need: [{ through: "tyre" }, { not: ["tyre"] }] }],
  },
  {
    id: "g04", name: "Shed Head", set: "garden",
    cam: { at: [0.95, 1.4, 3.55], look: [2.5, 0.16, -3.6], fov: 58 },
    ball: [1.62, 0, 0.75], reach: [1.5, 8], loft: [52, 38],
    toys: [{ kind: "barrel", id: "barrel", at: [2.55, 0, -3.15] }],
    target: "barrel", par: 3,
    stars: [IN, { icon: "shed", say: "Off the shed", need: [{ off: "shed" }] }, { icon: "bounce", say: "Off the shed and the grass", need: [{ off: "shed" }, { off: "grass" }] }],
  },
  {
    id: "g08", name: "Banana", set: "garden",
    cam: { at: [-1.52, 1.38, 3.3], look: [-1.72, 0.12, -4.6], fov: 58 },
    ball: [-1.6, 0, 0.5], reach: [2, 8.5], loft: [56, 42], bend: 3.2,
    toys: [{ kind: "goal", id: "goal", at: [-1.79, 0, -4.95], yaw: 0, w: 0.95, h: 0.7 }],
    target: "goal", aim: [-0.95, 0.9, -4.2], par: 5,
    stars: [{ ...IN, icon: "goal", say: "In the net" }, { icon: "right", say: "Bend it round the right", need: [{ round: "tree", side: "right" }, { not: ["tree"] }] }, { icon: "clean", say: "Round it, no bounce", need: [{ round: "tree", side: "right" }, { not: ["tree"] }, { straight: true }] }],
  },
  {
    id: "g03", name: "Mind the Window", set: "garden",
    cam: { at: [0.9, 1.4, -4.1], look: [1.75, 0.22, 6.5], fov: 58 },
    ball: [1.15, 0, -1.1], reach: [2.4, 11.5], loft: [78, 48],
    toys: [], target: "window", par: 3,
    stars: [{ icon: "window", say: "Through the window", need: [] }, { icon: "bounce", say: "Off the patio first", need: [{ off: "slab" }] }, { icon: "clean", say: "Patio, then touch nothing", need: [{ off: "slab" }, { not: ["house", "window", "grass"] }] }],
  },
  {
    id: "g12", name: "Route One", set: "garden",
    cam: { at: [0.3, 1.2, -5.95], look: [1.0, 0.12, -0.6], fov: 54 },
    ball: [0.72, 0, -3.6], reach: [6, 16], loft: [56, 24],
    toys: [{ kind: "washing", id: "washing", from: [3.9, 1.98, 0.2], to: [-2.2, 1.98, 0.5], items: [{ what: "pants", u: 0.09 }, { what: "shirt", u: 0.27 }, { what: "towel", u: 0.62 }, { what: "sheet", u: 0.84 }] }],
    target: "window", par: 6,
    stars: [{ icon: "window", say: "Through the window", need: [] }, { icon: "under", say: "Under the washing line", need: [{ under: "washing" }] }, { icon: "straight", say: "Under it, no bounce", need: [{ under: "washing" }, { straight: true }] }],
  },
  {
    id: "g13", name: "Off the Shed", set: "garden",
    cam: { at: [3.05, 3.75, -7.35], look: [1.75, 0.55, 2.2], fov: 62 }, ball: [2.6, 2.06, -4.62], reach: [3.4, 13], loft: [52, 34],
    toys: [{ kind: "trampoline", id: "trampoline", at: [2.1, 0, 1.7], r: 1.2 }], target: "window", par: 6,
    stars: [{ icon: "window", say: "Through the window", need: [] }, { icon: "trampoline", say: "Off the trampoline", need: [{ off: "mat" }] }, { icon: "clean", say: "Trampoline, then straight in", need: [{ off: "mat" }, { not: ["slab", "grass"] }] }],
  },
  {
    id: "g14", name: "Down the Chimney", set: "garden", finale: true, area: { x0: -30, x1: 30, z0: -60, z1: 14 },
    cam: { at: [-0.35, 8.15, 11.1], look: [7.4, 8.2, -28], fov: 56 }, ball: [0.7, 6.42, 7.55], reach: [34, 54], loft: [56, 50],
    ride: [{ by: [4.2, 17, -9], at: [2.4, 17.6, -1.5], look: [8.5, 9.9, -28.75], hold: 0.35, fov: 56 }, { by: [8.3, 12.5, -27.2], at: [6.2, 14.4, -21], look: [8.5, 10.2, -28.75], hold: 0.5, fov: 54 }],
    toys: [{ kind: "perch", id: "perch", at: [0.7, 6.42, 7.75], yaw: -12, w: 4.4, d: 1.7, legs: 2 }, { kind: "yards", id: "yards", at: [0, 0, 0] }, { kind: "chimney", id: "chimney", at: [8.5, 7.1, -28.75], w: 2.6, d: 2.4, h: 3.7, roof: { x: [3.6, 13.4], z: [-32.5, -25], eave: 5.1, ridge: 7.9 } }], target: "chimney", par: 6,
    stars: [{ icon: "in", say: "Down next door's chimney", need: [] }, { icon: "straight", say: "Never touch the roof", need: [{ not: ["roof", "house", "stack"] }] }, { icon: "clean", say: "Don't touch the rim", need: [{ not: ["roof", "house", "stack", "rim"] }] }],
  },
];
