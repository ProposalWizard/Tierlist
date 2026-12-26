/**
 * WHAT STORY MODE SOUNDS LIKE: every place, every thing, every note of music, and why. Data and small pure functions;
 * nothing here makes a noise (components/star/storyMode/storySound.ts does). The files: ./soundFiles.ts.
 *
 *   PLACES    a place in its light: two or three loops, and what goes by now and then
 *   SCENES    what one scene does to its place, and what happens on which words
 *   MATCHES   the football: its own crowd, and what the ball hits
 *   CUES      one-off sounds, by name. [sound x] in the script plays x
 *   SCORE     the music: the few scenes that have any
 *
 * Three rules. Every sound belongs to something you can see or somebody just said. A silence in the talk is never a
 * silence in the place: only [black] is. Most scenes have no music.
 * Levels are decibels on the file, so 0 is the file as it is and -6 is half. tests/star/storySound.mts reads all of it.
 */
import { STORY_FILES, type Loop } from "./soundFiles";
import type { ChoiceOption, StoryBook, StoryMood, StoryPlace, StoryScene } from "./types";

// ── the words this file is written in ──────────────────────────────────

/** One loop in a place. low / high: only what is under / over this many Hz (a crowd through concrete, a phone). */
export interface Layer { db: number; low?: number; high?: number; /** All round you, not in one spot. */ wide?: true }
export type Mix = Partial<Record<Loop, Layer>>;
/** A change to a mix. null: this one goes. */
export type MixChange = Partial<Record<Loop, Layer | null>>;
export type Feet = "mud" | "tile" | "road" | "soft";

export interface Cue {
  file: string; db: number;
  /** Which version of it, counted from 0; none: another one each time. */
  take?: number;
  low?: number; high?: number;
  /** -1 left … 1 right. */
  pan?: number;
  /** A phone: again every so many seconds, until somebody says something. */
  rings?: number;
}
export type CueName = keyof typeof CUES;
type Sounds = CueName | [CueName, Partial<Cue>];

/** Something that goes by now and then. */
export interface Spot { cue: CueName; every: [number, number]; first?: number; db?: number; low?: number; pan?: number }
export interface PlaceSound { mix: Mix; spots?: Spot[]; feet?: Feet }

/** What happens on certain words of a scene, at the moment they are read. "" = as the picture comes. */
export interface At {
  on: string;
  /** Seconds after that. */
  after?: number;
  cue?: Sounds;
  /** The cue again, this many seconds after the first. */
  again?: number[];
  mix?: MixChange;
  /** Seconds the mix takes to change (1.2). */
  over?: number;
  /** Somebody has picked up and says nothing: it stops ringing. */
  stop?: true;
  /** The story needs this one: it comes even when the words are tapped away. */
  must?: true;
}
export interface SceneSound { mix?: MixChange; spots?: Spot[]; at?: At[]; /** [sound x] is something else here. */ sounds?: Partial<Record<string, Sounds>> }
export interface MatchSound { mix?: MixChange; spots?: Spot[]; /** What the ball hits, kick by kick (the last one again after that). */ hits?: CueName[] }

// ── things ─────────────────────────────────────────────────────────────

export const CUES = {
  // the script's own: [sound x]
  bus: { file: "story-bus", db: -8 },
  cameras: { file: "cut-camera-shutters", db: -12 },
  car: { file: "story-car", db: -7 },
  "car-alarm": { file: "story-car-alarm", db: -17, low: 2600, pan: 0.5 },
  "chant-who-are-ya": { file: "story-chant", db: -8 },
  crowd: { file: "crowd-cheer-small", db: -13 },
  "crowd-big": { file: "crowd-cheer-stadium", db: -13 },
  flush: { file: "story-flush", db: -14, low: 1100 },
  horn: { file: "story-horn", db: -13, low: 3000 },
  paper: { file: "story-paper", db: -12 },
  phone: { file: "story-phone", db: -12, rings: 4.2 },
  "ref-knock": { file: "story-knock", db: -8 },
  roar: { file: "crowd-cheer-stadium", db: -8 },
  scissors: { file: "story-scissors", db: -14 },
  text: { file: "story-text", db: -13 },
  window: { file: "story-sash", db: -9 },
  // outside
  dog: { file: "story-dog", db: -15 },
  "dog-far": { file: "story-dog", db: -23, low: 1800 },
  birds: { file: "story-birds", db: -20 },
  pigeon: { file: "story-pigeon", db: -21 },
  "ice-cream": { file: "story-icecream", db: -28, low: 1800, pan: -0.7 },
  train: { file: "story-train", db: -20, pan: 0.5 },
  "car-past": { file: "story-car-wet", db: -18 },
  "car-far": { file: "story-car-wet", db: -27, low: 1400 },
  "van-stops": { file: "story-van-stops", db: -11 },
  starter: { file: "story-starter", db: -12, low: 2400 },
  "horn-far": { file: "story-horn-long", db: -20, low: 1700, pan: 0.4 },
  shouts: { file: "story-shouts", db: -24 },
  // the van
  indicator: { file: "story-indicator", db: -14 },
  glovebox: { file: "story-glovebox", db: -9, take: 0 },
  "glovebox-again": { file: "story-glovebox", db: -8, take: 1 },
  wiper: { file: "story-wiper", db: -13 },
  "wiper-far": { file: "story-wiper", db: -22, low: 2600 },
  winder: { file: "story-window", db: -9 },
  // what a ball hits
  "door-low": { file: "story-garage", db: -7, take: 0, pan: -0.35 },
  "door-high": { file: "story-garage", db: -7, take: 1, pan: 0.4 },
  door: { file: "story-garage", db: -7, take: 2 },
  "tin-roof": { file: "story-garage", db: -7, take: 3 },
  fence: { file: "story-wire", db: -10 },
  bar: { file: "story-bar", db: -7 },
  // hands
  boots: { file: "story-boots", db: -12 },
  tape: { file: "story-tape", db: -13 },
  zip: { file: "story-zip", db: -13 },
  keys: { file: "story-keys", db: -15 },
  box: { file: "story-box", db: -13 },
  tear: { file: "story-tear", db: -12 },
  letterbox: { file: "story-letterbox", db: -10 },
  kettle: { file: "story-kettle", db: -14 },
  /** Every name that gets written down in this story goes down with the same pen. */
  pen: { file: "cut-pen-scratch", db: -14 },
  squeak: { file: "story-squeak", db: -13 },
  "light-off": { file: "story-light-off", db: -7 },
  shut: { file: "story-door", db: -13 },
  "phone-down": { file: "story-beeps", db: -14, take: 0 },
  "phone-up": { file: "story-beeps", db: -14, take: 1 },
  "house-phone": { file: "story-housephone", db: -14, rings: 3 },
  ringing: { file: "story-ringing", db: -14, rings: 3 },
  // rooms
  drip: { file: "story-drip", db: -19 },
  pipe: { file: "story-pipe", db: -20 },
  glass: { file: "story-glass", db: -21 },
  cutlery: { file: "story-cutlery", db: -20 },
  "fruit-machine": { file: "story-fruit-machine", db: -23 },
  studs: { file: "story-steps-tile", db: -24, low: 2600 },
  "left-foot": { file: "story-left-foot", db: -9 },
} satisfies Record<string, Cue>;

