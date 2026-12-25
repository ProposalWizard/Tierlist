/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STORY'S OWN GROUNDS IN THE MATCH (loaded only when a story match is on; `storyGround()` says which).
 * What stands in for the stadium: its grass, goal, sky, weather and people. One file per place.
 *
 * Every place keeps to about 25 draws and 25,000 triangles on Medium: there are 22 men in front of it.
 */
import type { StyleKit } from "../../style3d/kit";
import type { GroundBuild, PlaceLive, PlaceSpec, StoryArena } from "./ground";

/** The one thing the scene's parts ask of an art style: a matt material. */
export function plainKit(T: any): StyleKit {
  return {
    mat(color: string, o: Record<string, any> = {}) {
      const p: Record<string, any> = { color };
      for (const k of ["map", "emissive", "emissiveIntensity", "side", "transparent", "opacity", "alphaTest", "depthWrite"]) if (o[k] !== undefined) p[k] = o[k];
      return new T.MeshLambertMaterial(p);
    },
  } as unknown as StyleKit;
}

export async function buildGround(g: PlaceSpec, live: PlaceLive, o: GroundBuild): Promise<StoryArena> {
  if (g.id === "cage" || g.id === "garages") return (await import("./scene3d")).buildScene(g, live, o);
  if (g.id === "training") return (await import("./training3d")).buildTraining(g, live, o);
  return (await import("./rec3d")).buildRec(g, live, o);
}
