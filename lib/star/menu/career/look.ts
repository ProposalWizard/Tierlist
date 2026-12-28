/**
 * THE MAIN MENU THAT GROWS WITH YOUR CAREER (card E1; Harry, 28 Dec 2026: "I like the idea of a changing homescreen
 * per career but it has to look amazing"). Three ways to do it, seen on /star-menu-dev until Harry picks one:
 *
 *   you    your player from behind, your name and number on his back, at a place that grows with you
 *   ball   one old football that turns to gold panel by panel, your club's scarf laid in front of it
 *   name   your name in the world: chalk on a wall, a bedsheet, a mural, a tifo, then lights over the ground
 *
 * This file is pure (tests/star/careerMenu.mts): which picture, whose colours, which hair. The painting is paint.ts,
 * the screen components/star/menu/career/CareerMenu.tsx. The pictures are in public/star/menu/<look>/, their shirts,
 * scarves and cloth white, so any club can be painted on; frames.json holds where everything is in each.
 */
import type { CareerState } from "../../types";
import { hairState } from "../../barber";
import type { ToonHead } from "../../style3d/toon/bodies";
import { COLOUR_WORDS, profileOf } from "../../data/clubProfiles";
import { kitsOf } from "../../kits";
import { menuTier, type MenuTier } from "../mainMenu";
import FRAMES from "./frames.json";

export type CareerLook = "you" | "ball" | "name";
export const CAREER_LOOKS: { id: CareerLook; label: string }[] = [
  { id: "you", label: "You" }, { id: "ball", label: "The ball" }, { id: "name", label: "Your name" },
];

/** Five steps of a career: new, non-league, Football League, Premier League, Golden Ball. */
export type Stage = "new" | "non" | "lea" | "top" | "leg";
export const STAGES: { id: Stage; label: string }[] = [
  { id: "new", label: "New career" }, { id: "non", label: "Non-league" }, { id: "lea", label: "Football League" },
  { id: "top", label: "Premier League" }, { id: "leg", label: "Golden Ball" },
];
const TIER_STAGE: Record<MenuTier, Stage> = { first: "new", grassroots: "non", league: "lea", top: "top", legend: "leg" };

/** The step a career is on (menuTier's own rule); on trial, with no club yet, is still the start. */
export function stageOf(c: CareerState | null, club: string | null): Stage {
  const t = menuTier(c);
  return t === "grassroots" && !club ? "new" : TIER_STAGE[t];
}

// ── the kit ────────────────────────────────────────────────────────────────

