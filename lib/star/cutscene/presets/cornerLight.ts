/**
 * THE CORNER'S OWN LIGHT (goal celebrations, Dec 2026). Look "real" keeps its day sky whatever a script's mood
 * says, so this set brings its own sky, sun, fill and haze for a night, golden-hour or day kick-off: the house
 * look's numbers (houseLook/baseline.ts), set to survive the cut scenes' softening (director.ts CUT_LIGHT).
 *
 * set.options keyX / keyY / keyZ: where this scene's key light comes from (towards the light), so a scene can
 * light the face its camera sees.
 */
import type { StyleDef } from "../../style3d/styles";
import type { MoodId, Vec3 } from "../types";

export interface LightPatch {
  sky?: Partial<StyleDef["sky"]>; sunDir?: Vec3; sun?: Partial<StyleDef["sun"]>; hemi?: Partial<StyleDef["hemi"]>;
  fog?: Partial<StyleDef["fog"]>; rim?: StyleDef["rim"]; floodOn?: boolean; floodColor?: string;
  personOutline?: boolean; outlineColor?: string; post?: Partial<StyleDef["post"]>;
}

export type Tod = "day" | "golden" | "night";
export const todOf = (mood: MoodId): Tod => (mood === "floodlit-night" || mood === "rain-night" || mood === "spotlight" ? "night" : mood === "golden-hour" || mood === "dawn" ? "golden" : "day");

const BASE: LightPatch = { personOutline: true, outlineColor: "#1a1512" };
const LIGHT: Record<Tod, LightPatch> = {
  night: {
    ...BASE,
    sky: { top: "#04060c", mid: "#0b1322", horizon: "#1c2840", ground: "#0b0f16", sun: "#000000", sunSize: 0, sunGlow: 0, clouds: 0.12, cloud: "#1d2a44", stars: 0.25 },
    sunDir: [0.5, 0.78, 0.42], sun: { color: "#f2f5ff", intensity: 3.5 },
    hemi: { sky: "#7f97c8", ground: "#1d2b18", intensity: 0.62 },
    fog: { color: "#101a2b", near: 70, far: 330 },
    rim: { color: "#cfe0ff", intensity: 2.2 },
    post: { exposure: 1.16, bloom: 0.5, bloomThresh: 0.92, sat: 1.12, contrast: 1.16, vignette: 0.42, grain: 0.012, tint: [0.985, 1.0, 1.03], lift: [0, 0, 0.004] },
  },
  golden: {
    ...BASE,
    sky: { top: "#2f62ac", mid: "#7fa6d2", horizon: "#f5d3a0", ground: "#6a5a40", sun: "#fff0cf", sunSize: 0.008, sunGlow: 0.55, clouds: 0.45, cloud: "#f7cfa6", stars: 0 },
    sunDir: [0.7, 0.42, 0.5], sun: { color: "#ffc990", intensity: 3.9 },
    hemi: { sky: "#d9e4f2", ground: "#5a4a2a", intensity: 0.6 },
    fog: { color: "#e8cfa8", near: 80, far: 360 },
    rim: { color: "#ffe3bd", intensity: 1.2 },
    post: { exposure: 1.1, bloom: 0.4, bloomThresh: 0.92, sat: 1.1, contrast: 1.12, vignette: 0.32, grain: 0.012, tint: [1.02, 1.0, 0.965], lift: [0.002, 0, 0] },
  },
  day: {
    ...BASE,
    sky: { top: "#2a63b8", mid: "#6fa3de", horizon: "#d9e8f4", ground: "#4a5a3a", sun: "#fffaf0", sunSize: 0.006, sunGlow: 0.35, clouds: 0.5, cloud: "#ffffff", stars: 0 },
    sunDir: [0.55, 0.72, 0.42], sun: { color: "#fff0d8", intensity: 3.7 },
    hemi: { sky: "#cfe0f4", ground: "#4a5a30", intensity: 0.66 },
    fog: { color: "#cfe0ec", near: 90, far: 380 },
    rim: { color: "#ffffff", intensity: 0.8 },
    post: { exposure: 1.06, bloom: 0.3, bloomThresh: 0.94, sat: 1.1, contrast: 1.12, vignette: 0.26, grain: 0.012, tint: [1, 1, 1], lift: [0, 0, 0] },
  },
};

export function cornerLight(mood: MoodId, options?: Record<string, string | number | boolean>): LightPatch {
  const p = LIGHT[todOf(mood)];
  const k = [options?.keyX, options?.keyY, options?.keyZ];
  return k.every((n) => typeof n === "number") ? { ...p, sunDir: k as Vec3 } : p;
}

/** Lay a set's own light over a style (director.ts resolveDef). */
export function lightOver(d: StyleDef, p: LightPatch): void {
  if (p.sky) d.sky = { ...d.sky, ...p.sky };
  if (p.sunDir) d.sunDir = [...p.sunDir] as StyleDef["sunDir"];
  if (p.sun) d.sun = { ...d.sun, ...p.sun };
  if (p.hemi) d.hemi = { ...d.hemi, ...p.hemi };
  if (p.fog) d.fog = { ...d.fog, ...p.fog };
  if (p.rim) d.rim = { ...p.rim };
  if (p.floodOn !== undefined) d.floodOn = p.floodOn;
  if (p.floodColor) d.floodColor = p.floodColor;
  if (p.personOutline !== undefined) d.personOutline = p.personOutline;
  if (p.outlineColor) d.outlineColor = p.outlineColor;
  if (p.post) d.post = { ...d.post, ...p.post };
}
