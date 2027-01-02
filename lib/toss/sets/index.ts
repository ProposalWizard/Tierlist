/** One line a world. (The picture has its own table: components/toss/worlds/index.ts) */
import type { SetId } from "../types";
import type { SetRules } from "./rules";
import { DAM_RULES } from "./dam";
import { GARDEN_RULES } from "./garden";
import { HALL_RULES } from "./hall";
import { MOON_RULES } from "./moon";
import { PLAYGROUND_RULES } from "./playground";
import { ROOF_RULES } from "./rooftops";
import { STADIUM_RULES } from "./stadium";
import { STREET_RULES } from "./street";

export const SETS: { [K in SetId]?: SetRules } = {
  garden: GARDEN_RULES,
  street: STREET_RULES,
  playground: PLAYGROUND_RULES,
  rooftops: ROOF_RULES,
  stadium: STADIUM_RULES,
  dam: DAM_RULES,
  moon: MOON_RULES,
  hall: HALL_RULES,
};
export type { SetRules };
