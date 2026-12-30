/**
 * THE ONE LIST OF LOOKS A MAN MAY HAVE (RUL-3D-026; Harry, 28 Dec 2026: "there should NEVER be people like this").
 *
 * A look is a head as it was sculpted: its hair and its beard are part of the model. That is all there is:
 *   - never bald, shaved, waves or cornrows (paint on a skull that was modelled with hair)
 *   - never a separate hairstyle laid on a head (a stepped hairline at the temple)
 *   - never a beard or stubble added on top: the head's own beard, or none
 * Every route asks here: the seeded pools (bodies.ts), presets.ts, likeness.ts, the barber, the story's cast, and the last
 * gates in people3d.ts and faceIdApply.ts, which take off anything that got past the others.
 *
 * A NEW LOOK goes in one line at a time, after it has stood beside the Curls and the Crop on one picture and looked like the
 * same artist made it. Tests: tests/star/allowedLooks.mts.
 *
 * And who gets which: `wholeLook` below, the ONE place a person is made up (every picker asks it).
 *
 * Pure: no three.js (the first screen loads it).
 */
import { knownPerson, oneId } from "./known";
import type { ToonBody, ToonHead } from "../style3d/toon/bodies";
import type { HairTexture } from "../style3d/toon/hairStyles";
import type { Heritage, HairId } from "./presets";
import { SKIN_TONES } from "../playerIdentity";
import { MANAGER_HAIR_COLOURS } from "../managerFace";
import { realLookOf } from "../realLooks";
import { ageLook, greyAt } from "./age";
import { toonBrowDark, toonSkinHex } from "./paint";
import { FACES, faceSuits } from "./faces";
import { PLACES, placesOf, type Place } from "./places";

export interface AllowedHead {
  /** The beards it may show: "none" (none was modelled, or it comes off whole), "own" (the one in the model). */
  beard: readonly ("none" | "own")[];
  textures: readonly HairTexture[];
  /** Only worn at these ages: the Curls, the Quiff and the Fringe are young faces, whatever lines are drawn on them. */
  from: number; to: number;
  /** Dark hair only, and hardly any grey: the edge of the haircut is painted dark in the file. */
  dark?: true;
  /** The most grey it takes (left out: any). */
  maxGrey?: number;
  /** Made, not good enough to be dealt to anybody yet. */
  off?: true;
  /** Modelled in a suit: never in a kit. */
  suit?: true;
  /** The places his features suit (places.ts); left out: any. Nobody is given a face from outside this list (`wholeLook`). */
  places?: readonly Place[];
}
const BLACK = ["westAfrica", "eastAfrica", "caribbean", "mixed"] as const, EURO = ["northEurope", "southEurope"] as const, MED = ["southEurope", "northAfrica", "middleEast", "latin"] as const;
const S: readonly HairTexture[] = ["straight", "wavy"], C: readonly HairTexture[] = ["curly", "coily"];
/** Out, judged by eye on 28 Dec 2026: h3 h7 h8 h9 (a cap of hair over a strap), m1 (a scrap of moustache, a step at the temple). */
export const ALLOWED_HEADS: Partial<Record<ToonHead, AllowedHead>> = {
  h1: { beard: ["none"], textures: C, from: 0, to: 42, maxGrey: 0.1, places: [...BLACK, "pacific"] },
  h2: { beard: ["none"], textures: S, from: 0, to: 42, places: [...EURO, "northAfrica", "middleEast", "latin", "southAsia", "eastAsia", "southEastAsia"] },
  h4: { beard: ["none"], textures: S, from: 19, to: 99, places: [...EURO, "latin", "middleEast", "southAsia"] },          // (a day's stubble is part of his picture: not a boy's)
  h5: { beard: ["none"], textures: S, from: 0, to: 38, maxGrey: 0.2, places: [...EURO, "eastAsia", "southEastAsia"] },
  h6: { beard: ["none", "own"], textures: S, from: 18, to: 99, places: [...MED, "northEurope", "southAsia", "eastAsia", "southEastAsia"] },
  h10: { off: true, beard: ["none"], textures: C, from: 0, to: 60, places: [...BLACK, "pacific", "northAfrica"] },
  h11: { beard: ["none"], textures: ["coily"], from: 0, to: 80, places: BLACK },
  h12: { beard: ["none"], textures: ["coily"], from: 15, to: 45, places: BLACK },
  h13: { beard: ["none"], textures: ["coily"], from: 15, to: 40, places: BLACK },
  h14: { beard: ["none"], textures: ["curly", "wavy"], from: 0, to: 45, places: [...MED, "mixed", "southAsia", "pacific", "northEurope"] },
  h15: { beard: ["none", "own"], textures: S, from: 19, to: 60, places: [...MED, "northEurope", "southAsia"] },
  // (28 Dec 2026, one of our own modelled hairstyles sunk into the head: tools/heads3d graft)
  h16: { beard: ["none"], textures: ["coily"], from: 14, to: 40, places: BLACK },
  h17: { beard: ["none"], textures: S, from: 16, to: 70, places: [...MED, "northEurope", "southAsia", "eastAsia", "southEastAsia"] },
  h18: { beard: ["none", "own"], textures: S, from: 20, to: 50, places: [...MED, "northEurope", "southAsia"] },
  h19: { beard: ["none"], textures: ["coily"], from: 16, to: 45, places: BLACK },
  h21: { off: true, beard: ["none"], textures: S, from: 39, to: 99, places: [...MED, "northEurope", "southAsia", "eastAsia"] },
  h22: { off: true, beard: ["none", "own"], textures: ["straight", "wavy", "curly", "coily"], from: 21, to: 99 },
  h23: { beard: ["none", "own"], textures: C, from: 20, to: 50, places: [...BLACK, ...MED] },
  // (sculpted by tools/heads3d, 28 Dec 2026: a short natural crop, faded sides, a beard with a soft edge; good in any colour, grey too)
  m2: { off: true, beard: ["own"], textures: ["straight", "wavy", "curly", "coily"], from: 24, to: 60, suit: true },
  m3: { beard: ["own"], textures: ["straight", "wavy", "curly", "coily"], from: 45, to: 99, suit: true },
};
/** The most grey the curls and the suit heads take: past it the haircut's edge shows as a line. */
export const DARK_MAX_GREY = 0.1;
/** Greyer than this, the crop (h6) always has its beard: clean-shaven it is only right with some colour in the hair. */
export const CROP_GREY_BEARD = 0.3;
/** Nobody younger has a full beard. */
export const BEARD_FROM_AGE = 21;

