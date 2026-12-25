/**
 * THE STORY'S PEOPLE ON THE PITCH.
 *
 * The 3D match rolls every man's head, build and hair from his code name ("run1", "def3"), and his shirt number
 * from the digits in it (style3d/engineView.ts). So a story man is a code name that rolls the right man: these
 * were searched for, and the screen hands the 3D that name for the man the chance calls "run0". The match itself
 * never sees the change. The keeper is always "keeper".
 *
 * YOU are the exception: the 3D makes "you" once, with a 9 on his back. `storyYou` is what it needs to know to give
 * Jamie his 39 and to let you be Marv or Ellis for a kick (engineView.ts asks `storyYou()`; null in the real game).
 */
import type { ToonPick } from "../../style3d/toon/bodies";

export type CastId = "jamie" | "marv" | "ellis" | "garrity";

export interface Man {
  first: string; last: string;
  /** The code name that rolls him as a team-mate. */
  sid: string;
  /** What "you" look like when you are him. */
  look: Omit<ToonPick, "name">;
}

const BLACK = { color: "#16161a" } as ToonPick["boots"];
const WHITE = { color: "#f2f3f5" } as ToonPick["boots"];

export const CAST: Record<CastId, Man> = {
  // short, messy, dark brown; nobody would look twice
  jamie: { first: "Jamie", last: "Rook", sid: "run1-jamie", look: { body: "c1", head: "h5", skin: "#d4a373", hair: "#2b1a10", boots: BLACK } },
  // ginger, pale, tall and thin
  marv: { first: "Marv", last: "Devlin", sid: "run3-marv-icc", look: { body: "c3", head: "h5", skin: "#f7dcc4", hair: "#b4501e", boots: BLACK } },
  // a parting you could rule a line with
  ellis: { first: "Ellis", last: "Crane", sid: "run2-ellis", look: { body: "c1", head: "h2", skin: "#eec095", hair: "#6b4a2b", boots: WHITE } },
  // bald, big, a beard, thirty-six
  garrity: { first: "Stu", last: "Garrity", sid: "garrity-lnb", look: { body: "c2", head: "h3", skin: "#d4a373", hair: "#3a2416", boots: BLACK } },
};

/** Who "you" are in the 3D right now, and the number on your back. */
export interface StoryYou { key: string; number: number }
let you: StoryYou | null = null;
let asked = false;
/** For the 3D view. null: the real game, exactly as it was. */
export function storyYou(): StoryYou | null { asked = true; return you; }
/** Does this build of the 3D view ask? When it does you can become Marv without building the picture again. */
export const viewAsksWho = (): boolean => asked;
export function setStoryYou(v: StoryYou | null): void { you = v; }
