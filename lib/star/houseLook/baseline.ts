/**
 * THE HOUSE LOOK — one description of how a 3D area is lit and finished (Harry, 3 Dec 2026).
 *
 * "In some of these mini games, the bloom, the lighting, the 3D, the textures are different. The look
 * should always look similar in 3D areas." And: "it's not about taking creative ingenuity and different
 * lighting out of the game, it's about stopping obvious bloom/lighting bugs."
 *
 * So: every area STARTS from these numbers (./startArea3d.ts puts them on a renderer), and an area that
 * wants something else says so on purpose, with a reason (`own`). Nothing here is new taste: every number
 * is copied from an area Harry already likes, and says which one.
 *
 * The finishing pass is Look H's (lib/star/style3d/real/post.ts + toneGrade.ts ENHANCE_GRADES): the one
 * the garden, the shop, the street, the house and the casino already draw through. This file does NOT
 * hold a second copy of its bloom / contrast / colour numbers: each lighting names the Look H grade it
 * uses (`grade`), and `houseGrade()` reads them from there.
 *
 * Data only: no three.js, so a guard script, a test or Settings can read it. docs/plans/LOOK_FOUNDATION.md
 * is the plain-English version. Sizes are not here: they are already one (lib/star/style3d/size3d.ts).
 */
import { ENHANCE_GRADES, ENHANCE_LUT_AMT } from "../style3d/real/toneGrade";
import type { TimeOfDay } from "../style3d/real/assets";

export type Lighting = "day" | "goldenHour" | "evening" | "night" | "indoorWarm" | "indoorCool" | "floodlit";
export const LIGHTINGS: readonly Lighting[] = ["day", "goldenHour", "evening", "night", "indoorWarm", "indoorCool", "floodlit"];

/** Which of Look H's four grades finishes the picture (bloom, contrast, colour, tint, dark corners). */
export type HouseGrade = TimeOfDay | "indoor";

export interface HouseLighting {
  outdoor: boolean;
  /** Overall brightness (the tone map's exposure). */
  exposure: number;
  /** The soft light from the sky and the ground. */
  hemi: { sky: string; ground: string; intensity: number };
  /** The one hard light (the sun, a window, the lamp banks). `dir` points TOWARDS the light. */
  sun: { color: string; intensity: number; dir: [number, number, number] };
  /** How strongly shiny things reflect the plain studio room (three's RoomEnvironment). */
  env: number;
  /** Haze: its colour, and where it starts and ends in metres. Null: none (rooms). */
  fog: { color: string; near: number; far: number } | null;
  /** Behind everything, where no sky is drawn. */
  background: string;
  /** A painted sky's three colours: top, middle, horizon (garden3d/textures.ts skyCanvas). Null: indoors. */
  sky: [string, string, string] | null;
  grade: HouseGrade;
  /** Where each number was copied from. */
  from: string;
}

/**
 * The tone curve: ACES, everywhere (24 of the 25 areas already use it; the podium's AgX is its own look
 * on purpose). With the pass on (Medium, High) the pass runs ACES itself; on Low it is three's tone map
 * carrying the same grade (toneGrade.ts), so Low keeps the colour and loses only the glow.
 */
export const HOUSE_TONE_CURVE = "ACES" as const;