const chroma = (hex: string) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255]; return (Math.max(...c) - Math.min(...c)) / 255; };
const lightness = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
/** The hair a head may be dressed in: a dark-hair-only head keeps dark hair, whatever colour and grey a scene hands it. */
export function allowedHair(head: ToonHead, hair: string | undefined, grey: number | undefined): { hair?: string; grey?: number } {
  const r = ALLOWED_HEADS[head], max = r?.maxGrey;
  if (max === undefined) return { hair, grey };
  // (a scene may hand over the grey already mixed into the colour)
  const ok = !hair || lightness(hair) < (r!.dark ? 0.24 : 0.36) || (!r!.dark && chroma(hair) > 0.12);
  return { hair: ok ? hair : "#2b1c13", grey: grey === undefined ? (r!.dark ? 0 : undefined) : Math.min(grey, max) };
}

/**
 * THE WOMEN AND THE KIDS: the same rule. Their body files have hair sculpted in too (cropped, a low bun, combed back); until
 * 28 Dec 2026 it was painted out as skin and a separate hairstyle laid over it, with a step at the temple. Now that hair stays,
 * and only the few pieces that sit inside its own hairline may be added ("own": nothing added). Dark hair on all but the older
 * woman (w2), whose haircut is clean in grey. Kids: their own cut.
 */
export type OwnHairId = "own" | "highPony" | "manBun" | "locsBun";
export type OwnBodyId = "w1" | "w2" | "w3" | "k1" | "k2" | import("./women").NewWomanBody;
/** (A new woman, w4 on: her hair is part of her head, in any colour that suits her: womenWho.ts.) */
const NEW_ONE: { hair: readonly OwnHairId[]; dark: boolean } = { hair: ["own"], dark: false };
export const ownBodyRule = (b: OwnBodyId) => (ALLOWED_OWN_BODIES as Record<string, typeof NEW_ONE>)[b] ?? NEW_ONE;
export const ALLOWED_OWN_BODIES: Record<"w1" | "w2" | "w3" | "k1" | "k2", { hair: readonly OwnHairId[]; dark: boolean }> = {
  w1: { hair: ["own", "highPony", "manBun", "locsBun"], dark: true },
  w2: { hair: ["own"], dark: false },
  w3: { hair: ["own"], dark: true },
  k1: { hair: ["own"], dark: true },
  k2: { hair: ["own"], dark: true },
};
/** The hairstyle asked for on this body when it is on the list, else the hair she was sculpted with. */
export const allowedOwnHair = <H extends string>(body: OwnBodyId, hair: H): H | "own" => ((ownBodyRule(body).hair as readonly string[]).includes(hair) ? hair : "own");
/** Her hair's colour on this body: a light one is worn brown where the haircut's edge is painted dark. */
export const allowedOwnColour = (body: OwnBodyId, hex: string): string => (!ownBodyRule(body).dark || lightness(hex) < 0.36 ? hex : "#5a3a22");

