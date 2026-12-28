/**
 * A FOOTBALLER'S LIKENESS → HIS STYLE A LOOK (Harry, 17 Dec 2026: "we haven't updated the 3d engine with the
 * developments to 3d from the story work, we made so many different models").
 *
 * The story work built the people presets (presets.ts: heritage, hair texture, cuts, beards), fifteen modelled
 * hairstyles (style3d/toon/hairStyles.ts) and four re-shaped heads (h7 Broad jaw, h8 Long face, h9 Round face).
 * The match men never got them: six seeded heads, a skin and a hair colour picked apart from each other.
 * This file is the ONE place a footballer's look is worked out from four words, for every 3D football scene
 * (the real match, drills and Free Roam through playerLook.ts; the videos through play3d's `likeness`):
 *
 *   { skinTone, hairColour, hairStyle, facialHair }   (the UCL video's data/likeness.json uses the same names)
 *
 * Pure (no three.js). The same likeness and id give the same man every time.
 *   skinTone   playerIdentity.ts SKIN_TONES ids (porcelain … dark), a letter (P F L T O B D K) or a hex
 *   hairColour black, darkBrown, brown, lightBrown, chestnut, fair, blond, ginger, grey, white, bleached (dyed), or a hex
 *   hairStyle  bald, shaved, buzz, short, crew, crop, fade, quiff, slick, fringe, curly, curly-short, afro, high-top,
 *              twists, locs / dreads (long-locs for shoulder length), braids, cornrows, waves, long, bun, ponytail,
 *              man-bun, mullet, receding, thinning (and the likeness builder's "twists-or-dreads", "bun-or-ponytail")
 *   facialHair none, stubble, beard, goatee, moustache
 *
 * Rules kept from the presets (RUL-3D-010): a style is only worn on a hair texture it suits (no quiff on coily hair:
 * a coily "short" is a close crop), a beard needs a head with a beard modelled in (else it is drawn as heavy stubble),
 * and fair or grey hair keeps brows that read. Modelled hair (`hairMesh`) is only given when the caller can load it
 * (`meshes`); the re-shaped heads only when it can load them (`shapes`). Sizes are never touched (RUL-3D-006).
 */
import { SKIN_TONES } from "../playerIdentity";
import { MANAGER_HAIR_COLOURS } from "../managerFace";
import { hashId, type ToonHead } from "../style3d/toon/bodies";
import type { ToonHair, HairTexture } from "../style3d/toon/hairStyles";
import { allowedLook } from "./allowedLooks";
import { toonBrowDark, toonSkinHex } from "./paint"; // not from presets.ts: that brings the whole 3D people kit into the first screen
import type { HairCut, HairId } from "./presets";

export interface Likeness {
  skinTone?: string;
  hairColour?: string;
  hairStyle?: string;
  facialHair?: string;
}

export interface LikenessLook {
  /** The skin to paint (sRGB hex, toon-tuned: paint.ts toonSkinHex). */
  skin: string;
  /** Index into SKIN_TONES (0 lightest … 7 darkest). */
  skinIndex: number;
  hair: string;
  head: ToonHead;
  /** A modelled hairstyle worn on the close-cut head (null: the head's own hair). */
  hairMesh: ToonHair | null;
  /** The scalp and beard paint (people3d.ts PersonLook.hairCut). */
  hairCut: HairCut;
  /** How much darker than the hair the brows are drawn (people3d.ts PersonLook.browDark). */
  browDark: number;
  texture: HairTexture;
  /** What the face ends up with (a beard asked for on a head without one is heavy stubble). */
  beard: "none" | "stubble" | "beard";
}

export interface LikenessOpts {
  /** The caller can load the modelled hair files (public/star/people3d/hair/). */
  meshes?: boolean;
  /** The caller can load the re-shaped heads h7, h8, h9 (else every close crop is the Buzz & beard head h3). */
  shapes?: boolean;
}

/** Hair colours the likeness words can name: the presets' (managerFace.ts) and a few more for real players. */
export const LIKENESS_HAIR: Record<string, string> = {
  ...MANAGER_HAIR_COLOURS,
  lightBrown: "#7a5434",
  grey: "#8f8f8f",
  white: "#d6d6d2",
  bleached: "#e2cf94",
  platinum: "#e7e2cf",
  pink: "#d77a9c",
};