/** Footsteps: the file, and how loud somebody near you is. */
export const FEET: Record<Feet, Cue> = {
  mud: { file: "story-steps-mud", db: -19 }, tile: { file: "story-steps-tile", db: -20 },
  road: { file: "story-steps-road", db: -20 }, soft: { file: "story-steps-soft", db: -19 },
};

const all = (db: number, o?: Omit<Layer, "db" | "wide">): Layer => ({ db, wide: true, ...o });
const at = (db: number, o?: Omit<Layer, "db">): Layer => ({ db, ...o });
const now = (cue: CueName, a: number, b: number, o?: Partial<Spot>): Spot => ({ cue, every: [a, b], ...o });

// ── places ─────────────────────────────────────────────────────────────

/** "place/light", or "place" for any light. */
export const PLACES: Record<string, PlaceSound> = {
  "rec/rain": { feet: "mud", mix: { "rain-open": all(-8) }, spots: [now("dog-far", 20, 45, { first: 30 })] },
  "rec/golden": { feet: "mud", mix: { "air-day": all(-5) }, spots: [now("birds", 6, 14, { first: 2 }), now("pigeon", 25, 50), now("ice-cream", 70, 110, { first: 20 }), now("dog-far", 30, 60)] },
  "van/rain": { mix: { van: at(-4), "rain-roof": at(-9), gap: at(-11), "rain-open": all(-19, { high: 900 }) } },
  "van/night": { mix: { night: at(-4, { low: 2600 }) } },
  // the final, morning: for the first time in the whole story the window is shut. No wind, no rain, nobody getting wet
  "van/dawn": { mix: { van: at(-9, { low: 420 }) } },
  "van/golden": { mix: { van: at(-4), gap: at(-11) } },
  kitchen: { feet: "tile", mix: { clock: at(-9), fridge: at(-3) } },
  "carwash/overcast": { feet: "road", mix: { wash: at(-9) }, spots: [now("drip", 5, 11), now("car-past", 25, 50)] },
  "carwash/golden": { feet: "road", mix: { wash: at(-12), set: at(-14, { low: 2200 }) }, spots: [now("birds", 14, 30)] },
  "carwash/day": { feet: "road", mix: { wash: at(-13), "air-day": all(-12) }, spots: [now("drip", 5, 11), now("birds", 12, 25)] },
  "busstop/night": { feet: "road", mix: { "rain-open": all(-14, { low: 5000 }), extractor: at(-13) }, spots: [now("car-past", 9, 20, { first: 5 })] },
  "busstop/overcast": { feet: "road", mix: { "air-day": all(-6), wind: at(-14) }, spots: [now("car-past", 12, 30, { first: 6 })] },
  "busstop/rain": { feet: "road", mix: { "rain-open": all(-8) }, spots: [now("car-past", 12, 30, { first: 9 })] },
  "street/night": { feet: "road", mix: { night: all(-3), lamp: at(-17) }, spots: [now("car-far", 20, 45)] },
  "street/dawn": { feet: "road", mix: { "air-day": all(-6), van: at(-16, { low: 500 }) }, spots: [now("birds", 5, 12, { first: 1 })] },
  "cage/night": { feet: "road", mix: { night: all(-4), lamp: at(-9) }, spots: [now("train", 55, 95, { first: 16 }), now("fence", 25, 50, { db: -26, low: 2500 })] },
  "training-ground/overcast": { feet: "soft", mix: { wind: all(-5) } },
  "training-ground/day": { feet: "soft", mix: { "air-day": all(-5), wind: at(-14) } },
  "training-ground/golden": { feet: "soft", mix: { "air-day": all(-6) }, spots: [now("birds", 6, 14, { first: 2 })] },
  office: { feet: "soft", mix: { fridge: at(-3), night: at(-12, { low: 500 }) }, spots: [now("shouts", 15, 35, { db: -30, low: 900 })] },
  "dressing-room": { feet: "tile", mix: { pipes: at(-5) }, spots: [now("drip", 7, 16), now("pipe", 25, 50)] },
  "press-room": { feet: "soft", mix: { pub: at(-14, { low: 1500 }), fridge: at(-6) } },
  "tunnel/floodlit": { feet: "tile", mix: { "crowd-small": at(-5, { low: 480 }), pipes: at(-14) }, spots: [now("studs", 7, 15)] },
  "tunnel/day": { feet: "tile", mix: { "crowd-big": at(-5, { low: 480 }), pipes: at(-14) }, spots: [now("studs", 7, 15)] },
  "pitch/floodlit": { feet: "soft", mix: { "crowd-small": all(-9) } },
  "pitch/day": { feet: "soft", mix: { "crowd-big": all(-8) } },
  // after a final: most of them have gone home
  "pitch/golden": { feet: "soft", mix: { "crowd-big": all(-17, { low: 1400 }), "air-day": all(-9) } },
  canteen: { feet: "tile", mix: { fridge: at(0), pub: at(-22, { low: 700 }) }, spots: [now("cutlery", 7, 16)] },
  pub: { feet: "soft", mix: { pub: at(-9), fridge: at(-10) }, spots: [now("glass", 9, 20), now("fruit-machine", 40, 75, { first: 14 })] },
  "lounge/night": { feet: "soft", mix: { set: at(-10, { low: 2200 }), clock: at(-11) } },
  "lounge/overcast": { feet: "soft", mix: { clock: at(-7), fridge: at(-5) } },
  "car-park/night": { feet: "road", mix: { night: all(-4) }, spots: [now("car-far", 15, 35)] },
};

