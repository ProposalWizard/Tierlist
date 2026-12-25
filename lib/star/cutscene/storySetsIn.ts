/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * STORY MODE'S INSIDE PLACES: the front door to them (their marks are in presets/storyLocationsIn.ts, the kit they
 * are made with in storyIn/room.ts, one file a place in storyIn/).
 */
import type { StyleKit } from "../style3d/kit";
import type { BuiltSet, SetOpts } from "./locations3d";
import { buildKitchen } from "./storyIn/kitchen";

export { storySetAct } from "./storyIn/room";

export type StoryPlaceIn = "kitchen";
const BUILD: Record<StoryPlaceIn, (T: any, kit: StyleKit, o: SetOpts) => BuiltSet> = { kitchen: buildKitchen };

export const isStoryPlaceIn = (id: string): id is StoryPlaceIn => id in BUILD;
export const buildStorySetIn = (T: any, kit: StyleKit, id: StoryPlaceIn, o: SetOpts): BuiltSet => BUILD[id](T, kit, o);
