/**
 * WHAT YOU WEAR — the wardrobe in your 3D home (Harry, 9 Oct 2026: "imagine
 * you actually had your current house with all your stuff and that's where
 * you change clothes"; earlier: "normal clothes when you're not walking into
 * the training area").
 *
 * Three rails: casual sets, your club kits, your boots. What you pick is saved
 * on the career (`CareerState.outfit`, types.ts). The garden and the 3D shop
 * show the casual set when you last picked one; the training pitch, the match
 * and anything that is football always show the kit.
 *
 * The casual sets are the human body's own outfits (lib/star/human3d/human.ts:
 * "tracksuit", "casual", "shirt", "quarterzip", "coat"), recoloured. Pure:
 * tested in tests/star/home3d.mts. The 3D side is ./wear.ts.
 */
import type { CareerState } from "../types";
import type { Outfit, HumanSpec } from "../human3d/human";
import { baseIdOf, isPassGift } from "../shopDefaults";
import { BOOT_COLOURS } from "../shop3d/catalogue";
import { bootLookOf, PLAIN_BOOTS, wornExtras, designerSuitLevel, designerSuitColours, BODY_SLOTS, DEFAULT_OUTFIT, NIGHT_SUIT, nightSuitOf, type BootLook, type AccessoryLook, type ExtrasChoice } from "../wearables";
import { paintOf } from "../passThings";

export type CasualId = "hoodie" | "tee" | "shirt" | "tracksuit" | "coat" | "designer" | "night";
export type KitId = "home" | "away";
export type OutfitChoice = NonNullable<CareerState["outfit"]>;

export interface Kit2 { shirt: string; trim: string }

export interface CasualSet {
  id: CasualId;
  label: string;
  /** One short line for the card. */
  line: string;
  /** The human body's outfit it is. */
  outfit: Outfit;
  /** Its colours (the club tracksuit and the coat's scarf take the club's). */
  colours: (kit: Kit2) => NonNullable<HumanSpec["colours"]>;
  /** A coat scarf. */
  scarf?: boolean;
  /** The swatch on the card and the colour of the garment on the rail. */
  swatch: (kit: Kit2) => [string, string];
}

export const CASUAL_SETS: CasualSet[] = [
  {
    id: "hoodie", label: "Hoodie & joggers", line: "Grey hoodie, dark joggers, trainers", outfit: "tracksuit",
    colours: () => ({ main: "#7a7f87", second: "#7a7f87", accent: "#6b7079", trousers: "#2e3138", shoes: "#f2f2ef" }),
    swatch: () => ["#7a7f87", "#2e3138"],
  },
  {
    id: "tee", label: "Tee & jeans", line: "White tee, blue jeans, trainers", outfit: "casual",
    colours: () => ({ main: "#f1efe9", second: "#f1efe9", accent: "#d9d4ca", trousers: "#34507a", shoes: "#f2f2ef" }),
    swatch: () => ["#f1efe9", "#34507a"],
  },
  {
    id: "shirt", label: "Shirt & chinos", line: "Pale blue shirt, sand chinos, brown shoes", outfit: "shirt",
    colours: () => ({ main: "#c9d7ea", second: "#c9d7ea", accent: "#8aa1c2", trousers: "#b79b6e", shoes: "#4a2c1a" }),
    swatch: () => ["#c9d7ea", "#b79b6e"],
  },
  {
    id: "tracksuit", label: "Club tracksuit", line: "Your club's colours, zip top", outfit: "quarterzip",
    colours: (k) => ({ main: k.shirt, second: k.trim, accent: k.trim, trousers: k.shirt, shoes: "#f2f2ef" }),
    swatch: (k) => [k.shirt, k.trim],
  },
  {
    id: "coat", label: "Smart coat", line: "Navy coat, white shirt, club scarf", outfit: "coat", scarf: true,
    colours: (k) => ({ main: "#1f2a44", second: "#f4f4f2", accent: "#8a1d2c", trousers: "#2a2d34", shoes: "#16110e", scarf: k.shirt }),
    swatch: () => ["#1f2a44", "#2a2d34"],
  },
];

