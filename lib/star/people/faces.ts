/**
 * THE MEN'S FACES (RUL-3D-034, 28 Dec 2026: "at least 12 truly different face shapes, not one face with new hair").
 * A man is a HEAD FILE (his hair, allowedLooks.ts) and one of these FACES: his skull, brow, eyes, nose, lips, jaw and ears,
 * bent into the file's own model when he is made (style3d/toon/mould.ts), so a face costs nothing to download and any hair may
 * go with any face. The same id has the same face on every screen (`wholeLook` picks it). Never on your own player.
 *
 * Every number is metres, or a scale round 1. A new face is one more line; look at it on two or three heads first.
 * Pure and small: the first screen loads it.
 */
import type { Place } from "./places";

export interface FaceMould {
  /** Jaw corners out, fuller cheeks and chin (a heavier man), neck wider (scale over 1), cheekbones out, chin down, chin wide, the lower face longer, the face's width (scale). */
  jaw?: number; full?: number; neck?: number; cheek?: number; chin?: number; chinW?: number; long?: number; face?: number;
  /** Nose: nostrils out, tip out, tip up, bridge out. */
  nose?: number; noseLen?: number; noseUp?: number; bridge?: number;
  /** Lips: out, their height and width (scales), the corners up. */
  lips?: number; lipH?: number; mouthW?: number; smile?: number;
  /** Eyes: width, height (scales), further apart, outer corner up. */
  eyeW?: number; eyeH?: number; eyeX?: number; eyeTilt?: number;
  /** Skull: brow ridge out, sides wider (scale), back of the head out, forehead sloping back. */
  ridge?: number; skullW?: number; back?: number; slope?: number;
  /** Ears: size (scale), out from the head. */
  ear?: number; earOut?: number;
  /** Eyebrows: half their thickness (scale of a plain brow), soft edge (0..1), arch, outer end up, higher, how far out they reach (scale). */
  brow: readonly [thick: number, soft: number, arch: number, tilt: number, up: number, reach: number];
  /** At rest: how much of the frown the head's picture was painted with he keeps (1: all), the brows' inner ends up. */
  rest?: readonly [frown: number, inner: number];
}
export interface Face extends FaceMould { id: string; /** Where these features are common (left out: anywhere). */ places?: readonly Place[]; /** Only at these ages. */ from?: number; to?: number }