export const placeOf = (place: StoryPlace, mood: StoryMood): PlaceSound => PLACES[`${place}/${mood}`] ?? PLACES[place] ?? { mix: {} };

// ── scenes ─────────────────────────────────────────────────────────────

const CAN_HEAR = { low: 2600, high: 500 };          // down a telephone
const DEAF: MixChange = { "crowd-big": at(-15, { low: 420 }) };

export const SCENES: Record<string, SceneSound> = {
  // 1 ─ Sunday. Rain on mud, a dog, a thud, no net, and a van that has to stop for it.
  "rec-late": { at: [
    { on: "a dog that isn't anybody's", cue: "dog" },
    { on: "A van stops for it", cue: "van-stops", must: true },
    { on: "By the gate there's an old car", mix: { "rain-roof": at(-9, { low: 2600 }), "rain-open": all(-12) }, cue: "wiper-far", again: [1.35, 2.7, 4.05, 5.4] },
  ] },
  "rec-half": { at: [{ on: "pulls the boots off", cue: "boots" }, { on: "do the laces", cue: ["car-past", { db: -22, low: 2200, pan: 0.6 }] }] },
  "van-home": { at: [{ on: "puts the indicator on", cue: "indicator" }, { on: "It won't shut. He", cue: "glovebox" }, { on: "He shuts it again", after: 0.4, cue: "glovebox-again" }] },
  call: { sounds: { phone: "house-phone" }, at: [
    { on: "They're in his hand", cue: "keys" },
    { on: "It takes him three goes", cue: "starter" },
  ] },
  carwash: { sounds: { horn: ["horn-far", { db: -10, low: 5000, pan: 0.5 }] }, at: [
    { on: "He turns the hose down", mix: { wash: at(-19, { low: 2400 }) } },
    { on: "He does the whole", mix: { wash: at(-9) }, over: 0.6 },
    { on: "He turns the sound down", cue: "phone-down", mix: { wash: at(-15) }, must: true },
  ] },
  // 2 ─ Left
  roof: { at: [{ on: "It hits the wall", cue: ["door-low", { db: -10 }] }, { on: "It goes on the roof", cue: "tin-roof", must: true }] },
  gate: { at: [{ on: "putting the lid back on his flask", cue: ["glass", { db: -20, low: 2200 }], again: [1.1] }] },
  paper: { at: [{ on: "He turns the paper over", cue: "paper" }, { on: "The first pen doesn't work", cue: "pen" }] },
  "reveal-chips": { sounds: { phone: ["phone", { rings: 0 }] } },
  "wall-thud": { at: [{ on: "A dog starts", cue: "dog-far", again: [2.1, 3.7] }] },
  // 3 ─ The cage
  banned: { at: [{ on: "There's tape on your right boot", cue: "tape" }, { on: "He writes something down", cue: "pen" }] },
  cage1: { at: [
    { on: "The fence rattles", cue: "fence", again: [1.3] },
    { on: "The light buzzes", mix: { lamp: at(-3) }, over: 0.5 },
  ] },
  lesson: { at: [{ on: "The light goes off on its own", cue: "light-off", mix: { lamp: null }, over: 0.03, must: true }] },
  cass: { at: [{ on: "A bus goes past", cue: "bus" }, { on: "That's my bus", cue: ["bus", { db: -14 }] }] },
  stool: { mix: { "rain-roof": at(-18, { low: 1200 }) }, at: [
    { on: "Dad turns over a page", cue: "paper", again: [1.9] },
    { on: "She goes round his ears", cue: "scissors", again: [2.6] },
  ] },
  flask: { at: [{ on: "He's got his car keys in his other hand", cue: "keys" }, { on: "He puts his car keys back", cue: "keys" }] },
  cage2: { at: [{ on: "He looks at his foot", cue: "fence" }, { on: "a dog goes mad", cue: "dog-far", again: [1.4, 2.6] }] },
  // 4 ─ Saturday
  tunnel1: { at: [{ on: "Four thousand people", mix: { "crowd-small": at(-3, { low: 1500 }) } }] },
  after: { sounds: { crowd: ["crowd", { db: -8 }] }, at: [{ on: "Up in the stand", mix: { "crowd-small": all(-14) }, over: 3 }] },
  radio: { mix: { set: at(-11, { low: 2600, high: 300 }) } },
  folder: { at: [{ on: "He's got his pen out", cue: ["zip", { db: -24 }] }, { on: "He writes it down", cue: "pen" }, { on: "He does the zip up slowly", cue: "zip" }] },
  chippy: { at: [{ on: "He folds the chip paper up", cue: "paper" }] },
  glovebox: { at: [{ on: "The glovebox won't shut", cue: "glovebox" }, { on: "You shut the glovebox. It opens", cue: "glovebox-again" }] },
  // 5 ─ Rooked
  january: { sounds: { crowd: "left-foot" } },
  shop: { at: [
    { on: "Don't go to the shop", mix: { wash: at(-15, CAN_HEAR) }, over: 0.05 },
    { on: "It's Marv", stop: true, mix: { wash: at(-13, CAN_HEAR) }, over: 0.05 },
    { on: "Any shop", after: 1.2, mix: { wash: null }, over: 0.05, must: true },
    { on: "He hangs up", mix: { wash: null }, over: 0.05, must: true },
    { on: "Six hundred messages", cue: "text", again: [0.5, 0.8, 1.6, 1.9, 3.1] },
    { on: "Dad's filling the kettle", cue: "kettle" },
    { on: "He's left the tap on", mix: { wash: at(-22, { high: 900, low: 6000 }) } },
  ] },
  meeting: { at: [{ on: "He writes it down", cue: "pen" }, { on: "Vic opens it out", cue: "paper" }] },
  press: { at: [{ on: "Somebody writes it down", cue: "pen" }] },
  hut: { mix: { set: at(-15, { low: 1100 }) } },
  tunnel2: { sounds: { crowd: ["left-foot", { db: -13, low: 600 }], "chant-who-are-ya": ["chant-who-are-ya", { db: -6, low: 700 }] }, at: [{ on: "WHO ARE YA? WHO ARE YA?", cue: ["chant-who-are-ya", { db: -5, low: 900 }] }] },
  spot: { mix: { "crowd-small": all(-7) }, at: [
    { on: "The end that was singing has stopped", mix: { "crowd-small": all(-14) }, over: 0.8 },
    { on: "It starts up again. It's louder", cue: ["chant-who-are-ya", { db: -4 }], again: [5], mix: { "crowd-small": all(-5) }, must: true },
  ] },
  // parked by the bins: no engine, no radio, rain, and one stroke of the wipers when he does the stick
  spell: { mix: { van: null, "rain-roof": at(-5), "rain-open": all(-13, { high: 500 }), gap: at(-19, { low: 1500 }) }, at: [
    { on: "He's doing them with the stick", cue: "wiper", again: [3.2] },
    { on: "He does the wipers", cue: "wiper" },
    { on: "The glovebox drops open", cue: "glovebox", must: true },
    { on: "You get out", cue: ["shut", { db: -9 }], mix: { "rain-roof": null, gap: null, "rain-open": all(-5) }, over: 0.4 },
    { on: "The van comes along next to you", cue: "indicator", mix: { van: at(-9) } },
    { on: "holds it up against the window", mix: { gap: null, "rain-open": all(-24, { low: 700 }), van: at(-5) } },
  ] },
  // 6 ─ Half each
  "wall-named": { at: [{ on: "The whole row", cue: ["door-high", { db: -13 }], must: true }] },
  "wall-end": { at: [{ on: "He puts it through your letter box", cue: "letterbox", must: true }] },
  // one kick, the fence, nothing. No train, no dog, nobody
  "cage-empty": { spots: [], at: [{ on: "The light goes off on its own", cue: "light-off", mix: { lamp: null }, over: 0.03, must: true }] },
  stool2: { spots: [now("scissors", 5, 10, { db: -19 })], at: [{ on: "She's cutting your hair", cue: "scissors" }] },
  grill: { spots: [now("glass", 9, 20), now("cutlery", 5, 11), now("fruit-machine", 40, 75, { first: 14 })], at: [
    { on: "It works first time", cue: "pen", must: true },
    { on: "It's raining", mix: { "rain-open": all(-14, { low: 2600 }) } },
  ] },
  bonnet: { mix: { wash: at(-11, { low: 3000 }) }, at: [
    { on: "He signs it", cue: "pen", must: true }, { on: "Then he signs it", cue: "pen", must: true },
    { on: "Somebody drives in", cue: "car-past", mix: { wash: at(-9) } },
  ] },
  page: { at: [{ on: "There's a text on top of it", cue: "text" }] },
  eight: { at: [{ on: "and a dog", cue: "dog" }, { on: "He writes one name on the sheet", cue: "pen", must: true }] },
  // an old car by the gate, wipers going, no rain. They stop when he has made his mind up
  goalmouth: { spots: [now("birds", 8, 18, { first: 3 }), now("wiper-far", 1.6, 1.6, { first: 9, pan: 0.5 })] },
  twocars: { spots: [now("birds", 8, 18, { first: 3 })] },
  asked: { spots: [now("birds", 8, 18, { first: 3 }), now("wiper-far", 1.6, 1.6, { first: 0.4, pan: 0.5 })], at: [{ on: "the wipers stop", after: 0.9, cue: ["wiper", { db: -19, low: 3000, pan: 0.5 }], must: true }] },
  // 7 ─ One place
  cones: { at: [{ on: "He tears a page out", cue: "tear", must: true }] },
  bigtelly: { mix: { set: at(-9, { low: 3200 }), pub: at(-12) }, at: [
    { on: "Your phone goes", cue: "text" }, { on: "It says: lol", cue: "text" }, { on: "It says: shin", cue: "text" }, { on: "It says: dont tell anyone", cue: "text" }, { on: "It says: ta", cue: "text" },
  ] },
  machine: { spots: [now("cutlery", 9, 20)] },
  five: { mix: { "crowd-small": all(-6) }, sounds: { crowd: ["crowd", { db: -11 }] }, at: [
    { on: "leaning on his horn", cue: "horn-far" },
    { on: "You can't hear it", mix: { "crowd-small": all(-24, { low: 600 }) }, over: 0.3 },
    // the whole ground stops breathing, and there it is
    { on: "It hits the bar", mix: { "crowd-small": all(-24) }, over: 0.08, must: true }, { on: "You can hear the bar", cue: "bar", must: true },
    { on: "It hits the post", mix: { "crowd-small": all(-24) }, over: 0.08, must: true }, { on: "You can hear the post", cue: "bar", must: true },
    { on: "a very clean car starts its engine", cue: ["starter", { db: -19, low: 1500, pan: 0.4 }] },
    { on: "Theirs goes over", mix: { "crowd-small": all(-8) } },
  ] },
  // 8 ─ Second half. The window: shut, and then an inch, and it is back
  box: { at: [
    { on: "winds it down an inch", cue: "winder", mix: { van: at(-4), gap: at(-7), "air-day": all(-13) }, over: 1.6, must: true },
    { on: "It's a box", cue: "box" }, { on: "puts the lid back on", cue: "box" }, { on: "puts the indicator on", cue: "indicator" },
  ] },
  box2: { at: [
    { on: "wind it down an inch", cue: "winder", mix: { van: at(-4), gap: at(-7), "air-day": all(-13) }, over: 1.6, must: true },
    { on: "There's a box on the seat", cue: "box" }, { on: "puts the indicator on", cue: "indicator" },
  ] },
  tunnel3: { mix: { "crowd-big": at(-4, { low: 1700 }) }, at: [
    { on: "You can see his mouth going", mix: { "crowd-big": at(-2, { low: 2400 }) } },
    { on: "He's looking straight ahead", mix: { "crowd-big": at(-5, { low: 600 }) }, over: 2 },
    { on: "They squeak", cue: "squeak", mix: { "crowd-big": at(-9, { low: 420 }) }, over: 0.5, must: true },
  ] },
  nine: { mix: DEAF, at: [{ on: "You take yours off", cue: "boots" }, { on: "He writes it down", cue: "pen", must: true }] },
  steps: { mix: { "crowd-big": at(-6, { low: 480 }) } },
  book: { at: [
    { on: "He's got his pen on the paper", mix: { "crowd-big": all(-16, { low: 900 }) }, over: 1.5 },
    { on: "The yellow card comes out", mix: { "crowd-big": all(-8) }, over: 0.5 }, { on: "The ref", mix: { "crowd-big": all(-10) } },
    { on: "He writes it down", cue: "pen", must: true }, { on: "You watch him write it", cue: "pen" },
    { on: "Level", cue: ["crowd-big", { db: -12 }], mix: { "crowd-big": all(-8) } },
  ] },
  photo: { mix: DEAF, sounds: { phone: "ringing" }, at: [
    { on: "I've got a minibus in", mix: { wash: at(-14, CAN_HEAR) }, over: 0.05 },
    { on: "for a second", after: 1.2, mix: { wash: null }, over: 0.02, must: true },
  ] },
  secondhalf: { at: [{ on: "The board goes up", cue: ["crowd-big", { db: -15 }] }] },
  mic: { at: [{ on: "There's a camera in your face", mix: { "crowd-big": all(-13) }, over: 3 }] },
  "end-each": { at: [{ on: "He pulls the boots off", cue: ["boots", { db: -17 }] }] },
  "end-pair": { at: [{ on: "A very clean car goes past", cue: "car-past" }, { on: "It's started raining", mix: { "rain-roof": at(-9), "rain-open": all(-19, { high: 900 }) }, over: 4, must: true }] },
  "end-other": { at: [{ on: "puts the lid back on", cue: "box" }] },
  "end-telly": { at: [
    { on: "The window winds down", cue: "winder" },
    { on: "He turns the hose off", mix: { wash: null }, over: 0.5, must: true },
  ] },
  "end-both": { at: [{ on: "You knock the wipers on by accident", cue: "wiper", again: [1.5, 3] }] },
  "other-half": { at: [
    { on: "An old car pulls in", cue: "car" }, { on: "The window winds down", cue: "winder" },
    { on: "The window goes up", cue: "winder", mix: { "rain-open": all(-7) } }, { on: "He watches the car", cue: ["car-past", { db: -16 }] },
    { on: "He turns the sound up", cue: "phone-up", must: true },
  ] },
};

