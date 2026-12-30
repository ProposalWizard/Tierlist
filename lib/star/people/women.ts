/**
 * WOMEN IN 3D — who she looks like (job M, 28 Nov 2026). Pure (no three.js); the 3D is women3d.ts.
 *
 * The review found no woman's 3D body anywhere, so mum, the canteen lady, the physio, partners,
 * sisters, reporters and the young fan could not appear in 3D (talk3d.ts NO_3D_BODY). This file is
 * her side of lib/star/people/presets.ts: the same heritages (skin range, hair texture, hair colours:
 * RUL-3D-010), the same drawn-face system (faceId.ts), the same result shape (PersonLookResult), plus
 * which of the three women's bodies she has (by age), which hairstyle, and which clothes her role wears.
 *
 *   womanLook(id, role, { age, club })   the same id, the same woman, every time
 *   isWomanRole(lifeRole)                the story roles that are women (mum, partner, physio …)
 *   castWomen([...])                     a scene's women, no two alike
 *
 * Bodies (tools/women3d/build_women.mjs, files public/star/women3d/):
 *   w1 Woman 1.67 m   w2 Fuller, older 1.64 m   w3 Girl 1.51 m   (the toon men are 1.83: RUL-3D-006)
 * Hair: the modelled toon styles rebuilt on HER scalp (tools/women3d/build_hair_women.py), plus her own:
 * long hair tied back, shoulder locs, a bob with a fringe (the rebuild, docs/plans/WOMEN_REBUILD.md),
 * a high ponytail and the short set curls an older woman wears.
 */
import { allowedOwnColour, allowedOwnHair, DARK_MAX_GREY } from "./allowedLooks";
import { NEW_WOMEN } from "./newWomenFaces";
import { WOMAN_WHO } from "./womenWho";
import { SKIN_TONES, type SkinTone } from "../playerIdentity";
import { MANAGER_HAIR_COLOURS } from "../managerFace";
import { hashId, type ToonBody, type ToonHead } from "../style3d/toon/bodies";
import { kitsOf } from "../kits";
import { faceFor } from "../style3d/toon/faceShape";
import { faceIdFor, FACE_LIMITS, type FaceId } from "../style3d/toon/faceId";
import type { ToonHair, HairTexture } from "../style3d/toon/hairStyles";
import type { ClothKind } from "../style3d/toon/clothes/outfits";
import { HERITAGE, CUTS, toonSkinHex, toonBrowDark, type Heritage, type HairId, type PersonLookResult } from "./presets";

export type NewWomanBody = "w4" | "w5" | "w6" | "w7" | "w8" | "w9" | "w10" | "w11" | "w12" | "w13" | "w14" | "w15" | "w16" | "w17";
export type WomanBody = "w1" | "w2" | "w3" | NewWomanBody;
/** The new women (28 Dec 2026, RUL-3D-034): a face and hair of their own on the first two women's bodies. */
export const NEW_WOMAN_BODIES = Object.keys(NEW_WOMEN) as NewWomanBody[];
export const WOMAN_BODIES: readonly WomanBody[] = ["w1", "w2", "w3", ...NEW_WOMAN_BODIES];
const ofNew = <T,>(f: (id: NewWomanBody) => T) => Object.fromEntries(NEW_WOMAN_BODIES.map((b) => [b, f(b)])) as Record<NewWomanBody, T>;
export const WOMAN_BODY_LABEL: Record<WomanBody, string> = { w1: "Woman", w2: "Fuller, older", w3: "Girl", ...ofNew((b) => WOMAN_WHO[b].label) };
/** The file each body is drawn from (the file's model name is `toon-<body>`: faceFileLandmarks / womenLandmarks key). */
export const WOMAN_FILES: Record<WomanBody, string> = {
  w1: "/star/women3d/toon-w1.glb",
  w2: "/star/women3d/toon-w2.glb",
  w3: "/star/women3d/toon-w3.glb",
  ...ofNew((b) => `/star/women3d/toon-${b}.glb`),
};
/** Her height in the game, metres (measured off the built file). The men are 1.83. */
export const WOMAN_HEIGHT: Record<WomanBody, number> = { w1: 1.670, w2: 1.641, w3: 1.515, ...ofNew((b) => NEW_WOMEN[b].height) };
/** Every woman's body is the Buzz & beard head re-shaped: its rig, picture, masks and face system are h3's. */
export const WOMAN_BASE_HEAD: ToonHead = "h3";