// No choice yet: casual off the pitch (Harry, 21 Nov 2026, the cloth clothes in houses; "why would someone … be
// wearing … a football kit … that doesn't make sense"). Was the kit. Training and the match always show the kit.
/**
 * The Designer Suit from the shop (lib/star/wearables.ts): a suit with a tie, its colours by the best level you
 * own. Only on the rail when you own one; a saved choice of it falls back to the hoodie once it is gone.
 */
export function designerSet(level: number): CasualSet {
  const c = designerSuitColours(level);
  return {
    id: "designer", label: "Designer suit", line: "From the shop: suit, shirt and tie", outfit: "coat",
    colours: () => ({ main: c.coat, second: c.shirt, accent: c.tie, trousers: c.trousers, shoes: "#16110e", scarf: c.tie }),
    swatch: () => [c.coat, c.trousers],
  };
}
/** The Golden Ball Night Suit (the Star Pass, level 86; lib/star/passThings.ts): a black dinner suit. Also what you
 *  wear on the night itself (components/star/BallonDorNight.tsx). */
export const NIGHT_SET: CasualSet = {
  id: "night", label: "Golden Ball Night Suit", line: "Black dinner suit, white shirt, black tie", outfit: "coat",
  colours: () => ({ main: NIGHT_SUIT.coat, second: NIGHT_SUIT.shirt, accent: NIGHT_SUIT.tie, trousers: NIGHT_SUIT.trousers, shoes: NIGHT_SUIT.shoes, scarf: NIGHT_SUIT.tie }),
  swatch: () => [NIGHT_SUIT.coat, NIGHT_SUIT.trousers],
};

/** The Clothes rail: the five sets, and each suit you own. */
export function casualSetsFor(career: Pick<CareerState, "ownedItems">): CasualSet[] {
  const lv = designerSuitLevel(career);
  return [...CASUAL_SETS, ...(lv > 0 ? [designerSet(lv)] : []), ...(nightSuitOf(career) ? [NIGHT_SET] : [])];
}

export { DEFAULT_OUTFIT };

export function casualSet(id: string | undefined): CasualSet {
  return CASUAL_SETS.find((s) => s.id === id) ?? CASUAL_SETS[0];
}

/** The saved choice, tidied (an unknown casual id falls back to the hoodie; Extras keep only short ids). */
export function outfitOf(career: Pick<CareerState, "outfit">): OutfitChoice {
  const o = career.outfit;
  if (!o) return { ...DEFAULT_OUTFIT };
  const extras: ExtrasChoice = {};
  for (const k of BODY_SLOTS) { const v = o.extras?.[k]; if (typeof v === "string" && v.length > 0 && v.length <= 40) extras[k] = v; }
  return {
    wear: o.wear === "casual" ? "casual" : "kit",
    casual: o.casual === "designer" || o.casual === "night" ? o.casual : casualSet(o.casual).id,
    kit: o.kit === "away" ? "away" : "home",
    boots: o.boots === "plain" ? "plain" : "own",
    ...(Object.keys(extras).length ? { extras } : {}),
  };
}

/** The career with this choice saved (a new object; nothing else changes). */
export function withOutfit<C extends Pick<CareerState, "outfit">>(career: C, choice: Partial<OutfitChoice>): C {
  const next = { ...outfitOf(career), ...choice };
  return { ...career, outfit: outfitOf({ outfit: next }) };
}

/** Where you are: what you wear there follows from the choice. */
export type Place = "home" | "garden" | "shop" | "casino" | "training";

/** What to dress the 3D player in. `extras`: the watches, chains and the rest on the body (wearables.ts). */
export type Worn =
  | { kind: "kit"; kit: KitId; boots: string; bootLook?: BootLook; extras?: AccessoryLook[] }
  | { kind: "casual"; set: CasualSet; extras?: AccessoryLook[] };

/** The boot colour on your feet: your current boot's, or plain black. */
export function bootColourOf(career: Pick<CareerState, "currentBoot">, boots: "plain" | "own" | undefined): string {
  if (boots === "plain") return "#141416";
  const b = career.currentBoot;
  if (!b) return "#141416";
  return BOOT_COLOURS[baseIdOf(b)] ?? "#141416";
}

/**
 * What you wear at a place. In the home you wear what you last picked. In the
 * garden, the shop and the casino: the casual set if you last picked one, else the kit.
 * At training: always the kit.
 */
