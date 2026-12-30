/**
 * What each surface does to the ball. Grass takes the numbers every fully 3D game shares
 * (lib/star/play3d/constants.ts, RUL-3D-008); the rest are set against it.
 *
 * e     how much of the speed INTO the surface comes back
 * grip  how much of the slide the surface turns into spin (0 ice, 1 glue)
 * mu    the most grip there can be, as a share of the hit
 * roll  how fast a rolling ball slows, m/s²
 */
import { BOUNCE_H, BOUNCE_VZ, GROUND_FRICTION } from "../star/play3d/constants";

export type SurfaceId = "grass" | "slab" | "brick" | "fence" | "shed" | "felt" | "plastic" | "metal" | "rubber" | "clay" | "glass" | "cloth" | "mat" | "soil" | "leaf" | "bark" | "steel" | "wood" | "net" | "water" | "tarmac" | "pave" | "canvas" | "roof" | "deck" | "seat" | "slate" | "panel" | "dust" | "glaze" | "foil";
export interface Surface { e: number; grip: number; mu: number; roll: number }

/** A hollow ball keeps 1 − 0.4·grip of its sideways speed, so this is the grip that gives BOUNCE_H. */
const TURF_GRIP = (1 - BOUNCE_H) / 0.4;

export const SURF: Record<SurfaceId, Surface> = {
  grass: { e: BOUNCE_VZ * 0.9, grip: TURF_GRIP, mu: 0.6, roll: GROUND_FRICTION },
  slab: { e: 0.78, grip: 0.42, mu: 0.6, roll: 0.55 },
  brick: { e: 0.74, grip: 0.5, mu: 0.6, roll: 0.8 },
  fence: { e: 0.55, grip: 0.4, mu: 0.5, roll: 0.8 },
  shed: { e: 0.6, grip: 0.4, mu: 0.5, roll: 0.8 },
  wood: { e: 0.58, grip: 0.4, mu: 0.5, roll: 0.8 },
  felt: { e: 0.55, grip: 0.7, mu: 0.8, roll: 1.4 },
  plastic: { e: 0.5, grip: 0.35, mu: 0.4, roll: 0.9 },
  metal: { e: 0.52, grip: 0.3, mu: 0.35, roll: 0.9 },
  steel: { e: 0.6, grip: 0.3, mu: 0.35, roll: 0.6 },
  rubber: { e: 0.6, grip: 0.7, mu: 0.8, roll: 1.2 },
  clay: { e: 0.5, grip: 0.4, mu: 0.5, roll: 0.8 },
  glass: { e: 0.62, grip: 0.25, mu: 0.3, roll: 0.5 },
  bark: { e: 0.5, grip: 0.6, mu: 0.7, roll: 1 },
  soil: { e: 0.32, grip: 0.8, mu: 0.8, roll: 5 },
  leaf: { e: 0.12, grip: 0.8, mu: 0.8, roll: 6 },
  cloth: { e: 0, grip: 0.5, mu: 0.5, roll: 2 },
  mat: { e: 0.95, grip: 0.3, mu: 0.5, roll: 1.5 },
  net: { e: 0.1, grip: 0.6, mu: 0.6, roll: 3 },
  water: { e: 0, grip: 1, mu: 1, roll: 8 },
  // the street, after rain
  tarmac: { e: 0.74, grip: 0.4, mu: 0.45, roll: 0.5 },
  pave: { e: 0.72, grip: 0.42, mu: 0.5, roll: 0.5 },
  canvas: { e: 0.82, grip: 0.3, mu: 0.4, roll: 1.2 },
  roof: { e: 0.9, grip: 0.3, mu: 0.4, roll: 0.9 },
  panel: { e: 0.5, grip: 0.3, mu: 0.35, roll: 0.8 },
  deck: { e: 0.5, grip: 0.7, mu: 0.8, roll: 1.8 },
  seat: { e: 0.25, grip: 0.7, mu: 0.8, roll: 2.5 },
  slate: { e: 0.62, grip: 0.4, mu: 0.45, roll: 0.7 },
  // the Moon. `roll` is against Earth's pull: up there everything rolls about five times further
  dust: { e: 0.62, grip: 0.5, mu: 0.6, roll: 6.5 },
  glaze: { e: 0.55, grip: 0.4, mu: 0.5, roll: 0.9 },
  foil: { e: 0.95, grip: 0.3, mu: 0.4, roll: 1.4 },
};
