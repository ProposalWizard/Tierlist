/**
 * THE CLUB BUILDER: the line between the game and its picture.
 *
 * The game (rules, timers, money, saving, menus, fingers) owns the numbers.
 * The picture (components/club/view) owns everything you see. They only talk
 * through this file: plain data in, squares and building ids out. The picture
 * never changes the game, and the game never touches three.js.
 *
 * The map is LAND by LAND squares. x runs left to right on the plan, y runs
 * top to bottom; the camera looks down from the south corner, so on screen x
 * goes down-right and y goes down-left. A building sits on squares
 * x to x+w-1 and y to y+h-1.
 */
export const LAND = 64;
/** One square in the 3D world's units. */
export const SQUARE = 2;

/** Section 4 of docs/new-games-2026-12/full-club-builder.md, plus what lies about on the land. */
export type Building =
  | "stadium"
  | "turnstiles" | "pies" | "shop" | "tickets"
  | "scout" | "academy" | "vault"
  | "training" | "changing" | "tactics" | "physio" | "gate"
  | "cannon" | "sprinkler" | "floodlight" | "keeper" | "stopper" | "drum" | "wall"
  | "hut"
  | "statue" | "flag" | "mural" | "road";
/** Things you clear away. */
export type Clutter = "tree" | "bush" | "skip" | "scrap" | "allotment" | "rocks";
export type Player = "sunday" | "winger" | "centrehalf" | "nine" | "freekick" | "playmaker" | "keeper" | "captain";
export type Kind = Building | Clutter;

/** The squares each one covers. The game should place with these: the models are made to them. */
export const FOOT: Record<Kind, readonly [w: number, h: number]> = {
  stadium: [12, 12],
  turnstiles: [3, 3], pies: [3, 3], shop: [4, 4], tickets: [3, 3],
  scout: [3, 3], academy: [5, 5], vault: [3, 3],
  training: [5, 5], changing: [4, 4], tactics: [3, 3], physio: [3, 3], gate: [4, 3],
  cannon: [2, 2], sprinkler: [2, 2], floodlight: [2, 2], keeper: [3, 2], stopper: [2, 2], drum: [2, 2], wall: [1, 1],
  hut: [2, 2],
  statue: [2, 2], flag: [1, 1], mural: [3, 1], road: [1, 1],
  tree: [2, 2], bush: [1, 1], skip: [2, 2], scrap: [2, 2], allotment: [4, 3], rocks: [2, 2],
};

export interface Thing {
  id: string;
  kind: Kind;
  /** 1 and up. 0 = the first build has not finished: only the site is there. */
  level: number;
  x: number; y: number; w: number; h: number;
  /** builders are on it: scaffolding, and a crane on big ones. `busy` 0 to 1 = how far along. Leave out when idle. */
  busy?: number;
  /** 0 to 1 = how full it is of things to collect: a pile grows outside. The bubble over it is the game's (use top()). */
  ready?: number;
  /** a tree or skip being cleared: a builder works on it */
  clearing?: boolean;
}

export interface ClubState {
  things: Thing[];
  /** open land: squares x0 <= x < x1, y0 <= y < y1. Everything else is behind the fence. */
  open: { x0: number; y0: number; x1: number; y1: number };
  /** your colours: shirt, second colour */
  kit: [string, string];
  /** how many fans are walking about, 0 to 1. Default 0.5 */
  crowd?: number;
  /** your men by kind, so they can train and jog about */
  players?: Partial<Record<Player, number>>;
  /** where the club stands: grass, trees and what is beyond the fence. Default "summer". "dry" is the same as "desert" */
  land?: "summer" | "spring" | "autumn" | "dry" | "desert" | "winter" | "coast" | "town" | "forest" | "docks" | "city";
  /** builders you have; the free ones stand by the hut */
  builders?: number;
}

