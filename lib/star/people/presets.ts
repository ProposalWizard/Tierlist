/**
 * PEOPLE PRESETS — the look of every person who isn't you, in the game's toon
 * style (Style A, RUL-3D-009), picked from a library of named presets by a
 * stable hash of the person's id. The same person always looks the same; two
 * people next to each other almost never do.
 *
 * Harry, 20 Nov 2026: "doing the same for player models as we just did for
 * manager models would be ideal, if we give a lot of preset options at least
 * we can pre build all cut scenes".
 *
 * Pure (no three.js). Tested in tests/star/peoplePresets.mts. Seen on the
 * contact sheet /star-3d-bench-dev/people. NOT wired into the signing scene,
 * the office or the cut scenes yet (step 2, after Harry's OK).
 *
 * Built only from what the toon people already have:
 *   heads     the 8 Style A heads (bodies.ts TOON_HEADS): 6 kit heads, 2 suit heads; and the 4
 *             re-shaped heads (TOON_SHAPE_HEADS: broad jaw, long face, round face, older and lined)
 *   hair      15 modelled hairstyles worn on the close-cut heads (style3d/toon/hairStyles.ts: locs
 *             short, shoulder-length and tied up, short afro, high-top, twists, braids, curly top,
 *             crew cut, slick back, tied back, man bun, mullet, thinning, receding), each only on
 *             the hair texture it suits
 *   builds    Slim / Strong / Tall (TOON_BUILD_SCALE)
 *   skin      the game's 8 tones (playerIdentity.ts SKIN_TONES)
 *   hair      the game's 4 colours plus the manager drawings' 3 (managerFace.ts), and grey
 *   clothes   the shader's suit mode (coat, trousers, shirt, tie, shoes), which also draws a
 *             tracksuit or a casual set on a kit head (home3d/wear.ts does that for your clothes)
 *   haircut   new, small: the shader paints a modelled scalp or beard as skin (bald, shaved,
 *             clean-shaven) or paints stubble on (shader.ts uHairCut). Bald only on the close-cut
 *             heads, where it reads as a shaved head and not a skin-coloured hairdo.
 *   kit       the club's own home kit (kits.ts kitsOf), boots and the usual extras (sleeves,
 *             tape, a headband, a snood)
 * Known managers (managerFace.ts KNOWN) keep their broad strokes: bald stays bald, a beard stays.
 */
import { ageLook, greyAt } from "./age";
import { faceForId } from "./faces";
import { ALLOWED_HEADS, allowedHair, allowedLook, wholeLook, type WholeLook } from "./allowedLooks";
import { beardThisWeek, groomOf, peopleWeek } from "./grooming";
import { SKIN_TONES, type HairStyle, type SkinTone } from "../playerIdentity";
import { MANAGER_HAIR_COLOURS, type ManagerBeard, type ManagerLook } from "../managerFace";
import { hashId, type ToonBody, type ToonHead } from "../style3d/toon/bodies";
import { kitsOf } from "../kits";
import { TOON_HAIR_INFO, toonHairFits, type ToonHair, type HairTexture } from "../style3d/toon/hairStyles";
import { faceFor, type ToonFaceId } from "../style3d/toon/faceShape";
import { tattoosFor } from "./tattoo";
import { faceIdFor, type FaceId } from "../style3d/toon/faceId";
import { HEAD_BEARD, toonBrowDark, toonSkinHex } from "./paint";
export { HEAD_BEARD, toonBrowDark, toonSkinHex };
export type { HairTexture };

export type PersonRole = "manager" | "staff" | "player" | "journalist" | "agent" | "fan";
export type PresetOutfit = "suit" | "tracksuit" | "smart" | "casual" | "kit";

export type HairId = keyof typeof MANAGER_HAIR_COLOURS;
/** Darkest to fairest (ginger stands apart: never drifted into). */
const HAIR_ORDER: readonly HairId[] = ["black", "darkBrown", "brown", "chestnut", "fair", "blond"];

/**
 * HERITAGE (Harry, 20 Nov 2026: "the mixed race and the darker skinned characters are tending to
 * not have features of those ethnicities … an assistant manager who's black with a quiff"). A
 * preset's heritage sets its skin range, its hair TEXTURE and so the hairstyles it may have, and
 * its hair colours; the per-person touches stay inside it. Hair texture is never chosen apart
 * from heritage, and a style is only ever worn by a texture it suits (styleTextures). Real variety
 * inside each group: several styles, beards, ages and builds each, none of them "the" look.
 */
export type Heritage = "black" | "mixed" | "white" | "southAsian" | "eastAsian" | "mena" | "latin";
export const HERITAGE: Record<Heritage, { label: string; skin: [number, number]; textures: readonly HairTexture[]; hair: readonly HairId[] }> = {
  black: { label: "Black African / Caribbean", skin: [4, 7], textures: ["coily"], hair: ["black", "black", "darkBrown"] },
  mixed: { label: "Mixed (Black and white)", skin: [3, 5], textures: ["curly", "coily"], hair: ["black", "darkBrown", "darkBrown", "brown"] },
  white: { label: "White European", skin: [0, 2], textures: ["straight", "wavy", "curly"], hair: ["darkBrown", "brown", "chestnut", "fair", "blond", "ginger", "black"] },
  southAsian: { label: "South Asian", skin: [3, 5], textures: ["straight", "wavy"], hair: ["black", "black", "darkBrown"] },
  eastAsian: { label: "East Asian", skin: [1, 3], textures: ["straight"], hair: ["black", "black", "darkBrown"] },
  mena: { label: "Middle Eastern / North African", skin: [2, 4], textures: ["wavy", "curly"], hair: ["black", "darkBrown"] },
  latin: { label: "Latin American / Iberian", skin: [2, 4], textures: ["straight", "wavy", "curly"], hair: ["black", "darkBrown", "brown"] },
};

