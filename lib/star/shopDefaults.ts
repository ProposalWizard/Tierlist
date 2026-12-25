import type { Boot, OwnedItem } from "./types";
import type { KibCan } from "./shopData";
import type { ShopTierId, PriceBandId } from "./economy";
import {
  bandPrice, tierPrice, bootMatchesFor, SHOP_TIER_ORDER,
  RATING_CONVERTER_WEEKS, RATING_CONVERTER_TIERS,
} from "./economy";

/**
 * THE RAW SHOP CATALOGUES — before any /star-tuning-dev price override.
 *
 * Split out from shopData.ts so the tuning editor has one real place to read
 * "what price did this item ship with" from (for its reset-to-default
 * button and its diff display) without duplicating the same literal array
 * a second time. shopData.ts imports these and wraps them in
 * applyPriceOverrides; nothing else should import from here directly.
 *
 * ── NOT ONE PRICE IN THIS FILE IS TYPED IN ANY MORE ──
 *
 * It used to be forty-odd hand-written absolute figures, and the complaint
 * that killed them was exact: "there's stuff in the store from all the way
 * up to 5K and nothing has changed in the store. There's no tiered items,
 * there's no change to the boots, nothing." Both halves were true. The
 * catalogue was a flat list with no grouping in the data and none in the UI,
 * and because every figure was independent of every income in the game,
 * "how many weeks of my money is this" was a question nobody could answer
 * anywhere — including the people setting the prices.
 *
 * Every entry below now names three things instead of a price:
 *
 *     tier   whose money it is priced against (economy.ts's SHOP_TIERS)
 *     band   how big a purchase it is         (economy.ts's PRICE_BANDS)
 *     at     where in that band it sits, 0-1
 *
 * and `bandPrice` turns those into a round number that is provably inside
 * the band it claims. Retuning the game's money is now editing economy.ts
 * and nothing else: every figure here moves with it, and the RATIOS — which
 * are the actual design — cannot drift, because they are the only thing
 * written down.
 *
 * `tests/star/economy.mts` walks every entry in this file and checks it.
 */

/** What an entry says about itself instead of naming a price. */
export interface PriceSpec {
  tier: ShopTierId;
  band: PriceBandId;
  /** 0 = the cheap end of that band at that tier, 1 = the dear end. */
  at: number;
}


// ═══════════════════════════════════════════════════════════════════════
//  KIB CANS
// ═══════════════════════════════════════════════════════════════════════

/**
 * The cans are the one thing in the shop that does NOT get cheaper as you
 * climb, so they are priced off `RATING_CONVERTER_WEEKS` rather than off a
 * band. See economy.ts: a consumable that converts money into rating has to
 * cost a rich player MORE of his week than it cost a poor one, or the late
 * game simply buys past the growth curve.
 *
 * Energy cans convert money into availability, which is the softer version
 * of the same thing, so they climb too — just more gently.
 */
export const KIB_CAN_TIERS = RATING_CONVERTER_TIERS.energy;

const canPrice = (which: "energy", i: number) =>
  tierPrice(RATING_CONVERTER_TIERS[which][i], RATING_CONVERTER_WEEKS[which][i]);

export const KIB_CANS_DEFAULT: KibCan[] = [
  // Owners, 23 Sep 2026: Basic gives +65 energy. Premium gives the NS-Swerve
  // boots' curve and Elite the NS-Maestro boots' Touch Mode, for the next
  // match you play — no energy.
  { id: "basic", name: "Basic KIB Can", price: canPrice("energy", 0), restore: 65, color: "bg-orange-400", image: "/star/kib-basic.webp" },
  { id: "premium", name: "Premium KIB Can", price: canPrice("energy", 1), restore: 30, effect: "curve", color: "bg-blue-400", image: "/star/kib-premium.webp" },
  { id: "elite", name: "Elite KIB Can", price: canPrice("energy", 2), restore: 40, effect: "extraTouch", color: "bg-purple-400", image: "/star/kib-elite.webp" },
];


// ═══════════════════════════════════════════════════════════════════════
//  BOOTS
// ═══════════════════════════════════════════════════════════════════════

