/** The picture of every world that is built: one line each. (The rules have their own table: lib/toss/sets/index.ts) */
import type { SetId } from "../../../lib/toss/types";
import type { WorldArt } from "./art";
import { GARDEN_ART } from "./garden";
import { PLAYGROUND_ART } from "./playground";
import { STREET_ART } from "./street";

export const ART: { [K in SetId]?: WorldArt } = {
  garden: GARDEN_ART, street: STREET_ART, playground: PLAYGROUND_ART,
};
export type { WorldArt };