const BLACK = ["westAfrica", "eastAfrica", "caribbean", "mixed"] as const, EURO = ["northEurope", "southEurope"] as const, MED = ["southEurope", "northAfrica", "middleEast", "latin"] as const, ASIA = ["eastAsia", "southEastAsia"] as const;
const mm = 0.001;
export const FACES: readonly Face[] = [
  // ── lean and long ──
  { id: "narrow", smile: -0.6 * mm, jaw: -6.4 * mm, chin: 4.8 * mm, long: 6.0 * mm, face: 0.932, cheek: 1.7 * mm, nose: -1.0 * mm, noseLen: 3.4 * mm, bridge: 2.2 * mm, mouthW: 0.88, eyeX: -1.0 * mm, skullW: 0.955, back: 6.4 * mm, ear: 1.075, brow: [0.8, 0.5, 0.6 * mm, 0, 0.5 * mm, 0.95], places: [...EURO, "middleEast", "northAfrica", "southAsia"] },
  { id: "highCheek", smile: 0.4 * mm, jaw: -4.8 * mm, cheek: 7.6 * mm, chin: 6.4 * mm, long: 3.0 * mm, face: 0.966, nose: 2.5 * mm, noseUp: 1.6 * mm, lips: 1.8 * mm, lipH: 1.204, eyeW: 1.085, eyeTilt: 2.0 * mm, slope: 4.5 * mm, back: 11.2 * mm, ear: 0.895, brow: [0.72, 0.55, 1.6 * mm, 0.8 * mm, 1 * mm, 0.95], places: ["eastAfrica", "westAfrica", "caribbean", "mixed"] },
  { id: "hawk", smile: -1.2 * mm, jaw: -2.4 * mm, chin: 1.6 * mm, long: 4.5 * mm, face: 0.953, nose: 0.7 * mm, noseLen: 7.1 * mm, bridge: 6.0 * mm, noseUp: -2.2 * mm, lipH: 0.796, eyeH: 0.864, eyeX: -1.4 * mm, ridge: 3.5 * mm, slope: 7.5 * mm, back: 4.8 * mm, ear: 1.15, earOut: 2.8 * mm, brow: [1.12, 0.4, 0, -0.8 * mm, -1 * mm, 1.04], places: MED },
  { id: "longJaw", jaw: 1.6 * mm, chin: 9.6 * mm, chinW: 3.0 * mm, long: 9.0 * mm, face: 0.96, cheek: -1.7 * mm, noseLen: 1.7 * mm, lipH: 0.83, smile: -0.8 * mm, eyeH: 0.881, ridge: 1.9 * mm, ear: 1.18, brow: [0.9, 0.5, -0.4 * mm, 0, 0, 1], places: [...EURO, "westAfrica"], from: 20 },
  // ── square and strong ──
  { id: "square", jaw: 9.6 * mm, chin: 2.4 * mm, chinW: 6.8 * mm, face: 1.014, nose: 1.7 * mm, ridge: 3.2 * mm, lipH: 0.898, smile: -1.1 * mm, eyeH: 0.864, neck: 1.06, brow: [1.1, 0.4, -0.8 * mm, 0, -0.6 * mm, 1.02], from: 19 },
  { id: "broadStrong", jaw: 11.2 * mm, full: 2.8 * mm, chinW: 7.5 * mm, face: 1.04, cheek: 3.4 * mm, nose: 6.5 * mm, noseUp: -0.8 * mm, noseLen: -1.0 * mm, lips: 3.0 * mm, lipH: 1.34, mouthW: 1.1, smile: -1.1 * mm, eyeX: 2.5 * mm, eyeH: 0.898, ridge: 4.2 * mm, skullW: 1.037, neck: 1.1, ear: 0.88, brow: [1.05, 0.45, 0, 0, -0.4 * mm, 1], places: [...BLACK, "pacific"], from: 19 },
  { id: "chiselled", smile: -0.3 * mm, jaw: 5.6 * mm, chin: 4.8 * mm, chinW: 4.5 * mm, cheek: 5.4 * mm, full: -2.2 * mm, noseLen: 1.7 * mm, bridge: 1.8 * mm, lipH: 0.949, eyeH: 0.932, ridge: 2.2 * mm, ear: 0.925, brow: [0.95, 0.45, 0.4 * mm, 0.6 * mm, 0, 1.02], from: 18 },
  { id: "wideCheek", smile: 0.2 * mm, mouthW: 0.92, jaw: 3.8 * mm, cheek: 8.5 * mm, chin: -1.6 * mm, face: 1.04, nose: 3.1 * mm, bridge: -2.7 * mm, noseLen: -2.4 * mm, lipH: 1.085, eyeH: 0.762, eyeW: 1.068, eyeX: 1.7 * mm, eyeTilt: 1.5 * mm, ridge: -2.2 * mm, skullW: 1.03, back: -4.8 * mm, ear: 0.94, brow: [0.72, 0.6, -0.6 * mm, 0.6 * mm, 1.4 * mm, 0.92], places: [...ASIA, "pacific"] },
  // ── young and soft ──
  { id: "boyish", smile: 1.6 * mm, jaw: -3.2 * mm, full: 2.0 * mm, chin: -4.8 * mm, long: -4.5 * mm, face: 1.014, nose: 0.7 * mm, noseLen: -2.7 * mm, noseUp: 2.9 * mm, lipH: 1.102, mouthW: 0.9, eyeW: 1.119, eyeH: 1.17, eyeX: 1.0 * mm, ridge: -2.2 * mm, ear: 1.12, earOut: 3.4 * mm, brow: [0.7, 0.6, 0.8 * mm, 0, 1 * mm, 0.92], to: 38 },
  { id: "heart", smile: 0.8 * mm, jaw: -7.2 * mm, cheek: 5.1 * mm, chin: 2.6 * mm, chinW: -4.5 * mm, face: 1.0, nose: -0.7 * mm, noseUp: 1.6 * mm, lipH: 1.136, mouthW: 0.9, eyeW: 1.102, eyeH: 1.068, eyeTilt: 1.4 * mm, skullW: 1.03, brow: [0.76, 0.55, 1.4 * mm, 0.4 * mm, 0.6 * mm, 0.98], to: 42 },
  { id: "softOval", smile: -0.6 * mm, jaw: -1.6 * mm, full: 0.8 * mm, chin: 1.6 * mm, nose: 4.4 * mm, noseLen: -1.0 * mm, lips: 2.7 * mm, lipH: 1.374, mouthW: 1.0, eyeW: 1.085, eyeH: 1.085, eyeX: 1.4 * mm, back: 8.0 * mm, slope: 3.0 * mm, ear: 0.85, brow: [0.75, 0.55, 1 * mm, 0, 0.6 * mm, 0.96], places: [...BLACK, "pacific", "southAsia", "latin"] },
  { id: "eastOval", smile: -0.7 * mm, jaw: -3.8 * mm, cheek: 3.4 * mm, chin: 2.2 * mm, face: 0.986, nose: 1.0 * mm, bridge: -1.8 * mm, noseLen: -1.0 * mm, mouthW: 0.9, eyeH: 0.796, eyeTilt: 2.0 * mm, ridge: -2.6 * mm, brow: [0.78, 0.5, 0, 1 * mm, 1 * mm, 0.96], places: ASIA },
  // ── heavier, and older ──
  { id: "round", smile: 2.0 * mm, lipH: 1.42, jaw: 7.2 * mm, full: 7.0 * mm, chin: -3.2 * mm, long: -3.0 * mm, face: 1.068, cheek: 3.4 * mm, nose: 2.4 * mm, noseLen: -0.7 * mm, eyeH: 0.864, mouthW: 0.94, neck: 1.12, brow: [0.86, 0.55, 0.4 * mm, 0, 0.6 * mm, 0.95], from: 17 },
  { id: "heavy", jaw: 11.2 * mm, full: 11.2 * mm, chin: 1.6 * mm, chinW: 4.5 * mm, face: 1.081, nose: 4.4 * mm, noseLen: 2.0 * mm, eyeH: 0.762, eyeW: 0.949, smile: -0.8 * mm, ridge: 1.6 * mm, neck: 1.2, ear: 1.15, brow: [0.95, 0.55, 0, -0.6 * mm, -0.4 * mm, 0.98], from: 39 },
  { id: "craggy", jaw: 3.8 * mm, chin: 4.8 * mm, chinW: 4.5 * mm, long: 4.5 * mm, cheek: 5.1 * mm, full: -3.6 * mm, nose: 2.7 * mm, noseLen: 5.1 * mm, bridge: 3.0 * mm, noseUp: -1.6 * mm, lipH: 0.66, eyeH: 0.728, ridge: 4.8 * mm, slope: 6.0 * mm, ear: 1.27, earOut: 2.2 * mm, smile: -1.4 * mm, brow: [1.05, 0.65, -0.4 * mm, -1 * mm, -0.8 * mm, 1.02], from: 39 },
  { id: "bigNose", smile: -3.9 * mm, jaw: -1.6 * mm, full: 1.4 * mm, chin: -2.6 * mm, nose: 5.1 * mm, noseLen: 6.1 * mm, bridge: 2.4 * mm, noseUp: -1.6 * mm, lipH: 0.898, mouthW: 1.08, eyeX: -0.7 * mm, ear: 1.21, earOut: 2.5 * mm, back: 4.8 * mm, brow: [1.0, 0.5, 0.8 * mm, -0.4 * mm, 0.4 * mm, 1], places: [...EURO, "middleEast", "northAfrica", "southAsia", "latin"] },
  { id: "deepSet", smile: -1.3 * mm, mouthW: 1.05, jaw: 2.6 * mm, chin: 3.2 * mm, face: 0.98, nose: 3.4 * mm, noseLen: 2.0 * mm, lips: 1.2 * mm, lipH: 1.136, eyeH: 0.796, eyeX: -1.0 * mm, ridge: 5.1 * mm, slope: 4.5 * mm, back: 8.0 * mm, skullW: 0.978, brow: [1.0, 0.45, -0.6 * mm, 0.4 * mm, -1.2 * mm, 1], places: ["southAsia", ...BLACK, "middleEast", "latin"], from: 18 },
  { id: "compact", smile: 1.5 * mm, jaw: 5.4 * mm, chin: -4.8 * mm, chinW: 1.5 * mm, long: -6.0 * mm, face: 1.034, nose: 3.7 * mm, noseLen: -1.4 * mm, noseUp: 1.3 * mm, lipH: 1.102, mouthW: 1.1, eyeX: 1.7 * mm, neck: 1.07, ear: 0.88, brow: [0.92, 0.5, 0.2 * mm, 0, 0.4 * mm, 0.98], places: ["latin", "southAsia", "southEastAsia", "mixed", "northAfrica", "southEurope", "caribbean"] },
];
/**
 * HOW HE LOOKS WHEN HE DOES NOTHING (30 Dec 2026: "most dark-skinned men share one angry face"). The heads those men wear came from
 * one painted picture with a frown. A face is now a shape and a resting look, "square+calm", both his own by his id, whatever his
 * skin, hair or age; a scowl is for a few. What he does in a scene (toon/face.ts) goes on top.
 */
