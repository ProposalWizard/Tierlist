/**
 * World 5: the Stadium on the day of a big game, from the empty ground in the evening sun to a full house under the
 * lights. Out of the tunnel first, then the goal, the dugout, the fans' drum, up on the wires, the big screen, the
 * roof, the very back row, and last of all from the roof into a giant basketball hoop on the grass.
 */
import { raceClock } from "../race";
import type { Level, Star, Toy } from "../types";

const FIRST: Star = { icon: "straight", say: "No bounce", need: [{ straight: true }] }, clean = (say: string, ...not: string[]): Star => ({ icon: "clean", say, need: [{ straight: true }, { not }] });
const GOAL: Toy = { kind: "net", id: "goal", at: [0, 0, -52.5], yaw: 0 }, FAR: Toy = { kind: "net", id: "goal2", at: [0, 0, 52.5], yaw: 180 };
export const STADIUM_LEVELS: Level[] = [
  {
    id: "t01", name: "Out of the Tunnel", set: "stadium", mood: { crowd: 0.02 },
    cam: { at: [-48.6, 1.9, 0.5], look: [-20, 1.15, -0.1], fov: 52 }, ball: [-43.6, 0, 0.2], reach: [9, 33], loft: [24, 21],
    toys: [GOAL, FAR, { kind: "cage", id: "cage", at: [-20.5, 0, -0.6], yaw: 90, size: "trolley" }], target: "cage", par: 3,
    stars: [{ icon: "in", say: "Into the ball cage", need: [] }, FIRST, clean("Don't touch the sides", "rim", "outside")],
  },
  {
    id: "t02", name: "The Wall", set: "stadium", mood: { crowd: 0.06 },
    cam: { at: [5.2, 2.2, -20.7], look: [0.9, -2.2, -52.5], fov: 42 }, ball: [4.5, 0, -25.8], reach: [12, 36], loft: [40, 31],
    toys: [GOAL, FAR, { kind: "wall", id: "wall", at: [3.0, 0, -35.2], yaw: 9, n: 5 }], target: "goal", par: 3,
    stars: [{ icon: "goal", say: "Score past the wall", need: [] }, { icon: "over", say: "Don't touch the wall", need: [{ not: ["wall"] }] }, { icon: "clean", say: "No wall, no post, no bounce", need: [{ straight: true }, { not: ["wall", "rim"] }] }],
  },
  {
    id: "t03", name: "Top Bins", set: "stadium", mood: { crowd: 0.14, night: 0.04 },
    cam: { at: [0.16, 2.4, -19.61], look: [1.36, -2.27, -52.01], fov: 40 }, ball: [0, 0, -25.2], reach: [14, 40], loft: [56, 50],
    toys: [GOAL, FAR, { kind: "topbins", id: "bins", at: [0, 0, -52.5], goal: "goal" }], target: "bins", par: 5,
    stars: [{ icon: "in", say: "In the right-hand bin", need: [] }, FIRST, clean("Don't touch the rim", "rim", "outside")],
  },
  {
    id: "t04", name: "Super Sub", set: "stadium", mood: { crowd: 0.3, night: 0.1 },
    cam: { at: [6.9, 2.1, 7.1], look: [-38, -4.31, 15.2], fov: 38 }, ball: [1.8, 0, 8.1], reach: [16, 49], loft: [30, 19],
    toys: [GOAL, FAR, { kind: "dugout", id: "dugout", at: [-37.3, 0, 15], yaw: 90 }], target: "dugout", par: 3,
    stars: [{ icon: "in", say: "Get on the bench", need: [] }, { icon: "bounce", say: "One bounce at the most", need: [{ most: 1 }] }, clean("No bounce, not the roof", "rim")],
  },
  {
    id: "t05", name: "Drum Roll", set: "stadium", mood: { crowd: 0.5, night: 0.2 },
    cam: { at: [0.5, 2.2, -20.2], look: [0, -0.84, -66], fov: 46 }, ball: [0.2, 0, -26], reach: [22, 56], loft: [46, 40],
    toys: [GOAL, FAR, { kind: "drum", id: "drum", at: [0, 2.9, -63.4] }, { kind: "lodge", id: "lodge" }], target: "lodge", par: 5,
    stars: [{ icon: "in", say: "Into the directors' box", need: [] }, { icon: "drum", say: "Off the big drum", need: [{ off: "drum" }] }, { icon: "one", say: "Just the drum, nothing else", need: [{ off: "drum" }, { most: 1 }] }],
  },
  {
    id: "t06", name: "Camera Ride", set: "stadium", mood: { crowd: 0.66, night: 0.36 },
    cam: { at: [0.3, 2.4, 15.8], look: [0, -0.19, -8], fov: 48 }, ball: [0, 0, 10.4], reach: [11, 27], loft: [62, 54],
    toys: [GOAL, FAR, { kind: "spider", id: "spider", from: [-4.4, 2.6, -8.5], to: [4.4, 2.6, -8.5], secs: 8, swing: true }], target: "spider", par: 6,
    stars: [{ icon: "goal", say: "Ride the camera, then score", need: [] }, { icon: "moving", say: "Kick while it moves", need: [{ does: "spider", what: "moving" }] }, clean("No bounce, no post", "rim")],
    then: [{ on: "spider", cam: { at: [0.2, 5.3, -3.4], look: [0, 0.8, -34], fov: 54 }, ball: [0, 2.7, -8.5], reach: [14, 46], loft: [30, 20], target: "goal", secs: 1.7, ride: [{ by: [0, 2, -50], at: [1.6, 5.4, -40], look: [0, 1.2, -52.5], hold: 0.5, fov: 54 }], toys: [{ kind: "spider", id: "spider", from: [0, 2.6, -8.5], to: [0, 13.6, -20], secs: 8 }] }],
  },
  {
    id: "t11", name: "The Ball Boy", set: "stadium", mood: { crowd: 0.72, night: 0.44 }, race: true, clock: raceClock("t11"),
    cam: { at: [0.9, 2.3, 46.2], look: [-2.2, 2.6, 26], fov: 56 }, ball: [0.6, 0, 41], reach: [8, 26], loft: [60, 54],
    toys: [GOAL, FAR, { kind: "bighoop", id: "one", at: [-4.2, 0, 27], yaw: 62, h: 4.2, k: 2.4 }, { kind: "bighoop", id: "two", at: [4.6, 0, 7], yaw: -62, h: 5.2, k: 3 }], target: "one", par: 5,
    stars: [{ icon: "in", say: "Hoop, hoop, goal. Beat the ball boy", need: [] }, { icon: "in", say: "", need: [] }, { icon: "in", say: "", need: [] }],
    then: [
      { free: [0.7, 2], cam: { at: [-4.2, 2.3, 32.4], look: [2.4, 3, 7], fov: 56 }, ball: [-3, 0, 27.6], reach: [10, 34], loft: [60, 54], target: "two", secs: 0.9 },
      { free: [0.7, 2], cam: { at: [3.8, 2.4, 13], look: [0.4, 1.2, -52.5], fov: 44 }, ball: [3.2, 0, 7.7], reach: [26, 84], loft: [34, 24], target: "goal", secs: 0.9 },
    ],
  },
  {
    id: "t07", name: "On the Big Screen", set: "stadium", mood: { crowd: 0.8, night: 0.52 },
    cam: { at: [0.4, 0.95, -17.3], look: [0, 16.17, -61], fov: 72 }, ball: [0.2, 0, -23], reach: [66, 170], loft: [66, 60],
    toys: [GOAL, FAR, { kind: "screen", id: "screen" }], target: "screen", par: 4,
    stars: [{ icon: "screen", say: "Hit the big screen", need: [] }, FIRST, clean("Straight on to the glass", "roof", "leg")],
  },
  {
    id: "t08", name: "Kick-Off", set: "stadium", mood: { crowd: 0.9, night: 0.66 },
    cam: { at: [-52.6, 35.2, 0.9], look: [-20, 2, -0.2], fov: 56 }, ball: [-47.9, 28.4, 0.4], reach: [4, 42], loft: [52, 40],
    toys: [GOAL, FAR, { kind: "spot", id: "spot", at: [0, 0, 0] }], target: "spot", par: 4,
    stars: [{ icon: "in", say: "Off the roof, on to the centre circle", need: [] }, FIRST, { icon: "clean", say: "In the middle", need: [{ straight: true }, { does: "spot", what: "middle" }] }],
  },
  {
    id: "t09", name: "Row Z", set: "stadium", mood: { crowd: 0.95, night: 0.8 },
    cam: { at: [23.0, 1.0, 1.0], look: [56, 8.71, -0.9], fov: 58 }, ball: [28.6, 0, 0.6], reach: [34, 96], loft: [58, 54],
    toys: [GOAL, FAR, { kind: "cage", id: "rowz", at: [62, 18.7, -0.4], yaw: 90, size: "deck" }, { kind: "cage", id: "bag", at: [30.5, 0, -8.5], yaw: 105, size: "bag" }], target: "rowz", par: 8,
    stars: [{ icon: "in", say: "Up to Row Z, and back down", need: [] }, FIRST, clean("Don't touch the sides", "rim", "outside")],
    then: [{ on: "rowz", cam: { at: [65.9, 23.9, 0.2], look: [40, 4.6, -5.4], fov: 60 }, ball: [62, 18.82, -0.4], reach: [8, 45], loft: [38, 30], target: "bag", secs: 2.2 }],
  },
  {
    id: "t10", finale: true, name: "Roof to Hoop", set: "stadium", mood: { crowd: 1, night: 1 },
    cam: { at: [0.64, 31.9, 72.2], look: [-0.25, 7.05, -23.17], fov: 36 }, ball: [0.2, 28.4, 66], reach: [68, 112], loft: [35, 33],
    toys: [GOAL, FAR, { kind: "bighoop", id: "hoop", at: [0, 0, -24], yaw: 0, h: 9, k: 4.4 }], target: "hoop", par: 8,
    opens: { cam: { at: [9, 3.4, -11], look: [0, 9, -24], fov: 62 }, via: [[16, 24, 20], [6, 36, 62]], secs: 4.4 },
    chase: { back: 3.1, up: 1.3, stop: 4.2, fov: 60 },
    reveals: { cam: { at: [0, 9, 8], look: [0, 26, -60], fov: 74 }, secs: 5 },
    stars: [{ icon: "in", say: "Off the roof, into the hoop", need: [] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "swish", say: "Nothing but net", need: [{ straight: true }, { not: ["rim", "board"] }] }],
  },
];
