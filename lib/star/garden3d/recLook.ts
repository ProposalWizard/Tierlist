/**
 * THE GARDEN "LIKE THE REC": WHAT THE DAY LOOKS LIKE (Harry, 25 Dec 2026; RUL-3D-012, the brief is
 * docs/handoffs/2026-12-25-build/8-places-like-the-rec.md). Numbers only, by the month of the season:
 * a career opens in August, so what a new player gets first is a summer shower on a green garden.
 * scene.ts puts the light, the haze and the exposure on the lights it already has; nothing here draws.
 */
export type RecSeason = "summer" | "autumn" | "winter" | "spring";

export interface RecLook {
  season: RecSeason;
  /** How hard it rains (0 none .. 1), and the wind that slants it (x, z in m/s). */
  rain: number; wind: [number, number];
  /** How wet the paving shines, 0..1. */
  wet: number;
  sky: { top: string; mid: string; low: string; dark: string; light: string; cover: number; solid: number; drift: number };
  fog: { color: string; near: number; far: number };
  sun: { color: string; intensity: number; dir: [number, number, number] };
  hemi: [string, string, number];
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

const SUMMER: RecLook = {
  season: "summer", rain: 0.5, wind: [1.5, 0.9], wet: 0.86,
  // painted darker and bluer than it is seen: the garden's own finishing pass lifts and warms it. Seen, this is the Rec's
  // sky to within a few steps: gaps #90a6ae, cloud #c6cfcb, the haze #b5c4c2
  sky: { top: "#768892", mid: "#8196a1", low: "#93a8ae", dark: "#75858c", light: "#a6b8bd", cover: 1.03, solid: 0.96, drift: 0.01 },
  fog: { color: "#93a8ae", near: 10, far: 150 },
  sun: { color: "#e6ebe4", intensity: 1.0, dir: [0.42, 0.78, 0.46] },
  hemi: ["#cddae0", "#5b6450", 1.5],
  env: 0.3, exposure: 0.92, lut: 0.15,
  grass: { base: "#50632f", sat: 0.86, light: 0.9 }, mud: "#4d3c2c",
  trees: ["#8fa96c", "#7c985e", "#9bb072", "#859f66"], shrubs: ["#a9c684", "#b9cf90"],
  leaves: 170, leafColours: ["#7d8a34", "#a39a3c", "#b8923a", "#6f7d30", "#a06a2e", "#8c5a2a"], sway: 1,
};

const SEASONS: Record<RecSeason, RecLook> = {
  summer: SUMMER,
  autumn: {
    ...SUMMER, season: "autumn", rain: 0.26, wet: 0.92,
    sky: { top: "#737b7e", mid: "#868e91", low: "#a8aba5", dark: "#72787a", light: "#abb1ae", cover: 1.03, solid: 0.96, drift: 0.01 },
    fog: { color: "#a8aba5", near: 9, far: 130 }, sun: { ...SUMMER.sun, color: "#f3e6cc", intensity: 1.2 }, hemi: ["#d5d8d0", "#5a5238", 1.2],
    grass: { base: "#566031", sat: 0.8, light: 0.84 }, mud: "#4b3827",
    trees: ["#c79a4a", "#b07a3a", "#a9a04e", "#c4873c"], shrubs: ["#8f8a4c", "#a8804a"],
    leaves: 260, leafColours: ["#b0702a", "#c28a34", "#8f4e22", "#a8652a", "#7a5a2c", "#c99c46"], sway: 1.2,
  },
  winter: {
    ...SUMMER, season: "winter", rain: 0.3, wind: [2.1, -1.1], wet: 0.9,
    sky: { top: "#69757b", mid: "#77868d", low: "#8c9ba1", dark: "#6a777d", light: "#92a3ab", cover: 1.08, solid: 0.96, drift: 0.01 },
    fog: { color: "#8c9ba1", near: 9, far: 130 }, sun: { ...SUMMER.sun, color: "#dfe6ea", intensity: 1.05 }, hemi: ["#c8d3da", "#474a3f", 1.2],
    grass: { base: "#4c5733", sat: 0.62, light: 0.8 }, mud: "#46372a",
    trees: null, shrubs: ["#6f8058", "#7d8a62"],
    leaves: 110, leafColours: ["#5a4028", "#6b4d2e", "#4c3a26", "#74562f"], sway: 0.8,
  },
  spring: {
    ...SUMMER, season: "spring", rain: 0.24, wet: 0.78,
    sky: { top: "#718eaa", mid: "#87a6bf", low: "#abc5c9", dark: "#8295a2", light: "#c5dce1", cover: 0.9, solid: 0.92, drift: 0.01 },
    fog: { color: "#abc5c9", near: 12, far: 160 }, sun: { ...SUMMER.sun, color: "#f6f0da", intensity: 1.5 }, hemi: ["#d9e4e8", "#566344", 1.25],
    grass: { base: "#557030", sat: 1, light: 0.94 }, trees: ["#a9c476", "#97b768", "#d9b6bd", "#b3cc82"], shrubs: ["#b2cf88", "#c2d798"],
    leaves: 60, leafColours: ["#dcc3c6", "#7f9440", "#e2ccd0", "#95a34c"], sway: 1,
  },
};

/** The time of year for a month (1..12). */
export const recSeasonOf = (month: number): RecSeason => (month >= 6 && month <= 8 ? "summer" : month >= 9 && month <= 11 ? "autumn" : month >= 3 && month <= 5 ? "spring" : "winter");
export const recLook = (month: number): RecLook => SEASONS[recSeasonOf(month)];
