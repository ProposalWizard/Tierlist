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

/**
 * The dark band's share of the light one, in light (not in screen brightness: the broadcast grade stretches it,
 * so 0.74 here is measured at 60 to 70% on the screen).
 */
export const DARK: Record<TimeOfDay, number> = { day: 0.74, golden: 0.76, night: 0.8 };
/** Both bands, times this: without the static's black specks in it the same paint reads lighter, by day too light. */
export const GAIN: Record<TimeOfDay, number> = { day: 0.55, golden: 0.8, night: 1.02 };
/** Both bands by day a little less yellow (red, green, blue in light): the light one read lime under a high sun. */
export const TINT: Record<TimeOfDay, [number, number, number]> = { day: [0.88, 1, 1.06], golden: [1, 1, 1], night: [1, 1, 1] };

export interface PlayTurf extends Turf {
  /** The look's own blade contrast and sharpening, times this. */
  blades: number; sharpen: number;
}
const BASE: PlayTurf = { mip: 1.4, close: 0.3, bump: 0.5, fade: [0.02, 0.1], dirt: "#766346", soil: 1, blades: 0.5, sharpen: 0.35 };
export const PLAY_TURF: Record<TimeOfDay, PlayTurf> = {
  day: { ...BASE, dirt: "#54493c" },
  golden: { ...BASE, dirt: "#745f43" },
  night: { ...BASE, dirt: "#86684a", blades: 0.3 },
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

export interface PitchDials { grass: [string, string]; wet: number; blades?: number; stripes?: number; frost?: number }
/** Any pack's pitch dials → the same pack in the match. */
export function playPitch(tod: TimeOfDay, lk: PitchDials): PitchDials & { turf: Turf } {
  const t = PLAY_TURF[tod];
  return { ...lk, grass: playGrass(lk.grass[0], lk.grass[1], lk.stripes ?? 1, DARK[tod], GAIN[tod], TINT[tod]), stripes: 1, blades: Math.max(0.6, (lk.blades ?? 1) * t.blades), turf: t };
}
