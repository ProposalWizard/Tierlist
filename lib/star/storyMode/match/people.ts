/**
 * THE STORY'S PEOPLE ON THE PITCH.
 *
 * The 3D match rolls every man's head, build and hair from his code name ("run1", "def3"), and his shirt number
 * from the digits in it (style3d/engineView.ts). So a story man is a code name that rolls the right man: these
 * were searched for, and the screen hands the 3D that name for the man the chance calls "run0". The match itself
 * never sees the change. The keeper is always "keeper".
 *
 * What he looks like and wears is the talking scenes' own (storyMode/cast.ts, handed over by castMen.ts). YOU can be
 * Jamie, Marv or Ellis, one kick after another; each keeps his own body.
 */
import type { ToonPick } from "../../style3d/toon/bodies";
import type { ToonHair } from "../../style3d/toon/hairStyles";

export type CastId = "jamie" | "marv" | "ellis" | "garrity";

export interface Man {
  first: string; last: string;
  /** The code name that rolls him as a team-mate. */
  sid: string;
}

export const CAST: Record<CastId, Man> = {
  // short, messy, dark brown; nobody would look twice
  jamie: { first: "Jamie", last: "Rook", sid: "run1-jamie" },
  // ginger, pale, tall and thin
  marv: { first: "Marv", last: "Devlin", sid: "run3-marv-icc" },
  // fair, a parting you could rule a line with
  ellis: { first: "Ellis", last: "Crane", sid: "run2-ellis" },
  // bald, big, a beard, thirty-six
  garrity: { first: "Stu", last: "Garrity", sid: "garrity-lnb" },
};

/** Who "you" are in the 3D right now, and the number on your back. */
export interface StoryYou { key: string; number: number }
/** One of them as the 3D builds him: the talking scenes' own man (storyMode/cast.ts), so he is the same man in both. */
export interface StoryMan {
  key: string; number: number;
  head: ToonPick["head"]; body: ToonPick["body"]; skin: string; hair: string; boots: string; height: number;
  /** In his own clothes (the cage, the garages): the colour at his neck. No number, no kit. */
  plain?: string;
  hairCut?: { scalp?: number; beard?: number; stubble?: number; pattern?: number }; browDark?: number; hairMesh?: ToonHair;
  /** Puts his own drawn face on, once he is made. */
  face?(person: unknown): void;
}
export interface StoryKit { shirt: string; trim: string; shorts?: string; socks?: string }
let you: StoryYou | null = null;
let men: Partial<Record<CastId, StoryMan>> = {};
let kits: StoryKit[] | null = null;
/** The men and the shirts of this match (the match screen, before the 3D is built). null: the real game, exactly as it was. */
export function setStoryMen(m: Partial<Record<CastId, StoryMan>> | null, k: StoryKit[] = []): void { men = m ?? {}; kits = m ? k : null; }
export function setStoryYou(v: StoryYou | null): void { you = v; }

// ── what the 3D view asks (style3d/engineView.ts), always null in the real game ──
export const storyOn = (): boolean => kits !== null;
/** Their heads: the match loads the six players' heads by itself, and some of these are not among them. */
export const storyHeads = (): StoryMan["head"][] => Object.values(men).flatMap((m) => (m ? [m.head] : []));
/** The story's man behind this code name. */
export function storyMan(sid: string): StoryMan | null {
  if (!kits) return null;
  if (sid === "you") { const m = you ? men[you.key as CastId] : undefined; return m && you ? { ...m, number: you.number } : null; }
  for (const k of Object.keys(CAST) as CastId[]) if (CAST[k].sid === sid) return men[k] ?? null;
  return null;
}
/** A story club's whole kit: its cuffs, collar and number are not the colour of its shorts. */
export function storyKit(shirt: string, shorts: string): StoryKit | null {
  const k = kits?.find((q) => q.shirt === shirt);
  return k ? { ...k, shorts } : null;
}
