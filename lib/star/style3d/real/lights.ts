/**
 * LOOK H's LIGHT AND GRADE, AS NUMBERS (25 Dec 2026).
 *
 * What the time of day (tod.ts), the dials (look/params.ts) and the texture pack (packSpecs.ts) come to: the sun, the
 * sky's light, the grass, the baked shade and the picture's grade. Moved out of look.ts unchanged, so a test can work out
 * how bright the pitch is without a graphics card (tests/star/pitchLight.mts). look.ts puts them on the lights.
 */
import type { TimeOfDay } from "./assets";
import type { TodLook } from "./tod";
import type { TexturePack } from "../texturePack";
import type { BakeStrength } from "../../look/bakedLight";
import { tuneGrass, type LookParams } from "../../look/params";
import { PACK_SPECS, packGrade, packGrass, type PackSpec } from "./packSpecs";
import { lumaOf, PLAY_TURF, playPitch, type PitchDials } from "./playGrass";
import { gradeSlot } from "./toneGrade";
import { BIG_GRADE, BIG_SHADOW, DEFAULT_PLACE, inRain, type MatchPlace } from "./bigMatch";

export const packSpecOf = (pack: TexturePack): PackSpec | null => (PACK_SPECS as Record<string, PackSpec>)[pack] ?? null;
const isFlat = (pack: TexturePack) => pack === "cartoon" || !!packSpecOf(pack)?.flat;

/** Low's pitch under 3D quality look New, round 2 (see applyDials). */
const GRASS_LOW_RGB: [number, number, number] = [0.82, 0.92, 0.82], GRASS_LOW_STRIPES = 1.25;
/**
 * Round 3 (12 Oct 2026): one pitch colour per time of day, matched to High's grass on the stills
 * (round 2's one scale left Low's day grass darker and less green than High's, golden and night too warm).
 */
export interface LowPitch {
  /** The grass colour, × High's. */
  rgb: [number, number, number];
  /** The mown stripes, × High's. */
  stripes: number;
  /**
   * The stands' baked sun shadow raised to this power: Low has no live shadow map, so the bake's shadow
   * is deepened the way High's live map darkens it a second time. One pow in the shader, no read, no draw.
   * Day keeps 1: its baked shadow over the goal end is already deep (the box reads near black).
   */
  shadePow: number;
}
export const LOW_PITCH: Record<TimeOfDay, LowPitch> = {
  day: { rgb: [0.6, 1.03, 0.95], stripes: 1.25, shadePow: 1 },
  golden: { rgb: [0.55, 0.95, 0.55], stripes: 1.5, shadePow: 2.6 },
  night: { rgb: [0.6, 0.9, 0.6], stripes: 1.9, shadePow: 1 },
};
const scaleHex = (hex: string, k: [number, number, number]) => {
  const n = parseInt(hex.slice(1), 16), c = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0");
  return `#${c(((n >> 16) & 255) * k[0])}${c(((n >> 8) & 255) * k[1])}${c((n & 255) * k[2])}`;
};
/** Bright's grass: the look's own two mown shades, much lighter and a little fresher. */
const brightGrass = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const c = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0");
  return `#${c(r * 0.95 + 6)}${c(g * 1.32 + 22)}${c(b * 1.05 + 6)}`;
};
/** How much an afternoon match's picture is lifted (see the grade in render). */
const DAY_LIFT = 1.3;
/** Light's grass (Harry, 13 Oct 2026: "inbetween the current and the bright one with dirt"): half way to Bright's. */
const lightGrass = (hex: string) => {
  const a = parseInt(hex.slice(1), 16), b = parseInt(brightGrass(hex).slice(1), 16);
  const m = (sh: number) => Math.round((((a >> sh) & 255) + ((b >> sh) & 255)) / 2);
  return `#${((m(16) << 16) | (m(8) << 8) | m(0)).toString(16).padStart(6, "0")}`;
};
/** Cartoon's grass: two flat greens, like the drawn 2D pitch. */
const CARTOON_GRASS: [string, string] = ["#4aa83c", "#58b949"];

export interface LightIn {
  tod: TimeOfDay; look: TodLook; p: LookParams; pack: TexturePack;
  /** The match's own low camera (RealLookOptions.play). */
  play: boolean;
  /** Low quality's own grass numbers. */
  low?: boolean;
  /** Which ground, which weather (the Big match look: `play` in the pack "real"). */
  place?: MatchPlace;
}
export interface MatchLights { sun: number; /** How dark a live cast shadow is, 0..1. */ cast: number; hemi: number; env: number; pitch: PitchDials; bake: BakeStrength | null }