export type Pattern = "plain" | "stripes" | "hoops" | "halves" | "quarters" | "sleeves" | "band" | "centre";
export interface KitDesign {
  pattern: Pattern;
  /** The shirt, and the colour of its stripes, sleeves or halves. */
  a: string; b: string;
  shorts: string;
  /** Name and number, and what they are printed on (a plain panel on a striped back), or null. */
  ink: string; panel: string | null;
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (v: number) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
export const lum = (h: string) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (x: string, y: string) => { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (b + 0.05); };
const far = (x: string, y: string) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const WHITE = "#F2F4F7", DARK = "#15171b";
/** The first of these that reads on `on` (3 to 1 or better), else the one that reads best. */
export function readable(on: string, ...choices: string[]): string {
  return choices.find((c) => contrast(c, on) >= 3) ?? [...choices].sort((x, y) => contrast(y, on) - contrast(x, on))[0];
}

/** The pattern in a club's own words ("Red and white stripes", "White with a red chest band"). */
export function patternOf(words: string): Pattern {
  const w = words.toLowerCase();
  if (/stripe/.test(w) && /central/.test(w)) return "centre";
  if (/stripe/.test(w)) return /tonal/.test(w) ? "plain" : "stripes";
  if (/hoop/.test(w)) return "hoops";
  if (/halves/.test(w)) return "halves";
  if (/quarter/.test(w)) return "quarters";
  if (/sleeve/.test(w)) return "sleeves";
  if (/band/.test(w)) return "band";
  return "plain";
}

export function kitDesign(club: string, custom?: CareerState["clubKits"]): KitDesign {
  const own = kitsOf(club).home, kit = kitsOf(club, custom?.[club]).home;
  const words = profileOf(club)?.homeKit?.pattern ?? "";
  // a kit the player has changed himself: his two colours, plain
  const changed = own.shirt !== kit.shirt || own.trim !== kit.trim;
  const pattern = changed ? "plain" : patternOf(words);
  let a = kit.shirt, b = kit.trim;
  if (!changed && pattern !== "plain") {
    // the colours as the words give them, in the shade our kits use where they are the same colour
    const named = Object.keys(COLOUR_WORDS).sort((x, y) => y.length - x.length);
    let rest = words.toLowerCase(); const found: { at: number; hex: string }[] = [];
    for (const n of named) { const at = rest.search(new RegExp(`\\b${n}\\b`)); if (at < 0) continue; found.push({ at, hex: COLOUR_WORDS[n] }); rest = rest.slice(0, at) + "#".repeat(n.length) + rest.slice(at + n.length); }
    const cols = found.sort((x, y) => x.at - y.at).map(({ hex }) => [kit.shirt, kit.trim].find((k) => far(k, hex) < 90) ?? hex);
    if (cols[0]) a = cols[0];
    if (cols[1]) b = cols[1];
    if (far(a, b) < 40) b = lum(a) > 0.5 ? DARK : WHITE;
  }
  const busy = ["stripes", "hoops", "halves", "quarters", "centre"].includes(pattern);
  const panel = busy ? (pattern === "centre" ? a : lum(a) > 0.6 ? b : a) : null;
  const other = panel === b ? a : b;
  return { pattern, a, b, shorts: kit.shorts ?? kit.trim, panel, ink: readable(panel ?? a, other, kit.trim, WHITE, DARK) };
}

// ── the player ─────────────────────────────────────────────────────────────

export type HairShape = "short" | "buzz" | "afro" | "locs" | "bun";
const SHAPE: Record<string, HairShape> = {
  buzz: "buzz", fade: "buzz", bald: "buzz", waves: "buzz", afro: "afro", highTop: "afro",
  twists: "locs", locsShort: "locs", locsLong: "locs", cornrows: "locs", braids: "locs", ponytail: "bun", manBun: "bun", locsBun: "bun",
};
/** The nearest of the five heads of hair there are pictures of. */
export function hairShape(c: Pick<CareerState, "hair" | "player">): HairShape {
  const head = (c.player.head3d ?? "h1") as ToonHead;
  const s = hairState(c, head);
  if (s.style === "own") return head === "h3" ? "buzz" : s.texture === "coily" && head === "h5" ? "afro" : "short";
  if (s.style === "curlyTop") return s.texture === "coily" ? "afro" : "short";
  return SHAPE[s.style] ?? "short";
}

// ── the pictures ───────────────────────────────────────────────────────────

export interface Frame { rect?: number[]; hairRect?: number[]; toWide: number[]; wide: number[] }
export const frameOf = (look: CareerLook, s: Stage) => (FRAMES as unknown as Record<CareerLook, Record<Stage, Frame>>)[look][s];
export const pictureOf = (look: CareerLook, s: Stage, wide: boolean) => `/star/menu/${look}/${s}${wide ? "-wide" : ""}.webp`;

/** Where the menu may start: the lowest thing that has to be seen, down the tall picture (0 to 1). */
const LOW: Record<CareerLook, Record<Stage, number>> = {
  you: { new: 0.635, non: 0.635, lea: 0.635, top: 0.635, leg: 0.635 },
  ball: { new: 0.73, non: 0.775, lea: 0.775, top: 0.775, leg: 0.775 },
  name: { new: 0.6, non: 0.615, lea: 0.6, top: 0.625, leg: 0.745 },
};
/** On a computer: how much bigger than the window, and the height of the picture's middle (0 to 1). */
const WIDE: Record<CareerLook, Record<Stage, [number, number]>> = {
  you: { new: [1.12, 0.46], non: [1.12, 0.46], lea: [1.12, 0.46], top: [1.12, 0.46], leg: [1, 0.36] },
  ball: { new: [1, 0.5], non: [1, 0.5], lea: [1, 0.5], top: [1, 0.5], leg: [1, 0.5] },
  name: { new: [1.15, 0.42], non: [1.2, 0.5], lea: [1.2, 0.45], top: [1.35, 0.45], leg: [1, 0.5] },
};

export interface Place { wide: boolean; x: number; y: number; w: number; h: number }
/** Where the picture goes in the window: filling it, with nothing that matters under the menu (menuH px tall on a phone). */
export function placePicture(look: CareerLook, s: Stage, vw: number, vh: number, menuH: number): Place {
  const f = frameOf(look, s);
  if (vw > vh) {
    const r = f.wide[0] / f.wide[1], [z, mid] = WIDE[look][s], at = 0.645;
    const h = Math.max(vh * z, (2 * at * vw) / r), w = h * r;
    return { wide: true, w, h, x: at * vw - w / 2, y: Math.min(0, Math.max(vh - h, vh / 2 - mid * h)) };
  }
  const h = Math.max(vh, (vw * 16) / 9), w = (h * 9) / 16;
  return { wide: false, w, h, x: (vw - w) / 2, y: Math.min(0, vh - menuH - LOW[look][s] * h) };
}
/** A point of the tall picture (0 to 1 each way) in the picture that is on show. */
export function spot(look: CareerLook, s: Stage, wide: boolean, u: number, v: number): [number, number] {
  if (!wide) return [u, v];
  const [a, b, c, d] = frameOf(look, s).toWide;
  return [a * u + b, c * v + d];
}

/** Where your name goes in the "name" pictures: left, top, right, bottom of the wall, sheet, mural, tifo or sky. */
export const NAME_BOX: Record<Stage, [number, number, number, number]> = {
  new: [0.195, 0.4, 0.835, 0.545], non: [0.145, 0.425, 0.865, 0.565], lea: [0.175, 0.4, 0.8, 0.56], top: [0.125, 0.375, 0.885, 0.595], leg: [0.125, 0.19, 0.875, 0.46],
};