// ── matches ────────────────────────────────────────────────────────────

const crowd = (db: number): MatchSound => ({ mix: { "crowd-small": all(db) } });
const final = (db: number): MatchSound => ({ mix: { "crowd-big": all(db) } });

export const MATCHES: Record<string, MatchSound> = {
  // the first kick of the game: rain, a thud, and nothing where the net should be
  firsthalf: {}, sunday: { mix: { "crowd-line": all(-9), "rain-open": all(-9) } },
  roof: { hits: ["door-low"] },
  // three kicks at a garage door. In October it comes back somewhere else every time; in February, to the same place
  garages1: { hits: ["door-low", "door-high", "door"] }, garages2: { hits: ["door"] }, garages3: { hits: ["door-high"] },
  trial: {}, trialgame: { spots: [now("shouts", 6, 14, { first: 3 })] }, tape: {}, hedge: {}, foot2: {},
  cage1: { hits: ["fence"] }, cage2: { hits: ["fence"] }, cage3: { spots: [], hits: ["fence"] },
  debut: crowd(-7), january: { ...crowd(-7), spots: [now("left-foot", 20, 35, { first: 6, db: -15 })] },
  derby1: { ...crowd(-5), spots: [now("chant-who-are-ya", 14, 26, { first: 4, db: -13 })] }, derby2: { ...crowd(-5), spots: [now("chant-who-are-ya", 14, 26, { first: 5, db: -12 })] },
  rec2: { mix: { "crowd-line": all(-15) } },
  april: { mix: { "crowd-small": all(-8), "crowd-big": null, "air-day": null } },
  semi: crowd(-5), semi2: crowd(-5), fifth: crowd(-13),
  final1: final(-6), secondmarv: final(-6), lastmarv: final(-8), secondpair: final(-6), lastpair: final(-8),
  secondother: final(-6), hispen: final(-13), lastother: final(-8), secondalone: final(-6), lastalone: final(-8),
};

