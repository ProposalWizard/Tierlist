/**
 * THE HIDDEN COLLECTIBLES. (Harry, 30 Dec 2026: "if they hit it it should open up for collectible, think donkey kong
 * country"; then "don't just do red buttons, make every single one random and fitting of the scenario, I also don't
 * want them all to be really easy to find, like a fake robot pigeon".)
 *
 * One line a collectible: which level it hides in, what it is dressed up as, where that stands and which way it faces
 * (degrees, 0 = +z). Never two the same. Always somewhere the ball can really reach, never on the way to the target.
 * `npx tsx tools/toss/spots.mts <level>` lists places on walls; `npx tsx tools/toss/secrets.mts` checks every one.
 * How each disguise looks and opens: components/toss/scene/secret.ts. What comes out stands for one of
 * Knowitball's games, and on the site it links there ("they should refer to other games as well"). `id` is what an
 * account would remember, so that later one found here can be worth something in its own game: never rename one.
 */
import { NAME as RAIDERS } from "@/components/royale/name";
import type { SurfaceId } from "./surfaces";
import type { Level, P3, SetId } from "./types";

declare module "./types" {
  interface ToyKinds {
    /** Something that is not what it looks like. Hit it and it opens: see lib/toss/secrets.ts. */
    secret: { at: P3; yaw: number; as: Disguise; shape: Shape };
  }
}
/** One a Knowitball game: how each looks is in components/toss/scene/prizes.ts. */
export type Shape = "glove" | "tiers" | "grid" | "board" | "card" | "stadium" | "ball" | "window" | "ten" | "blind" | "loud" | "shirt";
export type Disguise = "rock" | "birdbox" | "clock" | "pigeon" | "brick" | "alarm" | "vent" | "gnome" | "boots" | "sprinkler" | "beaver" | "nest";
/** What the ball meets: half sizes and middle of a box, and what it sounds like. `up`: it opens upwards (else out from the wall). `tall`: how big the collectible comes out. */
export const HIDE: Record<Disguise, { h: P3; c: P3; surf: SurfaceId; up?: boolean; tall: number }> = {
  rock: { h: [0.16, 0.09, 0.13], c: [0, 0.09, 0], surf: "plastic", up: true, tall: 0.32 },
  birdbox: { h: [0.12, 0.17, 0.09], c: [0, 0, 0.09], surf: "wood", tall: 0.3 },
  clock: { h: [0.25, 0.25, 0.035], c: [0, 0, 0.035], surf: "wood", tall: 0.42 },
  pigeon: { h: [0.07, 0.11, 0.11], c: [0, 0.11, 0], surf: "steel", up: true, tall: 0.36 },
  brick: { h: [0.14, 0.135, 0.012], c: [0, 0, 0.012], surf: "brick", tall: 0.34 },
  alarm: { h: [0.2, 0.15, 0.05], c: [0, 0, 0.05], surf: "plastic", tall: 0.44 },
  vent: { h: [0.3, 0.24, 0.025], c: [0, 0, 0.025], surf: "steel", tall: 0.5 },
  boots: { h: [0.19, 0.17, 0.2], c: [0, 0.17, 0], surf: "cloth", up: true, tall: 0.5 },
  sprinkler: { h: [0.17, 0.12, 0.17], c: [0, 0.12, 0], surf: "plastic", up: true, tall: 0.5 },
  beaver: { h: [0.3, 0.42, 0.34], c: [0, 0.5, 0], surf: "fence", up: true, tall: 1.0 },
  nest: { h: [0.95, 0.42, 0.95], c: [0, 0.42, 0], surf: "bark", up: true, tall: 1.9 },
  gnome: { h: [0.12, 0.24, 0.12], c: [0, 0.24, 0], surf: "clay", up: true, tall: 0.44 },
};
export interface Secret { id: Shape; name: string; as: Disguise; /** the game it comes from, and where that is on the site */ game: string; href: string; world: SetId; level: string; at: P3; yaw: number }
export const SECRETS: Secret[] = [
  { id: "glove", name: "The Unsaveable Glove", as: "rock", game: "Unsaveable", href: "/unsaveable", world: "garden", level: "g04", at: [1.0, 0, -4.9], yaw: 20 },
  { id: "tiers", name: "The Tier Tower", as: "birdbox", game: "Tierlists", href: "/", world: "garden", level: "g11", at: [0.1, 0.72, -6.17], yaw: 0 },
  { id: "board", name: "The Tactics Board", as: "pigeon", game: "Read the Game", href: "/read-the-game", world: "playground", level: "p01", at: [-2.25, 0, -2.05], yaw: 30 },
  { id: "grid", name: "Noughts and Crosses", as: "clock", game: "Tic Tac Toe", href: "/tic-tac-toe", world: "playground", level: "p10", at: [-0.1, 1.55, -5], yaw: 0 },
  { id: "card", name: "The First Pick", as: "brick", game: "Draft", href: "/draft", world: "street", level: "s04", at: [-5, 0.75, -2.5], yaw: 90 },
  { id: "stadium", name: "The Little Stadium", as: "alarm", game: `Knowitball ${RAIDERS}`, href: "/stadium-royale", world: "street", level: "s09", at: [-5, 2.78, -10], yaw: 90 },
  { id: "ball", name: "The Golden Ball", as: "gnome", game: "Road to the Golden Ball", href: "/road-to-the-golden-ball", world: "rooftops", level: "r02", at: [4.05, -1.2, -11.1], yaw: -14 },
  { id: "window", name: "The Golden Window", as: "vent", game: "Mind the Window", href: "", world: "rooftops", level: "r06", at: [4.2, -0.1, -12], yaw: 0 },
  { id: "ten", name: "Ten Out of Ten", as: "boots", game: "Ten-A-Ball", href: "/tenable", world: "stadium", level: "t01", at: [-32.6, 0, -2.1], yaw: -62 },
  { id: "blind", name: "The Blindfold Podium", as: "sprinkler", game: "Blind Rankings", href: "/blind-rankings", world: "stadium", level: "t06", at: [-2.0, 0, 0.2], yaw: 0 },
  { id: "loud", name: "The Golden Megaphone", as: "beaver", game: "Fans FC", href: "/fans-fc", world: "dam", level: "d01", at: [6.6, -4.9, 36], yaw: 12 },
  { id: "shirt", name: "The Number Ten", as: "nest", game: "Pro Career", href: "/pro-career", world: "dam", level: "d03", at: [39.9, -28, -45.6], yaw: 60 },
];
/** A level with what is hidden in it. */
export const hide = (l: Level): Level => { const mine = SECRETS.filter((s) => s.level === l.id); return mine.length ? { ...l, toys: [...l.toys, ...mine.map((s) => ({ kind: "secret" as const, id: `secret-${s.id}`, at: s.at, yaw: s.yaw, as: s.as, shape: s.id }))] } : l; };
export const secretOf = (toy: string) => SECRETS.find((s) => `secret-${s.id}` === toy) ?? null;
/** How long the opening is worth watching, seconds after it is hit. */
export const SHOW = 2.7;
