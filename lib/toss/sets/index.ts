/** One line a world. (The picture has its own table: components/toss/worlds/index.ts) */
import type { SetId } from "../types";
import type { SetRules } from "./rules";
import { GARDEN_RULES } from "./garden";
import { PLAYGROUND_RULES } from "./playground";
import { STREET_RULES } from "./street";

export const SETS: { [K in SetId]?: SetRules } = {
  garden: GARDEN_RULES,
  street: STREET_RULES,
  playground: PLAYGROUND_RULES,
};
export type { SetRules };
