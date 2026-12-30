/** World 3, the Street: rain that stops, dusk that turns to night. Later kicks are taken from wherever the last one landed. */
import type { Level, Star, ToyOf } from "../types";

const IN: Star = { icon: "in", say: "Get it in", need: [] };
/** The shop's awning is part of the street: out in every level. */
const AWNING: ToyOf<"awning"> = { kind: "awning", id: "awning" };

export const STREET_LEVELS: Level[] = [
  {
    id: "s01", name: "Over the Wall", set: "street", mood: { rain: 1, night: 0 },
    cam: { at: [0.52, 2.55, 18.4], look: [0.05, 0.62, 8.4], fov: 64 }, ball: [0.3, 0, 15.6], reach: [1.8, 9.5], loft: [68, 58],
    toys: [AWNING, { kind: "skip", id: "skip", at: [0, 0, 9.3], yaw: 8 }], target: "skip", par: 1,
    stars: [{ ...IN, say: "In the skip" }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "clean", say: "Don't touch the sides", need: [{ not: ["rim", "outside", "tarmac"] }] }],
  },
  {
    id: "s02", name: "Roof Rack", set: "street", mood: { rain: 0.7, night: 0.05 },
    cam: { at: [-0.59, 1.5, 6.69], look: [1.55, 0.65, -3], fov: 58 }, ball: [0.15, 0, 4.1], reach: [1.8, 10], loft: [58, 46],
    toys: [AWNING, { kind: "car", id: "car", at: [1.95, 0, -0.9], yaw: 2 }, { kind: "goal", id: "goal", at: [1.7, 0, -5.0], yaw: 0, w: 1.7, h: 1.15 }], target: "goal", par: 3,
    stars: [{ ...IN, say: "Score behind the car" }, { icon: "alarm", say: "Set the car off", need: [{ does: "car", what: "alarm" }] }, { icon: "clean", say: "Let it sleep", need: [{ not: ["car"] }] }],
  },
  {
    id: "s03", name: "Down Pipe", set: "street", mood: { rain: 0.45, night: 0.1 },
    cam: { at: [0.95, 1.35, 6.12], look: [4.15, 1.91, -1.2], fov: 62 }, ball: [2.35, 0, 3.05], reach: [2.4, 8.5], loft: [70, 60],
    toys: [AWNING, { kind: "goal", id: "goal", at: [-2.5, 0, -0.98], yaw: 90, w: 1.7, h: 1.05 }], target: "goal", par: 3,
    ride: [{ by: [4.6, 3.2, -0.98], at: [1.3, 1.9, 4.6], fov: 60 }, { by: [4.4, 0.4, -0.98], at: [2.6, 1.3, 3.6], fov: 60 }, { by: [0.6, 0.2, -0.98], at: [0.9, 1.05, 2.6], look: [-2.5, 0.5, -0.98], hold: 0.45, fov: 56 }],
    stars: [{ icon: "pipe", say: "Down the pipe", need: [{ does: "pipe", what: "in" }] }, { icon: "clean", say: "Straight in the funnel", need: [{ does: "pipe", what: "in" }, { not: ["funnel", "house", "roof"] }] }, { icon: "bounce", say: "Off the wall, then down", need: [{ does: "pipe", what: "in" }, { off: "house" }] }],
  },
  {
    id: "s04", name: "Five a Day", set: "street", mood: { rain: 0.2, night: 0.15 },
    cam: { at: [2.25, 1.45, 9.1], look: [-2.0, 1.27, 1.6], fov: 60 }, ball: [0.7, 0, 6.6], reach: [1.8, 9], loft: [68, 58],
    toys: [AWNING, { kind: "goal", id: "goal", at: [-1.9, 0, -1.3], yaw: 8, w: 2.0, h: 1.25 }], target: "goal", par: 4,
    stars: [{ ...IN, say: "Score by the shop" }, { icon: "awning", say: "In off the awning", need: [{ off: "awning" }] }, { icon: "bounce", say: "Three bounces", need: [{ bounces: 3 }] }],
  },
  {
    id: "s05", name: "Mind the Bus", set: "street", mood: { rain: 0, night: 0.25 },
    cam: { at: [0.81, 1.5, -0.25], look: [-0.1, 0.95, 12], fov: 58 }, ball: [0.2, 0, 2.7], reach: [4, 14], loft: [36, 26],
    toys: [AWNING, { kind: "bus", id: "bus", from: [24, 0, 11.4], to: [-24, 0, 11.4], secs: 7.5, start: 1.5 }, { kind: "goal", id: "goal", at: [0, 0.11, 13.25], yaw: 180, w: 2.3, h: 1.35 }], target: "goal", par: 3,
    stars: [{ icon: "in", say: "Score past the bus", need: [] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "bus", say: "In off the bus", need: [{ off: "bus" }] }],
  },
  {
    id: "s06", name: "Alarm Bells", set: "street", mood: { night: 0.4 },
    cam: { at: [1.04, 1.6, 8.39], look: [-0.25, 0.86, -3], fov: 58 }, ball: [0.35, 0, 5.4], reach: [2.5, 9], loft: [62, 52],
    toys: [AWNING, { kind: "car", id: "car", at: [-0.1, 0, 0.1], yaw: 0 }, { kind: "van", id: "van", at: [-0.35, 0, -6.4], yaw: 2, opens: "car" }], target: "van", par: 4,
    stars: [{ icon: "alarm", say: "Wake the car, fill the van", need: [{ does: "car", what: "alarm" }] }, { icon: "straight", say: "Roof, then straight in", need: [{ off: "roof" }, { not: ["tarmac", "door", "body"] }] }, { icon: "bounce", say: "Three bounces", need: [{ bounces: 3 }] }],
  },
  {
    id: "s07", name: "Top Deck", set: "street", mood: { night: 0.45 },
    cam: { at: [0.5, 2.3, 18.35], look: [-0.05, 1.1, 9], fov: 66 }, ball: [0.3, 0, 15.2], reach: [2.4, 8], loft: [72, 64],
    toys: [AWNING, { kind: "bus", id: "bus", from: [17, 0, 11.4], to: [-17, 0, 11.4], secs: 9.5, start: 2 }], ride: [{ by: [0, 4.4, 13], at: [0.2, 4.9, 17.6], fov: 62 }, { by: [-0.2, 2.8, 11.4], at: [-0.4, 5.4, 16.6], fov: 58 }],
    target: "bus", par: 4,
    then: [{
      cam: { at: [-2.45, 4.45, 8.7], look: [4.1, 3.3, -4.2], fov: 72 }, ball: [-1.55, 2.35, 5.9], on: "bus", reach: [9, 14], loft: [56, 52], target: "bedroom", secs: 3.4, via: [[0.2, 6.6, 17.2], [-2.0, 6.5, 13.8]],
      ride: [{ by: [2.6, 5.2, -4.2], at: [-0.1, 4.7, -1.2], fov: 58 }, { by: [4.9, 4.2, -6.7], at: [2.2, 4.35, -5.2], look: [5.4, 4.0, -6.8], hold: 0.7, fov: 52 }], mood: { night: 0.6 },
      toys: [{ kind: "bus", id: "bus", from: [-1.65, 0, 8.6], to: [-1.65, 0, 0.8], secs: 7, once: true }],
    }],
    stars: [{ icon: "bus", say: "Catch the bus", need: [], at: 0 }, { icon: "bedroom", say: "Through the bedroom window", need: [] }, { icon: "moving", say: "Do it before the bus stops", need: [{ does: "bus", what: "moving" }] }],
  },
  {
    id: "s08", name: "Run for It", set: "street", mood: { night: 0.65 },
    cam: { at: [0.5, 1.5, 6.11], look: [3.75, 1.57, -3.2], fov: 62 }, ball: [1.75, 0, 3.2], reach: [3, 9], loft: [48, 40],
    toys: [AWNING, { kind: "ladder", id: "ladder", at: [4.2, 0.11, -2.2], yaw: 0, falls: -1 }, { kind: "gate", id: "gate", at: [3.18, 0.11, -5.7], yaw: 0, w: 1.75, opens: "ladder" }, { kind: "goal", id: "goal", at: [4.02, 0.11, -7.5], yaw: 0, w: 1.5, h: 1.05 }], target: "goal", par: 4,
    stars: [{ icon: "pipe", say: "Down the pipe and let it run", need: [{ does: "gate", what: "open" }] }, { icon: "clean", say: "Straight in the funnel", need: [{ does: "gate", what: "open" }, { not: ["funnel", "house", "roof"] }] }, { icon: "bounce", say: "Off the wall first", need: [{ does: "gate", what: "open" }, { off: "house" }] }],
  },
  {
    id: "s09", name: "Out the Window", set: "street", mood: { night: 0.85 },
    cam: { at: [6.25, 4.55, -6.5], look: [-1.7, 0.95, -7.3], fov: 66 }, ball: [5.3, 3.41, -6.7], reach: [1.2, 8.5], loft: [56, 46],
    toys: [AWNING, { kind: "car", id: "car", at: [2.1, 0, -7.4], yaw: 0 }, { kind: "lamp", id: "lamp", post: 1 }, { kind: "skip", id: "skip", at: [-1.2, 0, -7.3], yaw: 90 }], target: "skip", par: 5,
    stars: [{ ...IN, say: "Down into the skip" }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "alarm", say: "Wake the car on the way", need: [{ does: "car", what: "alarm" }] }],
  },
  {
    id: "s11", name: "The Long Ball", set: "street", mood: { rain: 0, night: 0.75 },
    cam: { at: [0.75, 2.2, 14.1], look: [0.05, 1.7, -8], fov: 52 }, ball: [0.4, 0, 11.2], reach: [12, 31], loft: [48, 36],
    toys: [AWNING, { kind: "car", id: "car", at: [-1.2, 0, -6.2], yaw: 0 }, { kind: "skip", id: "skip", at: [0.2, 0, -14.2], yaw: 90 }], target: "skip", par: 6,
    stars: [{ icon: "in", say: "All the way down the street", need: [] }, { icon: "straight", say: "No bounce", need: [{ straight: true }] }, { icon: "alarm", say: "Off the car on the way", need: [{ does: "car", what: "alarm" }] }],
  },
  {
    id: "s10", name: "Lights Out", set: "street", mood: { night: 1 },
    cam: { at: [-0.88, 1.35, 12.87], look: [2.6, 2.58, 2], fov: 58 }, ball: [0.55, 0, 8.9], reach: [2.6, 12], loft: [66, 58],
    toys: [AWNING, { kind: "lamp", id: "lamp", post: 0 }, { kind: "goal", id: "goal", at: [0, 0, -13], yaw: 0, w: 3.2, h: 1.9 }], target: "lamp", par: 5,
    then: [{ free: true, cam: { at: [0, 1.4, 5], look: [0, 1, -13], fov: 60 }, ball: [0, 0, 1.4], reach: [1.6, 19], loft: [44, 36], target: "goal", secs: 1.1 }],
    stars: [{ icon: "lamp", say: "Hit the lamp", need: [], at: 0 }, { icon: "in", say: "Then score from where it stops", need: [] }, { icon: "straight", say: "Score without a bounce", need: [{ straight: true }] }],
  },
];