/**
 * THE BOOT LADDER — three-ish pairs per rung, weakest at the bottom.
 *
 * Every boot sits in the `upgrade` band of its own tier, which is what
 * makes the sentence "a pair of boots is the thing you save for" true at
 * every point in the career rather than only at one of them: roughly
 * twenty weeks of non-league income at the bottom, and a few weeks of
 * top-flight income at the top, for the boot that belongs to you at the
 * time.
 *
 * ── Why the `at` values climb within each tier and never overlap ──
 *
 * Each rung deliberately occupies a slice of its own band ABOVE the slice
 * the rung below it reached, so the catalogue reads as one strictly
 * ascending price list even though the five tiers' bands overlap in
 * absolute stars. Without that, NS-Flash (a better boot, a rung up) would
 * have undercut NS-Blast, which is the kind of thing a player notices
 * immediately and reads as a bug rather than as a band.
 *
 * ── `matches` is NOT typed in ──
 *
 * It is derived from the price by `bootMatchesFor` (economy.ts), which is
 * what keeps a boot's cost PER MATCH a fixed small fraction of a week at
 * every tier. The old catalogue had price spanning 80× against durability
 * spanning 3×, which made the cheapest boots in the game cost about three
 * weeks' wages per match — unaffordable exactly where affordability was the
 * whole point. See BOOT_WEEKS_PER_MATCH for the full account, including why
 * cheap boots now last far longer than dear ones.
 */
interface BootSpec {
  id: string;
  name: string;
  pace: number;
  power: number;
  technique: number;
  tier: ShopTierId;
  /** Where in this tier's `upgrade` band it sits, 0-1. */
  at: number;
  curve?: boolean;
  extraTouch?: boolean;
  /** Hand-set durability, overriding the price-derived one. Set directly by
   *  the owners (21 Sep 2026): the lower three tiers lasted far too long. */
  matches?: number;
  /** Multiplies the band price — used once, to make NS-Pure a genuinely
   *  affordable first pair ("one of the boots should cost about half"). */
  priceFactor?: number;
}

// Seven boots, each with one clear job (Mikey, 29 Sep 2026: "remove about
// four to seven of these… we need the Swerve, the Maestro, and then the basic
// ones"). The biggest number on each is its job; every one still comes in 5
// levels. Gone: NS-Blast, Pro, Legend, Meteor, Vapor, Phantom, Galaxy — a
// pair already owned is kept until it wears out.
const BOOT_SPECS: BootSpec[] = [
  // ── Starter: a little of everything, and it lasts.
  { id: "starter", name: "NS-Pure", pace: 5, power: 5, technique: 5, tier: "starter", at: 0.15, priceFactor: 0.5, matches: 35 },
  // ── The three specialists: one stat big, the others small.
  { id: "speed", name: "NS-Flash", pace: 11, power: 3, technique: 5, tier: "semi_pro", at: 0.45, matches: 25 },
  { id: "power", name: "NS-Thunder", pace: 3, power: 11, technique: 5, tier: "semi_pro", at: 0.55, matches: 25 },
  { id: "control", name: "NS-Control", pace: 3, power: 5, technique: 11, tier: "pro", at: 0.2, matches: 25 },
  // ── The all-rounder: everything, dearer, wears out fastest.
  { id: "elite", name: "NS-Elite", pace: 8, power: 8, technique: 8, tier: "elite", at: 0.4, matches: 14 },
  // Both of these are a whole extra ability rather than a stat boost (curve
  // for NS-Swerve, Touch Mode for NS-Maestro — see Boot.curve/extraTouch and
  // CanvasMatch.tsx), so both sit at the top of world_class's own band
  // instead of on the stat-per-star curve the rest follow — tied for the
  // most any boot in this game can cost without leaving the band boots
  // live in. Moved up from Semi-Pro (23 Sep 2026): "the NS-Swerve boots
  // should be worth the same as the NS-Maestro boots."
  { id: "curl", name: "NS-Swerve", pace: 5, power: 5, technique: 10, tier: "world_class", at: 1, curve: true, matches: 15 },
  { id: "maestro", name: "NS-Maestro", pace: 20, power: 20, technique: 30, tier: "world_class", at: 1, extraTouch: true },
];

export const BOOTS_CATALOGUE_DEFAULT: Boot[] = BOOT_SPECS.map((spec) => {
  const band = bandPrice(spec.tier, "upgrade", spec.at);
  const price = spec.priceFactor ? Math.round((band * spec.priceFactor) / 5) * 5 : band;
  return {
    id: spec.id,
    name: spec.name,
    pace: spec.pace,
    power: spec.power,
    technique: spec.technique,
    matches: spec.matches ?? bootMatchesFor(price, spec.tier),
    price,
    ...(spec.curve ? { curve: true } : {}),
    ...(spec.extraTouch ? { extraTouch: true } : {}),
  };
});

