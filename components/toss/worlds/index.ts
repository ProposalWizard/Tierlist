/** The picture of every world that is built: one line each. (The rules have their own table: lib/toss/sets/index.ts) */
import type { SetId } from "../../../lib/toss/types";
import type { WorldArt } from "./art";
import { DAM_ART } from "./dam";
import { GARDEN_ART } from "./garden";
import { HALL_ART } from "./hall";
import { MOON_ART } from "./moon";
import { PLAYGROUND_ART } from "./playground";
import { ROOFTOPS_ART } from "./rooftops";
import { STADIUM_ART } from "./stadium";
import { STREET_ART } from "./street";

export const ART: { [K in SetId]?: WorldArt } = {
  garden: GARDEN_ART, street: STREET_ART, playground: PLAYGROUND_ART, rooftops: ROOFTOPS_ART, stadium: STADIUM_ART, dam: DAM_ART, moon: MOON_ART, hall: HALL_ART,
};
export type { WorldArt };
