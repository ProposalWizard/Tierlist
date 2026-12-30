/** One line a world. (The picture has its own table: components/toss/worlds/index.ts) */
import type { SetId } from "../types";
import type { SetRules } from "./rules";
import { GARDEN_RULES } from "./garden";
import { MOON_RULES } from "./moon";
import { PLAYGROUND_RULES } from "./playground";
import { ROOF_RULES } from "./rooftops";
import { STREET_RULES } from "./street";

export const SETS: { [K in SetId]?: SetRules } = {
  garden: GARDEN_RULES,
  street: STREET_RULES,
  playground: PLAYGROUND_RULES,
  rooftops: ROOF_RULES,
  moon: MOON_RULES,
};
export type { SetRules };