// ── music ──────────────────────────────────────────────────────────────

/** One piece: its files (`at`: seconds in; `to`: cut there), how loud, and what it comes out of. */
export interface Piece { files: { file: string; at?: number; to?: number }[]; db: number; low?: number; high?: number; /** The place's own one of these is quiet while it plays. */ instead?: Loop }
export type PieceName = keyof typeof PIECES;

/** Seconds of four bars: where the answer comes in. */
export const HALF = 12.632;
export const PIECES = {
  /** Jamie's half, his piano. It asks, and stops. */
  asks: { files: [{ file: "story-asks-piano" }], db: -9 },
  /** Marv's half, his clarinet. It is the answer, half a beat late. */
  answers: { files: [{ file: "story-answers-clarinet" }], db: -6 },
  "asks-his": { files: [{ file: "story-asks-clarinet" }], db: -6 },
  "answers-mine": { files: [{ file: "story-answers-piano" }], db: -9 },
  /** After "Say it.": he does not wait for you to finish, you do not wait for him, and neither of you gets to the end. */
  clash: { files: [{ file: "story-asks-piano", to: 5.6 }, { file: "story-answers-clarinet", at: 3.5, to: 6.9 }], db: -8 },
  each: { files: [{ file: "story-each" }], db: -7 },
  pair: { files: [{ file: "story-pair" }], db: -7 },
  /** Both halves, one piano. */
  alone: { files: [{ file: "story-asks-piano", to: HALF + 0.1 }, { file: "story-answers-piano", at: HALF }], db: -8 },
  telly: { files: [{ file: "story-each" }], db: -9, low: 3000, high: 500 },
  hiding: { files: [{ file: "story-hiding" }], db: -10, instead: "clock" },
  walkout: { files: [{ file: "story-walkout" }], db: -8 },
  under: { files: [{ file: "story-under" }], db: -14 },
  stab: { files: [{ file: "story-stab" }], db: -7 },
  dad: { files: [{ file: "story-dad" }], db: -13 },
} satisfies Record<string, Piece>;

