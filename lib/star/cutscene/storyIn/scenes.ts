/**
 * WHICH ROOM, WHICH DAY (story mode): for each scene of the script, how its inside place is set.
 * The stage (storyMode/stage.ts) reads it; a scene's own notes win over it. Which version of a THING a scene means is
 * storyMode/things.ts.
 */
type Options = Record<string, string | number | boolean>;
/** Scene id → the place's options (each room's file says what it knows). */
export const STORY_SCENE_SET: Record<string, Options> = {
  // the kitchen: a Monday morning, two Sundays with the light going, a February dawn
  call: { time: "day" }, stool: { time: "evening" }, shop: { time: "dawn", hair: 0, tap: 1 }, stool2: { time: "evening", van: 1 },
  // the dressing room: training days with some of the lads in, match days with all of them; "They've gone": nobody
  peg: { day: "training", lads: 2 }, sheet: { day: "training", lads: 0, note: 1 }, nobody: { day: "training", lads: 2 }, idea: { day: "training", lads: 2 }, nine: { day: "match", lads: 4 }, photo: { day: "match", lads: 1 },
  paper: { time: "day" }, meeting: { time: "day" }, vic2: { time: "day", tube: 0 },
  grill: { time: "day", crowd: "quiet" }, bigtelly: { time: "evening", crowd: "match" },
  telly: { time: "night" }, page: { time: "day" },
  tunnel1: { ground: "city" }, tunnel2: { ground: "stanmere" }, tunnel3: { ground: "final" }, steps: { ground: "final", lines: 0 },
};