// ═══════════════════════════════════════════════════════════════════════
//  LIFESTYLE
// ═══════════════════════════════════════════════════════════════════════

/**
 * A PHONE AND A PRIVATE ISLAND ON ONE LADDER.
 *
 * Lifestyle is the widest catalogue in the game — a factor of ten thousand
 * from the first item to the last — and it is the one place the four bands
 * alone are not a dense enough ladder, because the gap between the top of
 * `consumable` and the bottom of `upgrade` is a twentyfold jump with
 * nothing in it.
 *
 * What fills it is the OTHER axis. A band at a different tier is a
 * different price: the `consumable` band runs ★16-30 at starter money and
 * ★60-125 at top-flight money, so walking up the tiers inside one band
 * gives a smooth ramp without inventing a fifth band for it. That is why an
 * early item can be anchored at `world_class` — it is not a claim about who
 * buys a Tablet, it is which slice of the ladder its price belongs in.
 *
 * Within each of the three categories the prices ascend strictly with
 * `lifestyleValue`, which `tests/star/economy.mts` checks — a list where a
 * better item is cheaper reads as a bug however defensible the band was.
 */
interface LifestyleSpec {
  id: string;
  name: string;
  category: OwnedItem["category"];
  lifestyleValue: number;
  tier: ShopTierId;
  band: PriceBandId;
  at: number;
}

/**
 * ── FOUR ENTRIES RE-TIERED, 19 Sep 2026: a latent bug the sharper top rungs
 *    exposed rather than caused ──
 *
 * `tests/star/economy.mts` holds one rule over every catalogue: within a
 * category, a thing worth more must not cost less. Four entries were
 * breaking it and had been for as long as they have existed — they only
 * passed while the wage ladder was a single flat multiple, where the
 * numbers happened to land the right way round.
 *
 * `DIVISION_STEP_INTO` then made the Championship and Premier League rungs
 * steeper, which lifted every `elite` and `world_class` price with them and
 * left `starter`/`semi_pro`/`pro` exactly where they were. The four
 * inversions fell out immediately:
 *
 *   Mansion       LV100, priced at `pro` — the best house in the game on
 *                 League One money, ★108,000 against a ★221,000 Beach Villa
 *                 worth a quarter as much. Now `elite`, ★280,000, which
 *                 sits properly between the villa and the Country Estate.
 *   Classic Car   LV42 at ★110,000 against a ★151,000 LV30 Sports Car.
 *                 Same band and tier, moved to the top of its band.
 *   Tablet        LV8, and Music Player LV6, were both anchored to
 *                 top-flight money — ★825 and ★600, above a ★650 LV9
 *                 Smartwatch. A tablet and a music player are not
 *                 Premier-League-money objects; both moved to `elite`.
 *
 * None of this is a tuning preference. Each one was a thing that cost more
 * and did less, which is a strictly dominated choice and the one shape a
 * shop must never contain.
 */