export interface Score {
  /** The scene, "match x", or "ending x". */
  in: string;
  piece: PieceName;
  /** The words it starts on ("[title]": as the title goes up; none: with the picture). It ends by itself, at [slow], at `until`, or with the scene. */
  from?: string;
  until?: string;
  /** It goes on into whatever comes next. */
  carry?: true;
  why: string;
}
/** THE ONLY SCENES WITH MUSIC. One more place: while you choose, if one of the answers hides something (offersLie, chapters 1 to 4). */
export const SCORE: Score[] = [
  { in: "rec-half", piece: "asks", from: "[title]", carry: true, why: "HALF EACH goes up, and we hear one half. It stops where the other should come in, and the match starts." },
  { in: "call", piece: "asks", from: "You stop chewing", why: "Somebody rang. It plays under the praise, and [slow] takes it away at 'That left foot', which isn't his." },
  { in: "tunnel1", piece: "walkout", why: "The only big music in the story: the walk out, once, when it is still a dream." },
  { in: "after", piece: "asks", from: "Row F.", why: "The happiest night, and it is still only half a tune. The seat next to his mum is empty." },
  { in: "chippy", piece: "clash", from: "There isn't a next one", carry: true, why: "'Say it.' He didn't. The two halves play over each other for the first time, and both give up." },
  { in: "shop", piece: "stab", from: "ROOKED", why: "The paper lands. One hit, then the kitchen clock." },
  { in: "press", piece: "hiding", until: "[slow]", why: "The lie's held note, in front of thirty phones. [slow] takes it: he answers in a silent room." },
  { in: "hut", piece: "answers", carry: true, why: "Marv alone on screen for the first time: his half of the tune, on its own, and nobody told us there was one." },
  { in: "spell", piece: "dad", from: "He didn't want the toilet", until: "[slow]", why: "Dad's confession, barely there. Gone before 'He asked me how to spell it.'" },
  { in: "wall-list", piece: "hiding", from: "He's counting on his fingers", until: "[slow]", why: "The same held note, now it is Marv who counts the lies." },
  { in: "wall-named", piece: "asks-his", from: "I want somebody to wash my kit", why: "Marv says what he wants. Jamie's question, on Marv's clarinet." },
  { in: "eight", piece: "answers-mine", from: "He writes one name on the sheet", carry: true, why: "The Rec again, golden, a boot each: Marv's answer, on Jamie's piano." },
  { in: "goalmouth", piece: "asks-his", from: "I want somebody to wash my kit", why: "As at the wall, if it is here he says it." },
  { in: "end-each", piece: "each", from: "Seat nine's got somebody in it", carry: true, why: "Half each: the whole tune, his piano, then Marv's clarinet, then both." },
  { in: "end-pair", piece: "pair", from: "It's started raining", carry: true, why: "The pair of you: both at once from the first bar, and this time it fits." },
  { in: "ending both", piece: "alone", why: "He took both halves: the whole tune, on one piano." },
  { in: "ending other", piece: "asks", why: "The other lot: his half, and it stops." },
  { in: "ending telly", piece: "telly", why: "On the telly: the whole tune, tiny, out of the speaker in Baz's hut." },
  { in: "other-half", piece: "answers", why: "After the credits. The bus stop, and the half of the tune we never heard in October." },
  ...["debut", "derby1", "semi", "semi2", "final1", "secondmarv", "lastmarv", "secondpair", "lastpair", "secondother", "lastother", "secondalone", "lastalone"].map((m): Score => ({ in: `match ${m}`, piece: "under", why: "A big match: something low under the crowd, no tune." })),
];

