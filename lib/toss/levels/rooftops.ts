/**
 * World 4: the Rooftops, with the sun going down between two tower blocks. There is no ground: miss
 * and it is a long way down. The gap first, then wind, hot air, the skylight and the crane, one at a
 * time; then a power cut you end with one kick, a ride out over the edge, and the way out of town.
 */
import type { Level, Star } from "../types";

const IN: Star = { icon: "in", say: "In", need: [] }, FIRST: Star = { icon: "straight", say: "No bounce", need: [{ straight: true }] };
export const ROOFTOP_LEVELS: Level[] = [
  {
    id: "r01", name: "Long Way Down", set: "rooftops",
    cam: { at: [0.85, 2.6, 13.4], look: [0.7, 0.5, -5.5], fov: 48 }, ball: [0.5, 0, 8.4], reach: [8, 19], loft: [60, 52],
    toys: [{ kind: "skip", id: "skip", at: [1.3, -1.2, -7.2], yaw: 90 }], target: "skip", par: 2,
    opens: { cam: { at: [4.4, 9.5, -2.0], look: [-9, -16, -2.6], fov: 66 }, via: [[4.2, 6.2, 4.5]], secs: 3.4 },
    stars: [{ ...IN, say: "Over the gap, into the skip" }, FIRST, { icon: "clean", say: "Don't touch the rim", need: [{ straight: true }, { not: ["rim", "outside"] }] }],
  },
  {
    id: "r05", name: "Hook, Line", set: "rooftops", mood: { night: 0.05 },
    cam: { at: [0.5, 2.6, 13.6], look: [0.05, -0.11, -7.91], fov: 48 }, ball: [0.2, 0, 8.5], reach: [11, 23], loft: [64, 56],
    toys: [{ kind: "hook", id: "hook", from: [-3.8, 0.5, -9.2], to: [1.3, 0.5, -9.2], secs: 6, swing: true }], target: "hook", par: 4,
    stars: [{ ...IN, say: "On to the hook" }, FIRST, { icon: "clean", say: "Don't touch the sides", need: [{ straight: true }, { not: ["rim", "outside", "chain"] }] }],
  },
  {
    id: "r02", name: "Bit Breezy", set: "rooftops", mood: { wind: 1, night: 0.1 },
    cam: { at: [0.4, 2.6, 13.7], look: [0.55, 0.45, -8], fov: 48 }, ball: [0.1, 0, 8.6], reach: [9, 25], loft: [56, 40],
    toys: [{ kind: "wind", id: "wind", at: [-1.2, 0, 0.6], x: 3.2, z: 0 }, { kind: "goal", id: "goal", at: [0.4, -1.2, -13.4], yaw: 0, w: 2, h: 1.35 }], target: "goal", par: 3,
    stars: [{ icon: "goal", say: "Score in the wind", need: [] }, FIRST, { icon: "clean", say: "No bounce, no post", need: [{ straight: true }, { not: ["rim"] }] }],
  },
  {
    id: "r04", name: "Room Service", set: "rooftops", mood: { night: 0.16 },
    cam: { at: [0.25, 3.7, 14.3], look: [-0.99, -0.87, -7.81], fov: 52 }, ball: [-0.2, 0, 8.6], reach: [10, 24], loft: [66, 60],
    toys: [{ kind: "skylight", id: "skylight" }], target: "skylight", par: 3,
    reveals: { cam: { at: [-1.45, 2.3, -7.5], look: [-1.6, -3.4, -9.5], fov: 58 }, secs: 2.2 },
    stars: [{ icon: "smash", say: "Through the skylight", need: [] }, { icon: "straight", say: "First time", need: [{ straight: true }] }, { icon: "clean", say: "First time, not the edge", need: [{ straight: true }, { not: ["curb"] }] }],
  },
  {
    id: "r06", name: "Power Cut", set: "rooftops", mood: { night: 0.95, lamps: 0 },
    cam: { at: [0, 2.9, 13.7], look: [1.74, -0.64, -6.83], fov: 48 }, ball: [0.3, 0, 8.6], reach: [12, 28], loft: [58, 50],
    toys: [{ kind: "power", id: "power" }, { kind: "skip", id: "skip", at: [0.6, -1.2, -11.6], yaw: 90 }], target: "power", par: 5,
    reveals: { cam: { at: [0.2, 25, 12], look: [1.2, -3, -48], fov: 66 }, secs: 4.2 },
    stars: [{ icon: "power", say: "Turn the city back on", need: [] }, { icon: "bounce", say: "One bounce at the most", need: [{ most: 1 }] }, { icon: "straight", say: "Straight on to the button", need: [{ straight: true }] }],
  },
  {
    id: "r03", name: "Hot Air", set: "rooftops", mood: { night: 0.3 },
    cam: { at: [-6.5, 2.7, 13.2], look: [4.14, 0.21, -3.91], fov: 50 }, ball: [-3.5, 0, 9.0], reach: [4, 21], loft: [34, 52],
    toys: [{ kind: "vent", id: "vent", at: [2.9, 0, 0.95], high: 6.2 }, { kind: "goal", id: "goal", at: [9.5, 2.6, -8.9], yaw: -34, w: 3.2, h: 1.9 }], target: "goal", par: 3,
    stars: [{ icon: "vent", say: "Let the hot air lift it in", need: [] }, FIRST, { icon: "clean", say: "No bounce, no post", need: [{ straight: true }, { not: ["rim", "back"] }] }],
  },
  {
    id: "r09", name: "Penthouse", set: "rooftops", mood: { night: 0.38 },
    cam: { at: [16.4, 6.6, -4.3], look: [-4.68, -2.78, -8.54], fov: 54 }, ball: [12.6, 2.6, -5.2], reach: [15, 28], loft: [48, 40],
    toys: [{ kind: "goal", id: "goal", at: [-12.9, -3, -10.4], yaw: 90, w: 4.4, h: 2.4 }], target: "goal", par: 6,
    stars: [{ icon: "in", say: "Score two roofs away", need: [] }, { icon: "straight", say: "First time", need: [{ straight: true }] }, { icon: "clean", say: "First time, no post", need: [{ straight: true }, { not: ["rim"] }] }],
  },
  {
    id: "r07", name: "Skyline", set: "rooftops", mood: { night: 0.45 },
    cam: { at: [0.3, 2.15, 7.6], look: [0, 1.0, -4], fov: 64 }, ball: [0.1, 0, 4.2], reach: [3.5, 10], loft: [64, 56],
    toys: [{ kind: "hook", id: "hook", from: [0, 0.45, -2.2], to: [0, 0.45, -2.2], secs: 60 }, { kind: "goal", id: "goal", at: [0, -7, -42.5], yaw: 0, w: 4.4, h: 2.4 }], target: "hook", par: 6,
    stars: [{ icon: "goal", say: "Ride the hook, then score", need: [] }, { icon: "moving", say: "Kick while it moves", need: [{ does: "hook", what: "moving" }] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }],
    then: [{ on: "hook", cam: { at: [0.2, 2.15, 1.0], look: [0, 0.1, -20], fov: 60 }, ball: [0, 0.53, -2.2], reach: [10, 32], loft: [46, 38], target: "goal", secs: 1.6, ride: [{ by: [0, -5.5, -41], at: [1.3, -2.2, -30.5], look: [0, -6, -42.5], hold: 0.5, fov: 60 }], toys: [{ kind: "hook", id: "hook", from: [0, 0.45, -2.2], to: [0, 1.6, -19.5], secs: 8 }] }],
  },
  {
    id: "r08", finale: true, name: "Last Train", set: "rooftops", mood: { night: 1 },
    cam: { at: [-0.05, 2.35, 0.2], look: [5.1, 1.3, -8.4], fov: 62 }, ball: [1.5, 0.53, -2.4], on: "hook", reach: [5, 19], loft: [60, 52],
    ride: [{ by: [6.9, 15.5, -33.8], at: [3.4, 19.4, -26.5], look: [6.9, 14, -33.8], hold: 0.5, fov: 60 }],
    toys: [{ kind: "hook", id: "hook", from: [1.5, 0.45, -2.4], to: [1.5, 15.4, -20.2], secs: 9 }, { kind: "hook", id: "hook2", from: [6.9, 14.02, -33.8], to: [6.9, 14.02, -33.8], secs: 60 }, { kind: "train", id: "train", at: [4, -8, -66], speed: -6.5 }], target: "hook2", par: 7,
    stars: [{ ...IN, say: "Up the crane, then down on to the train" }, FIRST, { icon: "clean", say: "Don't touch the sides", need: [{ straight: true }, { not: ["rim", "outside"] }] }],
    then: [{ on: "hook2", cam: { at: [7.0, 18.6, -30.6], look: [6.6, 13.3, -40.6], fov: 66 }, ride: [{ by: [8, -6, -64], at: [9, 2.5, -53], look: [7, -7, -66], hold: 0.4, fov: 60 }], ball: [6.9, 14.1, -33.8], reach: [8, 26], loft: [48, 34], target: "train", secs: 2 }],
    leaves: { on: "train", path: [[-30, -8, -66], [-72, -8, -66]], secs: 9 },
  },
];
