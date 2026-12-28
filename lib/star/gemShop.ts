/**
 * WHAT GEMS BUY, AND WHAT EACH THING DOES (career mode).
 *
 * Harry, 24 Dec 2026: "pay to win can happen over time"; "you should still
 * need to buy nrg quite consistently always unless you buy things that help
 * with that". So nothing here is an instant win:
 *
 *   recovery  +1 energy every rest day each (about 6 a week). All three
 *             together are about 18 a week, what good food and housing give.
 *             Never unlimited: that took a career from 0 Golden Balls to 5-8.
 *   pass      the Golden Pass: a can for every 5 star levels, three looks.
 *   look      a run-up or celebration, yours in every career you start.
 *
 * Prices live in the database (star_paid_items); who owns what comes only
 * from the server (wallet.ts). Never sold: match results, a ready-made star,
 * the test store's Coins. Pure. Test: tests/star/gemShop.mts.
 */
import type { CareerState } from "./types";
import { ownsPaidItem } from "./wallet";
import { ANIMATIONS, ACCESSORIES } from "./store/catalogue";

export const RECOVERY_ITEMS = [
  { id: "recovery-ice-bath", name: "Ice bath", icon: "🧊" },
  { id: "recovery-physio", name: "Own physio", icon: "💆" },
  { id: "recovery-sleep-coach", name: "Sleep coach", icon: "🌙" },
] as const;

/** Energy each one adds, per rest day. */
export const RECOVERY_PER_DAY = 1;

export const GOLDEN_PASS = "golden-pass";
/** The Golden Pass pays one basic can every this many star levels. */
export const PASS_CAN_EVERY = 5;
/** The Golden Pass's looks, by the star level that opens them. */
export const PASS_LOOKS: Record<number, string> = { 20: "skip", 40: "fk_stutter_curl", 60: "celeb-jump" };

/** Paid item id → the look it is (a run-up or an accessory in the store's list). */
export const GEM_LOOKS: Record<string, string> = {
  "look-sprint": "sprint", "look-arc": "arc", "look-fk-power-stance": "fk_power_stance", "look-fk-calm-curl": "fk_calm_curl",
  "look-celeb-roar": "celeb-roar", "look-celeb-knee-slide": "celeb-knee-slide",
};

type Owns = (id: string) => boolean;

/** Extra energy per rest day from what the account owns. */
export function paidRecoveryPerDay(owned: Owns = ownsPaidItem): number {
  return RECOVERY_ITEMS.filter((r) => owned(r.id)).length * RECOVERY_PER_DAY;
}

function withLook(c: CareerState, id: string): CareerState {
  if (ANIMATIONS.some((a) => a.id === id)) {
    return c.ownedAnimations?.includes(id) ? c : { ...c, ownedAnimations: [...(c.ownedAnimations ?? []), id] };
  }
  if (ACCESSORIES.some((a) => a.id === id)) {
    return c.ownedAccessories?.includes(id) ? c : { ...c, ownedAccessories: [...(c.ownedAccessories ?? []), id] };
  }
  return c;
}

/** Cans the pass owes for star levels up to `stars`, after the ones paid. */
export const passCansDue = (paidTo: number, stars: number) =>
  Math.max(0, Math.floor(Math.min(100, stars) / PASS_CAN_EVERY) - Math.floor(Math.max(0, paidTo) / PASS_CAN_EVERY));

/**
 * Everything the account owns, put into this career: the looks, and the
 * Golden Pass's cans and looks for the star levels reached. Runs by itself;
 * gives back the same career when there is nothing new.
 */
export function withPaidThings(c: CareerState, stars: number, owned: Owns = ownsPaidItem): { career: CareerState; cans: number } {
  let next = c;
  for (const [item, look] of Object.entries(GEM_LOOKS)) if (owned(item)) next = withLook(next, look);
  if (!owned(GOLDEN_PASS)) return { career: next, cans: 0 };
  for (const [level, look] of Object.entries(PASS_LOOKS)) if (stars >= Number(level)) next = withLook(next, look);
  const cans = passCansDue(c.goldenPassPaid ?? 0, stars);
  if (cans > 0) {
    const k = next.kibCans ?? { basic: 0, premium: 0, elite: 0 };
    next = { ...next, kibCans: { ...k, basic: k.basic + cans }, goldenPassPaid: Math.min(100, Math.floor(stars)) };
  }
  return { career: next, cans };
}