export function wornAt(career: Pick<CareerState, "outfit" | "currentBoot"> & Partial<Pick<CareerState, "ownedItems">>, place: Place, unsold?: string[]): Worn {
  const o = outfitOf(career);
  const bootLook = o.boots === "plain" ? { ...PLAIN_BOOTS } : bootLookOf(career.currentBoot);
  const kit: Worn = { kind: "kit", kit: o.kit, boots: bootColourOf(career, o.boots), bootLook };
  // training is football: kit and boots, nothing on the wrist or neck
  if (place === "training") return kit;
  const extras = wornExtras({ ownedItems: career.ownedItems ?? [] }, o.extras, unsold);
  if (o.wear !== "casual") return { ...kit, extras };
  // (a suit you no longer own falls back to the hoodie)
  const set = casualSetsFor({ ownedItems: career.ownedItems ?? [] }).find((s) => s.id === o.casual) ?? casualSet("hoodie");
  return { kind: "casual", set, extras };
}

/** The boots on the wardrobe shelf: plain ones always, and the pair you own now. */
export interface BootChoice { id: "plain" | "own"; label: string; colour: string; model: string | null }

/** The shop's boot families → the home's light copy of its generated model (tools/home3d/make_lods.mjs). */
export const BOOT_LOD: Record<string, string> = {
  starter: "/star/home3d/boot-starter-lod.glb", speed: "/star/home3d/boot-speed-lod.glb",
  control: "/star/home3d/boot-control-lod.glb", curl: "/star/home3d/boot-classic-lod.glb",
  power: "/star/home3d/boot-power-lod.glb", elite: "/star/home3d/boot-elite-lod.glb",
  maestro: "/star/home3d/boot-maestro-lod.glb",
};

export function bootChoices(career: Pick<CareerState, "currentBoot">): BootChoice[] {
  const out: BootChoice[] = [{ id: "plain", label: "Plain black", colour: "#141416", model: BOOT_LOD.starter }];
  const b = career.currentBoot;
  if (b && b.id) {
    const base = baseIdOf(b);
    out.push({ id: "own", label: b.matches > 0 ? `${b.name} · ${b.matches} left` : `${b.name} (worn out)`, colour: BOOT_COLOURS[base] ?? "#141416", model: BOOT_LOD[base] ?? BOOT_LOD.starter });
  }
  return out;
}

/** The shop's car families → the home's light copy of its generated model (drive window). */
export const CAR_LOD: Record<string, string> = {
  "car-1": "/star/home3d/car-family-lod.glb", "car-2": "/star/home3d/car-hatch-lod.glb",
  suv: "/star/home3d/car-suv-lod.glb", "car-3": "/star/home3d/car-sports-lod.glb",
  classic: "/star/home3d/car-classic-lod.glb", "car-4": "/star/home3d/car-super-lod.glb",
};
/** Each car's real length, metres (as the shop stands them: shop3d/scene.ts CAR_H_LENGTH). */
export const CAR_LENGTH: Record<string, number> = { "car-1": 4.3, "car-2": 4.1, suv: 4.95, "car-3": 4.35, classic: 4.5, "car-4": 4.6 };

/** The shop's car families, the grandest first. */
export const CAR_ORDER = ["car-4", "car-3", "classic", "suv", "car-1", "car-2"];
/** Your cars, the grandest first: one of each family you bought, and each one you won (its own colour: `paint`). */
export function carsOf(career: Pick<CareerState, "ownedItems">): { id: string; level: number; paint?: string }[] {
  const out: { id: string; level: number; paint?: string }[] = [];
  for (const id of CAR_ORDER) {
    const mine = (career.ownedItems ?? []).filter((it) => baseIdOf(it) === id);
    const bought = mine.filter((it) => !isPassGift(it)), won = mine.filter(isPassGift);
    if (bought.length) out.push({ id, level: Math.max(...bought.map((it) => it.level ?? 1)) });
    for (const it of won) out.push({ id, level: it.level ?? 1, paint: paintOf(it) });
  }
  return out;
}

/** The cars you own that the drive can show (most valuable first), at most `max`. */
export function carsOnDrive(career: Pick<CareerState, "ownedItems">, max: number): { id: string; model: string; length: number; level: number; paint?: string }[] {
  return carsOf(career).slice(0, Math.max(0, max)).map((c) => ({ ...c, model: CAR_LOD[c.id], length: CAR_LENGTH[c.id] ?? 4.3 }));
}
