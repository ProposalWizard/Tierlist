/** The journey: ten worlds, garden to stadium. A world with no levels yet is a silhouette on the map. */
import { GARDEN_LEVELS } from "./levels/garden";
import { PLAYGROUND_LEVELS } from "./levels/playground";
import type { Level, SetId } from "./types";

export interface World { id: SetId; name: string; levels: Level[] }
export const WORLDS: World[] = [
  { id: "garden", name: "Back Garden", levels: GARDEN_LEVELS },
  { id: "street", name: "The Street", levels: [] },
  { id: "playground", name: "Playground", levels: PLAYGROUND_LEVELS },
  { id: "rooftops", name: "Rooftops", levels: [] },
  { id: "pier", name: "The Pier", levels: [] },
  { id: "station", name: "The Station", levels: [] },
  { id: "park", name: "Sunday Park", levels: [] },
  { id: "training", name: "Training Ground", levels: [] },
  { id: "tunnel", name: "The Tunnel", levels: [] },
  { id: "stadium", name: "The Stadium", levels: [] },
];
export const LEVELS: Level[] = WORLDS.flatMap((w) => w.levels);
export const worldOf = (l: Level) => WORLDS.findIndex((w) => w.id === l.set);

/** While we are building: every world that exists can be played at once. Turn off to make each one open with stars from the last. */
export const ALL_OPEN = true;
/** Stars in one world that open the next. */
export const GATE = 8;
