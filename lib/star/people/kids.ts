/**
 * KIDS IN 3D — who the child looks like (3 Dec 2026). Pure (no three.js); the 3D is women3d.ts makeOwnBody3d.
 *
 * Kid lines (the young fan in the street, the lads at a kickabout, the kid on a bike) were cast as grown men.
 * Now a kid is one of three bodies, each made like the men's (a concept picture, picture-to-3D, the fit onto the
 * same 54-joint skeleton: tools/kids3d, tools/women3d/v2):
 *   k1 Boy  (11 to 13)  1.525 m in the game for a real 1.50 m
 *   k2 Teen (15 to 17)  1.749 m in the game for a real 1.72 m
 *   w3 Girl (10 to 15)  1.515 m (the women's girl, women.ts)
 * The men are 1.83 m for a real 1.80 m: every kid is at the same scale (RUL-3D-006).
 *
 *   kidKindFor(id)                 boy, teen or girl: a seeded mix (the same id, the same kid)
 *   kidLook(id, kind, { club })    the look: a boy's or a teen's KidLookResult, or the girl's WomanLookResult
 *   castKids(ids, { club })        a group of kids, no two alike
 *
 * Hair: the men's short styles rebuilt on each kid's own scalp (tools/kids3d/build.sh), only ever on a hair
 * texture it suits (RUL-3D-010). Clothes: the cloth system's tee, hoodie or the club's shirt with a scarf.
 */
import { SKIN_TONES, type SkinTone } from "../playerIdentity";
import { MANAGER_HAIR_COLOURS } from "../managerFace";
import { hashId, type ToonBody } from "../style3d/toon/bodies";
import { kitsOf } from "../kits";
import { faceFor } from "../style3d/toon/faceShape";
import { faceIdFor, FACE_LIMITS, type FaceId } from "../style3d/toon/faceId";
import { TOON_HAIR_INFO, type ToonHair, type HairTexture } from "../style3d/toon/hairStyles";
import type { ClothKind } from "../style3d/toon/clothes/outfits";
import { HERITAGE, CUTS, toonSkinHex, toonBrowDark, type Heritage, type HairId, type PersonLookResult } from "./presets";
import { womanLook, WOMAN_BASE_HEAD, type WomanLookResult, type WomanOutfit } from "./women";

export type KidBody = "k1" | "k2";
export type KidKind = "boy" | "teen" | "girl";
export const KID_BODIES: readonly KidBody[] = ["k1", "k2"];
export const KID_BODY_LABEL: Record<KidBody, string> = { k1: "Boy", k2: "Teen lad" };
/** The file each body is drawn from (model name `toon-<body>`: kidsLandmarks / fitData key). */
export const KID_FILES: Record<KidBody, string> = { k1: "/star/kids3d/toon-k1.glb", k2: "/star/kids3d/toon-k2.glb" };
/** His height in the game, metres (measured off the built file). */
export const KID_HEIGHT: Record<KidBody, number> = { k1: 1.525, k2: 1.749 };
/** Ages each kind stands for. */
export const KID_AGES: Record<KidKind, [number, number]> = { boy: [10, 13], teen: [15, 17], girl: [10, 13] };

/** The lads' hairstyles (built on each kid's own scalp by tools/kids3d/build.sh). */
export type KidHair = Extract<ToonHair, "crew" | "curlyTop" | "afro" | "twists" | "highTop" | "slickBack" | "locsShort" | "braids">;
export const KID_HAIRS: readonly KidHair[] = ["crew", "curlyTop", "afro", "twists", "highTop", "slickBack", "locsShort", "braids"];
export const kidHairFile = (hair: KidHair, body: KidBody) => `/star/kids3d/hair/hair-${body}-${hair}.glb`;

/** A boy's or a teen's look: the presets' result shape, plus his body, hair and clothes (the women's shape, so
 *  the same 3D builder dresses him: women3d.ts makeOwnBody3d). */
export interface KidLookResult extends PersonLookResult {
  kid: KidBody;
  kidKind: Exclude<KidKind, "girl">;
  heritage: Heritage;
  kidHair: KidHair;
  cloth: ClothKind;
  clothColours: { top?: string; trim?: string; inner?: string; trousers?: string; shoes?: string };
  scarf?: { color: string; color2: string };
}
/** Either kind of kid's look. */
export type AnyKidLook = KidLookResult | WomanLookResult;
export const isKidLook = (l: unknown): l is KidLookResult => !!l && typeof l === "object" && "kid" in (l as object);