const norm = (s: unknown) => String(s ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");
const LETTER: Record<string, number> = { p: 0, f: 1, l: 2, t: 3, o: 4, b: 5, d: 6, k: 7 };

/** A skin word, letter or hex → an index into SKIN_TONES (unknown: Tan, the middle). */
export function skinIndexOf(v: unknown): number {
  const s = norm(v);
  const i = SKIN_TONES.findIndex((t) => t.id === s);
  if (i >= 0) return i;
  if (s.length === 1 && s in LETTER) return LETTER[s];
  if (/^#[0-9a-f]{6}$/.test(s)) {
    // the nearest of the eight by brightness
    const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
    const L = lum(s);
    let best = 3, d = Infinity;
    SKIN_TONES.forEach((t, k) => { const e = Math.abs(lum(t.hex) - L); if (e < d) { d = e; best = k; } });
    return best;
  }
  return 3;
}

/** A hair-colour word (or hex) → { hex, the presets' HairId for the brows }. */
export function hairColourOf(v: unknown): { hex: string; id: HairId; grey: number } {
  const s = norm(v).replace(/^dy(e|ed)?-/, "");
  if (/^#[0-9a-f]{6}$/.test(s)) return { hex: s, id: "brown", grey: 0 };
  const A: Record<string, string> = {
    bk: "black", black: "black", "jet-black": "black",
    db: "darkBrown", dark: "darkBrown", "dark-brown": "darkBrown", darkbrown: "darkBrown",
    br: "brown", brown: "brown", "mid-brown": "brown",
    lb: "lightBrown", "light-brown": "lightBrown", lightbrown: "lightBrown", chestnut: "chestnut", auburn: "chestnut",
    fair: "fair", "dark-blond": "fair", "dark-blonde": "fair", "dirty-blond": "fair",
    bl: "blond", blond: "blond", blonde: "blond", bleached: "bleached", "bleached-blond": "bleached", platinum: "platinum",
    gi: "ginger", ginger: "ginger", red: "ginger",
    gr: "grey", grey: "grey", gray: "grey", "salt-and-pepper": "grey", white: "white", pink: "pink",
  };
  const k = A[s] ?? "black";
  const id: HairId = k === "lightBrown" ? "chestnut" : k === "bleached" || k === "platinum" ? "blond" : k === "grey" || k === "white" || k === "pink" ? "fair" : (k as HairId);
  return { hex: LIKENESS_HAIR[k], id, grey: k === "grey" ? 0.6 : k === "white" ? 0.9 : 0 };
}

type Beard = "none" | "stubble" | "beard" | "goatee" | "moustache";
function beardWord(v: unknown): Beard {
  const s = norm(v);
  if (/^(b|beard|full|full-beard|short-beard)$/.test(s)) return "beard";
  if (/^(g|goatee)/.test(s)) return "goatee";
  if (/^(m|moustache|mustache|tache)/.test(s)) return "moustache";
  if (/^(s|stubble|light-stubble|designer)/.test(s)) return "stubble";
  return "none";
}

/** The close-cut heads a modelled style or a crop sits on: the Buzz & beard head and its three re-shapes. */
const CLOSE: readonly ToonHead[] = ["h3", "h7", "h8", "h9"];

/** His look from the four words. */
export function likenessLook(lk: Likeness, id: string, opts: LikenessOpts = {}): LikenessLook {
  const M = false;   // (no hairstyle is laid on a head any more: RUL-3D-026. The words still say which sculpted head is nearest)
  const u = (salt: string) => (hashId(`${id}#lk-${salt}`) % 10007) / 10007;
  const skinIndex = skinIndexOf(lk.skinTone);
  const hc = hairColourOf(lk.hairColour);
  const style = norm(lk.hairStyle) || "short";
  const want = beardWord(lk.facialHair);
  const beardy = want === "beard" || want === "goatee";
  const close: ToonHead = opts.shapes ? CLOSE[hashId(`${id}#lk-close`) % CLOSE.length] : "h3";
  // the texture: the style says it when it can; else his skin (a darker man's "short" is a coily close crop)
  // (a style that is only worn straight or wavy — a quiff, a fringe, a bun — says his hair is straight or wavy, whatever his skin)
  const coilyStyle = /afro|loc|dread|twist|braid|cornrow|wave|high-?top|coil/.test(style);
  const straightStyle = /quiff|slick|pomp|swept|side-?part|fringe|mop|bowl|french|bun|pony|tied|top-?knot|mullet/.test(style) && !coilyStyle;
  const texture: HairTexture = coilyStyle ? "coily" : /curl/.test(style) ? (skinIndex >= 5 ? "coily" : "curly")
    : straightStyle ? (skinIndex >= 3 ? "wavy" : "straight")
    : skinIndex >= 6 ? "coily" : skinIndex >= 5 ? (u("tex") < 0.6 ? "coily" : "curly") : skinIndex >= 3 ? (u("tex") < 0.5 ? "wavy" : "straight") : "straight";
  let head: ToonHead = close;
  let mesh: ToonHair | null = null;
  const cut: HairCut = { scalp: 0, beard: 0, stubble: 0 };
  const pick = <T,>(a: readonly T[], salt: string) => a[hashId(`${id}#lk-${salt}`) % a.length];
  if (/bald|shaved-head|skinhead/.test(style)) { head = close; cut.scalp = 1; }
  else if (/shav/.test(style)) { head = close; cut.scalp = 0.7; }
  else if (/buzz|fade|crop|skin-fade/.test(style) && !/curl/.test(style)) head = close;
  else if (/wave/.test(style)) { head = close; cut.pattern = 1; }
  else if (/cornrow/.test(style)) { head = close; cut.pattern = 2; }
  else if (/braid/.test(style)) { if (M) mesh = "braids"; else { head = close; cut.pattern = 2; } }
  else if (/afro/.test(style)) { if (M) mesh = "afro"; else head = "h1"; }
  else if (/high-?top|mohawk|mohican/.test(style)) { if (M) mesh = "highTop"; else head = texture === "coily" ? "h1" : "h2"; }
  else if (/twist.*dread|twists-or/.test(style)) { if (M) mesh = pick(["twists", "locsShort"] as const, "td"); else head = "h1"; }
  else if (/twist/.test(style)) { if (M) mesh = "twists"; else head = "h1"; }
  else if (/loc|dread/.test(style)) { if (M) mesh = /long|shoulder/.test(style) ? "locsLong" : /bun|tied|up/.test(style) ? "locsBun" : "locsShort"; else head = "h1"; }
  else if (/curl/.test(style)) { if (M && (beardy || texture === "coily" || u("curl") < 0.4)) mesh = "curlyTop"; else head = "h1"; }
  else if (/receding/.test(style)) { if (M) mesh = "receding"; else head = close; }
  else if (/thinning/.test(style)) { if (M) mesh = "thinning"; else { head = close; cut.scalp = 0.5; } }
  else if (/mullet/.test(style)) { if (M) mesh = "mullet"; else head = "h5"; }
  else if (/man-?bun|top-?knot/.test(style)) { if (M && beardy) mesh = "manBun"; else head = "h4"; }
  else if (/bun-or-pony|bun.*pony/.test(style)) { if (M) mesh = beardy ? "manBun" : pick(["manBun", "ponytail"] as const, "bp"); else head = "h4"; }
  else if (/pony|tied/.test(style)) { if (M) mesh = "ponytail"; else head = "h4"; }
  else if (/bun/.test(style)) { if (M && beardy) mesh = "manBun"; else head = "h4"; }
  else if (/long|shoulder/.test(style)) {
    if (texture === "coily") { if (M) mesh = "locsLong"; else head = "h1"; }
    else if (texture === "curly") { if (M) mesh = "curlyTop"; else head = "h1"; }
    else if (M) mesh = "ponytail"; else head = "h4";
  }
  else if (/quiff|slick|pomp|swept|side-?part/.test(style)) { if (M && (beardy || /slick/.test(style))) mesh = "slickBack"; else head = "h2"; }
  else if (/fringe|mop|bowl|french/.test(style)) { if (M && beardy) mesh = "crew"; else head = "h5"; }
  else {
    // "short", "crew" and anything else: a coily or curly short is a close crop (or the Curls head); straight or wavy short
    // is one of the crops the heads have, with a beard where one is wanted
    if (texture === "coily") head = close;
    else if (texture === "curly") { if (M && (beardy || u("cs") < 0.35)) mesh = "curlyTop"; else head = "h1"; }
    else if (/crew/.test(style) && M) mesh = "crew";
    else if (beardy) { if (M && u("sb") < 0.5) mesh = "crew"; else head = "h6"; }
    else { const o = M ? (["h6", "h5", "crew", "crew", "h2"] as const) : (["h6", "h5", "h6", "h2"] as const); const c = pick(o, "short"); if (c === "crew") mesh = "crew"; else head = c; }
  }
  // THE LIST (allowedLooks.ts, RUL-3D-026): the head those words point at when a man may have it, else the nearest one he may.
  // Always a head as it was sculpted: no shaved scalp, no hairstyle laid on, and a beard only where one is part of the head.
  void mesh;
  const got = allowedLook({ id, head, texture, beard: beardy, dark: hc.id !== "fair" && hc.id !== "blond" && hc.id !== "ginger" && hc.id !== "chestnut", grey: hc.grey, age: 26 });
  return {
    skin: toonSkinHex(skinIndex), skinIndex, hair: hc.hex, head: got.head, hairMesh: null, hairCut: got.cut,
    browDark: toonBrowDark(hc.id, hc.grey), texture, beard: got.beard ? "beard" : "none",
  };
}

/**
 * A seeded likeness for a man we know nothing about (the real match's men, a card's face): his skin, and from it a hair
 * texture, style, colour and face that belong together (the presets' heritage rule: hair is never picked apart from skin).
 * `skinTone`: his real tone when the caller has it. `flair`: more often a bold cut or a bleached colour.
 */
export function seededLikeness(id: string, o: { skinTone?: string; flair?: boolean } = {}): Likeness {
  const u = (salt: string) => (hashId(`${id}#sl-${salt}`) % 10007) / 10007;
  const skinIndex = o.skinTone ? skinIndexOf(o.skinTone) : hashId(`${id}#skin`) % SKIN_TONES.length;
  const skinTone = SKIN_TONES[skinIndex].id;
  const coily = skinIndex >= 6 || (skinIndex === 5 && u("tex") < 0.6);
  const curly = !coily && (skinIndex >= 4 ? u("tex") < 0.45 : u("tex") < 0.15);
  const pickW = (items: readonly [string, number][], salt: string) => { const r = u(salt) * items.reduce((a, b) => a + b[1], 0); let x = r; for (const [k, w] of items) { x -= w; if (x < 0) return k; } return items[items.length - 1][0]; };
  const hairStyle = coily
    ? pickW(o.flair ? [["afro", 2], ["twists", 2], ["locs", 2], ["high-top", 1], ["braids", 1], ["buzz", 1], ["curly", 1]] : [["buzz", 4], ["waves", 2], ["bald", 2], ["curly", 2], ["cornrows", 1], ["twists", 1], ["locs", 1], ["afro", 1]], "style")
    : curly
      ? pickW(o.flair ? [["curly", 3], ["man-bun", 1], ["long", 1]] : [["curly", 3], ["short", 2], ["buzz", 1]], "style")
      : pickW(o.flair ? [["quiff", 3], ["man-bun", 2], ["slick", 1], ["mullet", 1], ["short", 1]] : [["short", 5], ["buzz", 2], ["fringe", 2], ["crew", 2], ["quiff", 1], ["bald", 1], ["receding", 1]], "style");
  const hairColour = coily
    ? (o.flair && u("dye") < 0.35 ? "bleached" : u("hc") < 0.8 ? "black" : "darkBrown")
    : skinIndex >= 3
      ? (o.flair && u("dye") < 0.25 ? "bleached" : pickW([["black", 5], ["darkBrown", 3], ["brown", 1]], "hc"))
      : (o.flair && u("dye") < 0.3 ? "blond" : pickW([["darkBrown", 4], ["brown", 3], ["lightBrown", 2], ["fair", 1], ["blond", 1], ["ginger", 0.4], ["black", 1]], "hc"));
  const facialHair = pickW([["none", 5], ["stubble", 3], ["beard", 2.5], ["goatee", 0.5]], "beard");
  return { skinTone, hairColour, hairStyle, facialHair };
}
