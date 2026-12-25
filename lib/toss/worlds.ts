/** The journey: ten worlds, garden to stadium. A world with no levels yet is a silhouette on the map. */
import { GARDEN_LEVELS } from "./levels/garden";
import type { Level } from "./types";

export interface World { id: string; name: string; levels: Level[] }
export const WORLDS: World[] = [
  { id: "garden", name: "Back Garden", levels: GARDEN_LEVELS },
  { id: "street", name: "The Street", levels: [] },
  { id: "playground", name: "Playground", levels: [] },
  { id: "rooftops", name: "Rooftops", levels: [] },
  { id: "pier", name: "The Pier", levels: [] },
  { id: "station", name: "The Station", levels: [] },
  { id: "park", name: "Sunday Park", levels: [] },
  { id: "training", name: "Training Ground", levels: [] },
  { id: "tunnel", name: "The Tunnel", levels: [] },
  { id: "stadium", name: "The Stadium", levels: [] },
];
export const LEVELS: Level[] = WORLDS.flatMap((w) => w.levels);
