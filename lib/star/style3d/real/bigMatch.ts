/**
 * THE MATCH'S LOOK: BIG MATCH (Harry, 28 Dec 2026, from four pictures side by side: "I prefered b"). Numbers only, no three.js.
 *
 * What the career 3D match's own world wears (pack "real", RealLookOptions.play). It replaced the look of 25 Dec; no switch.
 *   - rich natural grass: a lit tip and a shaded root on every blade, mown bands you can just see, never lime or neon
 *   - a bright afternoon with hard-edged sun shadows; lamp pools under a deep blue sky at night
 *   - calm navy boards with small white names, pale concrete steps, a full crowd in the two clubs' colours
 *   - rain: soaked, darker grass with small shallow wet patches; no pools, no white sheen
 *   - the ground fits the club: a full two-tier bowl, one full tier all round, or a few steps, one little stand, houses
 *     and trees behind (matchGround.ts picks it from the ground's own number of places)
 * Same light, grass and boards at every size, so a small ground is this look too, only small.
 */
import type { TimeOfDay } from "./assets";
import type { PlayGround } from "./playPitch";

export type GroundSize = "small" | "mid" | "big";
/** The place and the weather a match is played in (lib/star/matchGround.ts works it out from the fixture). */
export interface MatchPlace { size: GroundSize; /** 0 dry, 1 pouring. */ rain: number }
/** A big club has a groundsman: thin grass in front of goal. A little ground has mud. */
export const BIG_KEPT: Record<GroundSize, number> = { big: 0.5, mid: 0.3, small: 0.14 };
export const DEFAULT_PLACE: MatchPlace = { size: "big", rain: 0 };

type V3 = [number, number, number];
export interface RichTurf { /** Each blade's lit tip and shaded root, 0..1. */ blades: number; /** The lamps' pools, 0..1. */ pools: number; /** The sky that glints in standing water. */ sky: string; /** How well the grass is looked after, 0 (a mud patch in front of goal) to 1. */ kept?: number }
interface Hour {
  /** The two mown greens (dark band, light band) and bare soil. */
  paint: [string, string]; dirt: string; /** The blades' own contrast, a share of the photo's. */ blades: number; ground: Partial<PlayGround>; rich: RichTurf;
  /** The sky: painted top to horizon, and how much of the photo's clouds stay (0..1). */
  sky: { top: string; mid: string; low: string; photo: number };
  /** The same in the rain. */
  wetSky: { top: string; mid: string; low: string };
  crowd: { floor: V3; gain: V3; toe: number };
}
export const BIG_MATCH: Record<TimeOfDay, Hour> = {
  day: {
    paint: ["#38592a", "#3d602d"], dirt: "#5c5244", blades: 0.5, ground: { lay: 0.1, cross: 0.05, clump: 0.36, patch: 0.24, haze: 0.02, edge: 0.02, pool: 0.03 },
    rich: { blades: 0.24, pools: 0, sky: "#9cc4e2" },
    sky: { top: "#2a6fc0", mid: "#6fb0e6", low: "#cfe6f4", photo: 0.35 }, wetSky: { top: "#6f8ba6", mid: "#9db4c6", low: "#cfdbe2" },
    crowd: { floor: [0.05, 0.05, 0.055], gain: [0.62, 0.6, 0.6], toe: 0.92 },
  },
  golden: {
    paint: ["#3d6a36", "#41703a"], dirt: "#5f5642", blades: 0.48, ground: { lay: 0.1, cross: 0.05, clump: 0.36, patch: 0.24, haze: 0.02, edge: 0.04, pool: 0.12, poolTint: [1.3, 1, 0.75] },
    rich: { blades: 0.24, pools: 0.08, sky: "#e6b48a" },
    sky: { top: "#3f6fb4", mid: "#e7a876", low: "#ffd9a0", photo: 0.3 }, wetSky: { top: "#6d7f9c", mid: "#c49a80", low: "#e6c09a" },
    crowd: { floor: [0, 0, 0], gain: [0.23, 0.21, 0.185], toe: 0.42 },
  },
  night: {
    paint: ["#627663", "#687c67"], dirt: "#6d5a40", blades: 0.42, ground: { lay: 0.1, cross: 0.05, clump: 0.32, patch: 0.24, haze: 0.02, edge: 0.05, pool: 0.08, poolTint: [0.95, 1, 1.05] },
    rich: { blades: 0.2, pools: 0.42, sky: "#5f86c8" },
    sky: { top: "#10182c", mid: "#1d2c48", low: "#3a4f72", photo: 0 }, wetSky: { top: "#121a2c", mid: "#1f2c42", low: "#3a4a64" },
    crowd: { floor: [0, 0, 0], gain: [0.165, 0.16, 0.17], toe: 0.42 },
  },
};

/** The men's and the goal's own shadows: how much light they take, how soft their edge is, and the half width of the ground they are worked out over (m). */
export const BIG_SHADOW = { cast: { day: 0.8, golden: 0.75, night: 0.6 } as Record<TimeOfDay, number>, radius: 1.2, half: 27 };
/** On top of the hour's own grade. */
export const BIG_GRADE = { sat: 1.08, vignette: 0.6 };
/** What the stands are painted: steps, the dark parts, the wall round the pitch. */
export const BIG_PAINT = { steps: "#b4bccb", dark: "#2b3c60", wall: "#2a4680" };
/** How much of their own colour the stands give back in the shade (the sun stands behind the goal end, and its face was black). */
export const BIG_GLOW: Record<TimeOfDay, number> = { day: 0.2, golden: 0.15, night: 0.1 };
/** The boards' own brightness (1 = as painted). */
export const BIG_BOARDS: Record<TimeOfDay, number> = { day: 0.8, golden: 0.7, night: 0.5 };
/** How the rain changes the light: less sun, softer shadows, a soaked pitch. */
export const inRain = (rain: number) => ({ sun: 1 - 0.22 * rain, cast: 1 - 0.45 * rain, wet: rain > 0 ? 0.62 + 0.38 * Math.min(1, rain) : 0 });

/** A small ground is not full, a big one is: the share of places taken. */
export const FULL: Record<GroundSize, number> = { small: 0.72, mid: 0.96, big: 1 };
