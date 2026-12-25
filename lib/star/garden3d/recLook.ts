/**
 * THE GARDEN "LIKE THE REC": WHAT THE DAY LOOKS LIKE (Harry, 25 Dec 2026; RUL-3D-012, the brief is
 * docs/handoffs/2026-12-25-build/8-places-like-the-rec.md). Numbers only, by the month of the season:
 * a career opens in August, so what a new player gets first is August. Three things say what it looks
 * like: the season, the WEATHER (sun just after the rain, the everyday one since Harry's "very gloomy and non vivid";
 * or the rain itself) and the time of day. Each is rich in its own way: never a grey picture. scene.ts puts the light, the haze and the exposure on the lights it already has; nothing here draws.
 */
export type RecSeason = "summer" | "autumn" | "winter" | "spring";
export type RecWeather = "sun" | "rain";
export type RecTime = "day" | "sunset" | "night";

export interface RecLook {
  season: RecSeason; weather: RecWeather; time: RecTime;
  /** How hard it rains (0 none .. 1), and the wind that slants it (x, z in m/s). */
  rain: number; wind: [number, number];
  /** How wet the paving shines, 0..1. */
  wet: number;
  sky: { top: string; mid: string; low: string; dark: string; light: string; cover: number; solid: number; drift: number; /** the sun's own light in it, and stars */ glow?: string; glowK?: number; stars?: number; town?: string; townK?: number };
  fog: { color: string; near: number; far: number };
  sun: { color: string; intensity: number; dir: [number, number, number] };
  hemi: [string, string, number];
  /** How dark a shadow is, 0..1. */
  shadow: number;
  /** How lit the windows are, the shed's bulb, and how much the lanterns glow. */
  lit: { window: number; shed: number; lamp: number };
  /** What the flagstones are multiplied by. */
  stone: [number, number, number];
  /** How much of the sky's light the ground goes without: a shadow lying on it has to be seen from the camera. */
  deep: number;
  /** What the sun adds to a stone it falls on (the shade keeps the blue of the sky). */
  warm: [number, number, number];
  /** How rich the plants' own colours are (1 = as painted), and how full the flower beds are, 0..1. */
  rich: number; flowers: number;
  /** How much of the sky picture's own light, and the exposure of the whole picture. */
  env: number; exposure: number; lut: number;
  grass: { base: string; sat: number; light: number };
  mud: string;
  /** What the trees' leaf picture is multiplied by, turn and turn about; null: bare trees. */
  trees: string[] | null;
  shrubs: string[];
  /** Loose leaves lying about: how many, and their colours. */
  leaves: number; leafColours: string[];
  /** Drops from the trees as it blows: how far the leaves sway. */
  sway: number;
}

type Season = Pick<RecLook, "season" | "grass" | "mud" | "trees" | "shrubs" | "leaves" | "leafColours" | "sway" | "flowers">;
const SUMMER: Season = {
  season: "summer", flowers: 1,
  grass: { base: "#4f7a26", sat: 1.12, light: 0.98 }, mud: "#5a4330",
  trees: ["#a6cf62", "#8fbe58", "#b6d468", "#9ac45c"], shrubs: ["#a4d06a", "#bcdc7a"],
  leaves: 60, leafColours: ["#8fa234", "#c0a83a", "#cf9a34", "#7d8f30"], sway: 1,
};
const SEASONS: Record<RecSeason, Season> = {
  summer: SUMMER,
  autumn: {
    ...SUMMER, season: "autumn", flowers: 0.6, grass: { base: "#5c7429", sat: 1.05, light: 0.92 }, mud: "#553d29",
    trees: ["#e6a63a", "#d47a2e", "#c9b645", "#e08a2c"], shrubs: ["#b0a84c", "#d08a3c"],
    leaves: 260, leafColours: ["#d07a24", "#e2a02c", "#b4541e", "#cc6a24", "#9a6a28", "#e8b23e"], sway: 1.2,
  },
  winter: {
    ...SUMMER, season: "winter", flowers: 0.12, grass: { base: "#5a7038", sat: 0.9, light: 0.9 }, mud: "#4d3b2c",
    trees: null, shrubs: ["#7f9c58", "#93a866"], leaves: 90, leafColours: ["#7a5430", "#8c6234", "#5e4428", "#96703a"], sway: 0.8,
  },
  spring: {
    ...SUMMER, season: "spring", grass: { base: "#588a2a", sat: 1.15, light: 1 },
    trees: ["#b6e070", "#a2d062", "#f0b6c6", "#bfe07a"], shrubs: ["#b8e07c", "#ccec90"],
    leaves: 60, leafColours: ["#f0c2ce", "#9ab840", "#f4d2da", "#aec44c"], sway: 1,
  },
};

