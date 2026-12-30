// Plain sums, no 3D: the ready-made pictures (lib/star/still3d) use them too.
/** Lightness (L*, 0 black … 100 white) of a linear colour, and how far hair and brows must stand from the skin they lie on. */
const lightOf = (r: number, g: number, b: number) => { const y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
const yOf = (L: number) => (L > 8 ? ((L + 16) / 116) ** 3 : L / 903.3);
export const HAIR_GAP = 24, BROW_GAP = 44;
/**
 * HAIR IS NOT SKIN (25 Dec 2026; Harry: "not enough separation between faces and clothes and hair and stubble and beards").
 * A fair man's hair and a silver beard were painted almost as light as the face behind them. A colour too close to the skin
 * keeps its hue and moves away: darker, or lighter where light hair on dark skin is nearer that way (bleached, silver).
 */
export function apartFromSkin(c: { r: number; g: number; b: number }, skin: { r: number; g: number; b: number }, gap: number): { r: number; g: number; b: number } {
  const Ls = lightOf(skin.r, skin.g, skin.b), Lc = lightOf(c.r, c.g, c.b);
  if (Math.abs(Lc - Ls) >= gap) return c;
  const up = Lc > Ls && Ls + gap <= 82, to = up ? Ls + gap : Math.max(Math.min(Lc, 5), Ls - gap);
  const k = yOf(to) / Math.max(1e-5, yOf(Lc));
  return { r: Math.min(1, c.r * k), g: Math.min(1, c.g * k), b: Math.min(1, c.b * k) };
}