/** Her own hairstyles (built by tools/women3d/build_hair_women.py on her scalp). */
export type WomanOwnHair = "highPony" | "setCurls" | "longTied" | "locsLongW" | "bobW" | "longLoose" | "pixie";
/** Every hairstyle a woman can wear: hers, and the modelled toon styles that suit a woman, rebuilt on her scalp. */
export type WomanHair = "own" | WomanOwnHair | Extract<ToonHair, "manBun" | "locsBun" | "afro" | "braids" | "twists" | "curlyTop">;
export const WOMAN_HAIR_INFO: Record<WomanHair, { label: string; textures: readonly HairTexture[]; sheen: number; word: "short" | "long"; /** a toon style with the same light (hair.ts takes its sheen) */ like: ToonHair; old?: boolean }> = {
  // the hair her body was sculpted with (28 Dec 2026, RUL-3D-026): nothing laid on her head
  own: { label: "Short, swept back", textures: ["straight", "wavy", "curly", "coily"], sheen: 1, word: "short", like: "slickBack" },
  highPony: { label: "High ponytail", textures: ["straight", "wavy", "curly"], sheen: 1, word: "long", like: "ponytail" },
  setCurls: { label: "Short set curls", textures: ["straight", "wavy", "curly"], sheen: 0.5, word: "short", like: "curlyTop", old: true },
  // the rebuild (WOMEN_REBUILD.md): volume and a frame round the face
  longTied: { label: "Long, tied back", textures: ["straight", "wavy"], sheen: 1, word: "long", like: "ponytail" },
  locsLongW: { label: "Shoulder locs", textures: ["coily"], sheen: 0.25, word: "long", like: "locsLong" },
  bobW: { label: "Bob with a fringe", textures: ["straight", "wavy"], sheen: 1, word: "short", like: "slickBack" },
  // v2 (3 Dec 2026, Harry: "range of hairstyles"): built on the v2 bodies' own scalps
  longLoose: { label: "Long, worn loose", textures: ["straight", "wavy"], sheen: 1, word: "long", like: "ponytail" },
  pixie: { label: "Pixie cut", textures: ["straight", "wavy", "curly"], sheen: 0.9, word: "short", like: "slickBack" },
  manBun: { label: "Bun", textures: ["straight", "wavy"], sheen: 1, word: "long", like: "manBun" },
  locsBun: { label: "Locs tied up", textures: ["coily"], sheen: 0.25, word: "long", like: "locsBun" },
  afro: { label: "Afro", textures: ["coily"], sheen: 0.15, word: "short", like: "afro" },
  braids: { label: "Braids", textures: ["coily"], sheen: 0.3, word: "long", like: "braids" },
  twists: { label: "Twists", textures: ["coily"], sheen: 0.25, word: "short", like: "twists" },
  curlyTop: { label: "Curls", textures: ["curly", "coily"], sheen: 0.35, word: "short", like: "curlyTop" },
};
export const WOMAN_HAIRS = Object.keys(WOMAN_HAIR_INFO) as WomanHair[];
/** The file a hairstyle is drawn from on a body (each built on that body's own scalp). */
export const womanHairFile = (hair: WomanHair, body: WomanBody) => hair === "own" ? "" : `/star/women3d/hair/hair-${body}-${hair}.glb`;

