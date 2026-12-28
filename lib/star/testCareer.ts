/**
 * THE TEST CAREER — EVERYTHING UNLOCKED (Harry, 28 Nov 2026: "Just give me a test account on my account that
 * always has everything unlocked").
 *
 * For the admins only (the Saves card in Settings shows it to `useIsAdmin`, the project's one admin check;
 * in `next dev` and the sandbox everyone counts as admin, lib/useIsAdmin.ts). It lives in its own save slot,
 * TEST_SLOT (testCareerFlag.ts), so it never overwrites a real career, and it never goes to the cloud
 * (storage.ts).
 *
 * `everythingUnlocked` runs every time the test career loads, so anything added to the game later that is
 * opened by one of these fields is open in it too:
 *   - no `unlocks` at all: every feature open and every phone app installed (unlocks.ts reads a career with
 *     no unlocks as everything open, the rule for saves from before the unlock chain), so the garden, the
 *     casino, the shop, the street, the house and every App Store app are there
 *   - the top level of every shop item: the grandest home (the estate, so the biggest home gym), every car,
 *     every watch and chain…; the best boots
 *   - every run-up, every Store accessory, every Star Pass card claimed
 *   - garden at its top level, the best horse
 *   - money and Coins topped up, full energy
 * The switches that are OFF for real players (drive, garden levels and riding, transition clips, the living
 * world) read ON while this career is on screen: testCareerFlag.ts. Never in a real career.
 *
 * Pure: no React. Test: tests/star/testCareer.mts.
 */
import type { Boot, CareerState, OwnedItem, StarPlayer } from "./types";
import { makeInitialCareer } from "./careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "./clubs";
import { BOOTS_ALL_LEVELS, SHOP_ITEMS, baseIdOf, isPassGift } from "./shopData";
import { ANIMATIONS, ACCESSORIES } from "./store/catalogue";
import { BUILT_IN_CATALOGUE, DEFAULT_PASS_LEVELS, COMING_SOON_IDS } from "./rewardCatalogue";
import { grantCard } from "./starPassClaim";
import { GARDEN_MAX_LEVEL, gardenProgress, xpAtLevel } from "./gardenLevels";
import { BEST_HORSE } from "./casinoRules";
import { STAR_FIFA_YEAR } from "./edition";

export { TEST_SLOT, testCareerOn, setTestCareerOn } from "./testCareerFlag";

/** Topped up to at least this on every load. */
export const TEST_MONEY = 50_000_000;
export const TEST_COINS = 1_000_000;

export function isTestCareer(c: Pick<CareerState, "testCareer"> | null | undefined): boolean {
  return !!c?.testCareer;
}

/** The highest level of each item family, from a list of every level. */
function topOfEach<T extends { id: string; baseId?: string; level?: number }>(all: readonly T[]): T[] {
  const best = new Map<string, T>();
  for (const it of all) {
    const k = baseIdOf(it);
    const had = best.get(k);
    if (!had || (it.level ?? 1) > (had.level ?? 1)) best.set(k, it);
  }
  return Array.from(best.values());
}

const union = (a: string[] | undefined, b: string[]) => Array.from(new Set([...(a ?? []), ...b]));

/**
 * The career with everything open. Idempotent: running it twice gives the same career. Keeps the player,
 * the club, the season and everything played; only adds.
 */
export function everythingUnlocked(c: CareerState): CareerState {
  // one of everything the shop sells, in place of what you had of the same kind (Star Pass prizes stay)
  const tops: OwnedItem[] = SHOP_ITEMS.map((it) => ({ ...it, ...(it.seasonsLeft !== undefined ? { seasonsLeft: 99 } : {}) }));
  const topBases = new Set(tops.map(baseIdOf));
  // (the shop's things first, so what the Star Pass adds after them stays after them the next time)
  const ownedItems = [...tops, ...(c.ownedItems ?? []).filter((it) => !topBases.has(baseIdOf(it)) || isPassGift(it))];

  const bestBoot = topOfEach(BOOTS_ALL_LEVELS).reduce<Boot | null>((b, x) => (!b || x.price > b.price ? x : b), null);
  const currentBoot: Boot = bestBoot && (!c.currentBoot || bestBoot.price >= (c.currentBoot.price ?? 0))
    ? { ...bestBoot, matches: Math.max(bestBoot.matches ?? 0, 999) }
    : c.currentBoot;

  let out: CareerState = {
    ...c,
    testCareer: true,
    unlocks: undefined,
    money: Math.max(c.money ?? 0, TEST_MONEY),
    coins: Math.max(c.coins ?? 0, TEST_COINS),
    energy: 100,
    ownedItems,
    currentBoot,
    ownedAnimations: union(c.ownedAnimations, ANIMATIONS.map((a) => a.id)),
    ownedAccessories: union(c.ownedAccessories, ACCESSORIES.map((a) => a.id)),
    gardenXp: { ...gardenProgress(c), xp: Math.max(gardenProgress(c).xp, xpAtLevel(GARDEN_MAX_LEVEL)) },
    horse: c.horse ?? { name: "Thunderhoof", breed: "Champion", ...BEST_HORSE, energy: 100, racesRun: 0, racesWon: 0, earnings: 0 },
  };
  // every Star Pass card, claimed
  const passLevels = Object.keys(DEFAULT_PASS_LEVELS).map(Number).filter((n) => !COMING_SOON_IDS.has(DEFAULT_PASS_LEVELS[n]));
  for (const card of BUILT_IN_CATALOGUE) if (!card.comingSoon && !COMING_SOON_IDS.has(card.id)) out = grantCard(out, card);
  out.starPassClaimed = Array.from(new Set([...(c.starPassClaimed ?? []), ...passLevels])).sort((a, b) => a - b);
  return out;
}

/** A brand-new test career (a Premier League striker), everything open. */
export function newTestCareer(startYear = STAR_FIFA_YEAR): CareerState {
  const club = PREMIER_LEAGUE_CLUBS[0];
  const player = {
    firstName: "Test", lastName: "Career", age: 21, skinTone: "light", club, clubBadge: null,
    position: "ST", nationality: "England", startYear,
  } as StarPlayer;
  return everythingUnlocked(makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier"));
}