/**
 * A haircut on the modelled hair: scalp to skin (1 bald, 0.7 shaved), beard off, stubble painted
 * on, and a pattern cut into a close-cut scalp (1 = 360 waves, 2 = cornrows; shader.ts uHairCut.w).
 */
export interface HairCut { scalp: number; beard: number; stubble: number; pattern?: number }
export const CUTS = {
  as: { scalp: 0, beard: 0, stubble: 0 },
  stubble: { scalp: 0, beard: 0, stubble: 0.8 },
  clean: { scalp: 0, beard: 1, stubble: 0 },
  cleanStubble: { scalp: 0, beard: 1, stubble: 0.75 },
  shaved: { scalp: 0.7, beard: 0, stubble: 0 },
  bald: { scalp: 1, beard: 0, stubble: 0 },
  baldClean: { scalp: 1, beard: 1, stubble: 0 },
  baldStubble: { scalp: 1, beard: 1, stubble: 0.8 },
  waves: { scalp: 0, beard: 0, stubble: 0, pattern: 1 },
  wavesClean: { scalp: 0, beard: 1, stubble: 0, pattern: 1 },
  wavesStubble: { scalp: 0, beard: 1, stubble: 0.75, pattern: 1 },
  cornrows: { scalp: 0, beard: 0, stubble: 0, pattern: 2 },
  cornrowsClean: { scalp: 0, beard: 1, stubble: 0, pattern: 2 },
} as const satisfies Record<string, HairCut>;
export type CutId = keyof typeof CUTS;

/** Heads whose hair sits close to the skull: the only ones that may go bald or shaved. */
export const CLOSE_CUT_HEADS: readonly ToonHead[] = ["h3", "h6", "h7", "h8", "h9"];
/** Heads whose close cut may carry a pattern (waves, cornrows): the tight crops. */
export const PATTERN_HEADS: readonly ToonHead[] = ["h3", "h7", "h8", "h9"];

/**
 * Which hair textures a head and cut suit. The modelled hair decides: Curls (h1) is a curly or
 * coily top; Quiff, Bun, Fringe, the crop with a side part (h6) and the swept grey (m1) are
 * straight or wavy hair; the close buzz with a line-up (h3) suits every texture;
 * bald suits everyone; waves and cornrows are coily (waves also curly) hair.
 */
export function styleTextures(head: ToonHead, cut: HairCut, hairMesh?: ToonHair): readonly HairTexture[] {
  // a modelled hairstyle decides for itself (locs, afro, high-top, twists and braids are coily hair only)
  if (hairMesh) return toonHairFits(head) ? TOON_HAIR_INFO[hairMesh].textures : [];
  if (cut.pattern === 2) return ["coily"];
  if (cut.pattern === 1) return ["coily"];
  if (cut.scalp >= 0.9) return ["straight", "wavy", "curly", "coily"];
  if (toonHairFits(head)) return ["straight", "wavy", "curly", "coily"]; // the buzz, the fade and their re-shaped heads
  return ALLOWED_HEADS[head]?.textures ?? (head === "h1" ? ["curly", "coily"] : ["straight", "wavy"]);
}

/** Cloth colours (sRGB hex). */
export const COATS = {
  navy: "#1f2533", charcoal: "#2e3136", black: "#16171a", slate: "#4a5260", blue: "#2b4170",
  tan: "#8a6a48", green: "#26372e", grey: "#6b6f76", burgundy: "#4a1f27", cream: "#d8cdb6",
} as const;
export const SHIRTS = { white: "#eef0f2", paleBlue: "#c9d9ec", pink: "#e8cfd3", black: "#1b1c1f", cream: "#efe6d2", grey: "#9ea3aa" } as const;
export const TIES = { maroon: "#7a1d2b", navy: "#1d2a4a", silver: "#9aa0a8", gold: "#b08a2e", green: "#2f5a3c", black: "#141416" } as const;
type CoatId = keyof typeof COATS;
type ShirtId = keyof typeof SHIRTS;
/** "club": the club's shirt colour (a tie, a tracksuit); "open": an open collar (the tie is the shirt). */
type TieId = keyof typeof TIES | "club" | "open";

export type PlayerExtra = "none" | "sleeves" | "tape" | "headband" | "snood" | "sleevesTape";
const BOOTS = ["#141416", "#141416", "#f2f2ef", "#d61f26", "#1f4fd1", "#f07a1a", "#c9a227", "#e23c8f", "#2fb34a"] as const;

export interface PeoplePreset {
  id: string;
  name: string;
  outfit: PresetOutfit;
  roles: readonly PersonRole[];
  heritage: Heritage;
  texture: HairTexture;
  head: ToonHead;
  build: ToonBody;
  /** Index into SKIN_TONES (0 lightest … 7 darkest), inside the heritage's range; a person may sit one either side, still inside it. */
  skin: number;
  hair: HairId;
  /** 0 none … 1 white. */
  grey: number;
  cut: CutId;
  /** A modelled hairstyle on top (only on a head that wears one: hairStyles.ts toonHairFits). */
  hairMesh?: ToonHair;
  age: number;
  coat?: CoatId | "club";
  trousers?: CoatId;
  shirt?: ShirtId | "trim";
  tie?: TieId;
  extra?: PlayerExtra;
}

