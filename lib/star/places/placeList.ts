/**
 * THE PLACE LIST (lag and loading plan, 28 Nov 2026: docs/plans/LAG_AND_LOADING_PLAN_2026-11-28.md).
 *
 * Harry, 28 Nov: "we have to get really smart about how we are gonna stop lag."
 *
 * One list of the 3D places Home can preload, with the rule that says whether this career can
 * walk into each one NOW, and the order they normally unlock in. Home reads it to fetch only the
 * places you can enter plus the single next one you are likely to get, once it is close (the next
 * game opens it, or half its price is saved) — item C — instead of all four for every player. The byte budgets per place live beside it in placeBudgets.json (the size guard,
 * scripts/size-guard.mjs, reads that file inside `npm run build`).
 *
 * Pure: no React, no three.js. The rules read the same checks the game's own doors use:
 *   shop   — the Shop is open (after 3 games in the story order; the 3D shop is inside it)
 *   home   — "Your house" is on the phone (the new phone brings it), and HOME3D_IN_CAREER
 *   casino — the Casino app, or the Garden (its casino doors); never in the packed phone app
 *   garden — the Garden app (free from your agent after season 1, card K7)
 * An old save with no `unlocks` has everything open, so it preloads all four, exactly as before.
 * A place opened some other way (a test link) just loads cold.
 */
import { casinoHere } from "../casinoDevice";
import type { CareerState } from "../types";
import { appInstalled, isOpen, gamesPlayed, phonePrice, casinoShut, CASINO_AGE, APP_STORE, SHOP_AFTER_GAMES } from "../unlocks";
import { PACKED_APP } from "../../app/packed";
import { HOME3D_IN_CAREER } from "../home3d/flag";

/** What the rules read: the unlocks, plus money and games played for "is the next one close?". */
export type PlaceCareer = Pick<CareerState, "unlocks"> & Partial<Pick<CareerState, "money" | "careerStats" | "fixtures" | "season" | "player">>;

/** The places Home may preload (three3d/perf.ts SCENE_ASSETS names). */
export type PreloadPlace = "shop" | "home" | "casino" | "garden";

export interface PlaceEntry {
  id: PreloadPlace;
  /** What a player sees: when it opens. */
  opens: string;
  /** Can this career walk into it now? */
  canEnter: (c: PlaceCareer) => boolean;
  /** Is it close (the next game opens it, or half its price is saved)? Only a close next place is fetched early. */
  soon: (c: PlaceCareer) => boolean;
  /** False when this build has no such place at all (the packed app's casino, the house switched off). */
  exists: boolean;
}

const appPrice = (id: string) => APP_STORE.find((a) => a.id === id)?.price ?? 0;
const saved = (c: PlaceCareer, price: number) => Math.floor(c.money ?? 0) >= price / 2;
const games = (c: PlaceCareer) => gamesPlayed({ careerStats: c.careerStats as CareerState["careerStats"], fixtures: c.fixtures as CareerState["fixtures"] });

/** In the order they usually unlock (story: shop after match 3, the house with the ★150 phone, casino ★3,500, garden free after season 1). */
export const PLACES: readonly PlaceEntry[] = [
  { id: "shop", opens: "The Shop opens (after 3 games)", canEnter: (c) => isOpen(c, "shop"), soon: (c) => games(c) >= SHOP_AFTER_GAMES - 1, exists: true },
  { id: "home", opens: "The new phone brings Your house", canEnter: (c) => appInstalled(c, "home-3d"), soon: (c) => isOpen(c, "shop") && saved(c, phonePrice()), exists: HOME3D_IN_CAREER },
  { id: "casino", opens: "Casino app (★3,500), from age 18", canEnter: (c) => (c.player ? !casinoShut({ ...c, season: c.season ?? 1, player: c.player }) : appInstalled(c, "casino-menu")), soon: (c) => saved(c, appPrice("casino-menu")) && (c.player?.age ?? CASINO_AGE) >= CASINO_AGE, exists: !PACKED_APP && casinoHere() },
  { id: "garden", opens: "Free from your agent after season 1", canEnter: (c) => appInstalled(c, "garden"), soon: (c) => (c.season ?? 1) >= 2, exists: true },
];

/** The places this career can enter now. */
export function placesOpen(c: PlaceCareer): PreloadPlace[] {
  return PLACES.filter((p) => p.exists && p.canEnter(c)).map((p) => p.id);
}

/** The single next place this career is likely to get (the first one in unlock order it cannot enter yet), or null. */
export function nextPlace(c: PlaceCareer): PreloadPlace | null {
  return PLACES.find((p) => p.exists && !p.canEnter(c))?.id ?? null;
}

/** The next place, only when it is close (so a brand-new player's first Home fetches no 3D at all). */
export function nextPlaceSoon(c: PlaceCareer): PreloadPlace | null {
  const n = PLACES.find((p) => p.exists && !p.canEnter(c));
  return n && n.soon(c) ? n.id : null;
}

/** The order Home always fetched in (garden first), kept so a save with everything open preloads exactly as before. */
const FETCH_ORDER: readonly PreloadPlace[] = ["garden", "shop", "casino", "home"];

/** What Home preloads: every place you can enter now, plus the one next place once it is close, in the old fetch order. No career: nothing. */
export function homePreloadList(c: PlaceCareer | null | undefined): PreloadPlace[] {
  if (!c) return [];
  const want = new Set<PreloadPlace>(placesOpen(c));
  const next = nextPlaceSoon(c);
  if (next) want.add(next);
  return FETCH_ORDER.filter((p) => want.has(p));
}
