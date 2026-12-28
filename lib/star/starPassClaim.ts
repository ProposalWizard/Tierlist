/**
 * CLAIMING STAR PASS REWARDS, AND WHAT YOU OWN (Mikey, 2 Oct 2026).
 *
 * Reach a level → its reward is claimable (it waits for ever, never lost).
 * Claiming adds it to what you own:
 *   - a penalty or free-kick run-up → ownedAnimations (the match uses
 *     whichever you pick, penaltyRunup / freeKickRunup)
 *   - a store accessory (headband, celebration, boots colour) → ownedAccessories
 *   - a real thing (a car, a home, a watch, a suit, a piece for the trophy
 *     room) → ownedItems, with everything you buy (lib/star/passThings.ts);
 *     what you wear off the pitch is picked here or at the wardrobe at home
 *   - a match ball → ownedRewards, one in use (equippedRewards.ball), the ball
 *     in every match and drill (lib/star/ballDesign.ts)
 * Things bought in the Store land in the same places, so the Locker shows
 * everything you own however you got it.
 *
 * Pure: no React. Pass the live star level (starStatus(career).stars) as
 * `stars`; `career.stars` is only the last saved copy of it.
 */
import type { CareerState } from "./types";
import { COMING_SOON_IDS, type CatalogueItem } from "./rewardCatalogue";
import { careerStoreEquip, careerStoreUnequip } from "./store/career";
import { ACCESSORIES } from "./store/catalogue";
import { DEFAULT_PENALTY_RUNUP, DEFAULT_FREE_KICK_RUNUP } from "./runupStyles";
import { isPassLevel } from "./starPassRewards";
import { handOver, passItem } from "./passThings";
import { PASS_WEARABLES, wearNow, wearing } from "./wearables";
import { BALL_DESIGNS } from "./ballDesign";

const add = (list: string[] | undefined, id: string) => (list?.includes(id) ? list : [...(list ?? []), id]);

/** Levels you have reached whose reward you haven't claimed yet. */
export function claimableLevels(c: CareerState, levels: Record<number, string>, stars = c.stars ?? 1): number[] {
  const claimed = new Set(c.starPassClaimed ?? []);
  return Object.keys(levels).map(Number)
    .filter((n) => isPassLevel(n) && n <= stars && !claimed.has(n) && !!levels[n] && !COMING_SOON_IDS.has(levels[n]))
    .sort((a, b) => a - b);
}

export function isClaimed(c: CareerState, level: number): boolean {
  return (c.starPassClaimed ?? []).includes(level);
}

/** Give the card to the player (whatever way they got it). */
export function grantCard(c: CareerState, card: CatalogueItem): CareerState {
  const g = card.grant;
  if (g.kind === "penaltyRunup" || g.kind === "freeKickRunup") return { ...c, ownedAnimations: add(c.ownedAnimations, g.id) };
  if (g.kind === "accessory") return { ...c, ownedAccessories: add(c.ownedAccessories, g.id) };
  // (a thing: the card is kept, and handOver puts the thing itself with your things)
  return handOver({ ...c, ownedRewards: add(c.ownedRewards, card.id) });
}

/** What you do with a card once it is yours: put it "on" (a run-up, a watch, a ball), or it is simply "home" (a car
 *  on the drive, a house, a piece in the trophy room: nothing to switch). */
export function useOf(card: CatalogueItem): "on" | "home" {
  if (card.grant.kind !== "thing") return "on";
  const it = passItem(card.id);
  return it && PASS_WEARABLES[it.id] ? "on" : "home";
}

/** Claim the reward at `level`. Does nothing if it isn't claimable. */
export function claimLevel(c: CareerState, level: number, card: CatalogueItem | undefined, stars = c.stars ?? 1): CareerState {
  if (!card || card.comingSoon || isClaimed(c, level) || level > stars) return c;
  const next = grantCard(c, card);
  return { ...next, starPassClaimed: [...(c.starPassClaimed ?? []), level].sort((a, b) => a - b) };
}

export function ownsCard(c: CareerState, card: CatalogueItem): boolean {
  const g = card.grant;
  if (g.kind === "penaltyRunup" || g.kind === "freeKickRunup") return (c.ownedAnimations ?? []).includes(g.id);
  if (g.kind === "accessory") return (c.ownedAccessories ?? []).includes(g.id);
  return (c.ownedRewards ?? []).includes(card.id);
}

export function isUsing(c: CareerState, card: CatalogueItem): boolean {
  const g = card.grant;
  if (g.kind === "penaltyRunup") return (c.penaltyRunup ?? c.runupStyle ?? DEFAULT_PENALTY_RUNUP) === g.id;
  if (g.kind === "freeKickRunup") return (c.freeKickRunup ?? DEFAULT_FREE_KICK_RUNUP) === g.id;
  if (g.kind === "accessory") return Object.values(c.equippedAccessories ?? {}).includes(g.id);
  if (g.kind === "thing") { const it = passItem(card.id); return !!it && ownsCard(c, card) && (useOf(card) === "home" || wearing(c, it.id)); }
  return (c.equippedRewards ?? {})[g.slot] === card.id;
}

/** Use an owned card (pick the run-up, wear the accessory or the watch, play with the ball). */
export function equipCard(c: CareerState, card: CatalogueItem): CareerState {
  if (!ownsCard(c, card)) return c;
  const g = card.grant;
  if (g.kind === "penaltyRunup") return { ...c, penaltyRunup: g.id as CareerState["penaltyRunup"] };
  if (g.kind === "freeKickRunup") return { ...c, freeKickRunup: g.id as CareerState["freeKickRunup"] };
  if (g.kind === "accessory") {
    const r = careerStoreEquip(c, g.id);
    return r.ok ? r.career : c;
  }
  if (g.kind === "thing") return useOf(card) === "on" ? wearNow(c, passItem(card.id)!.id, true) : c;
  return { ...c, equippedRewards: { ...(c.equippedRewards ?? {}), [g.slot]: card.id } };
}

/** Stop using a card (run-ups go back to Standard). */
export function stopUsing(c: CareerState, card: CatalogueItem): CareerState {
  const g = card.grant;
  if (g.kind === "penaltyRunup") return { ...c, penaltyRunup: DEFAULT_PENALTY_RUNUP };
  if (g.kind === "freeKickRunup") return { ...c, freeKickRunup: DEFAULT_FREE_KICK_RUNUP };
  if (g.kind === "accessory") {
    const slot = ACCESSORIES.find((a) => a.id === g.id)?.slot;
    return slot ? careerStoreUnequip(c, slot) : c;
  }
  if (g.kind === "thing") return useOf(card) === "on" ? wearNow(c, passItem(card.id)!.id, false) : c;
  const eq = { ...(c.equippedRewards ?? {}) };
  if (eq[g.slot] === card.id) delete eq[g.slot];
  return { ...c, equippedRewards: eq };
}

/** Whether owning it changes anything in the game yet (an idea card from the admin page does not). */
export function showsInGame(card: CatalogueItem): boolean {
  return card.grant.kind !== "collectible" || !!BALL_DESIGNS[card.id];
}
