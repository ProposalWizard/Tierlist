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
 * Pure: no three.js, no other file (the first screen loads it).
 */
import type { ToonHead } from "../style3d/toon/bodies";
import type { HairTexture } from "../style3d/toon/hairStyles";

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
  /** Modelled in a suit: never in a kit. */
  suit?: true;
}
const S: readonly HairTexture[] = ["straight", "wavy"], C: readonly HairTexture[] = ["curly", "coily"];
/** Out, judged by eye on 28 Dec 2026: h3 h7 h8 h9 (a cap of hair over a strap), m1 (a scrap of moustache, a step at the temple). */
export const ALLOWED_HEADS: Partial<Record<ToonHead, AllowedHead>> = {
  h1: { beard: ["none"], textures: C, from: 0, to: 42, maxGrey: 0.1 },
  h2: { beard: ["none"], textures: S, from: 0, to: 42 },
  h4: { beard: ["none"], textures: S, from: 19, to: 99 },          // (a day's stubble is part of his picture: not a boy's)
  h5: { beard: ["none"], textures: S, from: 0, to: 38, maxGrey: 0.2 },
  h6: { beard: ["none", "own"], textures: S, from: 18, to: 99 },
  m2: { beard: ["own"], textures: ["straight", "wavy", "curly", "coily"], from: 24, to: 60, dark: true, maxGrey: 0.1, suit: true },
  m3: { beard: ["own"], textures: ["straight", "wavy", "curly", "coily"], from: 45, to: 99, dark: true, maxGrey: 0.1, suit: true },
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
export const ALLOWED_OWN_BODIES: Record<"w1" | "w2" | "w3" | "k1" | "k2", { hair: readonly OwnHairId[]; dark: boolean }> = {
  w1: { hair: ["own", "highPony", "manBun", "locsBun"], dark: true },
  w2: { hair: ["own"], dark: false },
  w3: { hair: ["own"], dark: true },
  k1: { hair: ["own"], dark: true },
  k2: { hair: ["own"], dark: true },
};
/** The hairstyle asked for on this body when it is on the list, else the hair she was sculpted with. */
export const allowedOwnHair = <H extends string>(body: keyof typeof ALLOWED_OWN_BODIES, hair: H): H | "own" => ((ALLOWED_OWN_BODIES[body].hair as readonly string[]).includes(hair) ? hair : "own");
/** Her hair's colour on this body: a light one is worn brown where the haircut's edge is painted dark. */
export const allowedOwnColour = (body: keyof typeof ALLOWED_OWN_BODIES, hex: string): string => (!ALLOWED_OWN_BODIES[body].dark || lightness(hex) < 0.36 ? hex : "#5a3a22");

export const isAllowedHead = (h: ToonHead): boolean => h in ALLOWED_HEADS;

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
  // (curls go grey on no head yet: he keeps the colour of his hair, on the lined face when he is older)
  const grey = coily || a.texture === "curly" ? Math.min(a.grey, DARK_MAX_GREY) : a.grey;
  const fits = (h: ToonHead): boolean => {
    const r = ALLOWED_HEADS[h];
    return !!r && r.textures.includes(a.texture) && a.age >= r.from && a.age <= r.to && (!r.dark || a.dark) && grey <= (r.maxGrey ?? 1) && (!r.suit || !!a.suit);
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
