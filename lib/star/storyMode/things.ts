/**
 * WHAT A WORD OF THE SCRIPT IS IN THIS SCENE: "boots" are his old ones, or the new pair in the box; "phone" shows the
 * video, or his sister's text. The things themselves are cutscene/storyProps.ts (STORY_PROPS: a word, or word@version);
 * here is only which version a scene means. A word nobody has made yet gives null: the scene goes on without it.
 */
import type { PropSpec } from "../cutscene/types";
import { spanOf, storyProp, STORY_PROPS, type HoldHow } from "../cutscene/storyProps";
import { storyCase } from "../cutscene/storyIn/scenes";
import type { FlagValue } from "./types";

export interface ThingHere {
  spec: PropSpec;
  /** STORY_PROPS' own name for it, for a shot of it (closeShot). */
  name: string;
  /** How he holds it when it is his, and when somebody has just handed it to him. */
  hold: HoldHow;
  after: HoldHow;
  span?: number;
}
type Flags = Record<string, FlagValue | unknown>;
type Which = string | { v?: string; label?: string };

/** scene.word → the version (after the @), or a version and the words on it. */
const HERE: Record<string, Which | ((f: Flags) => Which)> = {
  "peg.shirt": "foot",
  "note.draw": "draw",
  "wall-named.chips": "half", "reveal-chips.chips": "half",
  "carwash.phone": "bag",
  "cass.phone": "video",
  "chippy.phone": { v: "call", label: "Cass" },
  "telly.phone": { v: "chat", label: "Cass|feb. dont forget" },
  "page.phone": { v: "chat", label: "Cass|how much" },
  "bigtelly.phone": { v: "chat", label: "Marv|did u see it" },
  "photo.phone": "photo",
  "sheet.teamsheet": "sheet",
  "sheet.note": (f) => (f["sunday.winner"] || f["sunday.pass"] ? "" : "draw"),
  "glovebox.teamsheet": "",
  "grill.paper": "marv", "bonnet.paper": "marv",
  "cones.notebook": "page",
  "twocars.boots": "one", "asked.boots": "one", "end-each.boots": "one", "eight.boots": "tape",
  "box.box": "", "box2.box": "",
  "end-both.bag": (f) => (f.marvClub === "city" ? "shut" : "freezer"),
};
/** Once somebody has handed it to him he does not stand there with his arm out. */
const DOWN: Partial<Record<HoldHow, HoldHow>> = { out: "side" };

export function thingIn(word: string, scene: string, flags: Flags = {}): ThingHere | null {
  // a slider in the mud, from ten metres off: a dark flat thing the length of a foot
  if (word === "slider") return { spec: { id: "slider", kind: "remote", scale: 1.65 }, name: "remote", hold: "side", after: "side" };
  // the rooms' own table goes first (storyIn/scenes.ts), but a version that turns on what you did is only known here
  const w = HERE[`${scene}.${word}`], named = typeof w === "function" ? undefined : storyCase(scene, word);
  if (named && STORY_PROPS[named]) { const t = STORY_PROPS[named], spec = storyProp(named, { id: word }); if (spec) return { spec, name: named, hold: t.hold, after: DOWN[t.hold] ?? t.hold, span: spanOf(t) }; }
  const x = typeof w === "function" ? w(flags) : w, v = typeof x === "string" ? x : x?.v, label = typeof x === "string" ? undefined : x?.label;
  // one boot is a thing of its own
  const base = word === "boots" && v === "one" ? "boot" : word, name = v && STORY_PROPS[`${base}@${v}`] ? `${base}@${v}` : base;
  const t = STORY_PROPS[name], spec = storyProp(name, { id: word, label });
  if (!t || !spec) return null;
  return { spec, name, hold: t.hold, after: DOWN[t.hold] ?? t.hold, span: spanOf(t) };
}
