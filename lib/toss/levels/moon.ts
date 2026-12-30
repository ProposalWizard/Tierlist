/**
 * The secret world: the Moon. It opens when every star and every hidden thing everywhere else has been found.
 * The new thing to play with is the pull: a fifth of ours, so a kick floats and a bounce goes on and on. After
 * that one idea a level: a crater to roll round, a gold sheet that throws the ball over a house, a rover, a door with
 * a button, something in orbit, a leaning dish. The last one starts the rocket.
 */
import type { Level, Star } from "../types";

const FIRST: Star = { icon: "straight", say: "No bounce", need: [{ straight: true }] };
export const MOON_LEVELS: Level[] = [
  {
    id: "m01", name: "One Small Kick", set: "moon",
    cam: { at: [0.15, 1.75, 7.3], look: [0.75, 1.05, -8], fov: 60 }, ball: [0.2, 0, 3.6], reach: [4, 14.5], loft: [44, 36],
    opens: { cam: { at: [-16, 13, 6], look: [-9, 8, -40], fov: 62 }, via: [[-8, 6, 9]], secs: 4.2 },
    toys: [{ kind: "goal", id: "goal", at: [0.9, 0, -7.2], yaw: 0, w: 3, h: 2 }], target: "goal", par: 1,
    stars: [{ icon: "goal", say: "Score on the Moon", need: [] }, FIRST, { icon: "bounce", say: "Two big bounces", need: [{ bounces: 2 }] }],
  },
  {
    id: "m02", name: "Round and Round", set: "moon",
    cam: { at: [13.6, 5.6, 7.1], look: [14.1, -0.35, -5.6], fov: 60 }, ball: [13.75, 0, 2.4], reach: [1.2, 13], loft: [40, 34],
    toys: [{ kind: "cup", id: "cup" }], target: "cup", par: 2,
    stars: [{ icon: "crater", say: "Into the crater, down the hole", need: [] }, { icon: "bounce", say: "Three bounces", need: [{ bounces: 3 }] }, { icon: "straight", say: "Straight in. No bounce", need: [{ straight: true }] }],
  },
  {
    id: "m03", name: "Gold Sheet", set: "moon",
    cam: { at: [-11.6, 2.35, 1.5], look: [-13.0, 2.15, -14], fov: 62 }, ball: [-11.7, 0, -3.5], reach: [2, 17], loft: [30, 60],
    toys: [{ kind: "sheet", id: "sheet", at: [-12.8, 0, -10], r: 1.2, high: 4.7 }, { kind: "hatch", id: "hatch" }], target: "hatch", par: 3,
    stars: [{ icon: "hatch", say: "Down the hatch in the roof", need: [] }, { icon: "sheet", say: "Bounce off the gold sheet", need: [{ off: "sheet" }] }, FIRST],
  },
  {
    id: "m04", name: "Moon Buggy", set: "moon",
    cam: { at: [-11.0, 1.95, 4.0], look: [-11.0, 0.95, -9], fov: 60 }, ball: [-11.0, 0, 0.4], reach: [4, 13], loft: [52, 44],
    toys: [{ kind: "rover", id: "rover", from: [-13.6, 0, -8], to: [-8.8, 0, -8], secs: 9 }], target: "rover", par: 3,
    stars: [{ icon: "rover", say: "Into the drum on the buggy", need: [] }, FIRST, { icon: "clean", say: "Don't touch the rim", need: [{ straight: true }, { not: ["rim", "outside"] }] }],
  },
  {
    id: "m05", name: "Knock First", set: "moon",
    cam: { at: [-3.9, 1.75, 0.1], look: [-4.1, 1.15, -13], fov: 60 }, ball: [-3.9, 0, -3.6], reach: [5, 15], loft: [42, 34], rolls: true,
    toys: [{ kind: "panel", id: "panel" }, { kind: "airlock", id: "airlock" }], target: "panel", par: 3,
    stars: [{ icon: "door", say: "Hit the green button, then in", need: [], at: 1 }, { icon: "straight", say: "Button: no bounce", need: [{ straight: true }], at: 0 }, { icon: "bounce", say: "Door: one bounce", need: [{ bounces: 1 }], at: 1 }],
    then: [{ cam: { at: [-4.6, 1.75, -4], look: [-5.4, 1, -13], fov: 60 }, ball: [-4.6, 0, -8], reach: [2, 9], loft: [36, 30], target: "airlock", free: [0.35, 1.7], secs: 1.7, toys: [{ kind: "panel", id: "panel", open: true }, { kind: "airlock", id: "airlock", open: true }] }],
  },
  {
    id: "m06", name: "Low Orbit", set: "moon",
    cam: { at: [4.0, 1.7, 7.4], look: [4.7, 2.85, -8], fov: 64 }, ball: [4.1, 0, 3.0], reach: [6, 26], loft: [52, 50],
    toys: [{ kind: "satellite", id: "satellite", at: [4.9, 5.2, -7.5], rx: 3.1, rz: 1.6, secs: 11 }], target: "satellite", par: 4,
    reveals: { cam: { at: [4.6, 2.2, 5], look: [5.4, 8, -14], fov: 66 }, secs: 2.6 },
    stars: [{ icon: "satellite", say: "Hit the satellite", need: [] }, { icon: "wing", say: "Hit a blue wing", need: [{ off: "wing" }] }, { icon: "box", say: "Hit the gold box", need: [{ off: "body" }] }],
  },
  {
    id: "m07", name: "Big Dish", set: "moon",
    cam: { at: [-27.0, 5.4, 7.8], look: [-26.0, 1.5, -6.5], fov: 58 }, ball: [-26.8, 0, 3.4], reach: [4, 16], loft: [58, 52],
    toys: [{ kind: "dish2", id: "dish2", at: [-26, 0, -6.2], tilt: 9, secs: 9 }], target: "dish2", par: 4,
    stars: [{ icon: "dish", say: "Round the dish and down", need: [] }, FIRST, { icon: "horn", say: "Hit the horn first", need: [{ off: "horn" }] }],
  },
  {
    id: "m08", name: "Lift Off", set: "moon",
    cam: { at: [18.5, 2.3, 1.9], look: [21.0, 2.45, -14], fov: 62 }, ball: [19.0, 0, -3.0], reach: [4, 14], loft: [54, 46],
    toys: [{ kind: "lift", id: "lift", from: [20.6, 0.35, -11], to: [20.6, 0.35, -11], secs: 60 }, { kind: "rocket", id: "rocket" }], target: "lift", par: 5,
    reveals: { cam: { at: [29.5, 2.6, 7.5], look: [22.6, 14.5, -26], fov: 74 }, secs: 5.4 },
    stars: [{ icon: "rocket", say: "Up the lift. Into the rocket", need: [] }, { icon: "moving", say: "Kick while it moves", need: [{ does: "lift", what: "moving" }] }, FIRST],
    then: [{ on: "lift", cam: { at: [20.2, 2.75, -7.3], look: [21.4, 1.35, -24], fov: 62 }, ball: [20.6, 0.43, -11], reach: [5, 20], loft: [42, 34], target: "rocket", secs: 1.8, toys: [{ kind: "lift", id: "lift", from: [20.6, 0.35, -11], to: [20.6, 6.4, -11], secs: 7 }] }],
  },
];