/** What is under a finger. x and y are squares and can be off the map; id is the building you see there, roof included. */
export interface Hit { x: number; y: number; fx: number; fy: number; id: string | null }
export interface CameraPose { /** the square in the middle of the screen */ x: number; y: number; /** 1 = one man with a pie, 0 = most of a small club. Below 0 it goes on out until all your land is in the picture */ zoom: number }
/** The most men and footballs an attack can show at once. Any more are left out. */
export const RAID_MOST = { men: 150, balls: 100 } as const;
/** An attack at one moment. Squares with fractions, as in project(); `up` is in world units. */
export interface RaidPicture {
  /** up to RAID_MOST.men. face: radians, 0 = +x, turning towards +y. off = beaten: trudges away bent over, or sits down where he is if he stops moving. hp 0 to 1: a small bar only when under 1 */
  men: { id: number; kind: Player; x: number; y: number; face: number; act: "run" | "kick" | "off" | "cheer"; hp: number }[];
  /** the attackers' colours */
  kit: [string, string];
  /** building id to how much is left, 0 to 1. Under 1: a bar over it. 0: beaten. The first time it is 0 the roof gives way, coins fly, shutters slam and a CLOSED board drops (about a second); it stays so until raid(null). A wall piece at 0 falls in a small heap with dust, and its joins go. Floodlights are lit during an attack until they are at 0 */
  hurt: Record<string, number>;
  /** footballs in the air, both sides */
  balls: { x: number; y: number; up: number }[];
  /** ids of the sprinklers spraying now */
  soak: string[];
  /** ids of the keepers who threw a ball in this moment: his arm swings and he leaps. Send it once a throw */
  throws?: string[];
  /** where men may not be sent on: x0, y0, x1, y1 */
  edge?: [number, number, number, number];
}
export type Quality = "low" | "mid" | "high";

export interface ClubView {
  /** Resolves when the first picture can be drawn. */
  ready: Promise<void>;
  /** The whole truth, whenever it changes. Cheap to call: only what differs is rebuilt. */
  setState(s: ClubState): void;
  /** Screen points are CSS pixels from the canvas's top left. */
  pick(px: number, py: number): Hit;
  /** Where a square (or a building's roof, up = height above ground in world units) is on screen. */
  project(x: number, y: number, up?: number): { x: number; y: number };
  /** How high the top of a building is, for bubbles and bars: project(cx, cy, top(id)). */
  top(id: string): number;
  /** A picture of it on its own for the build menu, as an image address. */
  picture(kind: Kind, level: number, kit?: [string, string]): Promise<string>;
  /** The building lifts and glows. null = nothing chosen. */
  select(id: string | null): void;
  /** Draw a building where it might go, green or red squares under it. `of` = the one being moved (hidden meanwhile). null = stop. */
  ghost(g: { kind: Kind; level: number; x: number; y: number; ok: boolean; /** the squares in the way, red; the rest green */ bad?: [number, number][]; of?: string } | null): void;
  camera: {
    get(): CameraPose;
    /** ms = glide there; 0 or left out = at once */
    set(p: Partial<CameraPose>, ms?: number): void;
    /** A finger moved this many CSS pixels: the ground stays under it. */
    pan(dx: number, dy: number): void;
    /** Pinch or wheel: k > 1 is closer, held at this screen point. */
    zoomBy(k: number, px: number, py: number): void;
    /** Let go: carry on a little, then settle inside the land. Pixels a second. */
    fling(vx: number, vy: number): void;
  };
  /** Coins or stars burst from it and fly to a screen point (the counter). */
  collect(id: string, what: "cash" | "talent" | "player", to?: { x: number; y: number }): void;
  /** Dust, a bounce and confetti: a building has gone up or up a level. */
  celebrate(id: string): void;
  /** The open land has just grown: confetti all over it, and the mat rolls out to its new edge. Call it before setState. */
  grew(): void;
  /** Every frame of an attack; null = back to your own club. Your own people are out of the picture meanwhile. */
  raid(r: RaidPicture | null): void;
  /** A football thumped this building: a small shake and a puff of dust. */
  hit(id: string): void;
  /** 0 = late afternoon, 1 = night. Glides there. Default 0. */
  setDusk(v: number): void;
  setQuality(q: Quality | "auto"): void;
  resize(): void;
  /** Behind a full-screen menu: step() then does nothing. */
  pause(v: boolean): void;
  /** The view has no clock of its own: the game calls this once a frame, in seconds, and it moves and draws. */
  step(dt: number): void;
  stats(): { draws: number; triangles: number; fps: number; quality: Quality };
  dispose(): void;
}
/** components/club/view/index.ts exports `createClubView` with this shape. */
export type CreateClubView = (canvas: HTMLCanvasElement, o?: { quality?: Quality | "auto"; /** always so now; kept so that callers that say it still read right */ manual?: boolean }) => ClubView;
