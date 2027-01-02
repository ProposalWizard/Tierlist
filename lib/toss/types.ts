/**
 * Mind the Window: what a level is. A level is DATA. Adding one is adding an object to a
 * file in lib/toss/levels/ and letting the robot (tools/toss/robot.mts) prove its stars.
 */
import type { V3 } from "./vec";
import type { SurfaceId } from "./surfaces";

/** x, y, z in metres. */
export type P3 = [number, number, number];

/**
 * The placed toys: one entry a kind, saying what a level has to give. The `id` a level adds is the
 * name the star conditions use. These are the shared ones; a world's own toy adds itself from its
 * own file, so two people never edit the same list:
 *   declare module "../types" { interface ToyKinds { bus: { at: P3 } } }
 */
export interface ToyKinds {
  /** Half a whisky barrel: the friendly target. */
  barrel: { at: P3 };
  /** Wooden pail: the fussy target. */
  bucket: { at: P3 };
  /** Wheelie bin. `lid`: propped open against what is behind it, or hanging down the back. */
  bin: { at: P3; yaw: number; lid: "propped" | "back"; colour?: "blue" };
  /** Garden gnome, 60 cm. Falls over. */
  gnome: { at: P3; yaw: number };
  /** Pop-up goal with a net. */
  goal: { at: P3; yaw: number; w: number; h: number };
  /** Washing line between two posts. `u` along the line, 0..1. */
  washing: { from: P3; to: P3; items: { what: "sheet" | "towel" | "shirt" | "pants"; u: number }[] };
  /** Tyre on a rope from a branch. `swing`: side-to-side size in degrees and seconds for one there-and-back. */
  tyre: { at: P3; rope: number; yaw: number; swing?: { deg: number; secs: number; start?: number } };
  /** Trampoline. */
  trampoline: { at: P3; r: number };
  /** Robot mower that goes to and fro with a target on its back. */
  mower: { from: P3; to: P3; secs: number; start?: number };
}
export type ToyKind = keyof ToyKinds;
export type ToyOf<K extends ToyKind> = { kind: K; id: string } & ToyKinds[K];
export type Toy = { [K in ToyKind]: ToyOf<K> }[ToyKind];

/** The worlds in order, and the secret one. */
export type SetId = "garden" | "street" | "playground" | "rooftops" | "stadium" | "dam" | "moon" | "hall";

/** One thing a kick has to do. A star needs all of its list, and the ball in the target. */
export type Need =
  /** Touch this toy (or wall, or surface) before it goes in, at least `times` times. */
  | { off: string; times?: number }
  /** Fly through the gold star hanging here (`r`: how near the ball's middle has to come). Put there by tools/toss/hang.mts, see lib/toss/hang.ts. */
  | { star: P3; r: number }
  /** Never touch any of these first. "rim" is the target's own edge. */
  | { not: string[] }
  /** At least this many bounces before it goes in (off anything). */
  | { bounces: number }
  /** No more than this many bounces before it goes in. */
  | { most: number }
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
  /** Something answered (see the toy): `{ does: "car", what: "alarm" }`. */
  | { does: string; what: string }
  /** Pass under (or over) this washing line. */
  | { under: string }
  | { over: string }
  /** Land in the thing beyond the target (the washing-up bowl behind the window). */
  | { land: string }
  /** Be done this many seconds after the first touch, all kicks together (a clock level: see Level.clock). */
  | { clock: number };

/** Which little drawing: the shared ones are in components/toss/icons.tsx, a world's own in its art file. */
export type StarIcon = string;
export interface Star { icon: StarIcon; say: string; need: Need[]; /** which kick of a longer level it is won on (0 = the first); the last one unless told */ at?: number }