type Weather = Omit<RecLook, keyof Season>;
/** Just after the rain, the sun out: low, warm, from one side; the shade is blue from the sky, so nothing in it is grey. */
const SUN: Weather = {
  weather: "sun", time: "day", rain: 0, wind: [1.1, 0.6], wet: 0.28, stone: [1.66, 1.6, 1.5], warm: [0.24, 0.13, 0.02], deep: 0.74, rich: 1.35,
  sky: { top: "#2a68b4", mid: "#5596d2", low: "#a9cbe2", dark: "#93a9c4", light: "#ffffff", cover: 0.76, solid: 0.97, drift: 0.004, glow: "#ffe2b0", glowK: 0.25 },
  fog: { color: "#a9c8de", near: 24, far: 240 },
  sun: { color: "#ffd9a2", intensity: 3.9, dir: [0.86, 0.43, 0.22] }, hemi: ["#9cc4f8", "#6a7040", 0.62], shadow: 1,
  lit: { window: 0.1, shed: 0.35, lamp: 0 }, env: 0.24, exposure: 0.95, lut: 0.15,
};
const LOOKS: Record<RecWeather, Record<RecTime, Weather>> = {
  sun: {
    day: SUN,
    sunset: {
      ...SUN, time: "sunset", stone: [1.62, 1.5, 1.38],
      sky: { top: "#2d4a94", mid: "#c9788a", low: "#ffb066", dark: "#7d5f8e", light: "#ffc08a", cover: 0.66, solid: 0.95, drift: 0.004, glow: "#ff9a4a", glowK: 0.7 },
      fog: { color: "#eeb088", near: 22, far: 210 },
      sun: { color: "#ffa652", intensity: 3.4, dir: [0.86, 0.3, 0.42] }, hemi: ["#a9a4e0", "#6a5030", 0.85], shadow: 1,
      lit: { window: 0.6, shed: 0.9, lamp: 0.7 }, env: 0.26, exposure: 0.95,
    },
    night: {
      ...SUN, time: "night", wet: 0.75, stone: [1.2, 1.2, 1.2], warm: [0, 0, 0], deep: 0.3,
      sky: { top: "#0a1a48", mid: "#1c3a7c", low: "#3c5c9c", dark: "#1b2c5c", light: "#5470ac", cover: 0.55, solid: 0.85, drift: 0.004, stars: 1.2, town: "#ff9a50", townK: 0.12 },
      fog: { color: "#2c4680", near: 16, far: 190 },
      sun: { color: "#a4c0ff", intensity: 1.1, dir: [0.6, 0.72, 0.36] }, hemi: ["#5f80d0", "#2a3a2c", 0.95], shadow: 0.8,
      lit: { window: 1.15, shed: 1.5, lamp: 1.4 }, env: 0.14, exposure: 1.12,
    },
  },
  rain: {} as Record<RecTime, Weather>,
};
/** The shower: cloud with blue in it and a bright break low down, every window lit, the colours deep because all of it is wet. */
const RAIN: Weather = {
  ...SUN, weather: "rain", rain: 0.5, wind: [1.5, 0.9], wet: 0.9, stone: [1.25, 1.18, 1.06], warm: [0.12, 0.05, 0], deep: 0, rich: 1.45,
  sky: { top: "#5d7f9e", mid: "#7fa2bd", low: "#c2cfc4", dark: "#64839f", light: "#b4cddb", cover: 0.92, solid: 0.95, drift: 0.01, glow: "#ffe0a0", glowK: 0.14 },
  fog: { color: "#a4bfcb", near: 14, far: 180 },
  sun: { color: "#ffeccb", intensity: 1.7, dir: [0.7, 0.62, 0.4] }, hemi: ["#bcd6ea", "#64703e", 1.25], shadow: 0.62,
  lit: { window: 0.95, shed: 1.2, lamp: 1 }, env: 0.32, exposure: 0.96,
};
LOOKS.rain.day = RAIN;
LOOKS.rain.sunset = { ...LOOKS.sun.sunset, weather: "rain", rain: 0.5, wind: [1.5, 0.9], wet: 0.92, sky: { ...LOOKS.sun.sunset.sky, cover: 0.86 }, lit: { window: 0.95, shed: 1.2, lamp: 1 } };
LOOKS.rain.night = { ...LOOKS.sun.night, weather: "rain", rain: 0.5, wind: [1.5, 0.9], wet: 0.95, sky: { ...LOOKS.sun.night.sky, cover: 0.86, stars: 0 } };

/** The time of year for a month (1..12). */
export const recSeasonOf = (month: number): RecSeason => (month >= 6 && month <= 8 ? "summer" : month >= 9 && month <= 11 ? "autumn" : month >= 3 && month <= 5 ? "spring" : "winter");
export const recLook = (month: number, weather: RecWeather = "sun", time: RecTime = "day"): RecLook => ({ ...LOOKS[weather][time], ...SEASONS[recSeasonOf(month)] });

/** The garden's weather on a day of the career: its month, and rain on some days (about one in nine in summer, one in four in
 *  winter), the same all day long however often you go out. Every other day: the sun out after rain. */
export function recDay(date: Date): { month: number; weather: RecWeather } {
  const month = date.getMonth() + 1, n = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  let h = Math.imul(n ^ 0x5bd1e995, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  const wet: Record<RecSeason, number> = { summer: 0.11, spring: 0.17, autumn: 0.22, winter: 0.25 };
  return { month, weather: ((h >>> 0) % 1000) / 1000 < wet[recSeasonOf(month)] ? "rain" : "sun" };
}