export const isAllowedHead = (h: ToonHead): boolean => !!ALLOWED_HEADS[h] && !ALLOWED_HEADS[h]!.off;

/** The only paint left: the head's own beard taken off whole, on the one head where that is clean. */
export interface PlainCut { scalp: 0; beard: 0 | 1; stubble: 0; pattern: 0 }
export const plainCut = (head: ToonHead, beard: boolean): PlainCut => ({ scalp: 0, beard: ALLOWED_HEADS[head]?.beard.length === 2 && !beard ? 1 : 0, stubble: 0, pattern: 0 });
/** Whatever cut a caller asks for, as this head may wear it. */
export const allowedCut = (head: ToonHead, cut?: { beard?: number } | null): PlainCut => plainCut(head, (cut?.beard ?? 0) < 0.5);

export interface LookAsked {
  /** Who he is: the same id is always given the same look. */
  id: string;
  head: ToonHead;
  texture: HairTexture;
  beard: boolean;
  /** Dark hair (black or brown). */
  dark: boolean;
  grey: number;
  age: number;
  /** In smart clothes (a suit head is one of the choices). */
  suit?: boolean;
}
export interface LookGiven { head: ToonHead; beard: boolean; grey: number; cut: PlainCut }

const pickOf = (s: string, n: number) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % n; };

/** The look asked for when it is on the list; else the nearest one that is, the same one every time. */
export function allowedLook(a: LookAsked): LookGiven {
  const coily = a.texture === "coily", want = a.beard && a.age >= BEARD_FROM_AGE;
  const grey = a.grey;
  const fits = (h: ToonHead): boolean => {
    const r = ALLOWED_HEADS[h];
    return !!r && !r.off && r.textures.includes(a.texture) && a.age >= r.from && a.age <= r.to && (!r.dark || a.dark) && grey <= (r.maxGrey ?? 1) && (!r.suit || !!a.suit);
  };
  const give = (head: ToonHead): LookGiven => {
    const b = ALLOWED_HEADS[head]!.beard, beard = b.length === 2 ? want || (grey > CROP_GREY_BEARD && a.age >= BEARD_FROM_AGE) : b[0] === "own";
    return { head, beard, grey, cut: plainCut(head, beard) };
  };
  if (fits(a.head)) return give(a.head);
  const all = (Object.keys(ALLOWED_HEADS) as ToonHead[]).filter(fits);
  // a man with a beard keeps one where there is one to give him; so does a clean-shaven man his clean face
  const near = all.filter((h) => give(h).beard === want);
  const from = near.length ? near : all.length ? all : [(a.age <= ALLOWED_HEADS.h1!.to ? (a.texture === "curly" || coily ? "h1" : "h2") : coily && a.suit ? "m3" : coily ? "h1" : "h6") as ToonHead];
  return give(from[pickOf(`${a.id}#allowed`, from.length)]);
}

/** A head on its own (a saved choice, a scene that names one): itself, or the nearest one on the list for this skin (0 … 7). */
export function allowedHead(head: ToonHead, id = "", skin = 3): ToonHead {
  if (isAllowedHead(head)) return head;
  if (head.startsWith("m")) return "m3";
  return skin >= 5 ? "h1" : head === "h3" ? "h6" : (["h6", "h2", "h4"] as const)[pickOf(`${id}#head-allowed`, 3)];
}

// ── ONE PERSON, ONE LOOK ────────────────────────────────────────────────────

/** What is known about somebody. Only the id is needed; give every caller the same facts and he is the same man everywhere. */
export interface Who {
  /** His stable id: the same one on every screen. */
  id: string;
  /** His nation (the player data's own word): it decides skin, hair and features together (places.ts). */
  nation?: string | null;
  age?: number;
  /** Not a player: a manager, staff, an agent, a fan (older, and may have a head modelled in a suit). */
  staff?: boolean;
  /** A squad position ("GK", "LCB" …): his build only. */
  position?: string;
  /** His real skin (a SKIN_TONES index), hair colour, grey or beard, when somebody knows them. */
  skin?: number; hairId?: HairId; grey?: number; beard?: boolean;
}
export interface WholeLook {
  id: string; place: Place; heritage: Heritage; texture: HairTexture; age: number;
  skinIndex: number; /** as painted */ skin: string;
  hairId: HairId; /** as drawn, any grey mixed in */ hair: string; grey: number; browDark: number;
  head: ToonHead; beard: boolean; cut: PlainCut; body: ToonBody;
  /** His face's shape (faces.ts). */
  face: string;
}

