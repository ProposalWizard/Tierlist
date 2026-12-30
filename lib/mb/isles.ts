/** lib/mb/isles.ts — worlds 3 and 4 in order: the Sunny Isles (sands.ts) and the Snow Peaks (frost.ts), with their two great moments from moments.ts. */
import { turtle, avalanche } from "./moments"; import type { Level } from "./make";
import { beach, cliffs, coral, lighthouse, mill, shell, ship } from "./sands"; import { blizzard, cablecar, crystal, frostpalace, icicles, lake, snowfall } from "./frost";
export const ISLES = (): Level[] => [beach(), turtle(), coral(), cliffs(), ship(), mill(), lighthouse(), shell(), snowfall(), lake(), icicles(), cablecar(), avalanche(), crystal(), blizzard(), frostpalace()];
