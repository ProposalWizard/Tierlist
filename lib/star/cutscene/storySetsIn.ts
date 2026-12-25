/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * STORY MODE'S INSIDE PLACES: the front door to them (their marks are in presets/storyLocationsIn.ts, the kit they
 * are made with in storyIn/room.ts, one file a place in storyIn/).
 */
import type { StyleKit } from "../style3d/kit";
import type { BuiltSet, SetOpts } from "./locations3d";
import { buildDressing } from "./storyIn/dressing";
import { buildLounge } from "./storyIn/lounge";
import { buildPress } from "./storyIn/press";
import { buildTunnel } from "./storyIn/tunnel";
import { buildCanteen } from "./storyIn/canteen";
import { buildPub } from "./storyIn/pub";
import { buildOffice } from "./storyIn/office";
import { buildKitchen } from "./storyIn/kitchen";

export { storySetAct } from "./storyIn/room";

export type StoryPlaceIn = "kitchen" | "city-dressing-room" | "gaffer-office" | "feathers" | "front-room" | "city-press-room" | "city-tunnel" | "city-canteen";
const BUILD: Record<StoryPlaceIn, (T: any, kit: StyleKit, o: SetOpts) => BuiltSet> = { kitchen: buildKitchen, "city-dressing-room": buildDressing, "gaffer-office": buildOffice, feathers: buildPub, "front-room": buildLounge, "city-press-room": buildPress, "city-tunnel": buildTunnel, "city-canteen": buildCanteen };

export const isStoryPlaceIn = (id: string): id is StoryPlaceIn => id in BUILD;
export const buildStorySetIn = (T: any, kit: StyleKit, id: StoryPlaceIn, o: SetOpts): BuiltSet => BUILD[id](T, kit, o);