/** An answer that hides something: the lies the book counts, and saying nothing when that is one. */
const HIDES = new Set(["denied", "liedCass"]);
export const isLie = (o: Pick<ChoiceOption, "effects">): boolean => o.effects.some((e) => (e.key === "lies" && e.op === "+") || HIDES.has(e.key));
/** While these answers are up, the held note and the clock: until the paper (chapter 5) there is something to hide. */
export const offersLie = (options: ChoiceOption[], chapter: number): boolean => chapter <= 4 && options.some(isLie);
export const LIE: PieceName = "hiding";

// ── questions the player and the tests ask ─────────────────────────────

const change = (m: Mix, c?: MixChange): Mix => {
  const out: Mix = { ...m };
  for (const k of Object.keys(c ?? {}) as Loop[]) { const v = c![k]; if (v) out[k] = v; else delete out[k]; }
  return out;
};
export { change as changeMix };

export interface Heard { mix: Mix; spots: Spot[]; feet: Feet | null; at: At[]; sounds: SceneSound["sounds"]; music: Score[] }
/** Everything a scene sounds like. */
export function soundFor(sceneId: string, place: StoryPlace, mood: StoryMood): Heard {
  const p = placeOf(place, mood), s = SCENES[sceneId] ?? {};
  return { mix: change(p.mix, s.mix), spots: s.spots ?? p.spots ?? [], feet: p.feet ?? null, at: s.at ?? [], sounds: s.sounds ?? {}, music: SCORE.filter((x) => x.in === sceneId) };
}
export function matchSound(id: string, place: StoryPlace, mood: StoryMood): Heard & { hits: CueName[] } {
  const p = placeOf(place, mood), m = MATCHES[id] ?? {};
  return { mix: change(p.mix, m.mix), spots: m.spots ?? p.spots ?? [], feet: null, at: [], sounds: {}, music: SCORE.filter((x) => x.in === `match ${id}`), hits: m.hits ?? [] };
}
/** A cue as it is played: by name, or by name with something changed. */
export function cueOf(c: Sounds | string): Cue | null {
  if (typeof c === "string") return (CUES as Record<string, Cue>)[c] ?? null;
  return { ...CUES[c[0]], ...c[1] };
}
/** [sound x] → its file. */
export const soundOf = (name: string): string | null => cueOf(name)?.file ?? null;

/** Seconds from the moment a line is up until the reader gets to these words (the talk screen's own pace, talk/talkText.ts). */
export function readAt(line: string, words: string): number {
  const i = line.indexOf(words);
  if (i <= 0) return words && i < 0 ? -1 : 0;
  return 0.35 + 0.28 * line.slice(0, i).trim().split(/\s+/).length;
}