const S = (id: string, name: string, roles: PersonRole[], outfit: PresetOutfit, heritage: Heritage, texture: HairTexture, head: ToonHead, build: ToonBody, skin: number, hair: HairId, grey: number, cut: CutId, age: number,
  coat: CoatId | "club", shirt: ShirtId | "trim", tie: TieId, trousers?: CoatId): PeoplePreset =>
  ({ id, name, roles, outfit, heritage, texture, head, build, skin, hair, grey, cut, age, coat, shirt, tie, trousers });

const MS: PersonRole[] = ["manager", "staff"];
/** Managers, staff, agents, journalists and fans (31 manager/staff looks). */
export const STAFF_PRESETS: readonly PeoplePreset[] = [
  // every head here is on the list (allowedLooks.ts, RUL-3D-026): hair and beard as sculpted, nothing laid or painted on
  S("mgr-silver-fox", "Silver Fox", MS, "suit", "white", "straight", "h6", "c3", 1, "fair", 0.9, "as", 61, "navy", "white", "maroon"),
  S("mgr-clean-gaffer", "Clean-shaven Gaffer", MS, "suit", "white", "straight", "h4", "c2", 0, "brown", 0.5, "clean", 55, "charcoal", "white", "navy"),
  S("mgr-old-pro", "Old Pro", MS, "suit", "white", "wavy", "h6", "c2", 2, "darkBrown", 0.7, "clean", 64, "black", "white", "silver"),
  S("mgr-continental", "Continental", MS, "suit", "latin", "wavy", "h2", "c1", 3, "black", 0.3, "clean", 48, "slate", "black", "black"),
  S("mgr-professor", "Professor", MS, "suit", "mena", "wavy", "h6", "c1", 3, "black", 0.6, "as", 58, "tan", "cream", "green", "charcoal"),
  S("mgr-fade-beard", "Fade & Beard", MS, "suit", "black", "coily", "h23", "c2", 6, "black", 0.05, "as", 44, "navy", "white", "club"),
  S("mgr-bald-beard", "Close Crop & Beard", MS, "suit", "black", "coily", "h22", "c2", 5, "black", 0.1, "as", 50, "black", "white", "gold"),
  S("mgr-bald-clean", "Brushed-up Gaffer", MS, "suit", "white", "straight", "h2", "c3", 0, "brown", 0.5, "clean", 52, "charcoal", "paleBlue", "navy"),
  S("mgr-shaved-stubble", "Fade & Full Beard", MS, "suit", "mena", "wavy", "h6", "c1", 3, "darkBrown", 0.05, "as", 46, "blue", "white", "maroon"),
  S("mgr-young-coach", "Young Coach", MS, "suit", "white", "wavy", "h6", "c1", 2, "brown", 0.05, "as", 38, "slate", "white", "club"),
  S("mgr-grey-fade", "Lined & Bearded", MS, "suit", "black", "coily", "h22", "c3", 7, "black", 0.08, "as", 62, "grey", "white", "black"),
  S("mgr-waves", "Low Crop & Beard", MS, "suit", "black", "coily", "h11", "c2", 6, "black", 0, "as", 41, "navy", "paleBlue", "silver"),
  S("mgr-bald-stubble", "Old Defender", MS, "suit", "white", "straight", "h21", "c2", 1, "brown", 0.1, "as", 52, "black", "white", "black"),
  S("trk-young-boss", "Young Boss", MS, "tracksuit", "white", "straight", "h2", "c3", 0, "brown", 0.15, "as", 37, "club", "trim", "club", "black"),
  S("smt-coach-fringe", "Head Coach", MS, "smart", "eastAsian", "straight", "h5", "c1", 2, "black", 0.3, "as", 46, "navy", "white", "open", "charcoal"),
  S("mgr-chairman", "Chairman", ["staff"], "suit", "white", "straight", "h6", "c2", 0, "fair", 0.95, "clean", 68, "black", "white", "club"),
  S("mgr-director", "Director of Football", MS, "suit", "mixed", "curly", "h1", "c3", 4, "black", 0.4, "as", 50, "navy", "paleBlue", "silver"),
  S("mgr-club-doctor", "Club Doctor", ["staff"], "suit", "southAsian", "straight", "h4", "c1", 4, "black", 0.6, "clean", 59, "grey", "white", "navy"),
  // tracksuits on the kit heads (the suit mode's long sleeves and trousers), in the club's colours
  S("trk-boss", "Tracksuit Boss", MS, "tracksuit", "black", "coily", "h10", "c2", 5, "black", 0.08, "as", 45, "club", "trim", "club", "black"),
  S("trk-touchline", "Touchline Coach", MS, "tracksuit", "white", "wavy", "h6", "c3", 1, "brown", 0.4, "clean", 42, "club", "trim", "club", "black"),
  S("trk-keeper-coach", "Goalkeeping Coach", MS, "tracksuit", "latin", "wavy", "h6", "c2", 3, "darkBrown", 0.2, "as", 40, "charcoal", "grey", "open", "black"),
  S("trk-physio", "Physio", ["staff"], "tracksuit", "eastAsian", "straight", "h5", "c1", 2, "black", 0.05, "as", 33, "club", "trim", "club", "navy"),
  S("trk-fitness", "Fitness Coach", ["staff"], "tracksuit", "black", "coily", "h1", "c2", 7, "black", 0, "as", 36, "black", "grey", "open", "black"),
  S("trk-kit-man", "Kit Man", ["staff"], "tracksuit", "white", "curly", "h1", "c2", 0, "ginger", 0.5, "as", 55, "navy", "white", "open", "navy"),
  S("trk-interim", "Interim Boss", MS, "tracksuit", "mixed", "coily", "h23", "c3", 5, "black", 0.05, "as", 39, "club", "trim", "club", "black"),
  S("trk-academy", "Head of Academy", ["staff"], "tracksuit", "mixed", "curly", "h1", "c1", 4, "darkBrown", 0.45, "as", 50, "green", "white", "open", "charcoal"),
  S("smt-assistant", "Assistant Manager", MS, "smart", "black", "coily", "h23", "c2", 7, "black", 0.05, "as", 41, "charcoal", "white", "open"),
  S("smt-scout", "Chief Scout", ["staff"], "smart", "southAsian", "wavy", "h4", "c1", 3, "black", 0.35, "as", 47, "green", "cream", "open", "tan"),
  S("smt-presenter", "Presenter", ["staff", "journalist"], "suit", "black", "coily", "h1", "c1", 6, "black", 0.1, "as", 40, "navy", "white", "navy"),
  S("smt-analyst", "Analyst", ["staff"], "smart", "white", "straight", "h2", "c1", 1, "fair", 0, "as", 31, "grey", "paleBlue", "open", "navy"),
  S("smt-owner", "Owner", ["staff"], "suit", "mena", "wavy", "h17", "c2", 2, "black", 0.1, "as", 57, "burgundy", "white", "gold", "black"),
  // agents and the press
  S("agt-super", "Super-agent", ["agent"], "smart", "mixed", "curly", "h1", "c2", 4, "black", 0.15, "as", 42, "black", "white", "open"),
  S("agt-slick", "Slick Agent", ["agent"], "smart", "white", "straight", "h2", "c1", 1, "blond", 0, "as", 36, "navy", "black", "open"),
  S("agt-old-school", "Old-school Agent", ["agent"], "suit", "mena", "wavy", "h4", "c2", 3, "black", 0.6, "clean", 57, "tan", "white", "gold", "charcoal"),
  S("agt-fixer", "The Fixer", ["agent"], "smart", "black", "coily", "h11", "c3", 7, "black", 0.05, "as", 45, "charcoal", "black", "open"),
  S("prs-pundit", "Pundit", ["journalist"], "smart", "mixed", "coily", "h12", "c2", 5, "black", 0, "as", 31, "grey", "paleBlue", "open", "navy"),
  S("prs-reporter", "Reporter", ["journalist"], "smart", "southAsian", "straight", "h6", "c3", 4, "black", 0, "as", 28, "blue", "white", "open", "charcoal"),
  S("prs-veteran", "Press-box Veteran", ["journalist"], "smart", "white", "wavy", "h4", "c2", 2, "brown", 0.5, "as", 54, "tan", "white", "navy", "charcoal"),
  S("prs-camera", "Cameraman", ["journalist"], "casual", "latin", "wavy", "h6", "c2", 3, "darkBrown", 0.2, "as", 38, "black", "black", "open", "charcoal"),
  // fans: a casual set with the club as the "tie" (a scarf at the neck)
  S("fan-home", "Home Fan", ["fan"], "casual", "white", "curly", "h14", "c2", 1, "brown", 0, "as", 30, "slate", "trim", "club", "blue"),
  S("fan-season", "Season-ticket Holder", ["fan"], "casual", "black", "coily", "h1", "c3", 6, "black", 0.5, "as", 58, "green", "white", "club", "charcoal"),
  S("fan-away", "Away End", ["fan"], "casual", "white", "straight", "h5", "c1", 0, "fair", 0, "as", 24, "club", "trim", "club", "blue"),
  S("fan-ultra", "Ultra", ["fan"], "casual", "white", "wavy", "h6", "c2", 2, "black", 0, "as", 27, "black", "black", "club", "black"),
  // (more managers, coaches, agents, press and fans)
  S("mgr-veteran-gaffer", "Veteran Gaffer", MS, "suit", "white", "straight", "h6", "c2", 1, "fair", 0.9, "clean", 66, "charcoal", "white", "maroon"),
  S("mgr-elder-statesman", "Elder Statesman", MS, "suit", "black", "coily", "h11", "c3", 6, "black", 0.1, "as", 67, "navy", "white", "gold"),
  S("mgr-weathered-boss", "Weathered Boss", MS, "suit", "white", "wavy", "h4", "c2", 2, "darkBrown", 0.6, "clean", 60, "black", "white", "silver"),
  S("trk-locs-coach", "Locs Coach", MS, "tracksuit", "black", "coily", "h12", "c2", 6, "black", 0.15, "as", 43, "club", "trim", "club", "black"),
  S("mgr-locs-boss", "Fade & Charcoal", MS, "suit", "black", "coily", "h10", "c3", 7, "black", 0.08, "as", 49, "charcoal", "white", "club"),
  S("trk-first-team-coach", "First-team Coach", MS, "tracksuit", "black", "coily", "h23", "c2", 5, "black", 0.05, "as", 39, "club", "trim", "club", "black"),
  S("mgr-receding-gaffer", "Grey Crop & Beard", MS, "suit", "latin", "wavy", "h6", "c2", 3, "black", 0.45, "as", 53, "slate", "paleBlue", "navy"),
  S("smt-data-analyst", "Data Analyst", ["staff"], "smart", "mixed", "coily", "h1", "c1", 4, "darkBrown", 0, "as", 29, "grey", "white", "open", "navy"),
  S("smt-sporting-director", "Sporting Director", ["staff"], "suit", "mena", "wavy", "h6", "c3", 3, "black", 0.05, "as", 47, "navy", "white", "open"),
  S("trk-set-piece-coach", "Set-piece Coach", MS, "tracksuit", "white", "straight", "h2", "c2", 1, "brown", 0.1, "as", 35, "club", "trim", "club", "black"),
  S("trk-old-physio", "Long-serving Physio", ["staff"], "tracksuit", "white", "straight", "h6", "c2", 1, "brown", 0.75, "clean", 61, "navy", "white", "open", "navy"),
  S("agt-boutique", "Boutique Agent", ["agent"], "smart", "latin", "straight", "h4", "c1", 3, "black", 0.1, "as", 38, "cream", "black", "open", "charcoal"),
  S("agt-young", "Young Agent", ["agent"], "smart", "mixed", "curly", "h1", "c1", 3, "darkBrown", 0, "as", 30, "burgundy", "black", "open", "black"),
  S("prs-podcast-host", "Podcast Host", ["journalist"], "smart", "black", "coily", "h1", "c1", 5, "black", 0, "as", 27, "green", "cream", "open", "charcoal"),
  S("prs-columnist", "Columnist", ["journalist"], "smart", "black", "coily", "h11", "c2", 6, "black", 0.05, "as", 44, "tan", "white", "open", "navy"),
  S("fan-terrace-mullet", "Terrace Fringe", ["fan"], "casual", "white", "straight", "h5", "c2", 0, "fair", 0, "as", 33, "club", "trim", "club", "blue"),
  S("fan-young", "Young Fan", ["fan"], "casual", "mixed", "coily", "h1", "c1", 4, "black", 0, "as", 19, "grey", "trim", "club", "black"),
];

