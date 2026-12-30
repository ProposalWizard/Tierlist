/**
 * WHAT EACH THING IN THE SHOP IS FOR, besides fame.
 *
 * Harry, 28 Nov 2026: one of each thing, "just DIFFERENT items that cost more or less". So the page under an item no
 * longer lists five levels; it says what you get: one line of what the thing does, its fame, how long it lasts, and
 * for a home how much better you rest.
 *
 * Only what the game really does with it goes here (18 Oct 2026: never a label that promises something the game does
 * not do). Where each one shows: worn things in lib/star/wearables.ts, rooms in lib/star/home3d/rooms.ts, cars in the
 * garden and on the drive, rest in lib/star/energy.ts (homeRest), sponsors in lib/star/sponsorDeals.ts. A thing won
 * on the Star Pass says the same line as the one the shop sells.
 */
import type { OwnedItem } from "./types";
import { homeRest, homeRestOf, jetRestOf } from "./energy";
import { isWornOut, itemLifeSeasons } from "./fame";
import { levelName } from "./lifestyleLevels";
import { baseIdOf } from "./shopDefaults";

const WHAT_IT_DOES: Record<string, string> = {
  // Drip: on you, everywhere but the pitch
  cap: "You wear it off the pitch. Clothing brands call.",
  shades: "You wear them off the pitch. Clothing brands call.",
  silver: "You wear it off the pitch. Clothing brands call.",
  suit: "An outfit in your wardrobe. Clothing brands call.",
  gold: "You wear it off the pitch. Clothing brands call.",
  diamond: "You wear it off the pitch. Clothing brands call.",
  rolex: "You wear it off the pitch. Clothing brands call.",
  // Gadgets: on you, or on show at home
  phone: "Messages, social media and the App Store.",
  headphones: "You wear them round your neck, off the pitch.",
  smartwatch: "You wear it off the pitch.",
  music: "They stand by the TV at home.",
  console: "It sits under the TV at home. Game brands call.",
  tablet: "It lies on your coffee table, tactics open.",
  tv: "A much bigger screen at home.",
  "gaming-pc": "It glows next to the TV. Game brands call.",
  // Cars: outside your home; a watch brand wants a player with one
  bike: "Parked in your garage once you have a house.",
  "car-2": "Parked at your home. With a car, watch brands call.",
  "car-1": "Parked at your home. With a car, watch brands call.",
  suv: "Parked at your home. You are seen in your best car.",
  classic: "Parked at your home. You are seen in your best car.",
  "car-3": "Parked at your home. You are seen in your best car.",
  "car-4": "Parked at your home. You are seen in your best car.",
  art: "It hangs on your wall at home.",
  // Homes: you live there
  "flat-1": "Your own place. With a home, jewellery brands call.",
  "flat-2": "You live here, with a small garden of your own.",
  penthouse: "You live here, with a roof terrace over the city.",
  "house-1": "You live here: a kitchen, a trophy room and a garage.",
  villa: "You live here, with a pool, a gym and a games room.",
  "house-2": "You live here: a pool, a gym, a games room and a big garden.",
  estate: "You live here: everything, and a cinema.",
  island: "You live here: everything, and nobody else.",
  stable: "Room for racehorses of your own. It stands in your garden.",
  jet: "It flies you home sooner, so you rest more.",
  // Won on the Star Pass, never sold (lib/star/passThings.ts)
  "steel-watch": "You wear it off the pitch.",
  aviators: "You wear them off the pitch.",
  "iced-chain": "You wear it off the pitch.",
  "night-suit": "You wear it on Golden Ball night. It is in your wardrobe at home.",
  "trophy-wall": "Your trophies at home stand behind glass and gold.",
  "hof-plaque": "It hangs above your trophies at home.",
  "golden-set": "It stands with your trophies at home.",
};

/** The home you live in: the best one you own (rooms and rest both go by it). */
const isHome = (o: OwnedItem) => homeRestOf(o) > 0 && baseIdOf(o) !== "stable";
const liveIn = (owned: readonly OwnedItem[]): OwnedItem | undefined =>
  owned.filter((o) => isHome(o) && !isWornOut(o)).sort((a, b) => homeRestOf(b) - homeRestOf(a) || (b.lifestyleValue ?? 0) - (a.lifestyleValue ?? 0))[0];

/** One short line: what this thing does (a home smaller than yours: you would not move into it). */
export function whatItDoes(item: OwnedItem, owned: readonly OwnedItem[] = []): string {
  const home = liveIn(owned);
  if (isHome(item) && home && home.id !== item.id && homeRestOf(home) >= homeRestOf(item)) return `You still live in your ${levelName(home)}.`;
  return WHAT_IT_DOES[baseIdOf(item)] ?? "";
}

export interface GiveCell { big: string; small: string }

/**
 * The two or three big facts under an item: fame, how long it lasts, and the rest a home adds to what you have now.
 * `mine`: this one is yours (its seasons left, and its whole rest if you live there).
 */
export function giveCells(item: OwnedItem, fame: string, { mine, owned = [] }: { mine?: OwnedItem; owned?: readonly OwnedItem[] } = {}): GiveCell[] {
  const life = itemLifeSeasons(item), left = mine ? mine.seasonsLeft : undefined;
  const out: GiveCell[] = [{ big: fame === "+0.0" ? "Under 0.1" : fame, small: "fame" }];
  if (life === null) out.push({ big: "For good", small: "it never wears out" });
  else if (left !== undefined) out.push({ big: String(left), small: left === 1 ? "season left" : "seasons left" });
  else out.push({ big: String(life), small: life === 1 ? "season" : "seasons" });
  const has = Math.max(0, ...owned.filter((o) => o.seasonsLeft !== 0).map(homeRestOf));
  const rest = jetRestOf(item) || (mine ? (homeRestOf(item) >= has ? homeRestOf(item) : 0) : homeRestOf(item) - has);
  if (rest > 0) out.push({ big: `+${rest}`, small: "energy a rest day" });
  return out;
}
