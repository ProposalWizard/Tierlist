/**
 * lib/gaffers/cards.ts — every sticker in Gaffers (Leo, 24 Dec 2026).
 *
 * Gaffers is Knowitball's own real-time football card battler: two managers,
 * one live ball, a rooftop cage. Names, looks and rules are ours; nothing is
 * taken from another game. All numbers live here (the engine is sim.ts).
 *
 * Units: metres and seconds. The cage is 16 wide, 30 long. Health is
 * "stamina": at nought a player is spent and jogs off.
 */
export type Rarity = "common" | "rare" | "epic" | "icon";
export type Role = "attack" | "defend" | "poach" | "ranged" | "support" | "decoy" | "static";
export type CardId =
  | "whippet" | "engine" | "hatchet" | "bigunit" | "nippers" | "metronome" | "screamer" | "poacher"
  | "magician" | "skipper" | "physio" | "twins" | "invader" | "dummies" | "ballmachine"
  | "hoof" | "booking" | "flare" | "crunch" | "roar" | "bottles";

export interface PlayerStats {
  kind: "player";
  role: Role;
  count: number;
  hp: number;
  /** Stamina taken off per tackle or thrown ball. */
  dmg: number;
  /** Seconds between hits. */
  rate: number;
  speed: number;
  radius: number;
  /** How far away he can hit from (beyond both bodies). */
  reach: number;
  /** Tackles he can ride before losing the ball. */
  control: number;
  shot: number;
  shotRange: number;
  /** 0..1: how readily and accurately he passes. */
  pass: number;
  /** Seconds of life for things that are not players. */
  life?: number;
  /** Extras the engine knows by name. */
  dodge?: number;
  aura?: "drive" | "heal";
  auraR?: number;
  splash?: number;
}
export interface TacticStats {
  kind: "tactic";
  effect: "hoof" | "booking" | "flare" | "crunch" | "roar" | "bottles";
  radius: number;
  amount: number;
  secs: number;
}
export interface Card {
  id: CardId;
  no: number;
  name: string;
  cost: number;
  rarity: Rarity;
  /** Division where it starts turning up in packs. */
  unlock: number;
  /** One line, plain words. */
  line: string;
  stats: PlayerStats | TacticStats;
}

const P = (s: Omit<PlayerStats, "kind">): PlayerStats => ({ kind: "player", ...s });
const T = (s: Omit<TacticStats, "kind">): TacticStats => ({ kind: "tactic", ...s });