/**
 * The looks a player can have: the kit heads on the list (allowedLooks.ts). Until 28 Dec 2026 there were 52, most of them
 * a separate hairstyle or a painted beard on a close-cut skull; Harry ruled those out (RUL-3D-026). New ones go in one at a time.
 */
const PLAYER_VARIANTS: readonly [ToonHead, CutId, string][] = [
  ["h1", "as", "Curls"], ["h2", "as", "Quiff"], ["h4", "as", "Swept Back"], ["h5", "as", "Fringe"], ["h6", "as", "Crop & Beard"], ["h6", "clean", "Crop"],
  ["h12", "as", "Short Locs"], ["h14", "as", "Curly Top"], ["h15", "as", "Long & Beard"], ["h15", "clean", "Long & Swept"],
  ["h10", "as", "Short Fade"], ["h11", "as", "Afro"], ["h13", "as", "Braids"], ["h16", "as", "High Top"], ["h17", "as", "Slick Back"], ["h18", "as", "Man Bun & Beard"], ["h18", "clean", "Man Bun"],
  ["h22", "as", "Shaved & Beard"], ["h22", "clean", "Shaved"],
  ["h19", "as", "Tied Locs"], ["h23", "as", "Curls & Beard"], ["h23", "clean", "Tight Curls"],
  ["h24", "as", "Short Twists"], ["h25", "as", "Mullet"],
];
const BUILD_WORD: Record<ToonBody, string> = { c1: "Slim", c2: "Strong", c3: "Tall" };
const EXTRAS: readonly PlayerExtra[] = ["none", "sleeves", "none", "tape", "none", "headband", "none", "snood", "sleevesTape", "none", "tape", "none"];
/** A squad's heritage mix, roughly a Premier League dressing room's (72 slots). */
const SQUAD_HERITAGE: readonly [Heritage, number][] = [["black", 21], ["white", 21], ["mixed", 12], ["mena", 6], ["southAsian", 4], ["latin", 5], ["eastAsian", 3]];

