/**
 * EVERY SOUND FILE OF STORY MODE, once: public/sfx/story-*.mp3, made by tools/story-sound/ (public/sfx/STORY-LICENSE.txt).
 * The player reads the lengths from here, the Sound Board its names (lib/star/sfxCatalog.ts), the test checks both
 * against the files. Which one plays where: ./sound.ts. Pure data.
 */
export interface StoryFile {
  /** place: a loop you should only notice when it stops. thing: one event. music: a piece of the score. */
  kind: "place" | "thing" | "music";
  /** Seconds. A place, and music that goes round: the length of one round (the file has 0.25 s more at each end). */
  secs: number;
  /** A thing that is different every time: this many versions, one after the other, in equal parts of the file. */
  takes?: number;
  /** Music that goes round until it is stopped. */
  loop?: true;
  /** What it is, on the Sound Board. */
  label: string;
}

const place = (secs: number, label: string): StoryFile => ({ kind: "place", secs, label });
const thing = (secs: number, label: string, takes?: number): StoryFile => ({ kind: "thing", secs, label, ...(takes ? { takes } : null) });

export const STORY_FILES = {
  "story-rain-open": place(16, "Rain on grass and mud"),
  "story-rain-roof": place(16, "Rain on a car roof, from inside"),
  "story-air-day": place(16, "Outside on a quiet day"),
  "story-wind": place(16, "Wind over an open field"),
  "story-night": place(16, "Outside at night"),
  "story-lamp": place(10, "One buzzing lamp"),
  "story-fridge": place(12, "A fridge"),
  "story-extractor": place(12, "The chip shop's fan"),
  "story-clock": place(8, "A kitchen clock"),
  "story-pub": place(16, "Low talk in a pub"),
  "story-wash": place(16, "The hose at the car wash"),
  "story-van": place(16, "The van, driving"),
  "story-gap": place(16, "Air through the van's window, an inch down"),
  "story-set": place(14, "A match on a small radio or telly"),
  "story-pipes": place(16, "Pipes in a dressing room"),
  "story-crowd-line": place(16, "Twenty people on a touchline"),
  "story-crowd-small": place(16, "A crowd of a few thousand"),
  "story-crowd-big": place(16, "A crowd of eighty thousand"),
} satisfies Record<string, StoryFile> as Record<string, StoryFile>;

export type Loop =
  | "rain-open" | "rain-roof" | "air-day" | "wind" | "night" | "lamp" | "fridge" | "extractor" | "clock" | "pub" | "wash" | "van" | "gap" | "set"
  | "pipes" | "crowd-line" | "crowd-small" | "crowd-big";
export const LOOP_NAMES = Object.keys(STORY_FILES).filter((k) => STORY_FILES[k].kind === "place").map((k) => k.slice(6) as Loop);
/** Seconds of itself a loop has before and after the part that goes round (tools/story-sound/kit.py PRE). */
export const LOOP_PAD = 0.25;
