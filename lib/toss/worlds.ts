/** The journey: garden to dam. A world with no levels yet is a silhouette on the map. */
import { DAM_LEVELS } from "./levels/dam";
import { GARDEN_LEVELS } from "./levels/garden";
import { MOON_LEVELS } from "./levels/moon";
import { PLAYGROUND_LEVELS } from "./levels/playground";
import { ROOFTOP_LEVELS } from "./levels/rooftops";
import { STADIUM_LEVELS } from "./levels/stadium";
import { STREET_LEVELS } from "./levels/street";
import { hung } from "./hang";
import { hide as secret } from "./secrets";
import type { Level, SetId } from "./types";

/** A level marked `held` is still being built: it stays out of the game. The tools see it with TOSS_ALL=1 (a page: `__TOSS_ALL = 1` before it loads). */
const G = globalThis as unknown as { __TOSS_GAME?: unknown; __TOSS_ALL?: unknown; __TOSS_EVERY?: unknown; process?: { env?: Record<string, string | undefined> } }, ALL = !!(G.__TOSS_ALL || G.process?.env?.TOSS_ALL), shown = (l: Level) => ALL || !l.held;
const hide = (l: Level) => hung(secret(l));
export interface World { id: SetId; name: string; levels: Level[]; /** not on the way: it opens when every star and every hidden thing in the others has been found (save.ts) */ secret?: true; /** stars from the rest of this world that open its last level, the huge one. Enough for somebody who takes one or two a level, or nearly */ lock?: number }
export const WORLDS: World[] = [
  { id: "garden", name: "Back Garden", levels: GARDEN_LEVELS.map(hide), lock: 18 },
  { id: "playground", name: "Playground", levels: PLAYGROUND_LEVELS.map(hide), lock: 21 },
  { id: "street", name: "The Street", levels: STREET_LEVELS.filter(shown).map(hide), lock: 18 },
  { id: "rooftops", name: "Rooftops", levels: ROOFTOP_LEVELS.filter(shown).map(hide), lock: 14 },
  { id: "stadium", name: "The Stadium", levels: STADIUM_LEVELS.filter(shown).map(hide), lock: 16 },
  { id: "dam", name: "The Dam", levels: DAM_LEVELS.filter(shown).map(hide), lock: 17 },
  { id: "moon", name: "The Moon", secret: true, levels: MOON_LEVELS.map(hide), lock: 13 },
];
export const LEVELS: Level[] = WORLDS.flatMap((w) => w.levels);
export const worldOf = (l: Level) => WORLDS.findIndex((w) => w.id === l.set);

/** While we are building: every world that exists can be played at once. In the app (which sets `__TOSS_GAME`) each one opens when the last level of the one before has been landed. */
export const ALL_OPEN = !G.__TOSS_GAME;
/** The test pages only (they set this themselves): every single level is open, so any of them can be tried at once. Never the site or the app. */
export const EVERY_LEVEL = ALL_OPEN && !!G.__TOSS_EVERY;
/** The world after this one on the way, if it has been built. */
export const after = (w: number): number => { for (let i = w + 1; i < WORLDS.length; i++) if (!WORLDS[i].secret && WORLDS[i].levels.length) return WORLDS[w]?.secret ? -1 : i; return -1; };
/** The rule before the last levels were locked: this many stars in one world opened the next. Whoever had them keeps what they opened (save.ts). */
export const OLD_GATE = 8;