export function matchLights({ tod, look, p, pack, play, low: lowG = false, place = DEFAULT_PLACE }: LightIn): MatchLights {
  const spec = packSpecOf(pack), flat = isFlat(pack);
  const L: MatchLights = {
    sun: look.sunIntensity * p.sun,
    // a high afternoon sun throws short, soft shadows: lighter than golden hour's long ones
    cast: tod === "day" ? 0.45 : 0.7,
    hemi: look.hemi.intensity * p.hemi, env: look.env * p.env,
    pitch: { grass: look.grass, wet: look.wet }, bake: null,
  };
  // 3D quality look New, round 2: Low has no sun shadow map, so its pitch reads brighter and flatter than
  // High's under the same grade (measured on the stills: red 79 vs 57, green 99 vs 85). A darker, less warm
  // grass colour and stronger mown stripes: colour numbers only, nothing more drawn or read.
  const lp = LOW_PITCH[tod] ?? { rgb: GRASS_LOW_RGB, stripes: GRASS_LOW_STRIPES, shadePow: 1 };
  const gr = (h: string) => (lowG ? scaleHex(tuneGrass(h, p), lp.rgb) : tuneGrass(h, p));
  const both = (f: (h: string) => string): [string, string] => [f(look.grass[0]), f(look.grass[1])];
  if (spec) {
    // a data pack (packSpecs.ts): the same dials, its own numbers
    L.hemi *= spec.hemi; L.env *= spec.env; L.sun *= spec.sun ?? 1; L.cast *= Math.min(1, spec.cast);
    const gs = spec.flatGrass ?? both((h) => (spec.grass ? packGrass(gr(h), spec.grass) : gr(h)));
    L.pitch = { grass: gs, wet: look.wet * spec.wet + (spec.wetAdd ?? 0), blades: flat ? 1 : p.blades * (spec.blades ?? 1), stripes: flat ? 1 : p.stripes * (spec.stripes ?? 1), frost: spec.frost ?? 0 };
    if (spec.bake) L.bake = { ao: p.ao * spec.bake.ao, shade: p.shade * spec.bake.shade * (tod === "day" ? 0.3 : 1), bounce: p.bounce, shadePow: 1 };
  } else if (pack === "real") {
    L.pitch = { grass: both(gr), wet: look.wet, blades: p.blades, stripes: p.stripes * (lowG ? lp.stripes : 1) };
    // shadows a touch lighter (Harry, 13 Oct 2026: "lighten up the goal line, the shadows are a bit heavy"):
    // the stands' baked shade over the goal end at 35% (8% in an afternoon match: no stand shadow on a high sun), and a little more open-sky fill in the shade
    L.hemi *= 1.12;
    L.bake = { ao: p.ao * 0.85, shade: p.shade * (tod === "day" ? 0.08 : 0.35), bounce: p.bounce, shadePow: lowG ? lp.shadePow : 1 };
  } else if (pack === "light") {
    // Light: half way to Bright, but the sun's shadows, the wear and the dirt all stay
    L.hemi *= 1.35; L.env *= 1.12;
    L.pitch = { grass: both((h) => lightGrass(gr(h))), wet: look.wet * 0.75, blades: p.blades, stripes: p.stripes };
    L.bake = { ao: p.ao * 0.6, shade: p.shade * (tod === "day" ? 0.05 : 0.3), bounce: p.bounce, shadePow: 1 };
  } else if (pack === "bright") {
    // much lighter grass, more open-sky light, and no baked stand shadow over the pitch
    L.hemi *= 1.7; L.env *= 1.3;
    L.pitch = { grass: both((h) => brightGrass(tuneGrass(h, p))), wet: look.wet * 0.5, blades: p.blades, stripes: p.stripes };
    L.bake = { ao: p.ao * 0.35, shade: 0, bounce: p.bounce, shadePow: 1 };
  } else {
    // cartoon: flat greens, even light from the sky (no bake)
    L.hemi *= 2.2; L.env *= 0.7;
    L.pitch = { grass: CARTOON_GRASS, wet: 0, blades: 1, stripes: 1 };
  }
  const big = play && pack === "real";
  if (big) {
    // the Big match look (bigMatch.ts): its own greens, hard shadows, and the weather of the day
    const w = inRain(place.rain);
    L.pitch = { ...L.pitch, big: true, wet: Math.max(L.pitch.wet, w.wet) };
    L.sun *= w.sun;
    // (the baked light is the two-tier bowl's: a smaller ground stands in the open)
    if (place.size !== "big") L.bake = null;
  }
  if (play && !flat) {
    // The match's camera stands ON the grass: the stands throw no live shadow over it (look.ts), and the baked one is a
    // tint, not a black half. The men's own shadows a touch lighter too.
    L.cast = big ? BIG_SHADOW.cast[tod] * inRain(place.rain).cast : Math.min(L.cast, 0.55);
    if (L.bake) L.bake = { ...L.bake, shade: Math.min(L.bake.shade, PLAY_SHADE), shadePow: 1 };
    // ... and the ground is never darker than NEAR, whatever the hour, the pack and the quality make of it
    const e = nearLight({ tod, look, p, pack, play }, L), dark = lumaOf(playPitch(tod, L.pitch).grass[0]);
    // (a soaked pitch, the Rain pack, is drawn a fifth darker and under a greyer grade)
    const k = ((lowG ? NEAR_LOW : NEAR)[tod] * (1 + 0.35 * Math.min(1, L.pitch.wet))) / Math.max(1e-4, dark * e * matchGrade({ tod, look, p, pack, play }).exposure);
    L.pitch.lift = Math.max(1, Math.min(4, k));
  }
  return L;
}

