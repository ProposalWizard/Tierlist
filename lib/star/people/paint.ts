/**
 * THE SMALL PAINT FACTS about a toon person: which heads have a beard modelled in, the skin he is painted in and
 * how dark his brows are drawn. They live apart from presets.ts because the career's FIRST screen needs them
 * (playerLook.ts → likeness.ts), and presets.ts brings the whole 3D people kit with it: about 200 KB of code that
 * every phone downloaded before the career could start (17 to 25 Dec 2026, caught by scripts/size-guard.mjs).
 * Keep this file free of anything heavy. presets.ts hands all three on, so other files import them from either.
 */
import { SKIN_TONES } from "../playerIdentity";
import type { ManagerBeard } from "../managerFace";
import type { ToonHead } from "../style3d/toon/bodies";
import type { HairId } from "./presets";

/** Heads with a beard modelled in, and what it is. */
export const HEAD_BEARD: Partial<Record<ToonHead, ManagerBeard>> = { h3: "short", h6: "short", m1: "short", m2: "full", h7: "short", h8: "short", h9: "short", h15: "short", h18: "short", h22: "short", h23: "short", m3: "full" };

/**
 * The skin a toon person is PAINTED in. The game's two lightest tones (Porcelain, Fair) drawn as they
 * are came out near-white under the toon light: the face's shading and lines washed out ("white
 * plastic"). On a toon person they are a touch darker and more peach, so they read as pale skin.
 * Light to Deep came out orange (28 Dec 2026): the same lightness, less of it.
 * The tone itself (skinId, the game's eight) is unchanged.
 */
export function toonSkinHex(index: number): string {
  return index === 0 ? "#eac3a6" : index === 1 ? "#e0ad8a" : index === 2 ? "#cd9f7e" : index === 3 ? "#b48463" : index === 4 ? "#9b6b4f" : index === 5 ? "#80523a" : index === 6 ? "#633f2b" : SKIN_TONES[Math.min(7, Math.max(0, index))].hex;
}
/** How much darker than his hair a man's brows are drawn: grey and fair hair keep brows that read on the face. */
export function toonBrowDark(hair: HairId, grey: number): number {
  const fair = hair === "blond" ? 0.45 : hair === "fair" ? 0.4 : hair === "ginger" ? 0.2 : 0;
  return Math.max(fair, grey > 0.25 ? Math.min(0.6, 0.25 + grey * 0.4) : 0);
}