const LIFESTYLE_SPECS: LifestyleSpec[] = [
  // ── Items ────────────────────────────────────────────────────────────
  { id: "phone", name: "Phone", category: "item", lifestyleValue: 3, tier: "starter", band: "consumable", at: 0.5 },
  { id: "console", name: "Games Console", category: "item", lifestyleValue: 5, tier: "pro", band: "consumable", at: 0.3 },
  // Priced identically to the Games Console above, on purpose: the two are
  // worth exactly the same `lifestyleValue`, and charging more for one of
  // them would make it strictly dominated — a worse buy in every respect,
  // which is the one thing a catalogue must never contain. Same money, same
  // bump, pick whichever you like the look of.
  { id: "headphones", name: "Headphones", category: "item", lifestyleValue: 5, tier: "pro", band: "consumable", at: 0.3 },
  { id: "music", name: "Music Player", category: "item", lifestyleValue: 6, tier: "elite", band: "consumable", at: 0.5 },
  // A cap and sunglasses (Harry, 28 Nov 2026: "yes add caps and sunglasses to the shop"), worn on your player
  // (lib/star/wearables.ts). The cap sits between the Music Player and the Tablet (worth 7, the dear end of the
  // same small-buy band); the sunglasses tie the Smartwatch (worth 9, the same price: a choice of flavour, as the
  // Console and the Headphones tie), the other everyday thing you wear.
  { id: "cap", name: "Cap", category: "item", lifestyleValue: 7, tier: "elite", band: "consumable", at: 0.75 },
  { id: "tablet", name: "Tablet", category: "item", lifestyleValue: 8, tier: "elite", band: "consumable", at: 1 },
  { id: "smartwatch", name: "Smartwatch", category: "item", lifestyleValue: 9, tier: "starter", band: "upgrade", at: 0 },
  { id: "shades", name: "Sunglasses", category: "item", lifestyleValue: 9, tier: "starter", band: "upgrade", at: 0 },
  { id: "tv", name: "TV", category: "item", lifestyleValue: 10, tier: "starter", band: "upgrade", at: 0.3 },
  { id: "gaming-pc", name: "Gaming PC", category: "item", lifestyleValue: 11, tier: "starter", band: "upgrade", at: 0.6 },
  { id: "suit", name: "Designer Suit", category: "item", lifestyleValue: 12, tier: "starter", band: "upgrade", at: 0.95 },
  { id: "silver", name: "Silver Chain", category: "item", lifestyleValue: 14, tier: "semi_pro", band: "upgrade", at: 0.5 },
  { id: "art", name: "Art Piece", category: "item", lifestyleValue: 18, tier: "pro", band: "upgrade", at: 0.35 },
  { id: "gold", name: "Gold Watch", category: "item", lifestyleValue: 20, tier: "pro", band: "upgrade", at: 0.9 },
  { id: "diamond", name: "Diamond Necklace", category: "item", lifestyleValue: 40, tier: "semi_pro", band: "aspirational", at: 0 },
  { id: "rolex", name: "Diamond Rolex", category: "item", lifestyleValue: 62, tier: "pro", band: "aspirational", at: 0.1 },

  // ── Vehicles ─────────────────────────────────────────────────────────
  { id: "bike", name: "Motorbike", category: "vehicle", lifestyleValue: 4, tier: "starter", band: "upgrade", at: 0.15 },
  { id: "car-1", name: "Family Car", category: "vehicle", lifestyleValue: 5, tier: "semi_pro", band: "upgrade", at: 0.15 },
  { id: "car-2", name: "Hatchback", category: "vehicle", lifestyleValue: 12, tier: "pro", band: "upgrade", at: 0.5 },
  { id: "suv", name: "Luxury SUV", category: "vehicle", lifestyleValue: 22, tier: "elite", band: "aspirational", at: 0 },
  { id: "car-3", name: "Sports Car", category: "vehicle", lifestyleValue: 30, tier: "world_class", band: "aspirational", at: 0.2 },
  { id: "classic", name: "Classic Car", category: "vehicle", lifestyleValue: 42, tier: "pro", band: "endgame", at: 1 },
  { id: "car-4", name: "Supercar", category: "vehicle", lifestyleValue: 60, tier: "elite", band: "endgame", at: 0.1 },
  { id: "jet", name: "Private Jet", category: "vehicle", lifestyleValue: 120, tier: "world_class", band: "endgame", at: 0.6 },

  // ── Property ─────────────────────────────────────────────────────────
  { id: "flat-1", name: "Studio Flat", category: "property", lifestyleValue: 10, tier: "pro", band: "upgrade", at: 1 },
  { id: "flat-2", name: "City Apartment", category: "property", lifestyleValue: 25, tier: "semi_pro", band: "aspirational", at: 0.1 },
  { id: "penthouse", name: "Penthouse", category: "property", lifestyleValue: 40, tier: "pro", band: "aspirational", at: 0.5 },
  { id: "stable", name: "Horse Stable", category: "property", lifestyleValue: 45, tier: "elite", band: "aspirational", at: 0.5 },
  { id: "house-1", name: "Suburban House", category: "property", lifestyleValue: 55, tier: "world_class", band: "aspirational", at: 0.6 },
  { id: "villa", name: "Beach Villa", category: "property", lifestyleValue: 75, tier: "world_class", band: "aspirational", at: 1 },
  { id: "house-2", name: "Mansion", category: "property", lifestyleValue: 100, tier: "elite", band: "endgame", at: 0 },
  { id: "estate", name: "Country Estate", category: "property", lifestyleValue: 140, tier: "elite", band: "endgame", at: 0.5 },
  { id: "island", name: "Private Island", category: "property", lifestyleValue: 250, tier: "world_class", band: "endgame", at: 1 },
];