/**
 * THE ROLES. Every story role that is a woman today (talk3d.ts NO_3D_BODY, plus the canteen and a nan),
 * each with her age range, her clothes and what she may wear on her head.
 */
export type WomanRole = "mum" | "nan" | "partner" | "sister" | "physio" | "canteen" | "reporter" | "broadsheet" | "kidfan" | "neighbour" | "fan" | "doctor";
/** Her clothes: a cloth kind (style3d/toon/clothes) and an overlay of her own (women3d.ts: a tabard, a scarf). */
export type WomanOutfit = "tabard" | "physio" | "coat" | "work" | "smart" | "casual" | "hoodie" | "fan" | "scrubs";
interface RoleDef { label: string; age: [number, number]; outfits: readonly WomanOutfit[] }
export const WOMAN_ROLES: Record<WomanRole, RoleDef> = {
  mum: { label: "Mum", age: [42, 56], outfits: ["coat", "casual", "hoodie"] },
  nan: { label: "Nan", age: [68, 80], outfits: ["coat"] },
  partner: { label: "Partner", age: [21, 32], outfits: ["casual", "smart", "hoodie"] },
  sister: { label: "Sister", age: [14, 28], outfits: ["hoodie", "casual", "fan"] },
  physio: { label: "Physio", age: [30, 56], outfits: ["physio"] },
  canteen: { label: "Canteen", age: [45, 64], outfits: ["tabard"] },
  reporter: { label: "Reporter", age: [26, 48], outfits: ["work"] },
  broadsheet: { label: "Broadsheet writer", age: [36, 58], outfits: ["smart", "work"] },
  kidfan: { label: "Young fan", age: [10, 13], outfits: ["fan"] },
  neighbour: { label: "Neighbour", age: [55, 76], outfits: ["coat", "casual"] },
  fan: { label: "Fan", age: [18, 60], outfits: ["fan", "hoodie"] },
  doctor: { label: "Club doctor", age: [34, 58], outfits: ["work"] },
};
/** The life roles (lib/star/life/people.ts LifeRole) that are women in the story book today. */
const LIFE_WOMEN = new Set(["mum", "partner", "sister", "physio", "reporter", "kidfan", "neighbour", "broadsheet", "canteen", "nan"]);
/** Is this story role a woman (a person flagged female: pass `female: true` to womanLookFor)? */
export function isWomanRole(lifeRole: string): boolean { return LIFE_WOMEN.has(lifeRole); }
/** The woman's role for a life role (a story role with no exact match: a fan). */
export function womanRoleFor(lifeRole: string): WomanRole {
  return (lifeRole in WOMAN_ROLES ? lifeRole : lifeRole === "groundsman" || lifeRole === "kitman" || lifeRole === "coach" ? "physio" : "fan") as WomanRole;
}

/** Her body from her age: a girl to 12, else the woman's (she fills out little by little, age.ts), and from 58 the older woman's,
 *  the only one whose face is lined and whose hair is right in grey. Not on the darkest skins (`skin` 6, 7): her lips and eyes
 *  are painted for a lighter one, so there the woman's body keeps dark hair. */
