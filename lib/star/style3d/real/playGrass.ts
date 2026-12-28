/**
 * THE MATCH'S GRASS (25 Dec 2026): numbers only, no three.js.
 *
 * The match's camera sits low behind the ball (style3d/gameCam.ts), so a phone shows the grass from 7 to 40 metres
 * off and it fills three quarters of the picture. Look H's pitch was tuned for a camera far away. From here, at
 * 390 x 844 by day, its dark mown bands were 45% as bright as the light ones and read nearly black, the blades
 * spread 30 to 85% inside one square metre (television static), and the worn goalmouth was a black smear. So:
 *   - a dark band is never under DARK of the light one, at day, golden hour and night, in every texture pack
 *   - the blades are read a little softer, their close-up layer and bumps are turned down, and with distance they
 *     run together into one even green
 *   - bare soil is a brown patch without blades on it, dark and a little damp (by day it first read as beach sand)
 * The flat packs (Cartoon, Pastel) have no blades and keep their own two greens.
 */
import type { TimeOfDay } from "./assets";
import type { Turf } from "./pitch";
import type { PlayGround } from "./playPitch";
import { BIG_MATCH } from "./bigMatch";

/**
 * The dark band's share of the light one, in light (not in screen brightness: the broadcast grade stretches it,
 * so 0.74 here is measured at 60 to 70% on the screen).
 */
export const DARK: Record<TimeOfDay, number> = { day: 0.84, golden: 0.86, night: 0.86 };
/** Both bands, times this: without the static's black specks in it the same paint reads lighter, by day too light. */
export const GAIN: Record<TimeOfDay, number> = { day: 0.53, golden: 0.81, night: 0.77 };
/** Both bands (red, green, blue in light), set by eye on real pictures from behind the ball. */
export const TINT: Record<TimeOfDay, [number, number, number]> = { day: [1.1, 1, 1], golden: [0.95, 1, 1], night: [1.35, 1, 1.2] };

export interface PlayTurf extends Turf {
  /** The look's own blade contrast and sharpening, times this. */
  blades: number; sharpen: number;
}
const BASE: PlayTurf = { mip: 1.4, close: 0.3, bump: 0.35, fade: [0.02, 0.1], dirt: "#766346", soil: 1, blades: 0.35, sharpen: 0.35 };
/** The match's own pitch (playPitch.ts): how strong each part of it is. */
const GROUND: PlayGround = { lay: 0.1, cross: 0.08, clump: 0.3, patch: 0.28, edge: 0, pool: 0, poolTint: [1, 1, 1], haze: 0.04 };
export const PLAY_TURF: Record<TimeOfDay, PlayTurf> = {
  day: { ...BASE, dirt: "#665238", ground: { ...GROUND, edge: 0.02, pool: 0.03 } },
  golden: { ...BASE, dirt: "#5f5642", ground: { ...GROUND, edge: 0.05, pool: 0.12, poolTint: [1.3, 1, 0.75] } },
  night: { ...BASE, dirt: "#6d5a40", blades: 0.3, ground: { ...GROUND, edge: 0.08, pool: 0.14, poolTint: [0.95, 1, 1.05] } },
};

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
type V3 = [number, number, number];
const toLin = (hex: string): V3 => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => lin(x / 255)) as V3; };
const toHex = (c: V3) => `#${c.map((x) => Math.round(255 * Math.max(0, Math.min(1, srgb(Math.max(0, x))))).toString(16).padStart(2, "0")).join("")}`;
export const lumaOf = (hex: string) => { const c = toLin(hex); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };

/**
 * The two mown greens as the match shows them: the light one as the look asks (its stripe dial pushes it away from
 * the middle), the dark one lifted to at least `dark` of it. Give them to the pitch with its stripe dial at 1.
 */
export function playGrass(a: string, b: string, stripes: number, dark: number, gain = 1, tint: V3 = [1, 1, 1]): [string, string] {
  const A = toLin(a), B = toLin(b);
  const push = (c: V3) => c.map((x, i) => { const m = (A[i] + B[i]) / 2; return m + (x - m) * stripes; }) as V3;
  const lit = push(B), low = push(A);
  const out = lit.map((x, i) => Math.max(low[i], x * dark)) as V3;
  const lay = (c: V3) => toHex(c.map((x, i) => x * gain * tint[i]) as V3);
  return [lay(out), lay(lit)];
}

export interface PitchDials { grass: [string, string]; wet: number; blades?: number; stripes?: number; frost?: number; /** The match: both bands and the soil times this (lights.ts: the ground is never darker than NEAR). */ lift?: number; /** The Big match look: its own painted greens (bigMatch.ts). */ big?: boolean }
/** Any pack's pitch dials → the same pack in the match. */
export function playPitch(tod: TimeOfDay, lk: PitchDials): PitchDials & { turf: Turf } {
  const t = PLAY_TURF[tod], k = lk.lift ?? 1;
  if (lk.big) {
    const h = BIG_MATCH[tod], grass = h.paint.map((c) => toHex(toLin(c).map((x) => x * k) as V3)) as [string, string];
    return { ...lk, grass, stripes: 1, blades: Math.max(0.4, (lk.blades ?? 1) * h.blades), turf: { ...t, bump: 0.5, mip: 1.15, fade: [0.03, 0.12], ground: { ...t.ground!, ...h.ground }, rich: h.rich, dirt: soilUnder(h.dirt, grass) } };
  }
  const grass = playGrass(lk.grass[0], lk.grass[1], lk.stripes ?? 1, DARK[tod], GAIN[tod] * k, TINT[tod]);
  return { ...lk, grass, stripes: 1, blades: Math.max(0.6, (lk.blades ?? 1) * t.blades), turf: { ...t, dirt: soilUnder(t.dirt, grass) } };
}
/** The mud goes with the grass round it: never brighter than MUD_TOP of the light band, never under MUD_LEAST of the dark one. */
const MUD_TOP = 1.15, MUD_LEAST = 0.8;
function soilUnder(dirt: string, grass: [string, string]): string {
  const c = toLin(dirt), l = lumaOf(dirt), k = Math.max(MUD_LEAST * lumaOf(grass[0]), Math.min(MUD_TOP * lumaOf(grass[1]), l)) / l;
  return toHex(c.map((x) => x * k) as V3);
}
