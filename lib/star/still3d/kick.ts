/**
 * THE KICK SCREEN'S PICTURE where 3D is off or too slow (Harry, 30 Dec 2026, card E8): the ground, the goal and the ball as the
 * 3D kick screen draws them, taken from it (scripts/still3d/README.md). The ball you tap sits exactly on the ball in the
 * picture, so a tap on the same spot is the same kick. Day and night; the ball is a small patch of its own, because a ball in
 * the air (a header, a volley) moves over the same picture without it.
 */
import { quality3dTier } from "../three3d/quality";
import { lightMode } from "../three3d/webglProbe";

/** The picture's dots; in it the ball's middle and radius, and the patch with the ball and its shadow. */
export const KICK_STILL = { w: 780, h: 1676, ball: { x: 390, y: 980.6, r: 141.8 }, patch: { x: 204.7, y: 820.9, w: 454, h: 382 } } as const;
export const kickStillFile = (night: boolean, part: "ground" | "ball") => `/star/still3d/kick-${part}-${night ? "night" : "day"}.webp`;

/** Only where the 3D kick screen cannot come: no 3D, 3D without the graphics chip, or 3D quality Low. */
export const wantsKickStill = (): boolean => lightMode() || quality3dTier() === "low";

const warm = new Set<string>();
/** Fetched and unpacked before the first kick. */
export function warmKickStill(night: boolean): void {
  if (typeof Image === "undefined" || !wantsKickStill()) return;
  for (const part of ["ground", "ball"] as const) {
    const f = kickStillFile(night, part);
    if (warm.has(f)) continue;
    warm.add(f);
    const i = new Image(); i.src = f; void i.decode().catch(() => warm.delete(f));
  }
}

export interface KickPlace { left: number; top: number; width: number; height: number; k: number }
/** The picture over a box of this size: filled, the ball kept in the middle across and never under the words at the bottom. */
export function placeKickStill(w: number, h: number): KickPlace {
  const k = Math.max(w / KICK_STILL.w, h / KICK_STILL.h), width = KICK_STILL.w * k, height = KICK_STILL.h * k, by = KICK_STILL.ball.y * k;
  const top = Math.min(0, Math.max(h - height, h * 0.6 - by));
  return { left: (w - width) / 2, top, width, height, k };
}