/**
 * 72 player looks: each heritage's share of a squad, each player a style his hair texture suits,
 * spread over the three builds, the heritage's skin range and hair colours, and the usual extras.
 */
export const PLAYER_PRESETS: readonly PeoplePreset[] = (() => {
  const out: PeoplePreset[] = [];
  const seen = new Set<string>();
  const turn = new Map<string, number>();
  const worn = new Map<ToonHead, number>(), hairs = new Map<string, number>();
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let i = 0;
  for (const [heritage, n] of SQUAD_HERITAGE) {
    const H = HERITAGE[heritage];
    for (let k = 0; k < n; k++, i++) {
      // (curls are one head, and every coily-haired player has it: where other hair is as likely, curls are one man in six)
      const loose = H.textures.filter((t) => t !== "curly" && t !== "coily");
      const texture = loose.length && loose.length < H.textures.length ? (k % 6 === 5 ? "curly" : loose[k % loose.length]) : H.textures[k % H.textures.length];
      const fits = PLAYER_VARIANTS.filter(([h, c]) => styleTextures(h, CUTS[c]).includes(texture));
      // the head first: whichever that fits him the squad has fewest of so far (it is most of what tells two men apart),
      // then the styles on that head in turn (a stride that visits every one before any repeats)
      // (and a head that can carry a hairstyle nobody has yet is due a little sooner)
      const due = (h: ToonHead) => (worn.get(h) ?? 0) - (fits.some((v) => v[0] === h && !hairs.has(v[0])) ? 6 : 0);
      const heads = fits.map((v) => v[0]).filter((h, j, all) => all.indexOf(h) === j).sort((a, b) => due(a) - due(b) || a.localeCompare(b));
      const step = (n: number) => { let s = Math.max(1, Math.round(n * 0.38)); while (gcd(s, n) !== 1) s++; return s; };
      const nth = (turn.get(`${heritage}|${texture}`) ?? 0);
      turn.set(`${heritage}|${texture}`, nth + 1);
      const span = H.skin[1] - H.skin[0] + 1;
      for (let bump = 0; ; bump++) {
        const at = nth + SQUAD_HERITAGE.findIndex(([h]) => h === heritage) * 5;
        const own = fits.filter((v) => v[0] === heads[Math.floor(bump / 6) % heads.length]);
        // (a hairstyle nobody has yet comes first)
        const turnOf = own.map((_, j) => own[(at * step(own.length) + j) % own.length]);
        const fresh = turnOf.slice().sort((a, b) => (hairs.get(a[0] + a[1]) ?? 0) - (hairs.get(b[0] + b[1]) ?? 0));
        const [head, cut, look] = fresh[bump % fresh.length];
        const build = (["c1", "c2", "c3"] as const)[(i + k + bump) % 3];
        const skin = H.skin[0] + ((k + Math.floor(k / span) + bump) % span);
        const hair = H.hair[(k * 5 + i) % H.hair.length];
        const name = `${look} · ${BUILD_WORD[build]} · ${SKIN_TONES[skin].label}`;
        if (seen.has(name) && bump < 30) continue;
        seen.add(name);
        worn.set(head, (worn.get(head) ?? 0) + 1);
        hairs.set(head + cut, (hairs.get(head + cut) ?? 0) + 1);
        out.push({
          id: `ply-${String(i + 1).padStart(2, "0")}`, name, outfit: "kit", roles: ["player"], heritage, texture,
          head, build, skin, hair, grey: 0, cut, age: 20 + ((i * 7) % 14), extra: EXTRAS[(i * 5 + k) % EXTRAS.length],
        });
        break;
      }
    }
  }
  return out;
})();

