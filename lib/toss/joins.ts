/**
 * HOW ONE WORLD TURNS INTO THE NEXT. Landing the last shot of a world is the start of a short film: the same ball
 * goes on out of this world, the picture is covered for a moment by something that belongs to both places (soot, snow,
 * sun), and it comes down on the first spot of the next one, ready to be kicked. No menu, no loading page.
 *
 * All of it is data. A join has a way OUT (in the old world) and a way IN (in the new one). The ball hops from place to
 * place in real arcs; the camera goes through its own places meanwhile and looks at the ball. Worlds with no way in of
 * their own get DROP: the ball falls out of the sky.
 */
import type { P3, SetId } from "./types";

/** One hop of the ball: to there, that high above the straight line, that long. `pace`: "in" gathers speed, "out" loses it. */
export interface Hop { to: P3; h?: number; secs: number; pace?: "in" | "out" }
/** Where the camera is a share `u` (0..1) of the way through. `by`: measured from the ball, not from the world. `look`/`hold`: how much of its look is there instead of at the ball. */
export interface Eye { u: number; at: P3; by?: true; look?: P3; hold?: number; fov?: number }
export interface Way { from?: P3; hops: Hop[]; eyes: Eye[]; /** the ball stays on this toy, and the toy goes along these places */ drives?: { toy: string; path: P3[]; secs: number } }
export type Cover = "soot" | "snow" | "sun" | "sky";
export interface Join { out: Way; cover: Cover; into?: Way }

