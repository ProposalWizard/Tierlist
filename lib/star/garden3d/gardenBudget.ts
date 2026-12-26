/**
 * THE GARDEN'S DRAW BUDGET (28 Nov 2026, Mikey's Galaxy S20 lagging in the garden; Harry: "everything
 * including 3D has to run as smoothly as possible in every scenario"). A frame of the garden on
 * Medium (every phone's start) may cost at most this many draw calls and triangles, wherever you
 * stand. The numbers below were measured with scripts/perf3d (the real scene, a 412×915 phone screen
 * at 2.625 pixels per point, an S20 browser name), standing still and walking; tests/star/gardenPlants.mts
 * checks them against the budget. Re-measure after a garden change:
 *   node scripts/perf3d/build.mjs && node scripts/perf3d/serve.mjs &
 *   then the garden in the harness (README: drive.mjs / tiers.mjs), stats() per view.
 */
export const GARDEN_BUDGET = {
  medium: { draws: 90, triangles: 80_000 },
  /** While walking the sun's shadow is redrawn too (only the movers, the kept picture under them). */
  mediumWalking: { draws: 110, triangles: 100_000 },
} as const;

export interface GardenMeasure { view: string; tier: "high" | "medium" | "low"; walking: boolean; draws: number; triangles: number }

/**
 * Before (27 Nov 2026: the old textured trees, instanced per kind, no tight culling), the low-poly
 * try (`facet`, 28 Nov, rejected by Harry: "the textured trees so much better") and after (28 Nov:
 * the textured trees made cheap, ./cardTrees.ts, plus every saving that does not depend on the look).
 */
export const GARDEN_MEASURED: { before: GardenMeasure[]; facet: GardenMeasure[]; after: GardenMeasure[] } = {
  before: [
    { view: "gate", tier: "medium", walking: false, draws: 129, triangles: 110_008 },
    { view: "fountain", tier: "medium", walking: false, draws: 105, triangles: 105_836 },
    { view: "shop", tier: "medium", walking: false, draws: 108, triangles: 106_490 },
    { view: "gate", tier: "medium", walking: true, draws: 241, triangles: 167_506 },
    { view: "shop", tier: "medium", walking: true, draws: 224, triangles: 164_084 },
    { view: "training", tier: "medium", walking: false, draws: 98, triangles: 109_152 },
    { view: "gate", tier: "high", walking: false, draws: 135, triangles: 126_726 },
    { view: "shop", tier: "high", walking: false, draws: 114, triangles: 123_208 },
    { view: "gate", tier: "low", walking: false, draws: 123, triangles: 110_228 },
    { view: "shop", tier: "low", walking: false, draws: 102, triangles: 106_710 },
  ],
  facet: [
    { view: "gate", tier: "medium", walking: false, draws: 86, triangles: 49_360 },
    { view: "fountain", tier: "medium", walking: false, draws: 68, triangles: 43_142 },
    { view: "shop", tier: "medium", walking: false, draws: 48, triangles: 40_922 },
    { view: "training", tier: "medium", walking: false, draws: 54, triangles: 40_114 },
    { view: "gate", tier: "medium", walking: true, draws: 85, triangles: 55_377 },
    { view: "shop", tier: "medium", walking: true, draws: 50, triangles: 46_615 },
  ],
  after: [
    { view: "gate", tier: "medium", walking: false, draws: 86, triangles: 50_516 },
    { view: "fountain", tier: "medium", walking: false, draws: 67, triangles: 42_934 },
    { view: "shop", tier: "medium", walking: false, draws: 47, triangles: 40_994 },
    { view: "training", tier: "medium", walking: false, draws: 55, triangles: 41_148 },
    { view: "gate", tier: "medium", walking: true, draws: 82, triangles: 55_735 },
    { view: "shop", tier: "medium", walking: true, draws: 49, triangles: 46_687 },
    { view: "gate", tier: "high", walking: false, draws: 92, triangles: 67_234 },
    { view: "shop", tier: "high", walking: false, draws: 53, triangles: 58_330 },
    { view: "gate", tier: "low", walking: false, draws: 81, triangles: 44_700 },
    { view: "shop", tier: "low", walking: false, draws: 42, triangles: 39_802 },
  ],
};

