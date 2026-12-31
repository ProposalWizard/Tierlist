/** The journey: ten worlds, garden to stadium. A world with no levels yet is a silhouette on the map. */
import { GARDEN_LEVELS } from "./levels/garden";
import { MOON_LEVELS } from "./levels/moon";
import { PLAYGROUND_LEVELS } from "./levels/playground";
import { ROOFTOP_LEVELS } from "./levels/rooftops";
import { STREET_LEVELS } from "./levels/street";
import { hide } from "./secrets";
import type { Level, SetId } from "./types";

/** A level marked `held` is still being built: it stays out of the game. The tools see it with TOSS_ALL=1 (a page: `__TOSS_ALL = 1` before it loads). */
const G = globalThis as unknown as { __TOSS_GAME?: unknown; __TOSS_ALL?: unknown; __TOSS_EVERY?: unknown; process?: { env?: Record<string, string | undefined> } }, ALL = !!(G.__TOSS_ALL || G.process?.env?.TOSS_ALL), shown = (l: Level) => ALL || !l.held;
export interface World { id: SetId; name: string; levels: Level[]; /** not on the way: it opens when every star and every hidden thing in the others has been found (save.ts) */ secret?: true }
export const WORLDS: World[] = [
  { id: "garden", name: "Back Garden", levels: GARDEN_LEVELS.map(hide) },
  { id: "playground", name: "Playground", levels: PLAYGROUND_LEVELS.map(hide) },
  { id: "street", name: "The Street", levels: STREET_LEVELS.filter(shown).map(hide) },
  { id: "rooftops", name: "Rooftops", levels: ROOFTOP_LEVELS.filter(shown).map(hide) },
  { id: "pier", name: "The Pier", levels: [] },
  { id: "station", name: "The Station", levels: [] },
  { id: "park", name: "Sunday Park", levels: [] },
  { id: "training", name: "Training Ground", levels: [] },
  { id: "tunnel", name: "The Tunnel", levels: [] },
  { id: "stadium", name: "The Stadium", levels: [] },
  { id: "moon", name: "The Moon", secret: true, levels: MOON_LEVELS.map(hide) },
];
export const LEVELS: Level[] = WORLDS.flatMap((w) => w.levels);
export const worldOf = (l: Level) => WORLDS.findIndex((w) => w.id === l.set);

/** While we are building: every world that exists can be played at once. In the app (which sets `__TOSS_GAME`) each one opens with stars from the last. */
export const ALL_OPEN = !G.__TOSS_GAME;
/** The test pages only (they set this themselves): every single level is open, so any of them can be tried at once. Never the site or the app. */
export const EVERY_LEVEL = ALL_OPEN && !!G.__TOSS_EVERY;
/** Stars in one world that open the next. */
export const GATE = 8;