const unit = (id: string, what: string) => hashId(`${id}#${what}`) / 4294967296;
const pickW = <T,>(pool: readonly [T, number][], u: number): T => { const tot = pool.reduce((s, [, w]) => s + w, 0); let x = u * tot; for (const [v, w] of pool) { if ((x -= w) < 0) return v; } return pool[0][0]; };
const pick = <T,>(list: readonly T[], u: number): T => list[Math.min(list.length - 1, Math.floor(u * list.length))];
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v));

/** Boy, teen or girl, by the id: about 4 in 10 boys, 3 teens, 3 girls. */
export function kidKindFor(id: string): KidKind {
  return pickW<KidKind>([["boy", 4], ["teen", 3], ["girl", 3]], unit(id, "kidkind"));
}

/** Heritages, as the women's and the men's presets spread them (never one look for a role). */
const HERITAGE_POOL: [Heritage, number][] = [["white", 9], ["black", 4], ["southAsian", 3], ["mixed", 3], ["eastAsian", 1], ["mena", 1], ["latin", 1]];

/** The lads' styles for a hair texture (a style only on a texture it suits: RUL-3D-010); listed twice = twice as often. */
function hairsFor(tex: HairTexture): KidHair[] {
  const pool: KidHair[] = ["crew", "crew", "slickBack", "curlyTop", "curlyTop", "afro", "afro", "twists", "highTop", "locsShort", "braids"];
  const ok = pool.filter((h) => TOON_HAIR_INFO[h].textures.includes(tex));
  return ok.length ? ok : ["crew"];
}

/** A child's face: the face system's own face for his id, made young: no beard, a rounder jaw and chin, a smaller
 *  nose and brow ridge, softer brows, bigger eyes (the 3D adds the eye scale); every number inside FACE_LIMITS. */
export function kidFace(f: FaceId, age: number): FaceId {
  const L = FACE_LIMITS, S = L.shape;
  const k = age <= 13 ? 1 : 0.5;
  return {
    ...f,
    beardStyle: "none", beardCheek: 0, beardChin: 0, beardMous: 0, beardDensity: 0, beardLen: 0, beardStrap: 0, beardSoul: 0,
    eyeUp: clamp(f.eyeUp * (1 + 0.12 * k), L.eyeUp), irisR: clamp(f.irisR * (1 + 0.04 * k), L.irisR),
    browT: clamp(f.browT * (1 - 0.25 * k), L.browT),
    // (a child's lips: there, but close to the skin)
    lipTone: f.lipTone * (1 - 0.4 * k),
    blush: Math.min(0.75, f.blush + 0.08 * k),
    shape: {
      ...f.shape,
      jawW: clamp((f.shape.jawW ?? 0) - 0.03 * k, S.jawW), chinW: clamp((f.shape.chinW ?? 0) - 0.04 * k, S.chinW),
      browRidge: clamp(Math.min(f.shape.browRidge ?? 0, 0) - 0.001, S.browRidge), noseW: clamp((f.shape.noseW ?? 0) - 0.08 * k, S.noseW),
    },
  };
}

export interface KidLookOptions {
  /** The club: a fan's shirt and scarf. */
  club?: string;
  heritage?: Heritage;
  /** Clothes: the club's shirt and a scarf, a hoodie, or a tee. Unset: by the id. */
  outfit?: "fan" | "hoodie" | "casual";
  /** Another try (castKids uses it when two would match). */
  salt?: number;
}