/**
 * GARDEN LEVELS (28 Nov 2026, lib/star/garden3d/levelZones.ts): the garden at each level, Medium, the same harness
 * and phone screen as above. `baselineOver`: the garden itself (level 1, the same view) is already over the draw
 * budget there, and the level may not add to it. Re-measure: .tmp-style driver in the build notes (H.garden with
 * opts.levels) or tests/star/gardenLevels.mts's header.
 */
export interface LevelMeasure {
  level: number; view: string; walking: boolean; draws: number; triangles: number;
  /** The garden itself (level 1, the same view) is already this many draws: the level may not add to it. */
  baselineOver?: number;
  /** Over the draw budget, and why (still to fix; the test holds it at this ceiling so it cannot grow). */
  over?: { ceiling: number; why: string };
}
export const GARDEN_LEVELS_MEASURED: LevelMeasure[] = [
  // 28 Nov 2026, second pass (the stable's stall interiors, hay net, lamps and name plate in)
  { level: 1, view: "gate", walking: false, draws: 95, triangles: 53_346, baselineOver: 95 },
  { level: 5, view: "gate", walking: false, draws: 95, triangles: 53_254, baselineOver: 95 },
  { level: 5, view: "gate", walking: true, draws: 97, triangles: 58_191 },
  { level: 2, view: "west wall", walking: false, draws: 49, triangles: 43_676 },
  { level: 5, view: "west wall", walking: false, draws: 60, triangles: 58_904 },
  { level: 2, view: "paddock", walking: false, draws: 34, triangles: 40_940 },
  { level: 5, view: "paddock", walking: false, draws: 38, triangles: 49_660 },
  { level: 5, view: "stable", walking: false, draws: 39, triangles: 55_038 },
  { level: 5, view: "field", walking: false, draws: 26, triangles: 49_188 },
  { level: 5, view: "riding the course", walking: true, draws: 53, triangles: 61_801 },
  { level: 5, view: "riding the course (later)", walking: true, draws: 35, triangles: 51_305 },
  // 28 Nov 2026, the far copy (./farGarden.ts): out past 25 m the garden's still pieces draw from one merged
  // low-detail copy (9 draws near, 6 in the field). Before → after (scripts/perf3d/garden-outside.mjs, stood 6 s,
  // the paddock 120 and field 101 of the first pass were taken from other spots): paddock 86 → 63, field 99 → 80,
  // yard 120 → 74, the lane past the gate 119 → 69; walking in from the paddock 89-163 → 65-77.
  { level: 5, view: "paddock, facing the garden", walking: false, draws: 63, triangles: 76_019 },
  { level: 5, view: "field, facing the garden", walking: false, draws: 80, triangles: 73_258 },
  { level: 5, view: "yard, facing the garden", walking: false, draws: 74, triangles: 78_669 },
  { level: 5, view: "lane past the west gate, facing the garden", walking: false, draws: 69, triangles: 79_793 },
  { level: 5, view: "walking in from the paddock to the gate", walking: true, draws: 77, triangles: 85_950 },
];

/** The rider on the saddle, measured on the one body (scripts/perf3d H.rider → rideHorse.ts riderCheck), metres. */
export const RIDER_MEASURED = { kneeOut: [0.089, 0.087], footOut: [0.027, 0.04], ironGap: [0.076, 0.095], hipsOverSeat: 0 };

/**
 * EACH LEVEL'S FIRST VIEW, OLD AND NEW (26 Dec 2026: draws, triangles; the bare scene, Medium, settled; upright 390x844, wide 844x390).
 * Harry's rule: no level heavier than the garden it replaced. 4 and 5: the old garden stood at the same spot. 2 and 3: the old one
 * opened at the front gate, so that is what it is held to. tests/star/gardenWeight.mts.
 */
export const GARDEN_FIRST_VIEW: { level: number; screen: "upright" | "wide"; old: [number, number]; now: [number, number] }[] = [
  { level: 2, screen: "upright", old: [97, 54_345], now: [41, 39_108] }, { level: 2, screen: "wide", old: [176, 152_371], now: [57, 60_169] },
  { level: 3, screen: "upright", old: [97, 54_345], now: [32, 38_197] }, { level: 3, screen: "wide", old: [176, 158_251], now: [36, 33_701] },
  { level: 4, screen: "upright", old: [25, 50_567], now: [29, 39_273] }, { level: 4, screen: "wide", old: [29, 50_881], now: [33, 39_587] },
  { level: 5, screen: "upright", old: [26, 44_861], now: [30, 33_855] }, { level: 5, screen: "wide", old: [57, 61_623], now: [64, 58_210] },
];