/** A real player's words (realLooks.ts) in this file's own: his hair's colour, its kind, and the heads with that haircut. */
const REAL_HAIR: Record<string, HairId> = { black: "black", "dark-brown": "darkBrown", brown: "brown", "light-brown": "chestnut", blonde: "blond", "dyed-blonde": "blond", ginger: "ginger" };
const REAL_HEADS: Record<string, readonly ToonHead[]> = {
  afro: ["h11", "h1"], braids: ["h13", "h19"], "twists-or-dreads": ["h12", "h19", "h13"], "curly-short": ["h14", "h1", "h23"], long: ["h4", "h15", "h18"], "bun-or-ponytail": ["h4", "h18", "h19"], quiff: ["h2", "h15", "h17"], buzz: ["h10", "h6", "h1"],
  short: ["h10", "h6", "h2", "h17", "h1", "h5", "h23"], bald: ["h22"], shaved: ["h22"],
};
function realTexture(style: string, skin: number, r: number): HairTexture {
  if (/afro|braid|twist/.test(style)) return "coily";
  if (/curl/.test(style)) return skin >= 5 ? "coily" : "curly";
  if (/quiff|bun|long/.test(style)) return skin >= 6 ? "coily" : skin >= 3 ? "wavy" : "straight";
  return skin >= 6 ? "coily" : skin === 5 ? (r < 0.6 ? "coily" : "curly") : skin >= 3 && r < 0.5 ? "wavy" : "straight";
}