/** A boy's or a teen lad's look from a stable id (the same id, the same lad). */
export function ladLook(id: string, kind: Exclude<KidKind, "girl">, opts: KidLookOptions = {}): KidLookResult {
  const salt = opts.salt ?? 0;
  const key = salt ? `${id}~${salt}` : id;
  const [a0, a1] = KID_AGES[kind];
  const age = Math.round(a0 + unit(id, "kage") * (a1 - a0));
  const heritage = opts.heritage ?? pickW(HERITAGE_POOL, unit(id, "kheritage"));
  const H = HERITAGE[heritage];
  const skinIdx = H.skin[0] + Math.floor(unit(key, "kskin") * (H.skin[1] - H.skin[0] + 1));
  const skinTone: SkinTone = SKIN_TONES[skinIdx].id;
  const texture = pick(H.textures, unit(key, "ktex"));
  const hairId: HairId = pick(H.hair, unit(key, "khair"));
  const hairColour = MANAGER_HAIR_COLOURS[hairId];
  const kidHair = pick(hairsFor(texture), unit(key, "kstyle"));
  const body: KidBody = kind === "boy" ? "k1" : "k2";
  const outfit = opts.outfit ?? pick(["fan", "fan", "hoodie", "casual"] as const, unit(key, "koutfit"));
  const kit = opts.club ? kitsOf(opts.club).home : undefined;
  const club = kit?.shirt ?? "#2b4170", clubTrim = kit?.trim ?? "#eef0f2";
  const fc = faceFor(id, heritage);
  const skin = toonSkinHex(skinIdx);
  const faceId = kidFace(faceIdFor(id, heritage, { skin, hair: hairColour, hairBase: hairColour, hairId, age, beard: "none", faceType: fc.face, faceK: fc.k, role: "fan" }), age);
  const jeans = unit(key, "kjeans") < 0.65 ? "#22314f" : pick(["#1b1d22", "#2e3136", "#4a3b2c"], unit(key, "ktrousers"));
  const trainers = unit(key, "ktrain") < 0.7 ? "#f2f2ef" : "#17181b";
  let cloth: ClothKind, clothColours: KidLookResult["clothColours"], scarf: KidLookResult["scarf"];
  if (outfit === "fan") {
    cloth = "fan"; clothColours = { top: club, trim: clubTrim, trousers: jeans, shoes: trainers };
    if (unit(key, "kscarf") < 0.5) scarf = { color: club, color2: clubTrim };
  } else if (outfit === "hoodie") {
    cloth = "hoodie"; clothColours = { top: pick(["#6b6f76", "#2b4170", "#9a3b4a", "#3e6b58", "#1b1c1f", "#c9a227"], unit(key, "khood")), trousers: "#1b1d22", shoes: trainers };
  } else {
    cloth = "tee"; clothColours = { top: pick(["#e8e4dc", "#c9d9ec", "#2b4170", "#9a3b4a", "#3e6b58", "#d9b44a", "#1b1c1f"], unit(key, "ktop")), trousers: jeans, shoes: trainers };
  }
  const cut = { ...CUTS.clean };
  const dress: PersonLookResult["dress"] = { skin, hair: hairColour, grey: 0, hairCut: cut, browDark: toonBrowDark(hairId, 0), kit: cloth === "fan" ? { shirt: club, trim: clubTrim } : undefined, accessories: [] };
  return {
    id, role: "fan", preset: `kid-${kind}`, presetName: `${KID_BODY_LABEL[body]}, ${age}`, outfit: "casual",
    head: WOMAN_BASE_HEAD, build: "c1" as ToonBody, skin, skinId: skinTone, hairColour, hairId, grey: 0, hairStyle: "short", beard: "none", age, cut,
    face: fc.face, faceK: fc.k, faceId, kit: dress.kit, accessories: [], dress,
    kid: body, kidKind: kind, heritage, kidHair, cloth, clothColours, scarf,
  };
}

/** A kid's look: a boy's or a teen's, or the girl's (women.ts, the young fan's body). */
export function kidLook(id: string, kind: KidKind = kidKindFor(id), opts: KidLookOptions = {}): AnyKidLook {
  if (kind !== "girl") return ladLook(id, kind, opts);
  const outfit: WomanOutfit = opts.outfit === "hoodie" ? "hoodie" : opts.outfit === "casual" ? "casual" : opts.outfit === "fan" ? "fan" : pick(["fan", "fan", "hoodie", "casual"] as const, unit(id, "koutfit"));
  const [a0, a1] = KID_AGES.girl;
  return womanLook(id, "kidfan", { club: opts.club, heritage: opts.heritage, outfit, salt: opts.salt, age: Math.round(a0 + unit(id, "kage") * (a1 - a0)) });
}

const lookKey = (l: AnyKidLook) => isKidLook(l) ? `${l.kid}|${l.kidHair}|${l.clothColours.top ?? ""}|${l.skinId}` : `${l.woman}|${l.womanHair}|${l.clothColours.top ?? ""}|${l.skinId}`;
/** A group of kids at once (a kickabout): the seeded mix, nobody the same as someone earlier in the list. */
export function castKids(ids: readonly string[], opts: Omit<KidLookOptions, "salt"> = {}): AnyKidLook[] {
  const out: AnyKidLook[] = [];
  const keys = new Set<string>();
  for (const id of ids) {
    let l = kidLook(id, kidKindFor(id), opts);
    for (let salt = 1; salt < 40 && keys.has(lookKey(l)); salt++) l = kidLook(id, kidKindFor(id), { ...opts, salt });
    keys.add(lookKey(l));
    out.push(l);
  }
  return out;
}