export const LIFESTYLE_ITEMS_DEFAULT: OwnedItem[] = LIFESTYLE_SPECS.map((spec) => {
  return {
    id: spec.id,
    name: spec.name,
    category: spec.category,
    price: bandPrice(spec.tier, spec.band, spec.at),
    lifestyleValue: spec.lifestyleValue,
  };
});

// ═══════════════════════════════════════════════════════════════════════
//  FIVE LEVELS OF EVERYTHING (Mikey, 27 Sep 2026)
// ═══════════════════════════════════════════════════════════════════════
//
// Every boot and every lifestyle item comes in five levels, one per money
// rung: level 1 is priced for National League wages (Starter), level 5 for
// the Premier League (World Class). Each level is priced in that rung's own
// band, so it costs about the same number of weeks of THAT level's money.
//
// An item's existing entry is its level at its own rung (a Phone is level 1,
// a Private Jet level 5), with the same id as before, so old saves and
// everything that looks items up by id still work. The other levels get ids
// like "phone-l3". A few lifestyle prices are nudged up so that, within one
// level, a better item never costs less.
//
// A level up is worth more: boots ×1.25 on each stat per level, lifestyle
// ×1.4 status (fame) per level. Abilities (NS-Swerve's curve, NS-Maestro's
// Touch Mode) come with every level of those boots.

export const SHOP_LEVEL_COUNT = 5;
const BOOT_STAT_STEP = 1.25;
const LIFESTYLE_VALUE_STEP = 1.4;

/** Which level an item's own rung is. */
export function levelOfTier(tier: ShopTierId): number {
  return SHOP_TIER_ORDER.indexOf(tier) + 1;
}
function tierOfLevel(level: number): ShopTierId {
  return SHOP_TIER_ORDER[Math.max(0, Math.min(SHOP_LEVEL_COUNT - 1, level - 1))];
}
export function levelItemId(baseId: string, level: number, ownLevel: number): string {
  return level === ownLevel ? baseId : `${baseId}-l${level}`;
}

export const BOOT_LEVELS: Boot[] = BOOT_SPECS.flatMap((spec) => {
  const own = levelOfTier(spec.tier);
  const base = BOOTS_CATALOGUE_DEFAULT.find((b) => b.id === spec.id)!;
  return Array.from({ length: SHOP_LEVEL_COUNT }, (_, i) => {
    const level = i + 1;
    if (level === own) return { ...base, level, baseId: spec.id };
    const tier = tierOfLevel(level);
    const band = bandPrice(tier, "upgrade", spec.at);
    const price = spec.priceFactor ? Math.round((band * spec.priceFactor) / 5) * 5 : band;
    const k = Math.pow(BOOT_STAT_STEP, level - own);
    const stat = (v: number) => Math.max(1, Math.round(v * k));
    return {
      id: levelItemId(spec.id, level, own),
      name: spec.name,
      level,
      baseId: spec.id,
      pace: stat(spec.pace),
      power: stat(spec.power),
      technique: stat(spec.technique),
      // Every level lasts as long as the boot's own level: a cheaper level
      // lasting longer read as backwards (level 1 of NS-Galaxy was 105
      // matches, level 5 twelve).
      matches: base.matches,
      price,
      ...(spec.curve ? { curve: true } : {}),
      ...(spec.extraTouch ? { extraTouch: true } : {}),
    } as Boot;
  });
});

/**
 * The top levels of Style cost far more (Mikey, 29 Sep 2026: "the level five
 * should be an incredible amount … something you try to earn throughout the
 * game"). Level 5 is multiplied so the Private Island costs exactly ★10m, and
 * every other level-5 item by the same factor; level 4 so the island is
 * about ★5m; level 3 a bit, so the steps between levels stay even-ish.
 * Levels 1-2 unchanged. A Premier League earner on ★40k a week (wage +
 * bonuses + sponsors) takes about 5 seasons to afford the island.
 */
const ISLAND_L5_TARGET = 10_000_000;
const ISLAND_L5_BAND = bandPrice("world_class", "endgame", 1); // the island's level-5 price before the multiplier
export const LIFESTYLE_LEVEL_PRICE_MULT: Record<number, number> = {
  3: 4,
  4: 12,
  5: ISLAND_L5_TARGET / ISLAND_L5_BAND,
};

