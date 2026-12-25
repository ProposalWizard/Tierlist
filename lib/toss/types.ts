/**
 * Mind the Window: what a level is. A level is DATA. Adding one is adding an object to a
 * file in lib/toss/levels/ and letting the robot (tools/toss/robot.mts) prove its stars.
 */
import type { V3 } from "./vec";
import type { SurfaceId } from "./surfaces";

/** x, y, z in metres. */
export type P3 = [number, number, number];

/** The placed toys. `id` is the name the star conditions use. */
export type Toy =
  /** Half a whisky barrel: the friendly target. */
  | { kind: "barrel"; id: string; at: P3 }
  /** Wooden pail: the fussy target. */
  | { kind: "bucket"; id: string; at: P3 }
  /** Wheelie bin. `lid`: propped open against what is behind it, or hanging down the back. */
  | { kind: "bin"; id: string; at: P3; yaw: number; lid: "propped" | "back"; colour?: "blue" }
  /** Garden gnome, 60 cm. Falls over. */
  | { kind: "gnome"; id: string; at: P3; yaw: number }
  /** Pop-up goal with a net. */
  | { kind: "goal"; id: string; at: P3; yaw: number; w: number; h: number }
  /** Washing line between two posts. `u` along the line, 0..1. */
  | { kind: "washing"; id: string; from: P3; to: P3; items: { what: "sheet" | "towel" | "shirt" | "pants"; u: number }[] }
  /** Tyre on a rope from a branch. `swing`: side-to-side size in degrees and seconds for one there-and-back. */
  | { kind: "tyre"; id: string; at: P3; rope: number; yaw: number; swing?: { deg: number; secs: number; start?: number } }
  /** Trampoline. */
  | { kind: "trampoline"; id: string; at: P3; r: number }
  /** Robot mower that goes to and fro with a target on its back. */
  | { kind: "mower"; id: string; from: P3; to: P3; secs: number; start?: number };
export type ToyKind = Toy["kind"];

/** One thing a kick has to do. A star needs all of its list, and the ball in the target. */
export type Need =
  /** Touch this toy (or wall, or surface) before it goes in, at least `times` times. */
  | { off: string; times?: number }
  /** Never touch any of these first. "rim" is the target's own edge. */
  | { not: string[] }
  /** At least this many bounces before it goes in (off anything). */
  | { bounces: number }
  /** Straight in: no bounce at all. */
  | { straight: true }
  /** Go through this ring. */
  | { through: string }
  /** Knock this over. */
  | { topple: string }
  /** The bin lid shuts after it. */
  | { shut: string }
  /** Pass this post on one side, seen from the ball. */
  | { round: string; side: "left" | "right" }
  /** Pass under (or over) this washing line. */
  | { under: string }
  | { over: string }
  /** Land in the thing beyond the target (the washing-up bowl behind the window). */
  | { land: string };

export type StarIcon = "in" | "straight" | "clean" | "shed" | "fence" | "washing" | "over" | "under" | "gnome" | "topple" | "lid" | "bounce" | "tyre" | "left" | "right" | "trampoline" | "goal" | "window" | "bowl" | "house" | "untouched";
export interface Star { icon: StarIcon; say: string; need: Need[] }

export interface Level {
  id: string;
  name: string;
  /** Which set it is played in (lib/toss/sets/). */
  set: "garden";
  /** The one camera: where, looking at, and how tall its view is (degrees). */
  cam: { at: P3; look: P3; fov: number };
  /** Where the ball sits (its spot on the ground). */
  ball: P3;
  /** Metres a kick carries at the lightest and the fullest pull. */
  reach: [number, number];
  /** How steeply it goes up at the lightest and the fullest pull, degrees. */
  loft: [number, number];
  /** Is the little spin ball there yet? */
  spin: boolean;
  toys: Toy[];
  /** The toy (or set piece) to get it in. */
  target: string;
  /** Kicks a good player needs. */
  par: number;
  stars: [Star, Star, Star];
}

/** One kick, as the thumb gave it. */
export interface Kick {
  /** 0..1 */
  power: number;
  /** Radians off the way the camera faces, + = right. */
  yaw: number;
  /** Where the boot meets the ball, −1..1: right side +, top +. */
  sx: number;
  sy: number;
}

export type Ev =
  /** The ball touched something. `bounce` = a real knock, not a roll. */
  | { e: "hit"; t: number; toy: string; part: string; surf: SurfaceId; speed: number; at: V3; n: V3; bounce: boolean }
  | { e: "through"; t: number; toy: string }
  | { e: "topple"; t: number; toy: string }
  | { e: "shut"; t: number; toy: string; speed: number }
  /** A toy knocked into something by itself (a gnome landing, a lid on its stop). */
  | { e: "clunk"; t: number; toy: string; surf: SurfaceId; speed: number; at: V3 }
  /** In the target. */
  | { e: "in"; t: number; toy: string }
  /** Landed in the extra thing beyond the target. */
  | { e: "land"; t: number; toy: string }
  /** Gone over a fence or into next door's. */
  | { e: "gone"; t: number };
