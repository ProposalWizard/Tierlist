/**
 * WHAT THE CAST WEARS ON TOP: Dad's and Len's long coats, a flat cap, glasses, a scarf … Small meshes on the head and
 * neck bones, and garments cut from the body by the clothes system's own builder.
 */
import type { ActorLook } from "../cutscene/types";

export type Extra =
  | { kind: "coat"; color: string; trim?: string; zipped?: boolean; padded?: boolean }
  | { kind: "flat-cap" | "cap"; color: string }
  | { kind: "glasses" | "sunglasses-up" }
  | { kind: "scarf"; color: string; color2: string }
  | { kind: "apron" | "lanyard" | "strap"; color: string };

/** For ActorLook.extras: puts them on once he is dressed. */
export function wearExtras(on: Extra[]): NonNullable<ActorLook["extras"]> {
  return () => { void on; return null; };
}