/**
 * THE PHONE IS ONE ITEM (Harry, 1 Oct 2026, P103: "I don't think the phone
 * needs five levels … it should be there as the first style unlock. It's the
 * first thing you have to buy, and it's like 800, and it's just like an
 * iPhone. Don't call it iPhone, but everyone will know what that is. Then
 * maybe it does last two seasons and then you need a new one"). A utility,
 * not a status ladder: one level, ★800, two seasons (fame.ts), then a new one.
 */
/** What the shop sells the phone for. The base catalogue above keeps its band
 *  price (tests/star/economy.mts holds that ladder); the shop sells LIFESTYLE_LEVELS.
 *  ★800 was about 23 weeks of non-league wages (~★25 a week) for the first
 *  thing you buy; Harry, 1 Oct 2026: "lower the phone price". ★150 ≈ 6 weeks. */
export const PHONE_PRICE = 150;
const SINGLE_LEVEL = new Set(["phone"]);

export const LIFESTYLE_LEVELS: OwnedItem[] = (() => {
  const out: OwnedItem[] = LIFESTYLE_SPECS.flatMap((spec) => {
    const own = levelOfTier(spec.tier);
    return Array.from({ length: SINGLE_LEVEL.has(spec.id) ? 1 : SHOP_LEVEL_COUNT }, (_, i) => {
      const level = i + 1;
      return {
        id: levelItemId(spec.id, level, own),
        name: spec.name,
        category: spec.category,
        level,
        baseId: spec.id,
        price: Math.round((bandPrice(tierOfLevel(level), spec.band, spec.at) * (LIFESTYLE_LEVEL_PRICE_MULT[level] ?? 1)) / 5) * 5,
        lifestyleValue: Math.max(1, Math.round(spec.lifestyleValue * Math.pow(LIFESTYLE_VALUE_STEP, level - own))),
      };
    });
  });
  // Within one category and one level, a thing worth more never costs less —
  // the same rule the base catalogue is held to (tests/star/economy.mts).
  for (const cat of ["item", "vehicle", "property"] as const) {
    for (let level = 1; level <= SHOP_LEVEL_COUNT; level++) {
      const row = out.filter((o) => o.category === cat && o.level === level)
        .sort((a, b) => a.lifestyleValue - b.lifestyleValue || a.price - b.price);
      for (let j = 1; j < row.length; j++) {
        const prev = row[j - 1], cur = row[j];
        if (cur.lifestyleValue > prev.lifestyleValue && cur.price <= prev.price) cur.price = Math.ceil((prev.price * 1.05) / 5) * 5;
        if (cur.lifestyleValue === prev.lifestyleValue && cur.price < prev.price) cur.price = prev.price;
      }
    }
  }
  // Set after the ladder above, so the phone's price does not drag every
  // other gadget up with it.
  for (const o of out) if (o.baseId === "phone") o.price = PHONE_PRICE;
  return out;
})();

// ═══════════════════════════════════════════════════════════════════════
//  ONE OF EACH: what the shop sells (Harry, 28 Nov 2026)
// ═══════════════════════════════════════════════════════════════════════
//
// "Instead of 5 tiers of every item, 1 for a lot of them, just DIFFERENT items that cost more or less."
//
// 33 things, one price each, on ONE ladder: dearer always means more fame, whatever aisle it is in. It was 161
// price tags (33 families, five levels each), where a level 5 Music Player cost £5,075 and a level 1 Supercar less
// than a Studio Flat. The ladder follows what each league pays (V17): the Studio Flat is League One money, the City
// Apartment and the Penthouse are Championship money, a house takes a Premier League wage, and the estate, the jet
// and the island are things you save for over years. Boots and cans are not on it: they wear out and follow your wage.
//
// The five-level list above stays for careers that already own something from it: it keeps its name, its look and
// its fame, and it can be swapped for the new one when that is worth more (`ownsAsGood`).
//
// `look` (1 to 5) is only how grand the thing looks: the 3D body, the garden, the drive and the stories read it from
// `level`, the way they always have. It also matches the shop's picture (public/star/shop2d/one/): the black
// smartwatch, the platinum watch, the navy suit.
export const ONE_SUFFIX = "-one";

interface OneSpec { base: string; name: string; category: OwnedItem["category"]; price: number; fame: number; look: number }