export const OLDER_WOMAN_FROM = 58;
const FACE_SHARE: Partial<Record<WomanBody, number>> = { w1: 0.5, w15: 0.55, w8: 0.8 };
export function womanBodyFor(id: string, age: number, skin = 3, heritage?: Heritage, texture?: HairTexture, only?: readonly WomanBody[]): WomanBody {
  if (age < 13) return "w3";   // (a child's face: never on a woman, whatever her hair)
  const old: WomanBody = age >= OLDER_WOMAN_FROM && skin <= 5 ? "w2" : "w1";
  if (!heritage || !texture) return old;
  // THE NEW WOMEN (28 Dec 2026, RUL-3D-034): of the faces that suit her family, hair and age, the one her id picks: always the same one.
  // Her age counts as a stage of life (a girl to 19, grown, 58 on), not a number, so nobody's face changes from one season to the next.
  const stage = age < 20 ? 0 : age < OLDER_WOMAN_FROM ? 1 : 2;
  const can: WomanBody[] = NEW_WOMAN_BODIES.filter((b) => (!only || only.includes(b)) && WOMAN_WHO[b].stages.includes(stage) && WOMAN_WHO[b].heritages.includes(heritage) && WOMAN_WHO[b].textures.includes(texture));
  // (the first three women: their hair is painted for a lighter skin and straighter hair, and they were everyone until now)
  if (texture !== "coily" || !can.length) can.push(old);
  // (some faces suit nearly everybody: they get fewer tickets, so no one face is on more than about 15% of women)
  const ticket = (b: WomanBody) => Math.pow(unit(id, `face#${b}`), 1 / (FACE_SHARE[b] ?? 1));
  return can.reduce((a, b) => (ticket(b) > ticket(a) ? b : a));
}

/** Hairstyles by texture and body (only what is on the list, people/allowedLooks.ts; only on a texture it suits: RUL-3D-010). */
function hairsFor(tex: HairTexture, body: WomanBody): WomanHair[] {
  // (a style listed twice is picked twice as often)
  const pool: WomanHair[] = ["highPony", "highPony", "manBun", "manBun", "locsBun", "locsBun", "own"];
  const ok = pool.filter((h) => allowedOwnHair(body, h) === h && WOMAN_HAIR_INFO[h].textures.includes(tex));
  return ok.length ? ok : ["own"];
}

/** Heritages by how often a woman in an English story is of each (a spread, never one look for a role). */
const HERITAGE_POOL: [Heritage, number][] = [["white", 9], ["black", 4], ["southAsian", 3], ["mixed", 3], ["eastAsian", 1], ["mena", 1], ["latin", 1]];

/** Colours of her clothes (sRGB hex). */
const COAT_COLOURS = ["#8a6a48", "#2e3136", "#4a1f27", "#1f2533", "#26372e", "#6b6f76", "#b38b5d", "#3b4a63"] as const;
const SCARF_COLOURS = ["#b23a3a", "#d8cdb6", "#2b4170", "#6b2f5b", "#c9a227", "#2f5a3c", "#e3e0d8"] as const;
const TOP_COLOURS = ["#e8e4dc", "#c9d9ec", "#e8cfd3", "#2b4170", "#9a3b4a", "#3e6b58", "#d9b44a", "#1b1c1f", "#efe6d2"] as const;
const TROUSER_COLOURS = ["#1f2a44", "#2e3136", "#17181b", "#4a3b2c", "#5a6270"] as const;

export interface WomanLookOptions {
  /** Her age (a pool person's own); unset: from her role's range by her id. */
  age?: number;
  /** The club: a physio's polo, the canteen tabard, a young fan's shirt and scarf. */
  club?: string;
  /** Her heritage (unset: by her id). */
  heritage?: Heritage;
  /** Clothes to wear instead of her role's pick. */
  outfit?: WomanOutfit;
  /** Only these women's files (a crowd on a phone loads a few, not all of them). */
  only?: readonly WomanBody[];
  /** Another try (castWomen uses it when two would match). */
  salt?: number;
}

/** Her look: the presets' result shape, plus her body, hair and clothes. */
export interface WomanLookResult extends PersonLookResult {
  woman: WomanBody;
  womanRole: WomanRole;
  heritage: Heritage;
  womanHair: WomanHair;
  outfitW: WomanOutfit;
  /** The cloth kind (style3d/toon/clothes) and its colours (ClothColours, sRGB hex). */
  cloth: ClothKind;
  clothColours: { top?: string; trim?: string; inner?: string; trousers?: string; shoes?: string };
  /** Her own overlays (women3d.ts): a tabard over the top, a scarf at the neck. */
  tabard?: { color: string; trim: string };
  scarf?: { color: string; color2: string };
}

