/** World 3, the Street: rain that stops, dusk that turns to night. Later kicks are taken from wherever the last one landed. */
import { HOME_FOR_TEA } from "./dash";
import type { Level, Star, ToyOf } from "../types";

const IN: Star = { icon: "in", say: "Get it in", need: [] };
/** The shop's awning is part of the street: out in every level. */
const AWNING: ToyOf<"awning"> = { kind: "awning", id: "awning" };

export const STREET_LEVELS: Level[] = [
  {
    id: "s01", name: "Over the Wall", set: "street", mood: { rain: 1, night: 0 },
    cam: { at: [0.52, 2.55, 18.4], look: [0.06, -1.28, 4.51], fov: 64 }, ball: [0.3, 0, 15.6], reach: [6, 16], loft: [68, 58],
    toys: [AWNING, { kind: "skip", id: "skip", at: [0, 0, 3.6], yaw: 8 }], target: "skip", par: 1,
    stars: [{ ...IN, say: "In the skip" }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "Don't touch the sides", need: [{ not: ["rim", "outside", "tarmac"] }] }],
  },
  {
    id: "s06", name: "Alarm Bells", set: "street", mood: { rain: 0.85, night: 0.04 },
    cam: { at: [0.91, 1.7, 11.91], look: [-0.38, 0.53, -2.97], fov: 58 }, ball: [0.35, 0, 8.9], reach: [4.5, 14], loft: [62, 52],
    toys: [AWNING, { kind: "car", id: "car", at: [-0.1, 0, 0.1], yaw: 0 }, { kind: "van", id: "van", at: [-0.35, 0, -6.4], yaw: 2, opens: "car" }], target: "van", par: 4,
    stars: [{ icon: "alarm", say: "Wake the car, fill the van", need: [{ does: "car", what: "alarm" }] }, { icon: "bounce", say: "Off the roof of the car", need: [{ off: "roof" }] }, { icon: "straight", say: "Roof, then straight in", need: [{ off: "roof" }, { not: ["tarmac", "door", "body"] }] }],
  },
  {
    id: "s09", name: "Out the Window", set: "street", mood: { rain: 0.7, night: 0.07 },
    cam: { at: [6.2, 4.6, -7.05], look: [-1.9, 0.75, -2.7], fov: 66 }, ball: [5.3, 3.41, -6.7], reach: [2.4, 15], loft: [58, 50], ride: [{ by: [1.6, 4.6, -3.7], at: [4.5, 4.4, -6.3], fov: 64 }, { by: [-2.9, 1, -1.5], at: [2.9, 4.3, -5.3], fov: 58 }],
    toys: [AWNING, { kind: "car", id: "car", at: [0.9, 0, -5.4], yaw: 0 }, { kind: "lamp", id: "lamp", post: 1 }, { kind: "skip", id: "skip", at: [-2.9, 0, -1.5], yaw: 52 }], target: "skip", par: 5,
    stars: [{ ...IN, say: "Down into the skip" }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "No bounce, miss the rim", need: [{ straight: true }, { not: ["rim", "outside"] }] }],
  },
  {
    id: "s02", name: "Roof Rack", set: "street", mood: { rain: 0.55, night: 0.1 },
    cam: { at: [-0.62, 2.2, 12.4], look: [1.5, 0.3, -2], fov: 58 }, ball: [0.05, 0, 9.0], reach: [4, 17], loft: [58, 46],
    toys: [AWNING, { kind: "car", id: "car", at: [1.95, 0, -0.9], yaw: 2 }, { kind: "goal", id: "goal", at: [1.7, 0, -5.0], yaw: 0, w: 1.7, h: 1.15 }], target: "goal", par: 3,
    stars: [{ ...IN, say: "Score behind the car" }, { icon: "alarm", say: "Set the car off", need: [{ does: "car", what: "alarm" }] }, { icon: "straight", say: "Off the car, straight in", need: [{ does: "car", what: "alarm" }, { not: ["tarmac"] }] }],
  },
  {
    id: "s04", name: "Five a Day", set: "street", mood: { rain: 0.4, night: 0.16 },
    cam: { at: [3.2, 2.0, 13.4], look: [-2, 0.8, -1], fov: 60 }, ball: [1.75, 0, 10.4], reach: [5, 18], loft: [68, 58],
    toys: [AWNING, { kind: "goal", id: "goal", at: [-1.4, 0, -3.4], yaw: 8, w: 2.0, h: 1.25 }], target: "goal", par: 4,
    stars: [{ ...IN, say: "Score by the shop" }, { icon: "awning", say: "In off the awning", need: [{ off: "awning" }] }, { icon: "bounce", say: "Awning, then two more", need: [{ off: "awning" }, { bounces: 3 }] }],
  },
  {
    id: "s08", name: "Run for It", set: "street", mood: { rain: 0.25, night: 0.24 },
    cam: { at: [0.5, 1.7, 11.9], look: [3.9, 1.7, -3.2], fov: 62 }, ball: [1.6, 0, 8.9], reach: [7, 15], loft: [48, 40],
    toys: [AWNING, { kind: "ladder", id: "ladder", at: [4.2, 0.11, -2.2], yaw: 0, falls: -1 }, { kind: "gate", id: "gate", at: [3.18, 0.11, -5.7], yaw: 0, w: 1.75, opens: "ladder" }, { kind: "goal", id: "goal", at: [4.02, 0.11, -7.5], yaw: 0, w: 1.5, h: 1.05 }], target: "goal", aim: [4.82, 3.3, -0.98], par: 4,
    stars: [{ icon: "pipe", say: "Open the gate, let it run in", need: [{ does: "gate", what: "open" }] }, { icon: "clean", say: "Miss the doorstep", need: [{ does: "gate", what: "open" }, { not: ["step"] }] }, { icon: "bounce", say: "Six bounces at the most", need: [{ does: "gate", what: "open" }, { most: 6 }, { not: ["step"] }] }],
  },
  {
    id: "s05", name: "Mind the Bus", set: "street", mood: { rain: 0.1, night: 0.32 },
    cam: { at: [0.8, 1.7, -8.9], look: [-0.1, 0.95, 12], fov: 58 }, ball: [0.25, 0, -5.6], reach: [8, 25], loft: [36, 26],
    toys: [AWNING, { kind: "bus", id: "bus", from: [24, 0, 11.4], to: [-24, 0, 11.4], secs: 7.5, start: 1.5 }, { kind: "goal", id: "goal", at: [0, 0.11, 13.25], yaw: 180, w: 2.3, h: 1.35 }], target: "goal", par: 3,
    stars: [{ icon: "in", say: "Score past the bus", need: [] }, { icon: "bus", say: "In off the bus", need: [{ off: "bus" }] }, { icon: "straight", say: "Off the bus, never the road", need: [{ off: "bus" }, { not: ["tarmac"] }] }],
  },
  {
    id: "s03", name: "Down Pipe", set: "street", mood: { rain: 0, night: 0.45 },
    cam: { at: [0.75, 1.5, 11.3], look: [4.1, 1.9, -1.2], fov: 62 }, ball: [1.9, 0, 8.3], reach: [5, 14], loft: [70, 60],
    toys: [AWNING, { kind: "goal", id: "goal", at: [-2.5, 0, -0.98], yaw: 90, w: 1.7, h: 1.05 }], target: "goal", aim: [4.82, 3.3, -0.98], par: 3,
    ride: [{ by: [4.6, 3.2, -0.98], at: [1.3, 1.9, 4.6], fov: 60 }, { by: [4.4, 0.4, -0.98], at: [2.6, 1.3, 3.6], fov: 60 }, { by: [0.6, 0.2, -0.98], at: [0.9, 1.05, 2.6], look: [-2.5, 0.5, -0.98], hold: 0.45, fov: 56 }],
    stars: [{ icon: "pipe", say: "Down the pipe", need: [{ does: "pipe", what: "in" }] }, { icon: "bounce", say: "Off the wall, then down", need: [{ does: "pipe", what: "in" }, { off: "house" }] }, { icon: "clean", say: "Off the wall, miss the funnel", need: [{ does: "pipe", what: "in" }, { off: "house" }, { not: ["funnel", "roof"] }] }],
  },
  {
    id: "s07", name: "Top Deck", set: "street", mood: { rain: 0, night: 0.65 },
    cam: { at: [0.5, 2.3, 18.35], look: [-0.05, 1.1, 9], fov: 66 }, ball: [0.3, 0, 15.2], reach: [2.4, 8], loft: [72, 64],
    toys: [AWNING, { kind: "bus", id: "bus", from: [17, 0, 11.4], to: [-17, 0, 11.4], secs: 9.5, start: 2 }], ride: [{ by: [0, 4.4, 13], at: [0.2, 4.9, 17.6], fov: 62 }, { by: [-0.2, 2.8, 11.4], at: [-0.4, 5.4, 16.6], fov: 58 }],
    target: "bus", par: 4,
    then: [{
      cam: { at: [-2.45, 4.45, 8.7], look: [4.1, 3.3, -4.2], fov: 72 }, ball: [-1.55, 2.35, 5.9], on: "bus", reach: [9, 14], loft: [56, 52], target: "bedroom", secs: 2.6,
      ride: [{ by: [2.6, 5.2, -4.2], at: [-0.1, 4.7, -1.2], fov: 58 }, { by: [4.9, 4.2, -6.7], at: [2.2, 4.35, -5.2], look: [5.4, 4.0, -6.8], hold: 0.7, fov: 52 }], mood: { night: 0.75 },
      toys: [{ kind: "bus", id: "bus", from: [-1.65, 0, 8.6], to: [-1.65, 0, 0.8], secs: 7, once: true }],
    }],
    stars: [{ icon: "bus", say: "Catch the bus", need: [], at: 0 }, { icon: "bedroom", say: "Through the bedroom window", need: [] }, { icon: "moving", say: "Do it before the bus stops", need: [{ does: "bus", what: "moving" }] }],
  },
  {
    id: "s10", name: "Lights Out", set: "street", area: { x0: -6.2, x1: 6.2 }, mood: { rain: 0, night: 0.92 },
    cam: { at: [-0.88, 1.35, 12.87], look: [2.6, 2.58, 2], fov: 58 }, ball: [0.55, 0, 8.9], reach: [2.6, 12], loft: [66, 58],
    toys: [AWNING, { kind: "lamp", id: "lamp", post: 0 }, { kind: "goal", id: "goal", at: [0, 0, -18], yaw: 0, w: 3.2, h: 1.9 }], target: "lamp", par: 5,
    then: [{ free: true, cam: { at: [0, 1.4, 5], look: [0, 1, -18], fov: 60 }, ball: [0, 0, 1.4], reach: [1.6, 25], loft: [44, 36], target: "goal", secs: 1.1 }],
    stars: [{ icon: "lamp", say: "Hit the lamp", need: [], at: 0 }, { icon: "in", say: "Then score from where it stops", need: [] }, { icon: "straight", say: "Score without a bounce", need: [{ straight: true }] }],
  },
  {
    id: "s11", name: "The Long Ball", set: "street", mood: { rain: 0, night: 1 },
    cam: { at: [0.75, 1.5, 13.6], look: [0.05, 0.1, -8], fov: 62 }, ball: [0.4, 0, 11.2], reach: [12, 31], loft: [48, 36],
    toys: [AWNING, { kind: "car", id: "car", at: [-1.2, 0, -6.2], yaw: 0 }, { kind: "skip", id: "skip", at: [0.2, 0, -14.2], yaw: 90 }], target: "skip", par: 6,
    stars: [{ icon: "in", say: "All the way down the street", need: [] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "Never touch the sides", need: [{ straight: true }, { not: ["rim", "outside"] }] }],
  },
  HOME_FOR_TEA,
  {
    id: "s12", name: "Into the Sunset", set: "street", finale: true, area: { x0: -30, x1: 30, z0: -140 }, mood: { rain: 0, night: 0.18 },
    cam: { at: [0.41, 1.65, 13.45], look: [-0.04, -4.4, -77.8], fov: 56 }, ball: [0.1, 0, 10.3], reach: [38, 136], loft: [36, 27],
    ride: [{ by: [0.05, 12, -30], at: [0.7, 10.4, -17], look: [0, 5, -78], hold: 0.35, fov: 54 }, { by: [0, 5, -72], at: [0.5, 5.4, -60], look: [0, 4.6, -78], hold: 0.4, fov: 52 }],
    toys: [AWNING, { kind: "arch", id: "arch", at: [0, 0, -78], w: 5.2, spring: 3.4, top: 8.4, deep: 6 }], target: "arch", par: 7,
    stars: [{ icon: "in", say: "Through the middle arch", need: [] }, { icon: "bounce", say: "One bounce at the most", need: [{ most: 1 }] }, { icon: "straight", say: "All the way in the air", need: [{ straight: true }] }],
  },
];