const ONE_OF_EACH: OneSpec[] = [
  // pocket money (non-league and League Two)
  { base: "cap", name: "Club Cap", category: "item", price: 90, fame: 2, look: 2 },
  { base: "shades", name: "Sunglasses", category: "item", price: 140, fame: 3, look: 2 },
  { base: "phone", name: "Phone", category: "item", price: PHONE_PRICE, fame: 4, look: 1 },
  { base: "headphones", name: "Headphones", category: "item", price: 220, fame: 5, look: 2 },
  { base: "music", name: "Speakers", category: "item", price: 320, fame: 6, look: 3 },
  { base: "console", name: "Games Console", category: "item", price: 450, fame: 7, look: 3 },
  { base: "smartwatch", name: "Smartwatch", category: "item", price: 650, fame: 8, look: 1 },
  { base: "tablet", name: "Tablet", category: "item", price: 900, fame: 9, look: 3 },
  { base: "silver", name: "Silver Chain", category: "item", price: 1_500, fame: 10, look: 3 },
  { base: "tv", name: "Big TV", category: "item", price: 2_000, fame: 11, look: 3 },
  // a season's saving in League One
  { base: "bike", name: "Motorbike", category: "vehicle", price: 2_700, fame: 12, look: 1 },
  { base: "gaming-pc", name: "Gaming PC", category: "item", price: 3_500, fame: 13, look: 4 },
  { base: "suit", name: "Designer Suit", category: "item", price: 5_000, fame: 14, look: 4 },
  { base: "car-2", name: "Hatchback", category: "vehicle", price: 8_000, fame: 16, look: 1 },
  { base: "flat-1", name: "Studio Flat", category: "property", price: 10_000, fame: 18, look: 2 },
  // Championship money
  { base: "car-1", name: "Family Car", category: "vehicle", price: 14_000, fame: 20, look: 2 },
  { base: "art", name: "Painting", category: "item", price: 20_000, fame: 22, look: 3 },
  { base: "flat-2", name: "City Apartment", category: "property", price: 35_000, fame: 26, look: 3 },
  { base: "suv", name: "Luxury SUV", category: "vehicle", price: 45_000, fame: 30, look: 3 },
  { base: "gold", name: "Gold Watch", category: "item", price: 60_000, fame: 34, look: 3 },
  { base: "penthouse", name: "Penthouse", category: "property", price: 90_000, fame: 38, look: 4 },
  { base: "classic", name: "Classic Car", category: "vehicle", price: 120_000, fame: 42, look: 3 },
  // Premier League money
  { base: "diamond", name: "Diamond Necklace", category: "item", price: 180_000, fame: 48, look: 5 },
  { base: "car-3", name: "Sports Car", category: "vehicle", price: 250_000, fame: 55, look: 4 },
  { base: "stable", name: "Horse Stable", category: "property", price: 350_000, fame: 62, look: 3 },
  { base: "house-1", name: "Gated House", category: "property", price: 450_000, fame: 70, look: 4 },
  { base: "rolex", name: "Iced Watch", category: "item", price: 600_000, fame: 80, look: 5 },
  { base: "car-4", name: "Supercar", category: "vehicle", price: 900_000, fame: 92, look: 5 },
  // things you save for over years
  { base: "villa", name: "Beach Villa", category: "property", price: 1_300_000, fame: 110, look: 3 },
  { base: "house-2", name: "Mansion", category: "property", price: 2_500_000, fame: 130, look: 4 },
  { base: "estate", name: "Country Estate", category: "property", price: 5_000_000, fame: 160, look: 4 },
  { base: "jet", name: "Private Jet", category: "vehicle", price: 7_000_000, fame: 200, look: 5 },
  { base: "island", name: "Private Island", category: "property", price: 10_000_000, fame: 250, look: 5 },
];

export const SHOP_ITEMS_DEFAULT: OwnedItem[] = ONE_OF_EACH.map((o) => ({
  id: `${o.base}${ONE_SUFFIX}`, name: o.name, category: o.category, level: o.look, baseId: o.base, price: o.price, lifestyleValue: o.fame,
}));

/** From the one-of-each list (its own name and price), not one of the old five levels. */
export function isOneOfEach(x: { id: string }): boolean {
  return x.id.endsWith(ONE_SUFFIX);
}

/**
 * A thing won on the Star Pass (lib/star/passThings.ts: "car-3-pass"). It is its own item beside anything you
 * bought, it never wears out, and nothing you buy takes its place.
 */