export interface Cam { at: P3; look: P3; fov: number }
/** One kick's worth of a level: where you stand, where the ball is, and what to get it in. */
export interface Leg {
  /** The camera: where, looking at, and how tall its view is (degrees). */
  cam: Cam;
  /** Where the ball sits (its spot on the ground). */
  ball: P3;
  /** The ball rides on this toy until it is kicked, and the camera with it. `cam` and `ball` say where they are when the clock starts. */
  on?: string;
  /** Metres a kick carries at the lightest and the fullest pull. */
  reach: [number, number];
  /** How steeply it goes up at the lightest and the fullest pull, degrees. */
  loft: [number, number];
  /** The toy (or set piece) to get it in. */
  target: string;
  /** Where to aim when the target itself is round a corner: the way out of the room it is in. The line is drawn here too. */
  aim?: P3;
  /** The ball may have stopped anywhere: the camera stands behind it and the reach follows from how far it is (see legs.ts). */
  free?: true | [number, number]; // the two numbers: how far the lightest and the fullest pull carry, as shares of the way there
  /** For a long run: places the camera moves through as the ball goes by them. Without it the camera only leans. */
  ride?: Ride[];
  /** For the big ones: the camera flies right behind the ball like a drone, `back` and `up` from it, and hangs still when the ball is `stop` from the way in. */
  chase?: { back: number; up: number; stop: number; fov: number };
}
/** The ball has got to about `by`: the camera is at `at` by then. It looks at the ball, or (`hold` 0..1) that much at `look`. */
export interface Ride { by: P3; at: P3; look?: P3; hold?: number; fov?: number }
/** The next kick of a longer level. The camera flies there with the ball; a miss starts again from here. */
export interface NextLeg extends Leg {
  /** Toys only this kick has, or that stand differently now (same id = instead of the old one). */
  toys?: Toy[]; mood?: Mood;
  /** How long the camera takes to get here, and places it passes on the way. */
  secs?: number; via?: P3[];
}

/** What it is like out there. A world reads what it understands. All 0..1. */
export interface Mood { rain?: number; night?: number; wind?: number; /** how full the stands are */ crowd?: number; /** street lamps, if they do not simply follow the night */ lamps?: number }

export interface Level extends Leg {
  /** The last one of its world: the huge one. It stays locked until there are enough stars from the rest of the world (World.lock), and landing it flies you on. */
  finale?: true;
  /** Not a level at all: a place on the way (portal.ts). */
  place?: "gate" | "hall";
  /** Still being built: not in the game yet (see worlds.ts). */
  held?: boolean;
  id: string;
  name: string;
  /** Which world it is played in (lib/toss/sets/). */
  set: SetId;
  /** The ball curls back towards the middle, more the wider you aim. The dots show it. */
  bend?: number;
  /** There is another kick after this one (legs.ts): the ball rolls on until it really stops. */
  rolls?: boolean;
  /** Seconds a kick may go on for (11 unless told): long rolls need longer. */
  lasts?: number;
  /** How far the ball may go before it is lost, when that is not simply the world's own edge: a kick over the fence, or a side road nobody could score from. */
  area?: Partial<Record<"x0" | "x1" | "z0" | "z1", number>>;
  toys: Toy[];
  /** Kicks a good player needs. */
  par: number;
  stars: [Star, Star, Star];
  /** What the second and third star asked for in words before they hung in the air: the trick of this level, which is where they are hung. */
  trick?: [Star, Star, Star];
  /** Beat the clock: it is done within the first number of seconds for two stars, the second for three. It runs from the first touch, misses and all, but never while the ball is only rolling to its next spot. */
  clock?: [number, number];
  /** A rival plays the same course beside you, and the clock is theirs (lib/toss/race.ts). Their run must be made with tools/toss/race.mts. */
  race?: true;
  /** Not a kick but a run: you dribble home against the boy next door (lib/toss/dash/). Everything about it is its own; only the world, the ball and the stars are shared. */
  dash?: true;
  /** Once in a while the way you are facing is wrong: this is what you see first, and a swipe across turns you round to the real way. */
  turn?: { cam: Cam };
  /** The second, third and fourth kick, if there are any. */
  then?: NextLeg[];
  mood?: Mood;
  /** The first time you come here the camera starts from this view, to show you where you are, and flies in. */
  opens?: { cam: Cam; via?: P3[]; secs: number };
  /** Something big happens when it goes in: the camera pulls back to this view to see it before the stars come. */
  reveals?: { cam: Cam; secs: number };
  leaves?: { path: P3[]; secs: number; /** the ball stays in this toy, and the toy goes along the path */ on: string };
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
  /** Something in the world answered: an alarm, a light coming on, a gate swinging open. */
  | { e: "does"; t: number; toy: string; what: string; at: V3 }
  /** Gone over a fence or into next door's. */
  | { e: "gone"; t: number };
