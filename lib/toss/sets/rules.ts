/** What a world has to say for itself so the ball, the stars and the camera can live in it. */
import type { Collider } from "../shapes";
import type { SurfaceId } from "../surfaces";
import type { ToyBody } from "../toybody";
import type { Makers } from "../toys";
import type { Level } from "../types";
import type { V3 } from "../vec";

export interface SetRules {
  /** The flat ground at y = 0: how far it goes (outside that the ball is gone) and what it is made of. */
  ground: { x0: number; x1: number; z0: number; z1: number; at(x: number, z: number): SurfaceId; /** up high there is no ground at all, only the roofs */ none?: boolean; /** how far below y = 0 the ball may fall before it is gone */ deep?: number; /** ground that is not flat: its height and its slope (rise per metre along x and z) at a place, written into `o` */ hill?(x: number, z: number, o: { h: number; x: number; z: number }, /** how high the ball is: far above, the slope need not be worked out */ y?: number): { h: number; x: number; z: number } };
  /** How hard this world pulls, against Earth (1 unless told). */
  gravity?: number;
  /** How thick the air is, against ours: 0 = none, so no drag and no bend (1 unless told). */
  air?: number;
  /** Everything else that never moves. Built once and shared. */
  parts(): Collider[];
  /** Pieces of the set that can be a target or do something, there in every level (the kitchen window). */
  always?(l: Level): ToyBody[];
  /** This world's own toys. Shared ones are in toys.ts. */
  toys?: Makers;
  /** Posts a star can ask you to bend it round. */
  posts?: Record<string, [number, number]>;
  /** Is there room for a camera here? Worked out from `parts` if left out. */
  room?(p: V3): boolean;
  /** Is there something you cannot see through at this spot? Worked out from `parts` if left out. */
  blocks?(x: number, y: number, z: number): boolean;
}