export const CARDS: Record<CardId, Card> = {
  whippet: { id: "whippet", no: 7, name: "The Whippet", cost: 2, rarity: "common", unlock: 0,
    line: "Rapid down the wing. One good tackle and he's gone.",
    stats: P({ role: "attack", count: 1, hp: 380, dmg: 55, rate: 0.9, speed: 4.6, radius: 0.42, reach: 0.35, control: 2, shot: 165, shotRange: 6, pass: 0.35 }) },
  engine: { id: "engine", no: 8, name: "The Engine", cost: 3, rarity: "common", unlock: 0,
    line: "Box to box, all day. Good at everything.",
    stats: P({ role: "attack", count: 1, hp: 760, dmg: 95, rate: 1, speed: 3.4, radius: 0.48, reach: 0.4, control: 3, shot: 205, shotRange: 7, pass: 0.5 }) },
  hatchet: { id: "hatchet", no: 5, name: "The Hatchet", cost: 3, rarity: "common", unlock: 0,
    line: "Stays back and wins the ball. Hard.",
    stats: P({ role: "defend", count: 1, hp: 860, dmg: 118, rate: 1.25, speed: 3, radius: 0.54, reach: 0.55, control: 3, shot: 110, shotRange: 5, pass: 0.6 }) },
  bigunit: { id: "bigunit", no: 9, name: "The Big Unit", cost: 5, rarity: "rare", unlock: 0,
    line: "Slow, huge, very hard to shift. Shots that rattle keepers.",
    stats: P({ role: "attack", count: 1, hp: 2500, dmg: 190, rate: 1.5, speed: 2.35, radius: 0.72, reach: 0.5, control: 7, shot: 330, shotRange: 6.5, pass: 0.15 }) },
  nippers: { id: "nippers", no: 14, name: "The Nippers", cost: 3, rarity: "common", unlock: 0,
    line: "Three academy kids. They swarm whoever has the ball.",
    stats: P({ role: "attack", count: 3, hp: 175, dmg: 44, rate: 0.8, speed: 4, radius: 0.32, reach: 0.3, control: 1, shot: 85, shotRange: 5, pass: 0.4 }) },
  metronome: { id: "metronome", no: 10, name: "The Metronome", cost: 3, rarity: "rare", unlock: 0,
    line: "Finds a team-mate from anywhere. Pings balls at the rest.",
    stats: P({ role: "ranged", count: 1, hp: 520, dmg: 95, rate: 1.25, speed: 2.8, radius: 0.46, reach: 5, control: 3, shot: 230, shotRange: 8, pass: 1 }) },
  screamer: { id: "screamer", no: 11, name: "The Screamer", cost: 4, rarity: "epic", unlock: 1,
    line: "Shoots from miles out. Every time.",
    stats: P({ role: "attack", count: 1, hp: 620, dmg: 85, rate: 1.1, speed: 3.1, radius: 0.46, reach: 0.4, control: 2, shot: 285, shotRange: 13, pass: 0.05 }) },
  poacher: { id: "poacher", no: 19, name: "The Poacher", cost: 3, rarity: "rare", unlock: 1,
    line: "Hangs round the box. Rebounds count double.",
    stats: P({ role: "poach", count: 1, hp: 480, dmg: 65, rate: 1, speed: 3.7, radius: 0.44, reach: 0.35, control: 1, shot: 215, shotRange: 6, pass: 0.05 }) },
  magician: { id: "magician", no: 21, name: "The Magician", cost: 4, rarity: "epic", unlock: 2,
    line: "Nutmegs the first two tacklers and leaves them sat down.",
    stats: P({ role: "attack", count: 1, hp: 600, dmg: 78, rate: 1, speed: 3.7, radius: 0.44, reach: 0.4, control: 3, shot: 245, shotRange: 7, pass: 0.25, dodge: 2 }) },
  skipper: { id: "skipper", no: 4, name: "The Skipper", cost: 4, rarity: "epic", unlock: 2,
    line: "Everyone near him runs faster and hits harder.",
    stats: P({ role: "defend", count: 1, hp: 980, dmg: 120, rate: 1.1, speed: 3, radius: 0.52, reach: 0.5, control: 4, shot: 180, shotRange: 6.5, pass: 0.75, aura: "drive", auraR: 3.8 }) },
  physio: { id: "physio", no: 0, name: "The Physio", cost: 3, rarity: "rare", unlock: 1,
    line: "Runs on with the magic sponge. Tops up tired legs nearby.",
    stats: P({ role: "support", count: 1, hp: 520, dmg: 0, rate: 1, speed: 3.5, radius: 0.44, reach: 0, control: 1, shot: 60, shotRange: 4, pass: 1, aura: "heal", auraR: 3.2 }) },
  twins: { id: "twins", no: 2, name: "The Twins", cost: 4, rarity: "rare", unlock: 1,
    line: "Two full-backs, one on each side. Up and down all game.",
    stats: P({ role: "attack", count: 2, hp: 540, dmg: 78, rate: 1, speed: 3.7, radius: 0.46, reach: 0.4, control: 2, shot: 140, shotRange: 6, pass: 0.8 }) },
  invader: { id: "invader", no: 99, name: "Pitch Invader", cost: 2, rarity: "epic", unlock: 3,
    line: "Legs it round the pitch. Everybody chases him.",
    stats: P({ role: "decoy", count: 1, hp: 900, dmg: 0, rate: 1, speed: 4.4, radius: 0.42, reach: 0, control: 0, shot: 0, shotRange: 0, pass: 0, life: 11 }) },
  dummies: { id: "dummies", no: 0, name: "The Wall", cost: 2, rarity: "common", unlock: 0,
    line: "Three training dummies. Shots and runners bounce off.",
    stats: P({ role: "static", count: 3, hp: 680, dmg: 0, rate: 1, speed: 0, radius: 0.55, reach: 0, control: 0, shot: 0, shotRange: 0, pass: 0, life: 24 }) },
  ballmachine: { id: "ballmachine", no: 0, name: "Ball Machine", cost: 4, rarity: "rare", unlock: 2,
    line: "Fires training balls at anyone in range.",
    stats: P({ role: "static", count: 1, hp: 820, dmg: 88, rate: 0.85, speed: 0, radius: 0.62, reach: 6.2, control: 0, shot: 0, shotRange: 0, pass: 0, life: 26 }) },
  hoof: { id: "hoof", no: 0, name: "Hoof It!", cost: 1, rarity: "common", unlock: 0,
    line: "Boots a loose ball, or yours, to where you point.",
    stats: T({ effect: "hoof", radius: 1.2, amount: 0, secs: 0 }) },
  booking: { id: "booking", no: 0, name: "Yellow Card", cost: 2, rarity: "rare", unlock: 1,
    line: "One rival has to stand and argue. He drops the ball too.",
    stats: T({ effect: "booking", radius: 2, amount: 0, secs: 4.5 }) },
  flare: { id: "flare", no: 0, name: "Smoke Bomb", cost: 3, rarity: "rare", unlock: 1,
    line: "Rivals inside the smoke slow right down and tire.",
    stats: T({ effect: "flare", radius: 3, amount: 65, secs: 5 }) },
  crunch: { id: "crunch", no: 0, name: "Two-Footer", cost: 4, rarity: "epic", unlock: 2,
    line: "A flying tackle on everyone in the circle. Ball goes loose.",
    stats: T({ effect: "crunch", radius: 2.3, amount: 430, secs: 0 }) },
  roar: { id: "roar", no: 0, name: "Crowd Roar", cost: 3, rarity: "epic", unlock: 3,
    line: "Your players in the circle go up a gear.",
    stats: T({ effect: "roar", radius: 3.6, amount: 0.4, secs: 7 }) },
  bottles: { id: "bottles", no: 0, name: "Water Bottles", cost: 2, rarity: "common", unlock: 0,
    line: "Fresh legs for your players in the circle.",
    stats: T({ effect: "bottles", radius: 3, amount: 330, secs: 0 }) },
};

export const CARD_IDS = Object.keys(CARDS) as CardId[];
export const DECK_SIZE = 8;
export const STARTER_DECK: CardId[] = ["whippet", "engine", "hatchet", "bigunit", "nippers", "metronome", "hoof", "bottles"];
export const RARITY_ORDER: Rarity[] = ["common", "rare", "epic", "icon"];

/** Each level is worth this much stamina, tackle and shot. */
export const LEVEL_STEP = 0.07;
export const levelMult = (level: number) => 1 + LEVEL_STEP * (level - 1);
export const deckCost = (d: readonly CardId[]) => Math.round((d.reduce((s, c) => s + CARDS[c].cost, 0) / Math.max(1, d.length)) * 10) / 10;