const unit = (id: string, what: string) => hashId(`${id}#${what}`) / 4294967296;
const pickW = <T,>(pool: readonly [T, number][], u: number): T => { const tot = pool.reduce((s, [, w]) => s + w, 0); let x = u * tot; for (const [v, w] of pool) { if ((x -= w) < 0) return v; } return pool[0][0]; };
const pick = <T,>(list: readonly T[], u: number): T => list[Math.min(list.length - 1, Math.floor(u * list.length))];
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v));
function mixHex(a: string, b: string, t: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * HER FACE: the drawn face system's own face for her id and heritage (faceIdFor), made a woman's:
 * no beard, finer and more arched brows, a fuller lash line, fuller and more coloured lips, a softer
 * jaw and chin and a smaller brow ridge; every number kept inside FACE_LIMITS (RUL-3D-010).
 */
export function womanFace(f: FaceId, age: number): FaceId {
  const L = FACE_LIMITS, S = L.shape;
  const young = age < 16;
  return {
    ...f, soft: 1,
    beardStyle: "none", beardCheek: 0, beardChin: 0, beardMous: 0, beardDensity: 0, beardLen: 0, beardStrap: 0, beardSoul: 0,
    eyeUp: clamp(f.eyeUp * 1.22, L.eyeUp), eyeW: clamp(f.eyeW * 1.05, L.eyeW), irisR: clamp(f.irisR * 1.04, L.irisR),
    lash: clamp(f.lash * 1.4 + 0.3, [0.4, 1.6]), lashFlick: young ? 0.45 : 1,
    browT: clamp(f.browT * 0.62, L.browT), browArch: clamp(f.browArch + 0.0026, L.browArch), browH: clamp(f.browH + 0.001, L.browH),
    browTaper: Math.min(1, (f.browTaper ?? 0.5) + 0.2), browDensity: Math.min(1, f.browDensity),
    lipUp: clamp(f.lipUp * 1.3, L.lipUp), lipLow: clamp(f.lipLow * 1.2, L.lipLow), mouthW: clamp(f.mouthW * 0.97, L.mouthW),
    // (a grown woman's a little rosier than the man's colour for her skin; a girl's close to the skin)
    lipTone: young ? f.lipTone * 0.65 : Math.min(1, f.lipTone + 0.06), lip: mixHex(f.lip, "#b8505a", young ? 0.1 : 0.3),
    blush: Math.min(0.75, f.blush + 0.12),
    shape: {
      ...f.shape,
      jawW: clamp((f.shape.jawW ?? 0) - 0.025, S.jawW), chinW: clamp((f.shape.chinW ?? 0) - 0.06, S.chinW),
      browRidge: clamp(Math.min(f.shape.browRidge ?? 0, 0) - 0.001, S.browRidge), noseW: clamp((f.shape.noseW ?? 0) - 0.1, S.noseW),
      lips: clamp((f.shape.lips ?? 0) + 0.12, S.lips),
    },
  };
}

/**
 * THE LOOK of a woman who isn't you, from a stable id (the same id, the same woman). Her role sets her
 * age range and clothes; her heritage her skin, hair texture and colours; her age her body and grey.
 */
export function womanLook(id: string, role: WomanRole, opts: WomanLookOptions = {}): WomanLookResult {
  const salt = opts.salt ?? 0;
  const key = salt ? `${id}~${salt}` : id;
  const R = WOMAN_ROLES[role];
  const age = Math.round(opts.age ?? R.age[0] + unit(id, "wage") * (R.age[1] - R.age[0]));
  const heritage = opts.heritage ?? pickW(HERITAGE_POOL, unit(id, "wheritage"));
  const H = HERITAGE[heritage];
  const skinIdx = H.skin[0] + Math.floor(unit(key, "wskin") * (H.skin[1] - H.skin[0] + 1));
  const skinTone: SkinTone = SKIN_TONES[skinIdx].id;
  const texture = pick(H.textures, unit(key, "wtex"));
  const hairId: HairId = pick(H.hair, unit(key, "whair"));
  const body = womanBodyFor(id, age, skinIdx, heritage, pick(H.textures, unit(id, "wtex")), opts.only);   // (from her id alone: `salt` never gives her another face)
  const own = WOMAN_WHO[body as NewWomanBody];
  const grey = own ? Math.min(own.grey, age >= 70 ? 0.92 : age >= 58 ? 0.6 + 0.3 * unit(id, "wgrey") : age >= 48 ? 0.4 * unit(id, "wgrey") : age >= 40 ? 0.15 * unit(id, "wgrey") : 0) : body !== "w2" ? (age >= 40 ? DARK_MAX_GREY * unit(key, "wgrey") : 0) : age >= 70 ? 0.92 : age >= 60 ? 0.6 + 0.3 * unit(key, "wgrey") : age >= 50 ? 0.15 + 0.35 * unit(key, "wgrey") : age >= 40 ? 0.25 * unit(key, "wgrey") : 0;
  const hairColour = allowedOwnColour(body, mixHex(MANAGER_HAIR_COLOURS[hairId], "#cfcfcf", grey));
  const womanHair = pick(hairsFor(texture, body), unit(key, "wstyle"));
  const outfitW = opts.outfit ?? pick(R.outfits, unit(key, "woutfit"));
  const kit = opts.club ? kitsOf(opts.club).home : undefined;
  const club = kit?.shirt ?? "#2b4170", clubTrim = kit?.trim ?? "#eef0f2";
  const fc = faceFor(id, heritage);
  const skin = toonSkinHex(skinIdx);
  const faceId = womanFace(faceIdFor(id, heritage, { skin, hair: hairColour, hairBase: MANAGER_HAIR_COLOURS[hairId], hairId, age: age < 16 ? undefined : age, woman: true, beard: "none", faceType: fc.face, faceK: fc.k, role: "staff" }), age);
  const trainers = ["#f2f2ef", "#c98f97", "#7c828a", "#34527e", "#1c1c1e"][Math.floor(unit(key, "wtrainers") * 5)];
  const shoesDark = unit(key, "wshoes") < 0.6 ? "#17181b" : "#4a2e1c";
  const trousers = pick(TROUSER_COLOURS, unit(key, "wtrousers"));
  const top = pick(TOP_COLOURS, unit(key, "wtop"));
  const coat = pick(COAT_COLOURS, unit(key, "wcoat"));
  const scarfC = pick(SCARF_COLOURS, unit(key, "wscarf"));
  let cloth: ClothKind = "tee";
  let clothColours: WomanLookResult["clothColours"] = {};
  let tabard: WomanLookResult["tabard"], scarf: WomanLookResult["scarf"];
  // the suit mode's colours (dressPerson3d) a cloth kind reads: coat, trousers, shirt, tie, shoes
  let suit: PersonLookResult["suit"];
  switch (outfitW) {
    case "tabard": // the canteen: a white tee under a tabard in the club's colour, dark trousers, flat shoes
      cloth = "tee"; clothColours = { top: "#f1efe9", trousers: "#1f2129", shoes: "#17181b" };
      tabard = { color: mixHex(club, "#000000", 0.15), trim: clubTrim };
      break;
    case "physio": // the club polo and training trousers
      cloth = "polo"; clothColours = { top: club, trim: clubTrim, trousers: "#161a24", shoes: trainers };
      break;
    case "coat": // a coat over a shirt, trousers, and a scarf
      cloth = "suit"; suit = { coat, trousers, shirt: pick(["#efe6d2", "#e8cfd3", "#c9d9ec", "#eef0f2"], unit(key, "wshirt")), tie: "#eef0f2", shoes: shoesDark };
      clothColours = { top: coat, inner: suit.shirt, trousers, shoes: shoesDark };
      scarf = { color: scarfC, color2: mixHex(scarfC, "#ffffff", 0.35) };
      break;
    case "work": // the reporter at work: shirt, trousers, the press pass
      cloth = "press"; clothColours = { top: pick(["#eef0f2", "#c9d9ec", "#e8cfd3", "#efe6d2"], unit(key, "wshirt")), trousers, shoes: shoesDark };
      break;
    case "smart": // a blazer over a blouse
      cloth = "suit"; suit = { coat: pick(["#1f2533", "#2e3136", "#4a1f27", "#6b6f76"], unit(key, "wblazer")), trousers, shirt: pick(["#eef0f2", "#efe6d2", "#e8cfd3"], unit(key, "wshirt")), tie: "#eef0f2", shoes: shoesDark };
      clothColours = { top: suit.coat, inner: suit.shirt, trousers, shoes: shoesDark };
      break;
    case "hoodie":
      cloth = "hoodie"; clothColours = { top: pick(["#6b6f76", "#2b4170", "#9a3b4a", "#3e6b58", "#d8cdb6", "#1b1c1f"], unit(key, "whood")), trousers: "#1b1d22", shoes: trainers };
      break;
    case "fan": // the club's shirt, jeans and a scarf in its colours
      cloth = "fan"; clothColours = { top: club, trim: clubTrim, trousers: "#22314f", shoes: trainers };
      scarf = { color: club, color2: clubTrim };
      break;
    case "scrubs":
      cloth = "tee"; clothColours = { top: "#3f7f8c", trousers: "#3f7f8c", shoes: trainers };
      break;
    default: // casual: a top and jeans or trousers
      cloth = unit(key, "wcas") < 0.5 ? "tee" : "shirt"; clothColours = { top, trousers: unit(key, "wjeans") < 0.6 ? "#22314f" : trousers, shoes: unit(key, "wtrain") < 0.5 ? trainers : shoesDark };
  }
  const cut = { ...CUTS.clean };
  const dress: PersonLookResult["dress"] = { skin, hair: hairColour, grey: 0, hairCut: cut, browDark: toonBrowDark(hairId, grey), suit, kit: cloth === "fan" || cloth === "polo" ? { shirt: club, trim: clubTrim } : undefined, accessories: [] };
  return {
    id, role: "fan", preset: `woman-${role}-${body}`, presetName: `${R.label} (${WOMAN_BODY_LABEL[body].toLowerCase()})`, outfit: suit ? "suit" : "casual",
    head: WOMAN_BASE_HEAD, build: "c1" as ToonBody, skin, skinId: skinTone, hairColour, hairId, grey, hairStyle: WOMAN_HAIR_INFO[womanHair].word, beard: "none", age, cut,
    face: fc.face, faceK: fc.k, faceId, suit, kit: dress.kit, accessories: [], dress,
    woman: body, womanRole: role, heritage, womanHair, outfitW, cloth, clothColours, tabard, scarf,
  };
}

/** For a story person: her look from her life role and id (a pool person: pass her age). */
export function womanLookFor(id: string, lifeRole: string, opts: WomanLookOptions = {}): WomanLookResult {
  return womanLook(id, womanRoleFor(lifeRole), opts);
}

/** A scene's women at once: nobody shares a body, hairstyle and top colour with someone earlier in the list. */
export function castWomen(people: readonly { id: string; role: WomanRole; age?: number; club?: string }[]): WomanLookResult[] {
  const out: WomanLookResult[] = [];
  const keys = new Set<string>();
  const k = (l: WomanLookResult) => `${l.woman}|${l.womanHair}|${l.clothColours.top ?? ""}|${l.hairId}`;
  for (const p of people) {
    let l = womanLook(p.id, p.role, { age: p.age, club: p.club });
    for (let salt = 1; salt < 40 && keys.has(k(l)); salt++) l = womanLook(p.id, p.role, { age: p.age, club: p.club, salt });
    keys.add(k(l));
    out.push(l);
  }
  return out;
}