export const HOUSE_LIGHTING: Record<Lighting, HouseLighting> = {
  day: {
    outdoor: true, exposure: 1.0,
    hemi: { sky: "#cfe0f4", ground: "#4f4428", intensity: 0.46 },
    sun: { color: "#ffd7a0", intensity: 3.1, dir: [0.55, 0.6, 0.85] },
    env: 0.32, fog: { color: "#e3d3b6", near: 30, far: 110 }, background: "#e3d3b6", sky: ["#3f78bf", "#9cc2e4", "#f4dcb4"], grade: "day",
    from: "the garden's day sky as built (lib/star/garden3d/scene.ts SKY.day)",
  },
  goldenHour: {
    outdoor: true, exposure: 1.0,
    hemi: { sky: "#d6e2f0", ground: "#5a4a2a", intensity: 0.5 },
    sun: { color: "#ffc98c", intensity: 3.3, dir: [0.75, 0.26, 0.6] },
    env: 0.32, fog: { color: "#e8cfa8", near: 30, far: 110 }, background: "#e8cfa8", sky: ["#3f78bf", "#9cc2e4", "#f7d39c"], grade: "golden",
    from: "the garden by day under Look H, the look Harry asked for on 9 Oct 2026 (garden3d/scene.ts goldenDay); the street uses the same sun",
  },
  evening: {
    outdoor: true, exposure: 1.02,
    hemi: { sky: "#f1dccd", ground: "#463624", intensity: 0.45 },
    sun: { color: "#ffc898", intensity: 2.6, dir: [0.75, 0.26, 0.6] },
    env: 0.24, fog: { color: "#ecc4a4", near: 30, far: 110 }, background: "#ecc4a4", sky: ["#2b2f66", "#e2835a", "#ffcf8c"], grade: "golden",
    from: "the garden's sunset (garden3d/scene.ts SKY.sunset)",
  },
  night: {
    outdoor: true, exposure: 1.15,
    hemi: { sky: "#5a6f9c", ground: "#1a2216", intensity: 0.42 },
    sun: { color: "#9db8ff", intensity: 0.45, dir: [0.45, 0.9, -0.5] },
    env: 0.1, fog: { color: "#111a30", near: 30, far: 110 }, background: "#111a30", sky: ["#04070f", "#0c1730", "#1b2747"], grade: "night",
    from: "the garden's night (garden3d/scene.ts SKY.night)",
  },
  indoorWarm: {
    outdoor: false, exposure: 0.92,
    hemi: { sky: "#fff3e2", ground: "#4a3828", intensity: 0.7 },
    sun: { color: "#ffd7a0", intensity: 2.1, dir: [-0.33, 0.87, 0.36] },
    env: 0.45, fog: null, background: "#14120f", sky: null, grade: "indoor",
    from: "your house once it is lived in (lib/star/home3d/scene.ts `living`: 'less flat fill, a warmer, stronger sun, so shapes read'); the light's direction is the story rooms' own",
  },
  indoorCool: {
    outdoor: false, exposure: 0.92,
    hemi: { sky: "#f2f5ff", ground: "#3b3a3f", intensity: 0.7 },
    sun: { color: "#fff1dc", intensity: 2.1, dir: [-0.33, 0.87, 0.36] },
    env: 0.45, fog: null, background: "#121316", sky: null, grade: "indoor",
    from: "the gym's colours (lib/star/world3d/gymPlace.ts) at the lived-in house's strengths, so a cool room is as bright as a warm one. Not yet seen on an area: check by eye when the gym moves",
  },
  floodlit: {
    outdoor: true, exposure: 1.05,
    hemi: { sky: "#7088b8", ground: "#14200f", intensity: 0.35 },
    sun: { color: "#e9f1ff", intensity: 2.4, dir: [-0.3, 0.86, -0.4] },
    env: 0.12, fog: { color: "#0e1522", near: 120, far: 380 }, background: "#0e1522", sky: ["#04070f", "#0c1730", "#1b2747"], grade: "night",
    from: "the stadium at night (lib/star/style3d/real/tod.ts night: colours, exposure, haze); one light stands in for its four lamp banks at the farewell scene's key strength (lib/star/farewell3d.ts). Not yet seen on an area: check by eye when the first one moves",
  },
};

/** Shadows: one soft sun map. The size is the base at High; the quality tier scales it (shadowSizeFor). */
export const HOUSE_SHADOWS = {
  /** A room or a small yard. The shop and the house use this. */
  mapSize: 1024,
  /** A wide outdoor place (the garden, the street). */
  mapSizeWide: 2048,
  bias: -0.0005,
  normalBias: 0.04,
  from: "the garden's sun (garden3d/scene.ts)",
} as const;

/** The dark line round a person, a share of his size. Drawn on High only (quality.ts `outlines`). */
export const HOUSE_OUTLINE = { width: 0.006, hair: 0.0045, from: "every walk-around place (garden, shop, house, street, casino)" } as const;

/** The plain studio room shiny things reflect (three's RoomEnvironment), and how blurred. */
export const HOUSE_ENV = { kind: "RoomEnvironment", blur: 0.04, from: "the shop (lib/star/shop3d/scene.ts); the garden copied it" } as const;

/** The share of the broadcast colour cube laid on outdoors (the garden's and the street's). */
export const HOUSE_LUT_AMT = ENHANCE_LUT_AMT;
/**
 * How much a strong colour is spared the colour cube (0..1), Medium and High. Seen 3 Dec 2026: under the house
 * grade a red kit read salmon pink on High (the crossbar's #d62828 shirt measured 250,108,84; Low 238,74,60): the
 * cube lifts a bright red's green and blue. Only colours with strong chroma (a kit, a cone) are spared; grass,
 * sky, skin and stone take the full cube as before. The garden and the street (not on the house look) are unchanged.
 */
export const HOUSE_LUT_KEEP = 0.85;

/** The finishing numbers for a lighting, read from Look H (never copied here). */
export function houseGrade(l: Lighting) {
  return ENHANCE_GRADES[HOUSE_LIGHTING[l].grade];
}

/**
 * What an area may change ON PURPOSE. `reason` is not optional: it is what the list of own looks shows
 * (window.__look3d, scripts/look-guard.mjs, docs/plans/LOOK_FOUNDATION.md).
 */
export interface OwnLook {
  reason: string;
  exposure?: number;
  hemi?: Partial<HouseLighting["hemi"]>;
  sun?: Partial<HouseLighting["sun"]>;
  env?: number;
  fog?: HouseLighting["fog"];
  background?: string;
  /** Look H's finishing numbers. */
  bloom?: number; bloomThresh?: number; contrast?: number; sat?: number; vignette?: number;
}

export interface ResolvedLook extends HouseLighting {
  lighting: Lighting;
  bloom: number; bloomThresh: number; contrast: number; sat: number; vignette: number;
  tint: [number, number, number]; lift: [number, number, number];
  /** What this area changed, by name (empty: the plain house look). */
  changed: string[];
  reason: string | null;
}