/** The words after which the script goes to [black]: only then does the place stop dead. */
export function lastWords(s: StoryScene): Set<string> {
  const out = new Set<string>(), seen = new Set<string>();
  const follow = (i: number, text: string) => {
    for (let n = 0; n < 200 && i < s.steps.length; n++) {
      const x = s.steps[i], key = `${i}|${text}`;
      if (seen.has(key)) return;
      seen.add(key);
      if (x.t === "dir") { if (x.verb === "black") { out.add(text); return; } i++; }
      else if (x.t === "jump") i = x.to;
      else if (x.t === "if") { follow(x.else, text); i++; }
      else if (x.t === "set") i++;
      else return;
    }
  };
  s.steps.forEach((x, i) => {
    if (x.t === "line" || x.t === "narr") follow(i + 1, x.text);
    if (x.t === "choice") for (const o of x.options) follow(o.to, o.say ?? o.text);
  });
  return out;
}

/** Every file a scene can want (its matches, its music and the steps of whoever walks in it as well). */
export function filesFor(book: StoryBook, sceneId: string): string[] {
  const s = book.scenes[sceneId], out = new Set<string>();
  if (!s) return [];
  const cue = (c: Sounds | string) => { const q = cueOf(c); if (q) out.add(q.file); };
  const hear = (h: Heard) => {
    for (const l of Object.keys(h.mix)) out.add(`story-${l}`);
    for (const x of h.spots) cue(x.cue);
    for (const a of h.at) { if (a.cue) cue(a.cue); for (const l of Object.keys(a.mix ?? {})) if (a.mix![l as Loop]) out.add(`story-${l}`); }
    for (const m of h.music) for (const f of PIECES[m.piece].files) out.add(f.file);
  };
  const h = soundFor(s.id, s.place, s.mood);
  hear(h);
  for (const x of s.steps) {
    if (x.t === "dir" && x.verb === "sound") cue(h.sounds?.[x.args[0]] ?? x.args[0]);
    if (x.t === "dir" && h.feet && ["enter", "exit", "move"].includes(x.verb)) out.add(FEET[h.feet].file);
    if (x.t === "choice" && offersLie(x.options, s.chapter)) for (const f of PIECES[LIE].files) out.add(f.file);
    if (x.t === "play") { const m = book.matches[x.match]; if (m) { const k = matchSound(m.id, m.place, m.mood); hear(k); for (const c of k.hits) cue(c); } }
    if (x.t === "ending") for (const m of SCORE) if (m.in === `ending ${x.id}`) for (const f of PIECES[m.piece].files) out.add(f.file);
  }
  return Array.from(out);
}

/** A file's length, and where version n of it is. */
export function takeOf(file: string, n: number): { at: number; secs: number } | null {
  const f = STORY_FILES[file];
  if (!f?.takes) return null;
  const slot = f.secs / f.takes;
  return { at: ((n % f.takes) + f.takes) % f.takes * slot, secs: slot };
}

const WHERE: Record<StoryPlace, string> = {
  rec: "the Rec", cage: "the cage", carwash: "the car wash", kitchen: "the kitchen", busstop: "the bus stop", van: "the van", office: "the manager's office", tunnel: "the tunnel", pitch: "the ground",
  "dressing-room": "the dressing room", "press-room": "the press room", "training-ground": "the training ground", canteen: "the canteen", pub: "the pub", street: "your street", "car-park": "the car park", lounge: "the front room",
};
/** Where a file is heard, for the Sound Board: read off the tables above, so it is always true. */
export function whereHeard(file: string): string {
  const places = new Set<string>(), scenes = new Set<string>(), music: string[] = [];
  const cues = new Set((Object.keys(CUES) as CueName[]).filter((k) => CUES[k].file === file));
  const inMix = (m?: MixChange) => !!m && Object.keys(m).some((l) => m[l as Loop] && `story-${l}` === file);
  const inSpots = (s?: Spot[]) => !!s?.some((x) => cues.has(x.cue));
  const hit = (c?: Sounds) => !!c && cues.has(typeof c === "string" ? c : c[0]);
  for (const k of Object.keys(PLACES)) if (inMix(PLACES[k].mix) || inSpots(PLACES[k].spots) || (PLACES[k].feet && FEET[PLACES[k].feet!].file === file)) places.add(WHERE[k.split("/")[0] as StoryPlace]);
  for (const k of Object.keys(SCENES)) { const s = SCENES[k]; if (inMix(s.mix) || inSpots(s.spots) || s.at?.some((a) => hit(a.cue) || inMix(a.mix)) || Object.values(s.sounds ?? {}).some(hit)) scenes.add(k); }
  for (const k of Object.keys(MATCHES)) { const m = MATCHES[k]; if (inMix(m.mix) || inSpots(m.spots) || m.hits?.some((h) => cues.has(h))) scenes.add(`match ${k}`); }
  for (const s of SCORE) if (PIECES[s.piece].files.some((f) => f.file === file)) music.push(s.in);
  if (PIECES[LIE].files.some((f) => f.file === file)) music.push("every choice with a lie in it, chapters 1 to 4");
  const some = (x: string[]) => x.slice(0, 6).join(", ") + (x.length > 6 ? ` and ${x.length - 6} more` : "");
  const out = [places.size ? some(Array.from(places)) : "", scenes.size || music.length ? `scenes: ${some(Array.from(scenes).concat(music))}` : ""].filter(Boolean);
  if (!out.length && cues.size) out.push(`when the script asks for it ([sound ${Array.from(cues).join("] or [sound ")}])`);
  return `Half Each. ${out.join("; ")}.`;
}