export const ALL_PRESETS: readonly PeoplePreset[] = [...STAFF_PRESETS, ...PLAYER_PRESETS];
export const presetById = (id: string) => ALL_PRESETS.find((p) => p.id === id);

/** The presets a role draws from. */
export function presetsFor(role: PersonRole): readonly PeoplePreset[] {
  return role === "player" ? PLAYER_PRESETS : STAFF_PRESETS.filter((p) => p.roles.includes(role));
}

// ── The result ──────────────────────────────────────────────────────────────

export interface PersonLookResult {
  id: string;
  role: PersonRole;
  preset: string;
  /** Where he is from, in the presets' words (his skin, hair and face go together). */
  heritage: Heritage;
  presetName: string;
  outfit: PresetOutfit;
  head: ToonHead;
  build: ToonBody;
  skin: string;
  skinId: SkinTone;
  /** The hair colour as drawn (grey already mixed in). */
  hairColour: string;
  hairId: HairId;
  grey: number;
  /** The game's hair-style words (playerIdentity.ts HAIR_STYLES): none = bald. */
  hairStyle: HairStyle;
  beard: ManagerBeard;
  age: number;
  cut: HairCut;
  /** A modelled hairstyle worn on top of the head (style3d/toon/hair.ts wearToonHair); none = the head's own hair. */
  hairMesh?: ToonHair;
  /** His face type (style3d/toon/faceShape.ts: nose, lips, eyes, brow, cheekbones, jaw, chin), one of his heritage's, and how strong (0.8 … 1.2). Put on with faceShapeApply.ts applyToonFaceShape. */
  face: ToonFaceId;
  faceK: number;
  /** His own drawn face (the face system, style3d/toon/faceId.ts): the same id, the same face. Put on with applyToonFaceId. */
  faceId: FaceId;
  /** Smart clothes (suit, tracksuit, smart, casual). */
  suit?: { coat: string; trousers: string; shirt: string; tie: string; shoes: string };
  /** Players: the club's home kit. */
  kit?: { shirt: string; trim: string; shorts?: string; socks?: string };
  accessories: { slot: string; color: string }[];
  /** Ready for people3d.ts dressPerson3d (plus a number, badge or name if the scene has them). */
  dress: {
    skin: string; hair: string; grey: number; hairCut: HairCut; hairMesh?: ToonHair; browDark?: number;
    suit?: PersonLookResult["suit"]; kit?: PersonLookResult["kit"]; accessories: { slot: string; color: string }[];
  };
}

export interface PersonLookOptions {
  /** The club: a player's kit, a tracksuit's colours, a club tie, a fan's scarf. */
  club?: string;
  /** A kit to wear instead of the club's home kit. */
  kit?: { shirt: string; trim: string; shorts?: string; socks?: string };
  /** A known manager's broad strokes (managerFace.ts managerLook): his skin, bald or not, beard, grey. */
  known?: ManagerLook;
  /** Another try at the preset (castScene uses it when two people would match). */
  salt?: number;
  /** His nation: give every screen the same one (allowedLooks.ts wholeLook). */
  nation?: string | null;
  /** His squad position (his build). */
  position?: string;
  /** His real age (a squad player's, a dad's): his face, body, beard, grey and hairline go by it. Unset: the preset's own. */
  age?: number;
}

const unit = (id: string, what: string) => hashId(`${id}#${what}`) / 4294967296;