/** The most the stands' baked shade takes off the sun over the match's pitch. */
export const PLAY_SHADE = 0.15;
/**
 * The least light the match's dark mown band sends back in the shade, before the grade (25 Dec 2026: an evening pitch
 * was 0.02, dark green going on black from your player's feet down; Harry: "very gloomy and non vivid").
 */
export const NEAR: Record<TimeOfDay, number> = { day: 0.085, golden: 0.1, night: 0.1 };
/** Low's own: its grade is a formula that takes more off a dark green than the real colour cube does. */
export const NEAR_LOW: Record<TimeOfDay, number> = { day: 0.07, golden: 0.085, night: 0.1 };
/** The open sky's own light on flat ground (measured from public/star/h3d/env-*.hdr; its brightness only). */
export const SKY_LIGHT: Record<TimeOfDay, [number, number, number]> = { day: [0.652, 0.823, 1.102], golden: [1.04, 1.03, 1.471], night: [0.109, 0.107, 0.102] };
/**
 * The sky's light is a picture that downloads. Until it is there, or if it never comes, the ground is lit by this much
 * more plain light from above instead (the same brightness on flat ground): never a dark pitch while you wait.
 */
export const skyStandIn = (tod: TimeOfDay, env: number, hemiSky: string): number => (Math.PI * env * (0.2126 * SKY_LIGHT[tod][0] + 0.7152 * SKY_LIGHT[tod][1] + 0.0722 * SKY_LIGHT[tod][2])) / Math.max(0.05, lumaOf(hemiSky));
/** How much light falls on the grass by your player when the stand's shade is on it (1 = a white sheet reads white). */
function nearLight({ tod, look, p, pack }: LightIn, L: MatchLights): number {
  const b = L.bake ?? { ao: 0, shade: 0, bounce: 0 }, up = look.sunDir[1] / Math.hypot(...look.sunDir), y = (c: [number, number, number]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const sun = lumaOf(packSpecOf(pack)?.sunColor ?? look.sunColor) * L.sun * up + (look.floods ? 3 * 0.8 * L.sun * up : 0) + (look.floods ? 0.6 : 0.45) * p.rim * 0.22;
  return (sun * (1 - b.shade)) / Math.PI + (y(SKY_LIGHT[tod]) * L.env + (lumaOf(look.hemi.sky) * L.hemi) / Math.PI) * (1 - 0.25 * b.ao);
}

/** The broadcast grade of a time of day in a pack (post.ts; the colour cube itself is look.ts's). */
export function matchGrade({ tod, look, p, pack, play }: LightIn) {
  type V = [number, number, number];
  const spec = packSpecOf(pack);
  const g0 = {
    // an afternoon match (now a career match's most common light, style3d/matchTod.ts) read a third darker than
    // golden hour on the stills: lifted to sit level with it
    exposure: look.exposure * p.exposure * (tod === "day" ? DAY_LIFT : 1), bloom: look.bloom * p.bloom, bloomThresh: look.bloomThresh,
    contrast: look.contrast * p.contrast, sat: look.sat * p.sat, tint: look.tint as V, lift: look.lift as V,
    vignette: look.vignette * p.vignette, lutAmt: p.lut, sharpen: p.sharpen * (play && !isFlat(pack) ? PLAY_TURF[tod].sharpen : 1), slot: gradeSlot("stadium", tod),
    grain: undefined as number | undefined,
  };
  if (spec) return packGrade(g0, spec.grade);
  // the goal end sits at the top of the screen, where the vignette is darkest: a lighter vignette in Real and Light
  if (pack === "real") return play ? { ...g0, sat: g0.sat * BIG_GRADE.sat, vignette: g0.vignette * 0.5 * BIG_GRADE.vignette } : { ...g0, vignette: g0.vignette * 0.5 };
  const keep = (k: number) => g0.tint.map((t) => 1 + (t - 1) * k) as V, up = (a: number, b: number) => [g0.lift[0] + a, g0.lift[1] + b, g0.lift[2] + b] as V;
  // Bright: a lighter picture, the darks lifted, a touch less contrast and vignette. Light: half of Bright's lift
  if (pack === "light") return { ...g0, exposure: g0.exposure * 1.025, contrast: 1 + (g0.contrast - 1) * 0.88, tint: keep(0.7), lift: up(0.005, 0.006), vignette: g0.vignette * 0.45 };
  if (pack === "bright") return { ...g0, exposure: g0.exposure * 1.05, contrast: 1 + (g0.contrast - 1) * 0.75, tint: keep(0.4), lift: up(0.01, 0.012), vignette: g0.vignette * 0.4 };
  // Cartoon: no broadcast grade (no colour LUT, curve, tint or vignette); clean bright colours
  return { ...g0, bloom: g0.bloom * 0.3, contrast: 1, sat: 1.12, tint: [1, 1, 1] as V, lift: [0, 0, 0] as V, vignette: 0, lutAmt: 0, sharpen: 0 };
}
