/** The light a club gives off: its shirt colour as light, never too dark to see and never a dead grey. */
import type { KitDesign } from "../menu/career/look";
import { lum } from "../menu/career/look";

const WARM = "#ffc46b";
const sat = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hi = Math.max(...c); return hi ? (hi - Math.min(...c)) / hi : 0; };
export function readableGlow(kit: KitDesign | null | undefined): string {
  if (!kit) return WARM;
  const pick = [kit.a, kit.b, kit.shorts].filter((c) => /^#[0-9a-f]{6}$/i.test(c) && sat(c) > 0.3).sort((a, b) => sat(b) * Math.min(1, lum(b) * 8 + 0.2) - sat(a) * Math.min(1, lum(a) * 8 + 0.2))[0];
  if (!pick) return WARM;
  // as bright as light gets, in that colour
  const c = [1, 3, 5].map((i) => parseInt(pick.slice(i, i + 2), 16)), k = 255 / Math.max(...c);
  return "#" + c.map((v) => Math.round(Math.min(255, v * k * 0.94 + 14)).toString(16).padStart(2, "0")).join("");
}