type Rest = { smile: number; eyeH: number; tilt: number; up: number; frown: number; inner: number; of: number };
export const RESTS: Record<string, Rest> = {
  calm: { smile: 0.5 * mm, eyeH: 1.03, tilt: 0, up: 0.6 * mm, frown: 0.15, inner: 0.6 * mm, of: 36 },
  friendly: { smile: 2.0 * mm, eyeH: 0.99, tilt: 0.3 * mm, up: 1.3 * mm, frown: 0, inner: 1.2 * mm, of: 26 },
  focused: { smile: -0.3 * mm, eyeH: 0.95, tilt: 0.4 * mm, up: -0.2 * mm, frown: 0.5, inner: -0.2 * mm, of: 20 },
  tired: { smile: -0.7 * mm, eyeH: 0.9, tilt: -0.9 * mm, up: 0.4 * mm, frown: 0, inner: 1.8 * mm, of: 11 },
  scowl: { smile: -0.8 * mm, eyeH: 0.96, tilt: 0.4 * mm, up: -0.6 * mm, frown: 1, inner: -0.8 * mm, of: 5 },
};
const u01 = (key: string): number => { let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); } h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** His resting look, by his id alone. */
export function restFor(id: string): string {
  const all = Object.entries(RESTS); let u = u01(`${id}#at-rest`) * all.reduce((n, [, r]) => n + r.of, 0);
  for (const [k, r] of all) if ((u -= r.of) < 0) return k; return "calm";
}
/** What makes a face his own (nose, jaw, cheekbones, brow, chin) by this much more than the list says: "characters have the same face shape". */
const OWN = 1.28, WIDE = 1.12;
const MADE = new Map<string, Face>();
/** The face of this name: a shape ("square"), or a shape and a resting look ("square+calm"). */
export function faceById(id: string | undefined): Face | undefined {
  if (!id) return undefined; const had = MADE.get(id); if (had) return had;
  const [shape, look] = id.split("+"), f = FACES.find((x) => x.id === shape); if (!f) return undefined;
  const r = RESTS[look ?? "calm"] ?? RESTS.calm, more = (v: number | undefined) => (v === undefined ? undefined : v * OWN), wide = (v: number | undefined) => (v === undefined ? undefined : 1 + (v - 1) * WIDE), b = f.brow;
  const made: Face = { ...f, id, jaw: more(f.jaw), cheek: more(f.cheek), chinW: more(f.chinW), nose: more(f.nose), noseLen: more(f.noseLen), noseUp: more(f.noseUp), bridge: more(f.bridge), ridge: more(f.ridge), face: wide(f.face), skullW: wide(f.skullW),
    smile: Math.max((f.smile ?? 0) * 0.5, -1.4 * mm) + r.smile, eyeH: (f.eyeH ?? 1) * r.eyeH, brow: [b[0], b[1], b[2], b[3] + r.tilt, b[4] + r.up, b[5]], rest: [r.frown, r.inner] };
  MADE.set(id, made); return made;
}
/** Could a man from here, at this age, have this face? */
export const faceSuits = (f: Face, place: Place, age: number): boolean => (!f.places || f.places.includes(place)) && age >= (f.from ?? 0) && age <= (f.to ?? 99);
const HOME: Record<string, Place> = { black: "westAfrica", mixed: "mixed", white: "northEurope", southAsian: "southAsia", eastAsian: "eastAsia", mena: "middleEast", latin: "latin" };
/** A face for somebody only his heritage is known of (a preset dressed by hand): the same one for the same id. */
export function faceForId(id: string, heritage: string, age = 28): string {
  const at = HOME[heritage] ?? "northEurope", a = FACES.filter((f) => faceSuits(f, at, age));
  return `${a[Math.min(a.length - 1, Math.floor(u01(`${id}#own-face`) * a.length))].id}+${restFor(id)}`;
}
