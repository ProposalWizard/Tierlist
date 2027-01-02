import * as B from "./rig";
import { EYES, HATS, ITEMS, TASH, THINGS } from "./props";
import type * as THREE from "three";
const { T } = B;
type Kit = { shirt: string; trim: string; shorts?: string };
interface Who { /** staff preset number, or a player's */ s?: number; p?: number; w?: string; kit?: Kit; num?: number; coat?: [string, string, string?]; hat?: string; eyes?: string; tash?: [string, string]; thing?: string | "ball"; big?: number; hold?: "head"; mood?: string; hair?: string; grey?: number; yaw?: number; shut?: boolean; two?: Who; bare?: boolean; ghost?: boolean; fur?: string; mesh?: string | null; cut?: object; rim?: string; head?: string }
const BAD: Kit = { shirt: "#17131c", trim: "#e0203a" };
export const WHO: Record<string, Who> = {
  gaffer: { s: 49, hat: "flat", coat: ["#7a4a28", "#f0e0c4", "#3a2a1c"], fur: "#efd9b8", mood: "angry", grey: 0.7, thing: "whistle", big: 0.85 },
  metronome: { s: 3, coat: ["#1f2a52", "#f4efe6", "#d01f2e"], mood: "smug", thing: "metronome", shut: true, tash: ["thin", "#1b1410"] },
  street: { p: 42, kit: { shirt: "#ffb81e", trim: "#d01f2e" }, mood: "happy", thing: "ball" },
  winger: { s: 58, kit: { shirt: "#1f9a5b", trim: "#f4efe6" }, tash: ["shoe", "#b98236"], mood: "proud", thing: "flag", big: 1.05 },
  thunder: { p: 13, kit: { shirt: "#1b1822", trim: "#ffd02e" }, mood: "angry", thing: "bolt", big: 1.05 },
  target: { p: 67, kit: { shirt: "#1f5cbe", trim: "#f4efe6" }, mood: "proud", thing: "ball", hold: "head" },
  poacher: { s: 41, hat: "trilby", coat: ["#3f5a34", "#e8dcc0", "#8a5a20"], mood: "smug", hair: "#a8552a", thing: "boots" },
  twins: { p: 48, kit: { shirt: "#d01f2e", trim: "#f4efe6" }, mood: "happy", two: { p: 48, kit: { shirt: "#1f5cbe", trim: "#f4efe6" }, mood: "happy" } },
  professor: { s: 45, eyes: "round", coat: ["#8a5a30", "#f4efe6", "#1f9a5b"], tash: ["walrus", "#e8e2d8"], grey: 1, mood: "worried", thing: "triangle" },
  driver: { s: 5, hat: "peaked", coat: ["#1f4fa8", "#f4efe6", "#d01f2e"], mood: "happy", thing: "wheel" },
  stylist: { w: "partner", eyes: "gold", fur: "#f4efe6", mood: "smug", thing: "rose" },
  veteran: { s: 44, coat: ["#1f5cbe", "#f4efe6", "#1f5cbe"], mood: "proud", thing: "medal", big: 1.15 },
  keeper: { p: 23, kit: { shirt: "#18b36a", trim: "#0e2a1c" }, mood: "shocked", thing: "ball", hat: "band" },
  ten: { p: 16, kit: { shirt: "#f4efe6", trim: "#d01f2e" }, num: 10, shut: true, mood: "smug", hat: "crown" },
  strikers: { p: 8, num: 9, kit: { shirt: "#f4efe6", trim: "#17131c" }, mood: "happy", two: { p: 32, num: 11, kit: { shirt: "#f4efe6", trim: "#17131c" }, mood: "proud" } },
  obsessed: { s: 31, coat: ["#3b2a5e", "#f4efe6", "#ffd02e"], mood: "worried", thing: "shoe", big: 1.1 },
  counter: { p: 9, kit: { shirt: "#17131c", trim: "#ffd02e" }, eyes: "shades", mood: "smug", thing: "bolt", big: 0.8 },
  lone: { p: 37, mesh: null, kit: { shirt: "#6b6678", trim: "#2b2733" }, mood: "angry", hat: "bobble", fur: "#4a4656" },
  bench: { w: "physio", mood: "sad", thing: "stop", big: 0.8 },
  purist: { s: 0, eyes: "monocle", coat: ["#17131c", "#fdfaf2", "#17131c"], mood: "proud", thing: "rose", tash: ["thin", "#dcd6ca"], grey: 1 },
  showman: { s: 54, hat: "top", coat: ["#c8202e", "#fdfaf2", "#ffd02e"], mood: "happy", tash: ["handle", "#17110e"] },
  starter: { p: 21, kit: { shirt: "#ffb81e", trim: "#17131c" }, mood: "happy", thing: "stop" },
  late: { s: 8, coat: ["#2b4a6e", "#f4efe6", "#d01f2e"], mood: "worried", thing: "clock", big: 1.1 },
  drill: { s: 50 - 1 + 1 - 8, hat: "beret", coat: ["#4d5a34", "#c8b98a", "#3a4426"], tash: ["walrus", "#8a4a20"], mood: "angry", bare: true },
  overlap: { p: 64, kit: { shirt: "#ff8a1e", trim: "#1b1822" }, mood: "happy", hat: "band" },
  schoolboy: { p: 24, hat: "school", eyes: "round", coat: ["#15306e", "#fdfaf2", "#ffb81e"], mood: "happy" },
  gambler: { s: 50, hat: "visor", coat: ["#f4efe6", "#17131c", "#d01f2e"], mood: "smug", thing: "dice", mesh: null },
  groundsman: { s: 20, hat: "bucket", coat: ["#4d6a34", "#c8b98a", "#4d6a34"], mood: "proud", thing: "rake" },
  academy: { w: "fan", eyes: "round", mood: "happy", thing: "board" },
  butcher: { s: 53, kit: { shirt: "#d01f2e", trim: "#f4efe6" }, tash: ["shoe", "#4a3020"], mood: "angry", thing: "ball" },
  supersub: { p: 36, kit: { shirt: "#8fd6ff", trim: "#17305e" }, mood: "proud", thing: "subs" },
  physio: { w: "physio", mood: "worried", thing: "bag" },
  kitman: { s: 23, hat: "bobble", coat: ["#1b1822", "#ffb81e", "#1b1822"], mood: "happy", thing: "shirt" },
  engine: { p: 15, kit: { shirt: "#17131c", trim: "#ffd02e" }, mood: "angry", thing: "cog" },
  agent: { s: 32, eyes: "shades", coat: ["#8a8f9c", "#f4efe6", "#d01f2e"], mood: "smug", thing: "phone" },
  owner: { s: 15, fur: "#8a5a30", coat: ["#4a1f5e", "#fdfaf2", "#ffd02e"], mood: "smug", thing: "coins", grey: 1 },
  tout: { s: 38, hat: "tout", coat: ["#3a3342", "#1f5cbe", "#3a3342"], mood: "smug", thing: "tickets" },
  chairman: { s: 43, eyes: "round", tash: ["walrus", "#2b2018"], coat: ["#15204a", "#fdfaf2", "#ffb81e"], mood: "proud", thing: "medal" },
  scout: { s: 27, hat: "bucket", coat: ["#b79f6b", "#f4efe6", "#8a7440"], mood: "neutral", thing: "binos", mesh: null },
  fourfour: { p: 38, kit: { shirt: "#ffd02e", trim: "#1f5cbe" }, mood: "happy", thing: "four" },
  ghost: { p: 17, skin: "#cfe2ff", hair: "#f2f8ff", kit: { shirt: "#dfefff", trim: "#9fc4ff" }, mood: "sad", ghost: true } as Who,
  both: { p: 49, kit: { shirt: "#1f5cbe", trim: "#ffd02e" }, mood: "proud", thing: "boots", big: 1.25 },
  loner: { p: 10, hat: "phones", mesh: "locsLong", kit: { shirt: "#2b2733", trim: "#6b6678" }, mood: "sad" },
  tightship: { s: 47 - 3, head: "m2", hat: "captain", coat: ["#15306e", "#fdfaf2", "#ffb81e"], mood: "proud", grey: 1, skin: "#e9b48c" } as Who,
  door: { s: 34, coat: ["#5e1424", "#17131c", "#17131c"], mood: "smug", thing: "turn", eyes: "shades" },
  // made to work together
  wonderkid: { p: 24, kit: { shirt: "#1f5cbe", trim: "#ffd02e" }, num: 17, mood: "happy", thing: "gem" }, songbook: { s: 5, hat: "bobble", fur: "#d01f2e", coat: ["#fdfaf2", "#d01f2e", "#fdfaf2"], mood: "shocked", thing: "notes" },
  mascot: { s: 12, hat: "bear", fur: "#e08a2e", coat: ["#e08a2e", "#ffd9a0", "#e08a2e"], mood: "happy", thing: "ball" }, collector: { p: 1, eyes: "round", kit: { shirt: "#39c06a", trim: "#fdfaf2" }, mood: "happy", thing: "album", big: 1.15 },
  cobbler: { s: 18, eyes: "round", tash: ["walrus", "#c9c2b4"], coat: ["#6b3a22", "#d8b98a", "#6b3a22"], grey: 1, mood: "neutral", thing: "hammer" }, pies: { s: 21, hat: "chef", tash: ["handle", "#4a2410"], coat: ["#fdfaf2", "#ff5b5b", "#fdfaf2"], mood: "happy", thing: "pie", big: 1.3 },
  mirror: { p: 52, kit: { shirt: "#8a93a8", trim: "#fdfaf2" }, mood: "smug", thing: "mirror" }, referee: { p: 27, kit: { shirt: "#17131c", trim: "#39e08a" }, mood: "happy", thing: "red" },
  superfan: { s: 48, hat: "bobble", fur: "#1f9a5b", coat: ["#1f9a5b", "#fdfaf2", "#1f9a5b"], tash: ["shoe", "#8a4a20"], mood: "shocked", thing: "scarf", big: 1.1 }, lawyer: { s: 2, hat: "wig", coat: ["#17131c", "#fdfaf2", "#fdfaf2"], mood: "smug", thing: "gavel" },
  shootcoach: { s: 57, hat: "peaked", coat: ["#d01f2e", "#fdfaf2", "#17131c"], mood: "angry", thing: "aim", big: 1.05 }, doctor: { s: 46, eyes: "round", coat: ["#f6f6f2", "#8fd6ff", "#1f5cbe"], mood: "shocked", thing: "flask", grey: 1 },
  goldman: { s: 36, hat: "beret", coat: ["#f4efe6", "#ffd02e", "#f4efe6"], tash: ["thin", "#1b1410"], mood: "proud", thing: "brush" }, rita: { w: "partner", eyes: "shades", fur: "#17131c", mood: "angry", thing: "shears" },
  banker: { s: 10, hat: "visor", eyes: "round", coat: ["#1b2a3a", "#f4efe6", "#1f9a5b"], mood: "worried", thing: "ledger", mesh: null }, bookie: { s: 29, hat: "flat", coat: ["#8a5a8a", "#fff0c8", "#ffb81e"], mood: "smug", thing: "slip", tash: ["thin", "#3a2418"] },
  seven: { p: 57, kit: { shirt: "#1f9a5b", trim: "#ffd02e" }, num: 7, mood: "happy", thing: "seven" }, mogul: { s: 33, eyes: "gold", fur: "#fdfaf2", coat: ["#fdfaf2", "#ffb81e", "#ffb81e"], mood: "smug", thing: "gem", big: 1.1 },
  taxman: { s: 17, hat: "trilby", eyes: "round", coat: ["#5a5f6e", "#f4efe6", "#17131c"], mood: "neutral", thing: "case", big: 1.1 }, auction: { s: 52, coat: ["#1f5cbe", "#fdfaf2", "#d01f2e"], tash: ["handle", "#8a8478"], grey: 0.9, mood: "shocked", thing: "paddle" },
  hatchet: { s: 14, coat: ["#2b2733", "#d01f2e", "#17131c"], mood: "angry", thing: "axe", bare: true, mesh: null }, streaker: { p: 54, kit: { shirt: "#f2b48e", trim: "#f2b48e" }, skin: "#f2b48e", mood: "shocked", hat: "bobble", thing: "cone" } as Who,
  binman: { s: 26, hat: "hard", coat: ["#ff8a1e", "#ffe27a", "#ff8a1e"], mood: "happy", thing: "bin", big: 1.1 }, skipper: { p: 66, kit: { shirt: "#d01f2e", trim: "#ffd02e" }, num: 4, mood: "proud", thing: "band" }, choir: { w: "fan", mood: "shocked", thing: "notes", fur: "#8a1fd0" },
  replay: { s: 39, hat: "phones", coat: ["#3a3342", "#8fd6ff", "#3a3342"], mood: "neutral", thing: "tele", big: 1.15 }, coats: { w: "reporter", fur: "#b3122a", mood: "happy", thing: "hanger", big: 1.1 }, subsclub: { p: 59, kit: { shirt: "#ff8a1e", trim: "#fdfaf2" }, mood: "sad", thing: "bench", big: 1.2, two: undefined },
  odd: { s: 56, coat: ["#8a1fd0", "#ffd02e", "#39e08a"], mood: "shocked", thing: "odd" }, even: { s: 40, coat: ["#0f8a7a", "#fdfaf2", "#0f8a7a"], mood: "neutral", thing: "even", shut: true }, analyst: { p: 28, eyes: "round", hat: "phones", kit: { shirt: "#17305e", trim: "#35a2ff" }, mood: "neutral", thing: "chart", big: 1.1 },
  memory: { s: 47, coat: ["#5a3d22", "#d8b98a", "#8a1f3a"], tash: ["walrus", "#dcd6ca"], grey: 1, mood: "angry", thing: "frame", big: 1.1, two: undefined },
  // the sides with a trick of their own
  midfield: { p: 14, kit: BAD, mood: "angry", thing: "board" }, stoppers: { p: 2, kit: BAD, mood: "angry", thing: "boots", big: 1.2 }, headers: { p: 31, kit: BAD, mood: "proud", thing: "ball", hold: "head" }, blockers: { p: 19, kit: BAD, mood: "angry", thing: "four" }, press: { p: 62, kit: BAD, mood: "shocked", thing: "bolt" }, kickers: { p: 41, mesh: null, kit: BAD, mood: "angry", thing: "boots", big: 1.2 }, trap: { p: 34, kit: BAD, mood: "smug", thing: "flag" }, time: { s: 25, kit: BAD, mood: "smug", thing: "clock" }, eleven: { p: 39, kit: BAD, num: 11, mood: "proud", two: { p: 20, num: 10, kit: BAD, mood: "angry" } }, kids: { s: 44, coat: ["#2b2436", "#c8c2d4", "#b3122a"], mood: "angry", thing: "medal" }, mud: { p: 32, kit: { shirt: "#5a3d22", trim: "#2b1c10" }, mood: "angry", thing: "ball" }, students: { p: 10, eyes: "round", mesh: null, kit: BAD, mood: "smug", thing: "board" }, tax: { s: 7, eyes: "shades", coat: ["#17131c", "#f4efe6", "#b3122a"], mood: "neutral", thing: "coins" }, wall: { p: 4, kit: { shirt: "#ff6a1e", trim: "#17131c" }, mood: "angry", thing: "four", big: 1.2 }, holders: { s: 41, coat: ["#17131c", "#f4efe6", "#ffd02e"], mood: "proud", hat: "crown", mesh: null }, snatch: { p: 12, kit: BAD, eyes: "shades", mood: "smug", thing: "stop" }, minds: { s: 34, hat: "top", coat: ["#2a1548", "#17131c", "#b3122a"], eyes: "shades", mood: "smug", thing: "triangle" },
  side0: { p: 27, kit: { shirt: "#f4efe6", trim: "#1b1a1c" }, mood: "angry" }, side1: { p: 30, kit: { shirt: "#1f5c9e", trim: "#f4efe6" }, mood: "smug" }, side2: { p: 55, kit: { shirt: "#8a1f3a", trim: "#8fc1d8" }, mood: "neutral" }, side3: { p: 3, kit: { shirt: "#1b1a1c", trim: "#efb021" }, mood: "proud" }, side4: { p: 46, kit: { shirt: "#2a7d4f", trim: "#f4efe6" }, mood: "angry" }, side5: { p: 26, kit: { shirt: "#8fc1d8", trim: "#20314f" }, mood: "smug" }, side6: { p: 18, kit: { shirt: "#e0641f", trim: "#1b1a1c" }, mood: "neutral" }, side7: { p: 61, kit: { shirt: "#20314f", trim: "#f4efe6" }, mood: "proud" },
  copycat: { w: "reporter", eyes: "round", mood: "smug", thing: "cards" },
};
/**
 * What makes each of them somebody: the head pushed out of true the way a cartoonist would. j jaw, c crown, l long face, n nose, e eyes, m mouth,
 * k chin, h the whole head, x thin neck, r lean in degrees; g where they look; f how hard they pull the face; hair and beard where the plain man had none.
 */
