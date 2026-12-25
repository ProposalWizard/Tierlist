/**
 * THE GROUND A STORY MATCH IS PLAYED ON. A value the 3D picture reads while it builds (style3d/real/look.ts asks
 * `storyGround()`); nothing is set in the real game, where it stays null and the stadium is exactly as it was.
 * Looks only: the pitch, the goal and the ball are the match's own wherever they stand.
 */
import { CX } from "../../pitch";
import { OPEN_GROUND, type CamGround } from "../../style3d/gameCam";

export type GroundId =
  /** The council park: no stand, no nets, a hedge, a worn goalmouth. */
  | "rec"
  /** The five-a-side cage: hard court, a high fence, a goal painted on it. */
  | "cage"
  /** City's training ground: a pitch, a fence, trees. */
  | "training"
  /** City's own ground: small stands close to the pitch, four floodlights. */
  | "small"
  /** The biggest ground in the country: the game's own stadium. */
  | "national";

export type CrowdSize = "none" | "squad" | "rec" | "small" | "big";

/** What the 3D needs to know to build the place (storyMode/match/ground3d.ts). Only for the places that are not the game's own stadium. */
export interface StoryGround {
  id: "rec" | "cage" | "training";
  rain: boolean;
  /** No sun: a flat grey day. */
  grey: boolean;
  gold: boolean;
  night: boolean;
}

let now: StoryGround | null = null;
export const storyGround = (): StoryGround | null => now;
export function setStoryGround(g: StoryGround | null): void { now = g; }

/** The cage, pitch metres: the painted goal is the match's goal, the fence stands just behind it. */
export const CAGE = { x0: CX - 16, x1: CX + 16, y0: -0.9, y1: 38, fenceH: 4.5 };

/** What is round the pitch, for the camera (style3d/gameCam.ts). undefined: the stadium. */
export function cameraGround(id: GroundId): CamGround | undefined {
  if (id === "rec") return { ...OPEN_GROUND, y0: -13, backMax: 0.24 };
  if (id === "training") return { ...OPEN_GROUND, y0: -14, backMax: 0.24 };
  if (id === "cage") return { x0: CAGE.x0, x1: CAGE.x1, y0: CAGE.y0, y1: CAGE.y1, edge: "fence", fenceH: CAGE.fenceH, backMax: 0.3 };
  return undefined;
}