export const PASS_SUFFIX = "-pass";
export function isPassGift(x: { id: string }): boolean {
  return x.id.endsWith(PASS_SUFFIX);
}

/** A thing at the top of the range: £100,000 or more. An old save's level 5 still counts. A Star Pass prize never
 *  does: it was paid for in star points, so it must not pay star points back. */
export const TOP_THING_PRICE = 100_000;
export function isTopThing(x: Pick<OwnedItem, "id" | "level" | "price">): boolean {
  if (isPassGift(x)) return false;
  return isOneOfEach(x) ? x.price >= TOP_THING_PRICE : x.level === 5;
}

/**
 * Do you already have this, or something as good in its place? One rule for the shop's page and the buying itself.
 * Old levels keep their own rule (the same level or a lower one is not for sale). A new thing counts as owned when
 * what you have is worth as much fame, so an old Track Racer is never swapped for a plainer car, and an old Rusty
 * Kit Car can be. Worn out counts as not having it.
 */
export function ownsAsGood(mine: OwnedItem | undefined, item: OwnedItem): boolean {
  if (!mine || mine.seasonsLeft === 0) return false;
  if (mine.id === item.id) return true;
  if (isOneOfEach(item) || isOneOfEach(mine) || isPassGift(mine)) return mine.lifestyleValue >= item.lifestyleValue;
  const level = mine.level ?? LIFESTYLE_LEVELS.find((l) => l.id === mine.id)?.level ?? 0;
  return level > 0 && (item.level ?? 0) <= level;
}

/** The item or boot a level entry is a level of. */
export function baseIdOf(x: { id: string; baseId?: string }): string {
  return x.baseId ?? x.id;
}

/** Which of your things of one kind counts: a working one before a worn-out one, then the one worth more. (You can
 *  have a bought car and the same kind won on the Star Pass.) */
export function mineOf(owned: readonly OwnedItem[] | undefined, base: string): OwnedItem | undefined {
  return (owned ?? []).filter((o) => baseIdOf(o) === base)
    .sort((a, b) => Number(b.seasonsLeft !== 0) - Number(a.seasonsLeft !== 0) || b.lifestyleValue - a.lifestyleValue)[0];
}

/** Your things once `item` is bought: it takes the place of what you bought before of its kind. A prize stays. */
export function afterBuying(owned: readonly OwnedItem[] | undefined, item: OwnedItem): OwnedItem[] {
  const base = baseIdOf(item);
  return [...(owned ?? []).filter((o) => baseIdOf(o) !== base || isPassGift(o)), item];
}

/** Every catalogue's specs, by item id — the tiering the shop UI groups on
 *  and the thing `tests/star/economy.mts` holds every price to. Built from
 *  the same spec arrays the prices themselves come from, so the two can
 *  never disagree about which band an entry was priced in. */
export const PRICE_SPECS: Record<string, Record<string, PriceSpec>> = {
  boots: Object.fromEntries(
    BOOT_SPECS.map((s) => [s.id, { tier: s.tier, band: "upgrade" as PriceBandId, at: s.at }]),
  ),
  lifestyle: Object.fromEntries(
    LIFESTYLE_SPECS.map((s) => [s.id, { tier: s.tier, band: s.band, at: s.at }]),
  ),
  // The other four levels of each, priced in their own level's rung.
  bootLevels: Object.fromEntries(BOOT_SPECS.flatMap((s) => {
    const own = levelOfTier(s.tier);
    return [1, 2, 3, 4, 5].filter((l) => l !== own).map((l) => [levelItemId(s.id, l, own), { tier: tierOfLevel(l), band: "upgrade" as PriceBandId, at: s.at }]);
  })),
  lifestyleLevels: Object.fromEntries(LIFESTYLE_SPECS.flatMap((s) => {
    const own = levelOfTier(s.tier);
    return [1, 2, 3, 4, 5].filter((l) => l !== own).map((l) => [levelItemId(s.id, l, own), { tier: tierOfLevel(l), band: s.band, at: s.at }]);
  })),
};

/** Which tier an item belongs to, for the shop's own grouping. Falls back
 *  to the cheapest tier for an id the catalogue no longer has — a saved
 *  career can be carrying an item that has since been renamed away. */
export function shopTierOf(catalogue: "boots" | "lifestyle", id: string): ShopTierId {
  return PRICE_SPECS[catalogue]?.[id]?.tier ?? "starter";
}
