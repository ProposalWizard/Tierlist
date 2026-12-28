/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GROUND A STORY MATCH IS PLAYED ON. A value the 3D picture reads while it builds (style3d/real/look.ts asks
 * `storyGround()`); nothing is set in the real game, where it stays null and the stadium is exactly as it was.
 * Looks only: the pitch, the goal and the ball are the match's own wherever they stand.
 */
import { CX } from "../../pitch";
import { OPEN_GROUND, type CamGround } from "../../style3d/gameCam";
import type { Arena } from "../../style3d/real/arena";
import type { TodLook } from "../../style3d/real/tod";

export type GroundId =
  /** The council park: no stand, no nets, a hedge, a worn goalmouth. */
  | "rec"
  /** The five-a-side cage: hard court, a high fence, a goal painted on it. */
  | "cage"
  /** City's training ground: a pitch, a fence, trees; a hedge behind one goal. */
  | "training"
  /** The garages behind the house: a goal chalked on the doors, one street lamp. */
  | "garages"
  /** City's own ground: small stands close to the pitch, four floodlights. */
  | "small"
  /** The biggest ground in the country: the game's own stadium. */
  | "national";

export type CrowdSize = "none" | "squad" | "rec" | "small" | "big";

/** Which end you are kicking towards. The Rec: the road and its terraces, or the hedge. */
export type End = "road" | "hedge";

/** What the place is, set before the 3D is built. Only for the places that are not the game's own stadium. */
export interface PlaceSpec {
  id: Exclude<GroundId, "small" | "national">;
  rain: boolean;
  /** No sun: a flat grey day. */
  grey: boolean;
  gold: boolean;
  night: boolean;
  /** The old hatchback is parked by the gate, its lamps on. */
  oldCar?: boolean;
  /** The hedge behind the goal, and Len (the training ground). A ball in the garages' gutter. December. */
  hedge?: boolean; roof?: boolean; frost?: boolean;
}

/** A camera stood on the ground: where, what it looks at, how wide on a phone held up and on a screen (degrees up and down). */
export interface Shot { at: [number, number, number]; to: [number, number, number]; fov: [number, number] }

/** What the match tells its ground as it goes: written by the screen, read by the 3D on every frame. */
export interface PlaceLive {
  end: End;
  /** The low wide shot from the touchline (the kick-off card), or the match's own camera. */
  shot: "wide" | "match";
  /** This match's own wide shot, instead of the ground's. */
  wide?: Shot;
}

/** What the look asks for while it builds (style3d/real/look.ts): somewhere else's light, and somewhere else. */
export interface StoryGround extends PlaceSpec {
  readonly live: PlaceLive;
  light(base: TodLook): TodLook;
  build(o: GroundBuild): Promise<StoryArena>;
}
export interface GroundBuild { T: any; renderer: any; scene: any; tier: "low" | "medium" | "high"; /** the stadium's own grass and sky, not wanted here */ hide: { visible: boolean }[] }
export interface StoryArena extends Arena {
  /** After the match has placed its camera and before the picture is drawn: the ground may take the shot itself. */
  camera?(camera: any, dt: number): void;
}

let now: StoryGround | null = null;
export const storyGround = (): StoryGround | null => now;
export function setStoryGround(g: PlaceSpec | null): void {
  if (!g) { now = null; return; }
  const live: PlaceLive = { end: "road", shot: "match" };
  now = {
    ...g, live,
    light: (base) => lightOf(g, base),
    build: async (o) => { const { buildGround } = await import("./ground3d"); for (const x of o.hide) x.visible = false; return buildGround(g, live, o); },
  };
}
/** The card's picture: stood behind whoever takes the first kick, at head height (RUL-3D-012). `p`: where he stands, pitch metres. */
export function behindYou(p: { x: number; y: number }): Shot {
  const X = p.x - CX, side = X > 0 ? -1 : 1;
  return { at: [X + side * 1.5, 1.72, p.y + 4.4], to: [X - side * 1.2, 2.35, p.y - 12], fov: [58, 42] };
}
/** Tell the ground which end, and whose camera. Nothing happens in the real game (there is no ground). */
export function setPlaceLive(p: Partial<PlaceLive>): void { if (now) Object.assign(now.live, p); }

/** The day at these places: the story's own hours of light (cutscene presets), on the match's three lights. */
function lightOf(g: PlaceSpec, base: TodLook): TodLook {
  if (g.night) return {
    ...base, floods: false, // one lamp, not four banks of them: a cold one in the cage, a street lamp at the garages
    ...(g.id === "cage" ? { sunDir: [0.42, 0.8, 0.42] as const, sunColor: "#dbe7ff" } : { sunDir: [0.5, 0.8, 0.36] as const, sunColor: "#ffc894" }), sunIntensity: g.id === "cage" ? 1.1 : 1.7, sunDisc: 0,
    env: 0.4, hemi: { sky: "#8ea4d6", ground: "#343848", intensity: g.id === "cage" ? 1.5 : 2.3 }, fog: { color: "#141f38", near: 26, far: 150 },
    exposure: g.id === "cage" ? 1.22 : 1.35, contrast: 1, sat: 1.08, tint: [1, 0.99, 1.03], lift: [0.01, 0.011, 0.02], bloom: 0.25, vignette: 0.28,
  };
  if (g.gold) return { ...base, fog: { color: "#d2a07e", near: 60, far: 330 }, sunDisc: 0 };
  if (!g.grey) return { ...base, sunDir: [-0.5, 0.7, 0.42], sunIntensity: 2.6, sunDisc: 0, hemi: { sky: "#dbe9ff", ground: "#6c7a52", intensity: 1.7 }, fog: { color: "#cfdde0", near: 40, far: 260 }, vignette: 0.16 };
  return {
    ...base,
    sunDir: [-0.46, 0.78, 0.42], sunColor: "#eaf0ea", sunIntensity: 1.9, sunDisc: 0,
    env: 0.72, hemi: { sky: "#cfdad8", ground: "#77806a", intensity: 4.2 },
    fog: { color: "#b3beb9", near: 18, far: 150 },
    exposure: 1, contrast: 1, sat: 1.12, tint: [0.985, 1.005, 1], lift: [0.012, 0.015, 0.018], bloom: 0.12, vignette: 0.16,
  };
}

/** The cage, pitch metres: the painted goal is the match's goal, the fence stands just behind it. */
export const CAGE = { x0: CX - 6.1, x1: CX + 7.2, y0: -0.4, y1: 38, fenceH: 4 };

/** What is round the pitch, for the camera (style3d/gameCam.ts). undefined: the stadium. */
export function cameraGround(id: GroundId): CamGround | undefined {
  if (id === "rec") return { ...OPEN_GROUND, y0: -13, backMax: 0.24 };
  if (id === "training") return { ...OPEN_GROUND, y0: -14, backMax: 0.24 };
  if (id === "garages") return { x0: CX - 14, x1: CX + 14, y0: -0.4, y1: 24, edge: "fence", fenceH: 2.6, backMax: 0.4 };
  if (id === "cage") return { x0: CAGE.x0, x1: CAGE.x1, y0: CAGE.y0, y1: CAGE.y1, edge: "fence", fenceH: CAGE.fenceH, backMax: 0.3 };
  return undefined;
}