/** The house look for a lighting, with an area's declared changes on top. Pure. */
export function resolveLook(lighting: Lighting, own?: OwnLook | null): ResolvedLook {
  const base = HOUSE_LIGHTING[lighting], g = houseGrade(lighting);
  if (own && !own.reason?.trim()) throw new Error("houseLook: an area's own look needs a reason (own: { reason: \"...\" })");
  const changed = own ? Object.keys(own).filter((k) => k !== "reason" && (own as unknown as Record<string, unknown>)[k] !== undefined) : [];
  return {
    ...base, lighting,
    exposure: own?.exposure ?? base.exposure,
    hemi: { ...base.hemi, ...(own?.hemi ?? {}) },
    sun: { ...base.sun, ...(own?.sun ?? {}) },
    env: own?.env ?? base.env,
    fog: own && "fog" in own && own.fog !== undefined ? own.fog : base.fog,
    background: own?.background ?? base.background,
    bloom: own?.bloom ?? g.bloom, bloomThresh: own?.bloomThresh ?? g.bloomThresh,
    contrast: own?.contrast ?? g.contrast, sat: own?.sat ?? g.sat, vignette: own?.vignette ?? g.vignette,
    tint: g.tint, lift: g.lift,
    changed, reason: own?.reason ?? null,
  };
}

/**
 * THE HOUSE SKY — one painted sky per outdoor lighting (./scenery.ts paints and hangs it). Data only.
 *
 * The sky is drawn through the same tone curve as everything else. It used to be drawn "as is", so it came
 * out deep on Low and pale on Medium and High, where the finishing pass tone-mapped it once more. So these
 * colours are light, like a wall's colour, not the colour on the screen: the tone curve brightens them a
 * little. The HORIZON is not here on purpose: it is always the lighting's haze colour (`fog.color`), so the
 * far ground, which fades into the haze, and the sky meet with no line.
 */
export interface HouseSky {
  /** Overhead, a third of the way up, and just above the haze. */
  top: string; mid: string; low: string;
  /** The sun, or the moon: how wide it is drawn in degrees (0: none), its colour, how bright (over 1.5 it glows on Medium and High), and the glow painted in the sky round it (degrees). */
  disc: { size: number; color: string; strength: number; glow: string; glowSize: number };
  /** Painted clouds: how much of the sky (0 none, 1 crowded), their sunlit colour, their underside, how many thin high streaks. */
  clouds: { cover: number; lit: string; shade: string; streaks: number };
  /** How many stars. */
  stars: number;
}
export const HOUSE_SKY: Record<Lighting, HouseSky | null> = {
  day: { top: "#1c4fa8", mid: "#3f7fd4", low: "#9fc4ec", disc: { size: 2.6, color: "#fff4d6", strength: 7, glow: "#fff2cc", glowSize: 26 }, clouds: { cover: 0.42, lit: "#ffffff", shade: "#b4c2d4", streaks: 2 }, stars: 0 },
  goldenHour: { top: "#2455a8", mid: "#5f93d6", low: "#f0d9ae", disc: { size: 3, color: "#ffe6b0", strength: 6, glow: "#ffdca0", glowSize: 34 }, clouds: { cover: 0.38, lit: "#fff1d6", shade: "#bfb2b0", streaks: 5 }, stars: 0 },
  evening: { top: "#2c3a7c", mid: "#8d83b4", low: "#f3b78c", disc: { size: 3.4, color: "#ffd2a0", strength: 5, glow: "#ffb878", glowSize: 40 }, clouds: { cover: 0.36, lit: "#ffd0aa", shade: "#7d6c94", streaks: 7 }, stars: 0 },
  night: { top: "#03060f", mid: "#0a1530", low: "#16223f", disc: { size: 2.6, color: "#e4ecff", strength: 1.7, glow: "#4f6aa8", glowSize: 18 }, clouds: { cover: 0.22, lit: "#2b3a5c", shade: "#0c1428", streaks: 0 }, stars: 260 },
  // floodlit: first seen on an area 3 Dec 2026 (the farewell): the night sky came out a bright royal blue through the
  // night grade, with dark cloud blobs. Greyer and darker, thinner cloud: a stadium sky is near black over the lamps
  floodlit: { top: "#040509", mid: "#090d18", low: "#141a28", disc: { size: 0, color: "#e4ecff", strength: 0, glow: "#4f6aa8", glowSize: 0 }, clouds: { cover: 0.12, lit: "#1d2333", shade: "#0b0f1a", streaks: 0 }, stars: 70 },
  indoorWarm: null,
  indoorCool: null,
};

/**
 * A soft dark patch on the ground under a kart, a person or a tree where there is no shadow map (Low, and
 * any area that turns its shadow map off). It lies a little AWAY from the sun, so the light still has a
 * direction. `opacity` is at its middle.
 */
export const HOUSE_BLOB_SHADOW = { opacity: 0.5, lift: 0.03, from: "the shop's and the story places' blob under a person (shop3d/textures.ts blobCanvas)" } as const;
