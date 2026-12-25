/**
 * WHICH ROOM, WHICH DAY (story mode): for each scene of the script, how its inside place is set, and which version of a
 * thing the script means there ("bag" is Marv's boot bag in the kitchen and a City kit bag in the hut).
 * The stage (storyMode/stage.ts) reads both; a scene's own notes win over them.
 */
import type { PropSpec } from "../types";
import { STORY_PROPS, storyProp } from "../storyProps";

type Options = Record<string, string | number | boolean>;
/** Scene id → the place's options (each room's file says what it knows). */
export const STORY_SCENE_SET: Record<string, Options> = {
  // the kitchen: a Monday morning, two Sundays with the light going, a February dawn
  call: { time: "day" }, stool: { time: "evening" }, shop: { time: "dawn", hair: 0, tap: 1 }, stool2: { time: "evening", van: 1 },
  // the dressing room: training days with some of the lads in, match days with all of them; "They've gone": nobody
  peg: { day: "training", lads: 2 }, sheet: { day: "training", lads: 0 }, nobody: { day: "training", lads: 2 }, idea: { day: "training", lads: 2 }, nine: { day: "match", lads: 4 }, photo: { day: "match", lads: 1 },
  paper: { time: "day" }, meeting: { time: "day" }, vic2: { time: "day", tube: 0 },
  grill: { time: "day", crowd: "quiet" }, bigtelly: { time: "evening", crowd: "match" },
  telly: { time: "night" }, page: { time: "day" },
  tunnel1: { ground: "city" }, tunnel2: { ground: "stanmere" }, tunnel3: { ground: "final" }, steps: { ground: "final", lines: 0 },
};
/** Scene id → the script's word → the word with its case in STORY_PROPS. */
const CASE: Record<string, Record<string, string>> = {
  telly: { phone: "phone@chat" }, page: { phone: "phone@howmuch" }, bigtelly: { phone: "phone@marv", beermat: "beermat@four" }, photo: { phone: "phone@photo", bag: "bag@city" },
  january: { mug: "mug@foot" }, machine: { paper: "paper@ellis" }, sheet: { teamsheet: "teamsheet@sheet", note: "note" }, stool: { newspaper: "newspaper@open" }, grill: { pen: "pen@good" },
};
/** The case a scene asks for by name ("mug@foot"), or undefined: nobody has named one. */
export const storyCase = (scene: string, word: string): string | undefined => CASE[scene]?.[word];
/** The thing the script means by a word in this scene, or null: the stage's own is used. */
export function storyThing(scene: string, word: string): (Omit<PropSpec, "id"> & { up: boolean }) | null {
  const w = CASE[scene]?.[word] ?? word, t = STORY_PROPS[w], p = storyProp(w);
  if (!t || !p) return null;
  const { id: _id, ...spec } = p;
  return { ...spec, up: t.hold !== "side" && t.hold !== "under" };
}
