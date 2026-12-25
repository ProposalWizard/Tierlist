/**
 * THE THINGS YOU WIN ON THE STAR PASS (list item O37, 25 Dec 2026).
 *
 * Fifteen Star Pass rewards are things: three cars, a jet, two homes, three watches, sunglasses, a chain, a suit and
 * three pieces for the trophy room. They used to be only a picture in the Locker marked "Soon". Now claiming one
 * hands the thing over: it goes into your things (`career.ownedItems`) next to what you buy, so the car is on your
 * drive, you live in the house, the watch is on your wrist, and it counts for your fame.
 *
 *   - Each is its own item ("car-3-pass"), never mixed up with one you bought (lib/star/shopDefaults.ts isPassGift):
 *     it never wears out, nothing you buy takes its place, and it pays no star points of its own.
 *   - Eight are things the shop sells too: they have the shop's own worth and fame. Seven exist only here.
 *   - The card you claimed stays in `career.ownedRewards`. `handOver` gives every card in it its thing, so a card
 *     claimed before this existed gets its thing the next time the career opens, and nothing can go missing.
 *
 * What each one does for you, in words: lib/star/shopUses.ts. Worn ones: lib/star/wearables.ts. In the house:
 * lib/star/home3d/rooms.ts. Pure. Test: tests/star/passThings.mts.
 */
import type { CareerState, OwnedItem } from "./types";
import { PASS_SUFFIX, SHOP_ITEMS_DEFAULT } from "./shopDefaults";

interface PassThing {
  /** The kind of thing: a shop item's base id, or one that exists only here. */
  base: string;
  name: string;
  /** Not in the shop: what it is, its worth, its fame and how grand it looks (1 to 5). */
  own?: { category: OwnedItem["category"]; price: number; fame: number; look: number };
  /** A car in another colour than the shop's (sRGB hex). */
  paint?: string;
  /** Its picture on its Star Pass card (public/star/star-pass/), used wherever your things are shown. */
  pic: string;
}

/** Star Pass card id → the thing it hands over. */
export const PASS_THINGS: Record<string, PassThing> = {
  "pass-used-hatchback": { base: "car-2", name: "Used Hatchback", paint: "#8fb4c4", pic: "hatchback" },
  "pass-steel-watch": { base: "steel-watch", name: "Steel Watch", own: { category: "item", price: 4_000, fame: 14, look: 2 }, pic: "steel-watch" },
  "pass-red-sports-car": { base: "car-3", name: "Red Sports Car", paint: "#c4161c", pic: "sports-car" },
  "pass-gold-aviators": { base: "aviators", name: "Gold Aviators", own: { category: "item", price: 12_000, fame: 20, look: 4 }, pic: "gold-aviators" },
  "pass-penthouse": { base: "penthouse", name: "Penthouse Flat", pic: "penthouse" },
  "pass-iced-chain": { base: "iced-chain", name: "Iced Chain", own: { category: "item", price: 120_000, fame: 44, look: 5 }, pic: "iced-chain" },
  "pass-gold-watch": { base: "gold", name: "Gold Watch", pic: "gold-watch" },
  "pass-supercar": { base: "car-4", name: "Supercar", pic: "supercar" },
  "pass-trophy-wall": { base: "trophy-wall", name: "Glass Trophy Wall", own: { category: "item", price: 400_000, fame: 60, look: 5 }, pic: "trophy-wall" },
  "pass-mansion": { base: "house-2", name: "Mansion", pic: "mansion" },
  "pass-night-suit": { base: "night-suit", name: "Golden Ball Night Suit", own: { category: "item", price: 50_000, fame: 32, look: 5 }, pic: "night-suit" },
  "pass-private-jet": { base: "jet", name: "Private Jet", pic: "private-jet" },
  "pass-hof-plaque": { base: "hof-plaque", name: "Hall of Fame Plaque", own: { category: "item", price: 0, fame: 90, look: 5 }, pic: "hof-plaque" },
  "pass-diamond-watch": { base: "rolex", name: "Diamond Watch", pic: "diamond-watch" },
  "pass-golden-set": { base: "golden-set", name: "The Golden Set", own: { category: "item", price: 0, fame: 200, look: 5 }, pic: "golden-set" },
};

/** The thing a card hands over, as it goes into your things. Null: that card is not a thing. */
export function passItem(cardId: string): OwnedItem | null {
  const t = PASS_THINGS[cardId];
  if (!t) return null;
  const shop = t.own ? null : SHOP_ITEMS_DEFAULT.find((i) => i.baseId === t.base);
  if (!t.own && !shop) return null;
  return {
    id: `${t.base}${PASS_SUFFIX}`, baseId: t.base, name: t.name,
    category: t.own?.category ?? shop!.category, level: t.own?.look ?? shop!.level,
    price: t.own?.price ?? shop!.price, lifestyleValue: t.own?.fame ?? shop!.lifestyleValue,
  };
}

/** Every card you have claimed gets its thing, once. The same career back when nothing is missing. */
export function handOver<C extends Pick<CareerState, "ownedRewards" | "ownedItems">>(c: C): C {
  const have = new Set((c.ownedItems ?? []).map((i) => i.id));
  const missing = (c.ownedRewards ?? []).map(passItem).filter((i): i is OwnedItem => !!i && !have.has(i.id));
  return missing.length ? { ...c, ownedItems: [...(c.ownedItems ?? []), ...missing] } : c;
}

/** The item ids the cards in a claimed list hand over (the save check: they cost no money). */
export function prizeIdsOf(cards: readonly string[]): Set<string> {
  return new Set(cards.map((id) => PASS_THINGS[id]).filter(Boolean).map((t) => `${t.base}${PASS_SUFFIX}`));
}

const PAINT = new Map(Object.values(PASS_THINGS).filter((t) => t.paint).map((t) => [`${t.base}${PASS_SUFFIX}`, t.paint!]));
/** The colour a car of yours is painted, when it is not the shop's own. */
export function paintOf(item: { id: string }): string | undefined {
  return PAINT.get(item.id);
}

const PIC = new Map(Object.values(PASS_THINGS).map((t) => [`${t.base}${PASS_SUFFIX}`, `/star/star-pass/reward-${t.pic}.webp`]));
/** The picture of a thing you won (its Star Pass card's own). Undefined: it did not come from the Star Pass. */
export function giftPic(item: { id: string }): string | undefined {
  return PIC.get(item.id);
}