/** 0 … 1 from his id, well mixed (two questions about one man must not get answers that move together). */
function u01(id: string, what: string): number {
  let h = pickOf(`${id}#${what}`, 4294967296);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function byWeight<T>(a: readonly (readonly [T, number])[], r: number): T {
  let x = r * a.reduce((n, b) => n + b[1], 0);
  for (const [v, w] of a) { x -= w; if (x < 0) return v; }
  return a[a.length - 1][0];
}
const mixHex = (a: string, b: string, t: number) => "#" + [1, 3, 5].map((i) => { const p = parseInt(a.slice(i, i + 2), 16); return Math.round(p + (parseInt(b.slice(i, i + 2), 16) - p) * t).toString(16).padStart(2, "0"); }).join("");
/** [Slim, Strong, Tall] by position: keepers and centre-backs tall, holding midfielders strong, wingers slim. */
const BUILD = (pos = ""): [number, number, number] => /^(GK|KEEPER)$/.test(pos) ? [1, 2, 6] : /^(L|R)?CB$|^SW$/.test(pos) ? [1, 3, 5] : /DM$/.test(pos) ? [1, 6, 2] : /^(L|R)?(W?B|FB)$|^C?AM$/.test(pos) ? [4, 2, 1] : /^(L|R)(W|M)$|^W$/.test(pos) ? [6, 1, 1] : /^(ST|CF|LS|RS|LF|RF)$/.test(pos) ? [2, 3, 3] : [1, 1, 1];

/**
 * THE WHOLE LOOK of anybody who is not you: head, skin, hair, beard and build, from who he is. The match (playerLook.ts), the
 * people (presets.ts personLook), the plain picks (bodies.ts toonHeadFor …) and the videos (likeness.ts) all ask here, so the same
 * id with the same facts is the same person in every one of them. Test: tests/star/onePerson.mts.
 * His features never come apart: place → skin, hair texture and colour → a head that suits them. Between 21 and 38 his age does not
 * change which head he has.
 */
export function wholeLook(asked0: Who): WholeLook {
  // (what the career knows of him fills in what this screen did not say)
  const one = oneId(asked0.id), kn = knownPerson(one), w: Who = kn ? { ...asked0, id: one, nation: asked0.nation ?? kn.nation, age: asked0.age ?? kn.age, position: asked0.position ?? kn.position } : { ...asked0 };
  // (a real player: his own skin, hair and beard, read from his photos; the same man by whichever of his ids a screen has.
  // A bare short number is a place in a drill or a list, not a real man's)
  const real = w.staff || /^\d{1,3}$/.test(w.id) ? null : realLookOf(w.id), num = real && /(?:^|_)(\d{2,})$/.exec(w.id)?.[1], RS = real && w.skin === undefined ? SKIN_TONES.findIndex((t) => t.id === real.skinTone) : -1;
  if (real) { if (RS >= 0) w.skin = RS; w.hairId ??= REAL_HAIR[real.hairColour ?? ""] ?? "darkBrown"; w.beard ??= real.facialHair === "beard" || real.facialHair === "goatee"; }
  const id = num ? `sf_${num}` : w.id, age = w.age ?? Math.round(w.staff ? 34 + 30 * u01(id, "years") : 19 + 12 * u01(id, "years"));
  let mix = Object.entries(placesOf(w.nation)) as [Place, number][];
  if (w.skin !== undefined) {
    // (his skin is known: only the places it is found in; if it is found in none, the nearest)
    const far = (p: Place) => Math.min(...PLACES[p].skin.map(([k]) => Math.abs(k - w.skin!))), near = Math.min(...mix.map(([p]) => far(p)));
    mix = mix.filter(([p]) => far(p) === near);
  }
  const place = byWeight(mix, u01(id, "place")), P = PLACES[place];
  const skinIndex = Math.min(SKIN_TONES.length - 1, Math.max(0, w.skin ?? byWeight(P.skin, u01(id, "tone"))));
  const texture = real ? realTexture(real.hairStyle ?? "short", skinIndex, u01(id, "texture")) : byWeight(P.texture, u01(id, "texture")), hairId = w.hairId ?? byWeight(P.hair, u01(id, "colour"));
  const dark = hairId === "black" || hairId === "darkBrown" || hairId === "brown", curls = texture === "curly" || texture === "coily";
  const asked = w.grey ?? (!w.staff && age < 39 ? 0 : greyAt(id, ageLook(id, age))),   // (a player is not grey: it would change his head)
    grey = w.grey === undefined && asked < 0.15 ? 0 : asked;
  const fits = (Object.keys(ALLOWED_HEADS) as ToonHead[]).filter((h) => {
    const r = ALLOWED_HEADS[h]!;
    return !r.off && r.textures.includes(texture) && (!r.places || r.places.includes(place)) && age >= r.from && age <= r.to && (!r.dark || dark) && grey <= (r.maxGrey ?? 1) && (!r.suit || !!w.staff);
  });
  const beards = w.beard === undefined ? fits : fits.filter((h) => ALLOWED_HEADS[h]!.beard.includes(w.beard ? "own" : "none"));
  const all = beards.length ? beards : fits.length ? fits : [(curls ? (w.staff ? "m3" : "h1") : "h6") as ToonHead];
  // (a real man: the heads with his kind of haircut, when there is one)
  const his = real ? REAL_HEADS[real.hairStyle ?? ""] : undefined, near = his ? all.filter((h) => his.includes(h)) : [], from = near.length ? near : all;
  // (each head has its own number for him and the highest wins, so a head that joins or leaves the list moves as few people as possible)
  const head = from.reduce((a, b) => (u01(id, `head-${b}`) > u01(id, `head-${a}`) ? b : a));
  const own = ALLOWED_HEADS[head]!.beard;
  const beard = own.length === 2 ? age >= BEARD_FROM_AGE && (w.beard ?? (grey > CROP_GREY_BEARD || u01(id, "beard") < 0.75)) : own[0] === "own";
  // (his face: like the head, the highest of his own numbers, so nobody else changes when one joins the list. It does not follow his hair)
  const face = FACES.filter((f) => faceSuits(f, place, age)).reduce((a, b) => (u01(id, `face-${b.id}`) > u01(id, `face-${a.id}`) ? b : a)).id;
  const hair = mixHex(MANAGER_HAIR_COLOURS[hairId], "#c3c7cd", w.grey !== undefined ? grey : grey ** 1.7);
  return {
    id, place, heritage: P.heritage, texture, age, skinIndex, skin: toonSkinHex(skinIndex), hairId, hair: allowedHair(head, hair, 0).hair ?? hair, grey,
    browDark: toonBrowDark(hairId, grey), head, beard, cut: plainCut(head, beard), face, body: byWeight([["c1", BUILD(w.position)[0]], ["c2", BUILD(w.position)[1]], ["c3", BUILD(w.position)[2]]] as const, u01(id, "frame")),
  };
}

/** Blue and green eyes were painted on two of the heads: only fair skin with hair that is not black keeps them (or tanned skin with light hair). */
export function brownEyes(skin: string, hair = "#2b1b12"): boolean {
  const s = lightness(skin), h = lightness(hair);
  return s < lightness(toonSkinHex(2)) - 0.01 || h < 0.105 || (s < lightness(toonSkinHex(1)) - 0.01 && h < 0.2);
}
