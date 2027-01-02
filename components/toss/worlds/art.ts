/** Everything the picture and the sound need to know about one world. One of these a world; the table is index.ts. */
import type * as T from "three";
import type { ReactNode } from "react";
import type { Level, SetId } from "../../../lib/toss/types";
import type { Look, Pics, Uniforms } from "../scene/materials";
import type { Voice } from "../sound";
import type { TrailPlan } from "../trail";
import type { Moment, Stage, Tier } from "../scene/stage";
import type { Kit, Painters } from "../scene/toys";

type C3 = [number, number, number];
/** Written by the bake (lib/toss/sets/<world>.light.json). */
export interface LightFile { lmax: number; panoMax: number; sunE: number; sunCol: C3; sunward: C3; sh: C3[] }

/** Parts of a world that live and move but are not toys: grass, rain, a mirror in the road. */
export interface Extra {
  group: T.Group; materials: T.ShaderMaterial[];
  /** A level has been laid out. `stands`: round places nothing should grow (x, z, radius). */
  level?(l: Level, stands: C3[]): void;
  /** The camera is here now; do nothing if it has hardly moved (unless `force`). */
  see?(cam: T.PerspectiveCamera, force?: boolean): void;
  /** Just before a moment is drawn. */
  frame?(m: Moment): void;
  tier?(t: Tier): void;
  /** Triangles it draws now, for the budget. */
  tris?: number;
  dispose(): void;
}

export interface WorldArt {
  id: SetId;
  /** Addresses inside public/mind-the-window. `pics`: picture name → its folder. `shapes`: files of toy parts (one must hold the ball). */
  files: { set: string; shapes: string[]; sheet?: string; ground?: string; pano?: string; sky?: string; pics: Record<string, string> };
  light: LightFile;
  /** sunAt, dapple and softGround (see scene/glsl.ts). */
  glsl: string;
  /** Colour of the far air towards the sun. */
  haze: C3;
  /** How thick the air is: 0.0075 unless told (half of what you see is air at 90 m). */
  thick?: number;
  /** Pictures seen at a slant that need to stay sharp far off. */
  sharp?: RegExp;
  /** Set to false if nothing here throws a hard sun shadow. */
  shadows?: boolean;
  /** How far you can see, metres (170 unless told). A world with this has no ground at y = 0. */
  far?: number;
  /** The material of one piece of the set, `kind@zone` in the file: a name to share it by, and how to make it. */
  still(kind: string, zone: string, u: Uniforms, pics: Pics): [string, () => T.ShaderMaterial];
  /** Materials for toys: looks for the ordinary surface, or a whole shader of your own. */
  looks?: Record<string, Look>; toy?(kind: string, u: Uniforms, pics: Pics): T.ShaderMaterial | null;
  /** Its own sky, in place of the photo (files.sky, which may then be left out). */
  dome?(u: Uniforms, sky?: T.Texture): T.Mesh;
  uniforms?(): Uniforms;
  /** How this world's own toys are drawn. */
  views?: Painters;
  extra?(o: { kit: Kit; stage: Stage }): Extra;
  /** Star drawings only this world uses. */
  icons?: Record<string, ReactNode>;
  /** The map of this world: how it is dressed for it, and the way through it that the ball rolls along (trail.ts). */
  map: { level: Level; trail: TrailPlan };
  /** The sound of being there: a file in sound/, the seconds it loops between, how loud. */
  bed: { file: string; loop: [number, number]; gain: number };
  /** Its own knocks, answers and loops (see sound.ts). */
  voice?: Voice;
}