type Shape = { j?: number; c?: number; l?: number; n?: number; e?: number; m?: number; k?: number; h?: number; x?: number; r?: number; g?: [number, number]; f?: number; mesh?: string; beard?: object; mix?: Record<string, number> };
export const SHAPE: Record<string, Shape> = {
  gaffer: { j: 0.34, c: -0.12, n: 0.5, m: 0.2, k: 0.25, f: 1.35, r: -4 }, metronome: { l: 0.24, j: -0.2, n: 0.3, c: 0.1, r: 6 }, street: { e: 0.3, m: 0.5, j: -0.16, c: 0.18, r: -7, f: 1.15, mesh: "twists" },
  winger: { l: 0.2, n: 0.4, k: 0.35, m: 0.2, r: 5, mesh: "mullet" }, thunder: { j: 0.42, k: 0.4, c: -0.2, e: -0.12, f: 1.4, mesh: "highTop" }, target: { l: 0.34, k: 0.4, c: -0.1, n: 0.25, mix: { proud: 1, happy: 0.5 } },
  poacher: { j: -0.28, l: 0.14, n: 0.45, k: -0.2, e: 0.12, r: 8, f: 1.3, g: [0.8, 0] }, twins: { m: 0.3, e: 0.2 }, professor: { c: 0.42, j: -0.16, n: 0.45, e: 0.25, f: 1.1, g: [0.3, -0.1] },
  driver: { j: 0.44, n: 0.4, m: 0.4, h: 0.06, f: 1.2 }, stylist: { j: -0.22, k: 0.2, m: 0.28, r: 9 }, veteran: { j: 0.2, n: 0.45, k: 0.35, c: 0.06 },
  keeper: { e: 0.5, m: 0.5, j: 0.12, f: 1.1, r: -6 }, ten: { l: 0.16, j: -0.2, n: 0.2, r: 8, k: 0.15 }, strikers: { m: 0.26, k: 0.25 }, obsessed: { e: 0.55, l: 0.16, j: -0.26, m: -0.15, f: 1.2, g: [0.9, 0.4] },
  counter: { k: 0.32, j: -0.12, l: 0.16, r: -8, c: 0.05, mesh: "highTop" }, lone: { j: 0.3, e: -0.2, n: 0.3, c: -0.1, f: 1.35, r: 4 }, bench: { c: 0.2, j: 0.18, e: 0.2, m: -0.15, f: 1.1, r: 7 },
  purist: { l: 0.34, n: 0.42, j: -0.22, k: 0.2, r: 6 }, showman: { m: 0.5, j: 0.16, k: 0.3, e: 0.18, r: -8, f: 1.15 }, starter: { c: 0.2, j: -0.2, m: 0.5, e: 0.34, r: -9, f: 1.15 },
  late: { l: 0.28, e: 0.4, j: -0.15, n: 0.2, f: 1.2, r: 5 }, drill: { j: 0.5, c: -0.28, k: 0.42, n: 0.4, m: 0.3, e: -0.15, f: 1.45 }, overlap: { m: 0.5, l: 0.18, e: 0.25, r: -8, f: 1.1 },
  schoolboy: { c: 0.42, j: -0.3, e: 0.4, m: 0.3, k: -0.25, h: 0.08, mix: { happy: 1.05 } }, gambler: { l: 0.22, n: 0.35, k: 0.2, r: 8, f: 1.3, g: [-0.9, 0] }, groundsman: { j: 0.4, n: 0.55, c: -0.1, e: -0.1, mix: { proud: 0.8, happy: 0.5 } },
  academy: { c: 0.2, e: 0.34, m: 0.34, j: -0.1 }, butcher: { j: 0.55, c: -0.34, k: 0.35, n: 0.45, e: -0.2, h: 0.04, f: 1.5 }, supersub: { e: 0.25, k: 0.3, l: 0.1, r: -5, mesh: "slickBack", mix: { happy: 0.8, smug: 0.4 } },
  physio: { e: 0.42, j: -0.16, c: 0.1, m: -0.1, r: 6, f: 1.15 }, kitman: { j: 0.38, c: 0.1, m: 0.46, n: 0.35, e: 0.1, h: 0.05, f: 1.15 }, engine: { j: 0.3, e: -0.1, n: 0.3, k: 0.3, f: 1.4 },
  agent: { k: 0.42, j: 0.1, m: 0.45, c: 0.12, r: 8, mix: { smug: 0.7, happy: 0.7 } }, owner: { j: 0.5, c: -0.2, n: 0.4, k: 0.1, h: 0.05, f: 1.3 }, tout: { j: -0.24, n: 0.5, l: 0.2, r: -7, f: 1.35, g: [-1, 0.1] },
  chairman: { j: 0.55, c: -0.24, n: 0.45, h: 0.04, k: -0.1 }, scout: { l: 0.2, n: 0.5, e: 0.28, j: -0.1, r: 7, g: [1, 0], mix: { worried: 0.6, smug: 0.3 } }, fourfour: { j: 0.24, m: 0.4, k: 0.25, c: -0.15, mesh: "crew" },
  ghost: { e: 0.5, l: 0.26, j: -0.25, m: 0.3, f: 1.2 }, both: { c: 0.12, m: 0.4, e: 0.25, r: -6, mesh: "curlyTop", mix: { happy: 1 } }, loner: { c: 0.14, e: 0.16, j: -0.16, f: 1.15, r: 8 },
  tightship: { j: 0.36, n: 0.5, k: 0.25, e: -0.12, f: 1.2 }, door: { j: 0.5, k: 0.35, c: -0.32, n: 0.25, h: 0.04, f: 1.3 }, copycat: { j: -0.2, m: 0.25, e: 0.3, r: 8, f: 1.3, g: [-0.8, 0] },
  wonderkid: { c: 0.34, j: -0.28, e: 0.44, m: 0.34, k: -0.2, r: -7, mesh: "curlyTop", f: 1.1 }, songbook: { m: 0.7, j: 0.3, n: 0.3, f: 1.25, r: -6 }, mascot: { m: 0.55, j: 0.34, c: -0.05, n: 0.3, e: 0.2, f: 1.25 }, collector: { c: 0.36, j: -0.2, m: 0.5, e: 0.4, f: 1.2, r: 6, mesh: "crew" },
  cobbler: { l: 0.22, n: 0.6, j: -0.1, c: 0.15, r: 7, mix: { proud: 0.6, happy: 0.3 } }, pies: { j: 0.6, n: 0.35, m: 0.35, c: -0.1, h: 0.05, f: 1.25 }, mirror: { k: 0.4, l: 0.16, m: 0.3, r: -9, f: 1.35, mesh: "slickBack", g: [0.9, 0] }, referee: { k: 0.35, m: 0.55, l: 0.12, e: 0.2, f: 1.15, r: 5 },
  superfan: { j: 0.5, m: 0.65, e: 0.25, n: 0.3, f: 1.35, r: -5 }, lawyer: { l: 0.3, n: 0.5, j: -0.2, k: 0.3, r: 8, f: 1.3 }, shootcoach: { j: 0.44, k: 0.45, n: 0.3, e: -0.1, c: -0.15, f: 1.5 }, doctor: { c: 0.5, e: 0.5, j: -0.24, m: 0.34, r: -8, f: 1.15 },
  goldman: { l: 0.28, n: 0.45, k: 0.2, j: -0.18, r: 9, f: 1.2 }, rita: { k: 0.35, j: 0.1, n: 0.2, r: -6, f: 1.5 }, banker: { l: 0.2, c: 0.24, e: 0.34, n: 0.3, j: -0.24, f: 1.2, r: 5 }, bookie: { j: 0.4, n: 0.5, m: 0.34, r: -7, f: 1.3, mix: { smug: 0.8, happy: 0.6 } },
  seven: { m: 0.55, k: 0.25, e: 0.25, r: 7, mesh: "twists", f: 1.15 }, mogul: { j: 0.35, k: 0.4, m: 0.4, c: -0.1, r: 7, mix: { smug: 0.8, happy: 0.6 } }, taxman: { l: 0.38, n: 0.4, j: -0.3, e: 0.1, f: 1.1 }, auction: { m: 0.7, l: 0.2, n: 0.3, e: 0.35, r: -7, f: 1.15 },
  hatchet: { j: 0.6, k: 0.5, c: -0.36, e: -0.2, n: 0.3, h: 0.05, f: 1.55 }, streaker: { m: 0.6, e: 0.45, j: 0.14, k: 0.2, r: -10, f: 1.2, mix: { happy: 1.1 } }, binman: { j: 0.44, n: 0.45, m: 0.45, k: 0.2, f: 1.2 }, skipper: { k: 0.5, j: 0.35, c: -0.1, n: 0.2, f: 1.25, mesh: "crew", beard: { beard: 1 } },
  choir: { m: 0.65, e: 0.25, c: 0.1, r: 7, f: 1.25 }, replay: { c: 0.2, j: 0.3, e: -0.12, n: 0.35, r: 6, mix: { sad: 0.4 } }, coats: { j: 0.35, m: 0.4, n: 0.3, e: 0.15, h: 0.03, r: -5 }, subsclub: { l: 0.28, e: 0.3, j: -0.1, f: 1.3, r: 9, mesh: "mullet", g: [0.2, -0.7] },
  odd: { c: 0.44, e: 0.5, j: -0.3, n: 0.4, m: 0.3, r: 12, g: [0.9, 0.5], f: 1.15 }, even: { j: 0.28, k: 0.1, c: 0.1, m: -0.15, mix: { proud: 0.5 } }, analyst: { c: 0.3, l: 0.14, j: -0.24, n: 0.2, r: -5, mix: { smug: 0.4 } }, memory: { j: 0.3, n: 0.55, k: 0.35, e: -0.1, f: 1.5, r: 4 },
  midfield: { j: 0.3, k: 0.2, c: -0.1, f: 1.4, mesh: "crew" }, stoppers: { j: 0.52, c: -0.3, k: 0.4, n: 0.3, f: 1.5 }, headers: { c: 0.44, j: 0.1, n: 0.2, e: -0.1, mix: { angry: 0.6, proud: 0.6 } }, blockers: { j: 0.5, c: -0.2, k: 0.3, f: 1.4, mesh: "braids" }, press: { e: 0.5, m: 0.5, l: 0.14, f: 1.15, mix: { shocked: 0.9, angry: 0.7 } },
  kickers: { j: 0.44, n: 0.5, e: -0.1, c: -0.2, k: 0.2, f: 1.5, r: 6 }, trap: { l: 0.3, n: 0.45, j: -0.24, r: 8, f: 1.35, g: [-0.9, 0] }, time: { l: 0.14, j: 0.1, n: 0.2, e: 0.1, r: 9, f: 1.35, g: [0.2, 0.9] }, eleven: { j: 0.26, k: 0.25, f: 1.3 },
  kids: { j: 0.16, n: 0.5, l: 0.18, k: 0.2, f: 1.5 }, mud: { j: 0.4, e: -0.15, n: 0.4, k: 0.3, f: 1.5 }, students: { c: 0.4, j: -0.28, e: 0.3, n: 0.15, f: 1.3, r: 6 }, tax: { j: 0.44, c: 0.1, n: 0.2, k: -0.12, h: 0.04, mix: { angry: 0.45, smug: 0.5 } },
  wall: { j: 0.6, k: 0.5, c: -0.36, h: 0.06, f: 1.45 }, holders: { k: 0.3, j: 0.16, n: 0.25, r: 6, mix: { smug: 1.2 } }, snatch: { j: -0.25, k: 0.25, l: 0.2, r: -9, f: 1.35, mesh: "manBun" }, minds: { l: 0.36, j: -0.24, k: 0.3, r: 7, f: 1.4 },
  side0: { j: 0.35, n: 0.3, f: 1.4, mesh: "crew" }, side1: { j: 0.25, k: 0.4, c: -0.1, f: 1.35, beard: { beard: 1 }, r: 6 }, side2: { c: 0.2, e: 0.25, mix: { worried: 0.7 } }, side3: { k: 0.35, l: 0.15, mix: { proud: 1, smug: 0.5 } },
  side4: { j: 0.3, e: -0.1, f: 1.4 }, side5: { l: 0.28, n: 0.4, j: -0.2, f: 1.35, r: 7, mesh: "mullet" }, side6: { j: 0.1, e: 0.2, m: 0.3, mix: { happy: 0.9 } }, side7: { j: 0.3, k: 0.3, n: 0.3, mix: { proud: 0.8, angry: 0.3 } },
};
interface Marks { top: number[]; mid: number[]; nose: number[]; eyes: number[][]; mouth: number[]; chin: number[]; u: number }
type Px = { x: number; y: number; rx: number; ry: number; kx: number; ky: number };
/** The pushes, in the order they are made, for a head whose marks are known in the picture. */
function pushes(s: Shape, a: Marks): Px[] {
  const H = a.chin[1] - a.top[1], o: Px[] = [], add = (at: number[], rx: number, ry: number, kx = 0, ky = kx) => { if (kx || ky) o.push({ x: at[0], y: at[1], rx: rx * H, ry: ry * H, kx, ky }); };
  const jaw = [a.mid[0], a.mouth[1]], crown = [a.mid[0], a.top[1] + H * 0.22], wide = [a.mid[0], a.nose[1]];
  add(jaw, 0.85, 0.5, (s.j ?? 0) * 0.85, 0); add(crown, 0.9, 0.6, (s.c ?? 0) * 0.85, (s.c ?? 0) * 0.4); add(wide, 1.1, 0.95, -(s.l ?? 0) * 0.4, (s.l ?? 0) * 0.8); add([a.chin[0], a.chin[1] - H * 0.02], 0.32, 0.26, (s.k ?? 0) * 0.7, (s.k ?? 0)); add(a.mouth, 0.3, 0.2, s.m ?? 0, (s.m ?? 0) * 0.9); for (const e of a.eyes) add(e, 0.19, 0.17, (s.e ?? 0) + 0.12); add(a.nose, 0.19, 0.2, s.n ?? 0, (s.n ?? 0) * 0.8); add(wide, 1.15, 1.2, 0.12 + (s.h ?? 0)); return o;
}
/** Redraws a picture through the pushes. */
function push(src: CanvasImageSource, w: number, h: number, list: Px[]): HTMLCanvasElement {
  const A = document.createElement("canvas"); A.width = w; A.height = h; const g = A.getContext("2d", { willReadFrequently: true })!; g.drawImage(src, 0, 0); const I = g.getImageData(0, 0, w, h), O = g.createImageData(w, h), d = I.data, q = O.data, back = [...list].reverse();
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    let X = x, Y = y; for (const p of back) { const dx = X - p.x, dy = Y - p.y, r = (dx / p.rx) ** 2 + (dy / p.ry) ** 2; if (r < 1) { const f = (1 - r) ** 2; X = p.x + dx * (1 - p.kx * f); Y = p.y + dy * (1 - p.ky * f); } }
    if (X < 0 || Y < 0 || X >= w - 1 || Y >= h - 1) continue; const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, j = (y0 * w + x0) * 4, W4 = w * 4, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, e = fx * fy, al = d[j + 3] * a + d[j + 7] * b + d[j + W4 + 3] * c + d[j + W4 + 7] * e; if (al < 1) continue;
    for (let k = 0; k < 3; k++) q[i + k] = (d[j + k] * d[j + 3] * a + d[j + 4 + k] * d[j + 7] * b + d[j + W4 + k] * d[j + W4 + 3] * c + d[j + W4 + 4 + k] * d[j + W4 + 7] * e) / al; q[i + 3] = al;
  }
  g.putImageData(O, 0, 0); return A;
}
/** A bold edge round the whole shape, thicker below, as if inked by hand; and a touch more colour. */
function inked(g: CanvasRenderingContext2D, im: HTMLCanvasElement, x: number, y: number, w: number, h: number, t: number) {
  const m = document.createElement("canvas"); m.width = Math.ceil(w); m.height = Math.ceil(h); const k = m.getContext("2d")!; k.drawImage(im, 0, 0, w, h); k.globalCompositeOperation = "source-in"; k.fillStyle = "#0b0a1c"; k.fillRect(0, 0, m.width, m.height);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; g.drawImage(m, x + Math.cos(a) * t, y + Math.sin(a) * t + t * 0.25); } g.filter = "saturate(1.16) contrast(1.07)"; g.drawImage(im, x, y, w, h); g.filter = "none";
}
async function one(id: string, w: Who): Promise<B.Made> {
  if (w.w) return B.woman(w.w as never, `cup-${id}`);
  const preset = w.p !== undefined ? B.PR.PLAYER_PRESETS[w.p] : B.PR.STAFF_PRESETS[w.s ?? 0], hatted = !!w.hat && !["band", "crown", "visor", "phones"].includes(w.hat);
  return B.man(preset, `cup-${id}`, { kit: w.kit, num: w.num, suit: w.coat ? { coat: w.coat[0], trousers: w.coat[0], shirt: w.coat[1], tie: w.coat[2] ?? w.coat[0] } : undefined, hair: w.hair, grey: w.grey, head: w.head, skin: (w as { skin?: string }).skin, ...(hatted || w.mesh === null ? { hairMesh: null } : w.mesh ?? SHAPE[id]?.mesh ? { hairMesh: w.mesh ?? SHAPE[id].mesh } : {}), ...(SHAPE[id]?.beard ? { cut: SHAPE[id].beard } : {}) });
}
const ray = new T.Raycaster();
/** Where the skin is, straight back from in front at this height and side. */
function skin(m: B.Made, x: number, y: number, z: number): number { ray.set(new T.Vector3(x, y, z + 1), new T.Vector3(0, 0, -1)); const h = ray.intersectObject(m.p.body, false); return h.length ? h[0].point.z : z + 0.1; }
export async function draw(id: string, w = 280, h = 350, q = 0.86) {
  const who = WHO[id], all = [who, ...(who.two ? [who.two] : [])], made: B.Made[] = [], S = SHAPE[id] ?? {}, marks: Record<string, THREE.Object3D>[] = []; B.size(w * 2, h * 2);
  B.hemi.intensity = 0.75; B.hemi.groundColor.set("#7a6aa0"); B.key.intensity = 2.9; B.key.position.set(2, 3, 2.6); B.side.color.set("#8fc0ff"); B.side.intensity = 2.2; B.side.position.set(-3, 1.4, -0.5); B.setToonRim(B.T, { color: "#ffffff", strength: 1.1, from: [-0.6, 0.5, -1] });
  let eye = new T.Vector3();
  for (const [i, c] of Array.from(all.entries())) {
    const m = await one(id + (i || ""), c); made.push(m); B.scene.add(m.p.root); const clip = m.p.actions["boss-idle"] && (c.coat || c.w) ? "boss-idle" : "idle"; B.P3.poseClips(m.p, [[clip, 1.2, 1]]); m.p.root.updateMatrixWorld(true);
    const hb = B.bone(m, "Head"); m.p.root.position.x -= hb.x; m.p.root.position.z -= hb.z; m.p.root.updateMatrixWorld(true); m.face?.set({ face: B.FIE.blendEmotions(S.mix ?? { [c.mood ?? "neutral"]: S.f ?? 1.1 }), gaze: S.g ?? [0, 0], blink: c.shut ? 1 : 0 } as never); B.renderer.render(B.scene, B.cam);
    const bones = m.p.bones as Record<string, THREE.Object3D>, head = bones.Head, base = B.bone(m, "Head"); let topY = base.y + 0.3; for (let y = base.y + 0.34; y > base.y; y -= 0.004) { ray.set(new T.Vector3(0, y, 1), new T.Vector3(0, 0, -1)); if (ray.intersectObject(m.p.root, true).length) { topY = y; break; } }
    const kit = !c.w && String((m.p as never as { toonHead?: string }).toonHead ?? "").startsWith("h"), lo = kit ? -0.05 : -0.02, hi = kit ? 0.02 : 0.11; let ny = base.y + 0.06, nz = -9; for (let y = base.y + lo; y < base.y + hi; y += 0.005) { const k = skin(m, 0, y, 0); if (k > nz) { nz = k; ny = y; } } const ey = c.eyes || c.tash ? ny + (kit ? 0.047 : 0.036) : base.y + 0.095, put = (o: THREE.Object3D, x: number, y: number, zz: number) => { o.position.set(x, y, zz); B.scene.add(o); o.updateMatrixWorld(true); head.attach(o); };
    { const mk: Record<string, THREE.Object3D> = {}, at = (n: string, x: number, y: number) => { const o = new T.Object3D(); put(o, x, y, skin(m, x, y, 0)); mk[n] = o; }, eY = kit ? ny + 0.047 : ny + 0.036; at("nose", 0, ny); at("eL", -0.034, eY); at("eR", 0.034, eY); at("mouth", 0, ny - 0.036); at("chin", 0, ny - 0.072); const t = new T.Object3D(); put(t, 0, topY, 0); mk.top = t; const c0 = new T.Object3D(); put(c0, 0, ny, 0); mk.mid = c0; marks.push(mk); }
    if (c.hat) { const o = HATS[c.hat](), low = c.hat === "band" ? 0.62 : c.hat === "crown" ? 0.9 : c.hat === "visor" ? 0.66 : c.hat === "phones" ? 0.5 : 0.68; const y = base.y + (topY - base.y) * low; let r = 0.1; for (let x = 0.16; x > 0.05; x -= 0.003) { ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1)); if (ray.intersectObject(m.p.root, true).length) { r = x; break; } } const back = (() => { ray.set(new T.Vector3(0, y, -1), new T.Vector3(0, 0, 1)); const k = ray.intersectObject(m.p.root, true); return k.length ? k[0].point.z : -0.12; })(), front = skin(m, 0, y, 0), k = (r + (c.hat === "school" || c.hat === "peaked" ? 0.016 : 0.008)) / 0.1; o.scale.set(k, k, Math.max(k, ((front - back) / 2 + 0.008) / 0.1)); put(o, 0, y, (front + back) / 2); o.rotateX(-0.04); }
    if (c.eyes) { const o = EYES[c.eyes](); o.scale.setScalar(1.18); put(o, 0, ey, skin(m, 0.03, ey, 0) + 0.006); }
    if (c.tash) { const o = TASH[c.tash[0]](c.tash[1]); o.scale.setScalar(1.12); const ty = ny - 0.02; put(o, 0, ty, skin(m, 0, ty, 0) + 0.002); }
    if (c.fur) { const neck = B.bone(m, "neck"); for (let k = 0; k < 22; k++) { const a = (k / 22) * Math.PI * 2, o = new T.Mesh(new T.IcosahedronGeometry(0.05 + (k % 3) * 0.006, 1), new T.MeshStandardMaterial({ color: c.fur, roughness: 1, flatShading: true, emissive: c.fur, emissiveIntensity: 0.12 })); put(o, Math.sin(a) * 0.145, neck.y - 0.035 - Math.max(0, Math.cos(a)) * 0.055, neck.z + 0.01 + Math.cos(a) * 0.12); } }
    if (c.hold === "head") { const b = B.ballMesh(0.115); put(b, 0.01, topY + 0.1, 0.02); }
    if (c.ghost) m.p.root.traverse((o) => { const k = o as THREE.Mesh; if (!k.isMesh) return; for (const u of Array.isArray(k.material) ? k.material : [k.material]) { u.transparent = true; } });
    m.p.root.rotation.y = c.yaw ?? (i ? -0.16 : who.two ? 0.2 : 0.17); if (who.two) m.p.root.position.set(i ? 0.19 : -0.155, i ? -0.05 : 0.02, i ? -0.12 : 0); m.p.root.updateMatrixWorld(true); eye = eye.add(new T.Vector3(0, base.y + 0.03, 0).multiplyScalar(1 / all.length));
  }
  // one wide picture with room all round, pushed out of true, then framed on what came out
  const W = w * 2, H = h * 2, span = who.two ? 1.25 : 1.05, mid = eye.y - 0.02; B.cam.fov = 20; B.cam.up.set(Math.sin(((S.r ?? 0) * Math.PI) / 180), Math.cos(((S.r ?? 0) * Math.PI) / 180), 0); B.cam.position.set(0, mid - 0.05, span / 2 / Math.tan((10 * Math.PI) / 180)); B.cam.lookAt(0.01, mid, 0); B.cam.updateProjectionMatrix(); B.renderer.render(B.scene, B.cam);
  const at = (o: THREE.Object3D) => { const v = o.getWorldPosition(new T.Vector3()).project(B.cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; }, list = marks.flatMap((k) => pushes(who.two ? { ...S, h: -0.02 } : S, { top: at(k.top), mid: at(k.mid), nose: at(k.nose), eyes: [at(k.eL), at(k.eR)], mouth: at(k.mouth), chin: at(k.chin), u: 1 }));
  const pic = push(B.renderer.domElement, W, H, list), a = pic.getContext("2d")!.getImageData(0, 0, W, H).data; let top = 0, x0 = W, x1 = 0; find: for (; top < H; top++) { let n = 0; for (let x = 0; x < W; x++) if (a[(top * W + x) * 4 + 3] > 120 && ++n > 4) break find; }
  const chin = Math.max(...marks.map((k) => at(k.chin)[1])), low = Math.min(H, chin + (chin - top) * 0.1); for (let y = top; y < low; y += 2) for (let x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] > 120) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  for (const m of made) m.gone();
  const out = document.createElement("canvas"); out.width = w; out.height = h; const g = out.getContext("2d")!; g.imageSmoothingQuality = "high"; const k = Math.min((h * (who.hold ? 0.74 : 0.63)) / (chin - top), (w * 0.94) / (x1 - x0)), dy = h * 0.05 + Math.max(0, h * 0.62 - (chin - top) * k) * 0.45, mx = w * (who.thing && !who.hold ? 0.45 : 0.5) - ((x0 + x1) / 2) * k; inked(g, pic, mx, dy - top * k, W * k, H * k, w * 0.013);
  if (who.thing && !who.hold) { const o = who.thing === "ball" ? B.ballMesh(0.1) : THINGS[who.thing](), G = new T.Group(); G.add(o); G.rotation.set(0.1, -0.35, -0.14); B.scene.add(G); G.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(G), c = bb.getCenter(new T.Vector3()), z = bb.getSize(new T.Vector3()), R = Math.max(z.x, z.y) * 0.56; B.size(360, 360); B.cam.up.set(0, 1, 0); B.cam.fov = 20; B.cam.position.set(c.x, c.y, c.z + z.z / 2 + R / Math.tan((10 * Math.PI) / 180)); B.cam.lookAt(c); B.cam.updateProjectionMatrix(); B.renderer.render(B.scene, B.cam); const t = document.createElement("canvas"); t.width = t.height = 360; t.getContext("2d")!.drawImage(B.renderer.domElement, 0, 0); B.scene.remove(G); const e = w * 0.45 * Math.sqrt(who.big ?? 1); inked(g, t, w * 0.985 - e, h * 0.985 - e, e, e, w * 0.012); }
  return out.toDataURL("image/webp", q);
}
/** A thing from the shop, on its own. */
export async function item(id: string, w = 280, h = 280, q = 0.88) { const o = id === "ball" ? B.ballMesh(0.13) : ITEMS[id](), g = new T.Group(); g.add(o); B.size(w, h); g.rotation.set(0.12, id === "release" ? 0.25 : -0.42, 0); B.scene.add(g); B.hemi.intensity = 1.1; B.key.intensity = 3; B.key.position.set(1.5, 3, 3); B.side.color.set("#8fc0ff"); B.side.intensity = 2.4; B.side.position.set(-3, 1.4, -0.5); g.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(g), c = bb.getCenter(new T.Vector3()), s = bb.getSize(new T.Vector3()); B.cam.fov = 22; B.cam.up.set(0, 1, 0); B.cam.position.set(c.x, c.y + 0.05, c.z + (Math.max(s.x, s.y) * 0.56) / Math.tan((11 * Math.PI) / 180)); B.cam.lookAt(c); B.cam.updateProjectionMatrix(); const u = B.shot(q); B.scene.remove(g); return u; }
const q = new URLSearchParams(location.search), BG = ["#1747a6", "#b3181e", "#0f7a4a", "#d98a10", "#4a2a8a", "#148a9a"];
(async () => {
  await document.fonts.load("40px CrSlab").catch(() => 0); await B.ready(); (window as never as { ids: string[] }).ids = Object.keys(WHO);
  if (q.get("set") === "try") { const ids = q.get("items") ? Object.keys(ITEMS) : q.get("ids")?.split(",") ?? Object.keys(WHO); for (const [i, id] of Array.from(ids.entries())) { const f = document.createElement("span"); f.style.cssText = "display:inline-block;position:relative;font:13px sans-serif;color:#fff;margin:2px"; const im = new Image(); try { im.src = ITEMS[id] && q.get("items") ? await item(id) : await draw(id); } catch (e) { console.error(id, String(e)); } im.style.cssText = `display:block;background:radial-gradient(circle at 50% 35%,#fff5,transparent 65%),${BG[i % 6]};width:${q.get("w") ?? 150}px`; f.append(im, Object.assign(document.createElement("b"), { textContent: id, style: "position:absolute;left:4px;top:2px" })); document.body.append(f); } }
  setTimeout(() => ((window as never as { __sheetDone: boolean }).__sheetDone = true), 300);
})().catch((e) => { console.error(e); document.body.append(String(e.stack)); });
(window as never as { draw: unknown; item: unknown; items: string[] }).draw = draw; Object.assign(window, { item, items: Object.keys(ITEMS) });