export const JOINS: { [K in SetId]?: Join } = {
  // down next door's chimney, out of the school's
  garden: {
    out: { hops: [{ to: [8.5, 9.95, -28.75], secs: 0.75 }, { to: [8.5, 1.5, -28.75], secs: 1.0, pace: "in" }], eyes: [{ u: 0.46, at: [7.6, 15.6, -27.2] }, { u: 0.78, at: [8.45, 12.6, -28.55] }, { u: 1, at: [8.5, 10.4, -28.7] }] },
    cover: "soot",
    into: { from: [1.18, 8.3, -9.1], hops: [{ to: [0.5, 0.11, -3.2], h: 4.6, secs: 2.0 }, { to: [0.32, 0.11, -1.75], h: 0.8, secs: 0.68 }, { to: [0.3, 0.11, -1.3], h: 0.14, secs: 0.34 }], eyes: [{ u: 0, at: [1.55, 10.3, -10.5], look: [1.18, 8.4, -9.1], hold: 1, fov: 62 }, { u: 0.22, at: [1.7, 12.4, -10.2], fov: 62 }, { u: 0.45, at: [1.3, 10.6, -6.4], fov: 62 }, { u: 0.72, at: [0.95, 5.2, -4.6], fov: 60 }] },
  },
  // away on the top deck of the bus, over the wall into your own yard
  playground: {
    out: { hops: [], drives: { toy: "bus", path: [[2, 0, 27.6], [40, 0, 27.6]], secs: 3.9 }, eyes: [{ u: 0.3, at: [2.2, 4.4, -5.6], by: true, fov: 56 }, { u: 0.62, at: [0.8, 4.9, -4.6], by: true, fov: 56 }, { u: 1, at: [-0.8, 7.5, -4.4], by: true, fov: 58 }] },
    cover: "snow",
    into: { from: [-11.2, 5.6, 10.9], hops: [{ to: [-3.2, 0.11, 11.0], h: 1.5, secs: 1.05 }, { to: [0.24, 0.11, 14.95], h: 2.5, secs: 1.15 }, { to: [0.3, 0.11, 15.6], h: 0.3, secs: 0.45 }], eyes: [{ u: 0, at: [-13, 6.5, 11.9], fov: 64 }, { u: 0.36, at: [-6.4, 4.7, 14.6], fov: 64 }, { u: 0.68, at: [-1.2, 4.3, 17.2], fov: 64 }] },
  },
  // on through the arch into the sun, down out of the clouds on to a roof
  street: {
    out: { hops: [{ to: [0, 7, -96], h: 1.2, secs: 1.1 }, { to: [1, 40, -168], secs: 1.9, pace: "in" }], eyes: [{ u: 0.3, at: [0.5, 4.2, -73], fov: 58 }, { u: 0.55, at: [0.4, 3.6, -86], fov: 60 }, { u: 1, at: [0.6, 17, -126], fov: 48 }] },
    cover: "sun",
    into: { from: [3.4, 44, -34], hops: [{ to: [0.8, 0.11, 6.2], h: 5, secs: 2.6, pace: "in" }, { to: [0.55, 0.11, 7.9], h: 1.1, secs: 0.86 }, { to: [0.5, 0.11, 8.4], h: 0.2, secs: 0.4 }], eyes: [{ u: 0, at: [2.0, 2.3, 3.9], by: true, fov: 60 }, { u: 0.3, at: [1.8, 2.1, 4.4], by: true, fov: 62 }, { u: 0.52, at: [1.6, 2.6, 5.2], by: true, fov: 64 }, { u: 0.68, at: [1.7, 4.8, 13.6], fov: 64 }, { u: 0.84, at: [1.4, 3.7, 14.2], fov: 62 }] },
  },
  // off on the last goods train, and in over the roof of the ground it was going to: down on to the pitch, and back up the tunnel
  rooftops: {
    out: { hops: [], drives: { toy: "train", path: [[-26, -8, -66], [-62, -8, -66]], secs: 4.2 }, eyes: [{ u: 0.3, at: [3.6, 6.4, 6.4], by: true, fov: 58 }, { u: 0.65, at: [7, 9.5, 7.5], by: true, fov: 60 }, { u: 1, at: [13, 19, 14], by: true, fov: 62 }] },
    cover: "sky",
    into: { from: [36, 50, -22], hops: [{ to: [-13, 0.11, 1.6], h: 13, secs: 2.3, pace: "in" }, { to: [-30.5, 0.11, 0.7], h: 3.1, secs: 1.25 }, { to: [-39.2, 0.11, 0.35], h: 0.7, secs: 0.72 }, { to: [-43.6, 0.11, 0.2], h: 0.08, secs: 0.75, pace: "out" }], eyes: [{ u: 0, at: [-27, 66, 47], look: [8, 0, -14], hold: 1, fov: 66 }, { u: 0.24, at: [-31, 43, 27], look: [6, 4, -6], hold: 0.6, fov: 66 }, { u: 0.46, at: [-35, 9, 7.5], fov: 62 }, { u: 0.68, at: [-41.5, 2.6, 1.4], fov: 60 }, { u: 0.86, at: [-47, 2.0, 0.7], fov: 56 }] },
  },
  // out of the net, up through the open roof into the night; down out of the dawn, skipping over a lake
  stadium: {
    out: { hops: [{ to: [0, 0.11, -38], h: 2.2, secs: 0.85 }, { to: [2, 74, 16], h: 6, secs: 1.9, pace: "in" }], eyes: [{ u: 0.3, at: [4.5, 2.2, -28], fov: 62 }, { u: 0.52, at: [6, 3, -22], fov: 66 }, { u: 1, at: [9, 46, 4], fov: 60 }] },
    cover: "sky",
    into: { from: [34, 50, -74], hops: [{ to: [7.5, -4.89, 24], h: 12, secs: 2.5 }, { to: [3, -4.89, 41], h: 1.7, secs: 0.85 }, { to: [1.5, -4.24, 53], h: 1.3, secs: 0.75 }, { to: [1.5, -4.24, 54.6], h: 0.14, secs: 0.4 }], eyes: [{ u: 0, at: [-30, 56, 66], look: [6, -8, -40], hold: 1, fov: 64 }, { u: 0.3, at: [-18, 34, 72], look: [2, 0, -20], hold: 0.75, fov: 64 }, { u: 0.56, at: [-4, 7, 70], look: [3, -4, 20], hold: 0.3, fov: 62 }, { u: 0.8, at: [2.6, -0.9, 63.5], fov: 56 }] },
  },
};
/** Out of the sky on to the first spot of a world nobody has written a way in for. */
export const drop = (b: P3, cam: P3): Way => ({ from: [b[0] + 2, b[1] + 26, b[2] - 9], hops: [{ to: [b[0] + 0.1, b[1] + 0.11, b[2] - 1.2], h: 3, secs: 2, pace: "in" }, { to: [b[0], b[1] + 0.11, b[2]], h: 0.8, secs: 0.8 }], eyes: [{ u: 0, at: [cam[0] + 1, cam[1] + 25, cam[2] + 1] }, { u: 0.6, at: [cam[0] + 0.6, cam[1] + 5, cam[2] + 1.4] }] });
