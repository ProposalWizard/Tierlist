/**
 * WHAT A STAR PASS CARD DOES FOR YOU, in one line, and the fame it gives (list item O37, 25 Dec 2026).
 *
 * Shown on the claim screen, on the tap-to-see page and in the Locker. Only what the game really does with it: a
 * thing's line is the shop's own (lib/star/shopUses.ts), so the car you win and the car you buy never say two things.
 */
import type { CareerState } from "./types";
import { SLOT_LABEL, type CatalogueItem } from "./rewardCatalogue";
import { ACCESSORIES } from "./store/catalogue";
import { BALL_DESIGNS } from "./ballDesign";
import { fameFromOwned, fameText } from "./lifestyleLevels";
import { fameGainFromBuying } from "./fame";
import { passItem } from "./passThings";
import { whatItDoes } from "./shopUses";

/** One line: what owning this card does. */
export function whatCardDoes(card: CatalogueItem, career: Pick<CareerState, "ownedItems">): string {
  const g = card.grant;
  if (g.kind === "penaltyRunup") return "Your run-up on every penalty you take.";
  if (g.kind === "freeKickRunup") return "Your run-up on every free kick you take.";
  if (g.kind === "thing") { const it = passItem(card.id); return it ? whatItDoes(it, career.ownedItems) : ""; }
  if (g.kind === "collectible") return BALL_DESIGNS[card.id] ? "The ball in every match and every drill." : `Yours to keep in the Locker, as your ${SLOT_LABEL[g.slot].toLowerCase()}.`;
  const slot = ACCESSORIES.find((a) => a.id === g.id)?.slot;
  if (slot === "celebration") return "You do it when you score.";
  if (slot === "boots") return "You wear them in every match.";
  return "You wear it in every match.";
}

/** The fame a thing gives you ("+2.3"): what it would add, or what it adds now once it is yours. Null: no fame. */
export function cardFame(card: CatalogueItem, career: Pick<CareerState, "ownedItems">): string | null {
  const it = card.grant.kind === "thing" ? passItem(card.id) : null;
  if (!it) return null;
  const mine = (career.ownedItems ?? []).find((o) => o.id === it.id);
  const n = mine ? fameFromOwned(career.ownedItems, mine) : fameGainFromBuying(career.ownedItems, it);
  return n >= 0.05 ? fameText(n) : null;
}