function mixHex(a: string, b: string, t: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
function nearestSkin(hex: string): number {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  let best = 0, bd = Infinity;
  SKIN_TONES.forEach((t, k) => {
    const d = [0, 1, 2].reduce((s, i) => s + (p(t.hex, i) - p(hex, i)) ** 2, 0);
    if (d < bd) { bd = d; best = k; }
  });
  return best;
}
function nearestHair(hex: string): HairId {
  return (Object.keys(MANAGER_HAIR_COLOURS) as HairId[]).find((k) => MANAGER_HAIR_COLOURS[k] === hex) ?? "brown";
}

/** What the beard ends up as, from the head and the cut. */
export function beardOf(head: ToonHead, cut: HairCut): ManagerBeard {
  const modelled = HEAD_BEARD[head];
  if (modelled && cut.beard < 0.5) return modelled;
  return cut.stubble > 0.3 ? "stubble" : "none";
}
/** The game's hair-style word for a head and cut. */
export function hairStyleOf(head: ToonHead, cut: HairCut, hairMesh?: ToonHair): HairStyle {
  if (hairMesh) return TOON_HAIR_INFO[hairMesh].word;
  if (cut.scalp >= 0.9) return "none";
  if (cut.scalp >= 0.5 || cut.pattern || head === "h3" || head === "h7" || head === "h8" || head === "h9") return "buzz";
  if (head === "h4") return "long";
  return "short";
}

/**
 * THE LOOK of anyone who isn't you, from a stable id (a name, a squad id, "boss"). Who he is (head, skin, hair, beard, build)
 * is allowedLooks.ts `wholeLook`, the same man in every picker; one of his role's presets then gives him his clothes, and
 * another `salt` gives him other clothes, never another face.
 */
export function personLook(id: string, role: PersonRole, opts: PersonLookOptions = {}): PersonLookResult {
  // WHO he is: the one picker every screen asks (allowedLooks.ts wholeLook). A preset only gives him his clothes.
  const k = opts.known, who = wholeLook({
    id, nation: opts.nation, age: opts.age, staff: role !== "player", position: opts.position,
    ...(k ? { skin: nearestSkin(k.skin), hairId: nearestHair(k.hairColour), grey: k.grey, beard: k.beard === "short" || k.beard === "full" } : {}),
  });
  const all = presetsFor(role), same = all.filter((p) => p.heritage === who.heritage), pool = same.length && (opts.salt ?? 0) < 12 ? same : all;   // (few clothes for his place: then anybody's)
  const salt = opts.salt ?? 0;
  return presetLook(pool[(hashId(`${id}#preset`) + salt * 7919) % pool.length], id, role, { ...opts, who });
}

/**
 * One preset worn by one person (personLook's second half). `exact`: the preset as written, with
 * none of the per-person touches (the contact sheet's labelled cards).
 */
export function presetLook(preset: PeoplePreset, id: string, role: PersonRole, opts: PersonLookOptions & { exact?: boolean; who?: WholeLook; mould?: string } = {}): PersonLookResult {
  const known = opts.known, who = opts.who;
  const exact = !!opts.exact;

  const heritage = who?.heritage ?? preset.heritage, texture = who?.texture ?? preset.texture, H = HERITAGE[heritage];
  // skin: the preset's tone, or one either side inside his heritage's range (a known manager: his own)
  const ds = [-1, 0, 0, 1][hashId(`${id}#skin`) % 4];
  const skinIdx = who ? who.skinIndex : known ? nearestSkin(known.skin) : exact ? preset.skin : Math.min(H.skin[1], Math.max(H.skin[0], preset.skin + ds));
  const skinTone = SKIN_TONES[skinIdx];

  // hair: the preset's colour, sometimes a shade either side, only ever one of his heritage's colours
  let hairId: HairId = preset.hair;
  if (who) hairId = who.hairId;
  else if (known) hairId = nearestHair(known.hairColour);
  else if (!exact && hairId !== "ginger" && unit(id, "hairshift") < 0.3) {
    const k = HAIR_ORDER.indexOf(hairId) + (unit(id, "hairdir") < 0.5 ? -1 : 1);
    const next = HAIR_ORDER[Math.min(HAIR_ORDER.length - 1, Math.max(0, k))];
    if (H.hair.includes(next)) hairId = next;
  }
  const age = who?.age ?? opts.age ?? (exact ? preset.age : Math.round(preset.age + (unit(id, "age") - 0.5) * 6));
  const aged = ageLook(exact ? preset.id : id, age);
  const greyAsked = opts.age !== undefined && !known ? greyAt(id, aged) : known ? known.grey : exact ? preset.grey : Math.min(1, Math.max(0, preset.grey + (unit(id, "grey") - 0.5) * (preset.grey > 0 ? 0.24 : 0.06)));

  // the haircut and beard: what his head was sculpted with, or that beard taken off (allowedLooks.ts). Nothing is added.
  // (and the head: the one written, or the nearest on the list; an old id is given the same one every time)
  const asked = CUTS[preset.cut], fit = allowedLook({
    id: exact ? preset.id : id, head: preset.head, texture, beard: !!HEAD_BEARD[preset.head] && asked.beard < 0.5 || !!known && known.beard !== "none" && known.beard !== "stubble",
    dark: hairId === "black" || hairId === "darkBrown" || hairId === "brown", grey: greyAsked, age, suit: preset.outfit !== "kit",
  });
  const head = who?.head ?? fit.head, grey = who?.grey ?? fit.grey;
  const mixed = mixHex(MANAGER_HAIR_COLOURS[hairId], "#c3c7cd", opts.age !== undefined && !known ? grey ** 1.7 : grey);
  const hairColour = who?.hair ?? allowedHair(head, mixed, 0).hair ?? mixed;
  const cut: HairCut = { ...(who?.cut ?? fit.cut) };
  // his face: one of his heritage's face types, the same for the same id (the preset's own on a labelled card)
  const fc = exact ? { face: faceFor(preset.id, heritage).face, k: 1 } : faceFor(id, heritage);
  const kit = opts.kit ?? (opts.club ? kitsOf(opts.club).home : undefined);
  const clubShirt = kit?.shirt ?? TIES.maroon;
  const clubTrim = kit?.trim ?? SHIRTS.white;

  let suit: PersonLookResult["suit"];
  const accessories: { slot: string; color: string }[] = [];
  if (preset.outfit !== "kit") {
    const coat = preset.coat === "club" ? clubShirt : COATS[preset.coat ?? "navy"];
    const shirt = preset.shirt === "trim" ? clubTrim : SHIRTS[preset.shirt ?? "white"];
    // a tie: the preset's, a club tie, or now and then another of the ties
    let tie: string;
    if (preset.tie === "open") tie = shirt;
    else if (preset.tie === "club") tie = preset.outfit === "tracksuit" || preset.outfit === "casual" ? clubTrim : clubShirt;
    else {
      const ties = Object.values(TIES);
      tie = !exact && unit(id, "tie") < 0.35 ? ties[hashId(`${id}#tiepick`) % ties.length] : TIES[preset.tie ?? "maroon"];
    }
    if (preset.outfit === "casual" && preset.tie === "club") tie = clubShirt;
    const trousers = COATS[preset.trousers ?? (preset.coat === "club" || !preset.coat ? "navy" : preset.coat)];
    const shoes = preset.outfit === "tracksuit" || preset.outfit === "casual" ? ["#f2f2ef", "#141416", "#34527e", "#7c828a", "#8e3530"][Math.floor(unit(id, "shoes") * 5)] : unit(id, "shoes") < 0.8 ? "#141416" : "#4a2e1c";
    suit = { coat, trousers, shirt, tie, shoes };
  } else {
    accessories.push({ slot: "boots", color: BOOTS[hashId(`${id}#boots`) % BOOTS.length] });
    const ex = preset.extra ?? "none";
    const sleeve = kit?.shirt ?? "#141416";
    if (ex === "sleeves" || ex === "sleevesTape") accessories.push({ slot: "arms", color: sleeve });
    if (ex === "tape" || ex === "sleevesTape") accessories.push({ slot: "wrists", color: "#f2f2ef" });
    if (ex === "headband") accessories.push({ slot: "head", color: unit(id, "band") < 0.5 ? "#141416" : "#f2f2ef" });
    if (ex === "snood") accessories.push({ slot: "neck", color: "#141416" });
  }

  const beard = beardOf(head, cut);
  const faceId = faceIdFor(exact ? preset.id : id, heritage, {
    skin: toonSkinHex(skinIdx), hair: hairColour, hairBase: MANAGER_HAIR_COLOURS[hairId], hairId, age, beard, faceType: fc.face, faceK: fc.k, role, mould: opts.mould ?? who?.face ?? faceForId(exact ? preset.id : id, heritage, age),
  });

  // his hair's own kind, and how far it and his beard have grown this week (grooming.ts; a labelled card, a story's cast: as written)
  faceId.coily = texture === "coily" ? 1 : texture === "curly" ? 0.55 : 0;
  faceId.young = aged.beard < 0.65;
  // (the bun head: a third of them keep the bun, the rest comb it back)
  if (head === "h4" && (hashId(`${id}#bun`) >>> 4) % 3) faceId.noBun = true;
  // his tattoos: worked out from who he is (a story's cast only when the story says so)
  if (!exact) faceId.ink = tattoosFor(id, age, role === "player");
  const wk = peopleWeek();
  if (!exact && !known && wk !== null) {
    const g = groomOf(id, wk, role);
    faceId.hairWeeks = g.hairWeeks;
    // (his beard is longer every week until he trims it; a clean-shaven man may have a day or two on him, never a boy)
    if (faceId.beardStyle !== "none" || (age >= 20 && !faceId.young)) Object.assign(faceId, beardThisWeek(faceId, g));
  }

  return {
    faceId,
    id, role, heritage, preset: preset.id, presetName: preset.name, outfit: preset.outfit,
    head, build: who?.body ?? preset.build, skin: toonSkinHex(skinIdx), skinId: skinTone.id,
    hairColour, hairId, grey, hairStyle: hairStyleOf(head, cut), beard, age, cut, face: fc.face, faceK: fc.k,
    suit, kit: preset.outfit === "kit" ? kit : undefined, accessories,
    dress: { skin: toonSkinHex(skinIdx), hair: hairColour, grey: 0, hairCut: cut, browDark: toonBrowDark(hairId, grey), suit, kit: preset.outfit === "kit" ? kit : undefined, accessories },
  };
}

/** What two people in one picture must not share: the same head in the same coat (or kit). */
export function lookKey(l: PersonLookResult): string {
  return `${l.head}${l.hairMesh ? `:${l.hairMesh}` : ""}|${l.suit?.coat ?? l.kit?.shirt ?? "kit"}`;
}

/**
 * A whole scene's people at once: everyone keeps his own look, except that nobody shares a head
 * and coat (or a preset) with someone earlier in the list; he moves to his next preset until he
 * doesn't. Still the same every time for the same list.
 */
export function castScene(people: readonly { id: string; role: PersonRole; club?: string; known?: ManagerLook; nation?: string | null; age?: number }[]): PersonLookResult[] {
  const out: PersonLookResult[] = [];
  const keys = new Set<string>(), presets = new Set<string>();
  for (const p of people) {
    let l = personLook(p.id, p.role, { club: p.club, known: p.known, nation: p.nation, age: p.age });
    // a kit is shared by a whole team: there only the preset must differ
    const taken = (x: PersonLookResult) => presets.has(x.preset) || (!x.kit && keys.has(lookKey(x)));
    for (let salt = 1; salt < 60 && taken(l); salt++) {
      l = personLook(p.id, p.role, { club: p.club, known: p.known, nation: p.nation, age: p.age, salt });
    }
    keys.add(lookKey(l)); presets.add(l.preset);
    out.push(l);
  }
  return out;
}

/** Every head the given looks need loaded (for loadPeople3d's head list). */
export const headsOf = (looks: readonly PersonLookResult[]): ToonHead[] => Array.from(new Set(looks.map((l) => l.head)));
