/**
 * STORY MODE: its own mode, separate from career (Harry, 25 Dec 2026: "make story mode separate from career. It has
 * to be a movie-level amazing plot").
 *
 * The story is a FILM SCRIPT in plain text (lib/star/storyMode/script/*.txt, one file a chapter). Anyone can change a
 * line there. `npx tsx scripts/story-mode/build.mts` turns the scripts into book.json, which the game reads.
 *   parse.ts   the script → a book (pure)
 *   run.ts     plays a book: what comes next, what you picked, what it changed (pure)
 *   check.ts   finds mistakes: a dead end, an ending nobody can reach, a line too long for a phone
 * How to write a script: docs/story-mode/HOW_TO_WRITE_IT.md.
 */

/** Where a scene is. The sets with 3D already: office … front-door (lib/star/cutscene). New for the story: rec, cage, carwash, kitchen, busstop, van. */
export type StoryPlace =
  | "rec" | "cage" | "carwash" | "kitchen" | "busstop" | "van"
  | "office" | "tunnel" | "pitch" | "dressing-room" | "press-room" | "training-ground"
  | "canteen" | "pub" | "street" | "car-park" | "lounge";
export type StoryMood = "rain" | "overcast" | "dawn" | "day" | "golden" | "night" | "floodlit" | "indoor-warm" | "indoor-cool";

export const STORY_PLACES: StoryPlace[] = ["rec", "cage", "carwash", "kitchen", "busstop", "van", "office", "tunnel", "pitch", "dressing-room", "press-room", "training-ground", "canteen", "pub", "street", "car-park", "lounge"];
export const STORY_MOODS: StoryMood[] = ["rain", "overcast", "dawn", "day", "golden", "night", "floodlit", "indoor-warm", "indoor-cool"];
/** The faces a line or a direction may ask for (the cut-scene Expressions, plus a few plain words that map to them). */
export const STORY_FACES = ["neutral", "smile", "grin", "elated", "proud", "determined", "focused", "tense", "sad", "crying", "angry", "shocked", "disappointed", "smirk", "eyes-closed"] as const;
export type StoryFace = (typeof STORY_FACES)[number];
/** phone and telly: he is heard, not seen, so he need not be in the cast. */
export type How = "say" | "shout" | "quiet" | "phone" | "telly";

export type FlagValue = string | number | boolean;
/** One thing a choice or a SET line changes. */
export interface Effect { key: string; op: "=" | "+" | "-"; value: FlagValue }

/** One step of a scene. Jumps are indexes into the same scene's list. */
export type Step =
  | { t: "line"; who: string; text: string; face?: StoryFace; how?: How }
  /** Words on the screen that nobody says: one short thing the camera can see. */
  | { t: "narr"; text: string }
  /** For the 3D stage only, never shown: [cam close marv], [move marv bench], [pose len sit] … */
  | { t: "dir"; verb: string; args: string[] }
  | { t: "choice"; id: string; clock?: number; options: ChoiceOption[] }
  | { t: "jump"; to: number }
  /** Goes on when true, else jumps. */
  | { t: "if"; cond: string; else: number }
  | { t: "set"; effects: Effect[] }
  | { t: "play"; match: string }
  | { t: "next"; scene: string }
  | { t: "ending"; id: string }
  | { t: "end" };

export interface ChoiceOption {
  id: string;
  /** The words on the button. */
  text: string;
  /** What you say when it is not the same as the button; "" = you do it and say nothing. */
  say?: string;
  face?: StoryFace;
  /** Say nothing: picked by itself when the clock runs out. */
  silent?: boolean;
  effects: Effect[];
  /** Only offered when true. */
  when?: string;
  to: number;
}

export interface StoryScene {
  id: string;
  chapter: number;
  place: StoryPlace;
  mood: StoryMood;
  /** "The Rec. Sunday, 10:50." shown as the scene opens; "" = nothing. */
  card: string;
  /** Who is there, and where he stands if it matters ("len@car"). */
  cast: { id: string; at?: string }[];
  /** Skipped when this is false. */
  when?: string;
  steps: Step[];
}

/** One set chance in a story match. */
export interface StoryMoment {
  id: string;
  /** "90" or "HT" … */
  minute: string;
  /** Who you play as in this moment (you, marv). */
  as: string;
  /** What the picture is, in plain words: the match builder turns it into a real chance. */
  what: string;
  /** left | right | either | pass | penalty | dribble */
  kind: string;
  /** 0 easy … 1 very hard. */
  hard: number;
  /** Only played when true. */
  when?: string;
}

export interface StoryMatch {
  id: string;
  chapter: number;
  title: string;
  place: StoryPlace;
  mood: StoryMood;
  /** "3-3": the score as you join. Yours first. */
  start: string;
  /** Your shirt number. */
  number: number;
  moments: StoryMoment[];
}

export interface StoryChapter { n: number; title: string; when: string; next: string; scenes: string[] }

export interface StoryBook {
  id: string;
  title: string;
  line: string;
  chapters: StoryChapter[];
  scenes: Record<string, StoryScene>;
  matches: Record<string, StoryMatch>;
  /** The choices that matter, for the end-of-chapter page: what it was, and what each answer did. */
  recaps: Record<string, { chapter: number; title: string; did: Record<string, string> }>;
}

/** Everything a play-through remembers. Plain JSON, so it saves as it is. */
export interface StoryState {
  v: 1;
  chapter: number;
  scene: string;
  at: number;
  flags: Record<string, FlagValue>;
  /** What you said at each choice, word for word: people remember it. */
  said: Record<string, string>;
  /** The option you picked at each choice. */
  picked: Record<string, string>;
  ending?: string;
  /** Chapters finished. */
  done: number[];
}
